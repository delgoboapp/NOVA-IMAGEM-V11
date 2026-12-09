// Cotações online (configurador público). Tabela própria no D1: não mexe no banco principal (app_state).
import {verifyToken,json} from './_shared.js';
const s=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,n);
let colunasOk=false;
export async function ensure(env){
  if(!env.DB)throw new Error('D1 binding DB não configurado.');
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS online_quotes (id TEXT PRIMARY KEY, grupo TEXT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'NOVA', nome TEXT, telefone TEXT, ambiente TEXT, largura REAL, altura REAL, fixacao TEXT, tecido TEXT, cor TEXT, forro TEXT, obs TEXT, ip TEXT)`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS online_quotes_rate (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`).run();
  // V18.2 • Lia: origem (CONFIGURADOR/LIA), dados da conversa e conclusão. Colunas novas, sem apagar nada.
  if(!colunasOk){
    for(const c of ["origem TEXT DEFAULT 'CONFIGURADOR'",'dados TEXT','completo INTEGER DEFAULT 1','enviado INTEGER DEFAULT 1','updated_at TEXT']){try{await env.DB.prepare('ALTER TABLE online_quotes ADD COLUMN '+c).run()}catch(_){}}
    colunasOk=true;
  }
}
// Indicadores: um lead = um cliente (as cotações do configurador com vários ambientes contam 1 vez). Datas no horário de Brasília.
async function indicadores(env){
  const L="status<>'RASCUNHO'",D="date(created_at,'-3 hours')",hoje="date('now','-3 hours')";
  const um=async(where)=>(await env.DB.prepare(`SELECT COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${where}`).first())?.n||0;
  const cards={
    hoje:await um(`${D}=${hoje}`),ontem:await um(`${D}=date(${hoje},'-1 day')`),
    semana:await um(`${D}>=date(${hoje},'-6 days','weekday 1')`),semanaAnterior:await um(`${D}>=date(${hoje},'-13 days','weekday 1') AND ${D}<date(${hoje},'-6 days','weekday 1')`),
    mes:await um(`${D}>=date(${hoje},'start of month')`),mesAnterior:await um(`${D}>=date(${hoje},'start of month','-1 month') AND ${D}<date(${hoje},'start of month')`)
  };
  const dia=(await env.DB.prepare(`SELECT ${D} d,COALESCE(origem,'CONFIGURADOR') o,COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${D}>=date(${hoje},'-29 days') GROUP BY d,o`).all()).results||[];
  const mes=(await env.DB.prepare(`SELECT substr(${D},1,7) m,COALESCE(origem,'CONFIGURADOR') o,COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${D}>=date(${hoje},'start of month','-11 months') GROUP BY m,o`).all()).results||[];
  const lia=await env.DB.prepare(`SELECT COUNT(*) iniciadas,SUM(CASE WHEN status<>'RASCUNHO' THEN 1 ELSE 0 END) enviadas,SUM(CASE WHEN status<>'RASCUNHO' AND completo=1 THEN 1 ELSE 0 END) completas FROM online_quotes WHERE origem='LIA' AND ${D}>=date(${hoje},'-29 days')`).first();
  const hojeTxt=(await env.DB.prepare(`SELECT ${hoje} h`).first())?.h;
  return {cards,dia,mes,lia:{iniciadas:lia?.iniciadas||0,enviadas:lia?.enviadas||0,completas:lia?.completas||0},hoje:hojeTxt};
}
const TECIDOS={'linho':'Linho sintético (prega wave)','sintetico':'Linho sintético','linho6':'Linho composto com 6% de linho natural','linho12':'Linho composto com 12% de linho natural'};
const FIX={'teto':'No teto, com trilho suíço','parede':'Na parede, com varão wave e suportes'};
const FORROS={'sem':'Sem forro','leve':'Forro leve (bloqueio 45%)','gab':'Gabardine (bloqueio 70%)','black':'Blackout (bloqueio 100%)','gabardine':'Blackout Gabardine (bloqueio 70%)','blackout':'Blackout 100% microfibra'};
// POST público: o cliente grava a cotação do ambiente. Limite: 30 envios/hora por IP.
export async function onRequestPost(context){
  try{
    await ensure(context.env);
    const b=await context.request.json();
    const ip=context.request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now();
    const r=await context.env.DB.prepare('SELECT n,t FROM online_quotes_rate WHERE ip=?').bind(ip).first();
    if(r&&now-r.t<3600000){if(r.n>=30)return json({error:'Muitos envios. Tente novamente mais tarde.'},429);await context.env.DB.prepare('UPDATE online_quotes_rate SET n=n+1 WHERE ip=?').bind(ip).run()}
    else await context.env.DB.prepare('INSERT INTO online_quotes_rate(ip,n,t) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET n=1,t=excluded.t').bind(ip,now).run();
    const nome=s(b.nome,80),tel=s(b.telefone,30).replace(/[^0-9()+\-\s]/g,''),amb=s(b.ambiente,60),L=Number(b.largura),A=Number(b.altura);
    if(nome.length<2)return json({error:'Informe seu nome.'},422);
    if(tel.replace(/\D/g,'').length<10)return json({error:'Informe um telefone com DDD.'},422);
    if(!amb)return json({error:'Informe o ambiente.'},422);
    if(!(L>=30&&L<=1500)||!(A>=30&&A<=500))return json({error:'Medidas inválidas.'},422);
    if(!FIX[b.fixacao]||!TECIDOS[b.tecidoTipo]||!FORROS[b.forroTipo])return json({error:'Opções inválidas.'},422);
    const cor=s(b.cor,30);if(!cor)return json({error:'Escolha a cor.'},422);
    const id=crypto.randomUUID(),grupo=s(b.grupo,40)||id;
    await context.env.DB.prepare('INSERT INTO online_quotes(id,grupo,created_at,status,nome,telefone,ambiente,largura,altura,fixacao,tecido,cor,forro,obs,ip) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id,grupo,new Date().toISOString(),'NOVA',nome,tel,amb,L,A,FIX[b.fixacao],TECIDOS[b.tecidoTipo],cor,FORROS[b.forroTipo],s(b.obs,500),ip).run();
    return json({ok:true,id,grupo});
  }catch(e){return json({error:e.message||'Não foi possível salvar.'},400)}
}
// GET/PATCH/DELETE: só usuários logados no sistema.
export async function onRequestGet(context){
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  try{await ensure(context.env);
    if(new URL(context.request.url).searchParams.get('stats'))return json(await indicadores(context.env));
    const {results}=await context.env.DB.prepare("SELECT id,grupo,created_at,status,nome,telefone,ambiente,largura,altura,fixacao,tecido,cor,forro,obs,COALESCE(origem,'CONFIGURADOR') origem,dados,completo FROM online_quotes WHERE status<>'RASCUNHO' ORDER BY created_at DESC LIMIT 500").all();return json({items:results||[]})}
  catch(e){return json({error:e.message},500)}
}
export async function onRequestPatch(context){
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  try{await ensure(context.env);const b=await context.request.json();if(!['NOVA','ATENDIDA'].includes(b.status))return json({error:'Status inválido.'},422);await context.env.DB.prepare('UPDATE online_quotes SET status=? WHERE id=?').bind(b.status,s(b.id,60)).run();return json({ok:true})}
  catch(e){return json({error:e.message},400)}
}
export async function onRequestDelete(context){
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  if(u.role!=='gestor')return json({error:'Somente o gestor pode excluir.'},403);
  try{await ensure(context.env);const b=await context.request.json();await context.env.DB.prepare('DELETE FROM online_quotes WHERE id=?').bind(s(b.id,60)).run();return json({ok:true})}
  catch(e){return json({error:e.message},400)}
}
