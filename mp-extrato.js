/* =============================================================================
   Nova Imagem • V19.2.0 • Extrato do Mercado Pago na conta MERCADO PAGO - NOVA IMAGEM
   - Gestão › Contas: clique no nome da conta MERCADO PAGO - NOVA IMAGEM (nº de pendências ao lado).
   - Uma vez por dia (primeiro gestor que abrir o sistema) e no botão ATUALIZAR AGORA,
     o sistema pede ao MP o relatório de Liberações e importa cada movimento.
   - O saldo do sistema passa a bater com o do MP; cada movimento de fora do sistema
     fica "A CLASSIFICAR" até você dizer o que foi (venda de pedido, fornecedor,
     conta pessoal, transferência, estorno...).
   ========================================================================== */
(function(){
'use strict';
const VERSION='V19.4.3';
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const pad=n=>String(n).padStart(6,'0');
const fDate=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?`${m[3]}/${m[2]}/${m[1]}`:(s||'-')};
const fDT=s=>{try{return new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}catch(_){return s||'-'}};
const ACCOUNT='MERCADO PAGO - NOVA IMAGEM';
const gestor=()=>{try{return isGestor()}catch(_){return false}};
// Chamada própria: mostra o motivo real do erro (status HTTP e começo da resposta), em vez de "falha na comunicação".
async function call(action,body){
  let r,text='';
  try{r=await fetch('/api/mpextrato?action='+action,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});text=await r.text()}
  catch(e){throw Error('Sem conexão com o servidor ('+e.message+')')}
  let j=null;try{j=JSON.parse(text)}catch(_){}
  if(!r.ok||!j){const raw=String(text||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,300);throw Error((j&&j.error)||`HTTP ${r.status} do servidor${raw?': '+raw:''}`)}
  return j;
}

const DESC={payment:'Venda / recebimento',refund:'Estorno de venda',chargeback:'Contestação (chargeback)',dispute:'Disputa',payout:'Saque / transferência para banco',
  credit_payment:'Pagamento de crédito MP',shipping:'Frete',fee_release_in_advance:'Taxa de antecipação',money_transfer:'Transferência / Pix',
  reserve_for_refund:'Reserva para estorno',reserve_for_payment:'Reserva para pagamento',reserve_for_debt_payment:'Reserva para dívida'};
const descLabel=d=>DESC[String(d||'').toLowerCase()]||String(d||'-').replace(/_/g,' ');
const TYPES_IN=[['PEDIDO','Venda de um pedido (dar baixa)'],['TRANSF_RECEBIDA','Transferência vinda de outra conta da loja'],['OUTRA_ENTRADA','Outra entrada']];
const TYPES_OUT=[['FORNECEDOR','Pagamento de fornecedor / despesa da loja'],['PESSOAL','Conta pessoal (Eric / Luiz / Eliane)'],['TRANSFERENCIA','Transferência para outra conta da loja'],['ESTORNO','Estorno / devolução de venda'],['TAXA','Taxa / tarifa do Mercado Pago'],['OUTRA_SAIDA','Outra saída']];

let last=null,polling=null;

/* ------------------------------------------------------- botão na tela Contas */
// As opções do Mercado Pago ficam escondidas: aparecem só ao clicar no nome da conta
// "MERCADO PAGO - NOVA IMAGEM" no cartão da tela Contas (com o nº de pendências ao lado).
function ensureButton(){
  if(!gestor())return;
  const title=[...document.querySelectorAll('#ni144Accounts .card .card-title')].find(t=>t.textContent.replace(/\s*\d+\s*$/,'').trim()===ACCOUNT);
  if(!title)return;
  if(!title.dataset.mpx){
    title.dataset.mpx='1';title.style.cursor='pointer';title.style.textDecoration='underline';title.title='Clique para abrir o extrato e as opções do Mercado Pago';
    title.onclick=openPanel;
  }
  const n=(last?.open||[]).length;
  let badge=title.querySelector('.mpx-badge');
  if(n){if(!badge){badge=document.createElement('span');badge.className='mpx-badge';badge.style.cssText='background:#c0392b;color:#fff;border-radius:10px;padding:1px 7px;margin-left:6px;font-size:11px;text-decoration:none;display:inline-block';title.appendChild(badge)}badge.textContent=n;badge.title=n+' movimento(s) para classificar'}
  else if(badge)badge.remove();
}

