/* ERP Nova Imagem V18.1.0 - Importação de NF-e de compra (XML) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const digits=s=>String(s||'').replace(/\D/g,'');
let cur=null;

function tx(el,tag){return el?.getElementsByTagName(tag)[0]?.textContent?.trim()||''}
function parse(text){
  const d=new DOMParser().parseFromString(text,'application/xml');
  if(d.querySelector('parsererror'))throw Error('XML inválido');
  const inf=d.getElementsByTagName('infNFe')[0];if(!inf)throw Error('Não é um XML de NF-e (infNFe não encontrado).');
  const emit=d.getElementsByTagName('emit')[0],ender=emit?.getElementsByTagName('enderEmit')[0];
  const chave=(inf.getAttribute('Id')||'').replace(/\D/g,'')||tx(d,'chNFe');
  const items=[...d.getElementsByTagName('det')].map(det=>{
    const p=det.getElementsByTagName('prod')[0],n=Number(det.getAttribute('nItem'));
    const vProd=Number(tx(p,'vProd')||0),vDesc=Number(tx(p,'vDesc')||0),ipi=Number(tx(det,'vIPI')||0),st=Number(tx(det,'vICMSST')||0);
    const qtd=Number(tx(p,'qCom')||0),cost=vProd-vDesc+ipi+st;
    const cfop=tx(p,'CFOP');
    return{n,cProd:tx(p,'cProd'),xProd:tx(p,'xProd'),ncm:tx(p,'NCM'),cfop,cfopEntrada:(cfop[0]==='6'?'2':cfop[0]==='5'?'1':cfop[0])+cfop.slice(1),un:tx(p,'uCom'),qtd,vUn:Number(tx(p,'vUnCom')||0),vProd,vDesc,ipi,st,cost,unitCost:qtd?cost/qtd:0};
  });
  const dups=[...d.getElementsByTagName('dup')].map(x=>({nDup:tx(x,'nDup'),venc:tx(x,'dVenc'),valor:Number(tx(x,'vDup')||0)}));
  const end=[tx(ender,'xLgr'),tx(ender,'nro'),tx(ender,'xBairro'),tx(ender,'xMun')&&(tx(ender,'xMun')+'/'+tx(ender,'UF')),tx(ender,'CEP')&&('CEP '+tx(ender,'CEP'))].filter(Boolean).join(', ');
  return{chave,nNF:tx(inf,'nNF'),serie:tx(inf,'serie'),emissao:(tx(inf,'dhEmi')||tx(inf,'dEmi')).slice(0,10),
    autorizada:tx(d,'cStat')==='100',vNF:Number(tx(d.getElementsByTagName('total')[0],'vNF')||0),
    emit:{cnpj:tx(emit,'CNPJ'),nome:tx(emit,'xNome'),fant:tx(emit,'xFant'),ie:tx(emit,'IE'),fone:tx(ender,'fone'),end},items,dups};
}
function fmtCnpj(c){c=digits(c);return c.length===14?c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'):c}
function findSupplier(nf){const c=digits(nf.emit.cnpj);return(db.suppliers||[]).find(s=>digits(s.cnpj)===c)||null}
const BLIND_RX=/PERSIANA|ROLO|ROLÔ|ROMANA|\bPHA\b|\bPV\b|SCREEN|BLACKOUT|REQUINTE|PINPOINT|HORIZONTAL|\bBOX\b/i;
function guessKind(it){return(BLIND_RX.test(it.xProd)||/^(63039|76169|39259)/.test(it.ncm))?'PERSIANA':'ESTOQUE'}
function colorCode(x){const m=String(x).match(/(\d{3,4})\s*$/);return m?m[1]:''}

/* ---------- candidatos */
function stockLabel(p){return `${p.internal_code||''} • ${p.product_name||''}${p.color?' • '+p.color:''}${p.supplier_code?' • '+p.supplier_code:''}`}
function stockOptions(){return (typeof priceProducts!=='undefined'?priceProducts:[]).filter(p=>p&&p.id)}
function orderBlinds(){
  const out=[];
  for(const o of db.orders||[]){
    if(['CANCELADO','CANCELADA'].includes(N(o.status)))continue;
    for(const b of o.blinds||[]){
      if(b.nfe)continue;
      out.push({o,b,label:`Pedido ${o.numero} • ${o.client||''} • ${b.blindModel||''} ${b.collection||''} ${b.color||''} • ${b.width||'?'}x${b.height||'?'} • ${Number(b.billArea||b.area||0).toFixed(2)} m²${b.environment?' • '+b.environment:''}`});
    }
  }
  return out;
}
function suggestBlind(it,cands,used){
  const code=colorCode(it.xProd),name=N(it.xProd);
  let best=null,bs=0;
  for(const c of cands){
    if(used.has(c.label))continue;
    let s=0;const b=c.b;
    if(code&&String(b.color||'').includes(code))s+=3;
    const col=N(b.collection||'').replace(/^RQ - |^BK - /,'');
    if(col&&name.includes(col))s+=2;
    const area=Math.max(Number(b.billArea||b.area||0),1.2);
    if(Math.abs(area-it.qtd)<0.06)s+=4;else if(Math.abs(area-it.qtd)<0.3)s+=1;
    if(s>bs){bs=s;best=c}
  }
  return bs>=5?best:null;
}
function stockSuggest(it){
  const ps=stockOptions(),code=N(it.cProd),nm=N(it.xProd);
  return ps.find(p=>code&&N(p.supplier_code)===code)||ps.find(p=>N(p.product_name+' '+(p.color||''))===nm)||null;
}

