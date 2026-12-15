/* Nova Imagem V19.7 — COMERCIAL › FOLLOW UP
   Junta num lugar só os orçamentos ainda não convertidos em pedido e as cotações do configurador e da Lia,
   com o botão CONVERSAR NO WHATSAPP (mensagem padrão para retomar o atendimento). */
(function(){
 'use strict';
 const ID='followUp';
 // menu: COMERCIAL › FOLLOW UP (logo depois de Orçamentos)
 if(typeof NAV!=='undefined'&&!NAV.some(x=>x[0]===ID))NAV.push([ID,'Follow Up','all']);
 if(typeof NAV_GROUPS!=='undefined'){const g=NAV_GROUPS.find(x=>x.id==='commercial');if(g&&!g.items.includes(ID)){const i=g.items.indexOf('quotes');g.items.splice(i>=0?i+1:g.items.length,0,ID)}}
 // quem pode ver Orçamentos pode ver o Follow Up
 const hpOrig=hasPermission;hasPermission=function(a){return hpOrig(a===ID?'quotes':a)};
 if(!document.getElementById('view-'+ID)){const s=document.createElement('section');s.id='view-'+ID;s.className='view';(document.getElementById('view-cotacoesOnline')||document.querySelector('.view')).after(s)}

 const MSG=()=>{const h=new Date().getHours();return (h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+'! Vamos dar continuidade ao seu atendimento!'};
 const dig=t=>String(t||'').replace(/\D/g,'');
 const fone=t=>{let d=dig(t);if(d.startsWith('0'))d=d.replace(/^0+/,'');if(d.length===10||d.length===11)d='55'+d;return d.length>=12&&d.length<=13?d:''};
 const waLink=t=>{const d=fone(t);return d?'https://wa.me/'+d+'?text='+encodeURIComponent(MSG()):''};
 const dias=iso=>{const t=new Date(String(iso||'').length===10?iso+'T12:00:00':iso).getTime();return isFinite(t)?Math.max(0,Math.floor((Date.now()-t)/864e5)):null};
 const fdt=iso=>{try{return new Date(String(iso).length===10?iso+'T12:00:00':iso).toLocaleDateString('pt-BR')}catch(_){return iso||''}};
 // registro local do último contato e itens ocultados (por usuário, neste navegador)
 const KEY=()=>'niFollowUp:'+(typeof currentUsername==='function'?currentUsername():'');
 const mem=()=>{try{return JSON.parse(localStorage.getItem(KEY())||'{}')}catch(_){return {}}};
 const save=m=>{try{localStorage.setItem(KEY(),JSON.stringify(m))}catch(_){}};
 let online=[],filtro='TODOS',busca='',verOcultos=false;

 function linhas(){
  const conv=new Set((db.orders||[]).map(o=>Number(o.quoteNumber)));
  const L=[];
  for(const q of (db.quotes||[]).filter(canSeeQuote)){
   if(conv.has(Number(q.numero)))continue;
   let total=0;try{total=quoteTotals(q).cash}catch(_){}
   const cli=(db.clients||[]).find(c=>norm(c.name)===norm(q.client));
   L.push({key:'Q'+q.numero,tipo:'ORCAMENTO',data:q.date,nome:q.client,tel:q.contact||cli?.phone||cli?.contact||'',
    resumo:'Orçamento '+String(q.numero).padStart(6,'0')+' • '+((q.environments||[]).map(e=>e.name).filter(Boolean).join(', ')||'—'),valor:total,vendedor:displaySeller(q),numero:q.numero});
  }
  const gr={};
  for(const x of online){const k=x.grupo||x.id;(gr[k]=gr[k]||[]).push(x)}
  for(const k of Object.keys(gr)){
   const l=gr[k],x=l[0];let est=0;
   for(const y of l){try{est+=Number(JSON.parse(y.dados||'{}').estimativa?.vista||0)}catch(_){}}
   L.push({key:'O'+k,tipo:x.origem==='LIA'?'LIA':'CONFIGURADOR',data:l.map(y=>y.created_at).sort()[0],nome:x.nome,tel:x.telefone||'',
    resumo:l.map(y=>y.ambiente).filter(Boolean).join(', ')+(l.length>1?' ('+l.length+' ambientes)':''),valor:est,vendedor:'',status:l.some(y=>y.status==='NOVA')?'NOVA':'ATENDIDA'});
  }
  return L.sort((a,b)=>String(b.data).localeCompare(String(a.data)));
 }
 const TAG={ORCAMENTO:['Orçamento','#e8f3f1','#0b5f58'],CONFIGURADOR:['Configurador','#e8f3fd','#1f5f99'],LIA:['Lia','#f6ecd9','#7a5a24']};
 function draw(){
  const box=document.getElementById('fuBody');if(!box)return;
  const m=mem(),q=norm(busca);
  const all=linhas(),list=all.filter(x=>(filtro==='TODOS'||x.tipo===filtro)&&(!q||norm(x.nome+' '+x.tel+' '+x.resumo).includes(q))&&(verOcultos?m['h:'+x.key]:!m['h:'+x.key]));
  document.getElementById('fuCount').textContent=list.length+' na lista';
  if(!list.length){box.innerHTML='<p class="muted">Nada para retomar por aqui.</p>';return}
  box.innerHTML='<div class="table-wrap" style="overflow:auto"><table><thead><tr><th>Data</th><th>Origem</th><th>Cliente</th><th>Contato</th><th>Detalhe</th><th>Valor</th><th>Último contato</th><th></th></tr></thead><tbody>'+list.map(x=>{
   const t=TAG[x.tipo],d=dias(x.data),lc=m['c:'+x.key],wl=waLink(x.tel);
   return '<tr><td>'+esc(fdt(x.data))+(d!=null?'<br><small class="muted">'+(d===0?'hoje':d+' dia'+(d>1?'s':''))+'</small>':'')+'</td>'+
    '<td><span class="badge" style="background:'+t[1]+';color:'+t[2]+'">'+t[0]+'</span>'+(x.status==='NOVA'?'<br><small>nova</small>':'')+'</td>'+
    '<td><b>'+esc(x.nome)+'</b>'+(x.vendedor&&x.vendedor!=='-'?'<br><small class="muted">'+esc(x.vendedor)+'</small>':'')+'</td>'+
    '<td>'+esc(x.tel||(x.tipo==='LIA'?'pelo WhatsApp':'—'))+'</td><td>'+esc(x.resumo)+'</td>'+
    '<td>'+(x.valor?money(x.valor)+'<br><small class="muted">'+(x.tipo==='ORCAMENTO'?'à vista':'estimativa à vista')+'</small>':'—')+'</td>'+
    '<td>'+(lc?esc(new Date(lc).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})):'<span class="muted">—</span>')+'</td>'+
    '<td style="white-space:nowrap">'+(wl?'<a class="btn primary" style="background:#1f9d55;border-color:#1f9d55" target="_blank" rel="noopener" href="'+wl+'" data-fu-wa="'+esc(x.key)+'">CONVERSAR NO WHATSAPP</a>':'<button class="btn secondary" disabled title="Sem telefone">SEM TELEFONE</button>')+
    (x.tipo==='ORCAMENTO'?' <button class="btn secondary" type="button" data-fu-open="'+x.numero+'">Abrir</button>':' <button class="btn secondary" type="button" data-fu-co="1">Ver cotação</button>')+
    ' <button class="btn ghost" type="button" data-fu-hide="'+esc(x.key)+'">'+(verOcultos?'Voltar à lista':'Ocultar')+'</button></td></tr>'}).join('')+'</tbody></table></div>';
  box.querySelectorAll('[data-fu-wa]').forEach(a=>a.addEventListener('click',()=>{const m=mem();m['c:'+a.dataset.fuWa]=new Date().toISOString();save(m);setTimeout(draw,300)}));
  box.querySelectorAll('[data-fu-hide]').forEach(b=>b.onclick=()=>{const m=mem(),k='h:'+b.dataset.fuHide;if(m[k])delete m[k];else m[k]=1;save(m);draw()});
  box.querySelectorAll('[data-fu-open]').forEach(b=>b.onclick=()=>{const btn=document.querySelector('[data-q-load="'+b.dataset.fuOpen+'"]');if(btn)btn.click();else{setView('quotes');setTimeout(()=>document.querySelector('[data-q-load="'+b.dataset.fuOpen+'"]')?.click(),300)}});
  box.querySelectorAll('[data-fu-co]').forEach(b=>b.onclick=()=>setView('cotacoesOnline'));
 }
 async function load(){
  const box=document.getElementById('fuBody');if(box)box.innerHTML='<p class="muted">Carregando…</p>';
  try{const j=await api('cotacoes');online=j.items||[]}catch(_){online=[]}
  draw();
 }
 function view(){
  const div=document.getElementById('view-'+ID);if(!div)return;
  div.innerHTML='<header class="topbar"><div><h1>Follow Up</h1><p>Orçamentos ainda não convertidos em pedido e cotações do configurador e da Lia. <span id="fuCount"></span></p></div>'+
   '<div class="actions no-print"><input id="fuBusca" class="btn secondary" style="text-align:left" placeholder="Buscar cliente…"> <select id="fuFiltro" class="btn secondary"><option value="TODOS">Todos</option><option value="ORCAMENTO">Orçamentos</option><option value="CONFIGURADOR">Configurador</option><option value="LIA">Lia</option></select> <label class="btn secondary" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="fuOcultos"> ocultos</label> <button id="fuReload" class="btn secondary" type="button">Atualizar</button></div></header>'+
   '<div class="card"><p class="muted" style="margin:0 0 10px">O botão abre o WhatsApp do cliente com: <b>"'+esc(MSG())+'"</b></p><div id="fuBody"></div></div>';
  const fb=document.getElementById('fuBusca');fb.value=busca;fb.oninput=e=>{busca=e.target.value;draw()};
  const ff=document.getElementById('fuFiltro');ff.value=filtro;ff.onchange=e=>{filtro=e.target.value;draw()};
  const fo=document.getElementById('fuOcultos');fo.checked=verOcultos;fo.onchange=e=>{verOcultos=e.target.checked;draw()};
  document.getElementById('fuReload').onclick=load;
  load();
 }
 const setViewOrig=setView;
 setView=function(id){setViewOrig(id);if(id===ID&&document.getElementById('view-'+ID)?.classList.contains('active'))view()};
 try{if(typeof currentUser!=='undefined'&&currentUser)renderNav()}catch(_){}
})();
