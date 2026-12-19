/* AGROVELYX 2.5 — Fábrica de Ração › Movimentações da Fábrica
   Venda e utilização de ingredientes separadas entre Granja Lago Azul e Granja São João:
   lançamento, filtro por granja / período / mês de fechamento e download em Excel (.xlsx) e PDF.
   Os lançamentos ficam em erp_records (tipos "Venda de ingredientes" e "Utilização de ingredientes"): não exige migração no D1. */
'use strict';

const V25_GROUP='Fábrica de Ração';
const V25_SUBGROUP='Movimentações da Fábrica';
const V25_FARMS=['Lago Azul','São João'];
/* Cada subitem grava no seu próprio tipo de registro. "Utilização de ração" é o nome usado na primeira versão (2.5.0):
   esses lançamentos continuam aparecendo em "Utilização de ingredientes". */
const V25_CFG={
 'Venda de ingredientes':{type:'Venda de ingredientes',legacy:[],money:true,verb:'venda',
  sub:'Vendas de ingredientes separadas entre a Granja Lago Azul e a Granja São João, com quantidade e valor: lance, filtre por período e baixe em Excel ou PDF para o fechamento mensal (Agroceres).',
  file:'Venda_ingredientes',docTitle:'VENDA DE INGREDIENTES'},
 'Utilização de ingredientes':{type:'Utilização de ingredientes',legacy:['Utilização de ração'],money:false,verb:'utilização',
  sub:'Separação dos ingredientes utilizados entre a Granja Lago Azul e a Granja São João: lance, filtre por período e baixe em Excel ou PDF para o fechamento mensal (Agroceres).',
  file:'Utilizacao_ingredientes',docTitle:'UTILIZAÇÃO DE INGREDIENTES'}};
const V25_PAGES=Object.keys(V25_CFG);
const v25Cfg=()=>V25_CFG[page]||V25_CFG['Utilização de ingredientes'];

/* ============================== Menu =============================== */
(function v25Menu(){
 /* Remove o grupo antigo "Tarefas Lago Azul" (versão 2.5.0/2.5.1) */
 const old=MENU.findIndex(g=>g[0]==='Tarefas Lago Azul');if(old>=0)MENU.splice(old,1);
 /* As telas ficam no grupo "Fábrica de Ração", agrupadas no submenu "Movimentações da Fábrica" */
 const fab=MENU.find(g=>g[0]===V25_GROUP);if(fab){fab[2]=fab[2].filter(p=>!V25_PAGES.includes(p));fab[2].push(...V25_PAGES);}
})();
/* Submenu expansível dentro do grupo (o drawNav do app.js só conhece um nível) */
let v25SubOpen=null;
const v25DrawNavBase=drawNav;
drawNav=function(){v25DrawNavBase();
 const sub=[...nav.querySelectorAll('.nav-sub')].find(d=>d.previousElementSibling?.dataset.expand===V25_GROUP);if(!sub)return;
 const btns=[...sub.querySelectorAll('button[data-p]')].filter(b=>V25_PAGES.includes(b.dataset.p));if(!btns.length)return;
 const open=v25SubOpen??(group===V25_GROUP&&V25_PAGES.includes(page));
 const wrap=document.createElement('div');wrap.className='v25-subgroup'+(open?' open':'');
 wrap.innerHTML=`<button type="button" class="v25-subgroup-toggle" data-v25sub="1" aria-expanded="${open}"><span>${esc(V25_SUBGROUP)}</span>${icon('chevron',13)}</button><div class="v25-subgroup-items"></div>`;
 btns[0].before(wrap);const box=wrap.querySelector('.v25-subgroup-items');for(const b of btns)box.append(b);};
document.addEventListener('click',e=>{const t=e.target.closest('[data-v25sub]');if(!t)return;e.stopPropagation();
 const w=t.closest('.v25-subgroup');v25SubOpen=!w.classList.contains('open');w.classList.toggle('open',v25SubOpen);t.setAttribute('aria-expanded',v25SubOpen);},true);

/* ============================ Utilidades =========================== */
const v25Iso=d=>d.toLocaleDateString('sv-SE');
const v25Today=()=>v25Iso(new Date());
function v25MonthRange(ym){const [y,m]=ym.split('-').map(Number);return {from:`${ym}-01`,to:v25Iso(new Date(y,m,0,12))};}
const v25CurMonth=()=>v25Today().slice(0,7);
function v25PrevMonth(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return v25Iso(d).slice(0,7);}
const V25_MONTHS=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const v25MonthName=ym=>{const [y,m]=ym.split('-');return `${V25_MONTHS[Number(m)-1]} de ${y}`;};
const v25BR=iso=>iso&&/^\d{4}-\d{2}-\d{2}/.test(iso)?iso.slice(0,10).split('-').reverse().join('/'):(iso||'');
const v25Kg=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const v25Num=v=>{const n=Number(String(v??'').replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)?n:0;};
const v25Slug=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'');

const v25States={};
function v25S(){return v25States[page]??={farm:'Todas',...v25MonthRange(v25CurMonth()),month:v25CurMonth(),text:'',showCanceled:false};}
const v25SrcType=new Map();
function v25All(){const c=v25Cfg(),out=[];for(const t of [c.type,...c.legacy])for(const r of (data.records[t]||[])){v25SrcType.set(r._id,t);out.push(r);}return out;}
const v25Item=r=>String(r.Ingrediente??r.Ração??'').trim();
const v25Price=r=>v25Num(r['Valor unitário (R$/kg)']);
const v25Value=r=>{const v=r['Valor total (R$)'];return v!==undefined&&v!==''?v25Num(v):Math.round(v25Num(r['Quantidade (kg)'])*v25Price(r)*100)/100;};
const v25Money=n=>'R$ '+v25Kg(n);
function v25Filtered(){const s=v25S(),q=s.text.trim().toLowerCase();
 return v25All().filter(r=>{
  if(!s.showCanceled&&r.Situação==='Cancelado')return false;
  if(s.farm!=='Todas'&&r.Granja!==s.farm)return false;
  const d=String(r.Data||'');if(s.from&&d<s.from)return false;if(s.to&&d>s.to)return false;
  if(q&&!['Ingrediente','Ração','Destino interno','Documento','Responsável','Observações'].some(k=>String(r[k]||'').toLowerCase().includes(q)))return false;
  return true;}).sort((a,b)=>String(a.Data).localeCompare(String(b.Data))||String(a.Granja).localeCompare(String(b.Granja))||String(a._created||'').localeCompare(String(b._created||'')));}
function v25Totals(list){const act=list.filter(r=>r.Situação!=='Cancelado');const t={total:0,value:0,count:act.length,byFarm:{},byFeed:new Map()};
 for(const f of V25_FARMS)t.byFarm[f]={kg:0,value:0,count:0};
 for(const r of act){const kg=v25Num(r['Quantidade (kg)']),val=v25Value(r);t.total+=kg;t.value+=val;const f=t.byFarm[r.Granja]||(t.byFarm[r.Granja]={kg:0,value:0,count:0});f.kg+=kg;f.value+=val;f.count++;
  const feed=v25Item(r)||'Sem ingrediente informado';if(!t.byFeed.has(feed))t.byFeed.set(feed,Object.fromEntries([...V25_FARMS.map(x=>[x,0]),...V25_FARMS.map(x=>['$'+x,0])]));const row=t.byFeed.get(feed);row[r.Granja]=(row[r.Granja]||0)+kg;row['$'+r.Granja]=(row['$'+r.Granja]||0)+val;}
 return t;}
function v25PeriodLabel(){const s=v25S();if(s.month){const r=v25MonthRange(s.month);if(r.from===s.from&&r.to===s.to)return v25MonthName(s.month)+` (${v25BR(s.from)} a ${v25BR(s.to)})`;}
 if(!s.from&&!s.to)return 'Todo o período';return `${s.from?v25BR(s.from):'início'} a ${s.to?v25BR(s.to):'hoje'}`;}
function v25FarmHeader(){const g=(data.records['Dados da granja']||[])[0]||{};return g['Nome fantasia']||g['Razão social']||sessionUser?.farmName||'Granja';}
function v25FeedNames(){const set=new Set();const addAll=(t,k)=>{for(const x of (data.records[t]||[]))if(x[k])set.add(String(x[k]).trim());};
 addAll('Compra de ingredientes','Ingrediente');addAll('Movimentações de ingredientes','Ingrediente');addAll('Matérias-primas','Código / matéria-prima');addAll('Formulações','Nome da ração');
 for(const c of Object.values(V25_CFG))for(const t of [c.type,...c.legacy])for(const r of (data.records[t]||[])){const n=v25Item(r);if(n)set.add(n);}return [...set].sort((a,b)=>a.localeCompare(b,'pt-BR'));}

