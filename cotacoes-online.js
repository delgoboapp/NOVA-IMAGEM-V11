/* Nova Imagem V14.10 — menu COTAÇÕES ONLINE (pedidos feitos no configurador público).
   V18.2 — também recebe os leads da Lia (chat do site), indicadores de leads e contador no menu. */
(function(){
 'use strict';
 const ID='cotacoesOnline';
 let items=[],filter='TODAS';
 const fmtDate=iso=>{try{return new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}catch{return iso}};
 const n=v=>String(v).replace('.',',');
 const wa=(t,nome,amb)=>{const d=String(t||'').replace(/\D/g,'');return d?'https://wa.me/55'+d+'?text='+encodeURIComponent('Olá, '+nome+'! Aqui é da Nova Imagem Cortinas. Recebemos seu pedido de cotação para '+amb+'.'):'#'};
 async function load(){
  const box=document.getElementById('coBody');if(box)box.innerHTML='<p class="muted">Carregando…</p>';
  loadStats();
  try{const j=await api('cotacoes');items=j.items||[];}catch(e){if(box)box.innerHTML='<p class="muted">Falha ao carregar: '+esc(e.message)+'</p>';return}
  draw();badge();
 }
 function draw(){
  const box=document.getElementById('coBody');if(!box)return;
  const novas=items.filter(x=>x.status==='NOVA').length;
  const list=items.filter(x=>filter==='RASCUNHO'?x.status==='RASCUNHO':(x.status!=='RASCUNHO'&&(filter==='TODAS'||x.status===filter||x.origem===filter)));
  const cnt=document.getElementById('coCount');if(cnt)cnt.textContent=novas?novas+' nova'+(novas>1?'s':'')+' • '+items.filter(x=>x.status!=='RASCUNHO').length+' no total':items.filter(x=>x.status!=='RASCUNHO').length+' no total';
  if(!list.length){box.innerHTML='<p class="muted" style="padding:14px">Nenhuma cotação'+(filter==='TODAS'?' recebida ainda.':' neste filtro.')+'</p>';return}
  box.innerHTML='<div class="table-wrap" style="overflow:auto"><table><thead><tr><th>Data</th><th>Origem</th><th>Cliente</th><th>Contato</th><th>Ambiente</th><th>Largura</th><th>Altura</th><th>Fixação</th><th>Tecido</th><th>Cor</th><th>Forro</th><th>Obs.</th><th>Situação</th><th></th></tr></thead><tbody>'+list.map(x=>'<tr style="'+(x.status==='NOVA'?'background:#f2faf8':'')+'"><td>'+esc(fmtDate(x.created_at))+'</td><td>'+(x.origem==='LIA'?'<span class="badge" style="background:#f6ecd9;color:#7a5a24">Lia</span>':'<span class="badge">Configurador</span>')+'</td><td><b>'+esc(x.nome)+'</b>'+(liaDados(x).cidade?'<br><small>Instalação: '+esc(liaDados(x).cidade)+'</small>':'')+(liaDados(x).estimativa&&liaDados(x).estimativa.vista?'<br><small>Estimativa do configurador: '+money(liaDados(x).estimativa.vista)+' à vista</small>':'')+(liaDados(x).persiana?'<br><span class="badge warn" title="O cliente marcou no configurador que também precisa de persianas">TAMBÉM QUER PERSIANAS</span>':'')+'</td><td>'+esc(x.telefone||(x.origem==='LIA'?'pelo WhatsApp':''))+'</td><td>'+esc(x.ambiente)+liaItens(x)+'</td><td>'+(x.largura?n(x.largura)+' cm':'—')+'</td><td>'+(x.altura?n(x.altura)+' cm':'—')+'</td><td>'+esc(x.fixacao)+'</td><td>'+esc(x.tecido)+'</td><td>'+esc(x.cor)+'</td><td>'+esc(x.forro)+'</td><td>'+esc(x.obs||'')+'</td><td><span class="badge '+(x.status==='NOVA'?'warn':x.status==='RASCUNHO'?'':'ok')+'">'+(x.status==='NOVA'?'Nova':x.status==='RASCUNHO'?'Incompleta':'Atendida')+'</span></td><td style="white-space:nowrap">'+(x.origem==='LIA'&&(liaDados(x).historico||[]).length?'<button class="btn secondary" data-co-conv="'+esc(x.id)+'">VER CONVERSA</button> ':'')+'<button class="btn primary" data-co-q="'+esc(x.id)+'">TRANSFORMAR EM ORÇAMENTO</button> '+(x.telefone?'<a class="btn secondary" target="_blank" rel="noopener" href="'+wa(x.telefone,x.nome,x.ambiente)+'">WhatsApp</a>':'')+' <button class="btn secondary" data-co-st="'+esc(x.id)+'" data-to="'+(x.status==='NOVA'?'ATENDIDA':'NOVA')+'">'+(x.status==='NOVA'?'Marcar atendida':'Reabrir')+'</button>'+(typeof isGestor==='function'&&isGestor()?' <button class="btn secondary" data-co-del="'+esc(x.id)+'">Excluir</button>':'')+'</td></tr>').join('')+'</tbody></table></div>';
  box.querySelectorAll('[data-co-q]').forEach(b=>b.onclick=()=>{const it=items.find(x=>x.id===b.dataset.coQ);if(it)toQuote(it)});
  box.querySelectorAll('[data-co-conv]').forEach(b=>b.onclick=()=>{const it=items.find(x=>x.id===b.dataset.coConv);if(it)verConversa(it)});
  box.querySelectorAll('[data-co-st]').forEach(b=>b.onclick=async()=>{try{await api('cotacoes',{method:'PATCH',body:JSON.stringify({id:b.dataset.coSt,status:b.dataset.to})});const it=items.find(x=>x.id===b.dataset.coSt);if(it)it.status=b.dataset.to;draw()}catch(e){alert(e.message)}});
  box.querySelectorAll('[data-co-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Excluir esta cotação online?'))return;try{await api('cotacoes',{method:'DELETE',body:JSON.stringify({id:b.dataset.coDel})});items=items.filter(x=>x.id!==b.dataset.coDel);draw()}catch(e){alert(e.message)}});
 }

 // ---- V19.4: conversa completa da Lia ----
 function verConversa(x){
  const d=liaDados(x),h=d.historico||[];
  const html='<h2>Conversa com a Lia — '+esc(x.nome)+'</h2><p class="muted">'+esc(fmtDate(x.created_at))+(x.telefone?' • '+esc(x.telefone):'')+(d.cidade?' • '+esc(d.cidade):'')+'</p><div style="display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto;padding:8px;background:#f7f6f2;border-radius:12px">'+h.map(m=>'<div style="max-width:85%;padding:8px 11px;border-radius:12px;font-size:14px;white-space:pre-line;'+(m.de==='cliente'?'align-self:flex-end;background:#0b7570;color:#fff':'align-self:flex-start;background:#fff;border:1px solid #e3e5e2')+'">'+esc(m.t)+'</div>').join('')+'</div>'+(x.telefone?'<p style="margin-top:12px"><a class="btn primary" target="_blank" rel="noopener" href="'+wa(x.telefone,x.nome,x.ambiente)+'">Chamar no WhatsApp</a></p>':'');
  if(typeof openModal==='function')openModal(html);else alert(h.map(m=>(m.de==='cliente'?'Cliente: ':'Lia: ')+m.t).join('\n'));
 }
 // ---- V18.2: detalhes da conversa da Lia (todos os ambientes) ----
 function liaDados(x){try{return JSON.parse(x.dados||'{}')}catch(_){return {}}}
 function liaItens(x){
  if(x.origem!=='LIA')return '';
  const d=liaDados(x),its=d.itens||[];
  const linhas=its.map(i=>[i.ambiente,i.produto,i.instalacao,i.aberturas&&i.aberturas.toLowerCase(),i.canto,i.prega&&('prega '+i.prega),i.forro,i.tipo,i.tecido,i.acabamento,i.motorizada&&('motor: '+i.motorizada),i.medidas].filter(Boolean).join(' · '));
  return '<div class="muted" style="font-size:12px;margin-top:4px;min-width:260px">'+linhas.map(esc).join('<br>')+(x.completo?'':'<br><b>Conversa incompleta</b>')+'</div>';
 }

 // ---- V18.2: indicadores de leads (cards + evolução) ----
 let stats=null;
 async function loadStats(){
  const box=document.getElementById('coStats');if(!box)return;
  try{stats=await api('cotacoes?stats=1');drawStats()}catch(e){box.innerHTML='<p class="muted">Indicadores indisponíveis: '+esc(e.message)+'</p>'}
 }
 function card(t,v,ant,rot){
  const d=v-ant,c=d>0?'#0a7f79':d<0?'#b3412e':'#5b6b69';
  return '<div style="flex:1 1 150px;background:#fff;border:1px solid #dfe8e6;border-radius:12px;padding:12px 14px"><div class="muted" style="font-size:12px;font-weight:600;letter-spacing:.5px">'+t+'</div><div style="font-size:30px;font-weight:700;color:#12302f;line-height:1.2">'+v+'</div><div style="font-size:12px;color:'+c+'">'+(d>0?'▲ '+d:d<0?'▼ '+(-d):'= ')+' '+rot+' ('+ant+')</div></div>';
 }
 function barras(titulo,rotulos,serieA,serieB,altura){
  const W=600,H=altura||150,max=Math.max(1,...rotulos.map((_,i)=>serieA[i]+serieB[i])),bw=Math.max(8,Math.floor(W/rotulos.length*0.7));
  let g='';
  rotulos.forEach((r,i)=>{
   const x=i*(W/rotulos.length)+3,ha=serieA[i]/max*(H-34),hb=serieB[i]/max*(H-34),tot=serieA[i]+serieB[i];
   g+='<g><title>'+esc(r)+': '+tot+' lead(s) — Configurador '+serieA[i]+', Lia '+serieB[i]+'</title>'+
    '<rect x="'+x+'" y="'+(H-16-ha)+'" width="'+bw+'" height="'+ha+'" fill="#0a7f79" rx="2"/>'+
    '<rect x="'+x+'" y="'+(H-16-ha-hb)+'" width="'+bw+'" height="'+hb+'" fill="#d9b77e" rx="2"/>'+
    (tot?'<text x="'+(x+bw/2)+'" y="'+(H-20-ha-hb)+'" font-size="10" text-anchor="middle" fill="#12302f">'+tot+'</text>':'')+
    ((rotulos.length<=12||i%5===0||i===rotulos.length-1)?'<text x="'+(x+bw/2)+'" y="'+(H-3)+'" font-size="10" text-anchor="middle" fill="#5b6b69">'+esc(r)+'</text>':'')+'</g>';
  });
  return '<div style="flex:1 1 420px;min-width:0;background:#fff;border:1px solid #dfe8e6;border-radius:12px;padding:12px 14px"><div style="font-weight:600;margin-bottom:6px">'+titulo+'</div><div><svg role="img" aria-label="'+esc(titulo)+'" viewBox="0 0 '+W+' '+H+'" style="display:block;width:100%;height:auto">'+g+'</svg></div></div>';
 }
 function drawStats(){
  const box=document.getElementById('coStats');if(!box||!stats)return;
  const c=stats.cards||{},hoje=stats.hoje||new Date().toISOString().slice(0,10);
  const base=new Date(hoje+'T12:00:00Z'),dias=[],meses=[];
  for(let i=29;i>=0;i--){const d=new Date(base);d.setUTCDate(d.getUTCDate()-i);dias.push(d.toISOString().slice(0,10))}
  for(let i=11;i>=0;i--){const d=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()-i,1));meses.push(d.toISOString().slice(0,7))}
  const soma=(lista,campo,chave,orig)=>lista.filter(r=>r[campo]===chave&&(orig==='LIA'?r.o==='LIA':r.o!=='LIA')).reduce((a,r)=>a+r.n,0);
  const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const l=stats.lia||{},taxa=l.iniciadas?Math.round(l.enviadas/l.iniciadas*100):0;
  box.innerHTML='<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">'+card('LEADS HOJE',c.hoje||0,c.ontem||0,'vs ontem')+card('ESTA SEMANA',c.semana||0,c.semanaAnterior||0,'vs semana anterior')+card('ESTE MÊS',c.mes||0,c.mesAnterior||0,'vs mês anterior')+
   '<div style="flex:1 1 150px;background:#fff;border:1px solid #dfe8e6;border-radius:12px;padding:12px 14px"><div class="muted" style="font-size:12px;font-weight:600;letter-spacing:.5px">CONVERSAS COM A LIA • 30 DIAS</div><div style="font-size:30px;font-weight:700;color:#12302f;line-height:1.2">'+(l.iniciadas||0)+'</div><div class="muted" style="font-size:12px">'+(l.enviadas||0)+' chegaram ao WhatsApp ('+taxa+'%)</div></div></div>'+
   '<div style="display:flex;gap:10px;flex-wrap:wrap">'+
   barras('Leads por dia — últimos 30 dias',dias.map(d=>d.slice(8,10)+'/'+d.slice(5,7)),dias.map(d=>soma(stats.dia||[],'d',d,'CONF')),dias.map(d=>soma(stats.dia||[],'d',d,'LIA')))+
   barras('Leads por mês — últimos 12 meses',meses.map(m=>MES[+m.slice(5,7)-1]+'/'+m.slice(2,4)),meses.map(m=>soma(stats.mes||[],'m',m,'CONF')),meses.map(m=>soma(stats.mes||[],'m',m,'LIA')))+
   '</div><div class="muted" style="font-size:12px;margin-top:6px"><span style="display:inline-block;width:10px;height:10px;background:#0a7f79;border-radius:2px"></span> Configurador &nbsp; <span style="display:inline-block;width:10px;height:10px;background:#d9b77e;border-radius:2px"></span> Lia (chat) &nbsp;•&nbsp; 1 lead = 1 cliente, mesmo com vários ambientes.</div>';
 }

 // ---- V18.2: contador de cotações novas no menu ----
 function badge(){
  const b=document.getElementById('niCotOnlineNav');if(!b)return;
  const novas=new Set(items.filter(x=>x.status==='NOVA').map(x=>x.grupo||x.id)).size;
  b.textContent='🛒 COTAÇÕES ONLINE'+(novas?' ('+novas+')':'');
  b.style.fontWeight=novas?'800':'';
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
  if(it.origem==='LIA'){
   // V18.2: lead da Lia — preenche ambiente e medidas do 1º item; o resto vai na nota para o vendedor escolher.
   const d=liaDados(it),i0=(d.itens||[])[0]||{};
   if(i0.ambiente)set('eName',i0.ambiente);if(it.largura)set('eWidth',it.largura);if(it.altura)set('eHeight',it.altura);
   const box=document.getElementById('coImportNote');box?.remove();
   const nd=document.createElement('div');nd.id='coImportNote';nd.className='card no-print';nd.style.cssText='margin:12px 0;border-left:4px solid #d9b77e;background:#fbf6ec';
   nd.innerHTML='<b>Lead da Lia: '+esc(it.nome)+'</b>'+(it.telefone?' — '+esc(it.telefone):' — o telefone chega pelo WhatsApp')+(d.cidade?' • '+esc(d.cidade):'')+'.<br>'+(d.itens||[]).map(i=>esc([i.ambiente,i.produto,i.instalacao,i.aberturas&&i.aberturas.toLowerCase(),i.canto,i.prega&&('prega '+i.prega),i.forro,i.tipo,i.tecido,i.acabamento,i.motorizada&&('motorizada: '+i.motorizada),i.medidas].filter(Boolean).join(' · '))).join('<br>')+'<br><span class="muted">'+esc(it.obs||'')+'</span><br><b>Escolha manualmente</b> tecido, cor e fixação. <button type="button" class="btn secondary" id="coNoteOk" style="float:right">OK</button>';
   const host=document.getElementById('view-quote');if(host){const top=host.querySelector('.topbar');top?top.after(nd):host.prepend(nd);document.getElementById('coNoteOk').onclick=()=>nd.remove()}
   return;
  }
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
   set('eLiningPleat','WAVE');set('eLiningGather',tipo==='LEVE'?'2.0':'1.5');
   const cf=nz((liaDados(it).corForro)||'');
   if(cf&&l){const cfs=cf.replace('OFF-WHITE','OFF');if(!pickOption($('eLiningColor'),x=>x.includes(cfs)))miss.push('cor do forro ('+liaDados(it).corForro+')')}else if(!cf)miss.push('cor do forro');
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
  div.innerHTML='<header class="topbar"><div><h1>Cotações Online</h1><p>Pedidos feitos pelos clientes no configurador de cortinas e na Lia (chat do site). <span id="coCount"></span></p></div><div class="actions no-print"><select id="coFilter" class="btn secondary"><option value="TODAS">Todas</option><option value="NOVA">Novas</option><option value="ATENDIDA">Atendidas</option><option value="RASCUNHO">Conversas incompletas da Lia</option><option value="CONFIGURADOR">Só configurador</option><option value="LIA">Só Lia</option></select> <button id="coReload" class="btn secondary" type="button">Atualizar</button></div></header><div id="coStats" style="margin:0 0 12px"><p class="muted">Carregando indicadores…</p></div><div class="card"><div id="coBody"></div></div>';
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
   const j=await api('cotacoes');items=j.items||[];badge();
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
    const ds=document.createElement('span');ds.textContent=(l[0].origem==='LIA'?'Lia • ':'')+l[0].nome+' • '+(l[0].telefone||'pelo WhatsApp')+' • '+l.map(x=>x.ambiente).join(', ')+(l.length>1?' ('+l.length+' ambientes)':'');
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
 renderNav=function(){navOrig();const nav=document.getElementById('nav');if(!nav||nav.querySelector('#niCotOnlineNav'))return;const b=document.createElement('button');b.id='niCotOnlineNav';b.type='button';b.className='nav-group-title';b.textContent='🛒 COTAÇÕES ONLINE';b.onclick=()=>setView(ID);nav.appendChild(b);badge()};
 const setViewOrig=setView;
 setView=function(id){if(id!==ID)return setViewOrig(id);document.querySelectorAll('.view').forEach(v=>v.classList.remove('active','print-target'));document.getElementById('view-'+ID)?.classList.add('active');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));view()};
})();
