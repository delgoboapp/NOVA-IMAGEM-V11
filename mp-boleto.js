/* =============================================================================
   Nova Imagem • V19.3.0 • Boleto Mercado Pago
   - Condição BOLETO NA ENTREGA (30 DIAS): valor do crédito à vista (taxa de 1x).
   - Pedidos › Inserir pagamento: quadro "Boleto • Mercado Pago" → GERAR BOLETO.
     Pede/complete os dados do pagador (o MP exige CPF/CNPJ, e-mail e endereço),
     com CEP que preenche rua, bairro, cidade e UF. Os dados ficam no cadastro do cliente.
   - O boleto vence em até 29 dias (limite real do MP). Pago → baixa automática igual ao link.
   ========================================================================== */
(function(){
'use strict';
const VERSION='V19.3.3';
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const r2=n=>Math.round((Number(n)||0)*100)/100;
const pad=n=>String(n).padStart(6,'0');
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const plusDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const fD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?`${m[3]}/${m[2]}/${m[1]}`:''};
const fDT=s=>{try{return new Date(s).toLocaleDateString('pt-BR')}catch(_){return s||''}};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();

function clientOf(o){return (db.clients||[]).find(c=>norm(c.name)===norm(o.client))||null}
function boletoDue(o){
  const plan=o.paymentPlan||{},paid=(o.payments||[]).filter(p=>/BOLETO/.test(p.method||'')).reduce((a,p)=>a+Number(p.value||0),0);
  const base=Number(plan.boletoAmount)>0?Math.max(0,Number(plan.boletoAmount)-paid):orderBalance(o);
  return r2(Math.min(orderBalance(o),base));
}
function phoneOf(o){let d=String(o.contact||clientOf(o)?.contact||'').replace(/\D/g,'');if(d.length===10||d.length===11)d='55'+d;return /^55\d{10,11}$/.test(d)?d:''}
function waText(o,rec){
  const first=String(o.client||'').trim().split(/\s+/)[0]||'';
  return `Olá${first?' '+first:''}! Aqui é da Nova Imagem Cortinas. Segue o boleto do seu pedido nº ${pad(o.numero)}: ${BR(rec.value)}, vencimento ${fDT(rec.expiresAt)}.${rec.barcode?`\nLinha digitável: ${rec.barcode}`:''}${rec.url?`\nBoleto: ${rec.url}`:''}`;
}
function resultHtml(o,rec){
  const ph=phoneOf(o),msg=encodeURIComponent(waText(o,rec));
  return `${rec.barcode?`<label class="field">Linha digitável<input readonly value="${E(rec.barcode)}" style="font-family:monospace"></label>`:''}
  <div class="actions" style="flex-wrap:wrap">${rec.barcode?`<button type="button" class="btn secondary" data-bol-copy="${E(rec.barcode)}">COPIAR LINHA DIGITÁVEL</button>`:''}
  ${rec.url?`<a class="btn secondary" target="_blank" rel="noopener" href="${E(rec.url)}">ABRIR / IMPRIMIR BOLETO</a>`:''}
  <a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${msg}">ENVIAR NO WHATSAPP${ph?'':' (escolher contato)'}</a></div>`;
}
function bindCopy(root){root.querySelectorAll('[data-bol-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.bolCopy);b.textContent='✔ COPIADO'}catch(_){prompt('Copie:',b.dataset.bolCopy)}})}

/* --------------------------------------------- formulário do pagador + emissão */
function payerForm(o,value,dueDate){
  const c=clientOf(o)||{};
  const v=(a,b)=>E(a||b||'');
  openModal(`<h2>Gerar boleto • Pedido ${pad(o.numero)}</h2>
  <div class="kpis"><div class="kpi"><span>Valor</span><strong>${BR(value)}</strong></div><div class="kpi"><span>Vencimento</span><strong>${fD(dueDate)}</strong></div></div>
  <p class="muted">O Mercado Pago exige estes dados do pagador. O que você completar aqui fica salvo no cadastro do cliente.</p>
  <div class="grid two">
    <label class="field">Nome / razão social<input id="bolName" value="${v(o.client)}"></label>
    <label class="field">CPF / CNPJ<input id="bolDoc" value="${v(o.document,c.document)}" inputmode="numeric"></label>
    <label class="field">E-mail<input id="bolEmail" type="email" value="${v(c.email,o.email)}" placeholder="se o cliente não tiver, use o da loja"></label>
    <label class="field">CEP<input id="bolCep" value="${v(o.cep,c.cep)}" inputmode="numeric"></label>
    <label class="field">Rua<input id="bolStreet" value="${v(o.street,c.street)}"></label>
    <label class="field">Número<input id="bolNumber" value="${v(o.number,c.number)}" placeholder="S/N"></label>
    <label class="field">Bairro<input id="bolNeigh" value="${v(o.neighborhood,c.neighborhood)}"></label>
    <label class="field">Cidade<input id="bolCity" value="${v(c.city,'')}"></label>
    <label class="field">UF<input id="bolUf" value="${v(c.uf||c.state,'')}" maxlength="2" style="text-transform:uppercase"></label>
  </div>
  <p id="bolMsg" class="muted"></p>
  <div class="actions"><button class="btn primary" id="bolGo">EMITIR BOLETO</button><button class="btn ghost" id="bolBack">VOLTAR</button></div>`);
  const cep=$('bolCep');
  const lookup=async()=>{const d=String(cep.value).replace(/\D/g,'');if(d.length!==8)return;$('bolMsg').textContent='Buscando CEP...';
    try{const r=await fetch('https://viacep.com.br/ws/'+d+'/json/');const j=await r.json();if(j.erro)throw 0;
      if(!$('bolStreet').value.trim())$('bolStreet').value=j.logradouro||'';if(!$('bolNeigh').value.trim())$('bolNeigh').value=j.bairro||'';
      $('bolCity').value=j.localidade||$('bolCity').value;$('bolUf').value=j.uf||$('bolUf').value;$('bolMsg').textContent='CEP encontrado.'}
    catch(_){$('bolMsg').textContent='Não achei o CEP; preencha cidade e UF.'}};
  cep.addEventListener('blur',lookup);if(!$('bolCity').value)lookup();
  $('bolBack').onclick=()=>{try{closeModal()}catch(_){}openPayment(o.numero)};
  $('bolGo').onclick=async()=>{
    const payer={name:$('bolName').value,document:$('bolDoc').value,email:$('bolEmail').value,zip:$('bolCep').value,street:$('bolStreet').value,number:$('bolNumber').value||'S/N',neighborhood:$('bolNeigh').value,city:$('bolCity').value,uf:$('bolUf').value.toUpperCase()};
    const b=$('bolGo');b.disabled=true;b.textContent='EMITINDO...';
    try{
      const d=await api('mercadopago?action=boleto',{method:'POST',body:JSON.stringify({orderNo:o.numero,value,dueDate,payer})});
      // Guarda os dados no cliente (para o próximo boleto) e o boleto no pedido.
      let c=clientOf(o);
      if(c){Object.assign(c,{email:payer.email.trim(),city:payer.city.trim(),uf:payer.uf.trim(),document:c.document||payer.document,cep:c.cep||payer.zip,street:c.street||payer.street,number:c.number||payer.number,neighborhood:c.neighborhood||payer.neighborhood,updatedAt:new Date().toISOString()})}
      o.paymentLinks=(o.paymentLinks||[]).map(l=>l.kind==='boleto'&&l.status==='ABERTO'?{...l,status:'SUBSTITUÍDO'}:l);
      const rec={id:d.linkId,kind:'boleto',paymentId:String(d.paymentId||''),url:d.url||'',barcode:d.barcode||'',value,installments:1,client:o.client||'',status:'ABERTO',createdAt:new Date().toISOString(),createdBy:currentUsername(),expiresAt:d.expiresAt};
      o.paymentLinks.push(rec);
      try{addOrderEvent(o,'BOLETO EMITIDO',`${BR(value)} • vence ${fDT(d.expiresAt)} • Mercado Pago`)}catch(_){}
      try{audit('FINANCEIRO','BOLETO EMITIDO',`PEDIDO ${o.numero}`,`${BR(value)} • vence ${fDT(d.expiresAt)} • pagamento MP ${d.paymentId}`)}catch(_){}
      queueSave();
      openModal(`<h2>Boleto emitido • Pedido ${pad(o.numero)}</h2>
        <div class="kpis"><div class="kpi"><span>Cliente</span><strong>${E(o.client||'')}</strong></div><div class="kpi"><span>Valor</span><strong>${BR(value)}</strong></div><div class="kpi"><span>Vencimento</span><strong>${fDT(d.expiresAt)}</strong></div></div>
        ${resultHtml(o,rec)}
        <p class="muted" style="margin-top:10px">Quando o cliente pagar (o boleto compensa em 1 a 2 dias úteis), o sistema dá baixa sozinho no pedido e lança o valor líquido na conta MERCADO PAGO - NOVA IMAGEM.${d.replaced?' O boleto anterior em aberto deste pedido foi cancelado.':''}</p>
        <div class="actions"><button class="btn ghost" id="bolClose">FECHAR</button></div>`);
      bindCopy($('modalBody'));$('bolClose').onclick=()=>{try{closeModal()}catch(_){}};
    }catch(e){$('bolMsg').innerHTML=`<b style="color:#c0392b">${E(e.message)}</b>`;b.disabled=false;b.textContent='EMITIR BOLETO'}
  };
}

/* ---------------------------------------------------------- cancelar boleto */
async function cancelBoleto(o,rec,btn){
  if(!rec)return;
  if(!confirm(`Cancelar o boleto de ${BR(rec.value)} (vencimento ${fDT(rec.expiresAt)}) do pedido ${pad(o.numero)}?\n\nDepois de cancelado, o cliente não consegue mais pagar este boleto.`))return;
  if(btn){btn.disabled=true;btn.textContent='CANCELANDO...'}
  try{
    await api('mercadopago?action=cancel',{method:'POST',body:JSON.stringify({linkId:rec.id})});
    rec.status='CANCELADO';rec.cancelledAt=new Date().toISOString();rec.cancelledBy=currentUsername();
    try{addOrderEvent(o,'BOLETO CANCELADO',`${BR(rec.value)} • vencimento ${fDT(rec.expiresAt)}`)}catch(_){}
    try{audit('FINANCEIRO','CANCELAR BOLETO',`PEDIDO ${o.numero}`,`${BR(rec.value)} • pagamento MP ${rec.paymentId||''}`)}catch(_){}
    queueSave();
  }catch(e){alert('Boleto não cancelado: '+e.message);if(btn){btn.disabled=false;btn.textContent='CANCELAR BOLETO'}return}
  try{closeModal()}catch(_){}openPayment(o.numero);
}

/* ------------------------------------------------- Inserir pagamento: quadro */
function boletoBox(o){
  if(!$('paySave')||$('bolBox'))return;
  const due=boletoDue(o),plan=o.paymentPlan||{},isBol=o.paymentCondition==='boleto';
  const bols=(o.paymentLinks||[]).filter(l=>l.kind==='boleto').slice().reverse();
  const open=bols.find(l=>l.status==='ABERTO'&&!(l.expiresAt&&Date.parse(l.expiresAt)<Date.now()));
  const box=document.createElement('div');box.id='bolBox';
  box.style.cssText='margin:14px 0;padding:12px;border:1px solid #e3d9c4;border-radius:10px;background:#fbf8f1';
  box.innerHTML=`<strong>Boleto • Mercado Pago</strong>
  ${open?`<div style="margin-top:6px">Boleto em aberto: <b>${BR(open.value)}</b> • vence ${fDT(open.expiresAt)}</div>${resultHtml(o,open)}<button type="button" class="btn danger" data-bol-cancel="${E(open.id)}" style="margin-top:6px">CANCELAR BOLETO</button>`:''}
  <div class="grid two" style="margin-top:8px">
    <label class="field">Valor do boleto<input id="bolValue" type="number" min="0.01" step="0.01" value="${due.toFixed(2)}" ${isBol&&Number(plan.boletoAmount)>0?'readonly':''}></label>
    <label class="field">Vencimento (até 29 dias)<input id="bolDue" type="date" min="${plusDays(1)}" max="${plusDays(29)}" value="${plusDays(29)}"></label>
  </div>
  <p class="muted" style="font-size:12px;margin:4px 0">${isBol?'Condição BOLETO NA ENTREGA: valor do crédito à vista, já calculado no pedido.':'Este pedido não é BOLETO NA ENTREGA: o boleto sai pelo valor informado, sem acréscimo.'}${open?' Emitir outro cancela o boleto em aberto.':''}</p>
  <button type="button" class="btn secondary" id="bolNew">${open?'EMITIR NOVO BOLETO':'GERAR BOLETO'}</button>
  ${bols.length?`<details style="margin-top:8px"><summary>Boletos emitidos (${bols.length})</summary><table class="table" style="margin-top:6px"><tr><th>Emitido</th><th>Valor</th><th>Vencimento</th><th>Status</th><th></th></tr>${bols.map(l=>`<tr><td>${fDT(l.createdAt)}</td><td>${BR(l.value)}</td><td>${fDT(l.expiresAt)}</td><td>${E(l.status==='ABERTO'&&Date.parse(l.expiresAt)<Date.now()?'VENCIDO':l.status)}</td><td>${l.status==='ABERTO'?`<button type="button" class="btn ghost" data-bol-cancel="${E(l.id)}">CANCELAR</button>`:''}</td></tr>`).join('')}</table></details>`:''}`;
  const anchor=$('mpPayLink')||$('paySave');anchor.before(box);bindCopy(box);
  box.querySelectorAll('[data-bol-cancel]').forEach(b=>b.onclick=()=>cancelBoleto(o,(o.paymentLinks||[]).find(l=>l.id===b.dataset.bolCancel),b));
  $('bolNew').onclick=()=>{
    const value=r2($('bolValue').value),dueDate=$('bolDue').value;
    if(!(value>0))return alert('Informe o valor do boleto.');
    if(value>orderBalance(o)+0.005)return alert(`O boleto não pode passar do saldo devedor (${BR(orderBalance(o))}).`);
    if(!dueDate||dueDate<plusDays(1)||dueDate>plusDays(29))return alert('O vencimento tem que ser entre amanhã e 29 dias (limite do Mercado Pago).');
    if(open&&!confirm('Já existe um boleto em aberto. Emitir outro vai cancelar o anterior. Continuar?'))return;
    payerForm(o,value,dueDate);
  };
}
if(typeof openPayment==='function'){
  const prev=openPayment;
  openPayment=function(n){const r=prev.apply(this,arguments);try{const o=(db.orders||[]).find(x=>Number(x.numero)===Number(n));if(o)boletoBox(o)}catch(err){console.warn('V19.3 boleto',err)}return r};
}

/* --------------------------------------- Converter em pedido: aviso do boleto */
if(typeof convertQuote==='function'){
  const prev=convertQuote;
  convertQuote=function(){
    const r=prev.apply(this,arguments);
    try{
      const sel=$('convCond'),go=$('convGo');if(!sel||!go||$('bolHint'))return r;
      const hint=document.createElement('p');hint.id='bolHint';hint.className='notice';hint.style.marginTop='8px';
      hint.innerHTML='<b>BOLETO NA ENTREGA:</b> o boleto é gerado na entrega/instalação em <b>Pedidos › Inserir pagamento › GERAR BOLETO</b> e vence em até 30 dias (o Mercado Pago aceita no máximo 29). O valor é o do crédito à vista.';
      (go.closest('.actions')||go).after(hint);
      const upd=()=>{hint.style.display=sel.value==='boleto'?'':'none'};sel.addEventListener('change',upd);upd();
    }catch(err){console.warn('V19.3 aviso boleto',err)}
    return r;
  };
}

try{companySettings().version=VERSION}catch(_){}
const stamp=()=>{document.querySelectorAll('.footer span').forEach(s=>{if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION)});document.title=document.title.replace(/V[\d.]+/,VERSION)};
stamp();setTimeout(stamp,1800);
})();
