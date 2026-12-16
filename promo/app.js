/* V19.8.0 — Portal promocional: seu portal (somente ERIC.DELGOBO). */
(function(){
'use strict';
const {esc,money,date,dateTime,voucher,hora,fillMessage,waLink,PLACEHOLDERS,contractText,reportHTML,printDoc}=window.PromoShared;
const OWNER='ERIC.DELGOBO',KEY='promoAdminToken';
const $=id=>document.getElementById(id);
let token=sessionStorage.getItem(KEY)||'',view='home',dash=null,detail=null,tab='clientes',search='';

/* ---------- comunicação ---------- */
async function api(opts={},q=''){
  const r=await fetch('/api/promo'+q,{...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});
  const j=await r.json().catch(()=>({}));
  if(r.status===401||r.status===403){logout(j.error);throw new Error(j.error||'Acesso negado.')}
  if(!r.ok)throw new Error(j.error||'Falha na comunicação.');
  return j;
}
const post=b=>api({method:'POST',body:JSON.stringify(b)});
async function sha256(t){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(t)));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}
function toast(m){const t=$('toast');t.textContent=m;t.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.add('hidden'),3200)}
async function run(fn,btn){if(btn)btn.disabled=true;try{return await fn()}catch(e){alert(e.message)}finally{if(btn)btn.disabled=false}}

/* ---------- login ---------- */
function logout(msg){token='';sessionStorage.removeItem(KEY);$('app').classList.add('hidden');$('login').classList.remove('hidden');$('lErr').textContent=msg||''}
$('loginForm').onsubmit=async ev=>{
  ev.preventDefault();$('lErr').textContent='';
  const u=$('lUser').value.trim().toUpperCase();
  if(u!==OWNER){$('lErr').textContent='Acesso restrito.';return}
  $('lBtn').disabled=true;
  try{
    const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,passwordHash:await sha256($('lPass').value)})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Usuário ou senha inválidos.');
    token=j.token;sessionStorage.setItem(KEY,token);$('lPass').value='';start();
  }catch(e){$('lErr').textContent=e.message}finally{$('lBtn').disabled=false}
};
$('logout').onclick=()=>logout();
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>go(b.dataset.nav));

async function start(){$('login').classList.add('hidden');$('app').classList.remove('hidden');await go(view==='promo'?'promos':view)}
async function go(v,id){
  view=v;document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===(v==='promo'?'promos':v)));
  try{
    if(v==='promo'){detail=await api({},'?promo='+encodeURIComponent(id||detail?.promo?.id));renderPromo()}
    else{dash=await api();({home:renderHome,promos:renderPromos,partners:renderPartners})[v]()}
  }catch(e){$('main').innerHTML=`<p class="err">${esc(e.message)}</p>`}
  window.scrollTo(0,0);
}
const reload=()=>view==='promo'?go('promo'):go(view);

/* ---------- pequenos blocos ---------- */
const badge=ph=>`<span class="badge b-${ph.code}">${esc(ph.label)}</span>`;
const logoBox=pa=>`<div class="logo-box">${pa?.logo?`<img src="${esc(pa.logo)}" alt="">`:`<b>${esc(pa?.name||'')}</b>`}</div>`;
const partnerOf=id=>(dash?.partners||[]).find(p=>p.id===id);
const limitTxt=s=>s.limite!=null?`${s.kits} de ${s.limite}`:String(s.kits);
function promoActions(p,ph){
  const b=[];
  if(ph.code==='retirada_encerrada'){b.push(`<button class="btn green" data-act="extend" data-id="${p.id}">REATIVAR PROMOÇÃO</button>`,`<button class="btn red" data-act="deactivate" data-id="${p.id}">DESATIVAR PROMOÇÃO</button>`)}
  else if(!ph.finalized){b.push(p.active?`<button class="btn red" data-act="deactivate" data-id="${p.id}">DESATIVAR PROMOÇÃO</button>`:`<button class="btn green" data-act="activate" data-id="${p.id}">ATIVAR PROMOÇÃO</button>`)}
  b.push(`<button class="btn red" data-act="delete" data-id="${p.id}" title="Apaga a promoção de vez">EXCLUIR PROMOÇÃO</button>`); // V19.8.3
  return b.join('');
}
function bindPromoActions(root){
  root.querySelectorAll('[data-act]').forEach(btn=>btn.onclick=()=>run(async()=>{
    const id=btn.dataset.id,act=btn.dataset.act;
    if(act==='open')return go('promo',id);
    if(act==='activate'){const other=(dash?.promos||[]).find(x=>x.active&&x.id!==id);if(other&&!confirm(`Só pode haver uma promoção ativa. "${other.name}" será desativada. Continuar?`))return;await post({action:'promo_activate',id});toast('Promoção ativada.')}
    if(act==='deactivate'){const p=(dash?.promos||[]).find(x=>x.id===id)||detail?.promo;const closing=(p?.phase||detail?.phase)?.code==='retirada_encerrada';if(!confirm(closing?'Encerrar a promoção de vez? Ninguém poderá mais dar baixa.':'Desativar a promoção? O botão PROMO some do ERP.'))return;await post({action:'promo_deactivate',id});toast(closing?'Promoção finalizada.':'Promoção desativada.')}
    if(act==='extend')return extendModal(id);
    if(act==='delete')return deletePromo(id); // V19.8.3
    reload();
  },btn));
}

