/* AGROVELYX 2.5.2 — Farmácia (estoque) a partir do S4
   Importa a "Lista de itens de sanidade em estoque" do S4 (CSV ou Excel), guarda o saldo de cada item,
   permite definir o estoque mínimo por item (padrão: 15 unidades = estoque crítico), filtrar e baixar em Excel, PDF e CSV.
   Os itens ficam em erp_records (tipo "Farmácia (estoque)"): não exige migração no D1. */
'use strict';

const V252_TYPE='Farmácia (estoque)';
const V252_DEFAULT_MIN=15;
const V252_STATUS=['Todos','Crítico','Zerado','Normal'];

/* ============================ Utilidades =========================== */
const v252Q=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:2});
const v252Key=s=>v25N(s).replace(/\s+/g,' ');
function v252All(){return (data.records[V252_TYPE]||[]).filter(r=>r&&r.Item);}
const v252Qty=r=>v25Num(r.Estoque);
const v252Min=r=>r['Estoque mínimo']===undefined||r['Estoque mínimo']===''?V252_DEFAULT_MIN:v25Num(r['Estoque mínimo']);
const v252Cost=r=>v25Num(r['Custo (R$)']);
const v252Value=r=>r['Valor total (R$)']!==undefined&&r['Valor total (R$)']!==''?v25Num(r['Valor total (R$)']):Math.round(v252Qty(r)*v252Cost(r)*100)/100;
/* Zerado: saldo 0 · Crítico: saldo até o mínimo · Normal: acima do mínimo (mínimo 0 = nunca crítico) */
function v252Status(r){const q=v252Qty(r),m=v252Min(r);if(q<=0)return 'Zerado';if(m>0&&q<=m)return 'Crítico';return 'Normal';}
const v252Groups=()=>[...new Set(v252All().map(r=>r.Grupo||'Sem grupo'))].sort((a,b)=>a.localeCompare(b,'pt-BR'));

let v252State={text:'',group:'Todos',status:'Todos',sort:'name'};
function v252Filtered(){const s=v252State,q=v252Key(s.text);
 const list=v252All().filter(r=>{if(s.group!=='Todos'&&(r.Grupo||'Sem grupo')!==s.group)return false;if(s.status!=='Todos'&&v252Status(r)!==s.status)return false;if(q&&!v252Key(r.Item+' '+(r.Grupo||'')).includes(q))return false;return true;});
 const rank={Zerado:0,Crítico:1,Normal:2};
 const by={name:(a,b)=>String(a.Item).localeCompare(String(b.Item),'pt-BR'),qty:(a,b)=>v252Qty(a)-v252Qty(b),value:(a,b)=>v252Value(b)-v252Value(a),status:(a,b)=>rank[v252Status(a)]-rank[v252Status(b)]||v252Qty(a)/(v252Min(a)||1)-v252Qty(b)/(v252Min(b)||1)};
 return list.sort((a,b)=>(by[s.sort]||by.name)(a,b)||String(a.Item).localeCompare(String(b.Item),'pt-BR'));}
function v252Totals(list){const t={count:list.length,value:0,critical:0,zero:0,normal:0};for(const r of list){t.value+=v252Value(r);const st=v252Status(r);if(st==='Crítico')t.critical++;else if(st==='Zerado')t.zero++;else t.normal++;}t.value=Math.round(t.value*100)/100;return t;}
function v252LastImport(){let last=null;for(const r of v252All())if(r['Importado em']&&(!last||r['Importado em']>last['Importado em']))last=r;return last;}
const v252Badge=st=>`<span class="v252-badge v252-${st==='Crítico'?'crit':st==='Zerado'?'zero':'ok'}">${esc(st==='Crítico'?'Estoque crítico':st)}</span>`;

