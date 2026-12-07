/* Nova Imagem V14.10 — menu COTAÇÕES ONLINE (pedidos feitos no configurador público). */
(function(){
 'use strict';
 const ID='cotacoesOnline';
 let items=[],filter='TODAS';
 const fmtDate=iso=>{try{return new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}catch{return iso}};
 const n=v=>String(v).replace('.',',');
 const wa=(t,nome,amb)=>{const d=String(t||'').replace(/\D/g,'');return d?'https://wa.me/55'+d+'?text='+encodeURIComponent('Olá, '+nome+'! Aqui é da Nova Imagem Cortinas. Recebemos seu pedido de cotação para '+amb+'.'):'#'};
 async function load(){
  const box=document.getElementById('coBody');if(box)box.innerHTML='<p class="muted">Carregando…</p>';
  try{const j=await api('cotacoes');items=j.items||[];}catch(e){if(box)box.innerHTML='<p class="muted">Falha ao carregar: '+esc(e.message)+'</p>';return}
  draw();
 }
 function draw(){
  const box=document.getElementById('coBody');if(!box)return;
  const novas=items.filter(x=>x.status==='NOVA').length;
  const list=items.filter(x=>filter==='TODAS'||x.status===filter);
  const cnt=document.getElementById('coCount');if(cnt)cnt.textContent=novas?novas+' nova'+(novas>1?'s':'')+' • '+items.length+' no total':items.length+' no total';
  if(!list.length){box.innerHTML='<p class="muted" style="padding:14px">Nenhuma cotação'+(filter==='TODAS'?' recebida ainda.':' neste filtro.')+'</p>';return}
  box.innerHTML='<div class="table-wrap" style="overflow:auto"><table><thead><tr><th>Data</th><th>Cliente</th><th>Contato</th><th>Ambiente</th><th>Largura</th><th>Altura</th><th>Fixação</th><th>Tecido</th><th>Cor</th><th>Forro</th><th>Obs.</th><th>Situação</th><th></th></tr></thead><tbody>'+list.map(x=>'<tr style="'+(x.status==='NOVA'?'background:#f2faf8':'')+'"><td>'+esc(fmtDate(x.created_at))+'</td><td><b>'+esc(x.nome)+'</b></td><td>'+esc(x.telefone)+'</td><td>'+esc(x.ambiente)+'</td><td>'+n(x.largura)+' cm</td><td>'+n(x.altura)+' cm</td><td>'+esc(x.fixacao)+'</td><td>'+esc(x.tecido)+'</td><td>'+esc(x.cor)+'</td><td>'+esc(x.forro)+'</td><td>'+esc(x.obs||'')+'</td><td><span class="badge '+(x.status==='NOVA'?'warn':'ok')+'">'+(x.status==='NOVA'?'Nova':'Atendida')+'</span></td><td style="white-space:nowrap"><button class="btn primary" data-co-q="'+esc(x.id)+'">TRANSFORMAR EM ORÇAMENTO</button> <a class="btn secondary" target="_blank" rel="noopener" href="'+wa(x.telefone,x.nome,x.ambiente)+'">WhatsApp</a> <button class="btn secondary" data-co-st="'+esc(x.id)+'" data-to="'+(x.status==='NOVA'?'ATENDIDA':'NOVA')+'">'+(x.status==='NOVA'?'Marcar atendida':'Reabrir')+'</button>'+(typeof isGestor==='function'&&isGestor()?' <button class="btn secondary" data-co-del="'+esc(x.id)+'">Excluir</button>':'')+'</td></tr>').join('')+'</tbody></table></div>';
  box.querySelectorAll('[data-co-q]').forEach(b=>b.onclick=()=>{const it=items.find(x=>x.id===b.dataset.coQ);if(it)toQuote(it)});
  box.querySelectorAll('[data-co-st]').forEach(b=>b.onclick=async()=>{try{await api('cotacoes',{method:'PATCH',body:JSON.stringify({id:b.dataset.coSt,status:b.dataset.to})});const it=items.find(x=>x.id===b.dataset.coSt);if(it)it.status=b.dataset.to;draw()}catch(e){alert(e.message)}});
  box.querySelectorAll('[data-co-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir esta cotação online?'))return;try{await api('cotacoes',{method:'DELETE',body:JSON.stringify({id:b.dataset.coDel})});items=items.filter(x=>x.id!==b.dataset.coDel);draw()}catch(e){alert(e.message)}});
 }

 // ---- TRANSFORMAR EM ORÇAMENTO: abre Novo Orçamento já com cliente e o ambiente preenchidos ----
 const nz=v=>(typeof norm==='function'?norm(v):String(v||'').toUpperCase());
 function pickOption(sel,test){if(!sel)return null;const o=[...sel.options].find(x=>test(nz(x.value)+' '+nz(x.textContent)));if(o){sel.value=o.value;return o.value}return null}
 function toQuote(it){
  if(typeof hasPermission==='function'&&!hasPermission('quote'))return alert('Seu usuário não possui permissão para criar orçamentos.');
  const notes=[],miss=[];
  const sameClient=draft&&nz(draft.client)===nz(it.nome)&&(draft.environments||[]).length>=0&&draft.client;
  if(!sameClient){
   const busy=draft&&(draft.client||(draft.environments||[]).length||(draft.blinds||[]).length||(draft.looseProducts||[]).length);
   if(busy&&!confirm('Já existe um orçamento em andamento. Substituir por um novo orçamento de '+it.nome+'?'))return;
   const u=currentUsername();
   draft={numero:null,client:it.nome,date:today(),address:'',street:'',number:'',complement:'',neighborhood:'',cep:'',document:'',contact:it.telefone,seller:sellerName(currentUser?.username),sellerUser:u,partnerMarkupPercent:partnerMarkupPercent(u),travel:0,discountPercent:0,discountMode:'percent',discountAmount:0,discountReason:'',environments:[],blinds:[],looseProducts:[]};
  }
  setView('quote');
  try{renderQuote()}catch(_){}
  try{if(typeof clearEnv==='function')clearEnv()}catch(_){}
  const set=(id,v)=>{const e=$(id);if(e)e.value=String(v)};
  try{
   set('eName',it.ambiente);set('eWidth',it.largura);set('eHeight',it.altura);
   // tecido de acabamento
   const t=nz(it.tecido),kind=t.includes('12%')?'12':t.includes('6%')?'6':'SINT';
   const f=pickOption($('eFinish'),x=>x.includes('LINHO')&&(kind==='SINT'?x.includes('SINT'):(x.includes(kind+'%')||x.includes(kind+' %')||new RegExp('(^|\\D)'+kind+'(\\D|$)').test(x))));
   if(f){try{refreshFinishColors()}catch(_){}const c=nz(it.cor);if(!pickOption($('eFinishColor'),x=>x.includes(c)))miss.push('cor do tecido ('+it.cor+')')}else miss.push('tecido ('+it.tecido+')');
   set('eFinishPleat','WAVE');set('eFinishGather','3.0');
   // forro
   const fo=nz(it.forro);const tipo=fo.includes('GABARDINE')?'GABARDINE':fo.includes('100%')?'BLACKOUT':'LEVE';
   const l=pickOption($('eLining'),x=>tipo==='GABARDINE'?x.includes('GABARD'):tipo==='BLACKOUT'?(x.includes('BLACK')&&!x.includes('GABARD')):x.includes('FORRO LEVE'));
   if(l){try{refreshLiningColors()}catch(_){}}else miss.push('forro ('+it.forro+')');
   set('eLiningPleat','WAVE');set('eLiningGather',tipo==='BLACKOUT'?'1.5':'2.0');
   miss.push('cor do forro (o cliente não escolhe)');
   // fixação
   const teto=nz(it.fixacao).includes('TETO');
   if(!pickOption($('eFixation'),x=>teto?x.includes('TRILHO SU'):x.includes('VAR')&&x.includes('WAVE')&&!x.includes('CORDA')))miss.push('fixação');
   try{refreshFixColors()}catch(_){}
   try{applyPleatGatherRules()}catch(_){}
   try{updatePreview()}catch(_){}
  }catch(e){miss.push('preenchimento automático parcial ('+e.message+')')}
  note(it,miss);
 }
 function note(it,miss){
  document.getElementById('coImportNote')?.remove();
  const d=document.createElement('div');d.id='coImportNote';d.className='card no-print';d.style.cssText='margin:12px 0;border-left:4px solid #0a7f79;background:#f2faf8';
  d.innerHTML='<b>Cotação online de '+esc(it.nome)+' ('+esc(it.telefone)+') — '+esc(it.ambiente)+'</b><br>Medidas, fixação, tecido, cor e forro foram preenchidos. Confira e clique em adicionar ambiente.<br><span class="muted">Fixação: '+esc(it.fixacao)+' • Franzimento do linho 3:1 (recomendado) • Forro: '+esc(it.forro)+(it.obs?'<br>Observação do cliente: '+esc(it.obs):'')+'</span>'+(miss.length?'<br><b>Escolha manualmente:</b> '+miss.map(esc).join('; '):'')+' <button type="button" class="btn secondary" id="coNoteOk" style="float:right">OK</button>';
  const host=document.getElementById('view-quote');if(!host)return;const top=host.querySelector('.topbar');top?top.after(d):host.prepend(d);
  document.getElementById('coNoteOk').onclick=()=>d.remove();
 }
 function view(){
  const div=document.getElementById('view-'+ID);if(!div)return;
  div.innerHTML='<header class="topbar"><div><h1>Cotações Online</h1><p>Pedidos feitos pelos clientes no configurador de cortinas. <span id="coCount"></span></p></div><div class="actions no-print"><select id="coFilter" class="btn secondary"><option value="TODAS">Todas</option><option value="NOVA">Novas</option><option value="ATENDIDA">Atendidas</option></select> <button id="coReload" class="btn secondary" type="button">Atualizar</button></div></header><div class="card"><div id="coBody"></div></div>';
  document.getElementById('coFilter').value=filter;
  document.getElementById('coFilter').onchange=e=>{filter=e.target.value;draw()};
  document.getElementById('coReload').onclick=load;
  load();
 }

 // ---- ALERTA NA TELA INICIAL: "NOVA COTAÇÃO ONLINE!" (linha azul clarinha, FECHAR / VER COTAÇÃO) ----
 const DK='niCotOnlineDismissed';
 const dismissed=()=>{try{return JSON.parse(localStorage.getItem(DK)||'{}')}catch(_){return {}}};
 const dismiss=k=>{const d=dismissed();d[k]=1;try{localStorage.setItem(DK,JSON.stringify(d))}catch(_){}};
 let alertBusy=false;
 async function homeAlerts(){
  const target=document.getElementById('ni143Alerts');if(!target||alertBusy)return;
  if(typeof currentUser==='undefined'||!currentUser)return;
  alertBusy=true;
  try{
   const j=await api('cotacoes');items=j.items||[];
   const t=document.getElementById('ni143Alerts');if(!t)return;
   t.querySelectorAll('[data-co-alert]').forEach(x=>x.remove());
   const gr={};items.filter(x=>x.status==='NOVA').forEach(x=>{(gr[x.grupo||x.id]=gr[x.grupo||x.id]||[]).push(x)});
   const dm=dismissed(),rows=[];
   Object.keys(gr).forEach(g=>{const l=gr[g],key=g+':'+l.length;if(dm[key])return;rows.push({key,l})});
   if(!rows.length)return;
   const empty=[...t.children].find(c=>!c.dataset.coAlert&&/^Tudo em ordem/.test(c.textContent||''));if(empty)empty.remove();
   rows.reverse().forEach(({key,l})=>{
    const row=document.createElement('div');row.className='ni-alert';row.dataset.coAlert='1';row.style.cssText='background:#e8f3fd;border:1px solid #b6d6f2';
    const info=document.createElement('div');info.className='ni-alert-info';
    const st=document.createElement('strong');st.textContent='NOVA COTAÇÃO ONLINE!';
    const ds=document.createElement('span');ds.textContent=l[0].nome+' • '+l[0].telefone+' • '+l.map(x=>x.ambiente).join(', ')+(l.length>1?' ('+l.length+' ambientes)':'');
    info.append(st,ds);
    const ac=document.createElement('div');ac.className='ni-alert-actions';
    const c=document.createElement('button');c.type='button';c.className='btn secondary';c.textContent='FECHAR';c.onclick=()=>{dismiss(key);row.remove();if(!t.children.length)t.textContent='Tudo em ordem por enquanto. Nenhum alerta pendente.'};
    const v=document.createElement('button');v.type='button';v.className='btn primary';v.textContent='VER COTAÇÃO';v.onclick=()=>{dismiss(key);setView(ID)};
    ac.append(c,v);row.append(info,ac);t.prepend(row);
   });
  }catch(_){}finally{alertBusy=false}
 }
 const renderHomeOrig=renderHome;
 renderHome=function(){renderHomeOrig();homeAlerts()};
 setInterval(()=>{const t=document.getElementById('ni143Alerts');if(t&&t.offsetParent!==null&&!document.hidden)homeAlerts()},60000);
 const navOrig=renderNav;
 renderNav=function(){navOrig();const nav=document.getElementById('nav');if(!nav||nav.querySelector('#niCotOnlineNav'))return;const b=document.createElement('button');b.id='niCotOnlineNav';b.type='button';b.className='nav-group-title';b.textContent='🛒 COTAÇÕES ONLINE';b.onclick=()=>setView(ID);nav.appendChild(b)};
 const setViewOrig=setView;
 setView=function(id){if(id!==ID)return setViewOrig(id);document.querySelectorAll('.view').forEach(v=>v.classList.remove('active','print-target'));document.getElementById('view-'+ID)?.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));view()};
})();