/* ---------- TELA INICIAL ---------- */
function renderHome(){
  const active=(dash.promos||[]).find(p=>p.active)||(dash.promos||[]).find(p=>['retirada_aberta','retirada_encerrada','aguardando_retirada'].includes(p.phase.code));
  let html=`<div class="page-head"><div><h1>TELA INICIAL</h1><p>${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</p></div><div class="actions"><button class="btn ghost" id="bkDown">BACKUP JSON PROMO</button><button class="btn ghost" id="bkUp">SUBIR JSON PROMO</button><button class="btn primary" id="newPromo">NOVA PROMOÇÃO</button></div></div>`;
  if(!active){html+=`<div class="card empty">Nenhuma promoção em andamento. Crie uma ou ative uma em PROMOÇÕES.</div>`}
  else{
    const s=active.summary,pa=partnerOf(active.partner_id);
    const ratio=s.previsto>0?Math.round(s.vendas/s.previsto):0;
    html+=`<div class="promo-hero" style="background:#0b0b0b">${pa?.logo?`<img src="${esc(pa.logo)}" alt="${esc(pa.name)}">`:''}<div style="flex:1 1 260px"><h1>${esc(active.name)}</h1><p>${esc(active.gift_name)}${active.gift_description?' — '+esc(active.gift_description):''}</p><p>Validade ${date(active.valid_from)} a ${date(active.valid_to)} • Retirada ${date(active.pickup_date)}, ${hora(active.pickup_start)} às ${hora(active.pickup_end)}</p><p style="margin-top:8px">${badge(active.phase)}</p></div><div class="actions"><button class="btn ghost" data-act="open" data-id="${active.id}">ABRIR</button>${promoActions(active,active.phase)}</div></div>
    <div class="grid g4">
      <div class="kpi dark"><span>BRINDES EMITIDOS</span><b>${limitTxt(s)}</b><small>${s.clients} voucher(s)</small></div>
      <div class="kpi orange"><span>RETIRADOS</span><b>${s.retirados}</b></div>
      <div class="kpi green"><span>A RETIRAR</span><b>${s.aRetirar}</b></div>
      <div class="kpi"><span>A PAGAR AO PARCEIRO</span><b style="font-size:30px">${money(s.aPagar)}</b><small>previsto ${money(s.previsto)}</small></div>
    </div>
    <div class="card" style="margin-top:14px"><h3 class="display" style="font-size:18px">RETORNO DA PROMOÇÃO</h3><p style="font-size:20px;margin:8px 0 0"><b>${money(s.vendas)}</b> em pedidos para <b>${money(s.previsto)}</b> em brindes${ratio?` — cada R$ 1 em brinde trouxe <b>R$ ${ratio.toLocaleString('pt-BR')}</b> em vendas`:''}.</p></div>`;
  }
  $('main').innerHTML=html+`<input type="file" id="bkFile" accept="application/json,.json" class="hidden">`;
  $('newPromo').onclick=()=>promoModal();
  $('bkDown').onclick=()=>run(()=>downloadBackup(''),$('bkDown'));
  $('bkUp').onclick=()=>{if(confirm('SUBIR JSON PROMO substitui TODAS as promoções, parceiros, vouchers e retiradas pelo conteúdo do arquivo.\n\nAntes, o sistema baixa automaticamente um backup do estado atual. Continuar?'))run(async()=>{await downloadBackup('ANTES-DE-SUBIR-');$('bkFile').value='';$('bkFile').click()},$('bkUp'))};
  $('bkFile').onchange=()=>run(async()=>{
    const f=$('bkFile').files[0];if(!f)return;
    let bk;try{bk=JSON.parse(await f.text())}catch{throw new Error('Arquivo inválido: não é um JSON.')}
    const c=bk.counts||{};
    if(!confirm(`Restaurar o backup de ${bk.exported_at?dateTime(bk.exported_at):'data desconhecida'}?\n\n${c.ni_pp_partners??'?'} parceiro(s), ${c.ni_pp_promos??'?'} promoção(ões), ${c.ni_pp_vouchers??'?'} voucher(s), ${c.ni_pp_retiradas??'?'} retirada(s).\n\nO que está hoje no portal será substituído.`))return;
    dash=await post({action:'import',backup:bk});toast('Backup restaurado.');renderHome();
  });
  bindPromoActions($('main'));
}