/* ---------- UI */
function render(){
  const box=$('fiscalXmlPreview');if(!box||!cur)return;
  const nf=cur.nf,sup=findSupplier(nf),already=(db.nfeCompras||[]).find(x=>x.chave===nf.chave);
  const bl=orderBlinds();
  let h=`<div class="card" style="margin-top:12px"><h3>NF ${E(nf.nNF)} • ${E(nf.emit.nome)}</h3>
  <p><strong>Emissão:</strong> ${E(nf.emissao)} • <strong>Total:</strong> ${BR(nf.vNF)} • <strong>Itens:</strong> ${nf.items.length} • ${nf.autorizada?'<span class="badge ok">Autorizada (cStat 100)</span>':'<span class="badge warn">Sem protocolo de autorização no XML</span>'}</p>
  <p style="word-break:break-all"><strong>Chave:</strong> ${E(nf.chave)}</p>`;
  if(already)h+=`<p class="notice" style="background:#fde8e8;color:#8a1c1c"><strong>Esta nota já foi importada</strong> em ${E((already.importedAt||'').slice(0,10))} por ${E(already.importedBy||'-')}. Não é possível importar de novo.</p>`;
  h+=sup?`<p><strong>Fornecedor cadastrado:</strong> ${E(sup.name)} (${E(fmtCnpj(sup.cnpj))})</p>`
        :`<div class="notice" style="background:#fff4d6"><strong>Fornecedor não cadastrado.</strong> ${E(nf.emit.nome)} • CNPJ ${E(fmtCnpj(nf.emit.cnpj))} • IE ${E(nf.emit.ie)} • ${E(nf.emit.end)} • Tel ${E(nf.emit.fone)}<br><button class="btn primary" id="nfeNewSup" style="margin-top:8px">CADASTRAR FORNECEDOR COM DADOS DO XML</button></div>`;
  h+=`<datalist id="nfeStockList">${stockOptions().map(p=>`<option value="${E(stockLabel(p))}"></option>`).join('')}</datalist>
  <datalist id="nfeBlindList">${bl.map(c=>`<option value="${E(c.label)}"></option>`).join('')}</datalist>
  <div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Descrição na nota</th><th>Qtd</th><th>Custo real/un</th><th>NCM</th><th>CFOP</th><th>Tipo</th><th>Conciliar com (digite para buscar)</th></tr></thead><tbody>`;
  const used=new Set();
  cur.rows=nf.items.map(it=>{
    const kind=guessKind(it);let sel='';
    if(kind==='PERSIANA'){const s=suggestBlind(it,bl,used);if(s){used.add(s.label);sel=s.label}}
    else{const p=stockSuggest(it);if(p)sel=stockLabel(p)}
    return{it,kind,sel}});
  cur.rows.forEach((r,i)=>{const it=r.it;
    h+=`<tr data-i="${i}"><td>${it.n}</td><td>${E(it.xProd)}<br><small class="muted">cód ${E(it.cProd)}</small></td><td>${it.qtd.toLocaleString('pt-BR',{maximumFractionDigits:4})} ${E(it.un)}</td><td>${BR(it.unitCost)}${it.ipi||it.st?`<br><small class="muted">IPI ${BR(it.ipi)} • ST ${BR(it.st)}</small>`:''}</td><td>${E(it.ncm)}</td><td>${E(it.cfop)} → ${E(it.cfopEntrada)}</td>
    <td><select data-k><option ${r.kind==='PERSIANA'?'selected':''}>PERSIANA</option><option ${r.kind==='ESTOQUE'?'selected':''}>ESTOQUE</option><option>IGNORAR</option></select></td>
    <td><input data-s style="min-width:260px" list="${r.kind==='PERSIANA'?'nfeBlindList':'nfeStockList'}" value="${E(r.sel)}" placeholder="${r.kind==='PERSIANA'?'Pedido / cliente / cor':'SKU ou nome do estoque'}"></td></tr>`});
  h+=`</tbody></table></div>`;
  if(nf.dups.length)h+=`<h4>Contas a pagar que serão geradas</h4><ul>${nf.dups.map(d=>`<li>${E(d.nDup)} • vence ${E(d.venc.split('-').reverse().join('/'))} • ${BR(d.valor)}</li>`).join('')}</ul>`;
  else h+=`<p class="muted">A nota não traz parcelas (cobr/dup): nenhum título será gerado.</p>`;
  h+=`<p id="nfeMsg" class="muted"></p><button class="btn primary" id="nfeGo" ${already?'disabled':''}>IMPORTAR NOTA</button></div>`;
  box.innerHTML=h;
  box.querySelectorAll('tr[data-i]').forEach(tr=>{
    const r=cur.rows[tr.dataset.i],k=tr.querySelector('[data-k]'),s=tr.querySelector('[data-s]');k.value=r.kind;
    k.onchange=()=>{r.kind=k.value;s.value='';s.list&&s.setAttribute('list',r.kind==='PERSIANA'?'nfeBlindList':'nfeStockList');s.disabled=r.kind==='IGNORAR'};
    s.oninput=()=>{r.sel=s.value};
  });
  $('nfeNewSup')&&($('nfeNewSup').onclick=()=>{
    const n=nf.emit,obj={id:uid(),name:n.nome,cnpj:fmtCnpj(n.cnpj),ie:n.ie,address:n.end,contact:'',contactInfo:n.fone,materialTypes:[],productType:'',condition:'',avgDays:0,notes:'Cadastrado pela importação do XML da NF '+nf.nNF,createdFrom:'NFE'};
    db.suppliers=db.suppliers||[];db.suppliers.unshift(obj);queueSave();try{renderSuppliers()}catch(_){}render();
  });
  $('nfeGo').onclick=doImport;
}