/* ------------------------------------------------------------------ painel */
async function openPanel(){
  openModal('<h2>Extrato Mercado Pago</h2><p class="muted">Carregando...</p>');
  try{last=await call('status');render()}catch(e){$('modalBody').innerHTML=`<h2>Extrato Mercado Pago</h2><p class="notice">${E(e.message)}</p>`}
}
function render(){
  const st=last,body=$('modalBody');if(!body||!st)return;ensureButton();
  if(!st.configured){body.innerHTML=`<h2>Extrato Mercado Pago</h2><p class="notice">Falta cadastrar <code>MP_ACCESS_TOKEN</code> no Cloudflare (Settings › Variables and secrets) e fazer um novo deploy.</p>`;return}
  if(!st.cutoff){
    body.innerHTML=`<h2>Extrato Mercado Pago • ativar</h2>
    <p>A partir de qual dia o sistema deve importar os movimentos do Mercado Pago? Tudo o que aconteceu <b>antes</b> dessa data fica como está hoje na conta ${ACCOUNT}.</p>
    <div class="grid two"><label class="field">Importar a partir de<input id="mpxCutoff" type="date" value="${today()}"></label></div>
    <p class="muted">Depois da primeira importação, o sistema mostra o saldo do Mercado Pago no início desse dia, pra você acertar a diferença uma única vez.</p>
    <button class="btn primary" id="mpxActivate">ATIVAR E IMPORTAR</button>`;
    $('mpxActivate').onclick=()=>start($('mpxCutoff').value);return;
  }
  const lastRep=(st.reports||[])[0],waiting=(st.reports||[]).some(r=>r.status==='SOLICITADO');
  const firstImported=(st.reports||[]).filter(r=>r.status==='IMPORTADO').slice(-1)[0];
  const diff=st.mpBalance==null?null:Math.round((st.mpBalance-st.systemBalance)*100)/100;
  // Relatório "velho": gerado há mais de 1 hora — o saldo do MP pode ter mudado depois.
  const stale=st.mpBalanceAt&&Date.now()-Date.parse(st.mpBalanceAt)>3600e3;
  const open=st.open||[];
  body.innerHTML=`<h2>Extrato Mercado Pago</h2>
  <div class="kpis">
    <div class="kpi"><span>Saldo no sistema</span><strong>${BR(st.systemBalance)}</strong></div>
    <div class="kpi"><span>Saldo no Mercado Pago${st.mpBalanceAt?' (relatório gerado em '+fDT(st.mpBalanceAt)+')':''}</span><strong>${st.mpBalance==null?'—':BR(st.mpBalance)}</strong></div>
    <div class="kpi"><span>Diferença</span><strong style="color:${diff&&Math.abs(diff)>=0.01?'#c0392b':'#23683c'}">${diff==null?'—':BR(diff)}</strong></div>
  </div>
  ${stale&&!waiting?`<p class="notice">⚠ O último relatório do Mercado Pago foi gerado em <b>${fDT(st.mpBalanceAt)}</b>. Movimentos depois desse horário ainda não estão no sistema: clique em <b>ATUALIZAR AGORA</b> antes de conferir ou acertar o saldo.</p>`:''}
  ${diff&&Math.abs(diff)>=0.01?`<p class="notice">Os saldos não batem por ${BR(diff)}. ${firstImported?.initial_balance!=null?`No início da importação (${fDT(firstImported.begin_date)}) o Mercado Pago tinha ${BR(firstImported.initial_balance)}. `:''}Se a diferença vem de antes da data de início (ou de algo que não vai aparecer no extrato), use <b>CONFIRMAR ACERTO PELO MP</b>. Fica registrado na auditoria.</p>`:''}
  <div class="actions" style="margin-top:6px">${waiting?`<button class="btn secondary" disabled>CONFIRMAR ACERTO PELO MP</button><span class="muted" style="align-self:center">aguarde a importação do relatório em andamento</span>`:!(st.mpBalance>0)&&st.mpBalance!=null?`<button class="btn secondary" disabled>CONFIRMAR ACERTO PELO MP</button><span class="muted" style="align-self:center">saldo do MP zerado no relatório: clique em ATUALIZAR AGORA antes de acertar</span>`:st.mpBalance==null?`<button class="btn secondary" disabled title="Disponível depois da primeira importação do extrato">CONFIRMAR ACERTO PELO MP</button><span class="muted" style="align-self:center">disponível depois da primeira importação</span>`:Math.abs(diff)<0.01?`<button class="btn secondary" disabled>${stale?'SALDOS IGUAIS NO RELATÓRIO DE '+fDT(st.mpBalanceAt)+' — ATUALIZE':'✔ SALDO CONFERE COM O MP'}</button>`:`<button class="btn primary" id="mpxAdjust">CONFIRMAR ACERTO PELO MP</button>`}</div>
  <p class="muted" style="margin-top:10px">Importando desde ${fDate(st.cutoff&&new Date(Date.parse(st.cutoff)-3*3600e3).toISOString())} • última atualização: ${lastRep?fDT(lastRep.imported_at||lastRep.requested_at)+' ('+E(lastRep.status)+(lastRep.status==='IMPORTADO'?`, ${lastRep.new_rows||0} novo(s)`:'')+')':'nenhuma'}
  ${lastRep?.status==='FALHOU'?`<br><b style="color:#c0392b">Falhou: ${E(lastRep.error||'')}</b>`:''}</p>
  ${st.paused?'<p class="notice">⏸ <b>Consultas automáticas pausadas.</b> O sistema não pede nem confere relatórios sozinho até você retomar. ATUALIZAR AGORA continua funcionando.</p>':''}
  <div class="actions"><button class="btn primary" id="mpxNow" ${waiting?'disabled':''}>${waiting?'AGUARDANDO O MERCADO PAGO...':'ATUALIZAR AGORA'}</button><button class="btn ghost" id="mpxDiag">TESTAR CONEXÃO</button><button class="btn ghost" id="mpxPause">${st.paused?'▶ RETOMAR CONSULTAS':'⏸ PAUSAR CONSULTAS'}</button></div>
  <div id="mpxDiagOut"></div>
  ${waiting?'<p class="muted">O Mercado Pago leva de alguns segundos a alguns minutos pra gerar o relatório. Pode fechar esta janela: o sistema confere sozinho e avisa quando importar.</p>':''}
  <div class="card-title" style="margin-top:14px">A CLASSIFICAR (${open.length})</div>
  ${open.length?`<div class="table-wrap"><table class="table"><tr><th>Data</th><th>Movimento</th><th>Detalhe</th><th style="text-align:right">Valor</th><th></th></tr>
  ${open.map(r=>{const isIn=r.credit>0;return `<tr><td>${fDate(r.local_date)}</td><td><span class="badge ${r.status==='A_CONCILIAR'?'blue':'warn'}">${r.status==='A_CONCILIAR'?'A CONCILIAR':'PENDENTE'}</span><br>${E(descLabel(r.description))}</td>
    <td style="font-size:12px">${E([r.method,r.method_type,r.installments>1?r.installments+'x':'',r.pos,r.source_id?'ID '+r.source_id:''].filter(Boolean).join(' • '))}${isIn&&r.fee?`<br>bruto ${BR(r.gross)} • taxa ${BR(r.fee)} • líquido ${BR(r.credit)}`:''}</td>
    <td style="text-align:right;white-space:nowrap;color:${isIn?'#23683c':'#c0392b'}"><b>${isIn?'+ '+BR(r.gross):'− '+BR(r.debit)}</b></td>
    <td><button class="btn secondary" data-mpx-class="${E(r.id)}">CLASSIFICAR</button></td></tr>`}).join('')}</table></div>`:'<p class="muted">Nada pendente. 👍</p>'}
  ${(st.recent||[]).length?`<details style="margin-top:10px"><summary>Últimos classificados (${st.recent.length})</summary><table class="table" style="margin-top:6px"><tr><th>Data</th><th>Movimento</th><th>Classificado como</th><th style="text-align:right">Valor</th></tr>${st.recent.map(r=>`<tr><td>${fDate(r.local_date)}</td><td>${E(descLabel(r.description))}</td><td>${E(r.status==='AUTO_LINK'?'Link de pagamento (automático)':(([...TYPES_IN,...TYPES_OUT].find(t=>t[0]===r.category)||[,r.category])[1]))}${r.order_no?' • pedido '+pad(r.order_no):''}${r.note?' • '+E(r.note):''}</td><td style="text-align:right">${r.credit>0?'+ '+BR(r.gross):'− '+BR(r.debit)}</td></tr>`).join('')}</table></details>`:''}`;
  if($('mpxNow'))$('mpxNow').onclick=()=>start();
  if($('mpxDiag'))$('mpxDiag').onclick=diag;
  if($('mpxPause'))$('mpxPause').onclick=async()=>{try{last=await call('pause',{paused:!st.paused});if(last.paused&&polling){clearInterval(polling);polling=null}render()}catch(e){alert(e.message)}};
  if($('mpxAdjust'))$('mpxAdjust').onclick=()=>adjust(st);
  body.querySelectorAll('[data-mpx-class]').forEach(b=>b.onclick=()=>classifyForm((st.open||[]).find(r=>r.id===b.dataset.mpxClass)));
}