/* ---------- PROMOÇÕES ---------- */
function renderPromos(){
  const list=dash.promos||[];
  $('main').innerHTML=`<div class="page-head"><div><h1>PROMOÇÕES</h1><p>Só uma promoção pode ficar ativa por vez.</p></div><div class="actions"><button class="btn primary" id="newPromo">NOVA PROMOÇÃO</button></div></div>
  <div class="grid">${list.map(p=>{const pa=partnerOf(p.partner_id),s=p.summary;return `<div class="card promo-card">${logoBox(pa)}<div class="info">${badge(p.phase)}<h3>${esc(p.name)}</h3><p>${esc(pa?.name||'—')} • ${esc(p.gift_name)} • ${money(p.gift_value)} por brinde</p><p>Validade ${date(p.valid_from)} a ${date(p.valid_to)} • Retirada ${date(p.pickup_date)} ${hora(p.pickup_start)}–${hora(p.pickup_end)}</p><p>${s.clients} voucher(s) • brindes ${limitTxt(s)} • retirados ${s.retirados}</p></div><div class="actions"><button class="btn ghost" data-act="open" data-id="${p.id}">ABRIR</button>${promoActions(p,p.phase)}</div></div>`}).join('')||'<div class="card empty">Nenhuma promoção criada.</div>'}</div>`;
  $('newPromo').onclick=()=>promoModal();
  bindPromoActions($('main'));
}

/* ---------- PARCEIROS ---------- */
function renderPartners(){
  $('main').innerHTML=`<div class="page-head"><div><h1>PARCEIROS</h1><p>Empresas parceiras das promoções.</p></div><div class="actions"><button class="btn primary" id="newPartner">NOVO PARCEIRO</button></div></div>
  <div class="grid">${(dash.partners||[]).map(pa=>`<div class="card promo-card">${logoBox(pa)}<div class="info"><h3>${esc(pa.name)}</h3><p>${esc(pa.legal_name||'')}${pa.cnpj?' • CNPJ '+esc(pa.cnpj):''}</p><p>${esc(pa.address||'')}</p><p>${esc(pa.phone||'')}${pa.email?' • '+esc(pa.email):''}</p><p>${pa.hasLogin?`<span class="badge b-ativa">ACESSO: ${esc(pa.login)}</span>`:'<span class="badge">SEM ACESSO AO PORTAL</span>'}</p></div><div class="actions"><button class="btn ghost" data-edit="${pa.id}">EDITAR</button><button class="btn primary" data-login="${pa.id}">${pa.hasLogin?'ALTERAR USUÁRIO E SENHA':'CRIAR USUÁRIO E SENHA'}</button>${pa.hasLogin?`<button class="link" data-nologin="${pa.id}">remover acesso</button>`:''}</div></div>`).join('')||'<div class="card empty">Nenhum parceiro.</div>'}</div>`;
  $('newPartner').onclick=()=>partnerModal();
  $('main').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>partnerModal(partnerOf(b.dataset.edit)));
  $('main').querySelectorAll('[data-login]').forEach(b=>b.onclick=()=>loginModal(partnerOf(b.dataset.login)));
  $('main').querySelectorAll('[data-nologin]').forEach(b=>b.onclick=()=>run(async()=>{if(!confirm('Remover o acesso do parceiro ao portal?'))return;dash=await post({action:'partner_login_remove',id:b.dataset.nologin});renderPartners();toast('Acesso removido.')},b));
}

