/* NOVA IMAGEM V19.8.0 — Botão PROMO na tela de Pedidos (portal promocional).
   Aparece só para ERIC.DELGOBO, só com uma promoção ATIVA e dentro da validade.
   Nome, CPF/CNPJ, telefone e valor são lidos do pedido no servidor. */
(function(){
'use strict';
const OWNER='ERIC.DELGOBO';
const isOwner=()=>{try{return currentUsername()===OWNER}catch(_){return false}};
let state=null,loadedAt=0,loading=null;
function load(force){
  if(loading)return loading;
  if(!force&&state&&Date.now()-loadedAt<60000)return Promise.resolve(state);
  loading=api('promo?current=1').then(j=>{state={button:!!j.promoButton,name:j.promo?.name||'',orders:new Set((j.orders||[]).map(String))};loadedAt=Date.now();return state})
    .catch(()=>{state={button:false,orders:new Set()};return state}).finally(()=>{loading=null});
  return loading;
}
function decorate(){
  const tb=document.getElementById('ordersTable');if(!tb)return;
  tb.querySelectorAll('[data-order-promo]').forEach(b=>{if(!state?.button){b.previousSibling?.nodeType===3&&b.previousSibling.remove();b.remove()}});
  if(!isOwner()||!state?.button)return;
  tb.querySelectorAll('[data-order-open]').forEach(open=>{
    const n=String(Number(open.dataset.orderOpen));
    let btn=open.parentElement.querySelector('[data-order-promo]');
    if(!btn){
      btn=document.createElement('button');btn.type='button';btn.dataset.orderPromo=n;btn.className='btn';
      btn.style.cssText='background:#9e0b0f;color:#fff;border:0;font-weight:800;letter-spacing:.5px';
      btn.onclick=()=>send(n,btn);
      open.insertAdjacentElement('afterend',btn);open.insertAdjacentText('afterend',' ');
    }
    const done=state.orders.has(n);
    btn.textContent=done?'✓ PROMO':'PROMO';btn.style.opacity=done?'.6':'1';
    btn.title=done?`Cliente já está na promoção ${state.name}`:`Enviar cliente para a promoção ${state.name}`;
  });
}
async function send(n,btn){
  if(state.orders.has(n))return alert(`Esse pedido já está na promoção ${state.name}.`);
  if(!confirm(`Enviar o cliente do pedido ${n.padStart(6,'0')} para a promoção ${state.name}?`))return;
  btn.disabled=true;
  try{
    const j=await api('promo',{method:'POST',body:JSON.stringify({action:'add',order:Number(n)})});
    state.orders.add(n);
    const k=Number(j.voucher?.kits||0);
    alert(j.already?'Esse pedido já estava na promoção.':`${j.voucher.client} entrou na promoção ${j.promo} com ${k} brinde${k===1?'':'s'} (${j.gift}).\nVoucher: ${n.padStart(6,'0')}${j.warning?'\n\n'+j.warning:''}`);
  }catch(e){alert(e.message);await load(true)}
  finally{btn.disabled=false;decorate()}
}
const prevRender=renderOrders;
renderOrders=function(){
  const r=prevRender.apply(this,arguments);
  try{if(isOwner()){decorate();load().then(decorate)}}catch(e){console.warn('V19.8.0 PROMO',e)}
  return r;
};
})();