/* ============================== Tela =============================== */
function v25Page(){const c=v25Cfg(),s=v25S(),list=v25Filtered(),t=v25Totals(list),la=t.byFarm['Lago Azul'],sj=t.byFarm['São João'];
 const pct=x=>t.total>0?Math.round(x/t.total*1000)/10:0,pctBR=x=>pct(x).toLocaleString('pt-BR')+'%';
 const monthOpts=(()=>{const out=[];const d=new Date();d.setDate(1);for(let i=0;i<18;i++){const ym=v25Iso(d).slice(0,7);out.push(ym);d.setMonth(d.getMonth()-1);}if(s.month&&!out.includes(s.month))out.unshift(s.month);return out;})();
 const feedRows=[...t.byFeed.entries()].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR'));
 content.innerHTML=shellHero(page,c.sub,V25_GROUP+' / '+V25_SUBGROUP)+
 `<div class="v231-toolbar"><button type="button" class="primary-button" data-v25="new">+ Lançar ${c.verb}</button><button type="button" class="secondary-button" data-v25="import">Importar do S2 (Excel/CSV)</button><button type="button" class="secondary-button" data-v25="xlsx">Baixar Excel</button><button type="button" class="secondary-button" data-v25="pdf">Baixar PDF</button><button type="button" class="secondary-button" data-v25="csv">Baixar CSV</button></div>
 <section class="panel v25-filters">
  <div class="v24-tabs">${['Todas',...V25_FARMS].map(f=>`<button type="button" class="${s.farm===f?'active':''}" data-v25="farm" data-farm="${esc(f)}">${f==='Todas'?'Todas as granjas':'Granja '+esc(f)}</button>`).join('')}</div>
  <div class="v25-filter-grid">
   <label class="field"><span>Mês de fechamento</span><select id="v25-month"><option value="">Período livre</option>${monthOpts.map(m=>`<option value="${m}" ${s.month===m?'selected':''}>${esc(v25MonthName(m))}</option>`).join('')}</select></label>
   <label class="field"><span>De</span><input type="date" id="v25-from" value="${esc(s.from)}"></label>
   <label class="field"><span>Até</span><input type="date" id="v25-to" value="${esc(s.to)}"></label>
   <label class="field"><span>Buscar (ingrediente, destino, documento)</span><input type="search" id="v25-text" value="${esc(s.text)}" placeholder="Ex.: Milho, Galpão 3"></label>
  </div>
  <div class="v25-quick"><span>Atalhos:</span><button type="button" data-v25="quick" data-q="today">Hoje</button><button type="button" data-v25="quick" data-q="7">Últimos 7 dias</button><button type="button" data-v25="quick" data-q="month">Este mês</button><button type="button" data-v25="quick" data-q="prev">Mês anterior (fechamento)</button><button type="button" data-v25="quick" data-q="all">Tudo</button><label class="v25-check"><input type="checkbox" id="v25-canceled" ${s.showCanceled?'checked':''}> Mostrar cancelados</label></div>
 </section>
 <div class="module-metrics v25-metrics">
  <div class="module-metric v25-la"><small>Granja Lago Azul</small><strong>${v25Kg(la.kg)} kg</strong>${c.money?`<span class="v25-money">${v25Money(la.value)}</span>`:''}<span>${la.count} lançamento(s) · ${pctBR(la.kg)}</span></div>
  <div class="module-metric v25-sj"><small>Granja São João</small><strong>${v25Kg(sj.kg)} kg</strong>${c.money?`<span class="v25-money">${v25Money(sj.value)}</span>`:''}<span>${sj.count} lançamento(s) · ${pctBR(sj.kg)}</span></div>
  <div class="module-metric"><small>Total no período</small><strong>${v25Kg(t.total)} kg</strong>${c.money?`<span class="v25-money">${v25Money(t.value)}</span>`:''}<span>${esc(v25PeriodLabel())}</span></div>
 </div>
 ${t.total>0&&s.farm==='Todas'?`<div class="v25-split" aria-label="Divisão entre as granjas"><div class="v25-la-bar" style="width:${pct(la.kg)}%">${pct(la.kg)>=12?'Lago Azul '+pctBR(la.kg):''}</div><div class="v25-sj-bar" style="width:${pct(sj.kg)}%">${pct(sj.kg)>=12?'São João '+pctBR(sj.kg):''}</div></div>`:''}
 <section class="panel"><h3>Resumo por ingrediente</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>Ingrediente</th>${V25_FARMS.map(f=>`<th class="v25-num">${esc(f)} (kg)</th>${c.money?`<th class="v25-num">${esc(f)} (R$)</th>`:''}`).join('')}<th class="v25-num">Total (kg)</th>${c.money?'<th class="v25-num">Total (R$)</th>':''}</tr></thead><tbody>${feedRows.map(([n,v])=>`<tr><td>${esc(n)}</td>${V25_FARMS.map(f=>`<td class="v25-num">${v25Kg(v[f])}</td>${c.money?`<td class="v25-num">${v25Kg(v['$'+f])}</td>`:''}`).join('')}<td class="v25-num"><b>${v25Kg(V25_FARMS.reduce((a,f)=>a+v[f],0))}</b></td>${c.money?`<td class="v25-num"><b>${v25Kg(V25_FARMS.reduce((a,f)=>a+v['$'+f],0))}</b></td>`:''}</tr>`).join('')||`<tr><td colspan="${c.money?7:4}">Nenhum lançamento no período.</td></tr>`}</tbody>${feedRows.length?`<tfoot><tr><th>Total</th>${V25_FARMS.map(f=>`<th class="v25-num">${v25Kg(t.byFarm[f].kg)}</th>${c.money?`<th class="v25-num">${v25Kg(t.byFarm[f].value)}</th>`:''}`).join('')}<th class="v25-num">${v25Kg(t.total)}</th>${c.money?`<th class="v25-num">${v25Kg(t.value)}</th>`:''}</tr></tfoot>`:''}</table></div></section>
 <section class="panel"><h3>Lançamentos (${list.length})</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>Data</th><th>Granja</th><th>Ingrediente</th><th class="v25-num">Quantidade (kg)</th>${c.money?'<th class="v25-num">R$/kg</th><th class="v25-num">Total (R$)</th>':''}<th>Destino interno</th><th>Documento</th><th>Responsável</th><th>Ações</th></tr></thead><tbody>${list.map(r=>{const canc=r.Situação==='Cancelado';return `<tr class="${canc?'v25-canceled':''}"><td class="v25-nw">${esc(v25BR(r.Data))}</td><td><span class="v25-tag ${r.Granja==='Lago Azul'?'v25-tag-la':'v25-tag-sj'}">${esc(r.Granja)}</span></td><td>${esc(v25Item(r)||'—')}</td><td class="v25-num"><b>${v25Kg(v25Num(r['Quantidade (kg)']))}</b></td>${c.money?`<td class="v25-num">${r['Valor unitário (R$/kg)']!==undefined&&r['Valor unitário (R$/kg)']!==''?v25Num(r['Valor unitário (R$/kg)']).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4}):'—'}</td><td class="v25-num"><b>${v25Kg(v25Value(r))}</b></td>`:''}<td>${esc(r['Destino interno']||'—')}</td><td>${esc(r.Documento||'—')}</td><td>${esc(r.Responsável||'—')}</td><td class="v25-nw">${canc?`<span class="muted" title="${esc(r['Motivo do cancelamento']||'')}">Cancelado</span> <button type="button" class="table-action" data-v25="restore" data-id="${esc(r._id)}">Reativar</button>`:`<button type="button" class="table-action" data-v25="edit" data-id="${esc(r._id)}">Editar</button> <button type="button" class="table-action" data-v25="cancel" data-id="${esc(r._id)}">Cancelar</button>`}</td></tr>`;}).join('')||`<tr><td colspan="${c.money?10:8}">Nenhum lançamento encontrado com esses filtros.</td></tr>`}</tbody></table></div></section>`;}