/* ---------- PROMOÇÃO ABERTA ---------- */
function renderPromo(){
  const d=detail,p=d.promo,pa=d.partner||{},ph=d.phase,s=d.summary;
  const eve=(()=>{const x=new Date(p.pickup_date+'T12:00:00');x.setDate(x.getDate()-1);return x.toISOString().slice(0,10)})();
  const today=d.now.slice(0,10),showReminder=today>=eve&&today<=p.pickup_date&&!ph.finalized;
  let notice='';
  if(ph.code==='retirada_encerrada')notice=`<div class="notice red"><b>Retirada encerrada automaticamente</b> às ${esc(ph.pickupUntil.slice(11))}. Use <b>REATIVAR PROMOÇÃO</b> para estender por mais alguns minutos, ou <b>DESATIVAR PROMOÇÃO</b> para encerrar de vez.</div>`;
  else if(ph.code==='retirada_aberta')notice=`<div class="notice"><b>Retirada aberta</b> até ${esc(ph.pickupUntil.slice(11))}. Depois disso o sistema trava sozinho.</div>`;
  else if(p.active&&!ph.inValidity&&!ph.validityEnded)notice=`<div class="notice">Promoção ativada. O botão PROMO aparece no ERP a partir de ${date(p.valid_from)}.</div>`;
  const q=search.toLowerCase();
  const vs=(d.vouchers||[]).filter(v=>!q||[v.client,v.order_no,voucher(v.order_no),v.phone,v.document].some(x=>String(x||'').toLowerCase().includes(q)));
  const status=v=>v.cancelled_at?['CANCELADO','b-can']:Number(v.retirados)>=Number(v.kits)&&v.kits>0?['RETIRADO','b-ret']:Number(v.retirados)>0?['PARCIAL','b-par']:['PENDENTE','b-pend'];
  $('main').innerHTML=`<div class="page-head"><div><button class="link" id="back">← PROMOÇÕES</button></div><div class="actions"><button class="btn ghost" id="edit">EDITAR PROMOÇÃO</button><button class="btn ghost" id="report">RELATÓRIO PDF</button>${ph.contractAvailable?'<button class="btn primary" id="genContract">GERAR CONTRATO</button>':''}${promoActions(p,ph)}</div></div>
  <div class="promo-hero">${pa.logo?`<img src="${esc(pa.logo)}" alt="${esc(pa.name)}">`:''}<div style="flex:1 1 260px"><h1>${esc(p.name)}</h1><p>${esc(p.gift_name)}${p.gift_description?' — '+esc(p.gift_description):''} • 1 a cada ${money(p.rule)} (até ${p.max_per_client} por cliente)${p.gift_limit?` • limite ${p.gift_limit}`:''}</p><p>Validade ${date(p.valid_from)} a ${date(p.valid_to)} • Parceiro: ${esc(pa.name||'')}</p><p style="margin-top:8px">${badge(ph)}</p></div></div>
  ${notice}
  <div class="grid g3">
    <div class="kpi"><span>DATA DE RETIRADA</span><b style="font-size:32px">${date(p.pickup_date)}</b><small>das ${hora(p.pickup_start)} às ${hora(p.pickup_end)}${p.extended_until?` • estendida até ${esc(p.extended_until.slice(11))}`:''}</small></div>
    <div class="kpi orange"><span>BRINDES RETIRADOS</span><b>${s.retirados}</b></div>
    <div class="kpi green"><span>BRINDES A RETIRAR</span><b>${s.aRetirar}</b></div>
  </div>
  <div class="money-line"><span>Brindes emitidos: <b>${limitTxt(s)}</b></span><span>Valor por brinde: <b>${money(s.valorBrinde)}</b></span><span>A pagar ao parceiro: <b>${money(s.aPagar)}</b></span><span>Previsto: <b>${money(s.previsto)}</b></span><span>Vendas na promoção: <b>${money(s.vendas)}</b></span></div>
  <div class="tabs" role="tablist"><button data-tab="clientes" class="${tab==='clientes'?'on':''}">CLIENTES (${s.clients})</button><button data-tab="contrato" class="${tab==='contrato'?'on':''}">CONTRATO</button></div>
  <div id="tabBody"></div>`;
  $('back').onclick=()=>go('promos');
  $('edit').onclick=()=>promoModal(p);
  $('report').onclick=()=>printDoc('Relatório — '+p.name,reportHTML(d));
  if($('genContract'))$('genContract').onclick=()=>printDoc('Contrato — '+p.name,`<div class="ctr">${esc(p.contract_text||contractText(d))}</div>`);
  bindPromoActions($('main'));
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderPromo()});
  if(tab==='contrato')return renderContract();
  $('tabBody').innerHTML=`<div class="actions" style="justify-content:space-between;margin-bottom:12px"><input id="search" placeholder="Buscar cliente, voucher ou telefone" value="${esc(search)}" style="max-width:320px" aria-label="Buscar"><span class="hint">Para incluir clientes, use o botão PROMO na tela de Pedidos do ERP.</span></div>
  <div class="tablebox"><table class="list"><thead><tr><th>VOUCHER</th><th>CLIENTE</th><th>VALOR</th><th>BRINDES</th><th>RETIRADOS</th><th>STATUS</th><th>AÇÕES</th></tr></thead><tbody>
  ${vs.map(v=>{const [st,cls]=status(v),falta=v.kits-v.retirados,live=!v.cancelled_at;return `<tr class="${live?'':'cancel'}">
    <td data-l="VOUCHER"><b>${voucher(v.order_no)}</b></td>
    <td data-l="CLIENTE" class="full"><b>${esc(v.client)}</b><small class="nw">${esc(v.document||'')}</small><small class="nw">${esc(v.phone||'sem telefone')}</small></td>
    <td data-l="VALOR">${money(v.order_value)}<small>${v.kits_auto} pela regra</small></td>
    <td data-l="BRINDES">${live&&!ph.finalized?`<input class="kits" type="number" min="${v.retirados}" step="1" value="${v.kits}" data-kits="${v.order_no}" aria-label="Brindes de ${esc(v.client)}">`:v.kits}</td>
    <td data-l="RETIRADOS">${v.retirados}</td>
    <td data-l="STATUS"><span class="badge ${cls}">${st}</span>${v.msg_sent_at?`<small><span class="badge b-sent">ENVIADA ${dateTime(v.msg_sent_at)}</span></small>`:''}${v.reminder_sent_at?`<small><span class="badge b-sent">LEMBRETE ${dateTime(v.reminder_sent_at)}</span></small>`:''}</td>
    <td data-l="AÇÕES" class="full acts"><div class="row-actions">${live?`
      ${ph.pickupOpen&&falta>0?`<button class="btn primary sm" data-ret="${v.order_no}">RETIRADA</button>`:''}
      <button class="btn wa sm" data-wa="${v.order_no}" ${v.phone?'':'disabled title="Sem telefone"'}>ENVIAR VIA WHATSAPP</button>
      ${showReminder&&falta>0?`<button class="btn ghost sm" data-rem="${v.order_no}" ${v.phone?'':'disabled'}>LEMBRETE</button>`:''}
      ${v.retirados>0&&!ph.finalized?`<button class="link" data-undo="${v.order_no}">desfazer retirada</button>`:''}
      ${v.retirados==0&&!ph.finalized?`<button class="link" data-rm="${v.order_no}">remover</button>`:''}`:'<small>pedido excluído no ERP</small>'}</div></td></tr>`}).join('')||`<tr><td colspan="7" class="empty">${q?'Nenhum cliente encontrado.':'Nenhum cliente ainda. Use o botão PROMO na tela de Pedidos do ERP.'}</td></tr>`}
  </tbody></table></div>`;
  const si=$('search');si.oninput=()=>{search=si.value;const pos=si.selectionStart;renderPromo();const n=$('search');n.focus();n.setSelectionRange(pos,pos)};
  const tb=$('tabBody'),find=n=>d.vouchers.find(v=>String(v.order_no)===String(n));
  tb.querySelectorAll('[data-kits]').forEach(i=>i.onchange=()=>run(async()=>{detail=await post({action:'kits',promo:p.id,order:i.dataset.kits,kits:i.value});renderPromo();toast('Quantidade atualizada.')}).then(()=>{}));
  tb.querySelectorAll('[data-ret]').forEach(b=>b.onclick=()=>retiradaModal(find(b.dataset.ret)));
  tb.querySelectorAll('[data-wa]').forEach(b=>b.onclick=()=>sendWa(find(b.dataset.wa),'msg'));
  tb.querySelectorAll('[data-rem]').forEach(b=>b.onclick=()=>sendWa(find(b.dataset.rem),'reminder'));
  tb.querySelectorAll('[data-undo]').forEach(b=>b.onclick=()=>run(async()=>{const v=find(b.dataset.undo);if(!confirm(`Desfazer a última retirada de ${v.client}?`))return;detail=await post({action:'undo',promo:p.id,order:v.order_no});renderPromo();toast('Retirada desfeita.')},b));
  tb.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>run(async()=>{const v=find(b.dataset.rm);if(!confirm(`Tirar ${v.client} (voucher ${voucher(v.order_no)}) da promoção?`))return;detail=await post({action:'remove',promo:p.id,order:v.order_no});renderPromo();toast('Cliente removido.')},b));
}

