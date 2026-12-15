/* Nova Imagem V19.7 — OPERACIONAL › CONTADOR
   Clientes atendidos, orçamentos, pedidos, ambientes, cortinas e tecidos mais vendidos (acabamento e forro) no período. */
(function(){
 'use strict';
 const ID='contador';
 if(typeof NAV!=='undefined'&&!NAV.some(x=>x[0]===ID))NAV.push([ID,'Contador','all']);
 if(typeof NAV_GROUPS!=='undefined'){const g=NAV_GROUPS.find(x=>x.id==='operational');if(g&&!g.items.includes(ID))g.items.push(ID)}
 // quem vê Pedidos vê o Contador
 const hpOrig=hasPermission;hasPermission=function(a){return hpOrig(a===ID?'orders':a)};
 if(!document.getElementById('view-'+ID)){const s=document.createElement('section');s.id='view-'+ID;s.className='view';(document.getElementById('view-cotacoesOnline')||document.querySelector('.view')).after(s)}

 const pad=n=>String(n).padStart(2,'0');
 const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
 let per='mes',de='',ate='';
 function faixa(){
  const h=new Date();
  if(per==='mes')return [ymd(new Date(h.getFullYear(),h.getMonth(),1)),ymd(h)];
  if(per==='mesant')return [ymd(new Date(h.getFullYear(),h.getMonth()-1,1)),ymd(new Date(h.getFullYear(),h.getMonth(),0))];
  if(per==='ano')return [h.getFullYear()+'-01-01',ymd(h)];
  if(per==='12m')return [ymd(new Date(h.getFullYear(),h.getMonth()-11,1)),ymd(h)];
  if(per==='custom')return [de||'0000-00-00',ate||'9999-12-31'];
  return ['0000-00-00','9999-12-31'];
 }
 const dentro=(d,[a,b])=>{d=String(d||'').slice(0,10);return d>=a&&d<=b};
 const num=(v,c=0)=>Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c});

 function contar(){
  const f=faixa();
  const qs=(db.quotes||[]).filter(q=>dentro(q.date,f));
  const os=(db.orders||[]).filter(o=>dentro(o.createdDate||o.date,f));
  const clientes=new Set([...qs.map(q=>norm(q.client)),...os.map(o=>norm(o.client))].filter(Boolean));
  let ambientes=0,cortinas=0,completas=0,soAcab=0,soForro=0,persianas=0;
  const acab={},forro={};
  const soma=(m,nome,cor,metros)=>{const k=norm(nome)+' • '+norm(cor||'SEM COR');m[k]=m[k]||{nome:norm(nome),cor:norm(cor||''),metros:0,amb:0};m[k].metros+=Number(metros||0);m[k].amb++};
  for(const o of os){
   for(const e of o.environments||[]){
    ambientes++;
    const fin=e.model!=='LINING'&&e.finish,lin=e.model!=='FINISH'&&e.lining;
    if(fin&&lin){cortinas+=2;completas++}else if(fin){cortinas++;soAcab++}else if(lin){cortinas++;soForro++}
    let c=null;try{c=calcEnvironment(e)}catch(_){}
    if(fin)soma(acab,e.finish,e.finishColor,c?.finishCalc?.consumption);
    if(lin)soma(forro,e.lining,e.liningColor,c?.liningCalc?.consumption);
   }
   for(const b of o.blinds||[])persianas+=Number(b.qty||1);
  }
  const rank=m=>Object.values(m).sort((a,b)=>b.metros-a.metros||b.amb-a.amb);
  return {f,clientes:clientes.size,orcamentos:qs.length,pedidos:os.length,ambientes,cortinas,completas,soAcab,soForro,persianas,acab:rank(acab),forro:rank(forro)};
 }
 function tabela(l,tit){
  const tot=l.reduce((t,x)=>t+x.metros,0)||1,max=l[0]?.metros||1;
  return '<div class="card"><h3 style="margin:0 0 10px">'+tit+'</h3>'+(l.length?'<div class="table-wrap"><table><thead><tr><th>#</th><th>Tecido</th><th>Cor</th><th>Metros</th><th>Ambientes</th><th style="width:30%"></th></tr></thead><tbody>'+l.slice(0,15).map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(x.nome)+'</b></td><td>'+esc(x.cor||'—')+'</td><td>'+num(x.metros,1)+' m <small class="muted">('+num(x.metros/tot*100,0)+'%)</small></td><td>'+x.amb+'</td><td><div style="height:10px;border-radius:5px;background:#0b5f58;width:'+Math.max(2,x.metros/max*100)+'%"></div></td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Nenhum pedido com este tipo de tecido no período.</p>')+'</div>';
 }
 function draw(){
  const box=document.getElementById('ctBody');if(!box)return;
  const r=contar(),fd=d=>d.startsWith('0000')||d.startsWith('9999')?'':d.split('-').reverse().join('/');
  const card=(t,v,s)=>'<div class="kpi"><span>'+t+'</span><strong>'+num(v)+'</strong>'+(s?'<small class="muted">'+s+'</small>':'')+'</div>';
  box.innerHTML='<p class="muted" style="margin:0 0 10px">'+(fd(r.f[0])?'De '+fd(r.f[0])+' até '+fd(r.f[1]):'Todo o período')+' • orçamentos pela data do orçamento, o resto pela data do pedido.</p>'+
   '<div class="grid four" style="margin-bottom:14px">'+
   card('Clientes atendidos',r.clientes,'com orçamento ou pedido')+card('Orçamentos feitos',r.orcamentos)+card('Pedidos feitos',r.pedidos,r.orcamentos?'conversão '+num(r.pedidos/r.orcamentos*100,0)+'%':'')+card('Ambientes feitos',r.ambientes,'nos pedidos')+
   card('Cortinas feitas',r.cortinas,r.completas+' completas (forro + acabamento) • '+r.soAcab+' só acabamento • '+r.soForro+' só forro')+(r.persianas?card('Persianas',r.persianas,'nos pedidos'):'')+'</div>'+
   tabela(r.acab,'Tecidos mais vendidos • a) Acabamento')+'<div style="height:14px"></div>'+tabela(r.forro,'Tecidos mais vendidos • b) Forro');
 }
 function view(){
  const div=document.getElementById('view-'+ID);if(!div)return;
  div.innerHTML='<header class="topbar"><div><h1>Contador</h1><p>Números da produção e das vendas no período.</p></div><div class="actions no-print">'+
   '<select id="ctPer" class="btn secondary"><option value="mes">Este mês</option><option value="mesant">Mês passado</option><option value="ano">Este ano</option><option value="12m">Últimos 12 meses</option><option value="tudo">Tudo</option><option value="custom">Escolher datas</option></select> '+
   '<span id="ctDatas" style="display:none"><input type="date" id="ctDe" class="btn secondary"> <input type="date" id="ctAte" class="btn secondary"></span></div></header><div id="ctBody"></div>';
  const sp=document.getElementById('ctPer');sp.value=per;
  const show=()=>{document.getElementById('ctDatas').style.display=per==='custom'?'':'none'};show();
  sp.onchange=e=>{per=e.target.value;show();draw()};
  document.getElementById('ctDe').value=de;document.getElementById('ctAte').value=ate;
  document.getElementById('ctDe').onchange=e=>{de=e.target.value;draw()};document.getElementById('ctAte').onchange=e=>{ate=e.target.value;draw()};
  draw();
 }
 const setViewOrig=setView;
 setView=function(id){setViewOrig(id);if(id===ID&&document.getElementById('view-'+ID)?.classList.contains('active'))view()};
 try{if(typeof currentUser!=='undefined'&&currentUser)renderNav()}catch(_){}
})();
