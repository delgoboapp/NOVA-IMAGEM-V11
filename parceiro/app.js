/* V19.8.0 — Portal do parceiro. Retirada só com voucher + 4 últimos dígitos do CPF/CNPJ. */
(function(){
'use strict';
const {esc,money,date,voucher,hora,reportHTML,printDoc}=window.PromoShared;
const KEY='promoPartnerToken';
const $=id=>document.getElementById(id);
let token=sessionStorage.getItem(KEY)||'',me=JSON.parse(sessionStorage.getItem(KEY+'P')||'null'),list=null,detail=null,promoId=sessionStorage.getItem(KEY+'Promo')||'',found=null;

async function api(opts={},q=''){
  const r=await fetch('/api/parceiro'+q,{...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token}});
  const j=await r.json().catch(()=>({}));
  if(r.status===401){logout(j.error);throw new Error(j.error||'Sessão expirada.')}
  if(!r.ok)throw Object.assign(new Error(j.error||'Falha na comunicação.'),{status:r.status});
  return j;
}
const post=b=>api({method:'POST',body:JSON.stringify(b)});
async function sha256(t){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(t)));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}
function toast(m){const t=$('toast');t.textContent=m;t.classList.remove('hidden');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.add('hidden'),3500)}
function logout(msg){token='';sessionStorage.removeItem(KEY);sessionStorage.removeItem(KEY+'P');$('app').classList.add('hidden');$('login').classList.remove('hidden');$('lErr').textContent=msg||''}

$('loginForm').onsubmit=async ev=>{
  ev.preventDefault();$('lErr').textContent='';$('lBtn').disabled=true;
  try{
    const r=await fetch('/api/parceiro',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',login:$('lUser').value,passHash:await sha256($('lPass').value)})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Usuário ou senha inválidos.');
    token=j.token;me=j.partner;sessionStorage.setItem(KEY,token);sessionStorage.setItem(KEY+'P',JSON.stringify(me));$('lPass').value='';start();
  }catch(e){$('lErr').textContent=e.message}finally{$('lBtn').disabled=false}
};

async function start(){
  $('login').classList.add('hidden');$('app').classList.remove('hidden');
  try{
    list=await api();me=list.partner;
    document.documentElement.style.setProperty('--accent',me.color||'#9e0b0f');
    if(!list.promos.some(p=>p.id===promoId))promoId=(list.promos.find(p=>p.phase.code==='retirada_aberta')||list.promos[0]||{}).id||'';
    if(promoId){detail=await api({},'?promo='+encodeURIComponent(promoId));sessionStorage.setItem(KEY+'Promo',promoId)}
    render();
  }catch(e){if(token)$('app').innerHTML=`<p class="err">${esc(e.message)}</p>`}
}

function render(){
  const top=`<div class="ptop"><div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">${me.logo?`<img src="${esc(me.logo)}" alt="${esc(me.name)}">`:''}<div class="who">${esc(me.name)}<small>Promoção em parceria com a Nova Imagem Cortinas e Persianas</small></div></div><div class="actions">${detail?'<button class="btn pbtn" id="exp">EXPORTAR RELATÓRIO (PDF)</button>':''}<button class="btn ghost" id="out">SAIR</button></div></div>`;
  if(!detail){$('app').innerHTML=top+`<div class="panel empty">Nenhuma promoção disponível no momento.</div>`;bindTop();return}
  const p=detail.promo,ph=detail.phase,s=detail.summary;
  const many=list.promos.length>1?`<div class="panel"><label for="sel">Promoção</label><select id="sel">${list.promos.map(x=>`<option value="${esc(x.id)}" ${x.id===p.id?'selected':''}>${esc(x.name)} — ${esc(x.phase.label)}</option>`).join('')}</select></div>`:'';
  let pickup;
  if(ph.pickupOpen)pickup=`<div class="panel"><h2 class="display" style="font-size:22px;margin-bottom:12px">RETIRADA DE BRINDE</h2>
    <form class="pick" id="pf"><div class="srch"><label for="v">Nome do cliente ou nº do voucher</label><input id="v" autocomplete="off" required placeholder="Digite o nome ou o voucher" role="combobox" aria-autocomplete="list" aria-controls="sug" aria-expanded="false"><div id="sug" class="sug hidden" role="listbox"></div></div><div><label for="k">4 últimos dígitos do CPF</label><input id="k" inputmode="numeric" maxlength="4" autocomplete="off" required placeholder="0000"></div><button class="btn pbtn" id="chk">CONFERIR</button></form>
    <p class="err" id="pe" role="alert"></p><div id="found"></div><p class="hint">Retirada liberada até ${esc(ph.pickupUntil.slice(11))} de ${date(p.pickup_date)}.</p></div>`;
  else if(ph.finalized||ph.pickupClosed)pickup=`<div class="closed">RETIRADAS ENCERRADAS. O sistema de retirada foi desativado no horário limite.</div>`;
  else pickup=`<div class="panel"><b>Retiradas em ${date(p.pickup_date)}, das ${hora(p.pickup_start)} às ${hora(p.pickup_end)}.</b><p class="hint">O campo de retirada aparece aqui automaticamente nesse horário. Fora dele não é possível retirar.</p></div>`;
  const st=v=>Number(v.retirados)>=Number(v.kits)?['RETIRADO','b-ret']:Number(v.retirados)>0?['PARCIAL','b-par']:['PENDENTE','b-pend'];
  $('app').innerHTML=top+many+`
  <div class="panel" style="background:#141414;color:#fff"><h1 class="display" style="font-size:28px">${esc(p.name)}</h1><p style="color:#ccc;margin:6px 0 0">${esc(p.gift_name)}${p.gift_description?' — '+esc(p.gift_description):''} • ${esc(ph.label)}</p></div>
  <div class="grid g3" style="margin-bottom:16px">
    <div class="kpi"><span>DATA DE RETIRADA</span><b style="font-size:30px">${date(p.pickup_date)}</b><small>das ${hora(p.pickup_start)} às ${hora(p.pickup_end)}</small></div>
    <div class="kpi orange"><span>BRINDES RETIRADOS</span><b>${s.retirados}</b></div>
    <div class="kpi green"><span>BRINDES A RETIRAR</span><b>${s.aRetirar}</b></div>
  </div>
  <div class="panel" style="display:flex;flex-wrap:wrap;gap:8px 24px"><span>Valor por brinde: <b>${money(s.valorBrinde)}</b></span><span>Valor a receber da Nova Imagem (${s.retirados} retirados): <b>${money(s.aPagar)}</b></span></div>
  ${pickup}
  <div class="tablebox"><table class="list" style="min-width:560px"><thead><tr><th>VOUCHER</th><th>CLIENTE</th><th>BRINDES</th><th>RETIRADOS</th><th>STATUS</th></tr></thead><tbody>
  ${detail.vouchers.map(v=>{const [t,c]=st(v);return `<tr><td data-l="VOUCHER"><b>${voucher(v.order_no)}</b></td><td data-l="CLIENTE">${esc(v.client)}</td><td data-l="BRINDES">${v.kits}</td><td data-l="RETIRADOS">${v.retirados}</td><td data-l="STATUS"><span class="badge ${c}">${t}</span></td></tr>`}).join('')||'<tr><td colspan="5" class="empty">Nenhum voucher.</td></tr>'}
  </tbody></table></div>`;
  bindTop();
  if($('sel'))$('sel').onchange=async()=>{promoId=$('sel').value;start()};
  if($('pf')){$('pf').onsubmit=lookup;setupSearch()}
}
function bindTop(){
  $('out').onclick=()=>logout();
  if($('exp'))$('exp').onclick=()=>printDoc('Relatório — '+detail.promo.name,reportHTML({...detail,partner:me},{partnerView:true}));
}