function sendWa(v,kind){
  const d=detail,tpl=kind==='reminder'?d.promo.reminder_template:d.promo.msg_template;
  const text=fillMessage(tpl,{voucher:v,promo:d.promo,partner:d.partner});
  window.open(waLink(v.phone,text),'_blank','noopener');
  post({action:'sent',promo:d.promo.id,order:v.order_no,kind}).then(j=>{detail=j;renderPromo()}).catch(e=>alert(e.message));
}

function retiradaModal(v){
  const falta=v.kits-v.retirados;
  modal(`<h2>RETIRADA</h2><p>${esc(v.client)} • voucher <b>${voucher(v.order_no)}</b> • ${falta} brinde(s) para retirar</p>
  <label for="mq">Brindes retirados agora</label><input id="mq" type="number" min="1" max="${falta}" value="${falta}">
  <p class="err" id="me"></p><div class="modal-foot"><button class="btn ghost" data-close>CANCELAR</button><button class="btn primary" id="mok">CONFIRMAR RETIRADA</button></div>`);
  $('mok').onclick=async()=>{$('mok').disabled=true;try{detail=await post({action:'retirada',promo:detail.promo.id,order:v.order_no,qty:$('mq').value});closeModal();renderPromo();toast('Retirada registrada.')}catch(e){$('me').textContent=e.message}finally{$('mok').disabled=false}};
}

function extendModal(id){
  const d=new Date(Date.now()-3*3600e3+30*60e3);const def=d.toISOString().slice(0,16);
  modal(`<h2>REATIVAR PROMOÇÃO</h2><p>As retiradas voltam a ficar liberadas (para você e para o parceiro) até o horário escolhido. Depois disso o sistema trava de novo sozinho.</p>
  <label for="mu">Retirada liberada até</label><input id="mu" type="datetime-local" value="${def}">
  <p class="err" id="me"></p><div class="modal-foot"><button class="btn ghost" data-close>CANCELAR</button><button class="btn green" id="mok">REATIVAR</button></div>`);
  $('mok').onclick=async()=>{$('mok').disabled=true;try{await post({action:'promo_extend',id,until:$('mu').value});closeModal();toast('Retirada reaberta.');reload()}catch(e){$('me').textContent=e.message}finally{$('mok').disabled=false}};
}

