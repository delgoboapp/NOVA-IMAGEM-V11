/* =============================================================================
   Nova Imagem • V14.11.0 • CONTAS A PAGAR
   - Lançamento por fornecedor com vários títulos (Adicionar título / Concluir)
   - Beneficiário com sugestão ao digitar + cadastro rápido no lançamento
   - Nº do documento, observação/referência, linha digitável/PIX, anexo (R2)
   - Aviso de título duplicado (não trava)
   - Contas pessoais: marcar selecionados, cores laranja, filtro
   - Pagamento: contas de saída sempre carregadas, com saldo disponível
   Não altera valores, pagamentos nem extratos existentes.
   ========================================================================== */
(function(){
'use strict';
const VERSION='V14.11.0';
const g=id=>document.getElementById(id);
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cents=v=>Math.round(Number(v||0)*100);
const localToday=()=>new Date().toLocaleDateString('en-CA');
// Normaliza para busca: sem acento, maiúsculo, espaços simples.
const K=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
// Chave do fornecedor: ignora pontuação e sufixos societários.
const SK=s=>K(s).replace(/[^A-Z0-9 ]/g,' ').replace(/\b(LTDA|ME|EPP|EIRELI|S ?A|MEI)\b/g,' ').replace(/\s+/g,' ').trim();
const onlyDigits=s=>String(s||'').replace(/\D/g,'');
const keepModal=()=>{try{modalClosingByAction=false}catch(_){}};

try{companySettings().version=VERSION}catch(_){}

/* ---------------------------------------------------------------- estilos */
const css=document.createElement('style');
css.textContent=`
.ni1411-sup{position:relative}
.ni1411-sup-list{position:absolute;left:0;right:0;top:100%;z-index:30;background:#fff;border:1px solid #cbdcda;border-radius:9px;box-shadow:0 12px 30px rgba(9,40,40,.16);max-height:260px;overflow:auto;margin-top:3px}
.ni1411-sup-item{padding:9px 11px;cursor:pointer;font-size:13px;border-bottom:1px solid #f0f4f4}
.ni1411-sup-item small{display:block;color:#6b7f82;font-size:11px}
.ni1411-sup-item.active,.ni1411-sup-item:hover{background:#e8f4f2}
.ni1411-sup-item.new{color:#0a6f69;font-weight:700}
.ni1411-sup-card{margin-top:8px;border:1px solid #cde3df;background:#f3faf8;border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.5}
.ni1411-sup-card strong{font-size:13px;color:#064d4a}
.ni1411-quick{margin-top:10px;border:1px dashed #9fc9c3;border-radius:10px;padding:12px;background:#fbfefd}
.ni1411-rows{width:100%;border-collapse:collapse;margin-top:6px}
.ni1411-rows th{font-size:10px;text-transform:uppercase;color:#4a6063;background:#eef6f5;text-align:left;padding:7px 6px}
.ni1411-rows td{padding:5px 4px;border-bottom:1px solid #edf1f1;vertical-align:top}
.ni1411-rows input{width:100%;border:1px solid #cbdcda;border-radius:7px;padding:8px;font-size:12px;background:#fcfefe}
.ni1411-rows tr.err input.req:invalid,.ni1411-rows tr.err input.bad{border-color:#d64545;background:#fff4f4}
.ni1411-rows .extra td{border-bottom:2px solid #e3eeec;padding-top:0}
.ni1411-total{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:10px 0;font-size:13px}
.ni1411-wide{width:min(1060px,96vw)!important}
.ni1411-paytable{width:100%;border-collapse:collapse;font-size:12px}
.ni1411-paytable th{font-size:10px;text-transform:uppercase;color:#4a6063;background:#eef6f5;text-align:left;padding:7px}
.ni1411-paytable td{padding:7px;border-bottom:1px solid #edf1f1}
.ni1411-paytable input{width:90px;border:1px solid #cbdcda;border-radius:7px;padding:6px}
.ni1411-hint{font-size:12px;margin-top:6px}
.ni1411-hint.warn{color:#9a5a00}.ni1411-hint.ok{color:#23683c}
#ni1411SelBar{display:none;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#eef6f5;border:1px solid #cde3df;font-size:13px}
#ni1411SelBar.show{display:flex}
#ni1411SelBar .grow{flex:1}
.btn.ni1411-orange{background:#f28c28;color:#fff}
.ni1411-sup-name{font-weight:700;display:block}
.ni1411-doc{display:block;font-size:11px;opacity:.85;margin-top:2px}
.ni1411-icons{display:inline-flex;gap:4px;margin-top:4px}
.ni1411-ic{border:1px solid #d6e3e1;background:#fff;border-radius:6px;padding:1px 6px;font-size:12px;cursor:pointer;line-height:18px}
.ni1411-tag{display:inline-block;margin-top:4px;font-size:9px;font-weight:800;letter-spacing:.04em;padding:2px 6px;border-radius:999px;background:#f28c28;color:#fff}
.ni1411-notes{font-size:11px;white-space:pre-wrap;max-width:260px}
#payablesTable tr.ni1411-personal td{background:#ffe1bf!important;color:#5c2c00!important}
#payablesTable tr.ni1411-personal td:first-child{box-shadow:inset 5px 0 0 #f28c28}
#payablesTable tr.ni1411-personal:hover td{background:#ffd5a6!important}
#payablesTable tr.ni1411-personal.ni1411-paid td{background:#fbf0e4!important;color:#1d5fc4!important}
#payablesTable tr.ni1411-personal.ni1411-paid td:first-child{box-shadow:inset 5px 0 0 #f6c79a}
#payablesTable tr.ni1411-personal.ni1411-paid .ni1411-tag{background:#f6c79a;color:#1d5fc4}
.ni1411-filter select{min-width:130px}
`;
document.head.appendChild(css);

/* ------------------------------------------------- leitura dos títulos */
// Títulos gerados pelo sistema (folha, prestador, instalação) não são reinterpretados.
function isSystemPayable(p){
  const t=K(p?.title||p?.documentNumber);
  return /^(FOLHA|PRESTADOR|INST|FECH)/.test(t)||!!p?.payrollId||!!p?.installationClosingId;
}
function looksName(s){
  const v=K(s);if(!v)return false;
  const letters=(v.match(/[A-Z]/g)||[]).length,digits=(v.match(/[0-9]/g)||[]).length;
  if(/\b(LTDA|ME|EPP|EIRELI|S\.?A\.?|COMERCIO|INDUSTRIA|CORTINAS|TECIDOS)\b/.test(v))return true;
  return letters>=6&&v.includes(' ')&&letters>digits*2;
}
function stripCompra(s){return String(s||'').replace(/^\s*COMPRA\s*[•·-]\s*/i,'').trim()}
// Retorna {supplier, doc} de qualquer título (novo ou antigo).
function readPayable(p){
  if(!p)return{supplier:'',doc:''};
  if(p.supplierName)return{supplier:p.supplierName,doc:p.documentNumber||''};
  const title=String(p.documentNumber||p.title||'').trim(),def=stripCompra(p.definition),ref=String(p.quoteNumber||p.purchaseOrder||'').trim();
  if(isSystemPayable(p))return{supplier:String(p.definition||'').trim()||title,doc:title};
  if(looksName(def))return{supplier:def,doc:K(title)===K(def)?'':title};
  if(looksName(title))return{supplier:title,doc:def||(ref&&!looksName(ref)?ref:'')};
  return{supplier:def||title,doc:def?title:''};
}
function supplierById(id){return (db.suppliers||[]).find(s=>String(s.id)===String(id))}
function supplierByName(name){const k=SK(name);if(!k)return null;return (db.suppliers||[]).find(s=>SK(s.name)===k)||null}
function payLabel(p){const r=readPayable(p);return [r.supplier,r.doc].filter(Boolean).join(' • ')||String(p.title||p.id)}

/* ------------------------------------------- campo de beneficiário */
// mountSupplierPicker(host, {value:{id,name}, onSelect})
function mountSupplierPicker(host,opts={}){
  let selected=opts.value?.id?supplierById(opts.value.id)||null:null;
  if(!selected&&opts.value?.name)selected=supplierByName(opts.value.name);
  const freeName=selected?'':String(opts.value?.name||'');
  host.innerHTML=`<label class="field">Fornecedor / beneficiário *<div class="ni1411-sup"><input class="ni1411-sup-input" autocomplete="off" placeholder="Digite as primeiras letras ou o CNPJ" value="${E(selected?.name||freeName)}"><div class="ni1411-sup-list" hidden></div></div></label><div class="ni1411-sup-card" hidden></div><div class="ni1411-quick" hidden></div>`;
  const input=host.querySelector('.ni1411-sup-input'),list=host.querySelector('.ni1411-sup-list'),card=host.querySelector('.ni1411-sup-card'),quick=host.querySelector('.ni1411-quick');
  let items=[],active=-1;
  const showCard=()=>{
    if(!selected){card.hidden=true;return}
    const lines=[selected.cnpj?'CNPJ '+E(selected.cnpj):'',selected.address?E(selected.address):'',selected.contactInfo?E(selected.contactInfo):'',selected.pixKey?'PIX: '+E(selected.pixKey):''].filter(Boolean);
    card.innerHTML=`<strong>${E(selected.name)}</strong>${lines.length?'<br>'+lines.join('<br>'):'<br><span class="muted">Sem CNPJ/endereço no cadastro. <a href="#" data-complete>Completar cadastro</a></span>'}`;
    card.hidden=false;
    card.querySelector('[data-complete]')?.addEventListener('click',e=>{e.preventDefault();openQuick(selected.name,selected)});
  };
  const pick=s=>{selected=s;input.value=s?.name||'';list.hidden=true;quick.hidden=true;showCard();opts.onSelect?.(s)};
  const render=()=>{
    const q=K(input.value),qd=onlyDigits(input.value);
    const all=db.suppliers||[];
    items=q?all.filter(s=>K(s.name).includes(q)||(qd.length>=4&&onlyDigits(s.cnpj).includes(qd))):all.slice();
    items.sort((a,b)=>{const as=K(a.name).startsWith(q)?0:1,bs=K(b.name).startsWith(q)?0:1;return as-bs||K(a.name).localeCompare(K(b.name))});
    items=items.slice(0,12);
    const exact=items.some(s=>SK(s.name)===SK(input.value));
    let html=items.map((s,i)=>`<div class="ni1411-sup-item${i===active?' active':''}" data-i="${i}">${E(s.name)}${s.cnpj?`<small>CNPJ ${E(s.cnpj)}</small>`:''}</div>`).join('');
    if(input.value.trim()&&!exact)html+=`<div class="ni1411-sup-item new${active===items.length?' active':''}" data-new="1">+ Cadastrar “${E(input.value.trim())}” como novo beneficiário</div>`;
    if(!html)html='<div class="ni1411-sup-item muted">Nenhum fornecedor cadastrado ainda. Digite o nome.</div>';
    list.innerHTML=html;list.hidden=false;
    list.querySelectorAll('[data-i]').forEach(el=>el.onmousedown=e=>{e.preventDefault();pick(items[Number(el.dataset.i)])});
    list.querySelector('[data-new]')?.addEventListener('mousedown',e=>{e.preventDefault();openQuick(input.value.trim())});
  };
  input.addEventListener('input',()=>{selected=null;card.hidden=true;active=-1;opts.onSelect?.(null);render()});
  input.addEventListener('focus',render);
  input.addEventListener('blur',()=>setTimeout(()=>{list.hidden=true},150));
  input.addEventListener('keydown',e=>{
    const max=items.length+(list.querySelector('[data-new]')?1:0)-1;
    if(e.key==='ArrowDown'){e.preventDefault();active=Math.min(max,active+1);render()}
    else if(e.key==='ArrowUp'){e.preventDefault();active=Math.max(0,active-1);render()}
    else if(e.key==='Enter'){e.preventDefault();if(active>=0&&active<items.length)pick(items[active]);else if(active===items.length&&input.value.trim())openQuick(input.value.trim());else if(items.length===1)pick(items[0])}
    else if(e.key==='Escape'){list.hidden=true}
  });
  function openQuick(name,existing=null){
    list.hidden=true;
    quick.innerHTML=`<strong>${existing?'Completar cadastro':'Novo beneficiário'}</strong> <span class="muted">— só a razão social é obrigatória</span>
      <div class="grid two" style="margin-top:8px">
        <label class="field">Razão social / nome *<input data-q="name" value="${E(existing?.name||name)}"></label>
        <label class="field">CNPJ / CPF<input data-q="cnpj" value="${E(existing?.cnpj||'')}"></label>
        <label class="field" style="grid-column:1/-1">Endereço<input data-q="address" value="${E(existing?.address||'')}" placeholder="Rua, número, bairro, cidade/UF"></label>
        <label class="field">Telefone / e-mail<input data-q="contactInfo" value="${E(existing?.contactInfo||'')}"></label>
        <label class="field">Chave PIX<input data-q="pixKey" value="${E(existing?.pixKey||'')}"></label>
      </div>
      <div class="actions" style="margin-top:8px"><button type="button" class="btn primary" data-q-save>SALVAR BENEFICIÁRIO</button><button type="button" class="btn ghost" data-q-cancel>Cancelar</button></div>`;
    quick.hidden=false;
    const val=k=>quick.querySelector(`[data-q="${k}"]`).value.trim();
    quick.querySelector('[data-q-cancel]').onclick=()=>{keepModal();quick.hidden=true};
    quick.querySelector('[data-q-save]').onclick=()=>{
      keepModal();
      const nm=val('name');if(!nm)return alert('Informe a razão social / nome.');
      const dup=supplierByName(nm);
      if(!existing&&dup){if(confirm(`Já existe "${dup.name}" no cadastro. Usar esse?`))return pick(dup);}
      db.suppliers=db.suppliers||[];
      let s=existing;
      if(!s){s={id:uid(),name:nm,cnpj:'',contact:'',contactInfo:'',materialTypes:[],productType:'',condition:'',avgDays:0,notes:'',createdFrom:'CONTAS A PAGAR',createdAt:new Date().toISOString()};db.suppliers.unshift(s)}
      Object.assign(s,{name:nm,cnpj:val('cnpj'),address:val('address'),contactInfo:val('contactInfo'),pixKey:val('pixKey')});
      try{audit('FINANCEIRO',existing?'CADASTRO BENEFICIARIO ATUALIZADO':'NOVO BENEFICIARIO',s.name,'Pelo Contas a Pagar')}catch(_){}
      queueSave();pick(s);
    };
    quick.querySelector('[data-q="name"]').focus();
  }
  if(selected)showCard();
  return{
    get:()=>selected?{id:selected.id,name:selected.name}:(input.value.trim()?{id:'',name:input.value.trim()}:null),
    focus:()=>input.focus()
  };
}

/* ---------------------------------------------------- duplicidade */
function findDuplicates(rows,supplierName,ignoreId){
  const sk=SK(supplierName),hits=[];
  const seen=new Map();
  rows.forEach((r,i)=>{
    const doc=K(r.doc);if(!doc)return;
    const key=doc+'|'+cents(r.value);
    if(seen.has(key))hits.push(`Linha ${i+1} repete a linha ${seen.get(key)+1} (${r.doc}, ${BR(r.value)})`);else seen.set(key,i);
    const ex=(db.payables||[]).find(p=>String(p.id)!==String(ignoreId||'')&&K(readPayable(p).doc)===doc&&cents(p.value)===cents(r.value)&&SK(readPayable(p).supplier)===sk);
    if(ex)hits.push(`${r.doc} • ${BR(r.value)} já existe (vencimento ${fmtDate(ex.dueDate)}, ${payableStatus(ex)})`);
  });
  return hits;
}

/* ------------------------------------------------------- anexos R2 */
async function attApi(path,opts={}){
  const res=await fetch('/api/payable-attachments?'+path,{...opts,headers:{Authorization:'Bearer '+token,...(opts.headers||{})}});
  const ct=res.headers.get('content-type')||'';
  if(!ct.includes('application/json')){if(res.ok)return res;throw Error('Falha no anexo (HTTP '+res.status+')')}
  const d=await res.json();if(!res.ok)throw Error(d.error||'Falha no anexo');return d;
}
async function uploadAttachment(p,file){
  const form=new FormData();form.append('payableId',String(p.id));form.append('file',file);
  const r=await attApi('action=upload',{method:'POST',body:form});
  p.attachments=Array.isArray(p.attachments)?p.attachments:[];
  p.attachments.push({id:r.id,name:r.name});
  return r;
}
async function openAttachment(id,name){
  try{const res=await fetch('/api/payable-attachments?action=view&id='+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token}});
    if(!res.ok)throw Error('Não foi possível abrir o anexo');
    const blob=await res.blob(),url=URL.createObjectURL(blob);
    const w=window.open(url,'_blank');if(!w){const a=document.createElement('a');a.href=url;a.download=name||'anexo';a.click()}
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){alert(e.message)}
}
function attachmentsModal(p){
  const list=(p.attachments||[]);
  openModal(`<h2>Anexos • ${E(payLabel(p))}</h2>${list.length?`<table class="ni1411-paytable"><tbody>${list.map(a=>`<tr><td>📎 ${E(a.name)}</td><td style="text-align:right"><button class="btn secondary" data-att-open="${E(a.id)}">ABRIR</button> ${isGestor()?`<button class="btn danger" data-att-del="${E(a.id)}">EXCLUIR</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Nenhum anexo.</p>'}
  <label class="field" style="margin-top:12px">Adicionar boleto / NF (PDF ou imagem, até 15 MB)<input type="file" id="ni1411AttFile" accept=".pdf,.jpg,.jpeg,.png,.webp,.xml"></label>
  <button class="btn primary" id="ni1411AttSend" style="margin-top:8px">ENVIAR ANEXO</button>`);
  g('modalBody').querySelectorAll('[data-att-open]').forEach(b=>b.onclick=()=>{keepModal();const a=list.find(x=>x.id===b.dataset.attOpen);openAttachment(a.id,a.name)});
  g('modalBody').querySelectorAll('[data-att-del]').forEach(b=>b.onclick=async()=>{keepModal();if(!confirm('Excluir este anexo? Ele vai para a lixeira de anexos.'))return;
    try{await attApi('action=delete&id='+encodeURIComponent(b.dataset.attDel),{method:'DELETE'});p.attachments=list.filter(x=>x.id!==b.dataset.attDel);queueSave();renderPayables();attachmentsModal(p)}catch(e){alert(e.message)}});
  g('ni1411AttSend').onclick=async()=>{keepModal();const f=g('ni1411AttFile').files[0];if(!f)return alert('Escolha o arquivo.');const btn=g('ni1411AttSend');btn.disabled=true;
    try{await uploadAttachment(p,f);queueSave();renderPayables();attachmentsModal(p)}catch(e){alert(e.message);btn.disabled=false}};
}

/* ------------------------------------------- NOVO LANÇAMENTO (lote) */
function launchModal(){
  openModal(`<h2>Novo lançamento</h2>
  <div id="ni1411Sup"></div>
  <label style="display:flex;gap:8px;align-items:center;margin:10px 0;font-size:13px;font-weight:700;color:#8a4a00"><input type="checkbox" id="ni1411Personal"> Conta pessoal</label>
  <h3 style="margin:14px 0 4px">Títulos</h3>
  <table class="ni1411-rows"><thead><tr><th style="width:20%">Nº documento</th><th style="width:15%">Valor (R$) *</th><th style="width:17%">Vencimento *</th><th>Observação / referência</th><th style="width:40px"></th></tr></thead><tbody id="ni1411Rows"></tbody></table>
  <div class="ni1411-total"><button type="button" class="btn secondary" id="ni1411AddRow">+ ADICIONAR TÍTULO</button><span id="ni1411Sum"></span></div>
  <p class="muted">Obrigatórios: fornecedor, valor e vencimento. Linha digitável/PIX e anexo são opcionais (clique em “mais” na linha).</p>
  <div class="actions" style="justify-content:flex-end"><button type="button" class="btn primary" id="ni1411Done">CONCLUIR</button></div>`);
  g('modal').querySelector('.modal')?.classList.add('ni1411-wide');
  const picker=mountSupplierPicker(g('ni1411Sup'),{});
  const tbody=g('ni1411Rows');
  const rows=[];
  const sum=()=>{const t=rows.reduce((a,r)=>a+(Number(r.el.querySelector('[data-f=value]').value)||0),0);g('ni1411Sum').innerHTML=`<b>${rows.length} título(s)</b> · Total <b>${BR(t)}</b>`};
  const addRow=(from)=>{
    const tr=document.createElement('tr'),extra=document.createElement('tr');extra.className='extra';extra.hidden=true;
    let due='';if(from){const v=from.el.querySelector('[data-f=due]').value;if(v){const d=new Date(v+'T12:00:00');d.setDate(d.getDate()+30);due=d.toLocaleDateString('en-CA')}}
    const obs=from?from.el.querySelector('[data-f=notes]').value:'';
    tr.innerHTML=`<td><input data-f="doc" placeholder="Ex.: 1460/1"></td><td><input data-f="value" class="req" type="number" min="0.01" step="0.01" required></td><td><input data-f="due" class="req" type="date" required value="${due}"></td><td><input data-f="notes" value="${E(obs)}" placeholder="Ex.: NF 1460"></td><td style="white-space:nowrap"><button type="button" class="btn ghost" data-more title="Linha digitável / PIX e anexo">mais</button> <button type="button" class="btn danger" data-del title="Remover linha">🗑</button></td>`;
    extra.innerHTML=`<td colspan="3"><input data-f="barcode" placeholder="Linha digitável do boleto ou PIX copia e cola (opcional)"></td><td colspan="2"><input data-f="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.xml" title="Anexar boleto/NF (opcional)"></td>`;
    tbody.append(tr,extra);
    const r={el:tr,extra};rows.push(r);
    tr.querySelector('[data-more]').onclick=()=>{keepModal();extra.hidden=!extra.hidden};
    tr.querySelector('[data-del]').onclick=()=>{keepModal();if(rows.length===1)return;rows.splice(rows.indexOf(r),1);tr.remove();extra.remove();sum()};
    tr.querySelector('[data-f=value]').oninput=sum;
    sum();
    return r;
  };
  addRow();
  g('ni1411AddRow').onclick=()=>{keepModal();const r=addRow(rows[rows.length-1]);r.el.querySelector('[data-f=doc]').focus()};
  g('ni1411Done').onclick=async()=>{
    keepModal();
    const sup=picker.get();
    if(!sup||!sup.name)return alert('Selecione o fornecedor / beneficiário.');
    let supplier=sup.id?supplierById(sup.id):supplierByName(sup.name);
    if(!supplier){
      if(!confirm(`"${sup.name}" não está cadastrado. Cadastrar agora como beneficiário (só com o nome) e continuar?`))return;
      supplier={id:uid(),name:sup.name,cnpj:'',contact:'',contactInfo:'',materialTypes:[],productType:'',condition:'',avgDays:0,notes:'',createdFrom:'CONTAS A PAGAR',createdAt:new Date().toISOString()};
      db.suppliers=db.suppliers||[];db.suppliers.unshift(supplier);
    }
    let bad=false;
    const data=rows.map(r=>{
      const v=f=>r.el.querySelector(`[data-f=${f}]`)?.value??r.extra.querySelector(`[data-f=${f}]`)?.value??'';
      const value=Number(v('value')),due=v('due'),ok=value>0&&Number.isFinite(value)&&Math.abs(value*100-Math.round(value*100))<1e-6&&!!due;
      r.el.classList.toggle('err',!ok);r.el.querySelector('[data-f=value]').classList.toggle('bad',!(value>0));r.el.querySelector('[data-f=due]').classList.toggle('bad',!due);
      if(!ok)bad=true;
      return{doc:v('doc').trim(),value,due,notes:v('notes').trim(),barcode:r.extra.querySelector('[data-f=barcode]').value.trim(),file:r.extra.querySelector('[data-f=file]').files[0]||null};
    });
    if(bad)return alert('Confira as linhas marcadas em vermelho: valor e vencimento são obrigatórios.');
    if(!cloudLoaded||cloudLocked)return alert('Banco não sincronizado. Recarregue e tente novamente.');
    const dups=findDuplicates(data,supplier.name);
    if(dups.length&&!confirm('Possível título duplicado:\n\n• '+dups.join('\n• ')+'\n\nLançar mesmo assim?'))return;
    const personal=g('ni1411Personal').checked,batchId=uid(),now=new Date().toISOString(),created=[];
    data.forEach((d,i)=>{
      const p={id:uid(),title:d.doc||supplier.name,documentNumber:d.doc,definition:supplier.name,supplierId:supplier.id,supplierName:supplier.name,quoteNumber:'',dueDate:d.due,value:Number(d.value.toFixed(2)),paidValue:0,paidDate:'',notes:d.notes,barcode:d.barcode,personal,batchId,installment:data.length>1?`${i+1}/${data.length}`:'',createdAt:now,createdBy:currentUsername(),attachments:[]};
      created.push({p,file:d.file});
    });
    db.payables=db.payables||[];
    for(let i=created.length-1;i>=0;i--)db.payables.unshift(created[i].p);
    try{audit('FINANCEIRO','LANÇAMENTO CONTAS A PAGAR',supplier.name,`${created.length} título(s) • ${BR(created.reduce((a,x)=>a+x.p.value,0))}${personal?' • PESSOAL':''}`)}catch(_){}
    queueSave();
    const withFile=created.filter(x=>x.file);
    if(withFile.length){
      const btn=g('ni1411Done');btn.disabled=true;btn.textContent='ENVIANDO ANEXOS...';
      const fails=[];
      for(const x of withFile){try{await uploadAttachment(x.p,x.file)}catch(e){fails.push((x.p.documentNumber||x.p.title)+': '+e.message)}}
      queueSave();
      if(fails.length)alert('Os títulos foram salvos, mas alguns anexos não subiram:\n'+fails.join('\n')+'\n\nVocê pode anexar depois pelo 📎 na lista.');
    }
    modalClosingByAction=true;closeModal(true);renderPayables();
  };
  setTimeout(()=>picker.focus(),50);
}

/* ------------------------------------------------- EDITAR TÍTULO */
function editModal(p){
  const r=readPayable(p),paid=payableStatus(p)==='PAGO';
  openModal(`<h2>Editar título</h2>
  <div id="ni1411Sup"></div>
  <div class="grid two" style="margin-top:10px">
    <label class="field">Nº do documento<input id="apDoc" value="${E(r.doc)}"></label>
    <label class="field">Vencimento *<input id="apDue" type="date" value="${E(p.dueDate||'')}"></label>
    <label class="field">Valor (R$) *<input id="apValue" type="number" min="0.01" step="0.01" value="${Number(p.value||0)}"></label>
    <label class="field">Referência<input id="apQuote" value="${E(p.quoteNumber||p.purchaseOrder||'')}"></label>
    <label class="field">Valor pago<input readonly value="${E(BR(p.paidValue))}"></label>
    <label class="field">Data pagamento<input readonly value="${E(p.paidDate?fmtDate(p.paidDate):'-')}"></label>
    <label class="field" style="grid-column:1/-1">Observação / referência<textarea id="apNotes" rows="2">${E(p.notes||'')}</textarea></label>
    <label class="field" style="grid-column:1/-1">Linha digitável / PIX copia e cola (opcional)<input id="apBarcode" value="${E(p.barcode||'')}"></label>
    <label class="field" style="grid-column:1/-1">Justificativa para alteração do valor (obrigatória só se mudar o valor)<textarea id="apValueReason" rows="2"></textarea></label>
  </div>
  <label style="display:flex;gap:8px;align-items:center;margin:10px 0;font-size:13px;font-weight:700;color:#8a4a00"><input type="checkbox" id="apPersonal" ${p.personal?'checked':''}> Conta pessoal</label>
  <p class="muted">Pagamentos realizados não são editáveis aqui. ${paid?'Este título já está pago.':''}</p>
  <div class="actions"><button id="apSave" class="btn primary">SALVAR</button><button id="apAtt" class="btn secondary" type="button">📎 ANEXOS (${(p.attachments||[]).length})</button></div>`);
  const picker=mountSupplierPicker(g('ni1411Sup'),{value:{id:p.supplierId,name:r.supplier}});
  g('apAtt').onclick=()=>{keepModal();attachmentsModal(p)};
  g('apSave').onclick=()=>{
    const sup=picker.get();if(!sup||!sup.name)return alert('Selecione o fornecedor / beneficiário.');
    const raw=g('apValue').value,newValue=Number(raw),due=g('apDue').value;
    if(!raw||!Number.isFinite(newValue)||newValue<=0||Math.abs(newValue*100-Math.round(newValue*100))>0.0001)return alert('Informe um valor válido com até duas casas decimais.');
    if(!due)return alert('Informe o vencimento.');
    const modified=niMoneyCents(newValue)!==niMoneyCents(p.value||0);
    if(modified&&!isGestor())return alert('Somente um gestor pode alterar o valor da conta.');
    if(niMoneyCents(newValue)<niMoneyCents(p.paidValue||0))return alert('O novo valor não pode ser menor que o montante já pago.');
    const reason=g('apValueReason').value.trim();
    if(modified&&reason.length<5)return alert('Digite a justificativa da alteração do valor (pelo menos 5 caracteres).');
    if(!cloudLoaded||cloudLocked)return alert('Banco não sincronizado. Recarregue e tente novamente.');
    let supplier=sup.id?supplierById(sup.id):supplierByName(sup.name);
    if(!supplier){supplier={id:uid(),name:sup.name,cnpj:'',contact:'',contactInfo:'',materialTypes:[],productType:'',condition:'',avgDays:0,notes:'',createdFrom:'CONTAS A PAGAR',createdAt:new Date().toISOString()};db.suppliers=db.suppliers||[];db.suppliers.unshift(supplier)}
    const doc=g('apDoc').value.trim();
    const dups=findDuplicates([{doc,value:newValue}],supplier.name,p.id);
    if(dups.length&&!confirm('Possível título duplicado:\n\n• '+dups.join('\n• ')+'\n\nSalvar mesmo assim?'))return keepModal();
    if(!p.legacy&&!p.supplierName&&!isSystemPayable(p))p.legacy={title:p.title||'',documentNumber:p.documentNumber||'',definition:p.definition||''};
    const oldValue=Number(p.value||0);
    if(isSystemPayable(p)){p.notes=g('apNotes').value.trim()}
    else Object.assign(p,{supplierId:supplier.id,supplierName:supplier.name,definition:supplier.name,documentNumber:doc,title:doc||supplier.name,notes:g('apNotes').value.trim()});
    Object.assign(p,{dueDate:due,quoteNumber:g('apQuote').value.trim(),barcode:g('apBarcode').value.trim(),personal:g('apPersonal').checked,value:Number(newValue.toFixed(2)),updatedAt:new Date().toISOString()});
    if(modified)niRecordPayableValueChange(p,oldValue,p.value,reason,'EDITAR TÍTULO');
    queueSave();closeModal();renderPayables();
  };
}
openPayable=function(p=null){return p?editModal(p):launchModal()};

/* ------------------------------------------- LISTA DE CONTAS A PAGAR */
function ensureToolbar(){
  const view=g('view-payables');if(!view)return;
  const th=view.querySelector('thead tr');
  if(th&&!th.dataset.ni1411){th.dataset.ni1411='1';const c=th.children;c[0].textContent='Fornecedor / documento';c[1].textContent='Observação';c[2].textContent='Referência'}
  const search=g('paySearch');if(search)search.placeholder='Buscar fornecedor, nº documento, observação';
  if(!g('payKind')){
    const status=g('payStatus')?.closest('label');
    if(status){const l=document.createElement('label');l.className='field ni1411-filter';l.innerHTML='Tipo<select id="payKind"><option value="">TODAS</option><option value="EMPRESA">EMPRESA</option><option value="PESSOAL">PESSOAIS</option></select>';status.after(l);g('payKind').onchange=()=>renderPayables()}
  }
  const clear=g('clearPayFilters');if(clear&&!clear.dataset.ni1411){clear.dataset.ni1411='1';clear.addEventListener('click',()=>{if(g('payKind'))g('payKind').value='';setTimeout(renderPayables,0)})}
  if(!g('ni1411SelBar')){
    const wrap=view.querySelector('.table-wrap');
    const bar=document.createElement('div');bar.id='ni1411SelBar';
    bar.innerHTML=`<span class="grow" id="ni1411SelInfo"></span><button class="btn secondary" type="button" id="ni1411SelPay">PAGAR SELECIONADOS</button><button class="btn ni1411-orange" type="button" id="ni1411SelPersonal">DEFINIR COMO CONTAS PESSOAIS</button><button class="btn ghost" type="button" id="ni1411SelCompany">VOLTAR PARA EMPRESA</button><button class="btn ghost" type="button" id="ni1411SelClear">Limpar seleção</button>`;
    wrap?.before(bar);
    g('ni1411SelPay').onclick=()=>window.ni144PaySelected();
    g('ni1411SelPersonal').onclick=()=>setPersonal(true);
    g('ni1411SelCompany').onclick=()=>setPersonal(false);
    g('ni1411SelClear').onclick=()=>{document.querySelectorAll('.ni144-pay-check:checked').forEach(x=>x.checked=false);updateSelBar()};
    g('payablesTable')?.addEventListener('change',e=>{if(e.target.classList?.contains('ni144-pay-check'))updateSelBar()});
  }
  if(isGestor()&&!g('ni1411Organize')){
    const actions=view.querySelector('.topbar .actions');
    const b=document.createElement('button');b.id='ni1411Organize';b.className='btn ghost';b.textContent='Organizar títulos antigos';b.onclick=organizeLegacy;
    actions?.prepend(b);
  }
}
function selectedPayables(){return [...document.querySelectorAll('.ni144-pay-check:checked')].map(x=>(db.payables||[]).find(p=>String(p.id)===x.value)).filter(Boolean)}
function updateSelBar(){
  const bar=g('ni1411SelBar');if(!bar)return;
  const sel=selectedPayables();
  bar.classList.toggle('show',sel.length>0);
  if(!sel.length)return;
  const open=sel.reduce((a,p)=>a+Math.max(0,Number(p.value||0)-Number(p.paidValue||0)),0);
  const pers=sel.filter(p=>p.personal).length;
  g('ni1411SelInfo').innerHTML=`<b>${sel.length}</b> selecionado(s) · em aberto <b>${BR(open)}</b>${pers?` · ${pers} pessoal(is)`:''}`;
  g('ni1411SelPersonal').textContent=`DEFINIR ${sel.length>1?sel.length+' ':''}COMO CONTAS PESSOAIS`;
  g('ni1411SelPersonal').hidden=sel.every(p=>p.personal);
  g('ni1411SelCompany').hidden=!pers;
}
function setPersonal(flag){
  const sel=selectedPayables();if(!sel.length)return;
  if(!cloudLoaded||cloudLocked)return alert('Banco não sincronizado. Recarregue e tente novamente.');
  const change=sel.filter(p=>!!p.personal!==flag);if(!change.length)return;
  change.forEach(p=>{p.personal=flag;p.personalChangedAt=new Date().toISOString();p.personalChangedBy=currentUsername()});
  try{audit('FINANCEIRO',flag?'TITULOS DEFINIDOS COMO PESSOAIS':'TITULOS VOLTARAM PARA EMPRESA',change.map(payLabel).slice(0,5).join(' | '),`${change.length} título(s)`)}catch(_){}
  queueSave();
  document.querySelectorAll('.ni144-pay-check:checked').forEach(x=>x.checked=false);
  renderPayables();
}

renderPayables=function(){
  const tb=g('payablesTable');if(!tb)return;
  ensureToolbar();
  const selected=new Set([...tb.querySelectorAll('.ni144-pay-check:checked')].map(el=>el.value));
  const f=g('payFrom')?.value||'',t=g('payTo')?.value||'',st=g('payStatus')?.value||'',kind=g('payKind')?.value||'';
  const all=db.payables||[];
  const words=K(g('paySearch')?.value||'').split(' ').filter(Boolean);
  const hay=p=>{const r=readPayable(p);return K([r.supplier,r.doc,p.title,p.documentNumber,p.definition,p.quoteNumber,p.purchaseOrder,p.notes,p.barcode,p.installment].join(' '))};
  const list=all.filter(p=>(!f||p.dueDate>=f)&&(!t||p.dueDate<=t)&&(!st||payableStatus(p)===st)&&(!kind||(kind==='PESSOAL'?!!p.personal:!p.personal))&&(!words.length||(h=>words.every(w=>h.includes(w)))(hay(p))));
  const now=today();const future=new Date(now+'T12:00:00');future.setDate(future.getDate()+7);
  const weekLimit=[future.getFullYear(),String(future.getMonth()+1).padStart(2,'0'),String(future.getDate()).padStart(2,'0')].join('-');
  const groups={late:[],today:[],week:[],later:[],paid:[]};
  list.forEach(p=>groups[niPayableGroupOf(p,now,weekLimit)].push(p));
  Object.values(groups).forEach(rows=>rows.sort((a,b)=>String(a.dueDate||'9999-12-31').localeCompare(String(b.dueDate||'9999-12-31'))||K(readPayable(a).supplier).localeCompare(K(readPayable(b).supplier))));
  const defs=[['late','EM ATRASO','Vencidos e ainda não quitados'],['today','VENCEM HOJE','Títulos com vencimento nesta data'],['week','PRÓXIMOS 7 DIAS','De amanhã até os próximos sete dias'],['later','APÓS 7 DIAS','Vencimentos futuros após sete dias (ou sem data)'],['paid','PAGOS','Títulos quitados']];
  tb.innerHTML='';
  for(const [key,label,subtitle] of defs){
    const rows=groups[key];if(!rows.length)continue;
    const pending=rows.reduce((a,p)=>a+Math.max(0,Number(p.value||0)-Number(p.paidValue||0)),0),total=rows.reduce((a,p)=>a+Number(p.value||0),0);
    const header=document.createElement('tr');header.className='ni-pay-group-heading ni-pay-group-'+key;
    header.innerHTML=`<td colspan="9"><div class="ni-pay-group-top"><div class="ni-pay-group-summary"><strong>${label} · ${rows.length} título(s)</strong><span>${subtitle} · ${key==='paid'?'Valor pago: '+BR(total):'Saldo a pagar: '+BR(pending)}</span></div><button type="button" class="btn secondary ni-pay-toggle" data-payable-toggle="${key}" aria-expanded="${niPayableGroupVisibility[key]}">${niPayableGroupVisibility[key]?'Ocultar':'Exibir'}</button></div></td>`;
    header.querySelector('button').addEventListener('click',()=>niTogglePayableGroup(key));
    tb.appendChild(header);
    for(const p of rows){
      const status=payableStatus(p),r=readPayable(p),tr=document.createElement('tr');
      tr.dataset.payableGroup=key;tr.dataset.payableId=String(p.id);tr.hidden=!niPayableGroupVisibility[key];
      tr.className='ni-pay-item ni-pay-item-'+key+(p.personal?' ni1411-personal':'')+(p.personal&&status==='PAGO'?' ni1411-paid':'');
      const docLine=[r.doc,p.installment&&!String(r.doc).includes(p.installment)?'parc. '+p.installment:''].filter(Boolean).join(' · ');
      const att=(p.attachments||[]).length;
      const icons=[p.barcode?`<button type="button" class="ni1411-ic" data-copy="${E(p.id)}" title="Copiar linha digitável / PIX">📋 Copiar</button>`:'',att?`<button type="button" class="ni1411-ic" data-att="${E(p.id)}" title="Ver anexos">📎 ${att}</button>`:''].join('');
      tr.innerHTML=`<td><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" class="ni144-pay-check" value="${E(p.id)}" aria-label="Selecionar título" ${selected.has(String(p.id))?'checked':''}><span><span class="ni1411-sup-name">${E(r.supplier||'-')}</span>${docLine?`<span class="ni1411-doc">${E(docLine)}</span>`:''}${p.personal?'<span class="ni1411-tag">PESSOAL</span>':''}${icons?`<span class="ni1411-icons">${icons}</span>`:''}</span></label></td><td><div class="ni1411-notes" title="${E(p.notes||'')}">${p.notes?E(String(p.notes).length>120?String(p.notes).slice(0,120)+'…':p.notes):'-'}</div></td><td>${E(p.quoteNumber||p.purchaseOrder||'-')}</td><td>${fmtDate(p.dueDate)}</td><td>${money(p.value)}</td><td>${money(p.paidValue)}</td><td>${fmtDate(p.paidDate)}</td><td><span class="badge ${status==='PAGO'?'ok':status==='EM ATRASO'?'danger':'warn'}">${status}</span></td><td><button class="btn ghost" data-payable-value="${E(p.id)}">Editar valor da conta</button> <button class="btn ghost" data-payable-edit="${E(p.id)}">Editar</button> <button class="btn ghost" data-att="${E(p.id)}" title="Anexos">📎</button> <button class="btn danger" data-payable-del="${E(p.id)}">Excluir</button></td>`;
      tb.appendChild(tr);
    }
  }
  if(!list.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="9" style="padding:24px;text-align:center">Nenhum título encontrado nos filtros.</td>';tb.appendChild(tr)}
  const sum=x=>x.reduce((a,p)=>a+Number(p.value||0),0),paid=x=>x.reduce((a,p)=>a+Number(p.paidValue||0),0),pend=x=>x.reduce((a,p)=>a+Math.max(0,Number(p.value||0)-Number(p.paidValue||0)),0),late=x=>pend(x.filter(p=>payableStatus(p)==='EM ATRASO'));
  const kpis=[['Total geral',BR(sum(all))],['Total filtrado',BR(sum(list))],['Pago no filtro',BR(paid(list))],['A pagar no filtro',BR(pend(list))],['Em atraso',BR(late(list))]];
  const persOpen=pend(list.filter(p=>p.personal));if(list.some(p=>p.personal))kpis.push(['Pessoais a pagar (no filtro)',BR(persOpen)]);
  if(g('payableSummary'))g('payableSummary').innerHTML=kpis.map((x,i)=>`<div class="kpi"${i===5?' style="border-color:#f6c79a;background:#fff6ec"':''}><span>${x[0]}</span><strong${i===5?' style="color:#c86a10"':''}>${x[1]}</strong></div>`).join('');
  const find=id=>(db.payables||[]).find(x=>String(x.id)===id);
  tb.querySelectorAll('[data-payable-value]').forEach(b=>b.onclick=()=>niEditPayableValue(find(b.dataset.payableValue)));
  tb.querySelectorAll('[data-payable-edit]').forEach(b=>b.onclick=()=>openPayable(find(b.dataset.payableEdit)));
  tb.querySelectorAll('[data-att]').forEach(b=>b.onclick=e=>{e.preventDefault();attachmentsModal(find(b.dataset.att))});
  tb.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async e=>{e.preventDefault();const p=find(b.dataset.copy);try{await navigator.clipboard.writeText(p.barcode);const o=b.textContent;b.textContent='✔ Copiado';setTimeout(()=>b.textContent=o,1500)}catch(_){prompt('Copie o código:',p.barcode)}});
  tb.querySelectorAll('[data-payable-del]').forEach(b=>b.onclick=()=>{const p=find(b.dataset.payableDel);if(confirm(`Excluir este título definitivamente?\n\n${payLabel(p)} • ${BR(p?.value)}`)){db.payables=db.payables.filter(x=>String(x.id)!==b.dataset.payableDel);try{audit('FINANCEIRO','TITULO EXCLUIDO',payLabel(p),BR(p?.value))}catch(_){}queueSave();renderPayables()}});
  updateSelBar();
};

/* ------------------------------------- ORGANIZAR TÍTULOS ANTIGOS */
function organizeLegacy(){
  if(!isGestor())return;
  const todo=(db.payables||[]).filter(p=>!p.supplierName&&!isSystemPayable(p));
  if(!todo.length)return alert('Todos os títulos já estão organizados.');
  const plan=todo.map(p=>{const r=readPayable(p),s=supplierByName(r.supplier);return{p,r,s}});
  const newNames=[...new Map(plan.filter(x=>!x.s&&x.r.supplier).map(x=>[SK(x.r.supplier),x.r.supplier])).values()];
  openModal(`<h2>Organizar títulos antigos</h2>
  <p>O sistema separou o <b>fornecedor</b> e o <b>nº do documento</b> de ${plan.length} título(s) antigo(s). Confira antes de aplicar. Valores, vencimentos e pagamentos <b>não</b> são alterados, e o texto original fica guardado no título.</p>
  ${newNames.length?`<p class="notice">${newNames.length} fornecedor(es) ainda não cadastrado(s) serão criados com o nome: ${newNames.map(E).join(', ')}</p>`:''}
  <div style="max-height:45vh;overflow:auto;margin-top:10px"><table class="ni1411-paytable"><thead><tr><th>Hoje (título / definição)</th><th>Fornecedor</th><th>Nº documento</th><th>Valor</th></tr></thead><tbody>${plan.map(x=>`<tr><td>${E(x.p.title||x.p.documentNumber||'-')}<br><small class="muted">${E(x.p.definition||'-')}</small></td><td><b>${E(x.s?.name||x.r.supplier||'-')}</b>${x.s?'':' <small class="muted">(novo)</small>'}</td><td>${E(x.r.doc||'-')}</td><td>${BR(x.p.value)}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted">Se algum ficar errado, depois é só abrir o título em Editar e corrigir.</p>
  <button class="btn primary" id="ni1411OrgApply">APLICAR</button>`);
  g('modal').querySelector('.modal')?.classList.add('ni1411-wide');
  g('ni1411OrgApply').onclick=()=>{
    if(!cloudLoaded||cloudLocked)return alert('Banco não sincronizado. Recarregue e tente novamente.');
    db.suppliers=db.suppliers||[];
    let created=0;
    for(const x of plan){
      if(!x.r.supplier)continue;
      let s=x.s||supplierByName(x.r.supplier);
      if(!s){s={id:uid(),name:x.r.supplier,cnpj:'',contact:'',contactInfo:'',materialTypes:[],productType:'',condition:'',avgDays:0,notes:'',createdFrom:'ORGANIZAÇÃO CONTAS A PAGAR',createdAt:new Date().toISOString()};db.suppliers.unshift(s);created++}
      const p=x.p;
      p.legacy={title:p.title||'',documentNumber:p.documentNumber||'',definition:p.definition||''};
      Object.assign(p,{supplierId:s.id,supplierName:s.name,documentNumber:x.r.doc,title:x.r.doc||s.name,definition:p.purchaseOrderId?p.definition:s.name});
    }
    try{audit('FINANCEIRO','ORGANIZACAO TITULOS ANTIGOS',`${plan.length} título(s)`,`${created} fornecedor(es) criados`)}catch(_){}
    queueSave();closeModal(true);renderPayables();
    alert(`Pronto: ${plan.length} título(s) organizados${created?` e ${created} fornecedor(es) cadastrados`:''}.`);
  };
}

/* ------------------------------------------------ PAGAR SELECIONADOS */
async function financeApi(path,opts={}){
  const res=await fetch('/api/'+path,{...opts,headers:{Authorization:'Bearer '+token,...(opts.headers||{})}});
  const ct=res.headers.get('content-type')||'';if(!ct.includes('application/json'))throw Error('Resposta inesperada do servidor');
  const d=await res.json();if(!res.ok)throw Error(d.error||'Erro HTTP '+res.status);return d;
}
window.ni144PaySelected=async function(){
  const selected=selectedPayables();
  if(!selected.length)return alert('Selecione pelo menos um título.');
  const open=selected.filter(p=>Math.max(0,Number(p.value||0)-Number(p.paidValue||0))>0);
  if(!open.length)return alert('Os títulos selecionados já estão pagos.');
  const pending=open.reduce((a,p)=>a+Math.max(0,Number(p.value||0)-Number(p.paidValue||0)),0);
  openModal(`<h2>Pagar ${open.length} título(s)</h2><p>Carregando contas e saldos...</p>`);
  let accounts=[];
  try{accounts=((await financeApi('finance?action=list')).accounts||[]).filter(a=>a.kind==='COMPANY')}
  catch(e){openModal(`<h2>Pagar títulos</h2><p class="notice">Não foi possível carregar as contas: ${E(e.message)}</p><button class="btn secondary" id="ni1411Retry">TENTAR DE NOVO</button>`);g('ni1411Retry').onclick=()=>{keepModal();window.ni144PaySelected()};return}
  if(!accounts.length)return openModal(`<h2>Pagar títulos</h2><p class="notice">Nenhuma conta da loja cadastrada. Cadastre em GESTÃO › Contas.</p>`);
  const last=localStorage.getItem('ni1411LastPayAccount');
  const def=accounts.find(a=>a.id===last&&a.balance>=pending)||accounts.find(a=>a.balance>=pending)||accounts[0];
  openModal(`<h2>Pagar ${open.length} título(s)</h2>
  <p>Total principal pendente: <b>${BR(pending)}</b></p>
  <label class="field">Conta de saída<select id="ni144Account">${accounts.map(a=>`<option value="${E(a.id)}" ${a.id===def.id?'selected':''}>${E(a.id)} — saldo ${E(BR(a.balance))}${a.balance<pending?' ⚠':''}</option>`).join('')}</select></label>
  <div id="ni1411Bal" class="ni1411-hint"></div>
  <label class="field" style="margin-top:10px">Data<input id="ni144Date" type="date" value="${localToday()}"></label>
  <h3>MULTAS E JUROS (SE HOUVER)</h3>
  <table class="ni1411-paytable"><thead><tr><th>Fornecedor / documento</th><th>Principal</th><th>Multa (R$)</th><th>Juros (R$)</th></tr></thead><tbody>${open.map((p,i)=>{const r=readPayable(p);return `<tr${p.personal?' style="background:#fff3e6"':''}><td><b>${E(r.supplier||'-')}</b>${r.doc?`<br><small>${E(r.doc)}</small>`:''}${p.personal?' <span class="ni1411-tag">PESSOAL</span>':''}</td><td>${BR(Math.max(0,Number(p.value||0)-Number(p.paidValue||0)))}</td><td><input data-fine="${i}" type="number" min="0" step="0.01" value="0"></td><td><input data-interest="${i}" type="number" min="0" step="0.01" value="0"></td></tr>`}).join('')}</tbody></table>
  <p id="ni144TotalPay" style="margin-top:12px"></p>
  <p class="muted">O valor original do título não será alterado. Multa e juros serão registrados separadamente no extrato.</p>
  <button class="btn primary" id="ni144Save">CONFIRMAR PAGAMENTO</button>`);
  const extras=()=>open.map((p,i)=>({p,fine:Number(document.querySelector(`[data-fine="${i}"]`).value||0),interest:Number(document.querySelector(`[data-interest="${i}"]`).value||0)}));
  const total=()=>pending+extras().reduce((a,r)=>a+r.fine+r.interest,0);
  const update=()=>{
    const tot=total(),acc=accounts.find(a=>a.id===g('ni144Account').value),after=Number(acc?.balance||0)-tot;
    g('ni144TotalPay').innerHTML='<strong>Total a debitar: '+BR(tot)+'</strong>';
    const h=g('ni1411Bal');
    if(after<-0.004){h.className='ni1411-hint warn';h.innerHTML=`⚠ Saldo insuficiente nesta conta (${BR(acc.balance)}). O sistema não deixa a conta ficar negativa: escolha outra conta ou acerte o saldo em GESTÃO › Contas.`}
    else{h.className='ni1411-hint ok';h.innerHTML=`Saldo disponível: ${BR(acc.balance)} · saldo após o pagamento: <b>${BR(after)}</b>`}
    g('ni144Save').disabled=after<-0.004;
  };
  document.querySelectorAll('[data-fine],[data-interest]').forEach(x=>x.oninput=update);
  g('ni144Account').onchange=update;update();
  g('ni144Save').onclick=async()=>{
    const btn=g('ni144Save');btn.disabled=true;
    try{
      const account=g('ni144Account').value,day=g('ni144Date').value,items=extras();
      if(!day)throw Error('Informe a data do pagamento.');
      if(items.some(x=>!Number.isFinite(x.fine)||!Number.isFinite(x.interest)||x.fine<0||x.interest<0))throw Error('Multas e juros precisam ser não negativos');
      const rows=items.map(({p,fine,interest})=>({id:String(p.id),label:payLabel(p).slice(0,170),value:Math.max(0,Number(p.value||0)-Number(p.paidValue||0)),fine,interest})).filter(x=>x.value>0);
      const response=await financeApi('finance?action=payables-batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account,date:day,items:rows})});
      if(!response.ok)throw Error('Lançamentos não confirmados');
      for(const {p,fine,interest} of items){if(Math.max(0,Number(p.value||0)-Number(p.paidValue||0))<=0)continue;p.paidValue=Number(p.value);p.paidDate=day;p.status='PAGO';p.paidAccount=account;p.lateFine=Number(p.lateFine||0)+fine;p.lateInterest=Number(p.lateInterest||0)+interest}
      try{localStorage.setItem('ni1411LastPayAccount',account)}catch(_){}
      queueSave();modalClosingByAction=true;closeModal(true);
      document.querySelectorAll('.ni144-pay-check:checked').forEach(x=>x.checked=false);
      renderPayables();
    }catch(e){alert(e.message);btn.disabled=false;keepModal()}
  };
};

/* --------------------- cadastro de fornecedor: endereço e PIX preservados */
if(typeof openSupplier==='function'){
  const prevOpenSupplier=openSupplier;
  openSupplier=function(s=null){
    prevOpenSupplier(s);
    const cnpj=g('supCnpj');if(!cnpj||g('supAddress'))return;
    const host=cnpj.closest('label');
    const a=document.createElement('label');a.className='field';a.style.gridColumn='1/-1';a.innerHTML=`Endereço<input id="supAddress" value="${E(s?.address||'')}">`;
    const px=document.createElement('label');px.className='field';px.innerHTML=`Chave PIX<input id="supPix" value="${E(s?.pixKey||'')}">`;
    host.after(a,px);
    const save=g('supSave');if(!save)return;
    const old=save.onclick;
    save.onclick=()=>{
      const name=g('supName')?.value?.trim(),address=g('supAddress').value.trim(),pixKey=g('supPix').value.trim(),keep=s?{createdFrom:s.createdFrom,createdAt:s.createdAt}:{};
      old();
      const found=(s&&supplierById(s.id))||(db.suppliers||[]).find(x=>x.name===name);
      if(found){Object.assign(found,{address,pixKey},Object.fromEntries(Object.entries(keep).filter(([,v])=>v)));queueSave()}
    };
  };
}

/* modal largo só no lançamento */
if(typeof openModal==='function'){const prevOpenModal=openModal;openModal=function(html){g('modal')?.querySelector('.modal')?.classList.remove('ni1411-wide');return prevOpenModal(html)}}

/* ------------------------------------------------- versão no rodapé */
document.querySelectorAll('.footer span').forEach(s=>{if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION)});
document.title=document.title.replace(/V[\d.]+/,VERSION);

setTimeout(()=>{try{renderPayables()}catch(e){console.warn('V14.11.0 contas a pagar',e)}},400);
})();