/* ========================= Lançar / editar ========================= */
function v25Modal(id,title,body,footer){document.getElementById(id)?.remove();modalOpen=true;document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay" id="${id}"><section class="editor-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="modal-close" data-v25="close" data-target="${id}" aria-label="Fechar">×</button></div><div class="v24-modal-body">${body}</div><div class="modal-footer">${footer}</div></section></div>`);}
function v25Close(id){document.getElementById(id)?.remove();modalOpen=!!document.querySelector('.modal-overlay');}
function v25Form(id='',keep={}){const c=v25Cfg(),r=v25All().find(x=>x._id===id)||{};const v=k=>r[k]??keep[k]??'';
 const farm=v('Granja')||(v25S().farm!=='Todas'?v25S().farm:'');
 v25Modal('v25-modal',(id?'Editar ':'Lançar ')+c.verb+' de ingredientes',
 `<form id="v25-form" class="form-grid" data-id="${esc(id)}">
  <fieldset class="v25-farm-pick"><legend>Granja de destino *</legend>${V25_FARMS.map(f=>`<label class="${f==='Lago Azul'?'v25-pick-la':'v25-pick-sj'}"><input type="radio" name="Granja" value="${esc(f)}" ${farm===f?'checked':''} required> Granja ${esc(f)}</label>`).join('')}</fieldset>
  <label class="field"><span>Data *</span><input type="date" name="Data" value="${esc(v('Data')||v25Today())}" required></label>
  <label class="field"><span>Quantidade (kg) *</span><input type="number" name="Quantidade (kg)" min="0.01" step="0.01" inputmode="decimal" value="${esc(id?v('Quantidade (kg)'):'')}" required></label>
  <label class="field"><span>Ingrediente *</span><input name="Ingrediente" list="v25-feeds" value="${esc(v25Item(r)||keep.Ingrediente||'')}" required maxlength="120"><datalist id="v25-feeds">${v25FeedNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
  ${c.money?`<label class="field"><span>Valor unitário (R$/kg) *</span><input type="number" name="Valor unitário (R$/kg)" min="0" step="0.0001" inputmode="decimal" value="${esc(id?v('Valor unitário (R$/kg)'):(keep['Valor unitário (R$/kg)']??''))}" required></label><div class="field v25-total-box"><span>Valor total</span><strong id="v25-total">R$ 0,00</strong></div>`:''}
  <label class="field"><span>Destino interno (galpão, lote ou silo)</span><input name="Destino interno" value="${esc(v('Destino interno'))}" maxlength="120"></label>
  <label class="field"><span>Documento (ordem, romaneio ou NF)</span><input name="Documento" value="${esc(id?v('Documento'):'')}" maxlength="80"></label>
  <label class="field"><span>Responsável</span><input name="Responsável" value="${esc(v('Responsável')||sessionUser?.name||'')}" maxlength="120"></label>
  <label class="field v25-wide"><span>Observações</span><textarea name="Observações" rows="2" maxlength="600">${esc(id?v('Observações'):'')}</textarea></label>
 </form>`,
 `<button type="button" class="secondary-button" data-v25="close" data-target="v25-modal">Cancelar</button>${id?'':'<button type="button" class="secondary-button" data-v25="save" data-again="1">Salvar e lançar outro</button>'}<button type="button" class="primary-button" data-v25="save">Salvar lançamento</button>`);
 v25CalcTotal();document.querySelector(farm?'#v25-form input[name="Quantidade (kg)"]':'#v25-form input[name="Granja"]')?.focus();}
function v25CalcTotal(){const o=document.getElementById('v25-total'),f=document.getElementById('v25-form');if(!o||!f)return;o.textContent=v25Money(Math.round(v25Num(f.elements['Quantidade (kg)'].value)*v25Num(f.elements['Valor unitário (R$/kg)'].value)*100)/100);}
async function v25Put(rec){const type=v25SrcType.get(rec._id)||v25Cfg().type;await api('/api/records',{method:'POST',body:JSON.stringify({id:rec._id,type,value:rec})});v25SrcType.set(rec._id,type);data.records[type]??=[];const i=data.records[type].findIndex(x=>x._id===rec._id);if(i>=0)data.records[type][i]=rec;else data.records[type].unshift(rec);}
async function v25Save(again,btnEl){const form=document.getElementById('v25-form');if(!form||!form.reportValidity())return;const id=form.dataset.id;const values=Object.fromEntries(new FormData(form));
 const kg=v25Num(values['Quantidade (kg)']);if(!(kg>0))return notify('Informe uma quantidade maior que zero.',true);
 if(!V25_FARMS.includes(values.Granja))return notify('Escolha a granja de destino.',true);
 for(const k of Object.keys(values))values[k]=String(values[k]).trim();values['Quantidade (kg)']=Math.round(kg*100)/100;
 if(v25Cfg().money){const pr=v25Num(values['Valor unitário (R$/kg)']);if(!(pr>=0))return notify('Informe o valor unitário.',true);values['Valor unitário (R$/kg)']=pr;values['Valor total (R$)']=Math.round(kg*pr*100)/100;}
 const old=v25All().find(x=>x._id===id);const now=new Date().toISOString();
 const base={...(old||{})};delete base.Ração;const rec={...base,...values,Situação:old?.Situação||'Ativo',_id:id||crypto.randomUUID(),_created:old?._created||now,_updated:now,'Lançado por':old?.['Lançado por']||sessionUser?.username||''};
 btnEl&&(btnEl.disabled=true);
 try{await v25Put(rec);}catch(e){btnEl&&(btnEl.disabled=false);return notify('Não foi possível salvar: '+e.message,true);}
 v25Close('v25-modal');
 if(rec.Data&&((v25S().from&&rec.Data<v25S().from)||(v25S().to&&rec.Data>v25S().to)))notify(`Lançamento salvo (${v25Kg(rec['Quantidade (kg)'])} kg para ${rec.Granja}). A data ${v25BR(rec.Data)} está fora do período filtrado.`);
 else notify(`Lançamento salvo: ${v25Kg(rec['Quantidade (kg)'])} kg para a Granja ${rec.Granja}.`);
 render();
 if(again)v25Form('',{Data:rec.Data,Granja:rec.Granja,Ingrediente:rec.Ingrediente,'Valor unitário (R$/kg)':rec['Valor unitário (R$/kg)'],'Destino interno':rec['Destino interno'],Responsável:rec.Responsável});}
function v25CancelForm(id){const r=v25All().find(x=>x._id===id);if(!r)return;
 v25Modal('v25-cancel','Cancelar lançamento',`<p>${esc(v25BR(r.Data))} · Granja ${esc(r.Granja)} · ${esc(v25Item(r))} · <b>${v25Kg(v25Num(r['Quantidade (kg)']))} kg</b></p><p class="muted">O lançamento não é apagado: fica marcado como cancelado, sai dos totais e dos arquivos e pode ser reativado.</p><form id="v25-cancel-form"><label class="field"><span>Motivo *</span><input name="motivo" required maxlength="200" placeholder="Ex.: lançado em duplicidade"></label></form>`,
 `<button type="button" class="secondary-button" data-v25="close" data-target="v25-cancel">Voltar</button><button type="button" class="primary-button" data-v25="confirmCancel" data-id="${esc(id)}">Cancelar lançamento</button>`);
 document.querySelector('#v25-cancel-form input')?.focus();}
async function v25SetStatus(id,status,reason=''){const r=v25All().find(x=>x._id===id);if(!r)return;const now=new Date().toISOString();
 const rec={...r,Situação:status,_updated:now};if(status==='Cancelado'){rec['Motivo do cancelamento']=reason;rec['Cancelado por']=sessionUser?.username||'';rec['Cancelado em']=now;}else{delete rec['Motivo do cancelamento'];delete rec['Cancelado por'];delete rec['Cancelado em'];}
 await v25Put(rec);v25Close('v25-cancel');render();notify(status==='Cancelado'?'Lançamento cancelado.':'Lançamento reativado.');}

/* ======================== Dados para exportar ======================= */
function v25Report(){const c=v25Cfg(),list=v25Filtered().filter(r=>r.Situação!=='Cancelado'),t=v25Totals(list);const s=v25S();
 return {list,t,money:c.money,title:page,docTitle:c.docTitle,farm:s.farm,farmName:v25FarmHeader(),period:v25PeriodLabel(),scope:s.farm==='Todas'?'Lago Azul e São João':'Granja '+s.farm,
  emitted:new Date().toLocaleString('pt-BR'),by:sessionUser?.name||sessionUser?.username||'',
  feeds:[...t.byFeed.entries()].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR')),
  file:`${c.file}_${s.farm==='Todas'?'LagoAzul_SaoJoao':v25Slug(s.farm)}_${s.month&&v25MonthRange(s.month).from===s.from&&v25MonthRange(s.month).to===s.to?s.month:(s.from||'inicio')+'_a_'+(s.to||'hoje')}`};}

/* ================== Excel (.xlsx) sem biblioteca ==================== */
const V25_CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function v25Crc(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=V25_CRC[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function v25Zip(files){const enc=new TextEncoder(),parts=[],central=[];let off=0;
 for(const [name,content] of files){const nb=enc.encode(name),db=typeof content==='string'?enc.encode(content):content,crc=v25Crc(db);
  const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,db.length,true);lh.setUint32(22,db.length,true);lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
  parts.push(new Uint8Array(lh.buffer),nb,db);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,db.length,true);ch.setUint32(24,db.length,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),nb);off+=30+nb.length+db.length;}
 const csize=central.reduce((a,b)=>a+b.length,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
const v25X=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
function v25Col(i){let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
function v25Serial(iso){const [y,m,d]=iso.split('-').map(Number);return (Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/86400000;}
/* estilos: 0 normal · 1 título · 2 info · 3 cabeçalho · 4 texto c/ borda · 5 número · 6 data · 7 total texto · 8 total número · 9 Lago Azul · 10 São João */
function v25Sheet(rows,widths,opts={}){const xml=[];rows.forEach((row,ri)=>{if(!row)return;const cells=row.map((c,ci)=>{if(c===null||c===undefined)return '';const o=typeof c==='object'?c:{v:c};const ref=v25Col(ci)+(ri+1),st=o.s?` s="${o.s}"`:'';
  if(o.v===''||o.v===null||o.v===undefined)return o.s?`<c r="${ref}"${st}/>`:'';
  if(typeof o.v==='number')return `<c r="${ref}"${st}><v>${o.v}</v></c>`;return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${v25X(o.v)}</t></is></c>`;}).join('');
  xml.push(`<row r="${ri+1}">${cells}</row>`);});
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${opts.freeze?`<sheetViews><sheetView workbookViewId="0"><pane ySplit="${opts.freeze}" topLeftCell="A${opts.freeze+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`:''}<cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${xml.join('')}</sheetData>${opts.filter?`<autoFilter ref="${opts.filter}"/>`:''}${opts.merges?.length?`<mergeCells count="${opts.merges.length}">${opts.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;}
const V25_XLSX_STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="#,##0.00##"/></numFmts><fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><color rgb="FF0B412B"/><name val="Arial"/></font><font><sz val="10"/><color rgb="FF55665C"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF163D2B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6F0E9"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCEBFA"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFBF0D9"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFC9D6CD"/></left><right style="thin"><color rgb="FFC9D6CD"/></right><top style="thin"><color rgb="FFC9D6CD"/></top><bottom style="thin"><color rgb="FFC9D6CD"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12"><xf xfId="0" borderId="0" fillId="0" fontId="0" numFmtId="0"/><xf xfId="0" borderId="0" fillId="0" numFmtId="0" fontId="1" applyFont="1"/><xf xfId="0" borderId="0" fillId="0" numFmtId="0" fontId="2" applyFont="1"/><xf xfId="0" numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf><xf xfId="0" fillId="0" fontId="0" numFmtId="0" borderId="1" applyBorder="1"/><xf xfId="0" fillId="0" fontId="0" numFmtId="164" borderId="1" applyNumberFormat="1" applyBorder="1"/><xf xfId="0" fillId="0" fontId="0" numFmtId="165" borderId="1" applyNumberFormat="1" applyBorder="1"><alignment horizontal="left"/></xf><xf xfId="0" numFmtId="0" fontId="4" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf xfId="0" numFmtId="164" fontId="4" fillId="3" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/><xf xfId="0" fontId="0" numFmtId="0" fillId="4" borderId="1" applyFill="1" applyBorder="1"/><xf xfId="0" fontId="0" numFmtId="0" fillId="5" borderId="1" applyFill="1" applyBorder="1"/><xf xfId="0" fillId="0" fontId="0" numFmtId="166" borderId="1" applyNumberFormat="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
function v25XlsxBlob(rep){
 const head=[[{v:rep.farmName,s:1}],[{v:rep.title+' — '+rep.scope,s:2}],[{v:'Período: '+rep.period,s:2}],[{v:`Emitido em ${rep.emitted}${rep.by?' por '+rep.by:''} · AGROVELYX`,s:2}],null];
 // Aba 1 — Lançamentos
 const M$=rep.money;const H=['Data','Granja','Ingrediente','Quantidade (kg)',...(M$?['Valor unitário (R$/kg)','Valor total (R$)']:[]),'Destino interno','Documento','Responsável','Observações'];const LC=v25Col(H.length-1),QC=3;
 const r1=[...head,H.map(h=>({v:h,s:3}))];const first=r1.length+1;
 for(const r of rep.list)r1.push([{v:v25Serial(r.Data),s:6},{v:r.Granja,s:r.Granja==='Lago Azul'?9:10},{v:v25Item(r),s:4},{v:v25Num(r['Quantidade (kg)']),s:5},...(M$?[{v:v25Price(r),s:11},{v:v25Value(r),s:5}]:[]),{v:r['Destino interno']||'',s:4},{v:r.Documento||'',s:4},{v:r.Responsável||'',s:4},{v:r.Observações||'',s:4}]);
 const last=r1.length;r1.push(null);
 const R2=n=>Math.round(n*100)/100;
 for(const f of V25_FARMS)if(rep.farm==='Todas'||f===rep.farm)r1.push([null,null,{v:'Total Granja '+f,s:7},{v:R2(rep.t.byFarm[f].kg),s:8},...(M$?[{v:'',s:7},{v:R2(rep.t.byFarm[f].value),s:8}]:[])]);
 if(rep.farm==='Todas')r1.push([null,null,{v:'Total geral',s:7},{v:R2(rep.t.total),s:8},...(M$?[{v:'',s:7},{v:R2(rep.t.value),s:8}]:[])]);
 const s1=v25Sheet(r1,[12,13,30,16,...(M$?[16,18]:[]),24,18,20,36],{freeze:first-1,filter:`A${first-1}:${LC}${Math.max(last,first-1)}`});
 // Aba 2 — Resumo por granja e ração
 const r2=[...head,[{v:'Ingrediente',s:3},...V25_FARMS.flatMap(f=>[{v:f+' (kg)',s:3},...(M$?[{v:f+' (R$)',s:3}]:[])]),{v:'Total (kg)',s:3},...(M$?[{v:'Total (R$)',s:3}]:[])]];
 for(const [n,v] of rep.feeds)r2.push([{v:n,s:4},...V25_FARMS.flatMap(f=>[{v:R2(v[f]),s:5},...(M$?[{v:R2(v['$'+f]),s:5}]:[])]),{v:R2(V25_FARMS.reduce((a,f)=>a+v[f],0)),s:8},...(M$?[{v:R2(V25_FARMS.reduce((a,f)=>a+v['$'+f],0)),s:8}]:[])]);
 r2.push([{v:'Total',s:7},...V25_FARMS.flatMap(f=>[{v:R2(rep.t.byFarm[f].kg),s:8},...(M$?[{v:R2(rep.t.byFarm[f].value),s:8}]:[])]),{v:R2(rep.t.total),s:8},...(M$?[{v:R2(rep.t.value),s:8}]:[])]);
 r2.push(null,[{v:'Lançamentos',s:7},...V25_FARMS.flatMap(f=>[{v:rep.t.byFarm[f].count,s:4},...(M$?[{v:'',s:4}]:[])]),{v:rep.t.count,s:4},...(M$?[{v:'',s:4}]:[])]);
 const s2=v25Sheet(r2,[34,...Array(M$?6:3).fill(17)]);
 const styles=V25_XLSX_STYLES;
 return v25Zip([
  ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Lançamentos" sheetId="1" r:id="rId1"/><sheet name="Resumo por granja" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Lançamentos'!$A$${first-1}:$${LC}$${Math.max(last,first-1)}</definedName></definedNames></workbook>`],
  ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
  ['xl/styles.xml',styles],['xl/worksheets/sheet1.xml',s1],['xl/worksheets/sheet2.xml',s2]]);}