/* ---------- CONTRATO ---------- */
function renderContract(){
  const d=detail,f=d.promo.contract_fields||{};
  const val=k=>esc(f[k]||'');
  $('tabBody').innerHTML=`<div class="card">
  ${d.phase.contractAvailable?'':`<div class="notice">O botão <b>GERAR CONTRATO</b> aparece quando a validade terminar (depois de ${date(d.promo.valid_to)}), já com os números fechados. Você pode preencher e editar antes.</div>`}
  <form id="cf" class="form-grid">
    <div><label for="c1">Prazo de pagamento (dias após a retirada)</label><input id="c1" value="${val('pay_days')}" inputmode="numeric"></div>
    <div><label for="c2">Forma de pagamento</label><input id="c2" value="${val('pay_method')}" placeholder="Pix, boleto, transferência…"></div>
    <div><label for="c3">Assina pela Nova Imagem</label><input id="c3" value="${val('ni_signer')}"></div>
    <div><label for="c4">CPF de quem assina pela Nova Imagem</label><input id="c4" value="${val('ni_signer_cpf')}"></div>
    <div><label for="c5">Assina pelo parceiro</label><input id="c5" value="${val('partner_signer')}"></div>
    <div><label for="c6">CPF de quem assina pelo parceiro</label><input id="c6" value="${val('partner_signer_cpf')}"></div>
    <div><label for="c7">Cidade da assinatura</label><input id="c7" value="${val('city')||'Ponta Grossa/PR'}"></div>
    <div class="full actions"><button class="btn primary">SALVAR CAMPOS</button><button class="btn ghost" type="button" id="editC">EDITAR CONTRATO</button>${d.promo.contract_text?'<span class="badge b-par">TEXTO EDITADO À MÃO</span>':''}</div>
  </form><p class="hint">Campos em branco saem no contrato como linha para preencher à mão. Texto-modelo: vale revisar com o contador ou advogado.</p></div>`;
  const fields=()=>({pay_days:$('c1').value,pay_method:$('c2').value,ni_signer:$('c3').value,ni_signer_cpf:$('c4').value,partner_signer:$('c5').value,partner_signer_cpf:$('c6').value,city:$('c7').value});
  $('cf').onsubmit=ev=>{ev.preventDefault();run(async()=>{detail=await post({action:'contract_save',id:d.promo.id,fields:fields()});renderPromo();toast('Campos do contrato salvos.')})};
  $('editC').onclick=()=>run(async()=>{
    detail=await post({action:'contract_save',id:d.promo.id,fields:fields()});
    const text=detail.promo.contract_text||contractText(detail);
    modal(`<h2>EDITAR CONTRATO</h2><p class="hint">Altere qualquer cláusula ou detalhe. O texto salvo aqui é o que sai no GERAR CONTRATO.</p><textarea id="ct" style="min-height:55vh;font-size:13px">${esc(text)}</textarea>
    <div class="modal-foot"><button class="btn ghost" type="button" id="reset">VOLTAR AO TEXTO PADRÃO</button><button class="btn ghost" data-close>CANCELAR</button><button class="btn primary" id="sv">SALVAR CONTRATO</button></div>`);
    $('reset').onclick=()=>{if(confirm('Descartar suas edições e voltar ao texto padrão (com os dados atuais)?'))$('ct').value=contractText({...detail,promo:{...detail.promo,contract_text:null}})};
    $('sv').onclick=()=>run(async()=>{detail=await post({action:'contract_save',id:d.promo.id,fields:fields(),text:$('ct').value});closeModal();renderPromo();toast('Contrato salvo.')},$('sv'));
  });
}