/* ============================== Tela =============================== */
function v252Page(){const s=v252State,all=v252All(),list=v252Filtered(),t=v252Totals(list),ta=v252Totals(all),last=v252LastImport();
 const sortOpts=[['name','Nome (A-Z)'],['status','Situação (críticos primeiro)'],['qty','Menor estoque'],['value','Maior valor']];
 content.innerHTML=shellHero('Farmácia (estoque)','Medicamentos, vacinas e materiais de sanidade: saldo importado do S4, estoque mínimo por item e relatório para baixar.','Sanidade e Biossegurança')+
 `<div class="v231-toolbar"><button type="button" class="primary-button" data-v252="import">Importar do S4 (CSV/Excel)</button><button type="button" class="secondary-button" data-v252="xlsx">Baixar Excel</button><button type="button" class="secondary-button" data-v252="pdf">Baixar PDF</button><button type="button" class="secondary-button" data-v252="csv">Baixar CSV</button><button type="button" class="secondary-button" data-v252="bulkMin" ${list.length?'':'disabled'}>Definir mínimo dos filtrados</button></div>
 ${last?`<p class="muted v252-last">Última importação: <b>${esc(last['Posição do S4']?v25BR(last['Posição do S4']):'')}</b> · arquivo ${esc(last.Arquivo||'')} · ${esc(new Date(last['Importado em']).toLocaleString('pt-BR'))}${last['Importado por']?' por '+esc(last['Importado por']):''}</p>`:''}
 <div class="module-metrics v252-metrics">
  <div class="module-metric"><small>Itens</small><strong>${ta.count}</strong><span>${ta.count-ta.zero} com saldo</span></div>
  <div class="module-metric"><small>Valor em estoque</small><strong>${v25Money(ta.value)}</strong><span>pelo custo do S4</span></div>
  <button type="button" class="module-metric v252-metric-crit ${s.status==='Crítico'?'v252-on':''}" data-v252="status" data-status="Crítico"><small>Estoque crítico</small><strong>${ta.critical}</strong><span>saldo até o mínimo · clique para filtrar</span></button>
  <button type="button" class="module-metric v252-metric-zero ${s.status==='Zerado'?'v252-on':''}" data-v252="status" data-status="Zerado"><small>Zerados</small><strong>${ta.zero}</strong><span>saíram da lista do S4</span></button>
 </div>
 <section class="panel v25-filters">
  <div class="v24-tabs">${V252_STATUS.map(x=>`<button type="button" class="${s.status===x?'active':''}" data-v252="status" data-status="${esc(x)}">${esc(x==='Crítico'?'Estoque crítico':x)}</button>`).join('')}</div>
  <div class="v25-filter-grid">
   <label class="field"><span>Buscar item</span><input type="search" id="v252-text" value="${esc(s.text)}" placeholder="Ex.: Agulha, Circoflex"></label>
   <label class="field"><span>Grupo</span><select id="v252-group"><option value="Todos">Todos os grupos</option>${v252Groups().map(g=>`<option ${s.group===g?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
   <label class="field"><span>Ordenar por</span><select id="v252-sort">${sortOpts.map(([k,l])=>`<option value="${k}" ${s.sort===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
  </div>
 </section>
 <section class="panel"><h3>Itens (${list.length}${list.length!==all.length?' de '+all.length:''}) · ${v25Money(t.value)}</h3>
 <p class="muted">Estoque mínimo padrão: ${V252_DEFAULT_MIN} unidades. Altere na coluna "Mínimo" (salva sozinho). Mínimo 0 = item nunca fica crítico.</p>
 <div class="table-scroll"><table class="data-table"><thead><tr><th>Item</th><th>Grupo</th><th class="v25-num">Estoque</th><th class="v25-num">Mínimo</th><th>Situação</th><th class="v25-num">Custo (R$)</th><th class="v25-num">Valor total (R$)</th></tr></thead><tbody>
 ${list.map(r=>{const st=v252Status(r);return `<tr class="${st==='Crítico'?'v252-row-crit':st==='Zerado'?'v252-row-zero':''}"><td>${esc(r.Item)}</td><td>${esc(r.Grupo||'Sem grupo')}</td><td class="v25-num"><b>${v252Q(v252Qty(r))}</b></td><td class="v25-num"><input type="number" class="v252-min" min="0" step="1" inputmode="numeric" value="${esc(v252Min(r))}" data-v252-min="${esc(r._id)}" aria-label="Estoque mínimo de ${esc(r.Item)}"></td><td>${v252Badge(st)}</td><td class="v25-num">${v25Kg(v252Cost(r))}</td><td class="v25-num">${v25Kg(v252Value(r))}</td></tr>`;}).join('')||`<tr><td colspan="7">${all.length?'Nenhum item com esses filtros.':'Nenhum item ainda. Clique em "Importar do S4" e escolha a "Lista de itens de sanidade em estoque" exportada do S4.'}</td></tr>`}
 </tbody>${list.length?`<tfoot><tr><th colspan="6">Total (${list.length} itens)</th><th class="v25-num">${v25Kg(t.value)}</th></tr></tfoot>`:''}</table></div></section>`;}

/* ============================ Gravação ============================= */
async function v252Put(rec){await api('/api/records',{method:'POST',body:JSON.stringify({id:rec._id,type:V252_TYPE,value:rec})});data.records[V252_TYPE]??=[];const l=data.records[V252_TYPE];const i=l.findIndex(x=>x._id===rec._id);if(i>=0)l[i]=rec;else l.unshift(rec);}
async function v252Pool(items,fn,prog){let done=0,fail=0;const q=[...items];const w=async()=>{while(q.length){const x=q.shift();try{await fn(x);done++;}catch{fail++;}prog&&prog(done+fail);}};await Promise.all([w(),w(),w(),w()]);return {done,fail};}
async function v252SetMin(id,val){const r=v252All().find(x=>x._id===id);if(!r)return;const m=Math.max(0,Math.round(v25Num(val)));if(m===v252Min(r)&&r['Estoque mínimo']!==undefined)return;
 const rec={...r,'Estoque mínimo':m,_updated:new Date().toISOString()};try{await v252Put(rec);}catch(e){render();return notify('Não foi possível salvar o mínimo: '+e.message,true);}
 const keep=document.activeElement?.dataset?.v252Min;render();notify(`Mínimo de ${r.Item}: ${m} un. (${v252Status(rec)==='Crítico'?'estoque crítico':v252Status(rec).toLowerCase()}).`);
 if(keep){const n=document.querySelector(`[data-v252-min="${CSS.escape(keep)}"]`);n?.focus();}}
function v252BulkForm(){const n=v252Filtered().length;
 v25Modal('v252-bulk','Definir estoque mínimo',`<p>Aplicar o mesmo mínimo aos <b>${n} item(ns)</b> que aparecem com os filtros atuais.</p><form id="v252-bulk-form"><label class="field"><span>Estoque mínimo (unidades)</span><input type="number" name="min" min="0" step="1" value="${V252_DEFAULT_MIN}" required></label></form>`,
 `<span id="v252-bulk-progress" class="muted"></span><button type="button" class="secondary-button" data-v25="close" data-target="v252-bulk">Cancelar</button><button type="button" class="primary-button" data-v252="bulkRun">Aplicar a ${n} item(ns)</button>`);
 document.querySelector('#v252-bulk-form input')?.focus();}
async function v252BulkRun(btn){const f=document.getElementById('v252-bulk-form');if(!f.reportValidity())return;const m=Math.max(0,Math.round(v25Num(f.elements.min.value)));
 const list=v252Filtered().filter(r=>v252Min(r)!==m||r['Estoque mínimo']===undefined);if(!list.length){v25Close('v252-bulk');return notify('Todos os itens filtrados já têm esse mínimo.');}
 btn.disabled=true;const prog=document.getElementById('v252-bulk-progress');const now=new Date().toISOString();
 const {done,fail}=await v252Pool(list,r=>v252Put({...r,'Estoque mínimo':m,_updated:now}),k=>prog&&(prog.textContent=`Salvando ${k} de ${list.length}...`));
 v25Close('v252-bulk');render();notify(fail?`${done} salvo(s), ${fail} com falha. Tente de novo.`:`Mínimo de ${m} un. aplicado a ${done} item(ns).`,!!fail);}

/* ======================= Importação do S4 ========================== */
let v252Imp=null;
function v252ParseS4(raw){let h=-1,c={};
 for(let i=0;i<Math.min(raw.length,30)&&h<0;i++){const H=(raw[i]||[]).map(x=>v25N(x));const f=re=>H.findIndex(x=>re.test(x));
  const item=f(/VACINA|MEDICAMENTO|DESINFET|^ITEM|PRODUTO|DESCRI|INSUMO/),qty=f(/^ESTOQUE|SALDO|QUANTIDADE|^QTD/);
  if(item>=0&&qty>=0){h=i;c={item,qty,group:f(/^GRUPO|CATEGORIA/),cost:f(/^CUSTO|UNIT/),total:f(/VALOR TOTAL|^TOTAL/)};}}
 if(h<0)throw Error('não encontrei as colunas "Vacina/Medicamento/Desinfetante" e "Estoque". Exporte a "Lista de itens de sanidade em estoque" do S4.');
 const out=new Map();
 for(let i=h+1;i<raw.length;i++){const r=raw[i]||[];const item=String(r[c.item]??'').trim();if(!item||/^TOTAL/.test(v25N(item)))continue;
  const qty=v25ToNum(r[c.qty]),cost=c.cost>=0?v25ToNum(r[c.cost]):NaN,total=c.total>=0?v25ToNum(r[c.total]):NaN;
  const k=v252Key(item),prev=out.get(k);
  const row={line:i+1,Item:item,Grupo:c.group>=0?String(r[c.group]??'').trim()||'Sem grupo':'Sem grupo',Estoque:Number.isFinite(qty)?qty:0,'Custo (R$)':Number.isFinite(cost)?cost:0,'Valor total (R$)':Number.isFinite(total)?Math.round(total*100)/100:Math.round((Number.isFinite(qty)?qty:0)*(Number.isFinite(cost)?cost:0)*100)/100};
  if(prev){prev.Estoque+=row.Estoque;prev['Valor total (R$)']=Math.round((prev['Valor total (R$)']+row['Valor total (R$)'])*100)/100;prev['Custo (R$)']=prev.Estoque?Math.round(prev['Valor total (R$)']/prev.Estoque*100)/100:row['Custo (R$)'];}
  else out.set(k,row);}
 return [...out.values()];}
function v252Diff(rows){const have=new Map(v252All().map(r=>[v252Key(r.Item),r]));const seen=new Set();const plan=[];
 for(const x of rows){const k=v252Key(x.Item);seen.add(k);const old=have.get(k);
  if(!old)plan.push({kind:'novo',row:x,old:null});
  else{const same=Math.abs(v252Qty(old)-x.Estoque)<0.005&&Math.abs(v252Cost(old)-x['Custo (R$)'])<0.005&&(old.Grupo||'')===x.Grupo&&!old['Fora da última lista'];plan.push({kind:same?'igual':'alterado',row:x,old});}}
 for(const [k,old] of have)if(!seen.has(k)&&(v252Qty(old)>0||!old['Fora da última lista']))plan.push({kind:'ausente',row:{Item:old.Item,Grupo:old.Grupo||'Sem grupo',Estoque:0,'Custo (R$)':v252Cost(old),'Valor total (R$)':0},old});
 return plan;}
function v252PickImport(){const i=document.createElement('input');i.type='file';i.accept='.csv,.xlsx,.xls,.txt,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const raw=await v25ReadFile(f);if(!raw.length)throw Error('arquivo vazio.');const rows=v252ParseS4(raw);if(!rows.length)throw Error('nenhum item encontrado no arquivo.');
  const pos=(f.name.match(/(\d{4})-(\d{2})-(\d{2})/)||[])[0]||v25Today();v252Imp={file:f.name,pos,rows,plan:v252Diff(rows)};v252ImportModal();}catch(e){notify('Não foi possível ler o arquivo: '+e.message,true);}};i.click();}
function v252ImportModal(){const I=v252Imp,cnt=k=>I.plan.filter(p=>p.kind===k).length;const todo=I.plan.filter(p=>p.kind!=='igual');
 const value=I.rows.reduce((a,r)=>a+r['Valor total (R$)'],0);const crit=I.plan.filter(p=>p.kind!=='ausente'&&v252Status({...p.row,'Estoque mínimo':p.old?v252Min(p.old):V252_DEFAULT_MIN})==='Crítico').length;
 const label={novo:'Novo',alterado:'Atualizado',igual:'Sem alteração',ausente:'Fora da lista → zerado'};
 v25Modal('v252-import','Importar farmácia do S4',
 `<p><b>${esc(I.file)}</b> · posição de ${esc(v25BR(I.pos))} · ${I.rows.length} item(ns) · ${v25Money(value)}</p>
 <div class="module-metrics v25-metrics"><div class="module-metric"><small>Novos</small><strong>${cnt('novo')}</strong><span>entram com mínimo de ${V252_DEFAULT_MIN} un.</span></div><div class="module-metric"><small>Atualizados</small><strong>${cnt('alterado')}</strong><span>${cnt('igual')} sem alteração</span></div><div class="module-metric"><small>Fora da lista</small><strong class="${cnt('ausente')?'v24-neg':''}">${cnt('ausente')}</strong><span>ficam com saldo zero</span></div><div class="module-metric v252-metric-crit"><small>Ficarão em estoque crítico</small><strong>${crit}</strong><span>saldo até o mínimo</span></div></div>
 <p class="muted">O estoque mínimo que você já definiu em cada item é mantido. Itens que estavam no sistema e não vieram nesta lista (o S4 só lista o que tem saldo) passam a "Zerado".</p>
 <div class="table-scroll" style="max-height:320px"><table class="data-table"><thead><tr><th>Item</th><th>Grupo</th><th class="v25-num">Antes</th><th class="v25-num">Agora</th><th class="v25-num">Custo (R$)</th><th>Situação</th></tr></thead><tbody>${[...todo,...I.plan.filter(p=>p.kind==='igual')].map(p=>`<tr class="${p.kind==='igual'?'v25-canceled':''}"><td>${esc(p.row.Item)}</td><td>${esc(p.row.Grupo)}</td><td class="v25-num">${p.old?v252Q(v252Qty(p.old)):'—'}</td><td class="v25-num"><b>${v252Q(p.row.Estoque)}</b></td><td class="v25-num">${v25Kg(p.row['Custo (R$)'])}</td><td>${label[p.kind]}</td></tr>`).join('')}</tbody></table></div>`,
 `<span id="v252-imp-progress" class="muted"></span><button type="button" class="secondary-button" data-v25="close" data-target="v252-import">Cancelar</button><button type="button" class="primary-button" data-v252="impRun" ${todo.length?'':'disabled'}>${todo.length?`Importar ${todo.length} alteração(ões)`:'Nada a alterar'}</button>`);
 document.querySelector('#v252-import .editor-modal')?.classList.add('v231-wide');}
async function v252RunImport(btn){const I=v252Imp,todo=I.plan.filter(p=>p.kind!=='igual');if(!todo.length)return;btn.disabled=true;const prog=document.getElementById('v252-imp-progress');const now=new Date().toISOString();const by=sessionUser?.name||sessionUser?.username||'';
 const build=p=>{const o=p.old||{};const rec={...o,Item:p.row.Item,Grupo:p.row.Grupo,Estoque:p.row.Estoque,'Custo (R$)':p.row['Custo (R$)'],'Valor total (R$)':p.row['Valor total (R$)'],'Estoque mínimo':p.old?v252Min(p.old):V252_DEFAULT_MIN,
  'Estoque anterior':p.old?v252Qty(p.old):'','Posição do S4':I.pos,Arquivo:I.file,'Importado em':now,'Importado por':by,Origem:'Importado do S4','Fora da última lista':p.kind==='ausente',_id:o._id||crypto.randomUUID(),_created:o._created||now,_updated:now};return rec;};
 const {done,fail}=await v252Pool(todo,async p=>{await v252Put(build(p));p.kind='igual';},k=>prog&&(prog.textContent=`Enviando ${k} de ${todo.length}...`));
 if(fail){btn.disabled=false;v252Imp.plan=v252Diff(I.rows);v252ImportModal();notify(`${done} gravado(s) e ${fail} com falha. Clique em Importar de novo para reenviar só os que faltaram.`,true);}
 else{v25Close('v252-import');v252Imp=null;render();const t=v252Totals(v252All());notify(`Farmácia atualizada: ${done} item(ns) gravado(s). ${t.critical} em estoque crítico.`);}}

/* ======================= Relatório (exportar) ======================= */
function v252Report(){const s=v252State,list=v252Filtered(),t=v252Totals(list),last=v252LastImport();
 const filt=[s.status!=='Todos'?(s.status==='Crítico'?'Estoque crítico':s.status):'',s.group!=='Todos'?'Grupo: '+s.group:'',s.text.trim()?'Busca: '+s.text.trim():''].filter(Boolean);
 return {list,t,farmName:v25FarmHeader(),title:'FARMÁCIA — ESTOQUE DE SANIDADE',filters:filt.length?filt.join(' · '):'Todos os itens',pos:last?.['Posição do S4']?v25BR(last['Posição do S4']):'',
  emitted:new Date().toLocaleString('pt-BR'),by:sessionUser?.name||sessionUser?.username||'',
  file:'Farmacia_estoque_'+(s.status!=='Todos'?v25Slug(s.status)+'_':'')+v25Today()};}
const v252Cols=['Item','Grupo','Estoque','Mínimo','Situação','Custo (R$)','Valor total (R$)'];
const v252Row=r=>[r.Item,r.Grupo||'Sem grupo',v252Qty(r),v252Min(r),v252Status(r)==='Crítico'?'Estoque crítico':v252Status(r),v252Cost(r),v252Value(r)];
function v252CsvBlob(rep){const cell=x=>{const t=typeof x==='number'?x.toLocaleString('pt-BR',{useGrouping:false,maximumFractionDigits:4}):String(x??'');return /[";\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
 return new Blob(['\ufeff'+[v252Cols,...rep.list.map(v252Row)].map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});}
function v252XlsxBlob(rep){
 /* estilos de V25_XLSX_STYLES: 1 título · 2 info · 3 cabeçalho · 4 texto · 5 número · 7/8 total · 10 destaque (crítico) */
 const rows=[[{v:rep.farmName,s:1}],[{v:rep.title,s:2}],[{v:'Filtro: '+rep.filters+(rep.pos?' · Posição do S4: '+rep.pos:''),s:2}],[{v:`Emitido em ${rep.emitted}${rep.by?' por '+rep.by:''} · AGROVELYX`,s:2}],null,v252Cols.map(h=>({v:h,s:3}))];
 const first=rows.length;
 for(const r of rep.list){const v=v252Row(r),hl=v252Status(r)!=='Normal';rows.push([{v:v[0],s:hl?10:4},{v:v[1],s:4},{v:v[2],s:5},{v:v[3],s:5},{v:v[4],s:hl?10:4},{v:v[5],s:5},{v:v[6],s:5}]);}
 const last=rows.length;rows.push(null,[{v:`Total (${rep.t.count} itens · ${rep.t.critical} em estoque crítico · ${rep.t.zero} zerados)`,s:7},{v:'',s:7},{v:'',s:7},{v:'',s:7},{v:'',s:7},{v:'',s:7},{v:rep.t.value,s:8}]);
 const sheet=v25Sheet(rows,[44,30,12,10,16,14,18],{freeze:first,filter:`A${first}:G${Math.max(last,first)}`});
 return v25Zip([
  ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Farmácia" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Farmácia'!$A$${first}:$G$${Math.max(last,first)}</definedName></definedNames></workbook>`],
  ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
  ['xl/worksheets/sheet1.xml',sheet],['xl/styles.xml',V25_XLSX_STYLES]]);}
function v252PdfBlob(rep){const W=842,H=595,M=36,pages=[];let ops,y;
 const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
 const text=(s,x,yy,size=9,bold=false,color='#143b2b',align='left',maxW=0)=>{if(maxW)s=v25Fit(s,maxW,size,bold);const w=v25TW(s,size,bold);const xx=align==='right'?x-w:align==='center'?x-w/2:x;ops.push(`BT ${rgb(color)} rg /${bold?'F2':'F1'} ${size} Tf ${xx.toFixed(2)} ${yy.toFixed(2)} Td ${v25PStr(s)} Tj ET`);};
 const rect=(x,yy,w,h,fill)=>ops.push(`${rgb(fill)} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
 const cols=[{h:'Item',w:250},{h:'Grupo',w:150},{h:'Estoque',w:60,a:'right'},{h:'Mínimo',w:55,a:'right'},{h:'Situação',w:85},{h:'Custo (R$)',w:80,a:'right'},{h:'Valor total (R$)',w:0,a:'right'}];cols[6].w=W-2*M-cols.slice(0,6).reduce((a,c)=>a+c.w,0);
 const head=()=>{rect(M,y-15,W-2*M,20,'#163d2b');let x=M;for(const c of cols){text(c.h,c.a?x+c.w-5:x+5,y-9,8,true,'#ffffff',c.a?'right':'left',c.w-10);x+=c.w;}y-=20;};
 const newPage=()=>{ops=[];pages.push(ops);rect(0,H-6,W,6,'#163d2b');text(rep.farmName,M,H-34,15,true,'#0b412b');text(rep.title,M,H-50,10,true,'#2f5d45');
  text(rep.pos?'Posição do S4: '+rep.pos:'',W-M,H-34,9,false,'#55665c','right');text(`Emitido em ${rep.emitted}${rep.by?' por '+rep.by:''}`,W-M,H-48,8,false,'#55665c','right');
  text('Filtro: '+rep.filters,M,H-64,8.5,false,'#55665c','left',W-2*M);ops.push(`${rgb('#c9d6cd')} RG 0.8 w ${M} ${H-72} m ${W-M} ${H-72} l S`);y=H-90;};
 newPage();
 const cw=(W-2*M-36)/4,cards=[['ITENS',String(rep.t.count),'#e6f0e9','#0b412b'],['VALOR EM ESTOQUE',v25Money(rep.t.value),'#e6f0e9','#0b412b'],['ESTOQUE CRÍTICO',String(rep.t.critical),'#fbf0d9','#7a5512'],['ZERADOS',String(rep.t.zero),'#fbe3e1','#8a2a22']];
 cards.forEach(([l,v,bg,fg],i)=>{const x=M+i*(cw+12);rect(x,y-36,cw,44,bg);text(l,x+10,y-6,8,true,fg);text(v,x+10,y-26,15,true,fg,'left',cw-20);});y-=60;
 head();
 rep.list.forEach((r,i)=>{if(y-17<M+24){newPage();head();}const st=v252Status(r);rect(M,y-12,W-2*M,17,st==='Crítico'?'#fbf0d9':st==='Zerado'?'#fbe3e1':i%2?'#f6f9f7':'#ffffff');
  const v=v252Row(r),cells=[v[0],v[1],v252Q(v[2]),v252Q(v[3]),v[4],v25Kg(v[5]),v25Kg(v[6])];let x=M;cols.forEach((c,ci)=>{text(cells[ci],c.a?x+c.w-5:x+5,y-7,8.5,ci===2||(ci===4&&st!=='Normal'),'#143b2b',c.a?'right':'left',c.w-10);x+=c.w;});
  ops.push(`${rgb('#dbe5de')} RG 0.4 w ${M} ${(y-12).toFixed(2)} m ${W-M} ${(y-12).toFixed(2)} l S`);y-=17;});
 if(y-20<M+24)newPage();rect(M,y-12,W-2*M,17,'#e6f0e9');text(`Total (${rep.t.count} itens)`,M+5,y-7,8.5,true);text(v25Kg(rep.t.value),W-M-5,y-7,8.5,true,'#143b2b','right');
 pages.forEach((p,i)=>{ops=p;ops.push(`${rgb('#c9d6cd')} RG 0.5 w ${M} ${M-8} m ${W-M} ${M-8} l S`);text('AGROVELYX Suínos · Stratéchne',M,M-20,7.5,false,'#7b8b81');text(`Página ${i+1} de ${pages.length}`,W-M,M-20,7.5,false,'#7b8b81','right');});
 const objs=[];const add=s=>{objs.push(s);return objs.length;};
 const cat=add(''),pagesId=add(''),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 const kids=[];for(const p of pages){const st=p.join('\n');const c=add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`));}
 objs[cat-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;objs[pagesId-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
 const info=add(`<< /Title ${v25PStr('Farmácia — '+rep.filters)} /Producer (AGROVELYX) >>`);
 let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const xref=[];objs.forEach((o,i)=>{xref.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`;});
 const xs=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${xref.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xs}\n%%EOF`;
 const u8=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u8[i]=out.charCodeAt(i)&255;return new Blob([u8],{type:'application/pdf'});}
function v252Export(kind){const rep=v252Report();if(!rep.list.length)return notify('Nenhum item com esses filtros para baixar.',true);
 v25Download(kind==='xlsx'?v252XlsxBlob(rep):kind==='csv'?v252CsvBlob(rep):v252PdfBlob(rep),rep.file+'.'+kind);
 notify(`${kind==='xlsx'?'Excel':kind==='csv'?'CSV':'PDF'} gerado com ${rep.list.length} item(ns) · ${v25Money(rep.t.value)}.`);}

/* ============================ Integração =========================== */
const v252OldRenderRecords=renderRecords;renderRecords=function(){if(page===V252_TYPE)return v252Page();return v252OldRenderRecords();};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-v252]');if(!b)return;e.stopImmediatePropagation();
 try{switch(b.dataset.v252){
  case 'import':v252PickImport();break;
  case 'impRun':await v252RunImport(b);break;
  case 'xlsx':case 'pdf':case 'csv':v252Export(b.dataset.v252);break;
  case 'status':v252State.status=v252State.status===b.dataset.status&&b.classList.contains('module-metric')?'Todos':b.dataset.status;render();break;
  case 'bulkMin':v252BulkForm();break;
  case 'bulkRun':await v252BulkRun(b);break;}}
 catch(err){b.disabled=false;notify(err.message||String(err),true);}},true);
document.addEventListener('change',e=>{const t=e.target;if(page!==V252_TYPE)return;
 if(t.dataset?.v252Min!==undefined){v252SetMin(t.dataset.v252Min,t.value);return;}
 if(t.id==='v252-group'){v252State.group=t.value;render();}else if(t.id==='v252-sort'){v252State.sort=t.value;render();}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.v252Min!==undefined){e.preventDefault();e.target.blur();}});
let v252Typing;document.addEventListener('input',e=>{if(e.target.id!=='v252-text')return;clearTimeout(v252Typing);v252Typing=setTimeout(()=>{v252State.text=e.target.value;render();const i=document.getElementById('v252-text');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},300);});