/* ===================== PDF (arquivo real) sem biblioteca ===================== */
const V25_W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function v25TW(s,size,bold){let w=0;for(const ch of String(s).normalize('NFD').replace(/[̀-ͯ]/g,'')){const c=ch.charCodeAt(0);const base=c>=32&&c<=126?V25_W[c-32]:556;w+=bold&&!(c>=48&&c<=57)?base*1.07:base;}return w*size/1000;}
function v25Fit(s,max,size,bold){s=String(s??'');if(v25TW(s,size,bold)<=max)return s;while(s.length>1&&v25TW(s+'…',size,bold)>max)s=s.slice(0,-1);return s+'…';}
const V25_WIN={'€':128,'‚':130,'„':132,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'º':186,'ª':170};
function v25PStr(s){let o='';for(const ch of String(s)){let c=V25_WIN[ch]??ch.charCodeAt(0);if(c>255)c=63;const k=String.fromCharCode(c);o+=k==='\\'||k==='('||k===')'?'\\'+k:k;}return '('+o+')';}
function v25PdfBlob(rep){
 const W=842,H=595,M=36,pages=[];let ops,y;
 const rgb=(h)=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255].map(n=>n.toFixed(3)).join(' ');
 const text=(s,x,yy,size=9,bold=false,color='#143b2b',align='left',maxW=0)=>{if(maxW)s=v25Fit(s,maxW,size,bold);const w=v25TW(s,size,bold);const xx=align==='right'?x-w:align==='center'?x-w/2:x;ops.push(`BT ${rgb(color)} rg /${bold?'F2':'F1'} ${size} Tf ${xx.toFixed(2)} ${yy.toFixed(2)} Td ${v25PStr(s)} Tj ET`);};
 const rect=(x,yy,w,h,fill,stroke)=>{if(fill)ops.push(`${rgb(fill)} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);if(stroke)ops.push(`${rgb(stroke)} RG 0.5 w ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);};
 const newPage=()=>{ops=[];pages.push(ops);rect(0,H-6,W,6,'#163d2b');text(rep.farmName,M,H-34,15,true,'#0b412b');text(rep.docTitle+' — '+rep.scope.toUpperCase(),M,H-50,10,true,'#2f5d45');text('Período: '+rep.period,W-M,H-34,9,false,'#55665c','right');text(`Emitido em ${rep.emitted}${rep.by?' por '+rep.by:''}`,W-M,H-48,8,false,'#55665c','right');ops.push(`${rgb('#c9d6cd')} RG 0.8 w ${M} ${H-60} m ${W-M} ${H-60} l S`);y=H-78;};
 const table=(cols,rows,opts={})=>{const rh=17,hh=20;const head=()=>{rect(M,y-hh+5,W-2*M,hh,'#163d2b');let x=M;for(const c of cols){text(c.h,c.align==='right'?x+c.w-5:x+5,y-9,8,true,'#ffffff',c.align||'left',c.w-10);x+=c.w;}y-=hh;};
  if(opts.title){if(y<M+60){newPage();}text(opts.title,M,y,11,true,'#0b412b');y-=14;}
  if(y<M+hh+rh+20)newPage();head();
  rows.forEach((r,i)=>{if(y-rh<M+24){newPage();if(opts.title)text(opts.title+' (continuação)',M,y,11,true,'#0b412b'),y-=14;head();}
   const fill=r._total?'#e6f0e9':r._fill||(i%2?'#f6f9f7':null);rect(M,y-rh+5,W-2*M,rh,fill,null);let x=M;
   cols.forEach((c,ci)=>{text(r[ci]??'',c.align==='right'?x+c.w-5:x+5,y-7,8.5,!!r._total||c.bold,'#143b2b',c.align||'left',c.w-10);x+=c.w;});
   ops.push(`${rgb('#dbe5de')} RG 0.4 w ${M} ${(y-rh+5).toFixed(2)} m ${W-M} ${(y-rh+5).toFixed(2)} l S`);y-=rh;});
  y-=16;};
 newPage();
 // Cartões de total
 const cw=(W-2*M-24)/3,cards=[['GRANJA LAGO AZUL',rep.t.byFarm['Lago Azul'],'#dcebfa','#1f4f86'],['GRANJA SÃO JOÃO',rep.t.byFarm['São João'],'#fbf0d9','#7a5512'],['TOTAL NO PERÍODO',{kg:rep.t.total,value:rep.t.value,count:rep.t.count},'#e6f0e9','#0b412b']];
 cards.forEach(([l,v,bg,fg],i)=>{const x=M+i*(cw+12);rect(x,y-44,cw,52,bg,null);text(l,x+12,y-6,8,true,fg);text(v25Kg(v.kg)+' kg'+(rep.money?'  ·  '+v25Money(v.value):''),x+12,y-26,rep.money?13:16,true,fg,'left',cw-20);text(v.count+' lançamento(s)'+(rep.t.total>0&&i<2?` · ${(v.kg/rep.t.total*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`:''),x+12,y-39,8,false,'#55665c');});
 y-=68;
 const M$=rep.money,nc=M$?6:3,ncw=M$?86:120,fw=W-2*M-nc*ncw;
 table([{h:'Ingrediente',w:fw},...V25_FARMS.flatMap(f=>[{h:f+' (kg)',w:ncw,align:'right'},...(M$?[{h:f+' (R$)',w:ncw,align:'right'}]:[])]),{h:'Total (kg)',w:ncw,align:'right',bold:true},...(M$?[{h:'Total (R$)',w:ncw,align:'right',bold:true}]:[])],
  [...rep.feeds.map(([n,v])=>[n,...V25_FARMS.flatMap(f=>[v25Kg(v[f]),...(M$?[v25Kg(v['$'+f])]:[])]),v25Kg(V25_FARMS.reduce((a,f)=>a+v[f],0)),...(M$?[v25Kg(V25_FARMS.reduce((a,f)=>a+v['$'+f],0))]:[])]),Object.assign(['Total',...V25_FARMS.flatMap(f=>[v25Kg(rep.t.byFarm[f].kg),...(M$?[v25Kg(rep.t.byFarm[f].value)]:[])]),v25Kg(rep.t.total),...(M$?[v25Kg(rep.t.value)]:[])],{_total:true})],{title:'Resumo por ingrediente'});
 const lw=W-2*M;const cols=M$?[{h:'Data',w:58},{h:'Granja',w:64},{h:'Ingrediente',w:140},{h:'Qtde (kg)',w:72,align:'right',bold:true},{h:'R$/kg',w:58,align:'right'},{h:'Total (R$)',w:80,align:'right',bold:true},{h:'Destino interno',w:100},{h:'Documento',w:80},{h:'Responsável',w:0}]
  :[{h:'Data',w:62},{h:'Granja',w:72},{h:'Ingrediente',w:170},{h:'Qtde (kg)',w:82,align:'right',bold:true},{h:'Destino interno',w:120},{h:'Documento',w:90},{h:'Responsável',w:0}];
 const li=cols.length-1;cols[li].w=lw-cols.slice(0,li).reduce((a,c)=>a+c.w,0);const blank=()=>Array(cols.length).fill('');
 const rows=rep.list.map(r=>[v25BR(r.Data),r.Granja,v25Item(r),v25Kg(v25Num(r['Quantidade (kg)'])),...(M$?[v25Price(r).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4}),v25Kg(v25Value(r))]:[]),r['Destino interno']||'',r.Documento||'',r.Responsável||'']);
 const totRow=(label,kg,val)=>{const x=blank();x[2]=label;x[3]=v25Kg(kg);if(M$)x[5]=v25Kg(val);x._total=true;return x;};
 for(const f of V25_FARMS)if(rep.farm==='Todas'||f===rep.farm)rows.push(totRow('Total '+f,rep.t.byFarm[f].kg,rep.t.byFarm[f].value));
 if(rep.farm==='Todas')rows.push(totRow('Total geral',rep.t.total,rep.t.value));
 table(cols,rows,{title:'Lançamentos'});
 // Rodapé com numeração
 pages.forEach((p,i)=>{ops=p;ops.push(`${rgb('#c9d6cd')} RG 0.5 w ${M} ${M-8} m ${W-M} ${M-8} l S`);text('AGROVELYX Suínos · Stratéchne',M,M-20,7.5,false,'#7b8b81');text(`Página ${i+1} de ${pages.length}`,W-M,M-20,7.5,false,'#7b8b81','right');});
 // Montagem do arquivo
 const objs=[];const add=s=>{objs.push(s);return objs.length;};
 const cat=add(''),pagesId=add(''),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 const kids=[];for(const p of pages){const st=p.join('\n');const c=add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`));}
 objs[cat-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;objs[pagesId-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
 const info=add(`<< /Title ${v25PStr(rep.title+' — '+rep.scope+' — '+rep.period)} /Producer (AGROVELYX) >>`);
 let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const xref=[];objs.forEach((o,i)=>{xref.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`;});
 const xs=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${xref.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xs}\n%%EOF`;
 const u8=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u8[i]=out.charCodeAt(i)&255;return new Blob([u8],{type:'application/pdf'});}

function v25Download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
function v25CsvBlob(rep){const cell=x=>{const t=typeof x==='number'?x.toLocaleString('pt-BR',{useGrouping:false,maximumFractionDigits:4}):String(x??'');return /[";\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
 const H=['Data','Granja','Ingrediente','Quantidade (kg)',...(rep.money?['Valor unitário (R$/kg)','Valor total (R$)']:[]),'Destino interno','Documento','Responsável','Observações','Origem'];
 const rows=rep.list.map(r=>[v25BR(r.Data),r.Granja,v25Item(r),v25Num(r['Quantidade (kg)']),...(rep.money?[v25Price(r),v25Value(r)]:[]),r['Destino interno']||'',r.Documento||'',r.Responsável||'',r.Observações||'',r.Origem||'Lançamento manual']);
 return new Blob(['\ufeff'+[H,...rows].map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});}
function v25Export(kind){const rep=v25Report();if(!rep.list.length)return notify('Nenhum lançamento ativo com esses filtros para baixar.',true);
 v25Download(kind==='xlsx'?v25XlsxBlob(rep):kind==='csv'?v25CsvBlob(rep):v25PdfBlob(rep),rep.file+'.'+kind);
 notify(`${kind==='xlsx'?'Excel':kind==='csv'?'CSV':'PDF'} gerado com ${rep.list.length} lançamento(s) · ${v25Kg(rep.t.total)} kg.`);}

/* ============================ Integração =========================== */
const v25OldRenderRecords=renderRecords;renderRecords=function(){if(V25_CFG[page])return v25Page();return v25OldRenderRecords();};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-v25]');if(!b)return;e.stopImmediatePropagation();const a=b.dataset.v25,id=b.dataset.id;try{switch(a){
 case 'new':v25Form();break;
 case 'edit':v25Form(id);break;
 case 'close':v25Close(b.dataset.target);break;
 case 'save':await v25Save(!!b.dataset.again,b);break;
 case 'cancel':v25CancelForm(id);break;
 case 'confirmCancel':{const m=document.querySelector('#v25-cancel-form input');if(!m.reportValidity())break;b.disabled=true;await v25SetStatus(id,'Cancelado',m.value.trim());break;}
 case 'restore':await v25SetStatus(id,'Ativo');break;
 case 'farm':v25S().farm=b.dataset.farm;render();break;
 case 'quick':{const q=b.dataset.q,t=v25Today();let from='',to='',month='';
  if(q==='today'){from=to=t;}else if(q==='7'){const d=new Date();d.setDate(d.getDate()-6);from=v25Iso(d);to=t;}else if(q==='month'){month=v25CurMonth();}else if(q==='prev'){month=v25PrevMonth();}
  if(month)({from,to}=v25MonthRange(month));Object.assign(v25S(),{from,to,month});render();break;}
 case 'xlsx':v25Export('xlsx');break;
 case 'pdf':v25Export('pdf');break;
 case 'csv':v25Export('csv');break;
 case 'import':v25PickImport();break;
 case 'impRun':await v25RunImport(b);break;
 case 'impFarmAll':for(const r of v25Imp.rows)if(!r.farm&&!r.dup)r.farm=b.dataset.farm;v25ImportModal();break;
 }}catch(err){b.disabled=false;notify(err.message||String(err),true);}},true);
document.addEventListener('change',e=>{const t=e.target;if(!V25_CFG[page])return;const s=v25S();
 if(t.id==='v25-month'){s.month=t.value;if(t.value)Object.assign(s,v25MonthRange(t.value));render();}
 else if(t.id==='v25-from'||t.id==='v25-to'){s[t.id==='v25-from'?'from':'to']=t.value;s.month='';render();}
 else if(t.id==='v25-canceled'){s.showCanceled=t.checked;render();}});
let v25Typing;document.addEventListener('input',e=>{if(e.target.closest?.('#v25-form'))v25CalcTotal();if(e.target.id!=='v25-text')return;clearTimeout(v25Typing);v25Typing=setTimeout(()=>{v25S().text=e.target.value;render();const i=document.getElementById('v25-text');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},350);});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest?.('#v25-form')&&e.target.tagName!=='TEXTAREA'){e.preventDefault();document.querySelector('#v25-modal [data-v25="save"]:not([data-again])')?.click();}});

/* ===================== Importação do S2 (Excel .xlsx ou CSV) ===================== */
let v25Imp=null;
const v25N=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9$\/%]+/g,' ').trim();
const V25_COLS=[['date','Data'],['farm','Granja'],['item','Ingrediente'],['qty','Quantidade (kg)'],['price','Valor unitário (R$/kg)'],['value','Valor total (R$)'],['dest','Destino interno'],['doc','Documento'],['obs','Observações']];
function v25FarmOf(text){const t=' '+v25N(text)+' ';if(/ LAGO AZUL /.test(t)||/ LAGOAZUL /.test(t))return 'Lago Azul';if(/ (SAO|S) JOAO /.test(t)||/ SAOJOAO /.test(t))return 'São João';return '';}
function v25ParseCsv(text){const first=text.split(/\r?\n/).slice(0,10).join('\n');const d=[';','\t',','].map(c=>[c,(first.match(new RegExp(c==='\t'?'\t':'\\'+c,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0][0];
 const rows=[];let row=[],cur='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch==='"')q=true;else if(ch===d){row.push(cur);cur='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur='';}else cur+=ch;}
 if(cur!==''||row.length){row.push(cur);rows.push(row);}return rows.map(r=>r.map(c=>c.trim()));}
async function v25ReadFile(file){if(/\.xlsx$/i.test(file.name))return v24ReadXlsx(file);if(/\.xls$/i.test(file.name))return v25ReadBiff(await file.arrayBuffer());
 const buf=await file.arrayBuffer();let text=new TextDecoder('utf-8').decode(buf);if(text.includes('�'))text=new TextDecoder('windows-1252').decode(buf);return v25ParseCsv(text.replace(/^﻿/,''));}
/* ====== S2 Multiplicadora: leitor de .xls (BIFF2-5) e interpretação dos relatórios ====== */
/* O S2 exporta .xls no formato antigo do Excel (BIFF4), sem contêiner OLE. Lê só as células. */
function v25ReadBiff(buf){const u8=new Uint8Array(buf),dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 if(u8[0]===0xD0&&u8[1]===0xCF)throw Error('este .xls está no formato do Excel 97-2003; abra no Excel e salve como .xlsx ou .csv.');
 const bof=dv.getUint16(0,true);if(![0x0009,0x0209,0x0409,0x0809].includes(bof))throw Error('arquivo .xls não reconhecido.');
 let cp='windows-1252';const rows=[];const put=(r,c,v)=>{(rows[r]??=[])[c]=v;};
 const rk=x=>{let n;if(x&2)n=x>>2;else{const b=new DataView(new ArrayBuffer(8));b.setUint32(4,x&0xFFFFFFFC,true);n=b.getFloat64(0,true);}return x&1?n/100:n;};
 const dec=(s,e)=>{try{return new TextDecoder(cp).decode(u8.subarray(s,e));}catch{return new TextDecoder('windows-1252').decode(u8.subarray(s,e));}};
 let p=0;while(p+4<=u8.length){const t=dv.getUint16(p,true),l=dv.getUint16(p+2,true),d=p+4;if(d+l>u8.length)break;
  switch(t){
   case 0x0042:{const c=dv.getUint16(d,true);if(c===1200||c===0x8000)break;cp=c===367?'ascii':c===10000?'macintosh':'windows-'+(c===0x8001?1252:c);break;}
   case 0x0204:{const r=dv.getUint16(d,true),c=dv.getUint16(d+2,true),n=dv.getUint16(d+6,true);put(r,c,dec(d+8,d+8+n));break;}           /* LABEL */
   case 0x0004:{const r=dv.getUint16(d,true),c=dv.getUint16(d+2,true),n=u8[d+7];put(r,c,dec(d+8,d+8+n));break;}                          /* LABEL (BIFF2) */
   case 0x0203:put(dv.getUint16(d,true),dv.getUint16(d+2,true),dv.getFloat64(d+6,true));break;                                         /* NUMBER */
   case 0x0003:put(dv.getUint16(d,true),dv.getUint16(d+2,true),dv.getFloat64(d+7,true));break;                                         /* NUMBER (BIFF2) */
   case 0x0002:put(dv.getUint16(d,true),dv.getUint16(d+2,true),dv.getUint16(d+7,true));break;                                         /* INTEGER (BIFF2) */
   case 0x027E:put(dv.getUint16(d,true),dv.getUint16(d+2,true),rk(dv.getUint32(d+6,true)));break;                                     /* RK */
   case 0x00BD:{const r=dv.getUint16(d,true),c0=dv.getUint16(d+2,true),n=(l-6)/6;for(let i=0;i<n;i++)put(r,c0+i,rk(dv.getUint32(d+4+i*6+2,true)));break;} /* MULRK */
   case 0x0006:case 0x0206:case 0x0406:{const r=dv.getUint16(d,true),c=dv.getUint16(d+2,true);if(dv.getUint16(d+12,true)!==0xFFFF)put(r,c,dv.getFloat64(d+6,true));break;} /* FORMULA (valor calculado) */
   case 0x000A:p=u8.length;continue;                                                                                                     /* EOF */
  }p=d+l;}
 return Array.from(rows,r=>Array.from(r||[],v=>v===undefined?'':typeof v==='string'?v.trim():v));}

/* Reconhece os relatórios "Venda de Ingrediente" e "Utilização de Ingrediente" do S2 */
function v25S2Kind(raw){const top=raw.slice(0,4).map(r=>(r||[]).join(' ')).join(' ');const t=v25N(top);if(!/S2 MULTIPLICADORA/.test(t)&&!/INGREDIENTE/.test(t))return '';
 if(/^VENDA DE INGREDIENTE/.test(v25N((raw[0]||[])[0])))return 'Venda de ingredientes';if(/^UTILIZACAO DE INGREDIENTE/.test(v25N((raw[0]||[])[0])))return 'Utilização de ingredientes';return '';}
/* Granja pela sigla no fim do nome da ração/observação: "... LG" = Lago Azul, "... SJ" = São João */
function v25S2Farm(...texts){for(const x of texts){const f=v25FarmOf(x);if(f)return f;}for(const x of texts){const t=' '+v25N(x);if(/ LG$/.test(t))return 'Lago Azul';if(/ SJ$/.test(t))return 'São João';}return '';}
function v25S2Parse(raw,kind){const out=[];const cell=(r,i)=>i>=0&&r?r[i]:'';const txt=v=>typeof v==='string'?v:'';
 const per=raw.slice(0,6).flat().map(String).join(' ').match(/(\d{2}\/\d{2}\/\d{4})\s*AT[ÉE]\s*(\d{2}\/\d{2}\/\d{4})/i);
 const period=per?{from:v25ToDate(per[1]),to:v25ToDate(per[2]),label:`${per[1]} a ${per[2]}`}:null;
 let H=null,ing='',grp='';
 for(let i=0;i<raw.length;i++){const r=raw[i]||[];const a=v25N(cell(r,0));if(!r.some(v=>v!==''))continue;
  /* cabeçalho (repete em cada página) */
  const N=r.map(v25N);if(N.some(x=>x==='QUANTIDADE')&&(N[0]==='DATA'||/^PRODUCAO/.test(N[0]))){const f=(re,from=0)=>N.findIndex((x,ix)=>ix>=from&&re.test(x));
   H=kind==='Venda de ingredientes'?{date:f(/^DATA$/),buyer:f(/^COMPRADOR/),nf:f(/^NUM\b.*NOTA|NOTA/),qty:f(/^QUANTIDADE$/),cost:f(/^CUSTO TOTAL/),price:f(/^VALOR UNIT/),value:f(/^VALOR TOTAL/),obs:f(/^OBSERVAC/)}
    :{feed:f(/RACAO|MISTURA/,1),qty:f(/^QUANTIDADE$/),cost:f(/^TOTAL$/)};continue;}
  if(a==='INGREDIENTE'){ing=String(r.slice(1).find(v=>typeof v==='string'&&v&&!/^GRUPO/i.test(v))||'').trim();const g=r.findIndex(v=>/^GRUPO/i.test(String(v)));grp=g>=0?String(r.slice(g+1).find(v=>v!=='')||''):'';continue;}
  if(!H||!ing||/^TOTAL/.test(a)||/^PAGINA/.test(v25N(r.filter(v=>v!=='').join(' '))))continue;
  const qty=v25ToNum(cell(r,H.qty));if(!(qty>0))continue;
  if(kind==='Venda de ingredientes'){const date=v25ToDate(cell(r,H.date));if(!date)continue;
   const obs=txt(cell(r,H.obs)).trim(),buyer=txt(cell(r,H.buyer)).trim(),value=v25ToNum(cell(r,H.value)),price=v25ToNum(cell(r,H.price)),cost=v25ToNum(cell(r,H.cost));
   const nf=String(cell(r,H.nf)??'').trim()||(obs.match(/\bN\.?\s?F\.?\s*(?:N[º°O.]?\s*)?(\d+)/i)||[])[0]||'';
   const dest=/\s*-\s*(LG|SJ)\s*$/i.test(obs)?obs.replace(/\s*-\s*(LG|SJ)\s*$/i,'').trim():'';
   const v=Number.isFinite(value)&&value>0?value:(Number.isFinite(price)?price*qty:0);
   out.push({line:i+1,farm:v25S2Farm(buyer,obs),rec:{Data:date,Ingrediente:ing,'Quantidade (kg)':Math.round(qty*100)/100,'Valor unitário (R$/kg)':Math.round(v/qty*10000)/10000,'Valor total (R$)':Math.round(v*100)/100,
    'Destino interno':dest,Documento:nf,Observações:obs,Comprador:buyer,'Grupo S2':grp,...(Number.isFinite(cost)?{'Custo total S2 (R$)':Math.round(cost*100)/100}:{})}});}
  else{const feed=txt(cell(r,H.feed)).trim();if(!feed||!period)continue;const cost=v25ToNum(cell(r,H.cost));
   out.push({line:i+1,farm:v25S2Farm(feed),rec:{Data:period.to,Ingrediente:ing,'Quantidade (kg)':Math.round(qty*10000)/10000,'Destino interno':feed,Documento:'S2 '+period.label,Observações:'',
    'Período S2':period.label,...(Number.isFinite(cost)?{'Custo S2 (R$)':Math.round(cost*100)/100}:{})}});}}
 return {rows:out,period};}

function v25ToNum(v){if(typeof v==='number')return v;let t=String(v??'').replace(/[R$\s]/g,'').replace(/kg$/i,'');if(!t)return NaN;if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');return Number(t);}
function v25ToDate(v){if(typeof v==='number'&&v>20000&&v<80000)return new Date(Math.round((v-25569)*86400000)).toISOString().slice(0,10);const t=String(v??'').trim();let m=t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;}m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:'';}
function v25GuessCols(header){const map={};const H=header.map(v25N);const pick=(key,re,not)=>{if(map[key]!==undefined)return;const i=H.findIndex((h,i)=>h&&re.test(h)&&!(not&&not.test(h))&&!Object.values(map).includes(i));if(i>=0)map[key]=i;};
 pick('date',/^DATA|\bDATA\b|\bDT\b|EMISSAO|MOVIMENT/);
 pick('farm',/GRANJA|UNIDADE|PROPRIEDADE|FAZENDA|NUCLEO|CLIENTE|DESTINAT|SITIO/);
 pick('price',/UNIT|PRECO|R\$ ?\/ ?KG|VL ?UN|CUSTO ?KG/);
 pick('value',/VALOR|TOTAL|VL\b|R\$/,/UNIT|PRECO|QTD|QUANT|PESO|KG/);
 pick('qty',/QTD|QUANT|PESO|\bKG\b|QTDE|VOLUME/,/VALOR|R\$|UNIT|PRECO/);
 pick('item',/INGRED|INSUMO|PRODUTO|MATERIA|DESCRI|\bITEM\b|RACAO|FORMULA|MERCADORIA/);
 pick('dest',/GALPAO|LOTE|SILO|BAIA|SETOR|DESTINO|LOCAL/);
 pick('doc',/\bNF\b|NOTA|DOCUMENTO|PEDIDO|ORDEM|ROMANEIO|NUMERO|\bN ?O\b|\bOP\b/);
 pick('obs',/OBS|HISTORICO|COMPLEMENTO/);return map;}
function v25FindHeader(rows){let best=0,score=-1;for(let i=0;i<Math.min(rows.length,40);i++){const m=v25GuessCols(rows[i]||[]);const sc=(m.date!==undefined?2:0)+(m.qty!==undefined?2:0)+(m.item!==undefined?2:0)+Object.keys(m).length;if(sc>score){score=sc;best=i;}}return best;}
function v25BuildRows(){const I=v25Imp,c=I.cols,out=[];let ctxFarm='';const all=v25All();const keyOf=r=>[r.Data,r.Granja,v25N(v25Item(r)),Math.round(v25Num(r['Quantidade (kg)'])*100),v25N(r.Documento||''),v25N(r['Destino interno']||'')].join('|');const have=new Set(all.filter(r=>r.Situação!=='Cancelado').map(keyOf));const seen=new Set();
 if(I.s2){for(const x of v25S2Parse(I.raw,I.s2).rows){if(!x.farm){const f=V25_FARMS.find(f=>have.has(keyOf({...x.rec,Granja:f})));if(f)x.farm=f;}const k=keyOf({...x.rec,Granja:x.farm});out.push({...x,dup:!!x.farm&&(have.has(k)||seen.has(k)),skip:false});if(x.farm)seen.add(k);}I.rows=out;return;}
 for(let i=I.header+1;i<I.raw.length;i++){const row=I.raw[i]||[];const txt=row.filter(x=>x!==null&&x!==undefined&&x!=='').join(' ');if(!txt.trim())continue;
  const qty=c.qty!==undefined?v25ToNum(row[c.qty]):NaN,date=c.date!==undefined?v25ToDate(row[c.date]):'',item=c.item!==undefined?String(row[c.item]??'').trim():'';
  const rowFarm=v25FarmOf(c.farm!==undefined?row[c.farm]:'')||v25FarmOf(txt);
  if(!(qty>0)||!date){if(rowFarm)ctxFarm=rowFarm;/* linha de título/seção (ex.: "Granja: LAGO AZUL") ou subtotal */continue;}
  if(/^(TOTAL|SUBTOTAL)/.test(v25N(item))||/^(TOTAL|SUBTOTAL)/.test(v25N(row.find(x=>typeof x==='string'&&x.trim())||'')))continue;
  const farm=rowFarm||ctxFarm;const price=c.price!==undefined?v25ToNum(row[c.price]):NaN,value=c.value!==undefined?v25ToNum(row[c.value]):NaN;
  const rec={Data:date,Granja:farm,Ingrediente:item,'Quantidade (kg)':Math.round(qty*100)/100,'Destino interno':c.dest!==undefined?String(row[c.dest]??'').trim():'',Documento:c.doc!==undefined?String(row[c.doc]??'').trim():'',Observações:c.obs!==undefined?String(row[c.obs]??'').trim():''};
  if(v25Cfg().money){const pr=Number.isFinite(price)&&price>0?price:(Number.isFinite(value)&&value>0?value/qty:0);rec['Valor unitário (R$/kg)']=Math.round(pr*10000)/10000;rec['Valor total (R$)']=Number.isFinite(value)&&value>0?Math.round(value*100)/100:Math.round(qty*pr*100)/100;}
  const k=keyOf(rec);out.push({line:i+1,rec,farm,dup:farm&&(have.has(k)||seen.has(k)),skip:false});if(farm)seen.add(k);}
 I.rows=out;}
function v25PickImport(){const i=document.createElement('input');i.type='file';i.accept='.xls,.xlsx,.csv,.txt,application/vnd.ms-excel,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const raw=await v25ReadFile(f);if(!raw.length)throw Error('Arquivo vazio.');const kind=v25S2Kind(raw);if(kind&&kind!==page)throw Error(`este é o relatório de ${kind} do S2. Abra ${V25_GROUP} › ${kind} e importe lá.`);
 if(kind){const P=v25S2Parse(raw,kind);if(!P.rows.length)throw Error('relatório do S2 sem lançamentos.');v25Imp={file:f.name,raw,s2:kind,period:P.period,header:0,cols:{}};}
 else{const header=v25FindHeader(raw);v25Imp={file:f.name,raw,header,cols:v25GuessCols(raw[header]||[])};}v25BuildRows();v25ImportModal();}catch(e){notify('Não foi possível ler o arquivo: '+e.message,true);}};i.click();}
function v25ImportModal(){const I=v25Imp,c=v25Cfg(),hdr=I.raw[I.header]||[];const ok=I.rows.filter(r=>r.farm&&!r.dup),dup=I.rows.filter(r=>r.dup),none=I.rows.filter(r=>!r.farm);const sum=f=>ok.filter(r=>r.farm===f).reduce((a,r)=>a+r.rec['Quantidade (kg)'],0);
 const colSel=([k,label])=>`<label class="field"><span>${esc(label)}</span><select data-v25-col="${k}"><option value="">— não usar —</option>${hdr.map((h,i)=>`<option value="${i}" ${I.cols[k]===i?'selected':''}>${esc(v25Col(i))} · ${esc(String(h??'').slice(0,40)||'(sem título)')}</option>`).join('')}</select></label>`;
 const cols=V25_COLS.filter(([k])=>c.money||(k!=='price'&&k!=='value'));
 v25Modal('v25-import','Importar do S2 — '+page,`
 ${I.s2?`<p><b>${esc(I.file)}</b> · relatório <b>${esc(I.s2)}</b> do S2 Multiplicadora${I.period?` · período ${esc(I.period.label)}`:''} · ${I.rows.length} linha(s).</p><p class="muted">${I.s2==='Utilização de ingredientes'?`A granja vem da sigla no fim do nome da ração (LG = Lago Azul, SJ = São João). O S2 não traz data por linha: todas entram com a data final do período (${esc(v25BR(I.period?.to))}), para cair no mês certo do fechamento. A ração vai em "Destino interno" e o custo do S2 fica guardado no lançamento.`:'A granja vem do comprador ou da sigla no fim da observação ("CRECHE - LG" = Lago Azul, "- SJ" = São João). Vendas sem essa indicação (ex.: resíduo de fábrica) ficam "Sem granja" para você escolher.'}</p>`:`<p><b>${esc(I.file)}</b> · cabeçalho na linha <input type="number" min="1" max="${I.raw.length}" value="${I.header+1}" data-v25-header style="width:70px"> · ${I.rows.length} linha(s) com data e quantidade.</p>
 <details ${Object.keys(I.cols).length<4?'open':''}><summary>Colunas reconhecidas (confira e ajuste se precisar)</summary><div class="form-grid">${cols.map(colSel).join('')}</div><p class="muted">Sem coluna de granja, o sistema procura "Lago Azul" ou "São João" na linha inteira ou no título da seção logo acima.</p></details>`}
 <div class="module-metrics v25-metrics"><div class="module-metric v25-la"><small>Lago Azul</small><strong>${ok.filter(r=>r.farm==='Lago Azul').length}</strong><span>${v25Kg(sum('Lago Azul'))} kg</span></div><div class="module-metric v25-sj"><small>São João</small><strong>${ok.filter(r=>r.farm==='São João').length}</strong><span>${v25Kg(sum('São João'))} kg</span></div><div class="module-metric"><small>Sem granja identificada</small><strong class="${none.length?'v24-neg':''}">${none.length}</strong><span>${dup.length} já importada(s) antes · ignoradas</span></div></div>
 ${none.length?`<div class="v24-alert v24-amber">${none.length} linha(s) sem granja identificada. Escolha a granja de cada uma abaixo, ou marque todas: <button type="button" class="table-action" data-v25="impFarmAll" data-farm="Lago Azul">Todas → Lago Azul</button> <button type="button" class="table-action" data-v25="impFarmAll" data-farm="São João">Todas → São João</button>. As que ficarem sem granja não são importadas.</div>`:''}
 <div class="table-scroll" style="max-height:320px"><table class="data-table"><thead><tr><th>Linha</th><th>Granja</th><th>Data</th><th>Ingrediente</th><th class="v25-num">Qtde (kg)</th>${c.money?'<th class="v25-num">Total (R$)</th>':''}<th>Documento</th><th>Situação</th></tr></thead><tbody>${I.rows.slice(0,400).map((r,ix)=>`<tr class="${r.dup?'v25-canceled':''}"><td>${r.line}</td><td>${r.dup?esc(r.farm):`<select data-v25-rowfarm="${ix}"><option value="">—</option>${V25_FARMS.map(f=>`<option ${r.farm===f?'selected':''}>${esc(f)}</option>`).join('')}</select>`}</td><td>${esc(v25BR(r.rec.Data))}</td><td>${esc(r.rec.Ingrediente)}${I.s2&&r.rec['Destino interno']?`<br><small class="muted">${esc(r.rec['Destino interno'])}</small>`:''}</td><td class="v25-num">${v25Kg(r.rec['Quantidade (kg)'])}</td>${c.money?`<td class="v25-num">${v25Kg(r.rec['Valor total (R$)'])}</td>`:''}<td>${esc(r.rec.Documento)}</td><td>${r.dup?'Já importada':r.farm?'Pronta':'<b class="v24-neg">Sem granja</b>'}</td></tr>`).join('')}</tbody></table></div>${I.rows.length>400?`<p class="muted">Mostrando 400 de ${I.rows.length} linhas; todas serão importadas.</p>`:''}`,
 `<span id="v25-imp-progress" class="muted"></span><button type="button" class="secondary-button" data-v25="close" data-target="v25-import">Cancelar</button><button type="button" class="primary-button" data-v25="impRun" ${ok.length?'':'disabled'}>Importar ${ok.length} lançamento(s)</button>`);
 document.querySelector('#v25-import .editor-modal')?.classList.add('v231-wide');}
async function v25RunImport(btn){const I=v25Imp,list=I.rows.filter(r=>r.farm&&!r.dup);if(!list.length)return;btn.disabled=true;const prog=document.getElementById('v25-imp-progress');const now=new Date().toISOString();let done=0,fail=0;const queue=[...list];
 const worker=async()=>{while(queue.length){const r=queue.shift();const rec={...r.rec,Granja:r.farm,Situação:'Ativo',Responsável:sessionUser?.name||'',Origem:I.s2?'Importado do S2 ('+I.s2+')':'Importado do S2',Arquivo:I.file,_id:crypto.randomUUID(),_created:now,_updated:now,'Lançado por':sessionUser?.username||''};try{await v25Put(rec);r.dup=true;done++;}catch(e){fail++;}if(prog)prog.textContent=`Enviando ${done+fail} de ${list.length}...`;}};
 await Promise.all([worker(),worker(),worker(),worker()]);
 if(fail){btn.disabled=false;v25ImportModal();notify(`${done} importado(s) e ${fail} com falha. Clique em Importar de novo para reenviar só as que faltaram.`,true);}
 else{const per=I.period;v25Close('v25-import');v25Imp=null;if(per?.from){const ym=per.from.slice(0,7);const mr=v25MonthRange(ym);Object.assign(v25S(),mr.from===per.from&&mr.to===per.to?{month:ym,...mr}:{month:'',from:per.from,to:per.to});}render();notify(`${done} lançamento(s) importado(s) do S2${per?' ('+per.label+')':''}.`);}}
document.addEventListener('change',e=>{const t=e.target;if(!v25Imp||!t.closest?.('#v25-import'))return;
 if(t.dataset.v25Col!==undefined){const k=t.dataset.v25Col;if(t.value==='')delete v25Imp.cols[k];else{for(const [kk,vv] of Object.entries(v25Imp.cols))if(vv===Number(t.value))delete v25Imp.cols[kk];v25Imp.cols[k]=Number(t.value);}v25BuildRows();v25ImportModal();}
 else if(t.dataset.v25Header!==undefined){const h=Math.max(0,Math.min(v25Imp.raw.length-1,Number(t.value)-1));v25Imp.header=h;v25Imp.cols=v25GuessCols(v25Imp.raw[h]||[]);v25BuildRows();v25ImportModal();}
 else if(t.dataset.v25Rowfarm!==undefined){const r=v25Imp.rows[Number(t.dataset.v25Rowfarm)];if(r){r.farm=t.value;}v25ImportModal();}});