/* ---------- formulários ---------- */
function promoModal(p){
  const partners=dash?.partners||[];
  if(!partners.length&&!p){alert('Cadastre um parceiro antes de criar a promoção.');return go('partners')}
  const v=(k,def='')=>esc(p?.[k]??def);
  const msg=p?.msg_template||detail?.promo?.msg_template||'';
  modal(`<h2>${p?'EDITAR PROMOÇÃO':'NOVA PROMOÇÃO'}</h2><form id="pf" class="form-grid">
    <div class="full"><label for="f_partner">Parceiro</label><select id="f_partner" required>${(dash?.partners||[detail?.partner]).filter(Boolean).map(pa=>`<option value="${esc(pa.id)}" ${pa.id===p?.partner_id?'selected':''}>${esc(pa.name)}</option>`).join('')}</select></div>
    <div class="full"><label for="f_name">Nome da promoção</label><input id="f_name" required value="${v('name')}"></div>
    <div><label for="f_gift">Tipo do brinde</label><input id="f_gift" required value="${v('gift_name')}" placeholder="KIT ALMOÇO"></div>
    <div><label for="f_desc">Descrição do brinde</label><input id="f_desc" value="${v('gift_description')}" placeholder="carne assada + arroz + maionese"></div>
    <div><label for="f_val">Valor do brinde (pago pela Nova Imagem, R$)</label><input id="f_val" type="number" min="0" step="0.01" required value="${v('gift_value',0)}"></div>
    <div><label for="f_rule">Regra: 1 brinde a cada (R$)</label><input id="f_rule" type="number" min="0.01" step="0.01" required value="${v('rule',2800)}"></div>
    <div><label for="f_max">Máximo de brindes por cliente</label><input id="f_max" type="number" min="1" step="1" required value="${v('max_per_client',3)}"></div>
    <div><label for="f_lim">Limite de brindes da promoção</label><input id="f_lim" type="number" min="1" step="1" value="${v('gift_limit')}" placeholder="em branco = sem limite"></div>
    <fieldset class="full"><legend>VALIDADE (compras)</legend><div class="form-grid"><div><label for="f_vf">De</label><input id="f_vf" type="date" required value="${v('valid_from')}"></div><div><label for="f_vt">Até</label><input id="f_vt" type="date" required value="${v('valid_to')}"></div></div></fieldset>
    <fieldset class="full"><legend>RETIRADA DOS BRINDES</legend><div class="form-grid"><div class="full"><label for="f_pd">Data</label><input id="f_pd" type="date" required value="${v('pickup_date')}"></div><div><label for="f_ps">Das</label><input id="f_ps" type="time" required value="${v('pickup_start','09:00')}"></div><div><label for="f_pe">Às</label><input id="f_pe" type="time" required value="${v('pickup_end','17:00')}"></div></div></fieldset>
    <div class="full"><label for="f_msg">Mensagem de WhatsApp (aviso)</label><textarea id="f_msg" style="min-height:220px">${esc(msg)}</textarea></div>
    <div class="full"><label for="f_rem">Mensagem de lembrete (véspera)</label><textarea id="f_rem">${esc(p?.reminder_template||detail?.promo?.reminder_template||'')}</textarea><p class="hint">Campos preenchidos sozinhos: ${esc(PLACEHOLDERS)}. Em branco = texto padrão.</p></div>
  </form><p class="err" id="me"></p><div class="modal-foot">${p&&!(detail?.summary?.clients)?'<button class="btn red" type="button" id="del">EXCLUIR</button>':''}<button class="btn ghost" data-close>CANCELAR</button><button class="btn primary" id="sv">SALVAR</button></div>`);
  $('sv').onclick=async()=>{
    const body={action:'promo_save',id:p?.id,partner_id:$('f_partner').value,name:$('f_name').value,gift_name:$('f_gift').value,gift_description:$('f_desc').value,gift_value:$('f_val').value,rule:$('f_rule').value,max_per_client:$('f_max').value,gift_limit:$('f_lim').value,valid_from:$('f_vf').value,valid_to:$('f_vt').value,pickup_date:$('f_pd').value,pickup_start:$('f_ps').value,pickup_end:$('f_pe').value,msg_template:$('f_msg').value,reminder_template:$('f_rem').value};
    $('sv').disabled=true;try{const j=await post(body);detail=j;closeModal();toast('Promoção salva.');go('promo',j.id||p.id)}catch(e){$('me').textContent=e.message}finally{$('sv').disabled=false}
  };
  if($('del'))$('del').onclick=()=>run(async()=>{if(!confirm('Excluir esta promoção?'))return;dash=await post({action:'promo_delete',id:p.id,force:true});closeModal();detail=null;go('promos')});
}

function partnerModal(pa){
  const v=k=>esc(pa?.[k]||'');
  modal(`<h2>${pa?'EDITAR PARCEIRO':'NOVO PARCEIRO'}</h2><form class="form-grid">
    <div><label for="p_name">Nome do parceiro</label><input id="p_name" required value="${v('name')}"></div>
    <div><label for="p_legal">Razão social</label><input id="p_legal" value="${v('legal_name')}"></div>
    <div><label for="p_cnpj">CNPJ</label><input id="p_cnpj" value="${v('cnpj')}"></div>
    <div><label for="p_phone">Contato (telefone)</label><input id="p_phone" value="${v('phone')}"></div>
    <div><label for="p_email">E-mail</label><input id="p_email" type="email" value="${v('email')}"></div>
    <div><label for="p_color">Cor da marca</label><input id="p_color" type="color" value="${v('color')||'#9e0b0f'}" style="height:46px;padding:4px"></div>
    <div class="full"><label for="p_addr">Endereço (vai na mensagem ao cliente)</label><input id="p_addr" value="${v('address')}"></div>
    <div class="full"><label for="p_logo">Logomarca</label><div class="actions" style="align-items:center">${logoBox(pa)}<input id="p_logo" type="file" accept="image/png,image/jpeg,image/webp" style="max-width:320px">${pa?.logo?'<button class="link" type="button" id="p_nologo">tirar logomarca</button>':''}</div><p class="hint">PNG com fundo transparente fica melhor.</p></div>
  </form><p class="err" id="me"></p><div class="modal-foot">${pa?'<button class="btn red" type="button" id="del">EXCLUIR</button>':''}<button class="btn ghost" data-close>CANCELAR</button><button class="btn primary" id="sv">SALVAR</button></div>`);
  let logo;
  $('p_logo').onchange=async()=>{const f=$('p_logo').files[0];if(!f)return;try{logo=await shrink(f);$('modalCard').querySelector('.logo-box').innerHTML=`<img src="${logo}" alt="">`}catch(e){$('me').textContent=e.message}};
  if($('p_nologo'))$('p_nologo').onclick=()=>{logo='';$('modalCard').querySelector('.logo-box').innerHTML=`<b>${esc(pa.name)}</b>`};
  $('sv').onclick=async()=>{
    $('sv').disabled=true;
    try{
      let j=await post({action:'partner_save',id:pa?.id,name:$('p_name').value,legal_name:$('p_legal').value,cnpj:$('p_cnpj').value,phone:$('p_phone').value,email:$('p_email').value,address:$('p_addr').value,color:$('p_color').value});
      if(logo!==undefined)j=await post({action:'partner_logo',id:j.id||pa.id,logo});
      dash=j;closeModal();toast('Parceiro salvo.');view==='partners'?renderPartners():reload();
    }catch(e){$('me').textContent=e.message}finally{$('sv').disabled=false}
  };
  if($('del'))$('del').onclick=()=>run(async()=>{if(!confirm(`Excluir o parceiro ${pa.name}?`))return;dash=await post({action:'partner_delete',id:pa.id});closeModal();renderPartners()});
}