/* ------------------------------------------------------ importar / acertar */
async function start(cutoff){
  try{
    const b=$('mpxNow')||$('mpxActivate');if(b){b.disabled=true;b.textContent='SOLICITANDO...'}
    await call('start',cutoff?{cutoff}:{});
    last=await call('status');render();poll(true);
  }catch(e){alert('Não foi possível atualizar: '+e.message);try{last=await call('status');render()}catch(_){}}
}
function poll(force){
  if(polling||(last?.paused&&!force))return;let tries=0;
  polling=setInterval(async()=>{
    tries++;
    try{
      const before=(last?.open||[]).length,r=await call('check',{});last=r;
      if($('mpxNow')||$('mpxActivate')||document.querySelector('[data-mpx-class]'))render();else ensureButton();
      if(r.imported){const n=(r.open||[]).length;toast(`Extrato do Mercado Pago atualizado.${n>before?` ${n-before} movimento(s) novo(s) para classificar.`:''}`);try{if(document.querySelector('#view-accounts.active'))window.ni144Open('accounts')}catch(_){}}
      if(!(r.reports||[]).some(x=>x.status==='SOLICITADO')||tries>30||(r.paused&&!force)){clearInterval(polling);polling=null}
    }catch(e){if(tries>30){clearInterval(polling);polling=null}}
  },60000);
  setTimeout(async()=>{try{last=await call('check',{});if($('mpxNow'))render();else ensureButton()}catch(_){}},15000);
}
async function diag(){
  const out=$('mpxDiagOut');if(!out)return;out.innerHTML='<p class="muted">Testando...</p>';
  try{
    const d=await call('diag',{});
    out.innerHTML=`<div class="table-wrap" style="margin-top:8px"><table class="table"><tr><th>Teste</th><th>Resultado</th></tr>${(d.steps||[]).map(x=>`<tr><td>${x.ok?'✅':'❌'} ${E(x.name)}</td><td style="font-size:12px;word-break:break-all">${x.status?'HTTP '+x.status+' • ':''}${E(x.body)}</td></tr>`).join('')}${(d.reports||[]).map(r=>`<tr><td>Pedido de relatório #${r.id}</td><td style="font-size:12px">${E(r.status)} • ${E(r.begin_date)} → ${E(r.end_date)}${r.error?' • '+E(r.error):''}</td></tr>`).join('')}</table></div><p class="muted">Tire um print desta tabela se algo estiver com ❌.</p>`;
  }catch(e){out.innerHTML=`<p class="notice">Teste falhou: ${E(e.message)}</p>`}
}
async function adjust(st){
  st=st||last;
  if(!st||st.mpBalance==null)return alert('Ainda não há saldo do Mercado Pago importado. Clique em ATUALIZAR AGORA e aguarde a importação.');
  if((st.reports||[]).some(r=>r.status==='SOLICITADO'))return alert('Há um relatório do Mercado Pago em andamento. Aguarde a importação antes de acertar o saldo.');
  if(st.mpBalanceAt&&Date.now()-Date.parse(st.mpBalanceAt)>3600e3&&!confirm(`O saldo do Mercado Pago é do relatório gerado em ${fDT(st.mpBalanceAt)}. Movimentos depois disso não estão nele. Acertar mesmo assim?`))return;
  if(!(st.mpBalance>0)&&!confirm('O saldo do Mercado Pago veio R$ 0,00. Tem certeza de que a conta está zerada no app do Mercado Pago?'))return;
  const diff=Math.round((st.mpBalance-st.systemBalance)*100)/100;
  if(Math.abs(diff)<0.01)return alert('O saldo do sistema já confere com o Mercado Pago.');
  $('modalBody').innerHTML=`<h2>Confirmar acerto pelo Mercado Pago</h2>
  <div class="kpis"><div class="kpi"><span>Saldo atual no sistema</span><strong>${BR(st.systemBalance)}</strong></div>
  <div class="kpi"><span>Saldo no Mercado Pago${st.mpBalanceAt?' (relatório gerado em '+fDT(st.mpBalanceAt)+')':''}</span><strong>${BR(st.mpBalance)}</strong></div>
  <div class="kpi"><span>Lançamento de acerto</span><strong style="color:${diff>0?'#23683c':'#c0392b'}">${diff>0?'+ ':'− '}${BR(Math.abs(diff))}</strong></div></div>
  <p>A conta <b>${ACCOUNT}</b> passa a ficar com <b>${BR(st.mpBalance)}</b>, igual ao Mercado Pago. O acerto é lançado no extrato da conta e fica registrado na auditoria, com seu usuário.</p>
  <label class="field">Motivo (opcional)<input id="mpxAdjReason" placeholder="Ex.: saldo anterior à data de início do extrato"></label>
  <div class="actions"><button class="btn primary" id="mpxAdjOk">CONFIRMAR ACERTO</button><button class="btn ghost" id="mpxAdjBack">VOLTAR</button></div>`;
  $('mpxAdjBack').onclick=render;
  $('mpxAdjOk').onclick=async()=>{
    const btn=$('mpxAdjOk');btn.disabled=true;btn.textContent='ACERTANDO...';
    const extra=String($('mpxAdjReason').value||'').trim();
    const reason=`Acerto pelo saldo do Mercado Pago${st.mpBalanceAt?' em '+fDT(st.mpBalanceAt):''} (extrato importado)${extra?' • '+extra:''}`;
    try{
      await api('finance?action=adjust-balance',{method:'POST',body:JSON.stringify({account:ACCOUNT,value:st.mpBalance,date:today(),reason,expectedBalanceCents:Math.round(st.systemBalance*100)})});
      try{audit('FINANCEIRO','CONFIRMAR ACERTO PELO MP',ACCOUNT,`${BR(st.systemBalance)} → ${BR(st.mpBalance)}`)}catch(_){}
      last=await call('status');render();toast('Saldo da conta Mercado Pago acertado.');try{window.ni144Open('accounts')}catch(_){}
    }catch(e){alert(e.message);btn.disabled=false;btn.textContent='CONFIRMAR ACERTO'}
  };
}
/* ------------------------------------------------------------ classificar */
async function classifyForm(r){
  if(!r)return;const isIn=r.credit>0,types=isIn?TYPES_IN:TYPES_OUT;
  let accounts=[];try{accounts=(await api('finance?action=list')).accounts.filter(a=>a.kind==='COMPANY'&&a.id!==ACCOUNT)}catch(_){}
  const orders=(db.orders||[]).filter(o=>orderBalance(o)>0.005).sort((a,b)=>Number(b.numero)-Number(a.numero));
  const value=isIn?r.gross:r.debit,near=o=>Math.abs(orderBalance(o)-value)<0.02;
  $('modalBody').innerHTML=`<h2>Classificar movimento</h2>
  <div class="kpis"><div class="kpi"><span>${E(descLabel(r.description))} • ${fDate(r.local_date)}</span><strong style="color:${isIn?'#23683c':'#c0392b'}">${isIn?'+ ':'− '}${BR(value)}</strong></div>
  ${isIn&&r.fee?`<div class="kpi"><span>Taxa MP / líquido</span><strong>${BR(r.fee)} / ${BR(r.credit)}</strong></div>`:''}</div>
  <p class="muted">${E([r.method,r.method_type,r.installments>1?r.installments+'x':'',r.pos,r.source_id?'ID '+r.source_id:''].filter(Boolean).join(' • '))}</p>
  <label class="field">O que foi?<select id="mpxType">${types.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select></label>
  <label class="field" id="mpxOrderWrap">Pedido<select id="mpxOrder"><option value="">Escolha o pedido...</option>${orders.map(o=>`<option value="${o.numero}" ${near(o)?'style="font-weight:bold"':''}>${pad(o.numero)} • ${E(o.client||'')} • saldo ${BR(orderBalance(o))}${near(o)?' ✔ mesmo valor':''}</option>`).join('')}</select></label>
  <label class="field" id="mpxPersonWrap">Pessoa<select id="mpxPerson"><option value="ERIC">ERIC</option><option value="LUIZ">LUIZ</option><option value="ELIANE">ELIANE</option></select></label>
  <label class="field" id="mpxAccWrap">Outra conta<select id="mpxAcc">${accounts.map(a=>`<option>${E(a.id)}</option>`).join('')}</select></label>
  <label class="field">Descrição / observação<input id="mpxNote" placeholder="${isIn?'Ex.: venda balcão, aporte...':'Ex.: Central dos Tecidos NF 1234, conta de luz...'}"></label>
  <div class="actions"><button class="btn primary" id="mpxSave">SALVAR</button><button class="btn ghost" id="mpxBack">VOLTAR</button></div>`;
  const sync=()=>{const t=$('mpxType').value;$('mpxOrderWrap').style.display=t==='PEDIDO'||t==='ESTORNO'?'':'none';$('mpxPersonWrap').style.display=t==='PESSOAL'?'':'none';$('mpxAccWrap').style.display=t==='TRANSFERENCIA'||t==='TRANSF_RECEBIDA'?'':'none'};
  $('mpxType').onchange=sync;sync();
  $('mpxBack').onclick=render;
  $('mpxSave').onclick=async()=>{
    const type=$('mpxType').value,orderNo=$('mpxOrder').value,o=orderNo?(db.orders||[]).find(x=>Number(x.numero)===Number(orderNo)):null;
    if(type==='PEDIDO'){
      if(!o)return alert('Escolha o pedido.');
      if(r.gross>orderBalance(o)+0.01)return alert(`O valor (${BR(r.gross)}) é maior que o saldo do pedido ${pad(o.numero)} (${BR(orderBalance(o))}). Confira o pedido.`);
    }
    const btn=$('mpxSave');btn.disabled=true;
    try{
      const res=await call('classify',{id:r.id,type,orderNo:(type==='PEDIDO'||type==='ESTORNO')?orderNo:'',person:type==='PESSOAL'?$('mpxPerson').value:'',account:(type==='TRANSFERENCIA'||type==='TRANSF_RECEBIDA')?$('mpxAcc').value:'',note:$('mpxNote').value});
      if(type==='PEDIDO'&&o){
        const x=res.row,method=/debit/.test(x.method_type)?'DÉBITO':/credit/.test(x.method_type)?'CARTÃO':/pix|bank_transfer|account_money/.test(x.method_type+x.method)?'PIX':'OUTRO';
        o.payments=o.payments||[];
        if(!o.payments.some(p=>p.mpExtratoId===x.id)){
          o.payments.push({id:'mpx-'+x.id,mpExtratoId:x.id,mpPaymentId:x.source_id||'',value:x.gross,date:x.date||today(),method:method+' • MERCADO PAGO',notes:`${x.installments>1?x.installments+'x • ':''}taxa MP ${BR(x.fee)} • líquido ${BR(x.net)} • conciliado do extrato`,by:currentUsername(),at:new Date().toISOString(),cashAccount:ACCOUNT,mpNet:x.net,mpFee:x.fee});
          try{addOrderEvent(o,'RECEBIMENTO REGISTRADO',`${BR(x.gross)} • ${method} • Mercado Pago (extrato) • líquido ${BR(x.net)} em ${ACCOUNT}`)}catch(_){}
          try{audit('FINANCEIRO','RECEBIMENTO CONCILIADO',`PEDIDO ${o.numero}`,`Extrato Mercado Pago ${x.source_id||x.id} • ${BR(x.gross)}`)}catch(_){}
          queueSave();try{renderAll()}catch(_){}
        }
      }
      last=await call('status');render();try{if(document.querySelector('#view-accounts.active'))window.ni144Open('accounts')}catch(_){}
    }catch(e){alert(e.message);btn.disabled=false}
  };
}

