/* ============================================================================
   CONECTOR STRATÉCHNE  •  /api/stratec
   ----------------------------------------------------------------------------
   Arquivo ADITIVO: basta copiar para functions/api/ do ERP. Não altera nada do
   sistema. Permite que o portal da Stratéchne (conta separada) leia métricas e
   copie backups (D1 + R2), SEM compartilhar contas do Cloudflare/GitHub.

   Segurança
   - Só funciona se existir o segredo STRATEC_KEY (32+ caracteres). Sem ele a
     rota responde 404, como se não existisse.
   - Toda chamada é ASSINADA (HMAC-SHA256) com data/hora e um código único
     (nonce): não dá para falsificar nem repetir uma chamada capturada.
   - Somente leitura (GET). Nada é gravado nos dados do ERP.
   Operações (?op=)
     ping | metrics | d1-schema | d1-rows | r2-list | r2-get
   ============================================================================ */

const te = new TextEncoder();
const toHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey('raw', te.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', k, te.encode(msg)));
}
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
// IMPORTANTE: esta função deve ser idêntica à do portal (collector.js)
function canonical(ts, nonce, url) {
  const q = [...url.searchParams.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => k + '=' + v).join('&');
  return [ts, nonce, 'GET', url.pathname, q].join('\n');
}
const out = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const q = (name) => '"' + String(name).replace(/"/g, '""') + '"';
const isInternal = (n) => n.startsWith('sqlite_') || n.startsWith('_cf_');
// tabelas que não entram no backup (temporárias / de segurança)
const SKIP = (n) => isInternal(n) || n === 'd1_migrations' || n === 'client_login_attempts' || n.startsWith('stratec_');

function findR2(env) {
  const wanted = env.STRATEC_R2_BINDING;
  if (wanted && env[wanted]) return [wanted, env[wanted]];
  for (const [k, v] of Object.entries(env)) {
    if (v && typeof v === 'object' && typeof v.list === 'function' && typeof v.head === 'function' && typeof v.put === 'function') return [k, v];
  }
  return [null, null];
}
async function d1Size(db) {
  try { const r = await db.prepare('SELECT 1').run(); if (r?.meta?.size_after) return Number(r.meta.size_after); } catch {}
  try {
    const pc = await db.prepare('PRAGMA page_count').first(), ps = await db.prepare('PRAGMA page_size').first();
    return Number(Object.values(pc)[0]) * Number(Object.values(ps)[0]);
  } catch { return null; }
}
async function listTables(db) {
  const rows = (await db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all()).results;
  return rows.map((r) => r.name);
}
function plainValue(v) {
  if (v instanceof ArrayBuffer) v = [...new Uint8Array(v)];
  if (Array.isArray(v)) return { $hex: v.map((x) => (x & 255).toString(16).padStart(2, '0')).join('') }; // BLOB
  return v;
}
const up = (s) => String(s ?? '').trim().toUpperCase();

async function metrics(env) {
  const db = env.DB;
  const names = await listTables(db);
  const tables = [];
  for (const n of names) {
    if (isInternal(n) || n.startsWith('stratec_')) continue;
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM ${q(n)}`).first();
    tables.push({ name: n, rows: Number(r?.n || 0), backup: !SKIP(n) });
  }
  const res = { ok: true, generated_at: new Date().toISOString(), d1: { size_bytes: await d1Size(db), tables } };

  // --- dados do ERP (JSON app_state) ---
  const erp = { found: false };
  try {
    const row = await db.prepare('SELECT data,updated_at FROM app_state WHERE id=1').first();
    if (row?.data) {
      const state = JSON.parse(row.data);
      erp.found = true; erp.state_bytes = new TextEncoder().encode(row.data).length; erp.updated_at = row.updated_at || state.updatedAt || null;
      erp.collections = {};
      for (const [k, v] of Object.entries(state)) if (Array.isArray(v)) erp.collections[k] = v.length;
      let defaults = [];
      try { defaults = (await import('./_shared.js')).DEFAULT_USERS || []; } catch {}
      const byName = new Map();
      for (const u of defaults) if (u?.username) byName.set(up(u.username), u.role || '');
      for (const u of state.users || []) if (u?.username) byName.set(up(u.username), u.role || byName.get(up(u.username)) || '');
      const off = new Set((state.disabledUsers || []).map((x) => up(typeof x === 'string' ? x : x?.username)));
      const roles = {};
      let active = 0;
      for (const [name, role] of byName) { if (!off.has(name)) { active++; roles[role || 'n/d'] = (roles[role || 'n/d'] || 0) + 1; } }
      erp.users_total = byName.size; erp.users_active = active; erp.users_by_role = roles;
    }
  } catch (e) { erp.error = 'Não foi possível ler app_state'; }
  res.erp = erp;
  const [bind] = findR2(env);
  res.r2 = { bound: !!bind, binding: bind };
  return res;
}

export async function onRequest({ request, env }) {
  const key = env.STRATEC_KEY;
  if (!key || String(key).length < 32) return new Response('Not Found', { status: 404 });
  if (request.method !== 'GET') return out({ error: 'method_not_allowed' }, 405);
  const url = new URL(request.url);
  const ts = Number(request.headers.get('x-stratec-ts')), nonce = request.headers.get('x-stratec-nonce') || '', sig = request.headers.get('x-stratec-sig') || '';
  if (!ts || nonce.length < 16 || nonce.length > 80 || !sig) return out({ error: 'unauthorized' }, 401);
  if (!safeEq(await hmacHex(String(key), canonical(ts, nonce, url)), sig)) return out({ error: 'unauthorized' }, 401);
  if (Math.abs(Date.now() - ts) > 120000) return out({ error: 'clock_skew', detail: 'Relógio fora de sincronia (mais de 2 min).' }, 401);
  if (!env.DB) return out({ error: 'D1 binding DB ausente' }, 500);
  // anti-repetição
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS stratec_nonces (nonce TEXT PRIMARY KEY, ts INTEGER NOT NULL)').run();
  await env.DB.prepare('DELETE FROM stratec_nonces WHERE ts < ?').bind(Date.now() - 600000).run();
  const ins = await env.DB.prepare('INSERT OR IGNORE INTO stratec_nonces(nonce, ts) VALUES(?,?)').bind(nonce, ts).run();
  if (!ins.meta.changes) return out({ error: 'replay' }, 401);

  const op = url.searchParams.get('op') || '';
  try {
    if (op === 'ping') return out({ ok: true, time: new Date().toISOString(), r2: !!findR2(env)[0] });
    if (op === 'metrics') return out(await metrics(env));

    if (op === 'd1-schema') {
      const schema = (await env.DB.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END, name").all()).results
        .filter((r) => !isInternal(r.name) && !SKIP(r.tbl_name));
      const tables = [];
      for (const r of schema) if (r.type === 'table') tables.push({ name: r.name, rows: Number((await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${q(r.name)}`).first())?.n || 0) });
      return out({ ok: true, schema, tables });
    }
    if (op === 'd1-rows') {
      const table = url.searchParams.get('table') || '';
      const names = await listTables(env.DB);
      if (!names.includes(table) || SKIP(table)) return out({ error: 'tabela_invalida' }, 400);
      const after = Math.max(0, Number(url.searchParams.get('after') || 0));
      const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 500), 1), 2000);
      const rows = (await env.DB.prepare(`SELECT rowid AS __rowid, * FROM ${q(table)} WHERE rowid > ? ORDER BY rowid LIMIT ?`).bind(after, limit).all()).results;
      const MAX_BYTES = 6 * 1024 * 1024; // mantém cada página pequena o bastante para o Worker
      const sel = []; let bytes = 0, trimmed = false;
      for (const r of rows) {
        const o = {}; for (const [k, v] of Object.entries(r)) o[k] = plainValue(v);
        const s = JSON.stringify(o).length;
        if (sel.length && bytes + s > MAX_BYTES) { trimmed = true; break; }
        sel.push(o); bytes += s;
      }
      return out({ ok: true, table, rows: sel, last: sel.length ? sel[sel.length - 1].__rowid : after, done: !trimmed && rows.length < limit });
    }

    const [, r2] = findR2(env);
    if (op === 'r2-list') {
      if (!r2) return out({ error: 'r2_not_bound' }, 404);
      const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 1000), 1), 1000);
      const l = await r2.list({ limit, cursor: url.searchParams.get('cursor') || undefined, prefix: url.searchParams.get('prefix') || undefined });
      return out({ ok: true, truncated: !!l.truncated, cursor: l.truncated ? l.cursor : null, objects: l.objects.map((o) => ({ key: o.key, size: o.size, etag: o.etag, uploaded: o.uploaded instanceof Date ? o.uploaded.toISOString() : o.uploaded })) });
    }
    if (op === 'r2-get') {
      if (!r2) return out({ error: 'r2_not_bound' }, 404);
      const k = url.searchParams.get('key') || '';
      if (!k || k.length > 1024) return out({ error: 'chave_invalida' }, 400);
      const o = await r2.get(k);
      if (!o) return out({ error: 'nao_encontrado' }, 404);
      return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'cache-control': 'no-store', 'x-stratec-etag': o.etag || '', 'x-stratec-size': String(o.size ?? '') } });
    }
    return out({ error: 'operacao_desconhecida' }, 400);
  } catch (e) {
    console.error('stratec', op, e);
    return out({ error: 'erro_interno' }, 500);
  }
}
