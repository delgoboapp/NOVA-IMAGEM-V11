/* V14.6 • ATACADO: pedidos acumulados por cliente, PDF no layout Nova Imagem, pedido manual,
   pagamento agrupado/parcial, orçamento → pedido. Módulo aditivo (só GESTOR). */
(function(){
  'use strict';
  const has=n=>typeof window[n]==='function'||(()=>{try{return typeof eval(n)==='function'}catch{return false}})();
  if(typeof db==='undefined'||!has('printWindow'))return;
  const pad=n=>String(n||0).padStart(6,'0');
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const delivered=s=>['RETIRADO/ENVIADO','CONCLUÍDO'].includes(s.logisticsStatus||'');
  const saleItemsTotal=s=>(s.items||[]).reduce((a,x)=>a+num(x.qty)*num(x.unitPrice),0);
  const lsGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const clientOf=id=>(db.wholesaleClients||[]).find(c=>c.id===id);
  const sales=()=>(db.wholesaleSales||[]).filter(s=>s.cancelled!==true);

  /* ---------- PDF no layout da Nova Imagem ---------- */
  function headHtml(){
    const co=(typeof companySettings==='function'?companySettings():{})||{};
    const lines=[co.legalName,co.cnpj?'CNPJ: '+co.cnpj:'',co.ie?'IE '+co.ie:'',co.address,co.phone].filter(Boolean).map(x=>esc(String(x))).join('<br>');
    return `<div class="pdf-head"><img src="${location.origin}/icon-512.png" alt="Nova Imagem"><div class="store-client"><strong>${esc(co.tradeName||'Nova Imagem Cortinas e Persianas')}</strong><br>${lines}</div></div>`;
  }
  function clientBlock(c,name){
    const rows=[['Cliente',esc(c?.fantasyName||c?.legalName||name||'-')]];
    if(c?.legalName&&c?.fantasyName&&c.legalName!==c.fantasyName)rows.push(['Razão social',esc(c.legalName)]);
    if(c?.document)rows.push(['CNPJ/CPF',esc(c.document)]);
    if(c?.responsible)rows.push(['Responsável',esc(c.responsible)]);
    if(c?.phone)rows.push(['Telefone',esc(c.phone)]);
    const addr=typeof wholesaleAddressText==='function'?wholesaleAddressText(c):'';
    if(addr)rows.push(['Endereço',esc(addr)]);
    return `<table class="env-table">${rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
  }
  function itemsTable(items,fallbackTotal,fallbackText){
    const list=items||[];
    if(!list.length)return `<table class="summary-table"><tr><th>Descrição</th><th style="text-align:right">Valor</th></tr><tr><td>${esc(fallbackText||'Pedido lançado manualmente')}</td><td style="text-align:right">${money(fallbackTotal)}</td></tr></table>`;
    return `<table class="summary-table"><tr><th>Código</th><th>Produto</th><th>Cor</th><th style="text-align:right">Qtd.</th><th style="text-align:right">Valor unit.</th><th style="text-align:right">Total</th></tr>${list.map(x=>`<tr><td>${esc(x.internalCode||'')}</td><td>${esc(x.name||'')}</td><td>${esc(x.color||'')}</td><td style="text-align:right">${num(x.qty)} ${esc(x.unit||'')}</td><td style="text-align:right">${money(x.unitPrice)}</td><td style="text-align:right">${money(num(x.qty)*num(x.unitPrice))}</td></tr>`).join('')}</table>`;
  }
  function pdfSale(id){
    const s=(db.wholesaleSales||[]).find(x=>x.id===id);if(!s)return;
    const c=clientOf(s.clientId),total=num(s.total)||saleItemsTotal(s),paid=wholesaleSalePaid(s),bal=Math.max(0,total-paid);
    const pays=(s.payments||[]);
    const body=`${headHtml()}<div class="quote-number">PEDIDO ATACADO Nº ${pad(s.number)} • ${fmtDate(s.date)}</div>${clientBlock(c,s.clientName)}
      <div class="section-title">Itens do pedido</div>${itemsTable(s.items,total,s.notes)}
      <p class="totals" style="text-align:right;margin-top:10px">Total do pedido: ${money(total)}</p>
      <table class="env-table" style="margin-top:8px"><tr><th>Vencimento</th><td>${fmtDate(s.dueDate||s.date)}</td><th>Entrega</th><td>${delivered(s)?'ENTREGUE':'PENDENTE'}</td></tr><tr><th>Recebido</th><td>${money(paid)}</td><th>${bal<=0.005?'Situação':'Saldo a pagar'}</th><td><strong>${bal<=0.005?'PAGO':money(bal)}</strong></td></tr></table>
      ${pays.length?`<div class="section-title">Pagamentos registrados</div><table class="summary-table"><tr><th>Data</th><th>Forma</th><th>Observação</th><th style="text-align:right">Valor</th></tr>${pays.map(p=>`<tr><td>${fmtDate(p.date)}</td><td>${esc(p.method||'-')}</td><td>${esc(p.notes||'')}</td><td style="text-align:right">${money(p.value)}</td></tr>`).join('')}</table>`:''}
      ${s.notes&&(s.items||[]).length?`<p class="conditions"><strong>Observações:</strong> ${esc(s.notes)}</p>`:''}
      <p class="conditions" style="margin-top:18px">Obrigado pela preferência! Bom gosto e sofisticação em cada detalhe.</p>`;
    printWindow(body);
  }
  function pdfQuote(id){
    const q=(db.wholesaleQuotes||[]).find(x=>x.id===id);if(!q)return;
    const c=clientOf(q.clientId),total=num(q.total)||saleItemsTotal(q);
    const validade=typeof wholesaleAddDays==='function'?wholesaleAddDays(q.date,5):'';
    const body=`${headHtml()}<div class="quote-number">ORÇAMENTO ATACADO Nº ${pad(q.number)} • ${fmtDate(q.date)}</div>${clientBlock(c,q.clientName)}
      <div class="section-title">Itens do orçamento</div>${itemsTable(q.items,total)}
      <p class="totals" style="text-align:right;margin-top:10px">Total: ${money(total)}</p>
      <table class="env-table" style="margin-top:8px"><tr><th>Prazo</th><td>${num(q.termDays)?num(q.termDays)+' dias':'À vista'}</td><th>Validade</th><td>${validade?fmtDate(validade):'5 dias'}</td></tr></table>
      <p class="conditions" style="margin-top:14px">Valores sujeitos à disponibilidade de estoque na data da confirmação do pedido.</p>`;
    printWindow(body);
  }
  function pdfStatement(clientId){
    const c=clientOf(clientId),list=sales().filter(s=>s.clientId===clientId).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    if(!list.length)return;
    let T=0,P=0;
    const rows=list.map(s=>{const t=num(s.total)||saleItemsTotal(s),p=wholesaleSalePaid(s);T+=t;P+=p;return `<tr><td>${pad(s.number)}</td><td>${fmtDate(s.date)}</td><td>${fmtDate(s.dueDate||s.date)}</td><td>${delivered(s)?'ENTREGUE':'PENDENTE'}</td><td style="text-align:right">${money(t)}</td><td style="text-align:right">${money(p)}</td><td style="text-align:right"><strong>${t-p<=0.005?'PAGO':money(t-p)}</strong></td></tr>`}).join('');
    printWindow(`${headHtml()}<div class="quote-number">EXTRATO DE PEDIDOS ATACADO • ${fmtDate(today())}</div>${clientBlock(c,list[0].clientName)}<div class="section-title">Pedidos</div><table class="summary-table"><tr><th>Pedido</th><th>Data</th><th>Venc.</th><th>Entrega</th><th style="text-align:right">Total</th><th style="text-align:right">Pago</th><th style="text-align:right">Saldo</th></tr>${rows}<tr><th colspan="4" style="text-align:right">TOTAIS</th><th style="text-align:right">${money(T)}</th><th style="text-align:right">${money(P)}</th><th style="text-align:right">${money(Math.max(0,T-P))}</th></tr></table>`);
  }

  /* ---------- Pagamento agrupado ---------- */
  function openGroupPayment(clientId){
    const open=sales().filter(s=>s.clientId===clientId&&wholesaleSaleBalance(s)>0.005).sort((a,b)=>String(a.date).localeCompare(String(b.date))||num(a.number)-num(b.number));
    if(!open.length)return alert('Este cliente não possui pedidos com saldo.');
    const c=clientOf(clientId),name=c?.fantasyName||c?.legalName||open[0].clientName;
    openModal(`<h2>Pagamento agrupado • ${esc(name)}</h2><p class="muted">Marque os pedidos que este pagamento quita. O valor é distribuído do pedido mais antigo para o mais novo; o último pode ficar parcial.</p>
      <div class="table-wrap"><table class="table"><thead><tr><th></th><th>Pedido</th><th>Data</th><th>Saldo</th><th>Vai receber</th></tr></thead><tbody>${open.map(s=>`<tr><td><input type="checkbox" class="gp-chk" data-id="${s.id}" checked></td><td>${pad(s.number)}</td><td>${fmtDate(s.date)}</td><td>${money(wholesaleSaleBalance(s))}</td><td class="gp-alloc" data-id="${s.id}">-</td></tr>`).join('')}</tbody></table></div>
      <div class="grid two"><label class="field">Data<input id="gpDate" type="date" value="${today()}"></label><label class="field">Valor recebido<input id="gpValue" type="number" min="0.01" step="0.01"></label><label class="field">Forma<select id="gpMethod"><option>PIX</option><option>DINHEIRO</option><option>BOLETO</option><option>TRANSFERÊNCIA</option><option>CARTÃO</option><option>OUTRO</option></select></label><label class="field">Observação<input id="gpNotes"></label></div>
      <p id="gpSum" class="muted"></p><button id="gpSave" class="btn primary">Registrar pagamento</button>`);
    const sel=()=>open.filter(s=>document.querySelector(`.gp-chk[data-id="${s.id}"]`)?.checked);
    const maxOf=()=>sel().reduce((a,s)=>a+wholesaleSaleBalance(s),0);
    const alloc=()=>{let left=num($('gpValue').value);const out=[];for(const s of sel()){const take=Math.min(left,wholesaleSaleBalance(s));out.push([s,Math.max(0,Math.round(take*100)/100)]);left=Math.round((left-take)*100)/100}
      document.querySelectorAll('.gp-alloc').forEach(td=>{const f=out.find(o=>o[0].id===td.dataset.id);td.textContent=f&&f[1]>0?money(f[1]):'-'});
      $('gpSum').textContent=`Selecionado: ${money(maxOf())} • Distribuído: ${money(out.reduce((a,o)=>a+o[1],0))}`;return out};
    $('gpValue').value=maxOf().toFixed(2);alloc();
    $('gpValue').oninput=alloc;
    document.querySelectorAll('.gp-chk').forEach(ch=>ch.onchange=()=>{$('gpValue').value=maxOf().toFixed(2);alloc()});
    $('gpSave').onclick=()=>{
      const value=num($('gpValue').value);if(value<=0)return alert('Informe o valor recebido.');
      if(value>maxOf()+0.005)return alert('O valor é maior que a soma dos saldos dos pedidos marcados.');
      const parts=alloc().filter(o=>o[1]>0);if(!parts.length)return alert('Marque ao menos um pedido.');
      const gid=uid(),at=new Date().toISOString(),notes=$('gpNotes').value.trim();
      for(const [s,v] of parts){s.payments=s.payments||[];s.payments.push({id:uid(),date:$('gpDate').value||today(),value:v,method:$('gpMethod').value,notes:(notes?notes+' • ':'')+'pagamento agrupado',groupId:gid,at,by:currentUsername()})}
      audit('ATACADO','PAGAMENTO AGRUPADO',name,`${money(value)} em ${parts.length} pedido(s): ${parts.map(o=>pad(o[0].number)).join(', ')}`);
      queueSave();closeModal(true);renderAll();
    };
  }

  /* ---------- Pedido manual ---------- */
  function openManualOrder(clientId){
    const clients=(db.wholesaleClients||[]).filter(c=>c.active!==false).sort((a,b)=>String(a.fantasyName||'').localeCompare(String(b.fantasyName||''),'pt-BR'));
    openModal(`<h2>Lançar pedido manual (atacado)</h2><p class="muted">Para registrar pedidos já realizados. <b>Não mexe no estoque</b>. Use para controlar o saldo e os pagamentos do cliente.</p>
      <div class="grid two"><label class="field">Cliente<select id="moClient"><option value="">Selecione</option>${clients.map(c=>`<option value="${c.id}" ${c.id===clientId?'selected':''}>${esc(c.fantasyName||c.legalName||'-')}</option>`).join('')}</select></label>
      <label class="field">Data do pedido<input id="moDate" type="date" value="${today()}"></label>
      <label class="field">Valor total<input id="moTotal" type="number" min="0.01" step="0.01"></label>
      <label class="field">Vencimento<input id="moDue" type="date" value="${typeof wholesaleAddDays==='function'?wholesaleAddDays(today(),28):today()}"></label>
      <label class="field">Já recebido (opcional)<input id="moPaid" type="number" min="0" step="0.01" value="0"></label>
      <label class="field">Forma do recebido<select id="moMethod"><option>PIX</option><option>DINHEIRO</option><option>BOLETO</option><option>TRANSFERÊNCIA</option><option>CARTÃO</option><option>OUTRO</option></select></label>
      <label class="field">Custo (opcional)<input id="moCost" type="number" min="0" step="0.01" value="0"></label>
      <label class="field">Entrega<select id="moDeliv"><option value="SEPARAÇÃO">PENDENTE</option><option value="CONCLUÍDO">ENTREGUE</option></select></label></div>
      <label class="field">Descrição / referência<input id="moNotes" placeholder="Ex.: Pedido antigo 123 – tecidos blackout"></label>
      <button id="moSave" class="btn primary" style="margin-top:10px">Lançar pedido</button>`);
    $('moSave').onclick=()=>{
      const c=clientOf($('moClient').value);if(!c)return alert('Selecione o cliente.');
      const total=num($('moTotal').value);if(total<=0)return alert('Informe o valor total.');
      const paid=num($('moPaid').value);if(paid>total+0.005)return alert('O valor recebido não pode ser maior que o total.');
      db.settings=db.settings||{};const number=Math.max(1,num(db.settings.nextWholesaleSaleNumber)||1);db.settings.nextWholesaleSaleNumber=number+1;
      const date=$('moDate').value||today(),cost=Math.max(0,num($('moCost').value)),notes=$('moNotes').value.trim();
      const sale={id:uid(),number,date,dueDate:$('moDue').value||date,termDays:0,clientId:c.id,clientName:c.fantasyName||c.legalName||'',clientDocument:c.document||'',items:[],total,cost,grossProfit:total-cost,grossMargin:total>0?(total-cost)/total:0,payments:[],logisticsStatus:$('moDeliv').value,manual:true,notes,createdAt:new Date().toISOString(),createdBy:currentUsername()};
      if(paid>0)sale.payments.push({id:uid(),date,value:paid,method:$('moMethod').value,notes:'recebido no lançamento',at:new Date().toISOString(),by:currentUsername()});
      db.wholesaleSales=db.wholesaleSales||[];db.wholesaleSales.unshift(sale);
      audit('ATACADO','PEDIDO MANUAL',sale.clientName,`Pedido ${pad(number)} • ${money(total)}`);
      queueSave();closeModal(true);renderAll();
    };
  }

  /* ---------- Pedidos acumulados por cliente ---------- */
  const openSet=new Set();
  function ensureOrdersUi(){
    const view=document.getElementById('view-wholesaleOrders');if(!view||document.getElementById('wsAccWrap'))return;
    const wrap=document.createElement('div');wrap.id='wsAccWrap';
    wrap.innerHTML=`<div class="card" style="margin-bottom:12px"><div class="toolbar" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button id="wsModeCli" class="btn primary" type="button">Por cliente (acumulado)</button><button id="wsModeList" class="btn secondary" type="button">Lista de pedidos</button><input id="wsAccSearch" class="search" placeholder="Buscar cliente"><select id="wsAccFilter"><option value="">TODOS</option><option value="pend">COM ENTREGA PENDENTE</option><option value="saldo">COM SALDO A RECEBER</option><option value="pago">TOTALMENTE PAGOS</option></select><button id="wsManual" class="btn secondary" type="button" style="margin-left:auto">+ Lançar pedido manual</button></div></div><div id="wsAccList"></div>`;
    view.querySelector('header')?.insertAdjacentElement('afterend',wrap);
    const setMode=m=>{lsSet('ni146wsmode',m);renderAcc()};
    wrap.querySelector('#wsModeCli').onclick=()=>setMode('cli');wrap.querySelector('#wsModeList').onclick=()=>setMode('list');
    wrap.querySelector('#wsAccSearch').oninput=renderAcc;wrap.querySelector('#wsAccFilter').onchange=renderAcc;
    wrap.querySelector('#wsManual').onclick=()=>openManualOrder('');
    wrap.addEventListener('click',e=>{
      const b=e.target.closest('[data-wa]');if(!b)return;const a=b.dataset.wa,id=b.dataset.id;
      if(a==='gpay')openGroupPayment(id);else if(a==='manual')openManualOrder(id);else if(a==='stmt')pdfStatement(id);
      else if(a==='pdf')pdfSale(id);else if(a==='open')openWholesaleOrder(id);else if(a==='pay')openWholesalePayment(id);
      else if(a==='deliv'){const s=(db.wholesaleSales||[]).find(x=>x.id===id);if(!s)return;const to=delivered(s)?'SEPARAÇÃO':'CONCLUÍDO';s.logisticsStatus=to;s.logisticsHistory=s.logisticsHistory||[];s.logisticsHistory.push({status:to,at:new Date().toISOString(),by:currentUsername()});audit('ATACADO','LOGÍSTICA',s.clientName,`Pedido ${pad(s.number)} → ${to==='CONCLUÍDO'?'ENTREGUE':'PENDENTE'}`);queueSave();renderAll()}
    });
    wrap.addEventListener('toggle',e=>{const d=e.target;if(d.tagName==='DETAILS'&&d.dataset.cid){d.open?openSet.add(d.dataset.cid):openSet.delete(d.dataset.cid)}},true);
  }
  function renderAcc(){
    ensureOrdersUi();
    const list=document.getElementById('wsAccList');if(!list)return;
    const mode=lsGet('ni146wsmode')||'cli';
    const oldCard=document.querySelector('#view-wholesaleOrders > .card');
    document.getElementById('wsModeCli')?.classList.toggle('primary',mode==='cli');document.getElementById('wsModeCli')?.classList.toggle('secondary',mode!=='cli');
    document.getElementById('wsModeList')?.classList.toggle('primary',mode==='list');document.getElementById('wsModeList')?.classList.toggle('secondary',mode!=='list');
    if(oldCard&&oldCard.id!=='wsAccCard'){oldCard.style.display=mode==='list'?'':'none'}
    document.getElementById('wsAccSearch').style.display=document.getElementById('wsAccFilter').style.display=mode==='cli'?'':'none';
    list.style.display=mode==='cli'?'':'none';if(mode!=='cli')return;
    const q=norm(document.getElementById('wsAccSearch').value||''),f=document.getElementById('wsAccFilter').value;
    const groups=new Map();
    for(const s of sales()){const k=s.clientId||('n:'+s.clientName);if(!groups.has(k))groups.set(k,{id:s.clientId||'',name:s.clientName||'-',list:[]});groups.get(k).list.push(s)}
    let arr=[...groups.values()].map(g=>{g.list.sort((a,b)=>String(b.date).localeCompare(String(a.date))||num(b.number)-num(a.number));
      g.total=g.list.reduce((a,s)=>a+(num(s.total)||saleItemsTotal(s)),0);g.paid=g.list.reduce((a,s)=>a+wholesaleSalePaid(s),0);g.bal=Math.max(0,g.total-g.paid);
      g.pend=g.list.filter(s=>!delivered(s)).length;g.deliv=g.list.length-g.pend;return g});
    arr=arr.filter(g=>(!q||norm(g.name).includes(q))&&(f===''||(f==='pend'&&g.pend>0)||(f==='saldo'&&g.bal>0.005)||(f==='pago'&&g.bal<=0.005)));
    arr.sort((a,b)=>b.bal-a.bal||a.name.localeCompare(b.name,'pt-BR'));
    const T=arr.reduce((a,g)=>a+g.total,0),P=arr.reduce((a,g)=>a+g.paid,0);
    const kp=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><span>Total vendido</span><strong>${money(T)}</strong></div><div class="kpi"><span>Recebido</span><strong>${money(P)}</strong></div><div class="kpi"><span>Saldo a receber</span><strong>${money(Math.max(0,T-P))}</strong></div><div class="kpi"><span>Clientes</span><strong>${arr.length}</strong></div></div>`;
    list.innerHTML=kp+(arr.map(g=>{
      const cid=g.id||g.name,isOpen=openSet.has(cid)?'open':'';
      const rows=g.list.map(s=>{const t=num(s.total)||saleItemsTotal(s),p=wholesaleSalePaid(s),b=Math.max(0,t-p),dv=delivered(s),od=typeof wholesaleDaysOverdue==='function'?wholesaleDaysOverdue(s):0;
        return `<tr><td>${pad(s.number)}${s.manual?' <small>(manual)</small>':''}</td><td>${fmtDate(s.date)}</td><td>${fmtDate(s.dueDate||s.date)}</td><td style="text-align:right">${money(t)}</td><td style="text-align:right">${money(p)}</td>
        <td><span class="badge ${dv?'ok':'warn'}">${dv?'ENTREGUE':'PENDENTE'}</span></td><td><span class="badge ${b<=0.005?'ok':'warn'}">${b<=0.005?'PAGO':'SALDO '+money(b)}</span>${od&&b>0.005?`<br><small>${od} dia(s) em atraso</small>`:''}</td>
        <td style="white-space:nowrap"><button class="btn ghost" data-wa="open" data-id="${s.id}">Abrir</button> <button class="btn secondary" data-wa="pdf" data-id="${s.id}">PDF</button> ${b>0.005?`<button class="btn primary" data-wa="pay" data-id="${s.id}">Pagar</button> `:''}<button class="btn secondary" data-wa="deliv" data-id="${s.id}">${dv?'Voltar p/ pendente':'Marcar entregue'}</button></td></tr>`}).join('');
      return `<details class="card" data-cid="${esc(cid)}" ${isOpen} style="margin-bottom:10px"><summary style="cursor:pointer;display:flex;gap:14px;flex-wrap:wrap;align-items:center"><strong style="min-width:180px">${esc(g.name)}</strong><span>${g.list.length} pedido(s)</span><span>Total ${money(g.total)}</span><span>Pago ${money(g.paid)}</span><span class="badge ${g.bal<=0.005?'ok':'warn'}">${g.bal<=0.005?'TUDO PAGO':'SALDO '+money(g.bal)}</span><span class="badge ${g.pend?'warn':'ok'}">${g.pend} pendente(s) • ${g.deliv} entregue(s)</span></summary>
        <div class="actions" style="margin:10px 0">${g.id&&g.bal>0.005?`<button class="btn primary" data-wa="gpay" data-id="${g.id}">Pagamento agrupado</button>`:''}${g.id?`<button class="btn secondary" data-wa="manual" data-id="${g.id}">+ Pedido manual</button><button class="btn secondary" data-wa="stmt" data-id="${g.id}">Extrato PDF</button>`:''}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Pedido</th><th>Data</th><th>Venc.</th><th style="text-align:right">Total</th><th style="text-align:right">Pago</th><th>Entrega</th><th>Financeiro</th><th>Ações</th></tr></thead><tbody>${rows}</tbody></table></div></details>`}).join('')||'<div class="card"><p class="muted">Nenhum pedido de atacado encontrado.</p></div>');
  }

  /* ---------- Orçamento de atacado: salvar, editar, PDF ---------- */
  function syncDraft(){const d=wholesaleDraft;d.clientId=$('wsClient')?.value||d.clientId;d.date=$('wsDate')?.value||d.date||today();d.dueDate=$('wsDueDate')?.value||d.dueDate||wholesaleAddDays(d.date,d.termDays||0)}
  function saveQuote(){
    syncDraft();const d=wholesaleDraft,c=clientOf(d.clientId);
    if(!c)return alert('Selecione o cliente do atacado.');
    if(!(d.items||[]).length)return alert('Adicione pelo menos um produto.');
    db.wholesaleQuotes=db.wholesaleQuotes||[];db.settings=db.settings||{};
    const total=d.items.reduce((a,x)=>a+num(x.qty)*num(x.unitPrice),0);
    let q=d.editQuoteId?db.wholesaleQuotes.find(x=>x.id===d.editQuoteId):null;
    if(q){Object.assign(q,{clientId:c.id,clientName:c.fantasyName||c.legalName||'',date:d.date,termDays:num(d.termDays),dueDate:d.dueDate,items:d.items.map(x=>({...x})),total,updatedAt:new Date().toISOString()})}
    else{const n=Math.max(1,num(db.settings.nextWholesaleQuoteNumber)||1);db.settings.nextWholesaleQuoteNumber=n+1;
      q={id:uid(),number:n,date:d.date,clientId:c.id,clientName:c.fantasyName||c.legalName||'',items:d.items.map(x=>({...x,id:x.id||uid()})),total,termDays:num(d.termDays),dueDate:d.dueDate,status:'ORÇAMENTO',createdAt:new Date().toISOString(),createdBy:currentUsername()};db.wholesaleQuotes.unshift(q)}
    audit('ATACADO','ORÇAMENTO',q.clientName,`Orçamento ${pad(q.number)} • ${money(total)}`);
    wholesaleDraft={clientId:'',date:today(),termDays:num(wholesaleSettings().defaultTermDays||28),dueDate:'',items:[]};
    queueSave();renderAll();setView('wholesaleQuotes');
  }
  function editQuote(id){const q=(db.wholesaleQuotes||[]).find(x=>x.id===id);if(!q)return;
    wholesaleDraft={clientId:q.clientId,date:q.date||today(),termDays:num(q.termDays||28),dueDate:q.dueDate||'',items:(q.items||[]).map(x=>({...clone(x),id:uid()})),editQuoteId:q.id,sourceQuoteId:q.id};
    setView('wholesaleSale');alert('Orçamento aberto para edição. Use "Salvar como orçamento" para guardar as alterações ou "Finalizar venda" para convertê-lo em pedido.')}
  function injectSaleButton(){
    const save=document.getElementById('wsSave');if(!save||document.getElementById('wsSaveQuote'))return;
    const b=document.createElement('button');b.id='wsSaveQuote';b.type='button';b.className='btn secondary';b.textContent='Salvar como orçamento';b.style.marginRight='8px';b.onclick=saveQuote;
    save.parentNode.insertBefore(b,save);
  }
  const quoteRows=()=>{const sr=norm(document.getElementById('wholesaleQuoteSearch')?.value||'');return (db.wholesaleQuotes||[]).filter(q=>q.status!=='PEDIDO'&&(!sr||norm(`${q.number} ${q.clientName}`).includes(sr))).sort((a,b)=>String(b.createdAt||b.date).localeCompare(String(a.createdAt||a.date)))};
  function renderQuotes(){
    const tb=document.getElementById('wholesaleQuotesTable');if(!tb)return;
    const rows=quoteRows();
    tb.innerHTML=rows.map(q=>`<tr><td>${pad(q.number)}</td><td>${fmtDate(q.date)}</td><td>${esc(q.clientName||'-')}</td><td>${money(q.total||0)}</td><td>5 dias</td><td style="white-space:nowrap"><button class="btn ghost" data-wq2="open" data-id="${q.id}">Abrir</button> <button class="btn secondary" data-wq2="pdf" data-id="${q.id}">PDF</button> <button class="btn secondary" data-wq2="edit" data-id="${q.id}">Editar</button> <button class="btn primary" data-wq2="conv" data-id="${q.id}">Converter em pedido</button> <button class="btn danger" data-wq2="del" data-id="${q.id}">Excluir</button></td></tr>`).join('')||'<tr><td colspan="6">Nenhum orçamento de atacado. Crie em “Nova Venda” com o botão “Salvar como orçamento”.</td></tr>';
    tb.onclick=e=>{const b=e.target.closest('[data-wq2]');if(!b)return;const id=b.dataset.id,a=b.dataset.wq2;
      if(a==='open')openWholesaleQuote(id);else if(a==='pdf')pdfQuote(id);else if(a==='edit')editQuote(id);else if(a==='conv')convertWholesaleQuote(id);
      else if(a==='del'){if(!confirm('Excluir este orçamento de atacado?'))return;db.wholesaleQuotes=db.wholesaleQuotes.filter(x=>x.id!==id);queueSave();renderQuotes()}};
  }
  // botões de PDF nos modais existentes
  const _openOrder=openWholesaleOrder;openWholesaleOrder=function(id){_openOrder(id);const d=document.getElementById('wsoDup');if(d&&!document.getElementById('wsoPdf')){d.insertAdjacentHTML('afterend',' <button id="wsoPdf" class="btn primary">Gerar PDF</button>');document.getElementById('wsoPdf').onclick=()=>pdfSale(id)}};
  const _openQuote=openWholesaleQuote;openWholesaleQuote=function(id){_openQuote(id);const d=document.getElementById('wqConvertNow');if(d&&!document.getElementById('wqPdf')){d.insertAdjacentHTML('afterend',' <button id="wqPdf" class="btn secondary">Gerar PDF</button>');document.getElementById('wqPdf').onclick=()=>pdfQuote(id)}};
  // lista antiga de pedidos: acrescenta PDF
  const _rWO=renderWholesaleOrders;renderWholesaleOrders=function(){_rWO();document.querySelectorAll('#wholesaleOrdersTable [data-ws-open]').forEach(b=>{if(b.nextElementSibling?.dataset?.wsPdf)return;const p=document.createElement('button');p.className='btn secondary';p.textContent='PDF';p.dataset.wsPdf=b.dataset.wsOpen;p.onclick=()=>pdfSale(b.dataset.wsOpen);b.insertAdjacentElement('afterend',p);b.insertAdjacentText('afterend',' ')});renderAcc()};
  renderWholesaleQuotes=renderQuotes;
  // converter orçamento: guarda o número do pedido gerado
  const _save=saveWholesaleSale;saveWholesaleSale=async function(){const src=wholesaleDraft.sourceQuoteId,before=(db.wholesaleSales||[]).length;await _save();
    if(src){const q=(db.wholesaleQuotes||[]).find(x=>x.id===src);if(q&&q.status==='PEDIDO'&&(db.wholesaleSales||[]).length>before){q.convertedSaleNumber=db.wholesaleSales[0]?.number;queueSave()}}};
  window.ni146WS={openGroupPayment,openManualOrder,pdfSale,pdfQuote,pdfStatement,renderAcc};
  const boot=()=>{injectSaleButton();ensureOrdersUi();try{renderAcc();renderQuotes()}catch(e){console.warn('v146 atacado',e)}};
  const _ra=renderAll;renderAll=function(){_ra();boot()};
  boot();
})();