function toast(msg){
  try{let box=$('mpToast');if(!box){box=document.createElement('div');box.id='mpToast';box.style.cssText='position:fixed;right:18px;bottom:18px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:380px';document.body.appendChild(box)}
  const t=document.createElement('div');t.style.cssText='background:#0f4c45;color:#fff;padding:12px 14px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25);font-size:14px;cursor:pointer';t.textContent=msg;t.onclick=()=>{t.remove();try{setView('accounts')}catch(_){}openPanel()};box.appendChild(t);setTimeout(()=>t.remove(),25000)}catch(_){}
}

/* ------------------------------------------- atualização automática diária */
async function daily(){
  if(!gestor())return;
  try{
    last=await call('status');ensureButton();
    if(!last.configured||!last.cutoff||last.paused)return;
    if((last.reports||[]).some(r=>r.status==='SOLICITADO')){poll();return}
    const ref=(last.reports||[])[0];
    const lastAt=ref?Date.parse(ref.imported_at||ref.requested_at):0;
    if(Date.now()-lastAt>20*3600e3){await call('start',{});last=await call('status');ensureButton();poll()}
    else if((last.open||[]).length)toast(`Mercado Pago: ${(last.open||[]).length} movimento(s) para classificar. Clique aqui.`);
  }catch(e){console.warn('V19.2 extrato MP',e.message)}
}
if(typeof loadCloud==='function'){
  const prevLoad=loadCloud;
  loadCloud=async function(){const r=await prevLoad.apply(this,arguments);setTimeout(daily,4000);return r};
}
if(typeof window.ni144Open==='function'){
  const prevOpen=window.ni144Open;
  window.ni144Open=async function(view){const r=await prevOpen.apply(this,arguments);if(view==='accounts')ensureButton();return r};
}
document.addEventListener('click',()=>setTimeout(ensureButton,50),true);
window.niMercadoPagoExtrato=openPanel;

try{companySettings().version=VERSION}catch(_){}
const stamp=()=>{document.querySelectorAll('.footer span').forEach(s=>{if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION)});document.title=document.title.replace(/V[\d.]+/,VERSION)};
stamp();setTimeout(stamp,1500);
})();
