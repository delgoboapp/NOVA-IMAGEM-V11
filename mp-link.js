/* =============================================================================
   Nova Imagem • V19.1.0 • Link de pagamento Mercado Pago com baixa automática
   1) Converter em pedido: com condição CRÉDITO (1x a 18x) ou ENTRADA + PARCELAMENTO
      aparece o botão GERAR LINK DE PAGAMENTO (gera o pedido e o link juntos).
      O link já sai com o valor do cliente (à vista + taxa) e o nº de parcelas escolhido.
   2) Pedido › Inserir pagamento: quadro do link (gerar novo, copiar, WhatsApp, status).
   3) Baixa automática: quando o MP aprova, o servidor lança na conta MERCADO PAGO
      (valor do cliente − taxa = líquido). Este arquivo, ao sincronizar, registra o
      pagamento no pedido com o valor PAGO PELO CLIENTE (contrato/pedido/NF).
   ========================================================================== */
(function(){
'use strict';
const VERSION='V19.3.0';
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const r2=n=>Math.round((Number(n)||0)*100)/100;
const ACCOUNT='MERCADO PAGO - NOVA IMAGEM';
const pad=n=>String(n).padStart(6,'0');
const fmtDT=iso=>{try{return new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}catch(_){return iso||''}};

/* ------------------------------------------------------------- utilidades */
function mpPaid(o){return (o.payments||[]).filter(p=>p.mpPaymentId).reduce((a,p)=>a+Number(p.value||0),0)}
// Quanto do pedido ainda deve ser cobrado no cartão e em quantas parcelas.
function cardDue(o){
  const plan=o.paymentPlan||{},n=Number(plan.installments||o.installments||0);
  if(n>0&&Number(plan.cardAmount)>0){
    return {value:r2(Math.min(orderBalance(o),Math.max(0,Number(plan.cardAmount)-mpPaid(o)))),installments:Math.min(18,n),fromPlan:true};
  }
  return {value:r2(orderBalance(o)),installments:1,fromPlan:false};
}
function clientPhone(o){
  const tryDigits=v=>{let d=String(v||'').replace(/\D/g,'');if(d.length===10||d.length===11)d='55'+d;return /^55\d{10,11}$/.test(d)?d:''};
  let d=tryDigits(o.contact);if(d)return d;
  const c=(db.clients||[]).find(x=>String(x.name||x.client||'').trim().toUpperCase()===String(o.client||'').trim().toUpperCase());
  return c?tryDigits(c.phone||c.contact||c.whatsapp):'';
}
function waMessage(o,rec){
  const first=String(o.client||'').trim().split(/\s+/)[0]||'';
  const parc=rec.installments>1?` em até ${rec.installments}x no cartão de crédito`:' no cartão de crédito';
  return `Olá${first?' '+first:''}! Aqui é da Nova Imagem Cortinas. Segue o link para pagamento do seu pedido nº ${pad(o.numero)} (${BR(rec.value)}${parc}): ${rec.url}\nO link vale por 7 dias.`;
}
function linkStatusBadge(rec){
  const s=rec.status||'';const cls=s==='PAGO'?'':s==='ABERTO'?'blue':'warn';
  const label=s==='ABERTO'&&rec.expiresAt&&Date.parse(rec.expiresAt)<Date.now()?'EXPIRADO':s;
  return `<span class="badge ${cls}">${E(label||'-')}</span>`;
}

/* --------------------------------------------------- criar link no servidor */
async function createLink(o,value,installments){
  const d=await api('mercadopago?action=link',{method:'POST',body:JSON.stringify({orderNo:o.numero,client:o.client||'',value,installments})});
  o.paymentLinks=(o.paymentLinks||[]).map(l=>l.status==='ABERTO'&&l.kind!=='boleto'?{...l,status:'SUBSTITUÍDO'}:l);
  const rec={id:d.linkId,preferenceId:d.id||'',url:d.url,value,installments,client:o.client||'',status:'ABERTO',createdAt:new Date().toISOString(),createdBy:currentUsername(),expiresAt:d.expiresAt};
  o.paymentLinks.push(rec);
  try{addOrderEvent(o,'LINK DE PAGAMENTO',`${BR(value)} • ${installments}x • Mercado Pago • válido até ${fmtDT(d.expiresAt)}`)}catch(_){}
  try{audit('FINANCEIRO','LINK DE PAGAMENTO',`PEDIDO ${o.numero}`,`${BR(value)} • ${installments}x • ${d.url}`)}catch(_){}
  queueSave();
  return rec;
}
function linkActionsHtml(o,rec){
  const phone=clientPhone(o),msg=encodeURIComponent(waMessage(o,rec));
  const wa=phone?`https://wa.me/${phone}?text=${msg}`:`https://wa.me/?text=${msg}`;
  return `<div style="word-break:break-all;margin:8px 0"><a href="${E(rec.url)}" target="_blank" rel="noopener">${E(rec.url)}</a></div>
  <div class="actions" style="flex-wrap:wrap"><button type="button" class="btn secondary" data-mp-copy="${E(rec.url)}">COPIAR LINK</button><a class="btn primary" target="_blank" rel="noopener" href="${wa}">ENVIAR NO WHATSAPP${phone?'':' (escolher contato)'}</a></div>`;
}
function bindCopy(root){
  (root||document).querySelectorAll('[data-mp-copy]').forEach(b=>b.onclick=async()=>{const url=b.dataset.mpCopy;try{await navigator.clipboard.writeText(url);b.textContent='✔ COPIADO'}catch(_){prompt('Copie o link:',url)}});
}
function showLinkModal(o,rec,intro){
  openModal(`<h2>Link de pagamento • Pedido ${pad(o.numero)}</h2>
  ${intro?`<p class="notice">${intro}</p>`:''}
  <div class="kpis"><div class="kpi"><span>Cliente</span><strong>${E(o.client||'-')}</strong></div><div class="kpi"><span>Valor do link</span><strong>${BR(rec.value)}</strong></div><div class="kpi"><span>Parcelas</span><strong>até ${rec.installments}x</strong></div></div>
  ${linkActionsHtml(o,rec)}
  <p class="muted" style="margin-top:10px">Só cartão de crédito. Vale por 7 dias. Quando o cliente pagar, o sistema dá baixa sozinho no pedido e lança o valor líquido na conta ${ACCOUNT}.</p>
  <div class="actions"><button type="button" class="btn ghost" id="mpLinkClose">FECHAR</button></div>`);
  bindCopy($('modalBody'));
  $('mpLinkClose').onclick=()=>{try{closeModal()}catch(_){}};
}

/* ------------------------------------- 1) Converter em pedido: botão do link */
function waitFor(test,ms){return new Promise(res=>{const t0=Date.now();const tick=()=>{let v=null;try{v=test()}catch(_){}if(v)return res(v);if(Date.now()-t0>ms)return res(null);setTimeout(tick,200)};tick()})}
if(typeof convertQuote==='function'){
  const prevConvert=convertQuote;
  convertQuote=function(n){
    const r=prevConvert.apply(this,arguments);
    try{
      const go=$('convGo'),sel=$('convCond');if(!go||!sel||$('mpConvLink'))return r;
      const q=(db.quotes||[]).find(x=>Number(x.numero)===Number(n));if(!q)return r;
      const btn=document.createElement('button');btn.type='button';btn.id='mpConvLink';btn.className='btn primary';btn.textContent='GERAR LINK DE PAGAMENTO';
      btn.title='Gera o pedido e o link do Mercado Pago com o valor do cliente e as parcelas escolhidas';
      go.after(btn);
      const hint=document.createElement('p');hint.id='mpConvHint';hint.className='muted';hint.style.marginTop='6px';
      hint.textContent='GERAR LINK DE PAGAMENTO cria o pedido e o link do Mercado Pago de uma vez, com o valor da parte no cartão.';
      btn.closest('.actions')?.after(hint);
      const update=()=>{const c=sel.value,show=c.startsWith('card')||c==='mixed';btn.style.display=show?'':'none';hint.style.display=show?'':'none';btn.disabled=go.disabled};
      ['change','input'].forEach(ev=>{sel.addEventListener(ev,update);$('convDiscount')?.addEventListener(ev,update);$('convEntry')?.addEventListener(ev,update);$('convMixedInstallments')?.addEventListener(ev,update)});
      update();
      btn.onclick=async()=>{
        if($('convChecklistOk')&&!$('convChecklistOk').checked)return alert('Confira o checklist e autorize a geração do pedido.');
        const before=new Set((db.orders||[]).map(o=>o.id));
        btn.disabled=true;btn.textContent='GERANDO PEDIDO...';
        go.click();
        // Espera o pedido novo (com o plano de pagamento já gravado). Se foi para aprovação de desconto, não haverá pedido.
        const o=await waitFor(()=>(db.orders||[]).find(x=>!before.has(x.id)&&Number(x.quoteNumber)===Number(q.numero)&&x.paymentPlan&&typeof conversionInProgress!=='undefined'&&!conversionInProgress),30000);
        if(!o){if($('mpConvLink')){btn.disabled=false;btn.textContent='GERAR LINK DE PAGAMENTO'}return}
        const due=cardDue(o);
        if(!(due.value>0))return alert('Pedido gerado, mas não há valor no cartão para gerar link.');
        try{
          const rec=await createLink(o,due.value,due.installments);
          showLinkModal(o,rec,`Pedido ${pad(o.numero)} gerado. Envie o link ao cliente:`);
        }catch(e){
          alert(`Pedido ${pad(o.numero)} gerado, mas o link não foi criado: ${e.message}\n\nVocê pode gerar o link depois em Pedidos › Inserir pagamento.`);
        }
      };
    }catch(err){console.warn('V19.1 botão link na conversão',err)}
    return r;
  };
}

/* ---------------------------------- 2) Inserir pagamento: quadro do link MP */
function payLinkBox(o){
  if(!$('paySave')||$('mpPayLink'))return;
  const due=cardDue(o),links=(o.paymentLinks||[]).filter(l=>l.url&&l.kind!=='boleto').slice().reverse();
  const open=links.find(l=>l.status==='ABERTO'&&!(l.expiresAt&&Date.parse(l.expiresAt)<Date.now()));
  const box=document.createElement('div');box.id='mpPayLink';
  box.style.cssText='margin:14px 0;padding:12px;border:1px solid #cde3df;border-radius:10px;background:#f3faf8';
  box.innerHTML=`<strong>Link de pagamento • Mercado Pago</strong>
  ${open?`<div style="margin-top:6px">Link em aberto: <b>${BR(open.value)}</b> em até ${open.installments}x • válido até ${fmtDT(open.expiresAt)}</div>${linkActionsHtml(o,open)}`:''}
  <div class="grid two" style="margin-top:8px">
    <label class="field">Valor do link<input id="mpPlValue" type="number" min="0.01" step="0.01" value="${due.value.toFixed(2)}" ${due.fromPlan?'readonly':''}></label>
    <label class="field">Parcelas<select id="mpPlInst" ${due.fromPlan?'disabled':''}>${Array.from({length:18},(_,i)=>`<option value="${i+1}" ${i+1===due.installments?'selected':''}>${i+1}x</option>`).join('')}</select></label>
  </div>
  <p class="muted" style="font-size:12px;margin:4px 0">${due.fromPlan?`Valor e parcelas vêm da condição do pedido (${E(paymentConditionLabel(o.paymentCondition,o))}). A taxa do cartão já está embutida.`:'Pedido sem condição de crédito: o link cobra o valor informado, sem acréscimo, e a taxa do Mercado Pago sai da loja.'}${open?' Gerar um novo link encerra o link em aberto.':''}</p>
  <button type="button" class="btn secondary" id="mpPlGo">${open?'GERAR NOVO LINK':'GERAR LINK DE PAGAMENTO'}</button>
  ${links.length?`<details style="margin-top:8px"><summary>Links gerados (${links.length})</summary><table class="table" style="margin-top:6px"><tr><th>Criado</th><th>Valor</th><th>Parc.</th><th>Status</th></tr>${links.map(l=>`<tr><td>${fmtDT(l.createdAt)}</td><td>${BR(l.value)}</td><td>${l.installments}x</td><td>${linkStatusBadge(l)}</td></tr>`).join('')}</table></details>`:''}`;
  $('paySave').before(box);bindCopy(box);
  $('mpPlGo').onclick=async()=>{
    const value=r2($('mpPlValue').value),inst=Number($('mpPlInst').value);
    if(!(value>0))return alert('Informe o valor do link.');
    if(value>orderBalance(o)+0.005)return alert(`O link não pode passar do saldo devedor (${BR(orderBalance(o))}).`);
    if(open&&!confirm('Já existe um link em aberto. Gerar um novo vai encerrar o anterior. Continuar?'))return;
    const b=$('mpPlGo');b.disabled=true;b.textContent='GERANDO...';
    try{const rec=await createLink(o,value,inst);showLinkModal(o,rec)}
    catch(e){alert('Link não criado: '+e.message);b.disabled=false;b.textContent='GERAR LINK DE PAGAMENTO'}
  };
}
if(typeof openPayment==='function'){
  const prevOpenPayment=openPayment;
  openPayment=function(n){
    const r=prevOpenPayment.apply(this,arguments);
    try{const o=(db.orders||[]).find(x=>Number(x.numero)===Number(n));if(o)payLinkBox(o)}catch(err){console.warn('V19.1 link no pagamento',err)}
    sync();
    return r;
  };
}

/* ------------------------------------------------ 3) Sincronização / baixa */
let syncing=false,lastSync=0;
async function sync(force){
  if(syncing||typeof token==='undefined'||!token)return;
  if(!force&&Date.now()-lastSync<60000)return;
  if(typeof cloudLoaded!=='undefined'&&!cloudLoaded)return;
  syncing=true;lastSync=Date.now();
  try{
    const d=await api('mercadopago?action=sync',{method:'POST',body:JSON.stringify({deep:!!force})});
    let changed=false;
    const byLink=new Map((d.links||[]).map(l=>[l.id,l]));
    for(const o of db.orders||[]){
      for(const l of o.paymentLinks||[]){
        const s=byLink.get(l.id);if(!s)continue;
        const st=s.expired?'EXPIRADO':s.status;
        if(st&&l.status!==st&&!(l.status==='PAGO')){l.status=st;changed=true}
      }
    }
    for(const p of d.payments||[]){
      const o=(db.orders||[]).find(x=>Number(x.numero)===Number(p.order_no));if(!o)continue;
      const already=(o.payments||[]).find(x=>String(x.mpPaymentId)===String(p.payment_id));
      if(p.status==='APPROVED'&&!already){
        const value=r2(p.gross);if(!(value>0))continue;
        o.payments=o.payments||[];
        o.payments.push({id:'mp-'+p.payment_id,mpPaymentId:String(p.payment_id),mpLinkId:p.link_id,value,date:p.local_date||today(),method:/^ticket/.test(p.method||'')?'BOLETO • MERCADO PAGO':'CARTÃO • LINK MERCADO PAGO',
          notes:`${/^ticket/.test(p.method||'')?'boleto':(p.installments||1)+'x'} • taxa MP ${BR(p.fee)} • líquido ${BR(p.net)}`,by:'MERCADO PAGO',at:new Date().toISOString(),cashAccount:ACCOUNT,mpNet:p.net,mpFee:p.fee});
        const l=(o.paymentLinks||[]).find(x=>x.id===p.link_id);if(l)l.status='PAGO';
        try{addOrderEvent(o,'RECEBIMENTO REGISTRADO',`${BR(value)} • ${/^ticket/.test(p.method||'')?'boleto':'cartão '+(p.installments||1)+'x • link'} Mercado Pago • líquido ${BR(p.net)} em ${ACCOUNT}`)}catch(_){}
        try{audit('FINANCEIRO','RECEBIMENTO AUTOMÁTICO',`PEDIDO ${o.numero}`,`Mercado Pago ${p.payment_id} • cliente ${BR(value)} • taxa ${BR(p.fee)} • líquido ${BR(p.net)}`)}catch(_){}
        // Confere se a taxa real cobriu o preço à vista.
        const plan=o.paymentPlan||{};
        if(!/^ticket/.test(p.method||'')&&plan.cardAmount&&Math.abs(Number(plan.cardAmount)-value)<0.02){
          const expectedNet=r2(Number(plan.cardAmount)-Number(plan.cardFeeAmount||0));
          if(p.net+0.009<expectedNet){
            const msg=`Pedido ${pad(o.numero)}: o Mercado Pago cobrou ${BR(p.fee)} de taxa; a tabela previa ${BR(plan.cardFeeAmount)}. A loja recebeu ${BR(p.net)} (esperado ${BR(expectedNet)}). Confira as TAXAS DE PARCELAMENTO.`;
            try{addOrderEvent(o,'ATENÇÃO • TAXA MAIOR QUE A TABELA',msg)}catch(_){}
            notify(msg);
          }
        }
        notify(`${/^ticket/.test(p.method||'')?'🧾 Boleto pago':'💳 Pagamento aprovado'} no Mercado Pago: pedido ${pad(o.numero)} • ${E(o.client||'')} • ${BR(value)}`);
        changed=true;
      }
      if(already&&['REFUNDED','CHARGED_BACK','CANCELLED'].includes(p.status)&&!already.mpReversalFlag){
        already.mpReversalFlag=p.status;
        const msg=`Pedido ${pad(o.numero)}: o pagamento ${p.payment_id} do Mercado Pago ficou ${p.status==='REFUNDED'?'ESTORNADO':p.status==='CHARGED_BACK'?'CONTESTADO (chargeback)':'CANCELADO'}. Confira o pedido e a conta ${ACCOUNT}.`;
        try{addOrderEvent(o,'ATENÇÃO • MERCADO PAGO',msg)}catch(_){}
        notify(msg);changed=true;
      }
    }
    if(changed){queueSave();try{renderAll()}catch(_){}}
  }catch(e){if(!/MP_ACCESS_TOKEN/.test(e.message))console.warn('V19.1 sincronização Mercado Pago',e.message)}
  finally{syncing=false}
}
function notify(msg){
  try{
    let box=$('mpToast');
    if(!box){box=document.createElement('div');box.id='mpToast';box.style.cssText='position:fixed;right:18px;bottom:18px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:380px';document.body.appendChild(box)}
    const t=document.createElement('div');t.style.cssText='background:#0f4c45;color:#fff;padding:12px 14px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:14px;cursor:pointer';
    t.innerHTML=msg;t.onclick=()=>t.remove();box.appendChild(t);setTimeout(()=>t.remove(),20000);
  }catch(_){}
}
if(typeof loadCloud==='function'){
  const prevLoad=loadCloud;
  loadCloud=async function(){const r=await prevLoad.apply(this,arguments);setTimeout(()=>sync(true),1500);return r};
}
setInterval(()=>{if(document.visibilityState==='visible')sync()},3*60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
window.niMercadoPagoSync=()=>sync(true);

/* ------------------------------------------------------------- versão */
try{companySettings().version=VERSION}catch(_){}
const stamp=()=>{document.querySelectorAll('.footer span').forEach(s=>{if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION)});document.title=document.title.replace(/V[\d.]+/,VERSION)};
stamp();setTimeout(stamp,1200);
})();