async function doImport(){
  const nf=cur.nf,msg=$('nfeMsg'),btn=$('nfeGo');
  if(!cloudLoaded||cloudLocked)return alert('Banco não sincronizado. Recarregue e tente novamente.');
  if((db.nfeCompras||[]).some(x=>x.chave===nf.chave))return alert('Nota já importada.');
  const sup=findSupplier(nf);if(!sup)return alert('Cadastre o fornecedor primeiro (botão amarelo).');
  const stockLines=[],blindLines=[];
  const bl=orderBlinds(),ps=stockOptions();
  const usedB=new Set();
  for(const r of cur.rows){
    if(r.kind==='IGNORAR')continue;
    if(r.kind==='ESTOQUE'){const p=ps.find(x=>stockLabel(x)===r.sel);if(!p)return alert(`Item ${r.it.n} (${r.it.xProd}): escolha o produto do estoque (digite o SKU ou nome e selecione da lista).`);stockLines.push({r,p})}
    else{const c=bl.find(x=>x.label===r.sel);if(!c)return alert(`Item ${r.it.n} (${r.it.xProd}): escolha a persiana do pedido (ou mude o tipo para IGNORAR).`);if(usedB.has(c.label))return alert(`A persiana "${c.label}" foi escolhida em mais de uma linha.`);usedB.add(c.label);blindLines.push({r,c})}
  }
  if(!confirm(`Importar NF ${nf.nNF}?\n\n• ${stockLines.length} item(ns) entram no estoque\n• ${blindLines.length} persiana(s) vinculadas a pedidos\n• ${nf.dups.length} título(s) a pagar`))return;
  btn.disabled=true;msg.textContent='Importando...';
  try{
    if(stockLines.length){
      const g=new Map();
      for(const {r,p} of stockLines){const x=g.get(p.id)||{product_id:p.id,qty:0,cost:0};x.qty+=r.it.qtd;x.cost+=r.it.cost;g.set(p.id,x)}
      const items=[...g.values()].map(x=>({product_id:x.product_id,qty:x.qty,unit_cost:x.qty?x.cost/x.qty:0}));
      await api('prices',{method:'POST',body:JSON.stringify({action:'RECEBER_COMPRA',order_number:'NF-e '+nf.nNF+' '+sup.name,invoice:nf.nNF,items})});
      for(const {r,p} of stockLines){
        if((r.it.ncm&&r.it.ncm!==p.ncm)||(r.it.cfop&&r.it.cfop!==p.cfop_interstate)){
          try{await api('prices',{method:'POST',body:JSON.stringify({action:'EDITAR',id:p.id,ncm:r.it.ncm,cfop_interstate:r.it.cfop,reason:`NCM/CFOP atualizados pela NF ${nf.nNF}`})})}catch(e){console.warn('NCM/CFOP',e)}
        }
      }
      try{const pr=await api('prices');if(Array.isArray(pr.products))priceProducts=pr.products}catch(_){}
    }
    const now=new Date().toISOString(),user=(typeof currentUser!=='undefined'&&currentUser?.username)||'';
    db.blindReceipts=db.blindReceipts||[];
    for(const {r,c} of blindLines){
      const it=r.it,info={chave:nf.chave,nNF:nf.nNF,item:it.n,fornecedor:sup.name,ncm:it.ncm,cfop:it.cfop,cfopEntrada:it.cfopEntrada,m2:it.qtd,custo:Number(it.cost.toFixed(2)),ipi:it.ipi,icmsSt:it.st,recebidaEm:now.slice(0,10)};
      c.b.nfe=info;c.b.cost=Number(it.cost.toFixed(2));c.b.ncm=it.ncm;c.b.cfop=it.cfop;c.b.recebida=true;
      db.blindReceipts.unshift({id:uid(),orderNumber:c.o.numero,blindId:c.b.id,client:c.o.client||'',...info,status:'EM ESTOQUE - VINCULADA AO PEDIDO'});
    }
    db.payables=db.payables||[];
    const batchId=uid(),created=[];
    nf.dups.forEach((d,i)=>{
      const p={id:uid(),title:`NF ${nf.nNF}`,documentNumber:`NF ${nf.nNF}`+(nf.dups.length>1?` - ${d.nDup||i+1}`:''),definition:sup.name,supplierId:sup.id,supplierName:sup.name,quoteNumber:'',dueDate:d.venc,value:Number(d.valor.toFixed(2)),paidValue:0,paidDate:'',notes:`Gerado do XML da NF ${nf.nNF} (chave ${nf.chave})`,barcode:'',personal:false,batchId,installment:nf.dups.length>1?`${i+1}/${nf.dups.length}`:'',createdAt:now,createdBy:user,attachments:[],nfeChave:nf.chave};
      created.push(p)});
    for(let i=created.length-1;i>=0;i--)db.payables.unshift(created[i]);
    db.nfeCompras=db.nfeCompras||[];
    const linhas=cur.rows.map(r=>{let destino='IGNORADA';if(r.kind==='ESTOQUE')destino='ESTOQUE: '+r.sel;else if(r.kind==='PERSIANA')destino='PERSIANA: '+r.sel;return{n:r.it.n,desc:r.it.xProd,qtd:r.it.qtd,un:r.it.un,custo:Number(r.it.unitCost.toFixed(2)),total:Number(r.it.cost.toFixed(2)),ncm:r.it.ncm,cfop:r.it.cfop,destino}});
    db.nfeCompras.unshift({id:uid(),chave:nf.chave,nNF:nf.nNF,serie:nf.serie,emissao:nf.emissao,fornecedorId:sup.id,fornecedor:sup.name,cnpj:nf.emit.cnpj,vNF:nf.vNF,itens:nf.items.length,estoque:stockLines.length,persianas:blindLines.length,titulos:created.length,titulosInfo:created.map(t=>({doc:t.documentNumber,venc:t.dueDate,valor:t.value})),linhas,importedAt:now,recebidaEm:now.slice(0,10),importedBy:user});
    try{audit('FISCAL','IMPORTAÇÃO NF-e COMPRA',sup.name,`NF ${nf.nNF} • ${BR(nf.vNF)} • ${created.length} título(s)`)}catch(_){}
    queueSave();
    try{renderPayables()}catch(_){}
    msg.innerHTML=`<strong>Nota importada.</strong> ${stockLines.length} item(ns) no estoque, ${blindLines.length} persiana(s) vinculadas, ${created.length} título(s) no Contas a Pagar.`;
    btn.textContent='IMPORTADA';
    setTimeout(()=>{cur=null;const pv=$('fiscalXmlPreview');if(pv)pv.innerHTML='';const f=$('fiscalXml');if(f)f.value='';drawList();toggleImport(false)},1800);
  }catch(e){msg.textContent='Falha: '+e.message;btn.disabled=false}
}

