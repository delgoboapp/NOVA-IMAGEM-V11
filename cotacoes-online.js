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
  box.innerHTML='<div class="table-wrap" style="overflow:auto"><table><thead><tr><th>Data</th><th>Cliente</th><th>Contato</th><th>Ambiente</th><th>Largura</th><th>Altura</th><th>Fixação</th><th>Tecido</th><th>Cor</th><th>Forro</th><th>Obs.</th><th>Situação</th><th></th></tr></thead><tbody>'+list.map(x=>'<tr style="'+(x.status==='NOVA'?'background:#f2faf8':'')+'"><td>'+esc(fmtDate(x.created_at))+'</td><td><b>'+esc(x.nome)+'</b></td><td>'+esc(x.telefone)+'</td><td>'+esc(x.ambiente)+'</td><td>'+n(x.largura)+' cm</td><td>'+n(x.altura)+' cm</td><td>'+esc(x.fixacao)+'</td><td>'+esc(x.tecido)+'</td><td>'+esc(x.cor)+'</td><td>'+esc(x.forro)+'</td><td>'+esc(x.obs||'')+'</td><td><span class="badge '+(x.status==='NOVA'?'warn':'ok')+'">'+(x.status==='NOVA'?'Nova':'Atendida')+'</span></td><td style="white-space:nowrap"><a class="btn secondary" target="_blank" rel="noopener" href="'+wa(x.telefone,x.nome,x.ambiente)+'">WhatsApp</a> <button class="btn secondary" data-co-st="'+esc(x.id)+'" data-to="'+(x.status==='NOVA'?'ATENDIDA':'NOVA')+'">'+(x.status==='NOVA'?'Marcar atendida':'Reabrir')+'</button>'+(typeof isGestor==='function'&&isGestor()?' <button class="btn secondary" data-co-del="'+esc(x.id)+'">Excluir</button>':'')+'</td></tr>').join('')+'</tbody></table></div>';
  box.querySelectorAll('[data-co-st]').forEach(b=>b.onclick=async()=>{try{await api('cotacoes',{method:'PATCH',body:JSON.stringify({id:b.dataset.coSt,status:b.dataset.to})});const it=items.find(x=>x.id===b.dataset.coSt);if(it)it.status=b.dataset.to;draw()}catch(e){alert(e.message)}});
  box.querySelectorAll('[data-co-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir esta cotação online?'))return;try{await api('cotacoes',{method:'DELETE',body:JSON.stringify({id:b.dataset.coDel})});items=items.filter(x=>x.id!==b.dataset.coDel);draw()}catch(e){alert(e.message)}});
 }
 function view(){
  const div=document.getElementById('view-'+ID);if(!div)return;
  div.innerHTML='<header class="topbar"><div><h1>Cotações Online</h1><p>Pedidos feitos pelos clientes no configurador de cortinas. <span id="coCount"></span></p></div><div class="actions no-print"><select id="coFilter" class="btn secondary"><option value="TODAS">Todas</option><option value="NOVA">Novas</option><option value="ATENDIDA">Atendidas</option></select> <button id="coReload" class="btn secondary" type="button">Atualizar</button></div></header><div class="card"><div id="coBody"></div></div>';
  document.getElementById('coFilter').value=filter;
  document.getElementById('coFilter').onchange=e=>{filter=e.target.value;draw()};
  document.getElementById('coReload').onclick=load;
  load();
 }
 const navOrig=renderNav;
 renderNav=function(){navOrig();const nav=document.getElementById('nav');if(!nav||nav.querySelector('#niCotOnlineNav'))return;const b=document.createElement('button');b.id='niCotOnlineNav';b.type='button';b.className='nav-group-title';b.textContent='🛒 COTAÇÕES ONLINE';b.onclick=()=>setView(ID);nav.appendChild(b)};
 const setViewOrig=setView;
 setView=function(id){if(id!==ID)return setViewOrig(id);document.querySelectorAll('.view').forEach(v=>v.classList.remove('active','print-target'));document.getElementById('view-'+ID)?.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));view()};
})();
