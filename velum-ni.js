/* === VELÚM dentro do ERP Nova Imagem • "+ Persiana" REQUINTE (V14.8.0) ===
   Substitui o antigo módulo da Requinte (v1258). A Amorim continua como estava.
   Cálculo: motor VELÚM (tabela Requinte julho/2026 + regras). Preço NI mantido:
   4x = custo da fábrica × (1 + markup 100%) • à vista = 4x × 0,95 • 18x = à vista ÷ 0,82. */
(function () {
  'use strict';
  if (window.__velumNI) return; window.__velumNI = true;

  const VALIDATION_TEXT = 'NECESSITA SER VALIDADO JUNTO À FÁBRICA ANTES DE CONFIRMAR O VALOR!';
  const NI_MARKUP = 100;                       // markup padrão NI sobre o custo da fábrica
  const $ = id => document.getElementById(id);
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => { v = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(v) ? v : 0; };
  const mon = v => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);
  const clone = o => JSON.parse(JSON.stringify(o));
  const newId = () => (typeof uid === 'function' ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

  /* ---------- motor isolado ---------- */
  let R = null;
  function engine() {
    if (R) return R;
    if (typeof window.__velumEngineFactory !== 'function') return null;
    const fake = { __ok: true };
    const hostDb = { settings: { cashDiscount: 0, p10Divisor: 1 }, cardFees: {} };
    R = window.__velumEngineFactory(hostDb, { environments: [] }, function () { return ''; }, function () { }, function () { },
      function (v) { return mon(v); }, function (p) { return p; }, function (p) { return p; }, function () { return ''; }, function () { return ''; },
      function () { return ''; }, fake);
    return R;
  }

  /* ---------- estado do formulário ---------- */
  const BANDCOR = ['BRANCO', 'PRETO', 'CINZA', 'MARFIM', 'MARROM'];
  const PN = ['', 'Peça única', 'Duplex (2 partes)', 'Triplex (3 partes)', 'Quadriplex (4 partes)'];
  let F = null, editId = null;
  const newF = () => { const d = R.defaults(); d.type = 'ROLO'; d.fin = 'BARRA'; d.col = ''; d.qtde = 1; d.boxColor = 'PRETA'; d.band = 'BRANCO'; d.tab = 'GERAL'; d.amb = ''; d.obs = ''; return d; };
  const tabOk = (x, t) => t === 'PROMO' ? !!x.pr : !x.pr;
  const famName = t => (R.TYPES.find(x => x[0] === t) || [t, t])[1];
  function tabsAvail() { const f = R.TYPE_FAM[F.type]; const its = R.items().filter(x => x.f === f && !x.off && R.priceOf(x, F.type, F.fin) > 0); return [['GERAL', 'Tabela geral'], ['PROMO', 'Tabela promocional']].filter(t => its.some(x => tabOk(x, t[0]))); }
  const colName = c => String(c).replace(/\s*•\s*PROMO.*$/i, '');
  function colList() { const f = R.TYPE_FAM[F.type], tb = F.tab || 'GERAL', seen = []; R.items().filter(x => x.f === f && !x.off && tabOk(x, tb) && R.priceOf(x, F.type, F.fin) > 0).forEach(x => { if (!seen.includes(x.c)) seen.push(x.c); }); return seen; }
  function corList() { const f = R.TYPE_FAM[F.type], tb = F.tab || 'GERAL'; return R.items().filter(x => x.f === f && !x.off && tabOk(x, tb) && x.c === F.col && R.priceOf(x, F.type, F.fin) > 0); }
  function fixSel() { const ta = tabsAvail(); if (!ta.find(t => t[0] === (F.tab || 'GERAL'))) F.tab = ta[0] ? ta[0][0] : 'GERAL'; const cs = colList(); if (!cs.includes(F.col)) F.col = cs[0] || ''; const cr = corList(); if (!cr.find(x => x.k === F.key)) F.key = cr[0] ? cr[0].k : ''; }
  const codeCor = it => it && (it.r === 'CÓDIGO DA COR' || it.r === 'ÚNICA');
  const corOf = (sp, it) => codeCor(it) && sp.ccode ? String(sp.ccode).toUpperCase() : it.r;
  const descOf = (sp, it) => { const fam = famName(sp.type), c = String(it.c || ''); return (c.toUpperCase().startsWith(String(sp.type).toUpperCase()) ? c : fam + ' ' + c) + ' – ' + corOf(sp, it); };
  const DESC_DEF = { ROLO: 20, STRIPE: 20, H: 18.67, V: 20 };   // descontos da Requinte (tabela normal; promocionais sem desconto)
  const reqDisc = () => { try { return Object.assign({}, DESC_DEF, (db.settings && db.settings.blindDiscountsRequinte) || {}); } catch (_) { return Object.assign({}, DESC_DEF); } };
  function calcF() {
    R.S().desc = reqDisc();
    fixSel(); const sp = Object.assign({}, F); sp.parts = F.fin === 'BOX' ? 1 : F.parts;
    const C = R.calc(sp), it = R.items().find(x => x.k === F.key);
    if (it && it.r === 'CÓDIGO DA COR' && !String(F.ccode || '').trim()) { C.errors.unshift('Informe a cor / código da cor.'); C.ok = false; }
    return C;
  }
  const fld = (l, h, c) => '<label class="field" style="grid-column:span ' + (c || 3) + '">' + l + h + '</label>';
  const sel = (f, opts, cur) => '<select onchange="VelumNI.set(\'' + f + '\',this.value)">' + opts.map(o => '<option value="' + E(o[0]) + '" ' + (String(o[0]) === String(cur) ? 'selected' : '') + '>' + E(o[1]) + '</option>').join('') + '</select>';

  function formHtml() {
    fixSel(); const t = F.type, grp = R.FAMGRP(t), canMotor = grp !== 'V', cols = colList(), cores = corList();
    const maxParts = grp === 'H' ? 3 : 4;
    let h = '<div class="vl-grid">';
    h += fld('Linha de produto', sel('type', R.TYPES, t), 3);
    h += fld('Tabela', sel('tab', tabsAvail(), F.tab || 'GERAL'), 3);
    h += fld('Coleção', sel('col', cols.map(c => [c, colName(c)]), F.col), 3);
    const itSel = cores.find(x => x.k === F.key);
    if (cores.length === 1 && codeCor(itSel)) h += fld('Cor / código da cor', '<input value="' + E(F.ccode) + '" placeholder="' + (itSel.r === 'CÓDIGO DA COR' ? 'Obrigatório – ex.: BRANCO GELO' : 'Opcional – ex.: BRANCO') + '" oninput="VelumNI.set(\'ccode\',this.value,1)">', 3);
    else h += fld('Cor', sel('key', cores.map(x => [x.k, x.r + (x.x ? ' (consultar)' : '')]), F.key), 3);
    if (F.fin === 'SEM') F.fin = 'BARRA';
    if (t === 'ROLO') h += fld('Complemento', sel('fin', [['BARRA', 'Barra niveladora'], ['BANDO', 'Bandô colorido'], ['BOX', 'Caixa box']], F.fin), 3);
    else if (t === 'STRIPE') h += fld('Complemento', sel('fin', [['BARRA', 'Barra niveladora'], ['BANDO', 'Bandô colorido']], F.fin), 3);
    else h += '<div style="grid-column:span 3"></div>';
    if ((t === 'ROLO' || t === 'STRIPE') && F.fin === 'BANDO') {
      if (!BANDCOR.includes(F.band)) F.band = 'BRANCO';
      h += fld('Cor do bandô', sel('band', BANDCOR.map(x => [x, x]), F.band), 3);
      h += fld('Cortina em ângulo', sel('ang', [['0', 'Não'], ['1', 'Sim – bandô com corte 45°']], F.ang ? '1' : '0'), 3);
      if (F.ang) h += fld('Lado do corte 45° no bandô', sel('angSide', [['DIREITO', 'Lado DIREITO (peça do lado esquerdo do L)'], ['ESQUERDO', 'Lado ESQUERDO (peça do lado direito do L)']], F.angSide || 'DIREITO'), 3);
    }
    if (t === 'ROLO' && F.fin === 'BOX') h += fld('Cor da caixa box', sel('boxColor', ['PRETA', 'BRANCA', 'CINZA'].map(x => [x, x]), F.boxColor), 3);
    h += fld('Quantidade', '<input type="number" min="1" value="' + F.qtde + '" oninput="VelumNI.set(\'qtde\',this.value,1)">', 2);
    h += fld('Largura (cm)', '<input type="number" value="' + E(F.w) + '" oninput="VelumNI.set(\'w\',this.value,1)">', 2);
    h += fld('Altura (cm)', '<input type="number" value="' + E(F.h) + '" oninput="VelumNI.set(\'h\',this.value,1)">', 2);
    if (F.fin !== 'BOX') h += fld('Partes', sel('parts', Array.from({ length: maxParts }, (_, i) => [i + 1, PN[i + 1]]), F.parts), 3);
    const multi = F.parts > 1 && grp !== 'V' && !F.motor && F.fin !== 'BOX';
    if (!multi) F.sup = false;
    if (multi) h += fld('Comandos (' + PN[F.parts] + ')', sel('sup', [['0', 'Um comando por parte (cada parte independente)'], ['1', 'Um comando só (com suporte intermediário)']], F.sup === true ? '1' : '0'), 6);
    if (multi && F.sup !== true) { F.sides = F.sides || []; for (let i = 0; i < F.parts; i++) h += fld('Lado do comando – parte ' + (i + 1), '<select onchange="VelumNI.set(\'sd' + i + '\',this.value)">' + ['DIREITO', 'ESQUERDO'].map(x => '<option ' + ((F.sides[i] || F.side) === x ? 'selected' : '') + '>' + x + '</option>').join('') + '</select>', 3); }
    else h += fld('Lado do comando', sel('side', ['DIREITO', 'ESQUERDO'].map(x => [x, x]), F.side), 3);
    h += fld('Altura do comando (cm)', '<input type="number" value="' + E(F.cmdH) + '" placeholder="auto" oninput="VelumNI.set(\'cmdH\',this.value,1)">', 3);
    if (canMotor) {
      h += fld('Motorização', '<select onchange="VelumNI.set(\'motor\',this.value===\'1\')"><option value="0" ' + (!F.motor ? 'selected' : '') + '>Manual</option><option value="1" ' + (F.motor ? 'selected' : '') + '>Motorizada</option></select>', 3);
      if (F.motor) {
        const fam = R.FAMGRP(t), mo = Object.keys(R.MOTORS).filter(k => R.MOTORS[k].fams.includes(fam));
        h += fld('Motor', sel('mkey', [['AUTO', 'Recomendado automaticamente']].concat(mo.map(k => [k, R.MOTORS[k].label])), F.mkey), 6);
        h += fld('Controle', sel('ctrl', [['', '— escolha —']].concat(R.CONTROLS.map((c, i) => [String(i), c[0] + ' – ' + mon(c[1])])), F.ctrl), 6);
      }
    }
    h += fld('Ambiente', '<input value="' + E(F.amb) + '" placeholder="Ex.: Sala, quarto do casal" oninput="VelumNI.set(\'amb\',this.value,1)">', 6);
    h += fld('Observações deste item', '<textarea rows="2" placeholder="Ex.: conferir medida no local, instalar no teto…" oninput="VelumNI.set(\'obs\',this.value,1)">' + E(F.obs || '') + '</textarea>', 12);
    h += '</div><div id="vlRes" style="margin-top:14px"></div>';
    return h;
  }

  function limitsHtml(it) {
    const s = R.S(), t = F.type, l = [];
    if (it && it.w) l.push('Largura máx. da coleção: ' + it.w.toFixed(2).replace('.', ',') + ' m');
    if (['ROLO', 'ROMANA', 'CASCADE'].includes(t)) { l.push('Altura máx.: ' + (t === 'ROMANA' ? '3,80' : num(s.maxHRolo).toFixed(2).replace('.', ',')) + ' m • Área máx.: ' + num(s.maxAreaRolo) + ' m²'); if (F.fin === 'BANDO') l.push('Bandô: altura máx. 4,50 m'); }
    if (t === 'STRIPE') l.push('Altura máx.: 4,00 m • Largura mín.: 0,80 m');
    if (t === 'PH25') l.push('Área máx.: ' + num(s.maxAreaPH25) + ' m²'); if (t === 'PH16') l.push('Área máx.: ' + num(s.maxAreaPH16) + ' m²');
    return l.join('<br>') || 'Consulte as regras da linha.';
  }

  /* preço NI: 4x = custo × (1+markup) • à vista = 4x×0,95 • 18x = à vista ÷ 0,82 */
  const niPrices = costUnit => { const p4 = costUnit * (1 + NI_MARKUP / 100), cash = p4 * .95; return { p4, cash, p18: cash / .82 }; };
  const publicNotes = C => (C.notes || []).filter(n => !/R\$/.test(n));

  function paintRes() {
    const el = $('vlRes'); if (!el) return;
    const it = R.items().find(x => x.k === F.key), C = calcF(); let h = '';
    h += '<div class="vl-two"><div><div class="vl-box"><b>Limitações do produto</b><br>' + limitsHtml(it) + '</div>';
    (C.errors || []).forEach(e => h += '<div class="vl-err">' + E(e) + '</div>');
    (C.warns || []).forEach(e => h += '<div class="vl-wrn">' + E(e) + '</div>');
    (C.consult || []).forEach(e => h += '<div class="vl-wrn">' + E(e) + '</div>');
    publicNotes(C).forEach(e => h += '<div class="vl-inf">' + E(e) + '</div>');
    h += '</div><div>';
    if (C.ok && it) {
      const q = Math.max(1, num(F.qtde)), P = niPrices(C.cost);
      h += '<div class="vl-ok"><b>Composição do item</b><br>' + E(descOf(F, it)) + '<br>' + E(F.w) + ' × ' + E(F.h) + ' cm • ' + (C.parts > 1 ? C.parts + ' partes • ' : '') + C.bill.toFixed(2).replace('.', ',') + ' m² cobrados' + (F.motor ? '<br>Motorizada' : '') + '</div>'
        + '<div class="vl-prices"><div><span>18x</span><b>' + mon(P.p18 * q) + '</b></div><div><span>4x</span><b>' + mon(P.p4 * q) + '</b></div><div><span>À vista</span><b>' + mon(P.cash * q) + '</b></div></div>'
        + '<div class="vl-val">' + VALIDATION_TEXT + '</div>'
        + '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" onclick="VelumNI.save()">' + (editId ? 'SALVAR ALTERAÇÕES DA PERSIANA' : 'ADICIONAR PERSIANA AO ORÇAMENTO') + '</button><button class="btn" onclick="VelumNI.back()">VOLTAR</button></div>';
    } else h += '<div class="vl-box">Preencha as medidas e as opções para ver o preço.</div><div style="margin-top:12px"><button class="btn" onclick="VelumNI.back()">VOLTAR</button></div>';
    el.innerHTML = h + '</div></div>';
  }

  function detLines(sp, C, q) {
    const n = Math.max(1, q || 1), f = x => String(x.toFixed(2)).replace('.', ','), w = num(sp.w) / 100, h = num(sp.h) / 100, parts = Math.max(1, num(sp.parts) || 1), L = [];
    if (sp.type === 'ROLO' || sp.type === 'STRIPE') {
      if (sp.fin === 'BARRA') L.push('Barra niveladora');
      if (sp.fin === 'BANDO') L.push('Bandô ' + (sp.band || 'BRANCO'));
      if (sp.fin === 'BOX') L.push('Caixa box ' + (sp.boxColor || ''));
    }
    if (sp.fin === 'BANDO' && sp.ang) L.push('EM ÂNGULO – corte 45° no bandô do lado ' + (sp.angSide || 'DIREITO'));
    if (parts > 1 && R.FAMGRP(sp.type) !== 'V') L.push(['', '', 'DUPLEX', 'TRIPLEX', 'QUADRIPLEX'][parts] + (sp.sup === true ? ' (1 comando, suporte intermediário)' : ' (partes independentes)'));
    if (sp.fin === 'BOX' && sp.type === 'ROLO') {
      L.push('Caixa box (tampas): ' + n + ' un • ' + f(w * n) + ' m');
      L.push('Guias laterais: ' + (2 * n) + ' un (' + n + ' par' + (n > 1 ? 'es' : '') + ') • ' + f(h * n) + ' m');
      L.push('Guia inferior (base): ' + n + ' un • ' + f(w * n) + ' m');
    }
    if (C.bando && C.bando.ml) L.push('Bandô ' + (C.bando.cor || sp.band || '') + ': ' + f(C.bando.ml * n) + ' ml' + (C.bando.ang ? ' (corte 45° lado ' + String(C.bando.ang).toLowerCase() + ')' : ''));
    return L;
  }

  function buildItem(C, it) {
    const q = Math.max(1, num(F.qtde)), W = num(F.w), H = num(F.h), parts = C.parts || 1, P = niPrices(C.cost);
    const gap = parts > 1 ? 1.5 : 0, pw = (W - gap * (parts - 1)) / parts;
    const sides = Array.from({ length: parts }, (_, i) => (F.sides && F.sides[i]) || F.side);
    const partsArr = Array.from({ length: parts }, (_, i) => ({ w: Math.round(pw * 10) / 10, h: H, side: sides[i], area: (pw / 100) * (H / 100), billArea: C.bill / parts, tube: C.tubeFinal ? C.tubeFinal + 'MM' : '', alerts: [] }));
    const cmdH = num(F.cmdH) || C.cmdH || 0;
    let sideTxt;
    if (F.motor) sideTxt = 'MOTORIZADA • LADO ' + (F.mside || F.side);
    else if (parts > 1 && F.sup !== true) sideTxt = sides.map((x, i) => 'PARTE ' + (i + 1) + ': ' + x).join(' / ');
    else sideTxt = 'PARTE 1: ' + F.side;
    const det = detLines(F, C, q);
    const notes = [].concat(publicNotes(C), det, F.obs ? ['OBS.: ' + F.obs] : [], [VALIDATION_TEXT]);
    const alerts = [].concat(C.warns || [], C.consult || []);
    const f2 = x => String(x.toFixed(2)).replace('.', ','), wm = W / 100, hm = H / 100, tubeN = (C.notes || []).find(n => /^Tubo/i.test(n)), motN = (C.notes || []).filter(n => /^Motor/i.test(n) && !/R\$/.test(n));
    const detail = [['Tecido ' + famName(F.type) + ' ' + colName(it.c) + ' – ' + corOf(F, it), f2(C.bill * q) + ' m² cobrados']];
    if (F.fin === 'BOX' && F.type === 'ROLO') {
      detail.push(['Caixa box (tampas) – cor ' + (F.boxColor || ''), q + ' un • ' + f2(wm * q) + ' m']);
      detail.push(['Guias laterais (par)', (2 * q) + ' un (' + q + ' par' + (q > 1 ? 'es' : '') + ') • ' + f2(hm * q) + ' m']);
      detail.push(['Guia inferior (base)', q + ' un • ' + f2(wm * q) + ' m']);
    } else if (F.fin === 'BANDO') {
      detail.push(['Bandô colorido – cor ' + (F.band || 'BRANCO') + (F.ang ? ' (corte 45° lado ' + String(F.angSide || 'DIREITO').toLowerCase() + ')' : ''), f2(wm * q) + ' ml']);
    } else if (F.fin === 'BARRA') detail.push(['Barra niveladora', q + ' un • ' + f2(wm * q) + ' m']);
    if (tubeN) detail.push(['Tubo', tubeN.replace(/^Tubo\s*/i, '')]);
    if (parts > 1) detail.push([['', '', 'Duplex', 'Triplex', 'Quadriplex'][parts], parts + ' partes de ' + f2(pw) + ' cm' + (F.sup === true ? ' • 1 comando com ' + (parts - 1) + ' suporte(s) intermediário(s)' : ' • 1 comando por parte')]);
    if (!F.motor) detail.push(['Comando (corrente)', sideTxt + (cmdH ? ' • altura ' + cmdH + ' cm' : '')]);
    else { detail.push(['Motorização', 'Sim']); motN.forEach(n => detail.push(['Motor', n.replace(/^Motor:\s*/i, '')])); }
    const spec = clone(F); delete spec.qtde;
    return {
      id: editId || newId(), inventoryId: '', environment: String(F.amb || '').trim() || 'PERSIANA',
      brand: 'REQUINTE', blindModel: famName(F.type), collection: it.c, model: famName(F.type) + ' • ' + colName(it.c), color: corOf(F, it),
      bando: F.fin === 'BANDO' ? (F.band || 'BRANCO') : '', width: Math.round(pw * 10) / 10, height: H, parts: partsArr, qty: q,
      area: (W / 100) * (H / 100), billArea: C.bill,
      commandSide: sideTxt + (cmdH ? ' • ALT. ' + cmdH + ' CM' : '') + (det.length ? ' • ' + det.join(' • ') : ''),
      commandHeight: cmdH, drive: F.motor ? 'MOTORIZADO' : 'MANUAL', notes, alerts, validationRequired: true, validationText: VALIDATION_TEXT,
      p18: P.p18, p4: P.p4, cash: P.cash, cost: C.cost, markup: NI_MARKUP,
      perM2P18: C.bill ? P.p18 / C.bill : 0, perM2P4: C.bill ? P.p4 / C.bill : 0, perM2Cash: C.bill ? P.cash / C.bill : 0,
      detail, sourceSku: it.k, velum: { spec, qty: q, key: it.k }
    };
  }

  /* ---------- modal ---------- */
  function css() {
    if ($('vlStyle')) return;
    const s = document.createElement('style'); s.id = 'vlStyle';
    s.textContent = '.modal-backdrop:has(#vlForm) .modal{width:min(1100px,95vw);max-height:93vh;overflow:auto}'
      + '.vl-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:10px 12px}.vl-grid .field{margin:0}.vl-grid textarea{width:100%}'
      + '.vl-two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.vl-box,.vl-ok,.vl-err,.vl-wrn,.vl-inf{border-radius:12px;padding:10px 12px;margin-bottom:8px;font-size:13px;line-height:1.4}'
      + '.vl-box{background:#f1f5f4;border:1px solid #d7e2df}.vl-ok{background:#e9f6ef;border:1px solid #bfe3cf}.vl-err{background:#fdecec;border:1px solid #f3b9b9;color:#9b1c1c}'
      + '.vl-wrn{background:#fff6e5;border:1px solid #f1d49a;color:#7a4b00}.vl-inf{background:#eef3fb;border:1px solid #cfdcf1;color:#27456f}'
      + '.vl-prices{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}.vl-prices div{background:#fff;border:1px solid #d7e2df;border-radius:12px;padding:8px 10px}.vl-prices span{display:block;font-size:11px;color:#667;text-transform:uppercase;letter-spacing:.06em}.vl-prices b{font-size:16px}'
      + '.vl-val{margin-top:8px;font-weight:700;color:#9b5d00;font-size:12px}.vl-head{display:flex;align-items:center;gap:10px;margin-bottom:6px}.vl-head b{font-size:12px;letter-spacing:.14em;color:#b08a3e}'
      + '@media(max-width:800px){.vl-grid>*{grid-column:span 12!important}.vl-two{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }
  function open(item) {
    if (!engine()) { alert('Motor VELÚM não carregou. Recarregue a página (Ctrl+F5).'); return; }
    css();
    F = newF(); editId = null;
    if (item && item.velum) {
      F = Object.assign(newF(), clone(item.velum.spec), { qtde: item.velum.qty || item.qty || 1 });
      const it0 = R.items().find(x => x.k === item.velum.key) || {};
      F.col = it0.c || F.col; F.tab = it0.pr ? 'PROMO' : 'GERAL'; F.key = item.velum.key; editId = item.id;
    }
    openModal('<div id="vlForm"><div class="vl-head"><h2 style="margin:0">' + (editId ? 'Editar persiana' : '+ Persiana') + '</h2><b>REQUINTE • VELÚM</b></div>'
      + '<p class="muted" style="margin:0 0 10px">Preencha passo a passo: linha, tabela, coleção, cor, medidas e opções. Limitações e preço aparecem na hora.</p><div id="vlFrm"></div></div>');
    redraw();
  }
  function redraw() { $('vlFrm').innerHTML = formHtml(); paintRes(); }

  const API = {
    set(f, v, soft) {
      if (f === 'ang') { F.ang = v === '1'; redraw(); return; }
      if (f === 'sup') { F.sup = (v === '1'); F.sides = []; f = '_x'; }
      else if (/^sd\d+$/.test(f)) { const i = +f.slice(2); F.sides = F.sides || []; for (let k = 0; k < F.parts; k++) F.sides[k] = F.sides[k] || F.side; F.sides[i] = v; f = '_y'; }
      if (f === 'fin' && v === 'BOX') F.parts = 1;
      if (f === 'motor') F.motor = !!v;
      else if (['parts', 'qtde'].includes(f)) F[f] = Math.max(1, parseInt(v) || 1);
      else F[f] = v;
      if (f === 'type') { F.fin = 'BARRA'; F.parts = 1; F.col = ''; F.key = ''; F.tab = 'GERAL'; if (R.FAMGRP(v) === 'V') F.motor = false; }
      if (f === 'col') { F.key = ''; F.ccode = ''; }
      if (f === 'tab') { F.col = ''; F.key = ''; }
      if (f === 'fin' && v !== 'BANDO') F.ang = false;
      if (soft) { paintRes(); return; }
      redraw();
    },
    save() {
      const C = calcF(), it = R.items().find(x => x.k === F.key);
      if (!C.ok || !it) { alert('Revise os itens em vermelho antes de adicionar.'); return; }
      const item = buildItem(C, it);
      draft.blinds = draft.blinds || [];
      if (editId) { const i = draft.blinds.findIndex(b => b.id === editId); if (i >= 0) draft.blinds[i] = item; else draft.blinds.push(item); }
      else draft.blinds.push(item);
      editId = null; closeModal(true); renderQuote();
    },
    back() { closeModal(true); setTimeout(() => window.openBlindV1258 && openChooser(), 0); }
  };
  window.VelumNI = API;


  /* ---------- descontos por tipo (Requinte e Amorim) • só gestor, dentro de Estoque Persianas ---------- */
  const GRP_LABEL = { ROLO: 'Rolô / Romana / Cascade', STRIPE: 'Stripe', H: 'Persiana horizontal', V: 'Persiana vertical' };
  const fmtP = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const inv = () => ((db.settings && db.settings.blindInventory) || []);
  /* Descontos Amorim por grupo (padrão informado pelo gestor em 02/12/2026) */
  const AM_GROUPS = [
    ['ROLO', 'Rolô – coleções', 40], ['STILLO', 'Rolô Stillo (Premium)', 15], ['ROMANA', 'Romana – coleções', 30], ['PV_TECIDO', 'Vertical tecido', 15], ['MOTOR', 'Motores', 15]
  ];
  const amDisc = () => { const o = {}; AM_GROUPS.forEach(g => o[g[0]] = g[2]); return Object.assign(o, (db.settings && db.settings.blindDiscountsAmorim) || {}); };
  function amGroupOf(x) {
    const m = String(x.model || '').toUpperCase(), c = String(x.collection || '').toUpperCase();
    if (/VERTICAL/.test(m)) return 'PV_TECIDO';
    if (/ROMANA/.test(m)) return 'ROMANA';
    if (/ROL/.test(m)) return (x.line === 'STILLO' || /STILLO|AVALON|SANTORINI|LEVANZO|CRETA|ISTAMBUL|ITACAR/.test(c)) ? 'STILLO' : 'ROLO';
    return '';
  }
  function amStats() {
    const st = {}; inv().filter(x => String(x.supplier).toUpperCase() === 'AMORIM' && Number(x.amorimPrice) > 0).forEach(x => {
      const g = amGroupOf(x); if (!g) return; const r = st[g] = st[g] || { n: 0, sum: 0 }; r.n++; r.sum += 1 - Number(x.cost || 0) / Number(x.amorimPrice);
    });
    return st;
  }
  const amMkMap = () => Object.assign({}, (db.settings && db.settings.blindMarkupAmorim) || {});
  const amCollections = () => { const o = {}; inv().filter(x => String(x.supplier).toUpperCase() === 'AMORIM').forEach(x => { const c = String(x.collection || '').toUpperCase(); const k = (x.model || '') + '|' + c; o[c] = o[c] || { n: 0, models: {} }; o[c].n++; o[c].models[x.model] = 1; }); return o; };
  /* desconto SEMPRE antes do markup: custo = tabela Amorim × (1 − desc); preço = custo × (1 + markup) */
  API.amCost = function (x) {
    const t = Number(x.amorimPrice || x.amorim || 0);
    if (t > 0) {
      const g = amGroupOf(x); const d = (g && !x.promo) ? num(amDisc()[g]) : 0;
      return t * (1 - d / 100) * (1 + num(x.ipi));
    }
    return Number(x.cost != null ? x.cost : 0);
  };
  /* Atualiza o estoque da Amorim com a tabela 2026 v.04 (Rolô, Stillo, Romana, Vertical tecido) */
  API.amUpdate2026 = function () {
    const cat = window.__AM2026; if (!cat) return alert('Catálogo da Amorim não carregado.');
    const pref = { ROLO: 'AM-RL-', STILLO: 'AM-ST-', ROMANA: 'AM-RM-', VERTICAL: 'AM-VT-' }, seq = {};
    const old = inv().filter(x => String(x.supplier).toUpperCase() === 'AMORIM');
    if (!confirm('Substituir os ' + old.length + ' itens atuais da Amorim pela tabela 2026 v.04 (Rolô, Stillo, Romana e Vertical tecido)? Itens de outras linhas serão removidos.')) return;
    const keep = inv().filter(x => String(x.supplier).toUpperCase() !== 'AMORIM'), out = [];
    cat.forEach(r => r.colors.forEach(color => {
      const k = r.line; seq[k] = (seq[k] || 0) + 1;
      const it = { id: uid(), seedKey: 'AM26-' + k + '-' + r.collection + '-' + color + '-' + r.max, sku: pref[k] + String(seq[k]).padStart(5, '0'), supplier: 'AMORIM', model: r.model, line: k, collection: r.collection, color: color, maxWidthM: r.max, maxHeightCm: 0, amorimPrice: r.price, ipi: r.ipi, promo: !!r.promo, markup: 80, stockMode: 'ILIMITADO', qty: 0, active: true };
      it.cost = API.amCost(it); out.push(it);
    }));
    db.settings.blindInventory = keep.concat(out); db.settings.amorim2026 = true;
    try { queueSave(); } catch (_) { }
    alert(out.length + ' itens da Amorim carregados (tabela 2026 v.04).'); try { setView('blindInventoryAmorim'); } catch (_) { }
  };
  API.amMarkup = function (x) { const m = amMkMap()[String(x.collection || '').toUpperCase()]; return m === undefined || m === '' ? 80 : num(m); };
  function discCard(supplier) {
    let rows = '', head = '', foot = '';
    if (supplier === 'REQUINTE') {
      const d = reqDisc();
      head = '<p class="muted" style="margin:0 0 8px">Desconto sobre a <b>tabela normal</b> da Requinte, por tipo. Itens da tabela promocional não têm desconto. Vale nos novos cálculos do + Persiana. A tabela de preços da Requinte agora é a do VELÚM.</p>';
      rows = Object.keys(GRP_LABEL).map(g => '<label class="field">' + GRP_LABEL[g] + ' (%)<input type="number" step="0.01" min="0" max="90" value="' + d[g] + '" onchange="VelumNI.discSet(\'' + g + '\',this.value)"></label>').join('');
      return '<div class="card" id="vlDiscCard" style="margin-bottom:14px"><h3 style="margin:0 0 6px">Descontos por tipo • REQUINTE</h3>' + head + '<div class="grid three">' + rows + '</div></div>';
    }
    const d = amDisc(), st = amStats(), mk = amMkMap(), cols = amCollections();
    rows = AM_GROUPS.map(g => {
      const r = st[g[0]], q = r ? ' <span class="muted">(' + r.n + ' itens)</span>' : ' <span class="muted">(sem itens)</span>';
      return '<label class="field">' + g[1] + q + '<input type="number" step="0.01" min="0" max="90" value="' + d[g[0]] + '" onchange="VelumNI.amSet(\'d\',\'' + g[0] + '\',this.value)"></label>';
    }).join('');
    const mrows = Object.keys(cols).sort().map(c => '<label class="field">' + esc2(c) + ' <span class="muted">(' + cols[c].n + ')</span><input type="number" step="0.01" min="0" value="' + (mk[c] === undefined ? 80 : mk[c]) + '" onchange="VelumNI.amSet(\'m\',\'' + c.replace(/'/g, "\\'") + '\',this.value)"></label>').join('');
    return '<div class="card" id="vlDiscCard" style="margin-bottom:14px"><h3 style="margin:0 0 6px">Descontos e markup • AMORIM</h3>' +
      '<p class="muted" style="margin:0 0 8px">O sistema aplica primeiro o <b>desconto</b> sobre a tabela Amorim e depois o <b>markup</b>: preço 4X/m² = tabela × (1 − desconto) × (1 + IPI) × (1 + markup). Salva ao alterar; vale na hora para as tabelas e orçamentos novos.</p>' +
      '<h4 style="margin:8px 0">Desconto por tipo (%)</h4><div class="grid three">' + rows + '</div>' +
      '<div style="margin-top:12px"><button class="btn ghost" type="button" onclick="VelumNI.amUpdate2026()">CARREGAR TABELA AMORIM 2026 (v.04)</button> <span class="muted">Rolô, Stillo, Romana e Vertical tecido. Substitui os itens atuais da Amorim.</span></div><details style="margin-top:12px"><summary style="cursor:pointer"><b>Markup por coleção (%)</b> — padrão 80%</summary><div class="grid three" style="margin-top:8px">' + mrows + '</div></details></div>';
  }
  const esc2 = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  API.discSet = function (g, v) {
    db.settings = db.settings || {}; const cur = Object.assign({}, db.settings.blindDiscountsRequinte || {});
    cur[g] = Math.max(0, Math.min(90, num(v))); db.settings.blindDiscountsRequinte = cur;
    try { queueSave(); } catch (_) { }
    alert('Desconto da Requinte (' + GRP_LABEL[g] + ') salvo: ' + fmtP(cur[g]) + '%');
  };
  API.amSet = function (kind, key, v) {
    db.settings = db.settings || {};
    const f = kind === 'd' ? 'blindDiscountsAmorim' : 'blindMarkupAmorim';
    const o = db.settings[f] = Object.assign({}, db.settings[f] || {}); o[key] = Math.max(0, num(v));
    try { queueSave(); } catch (_) { }
    try { renderBlindInventory(); } catch (_) { }
  };
  const prevSetView = setView;
  setView = function (id) {
    prevSetView.apply(this, arguments);
    if ((id === 'blindInventoryAmorim' || id === 'blindInventoryRequinte') && typeof isGestor === 'function' && isGestor()) {
      try {
        const v = document.getElementById('view-blindInventory'); if (!v) return;
        const old = document.getElementById('vlDiscCard'); if (old) old.remove();
        v.insertAdjacentHTML('afterbegin', discCard(id === 'blindInventoryRequinte' ? 'REQUINTE' : 'AMORIM'));
      } catch (_) { }
    }
  };

  /* ---------- escolha da marca: REQUINTE vai para o VELÚM, AMORIM segue o fluxo antigo ---------- */
  const origOpen = window.openBlindV1258;
  function openChooser() {
    if (typeof origOpen !== 'function') return;
    origOpen();
    const cont = $('bpContinue'); if (!cont) return;
    const old = cont.onclick;
    cont.onclick = function () {
      const b = $('bpBrandChoice') && $('bpBrandChoice').value;
      if (b === 'REQUINTE') open(null); else if (old) old.apply(this, arguments);
    };
  }
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('#addBlindBtn');
    if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault(); openChooser();
  }, true);

  /* ---------- Editar / Duplicar no resumo do orçamento ---------- */
  function decorate() {
    document.querySelectorAll('[data-del-blind]').forEach(del => {
      if (del.dataset.vl) return; del.dataset.vl = '1';
      const id = del.dataset.delBlind, b = (draft.blinds || []).find(x => x.id === id); if (!b) return;
      const td = del.parentNode; td.style.whiteSpace = 'nowrap';
      const mk = (txt, fn) => { const x = document.createElement('button'); x.className = 'btn'; x.type = 'button'; x.textContent = txt; x.style.marginRight = '6px'; x.onclick = fn; return x; };
      td.insertBefore(mk('Duplicar', () => {
        const i = draft.blinds.findIndex(z => z.id === id); if (i < 0) return;
        const c = clone(draft.blinds[i]); c.id = newId(); if (c.velum) c.velum = clone(c.velum); draft.blinds.splice(i + 1, 0, c); renderQuote();
      }), del);
      if (b.velum) td.insertBefore(mk('Editar', () => open(b)), td.firstChild);
      else if (typeof window.openBlindV1258 === 'function') td.insertBefore(mk('Editar', () => window.openBlindV1258(b)), td.firstChild);
    });
  }
  const prevRender = renderQuote;
  renderQuote = function () { prevRender.apply(this, arguments); try { decorate(); } catch (_) { } };
  try { renderQuote(); } catch (_) { }
})();