async function onFile(ev){
  const file=ev.target.files?.[0],node=$('fiscalXmlPreview');if(!file)return;
  if(file.size>5e6){node.textContent='XML maior que 5 MB. Arquivo não aberto.';return}
  try{const nf=parse(await file.text());cur={nf,rows:[]};render()}catch(e){node.textContent='Falha ao ler XML: '+e.message}
}

/* ---------- lista de notas importadas (recolhidas) */
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'-';
let openId=null;
function listCard(){return document.querySelector('[data-fiscal-section="buy"]')}
function drawList(){
  const host=$('nfeLista');if(!host)return;
  const all=db.nfeCompras||[];
  const q=N($('nfeBusca')?.value||''),fo=$('nfeFiltro')?.value||'',mes=$('nfeMes')?.value||'';
  const forn=[...new Set(all.map(x=>x.fornecedor))].sort();
  const fsel=$('nfeFiltro');if(fsel&&fsel.dataset.n!==String(forn.length)){fsel.dataset.n=forn.length;const v=fsel.value;fsel.innerHTML='<option value="">Todos os fornecedores</option>'+forn.map(f=>`<option>${E(f)}</option>`).join('');fsel.value=v}
  const rows=all.filter(x=>(!q||N(x.nNF).includes(q)||N(x.fornecedor).includes(q))&&(!fo||x.fornecedor===fo)&&(!mes||String(x.recebidaEm||'').startsWith(mes)));
  const tot=rows.reduce((a,x)=>a+Number(x.vNF||0),0);
  let h=`<div class="table-wrap"><table class="table"><thead><tr><th>Fornecedor</th><th>Emissão</th><th>Nº da nota</th><th>Recebimento</th><th>Nº de títulos</th><th>Valor</th><th></th></tr></thead><tbody>`;
  h+=rows.map(x=>{
    const op=openId===x.id;
    let r=`<tr><td>${E(x.fornecedor)}</td><td>${dBR(x.emissao)}</td><td>${E(x.nNF)}</td><td>${dBR(x.recebidaEm)}</td><td>${x.titulos||0}</td><td>${BR(x.vNF)}</td><td><button class="btn ghost" data-nfe-open="${E(x.id)}">${op?'FECHAR DETALHES':'ABRIR DETALHES DA NOTA'}</button></td></tr>`;
    if(op){
      r+=`<tr><td colspan="7" style="background:#f6f8f7"><p><strong>Resumo:</strong> ${x.itens} itens • ${x.estoque||0} no estoque • ${x.persianas||0} persiana(s) vinculadas • ${x.titulos||0} título(s) • importada por ${E(x.importedBy||'-')} em ${dBR(x.importedAt)}</p><p style="word-break:break-all"><small class="muted">Chave: ${E(x.chave)}</small></p>`;
      if((x.titulosInfo||[]).length)r+=`<p><strong>Títulos gerados:</strong> ${x.titulosInfo.map(t=>`${E(t.doc)} • ${dBR(t.venc)} • ${BR(t.valor)}`).join(' &nbsp;|&nbsp; ')}</p>`;
      if((x.linhas||[]).length)r+=`<div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Descrição</th><th>Qtd</th><th>Custo/un</th><th>NCM</th><th>CFOP</th><th>Destino</th></tr></thead><tbody>${x.linhas.map(l=>`<tr><td>${l.n}</td><td>${E(l.desc)}</td><td>${Number(l.qtd).toLocaleString('pt-BR',{maximumFractionDigits:4})} ${E(l.un)}</td><td>${BR(l.custo)}</td><td>${E(l.ncm)}</td><td>${E(l.cfop)}</td><td>${E(l.destino)}</td></tr>`).join('')}</tbody></table></div>`;
      r+=`</td></tr>`;
    }
    return r}).join('')||`<tr><td colspan="7" class="muted">${all.length?'Nenhuma nota encontrada para o filtro.':'Nenhuma nota importada ainda.'}</td></tr>`;
  h+=`</tbody></table></div><p class="muted">${rows.length} nota(s) • total ${BR(tot)}</p>`;
  host.innerHTML=h;
  host.querySelectorAll('[data-nfe-open]').forEach(b=>b.onclick=()=>{openId=openId===b.dataset.nfeOpen?null:b.dataset.nfeOpen;drawList()});
}
function toggleImport(show){
  const w=$('nfeImportWrap');if(!w)return;w.hidden=!show;const b=$('nfeToggle');if(b)b.textContent=show?'FECHAR IMPORTAÇÃO':'+ IMPORTAR NOVA NOTA (XML)';
}
function buildLayout(){
  const sec=listCard();if(!sec||$('nfeLista'))return;
  const x=$('fiscalXml'),lab=x.closest('label'),notice=sec.querySelector('.notice'),pv=$('fiscalXmlPreview');
  const top=document.createElement('div');
  top.innerHTML=`<div class="actions" style="margin:10px 0;gap:8px;flex-wrap:wrap"><input class="search" id="nfeBusca" placeholder="Buscar por nº da nota ou fornecedor" style="min-width:260px"><select id="nfeFiltro"><option value="">Todos os fornecedores</option></select><label class="muted" style="display:flex;align-items:center;gap:6px">Mês do recebimento <input type="month" id="nfeMes"></label><button class="btn primary" id="nfeToggle" type="button">+ IMPORTAR NOVA NOTA (XML)</button></div><div id="nfeLista"></div><div id="nfeImportWrap" hidden></div>`;
  (notice||sec.firstElementChild).after(top);
  const wrap=top.querySelector('#nfeImportWrap');wrap.append(lab,pv);
  $('nfeBusca').oninput=drawList;$('nfeFiltro').onchange=drawList;$('nfeMes').onchange=drawList;
  $('nfeToggle').onclick=()=>toggleImport($('nfeImportWrap').hidden);
  drawList();
}
function hook(){
  const x=$('fiscalXml');if(!x)return;buildLayout();drawList();if(x.dataset.nfe)return;x.dataset.nfe='1';x.onchange=onFile;
  const lab=x.closest('label');if(lab)lab.firstChild.textContent='Selecionar XML da NF-e de compra para conferência e importação';
  const n=x.closest('[data-fiscal-section]')?.querySelector('.notice');
  if(n)n.textContent='Importação de XML: confira os itens, escolha com qual produto do estoque / persiana de pedido cada linha será conciliada e clique em IMPORTAR NOTA. Não há comunicação com a SEFAZ.';
}
if(typeof setView==='function'){const prev=setView;setView=function(id){const r=prev.apply(this,arguments);if(id==='fiscalHome')setTimeout(hook,0);return r}}

/* menu: Notas Fiscais abre duas opções (Compra / Venda) */
function go(sec){setView('fiscalHome');setTimeout(()=>{hook();$(sec==='buy'?'fiscalBuy':'fiscalSell')?.click()},60)}
if(typeof renderNav==='function'){const pn=renderNav;renderNav=function(){
  const r=pn.apply(this,arguments);
  try{
    document.querySelectorAll('#nav .nav-group').forEach(g=>{
      const t=g.querySelector('.nav-group-title')?.textContent||'';
      if(!/NOTAS FISCAIS/i.test(t)||g.dataset.nfeSplit)return;
      const box=g.querySelector('.nav-group-items');if(!box)return;
      g.dataset.nfeSplit='1';
      const mk=(label,sec)=>{const b=document.createElement('button');b.type='button';b.className='nav-btn';b.textContent=label;b.onclick=()=>go(sec);return b};
      box.innerHTML='';box.append(mk('NOTAS DE COMPRA','buy'),mk('NOTAS DE VENDA','sell'));
    });
  }catch(e){console.warn('nav fiscal',e)}
  return r}}
window.NFeCompra={parse};
})();