function loginModal(pa){
  modal(`<h2>${pa.hasLogin?'ALTERAR':'CRIAR'} USUÁRIO E SENHA</h2><p>Acesso de <b>${esc(pa.name)}</b> ao portal do parceiro: <b>parceiro.novaimagemcortinas.com.br</b></p>
  <form class="form-grid"><div><label for="u_l">Usuário</label><input id="u_l" value="${esc(pa.login||pa.name.split(' ')[0])}" autocomplete="off"></div><div><label for="u_p">Senha (mínimo 8 caracteres)</label><input id="u_p" type="text" autocomplete="new-password"></div></form>
  <p class="hint">Anote e passe ao parceiro. Por segurança a senha não fica visível depois de salva.</p><p class="err" id="me"></p>
  <div class="modal-foot"><button class="btn ghost" data-close>CANCELAR</button><button class="btn primary" id="sv">SALVAR ACESSO</button></div>`);
  $('sv').onclick=async()=>{
    const pass=$('u_p').value;if(pass.length<8){$('me').textContent='A senha precisa ter pelo menos 8 caracteres.';return}
    $('sv').disabled=true;try{dash=await post({action:'partner_login',id:pa.id,login:$('u_l').value,passHash:await sha256(pass)});closeModal();renderPartners();toast('Acesso do parceiro salvo.')}catch(e){$('me').textContent=e.message}finally{$('sv').disabled=false}
  };
}

// V19.8.3: excluir promoção pelo botão. Sem clientes: só confirma. Com clientes: baixa backup e pede para digitar EXCLUIR.
async function deletePromo(id){
  const p=(detail?.promo?.id===id?{...detail.promo,summary:detail.summary}:null)||(dash?.promos||[]).find(x=>x.id===id);
  const name=p?.name||'esta promoção',s=p?.summary||{},clients=Number(s.clients)||0,ret=Number(s.retirados)||0;
  if(!clients&&!ret){if(!confirm(`Excluir "${name}"? Isso não pode ser desfeito.`))return}
  else{
    if(!confirm(`"${name}" tem ${clients} cliente(s) e ${ret} brinde(s) retirado(s).\n\nExcluir apaga a promoção, os vouchers e as retiradas. Antes, o sistema baixa um backup automaticamente. Continuar?`))return;
    await downloadBackup('ANTES-DE-EXCLUIR-');
    if((prompt('Para confirmar, digite EXCLUIR:')||'').trim().toUpperCase()!=='EXCLUIR'){toast('Exclusão cancelada.');return}
  }
  dash=await post({action:'promo_delete',id,force:true});
  detail=null;toast('Promoção excluída.');go('promos');
}
async function downloadBackup(prefix){
  const bk=await api({},'?export=1');
  const blob=new Blob([JSON.stringify(bk,null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=`backup-promo-${prefix}${new Date().toISOString().slice(0,16).replace(/[T:]/g,'-')}.json`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  toast('Backup baixado.');
}
/* reduz a logomarca para no máximo 600 px (cabe no banco) */
function shrink(file){return new Promise((ok,fail)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);let u=c.toDataURL('image/png');if(u.length>650000)u=c.toDataURL('image/webp',.9);if(u.length>650000)return fail(new Error('Imagem muito pesada. Use uma logomarca menor.'));URL.revokeObjectURL(img.src);ok(u)};img.onerror=()=>fail(new Error('Não consegui ler essa imagem.'));img.src=URL.createObjectURL(file)})}

/* ---------- modal ---------- */
function modal(html){$('modalCard').innerHTML=html;$('modal').classList.remove('hidden');$('modalCard').querySelectorAll('[data-close]').forEach(b=>b.onclick=e=>{e.preventDefault();closeModal()});const f=$('modalCard').querySelector('input,select,textarea');if(f)f.focus()}
function closeModal(){$('modal').classList.add('hidden');$('modalCard').innerHTML=''}
$('modal').addEventListener('mousedown',e=>{if(e.target===$('modal'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').classList.contains('hidden'))closeModal()});

if(token)start();else logout();
})();