/* busca por nome ou voucher: mostra os clientes que batem; o parceiro escolhe um */
let chosen=null;
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function matches(q){
  const n=norm(q),d=q.replace(/\D/g,'');if(!n)return [];
  return detail.vouchers.filter(v=>(d&&d===q.trim().replace(/\s/g,'')&&String(v.order_no).includes(String(Number(d))))||norm(v.client).includes(n)).slice(0,8);
}
function setupSearch(){
  const inp=$('v'),box=$('sug');
  const pick=v=>{chosen=v;inp.value=`${v.client} — voucher ${voucher(v.order_no)}`;box.classList.add('hidden');inp.setAttribute('aria-expanded','false');$('k').focus()};
  inp.oninput=()=>{
    chosen=null;$('found').innerHTML='';$('pe').textContent='';
    const list=matches(inp.value);
    if(!inp.value.trim()){box.classList.add('hidden');return}
    box.innerHTML=list.length?list.map((v,i)=>{const f=v.kits-v.retirados;return `<button type="button" role="option" data-i="${i}"><b>${esc(v.client)}</b><span>voucher ${voucher(v.order_no)} • ${f>0?f+' para retirar':'já retirado'}</span></button>`}).join(''):'<p>Nenhum cliente encontrado.</p>';
    box.classList.remove('hidden');inp.setAttribute('aria-expanded','true');
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(list[Number(b.dataset.i)]));
  };
  inp.onkeydown=e=>{if(e.key==='Enter'&&!chosen){const l=matches(inp.value);if(l.length===1){e.preventDefault();pick(l[0])}}if(e.key==='Escape')box.classList.add('hidden')};
  document.addEventListener('click',e=>{if(!e.target.closest('.srch'))box.classList.add('hidden')});
}
async function lookup(ev){
  ev.preventDefault();$('pe').textContent='';$('found').innerHTML='';
  if(!chosen){const l=matches($('v').value);if(l.length===1)chosen=l[0];else{$('pe').textContent=l.length?'Mais de um cliente encontrado: escolha um na lista.':'Cliente ou voucher não encontrado nesta promoção.';return}}
  $('chk').disabled=true;
  const order=chosen.order_no,key=$('k').value;
  try{
    const j=await post({action:'lookup',promo:detail.promo.id,order,key});found={...j.voucher,key};
    const v=found;
    $('found').innerHTML=v.falta>0?`<div class="found"><div><b>${esc(v.client)}</b><div>Voucher ${voucher(v.order_no)} • ${v.falta} brinde(s) para retirar</div></div><div class="actions" style="align-items:end">${v.falta>1?`<div><label for="q">Quantidade</label><input id="q" type="number" min="1" max="${v.falta}" value="${v.falta}" style="width:90px"></div>`:''}<button class="btn green" id="ok">CONFIRMAR RETIRADA</button></div></div>`
      :`<div class="found" style="border-color:#999"><div><b>${esc(v.client)}</b><div>Todos os brindes deste voucher já foram retirados.</div></div></div>`;
    if($('ok'))$('ok').onclick=confirmRet;
  }catch(e){$('pe').textContent=e.message}finally{$('chk').disabled=false}
}
async function confirmRet(){
  $('ok').disabled=true;
  try{
    detail=await post({action:'retirada',promo:detail.promo.id,order:found.order_no,key:found.key,qty:$('q')?$('q').value:found.falta});
    toast(`Retirada registrada: ${found.client}.`);found=null;chosen=null;render();$('v')?.focus();
  }catch(e){$('pe').textContent=e.message;$('ok').disabled=false}
}

if(token&&me)start();else logout();
})();
