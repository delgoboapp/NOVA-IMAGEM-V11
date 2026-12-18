/* =============================================================================
   Nova Imagem • V19.0.0 • ajustes do orçamento e do pedido
   1) Trilho suíço: lista só com o nome do modelo (sem SKU); o item do estoque
      é achado sozinho pelo modelo + cor. Com WAVE some o TRILHO COM ABA.
   2) Combinação produto + cor que não existe no estoque: avisa e não deixa
      adicionar o ambiente.
   3) Cortina completa com trilho simples / simples alto (ou duplo com WAVE):
      2 trilhos, 2 kits de garras e 4 tampas. A regra das garras por trilho
      continua a mesma (mínimo 2, uma a cada 60 cm).
   4) Varão / varão com comando na cortina completa: suporte duplo (2 cavas),
      2 varões e o dobro de ponteiras; a quantidade de suportes não muda.
   5) Pedido › Inserir pagamento: botão CRIAR LINK DE PAGAMENTO (Mercado Pago).
   Carregado por último: só corrige o resultado final das rotinas antigas.
   ========================================================================== */
(function(){
'use strict';
const VERSION='V19.0.0';
const $=id=>document.getElementById(id);
const F=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BR=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const SWISS='TRILHO SUÍÇO',ROD='VARÃO WAVE',CMD='VARÃO WAVE COM COMANDO POR CORDA';
const products=()=>(typeof priceProducts!=='undefined'&&Array.isArray(priceProducts)?priceProducts:[]).filter(p=>p&&Number(p.active??1)===1);
const byId=id=>id?products().find(p=>Number(p.id)===Number(id))||null:null;
const byName=(name,color)=>products().find(p=>F(p.product_name)===F(name)&&(!color||F(p.color)===F(color)))||null;
const terms=()=>db?.priceConfig?.terms||{};
function addDelta(c,delta){
  if(!c||!delta)return;
  c.base4=Number(c.base4||0)+delta;
  c.cash=Number(c.cash||0)+delta*(1-Number(terms().cashDiscountPct||0)/100);
  c.p18=Number(c.p18||0)+delta*(1+Number(terms().p18AddPct||0)/100);
}

/* ------------------------------------------------ trilho suíço: modelos */
const swissRails=()=>{try{return officialSwissRails().filter(p=>Number(p.active??1)===1)}catch(_){return []}};
const isSwissRail=p=>!!p&&swissRails().some(x=>Number(x.id)===Number(p.id));
const modelOf=p=>String(p?.product_name||'').trim();
function formModel(){return $('eModel')?.value||'COMPLETE'}
function formWave(){
  const m=formModel();
  return (m!=='LINING'&&$('eFinishPleat')?.value==='WAVE')||(m!=='FINISH'&&$('eLiningPleat')?.value==='WAVE');
}
function allowedModels(){
  const wave=formWave();
  return [...new Set(swissRails().map(modelOf).filter(Boolean))].filter(n=>!(wave&&F(n)==='TRILHO COM ABA'));
}
function colorsOf(model){return [...new Set(swissRails().filter(p=>F(modelOf(p))===F(model)).map(p=>String(p.color||'').toUpperCase()).filter(Boolean))]}
const fixIsSwiss=()=>$('eFixation')?.value===SWISS;
function resolveSwiss(model,color){
  const list=swissRails().filter(p=>F(modelOf(p))===F(model));
  return list.find(p=>F(p.color)===F(color))||null;
}

// Outras rotinas antigas gravam o ID do produto no seletor de modelos.
// Aqui o ID vira o nome do modelo (e a cor vai para o campo de cor).
let guarding=false;
function guardSelect(sel){
  if(!sel||sel.dataset.v19)return;
  sel.dataset.v19='1';
  const d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
  Object.defineProperty(sel,'value',{configurable:true,
    get(){return d.get.call(this)},
    set(v){
      if(fixIsSwiss()&&/^\d+$/.test(String(v??''))){
        const p=byId(v);
        if(p&&isSwissRail(p)){v=modelOf(p);setTimeout(()=>{const c=$('eFixColor');if(c&&[...c.options].some(o=>F(o.value)===F(p.color)))c.value=String(p.color).toUpperCase()},0)}
      }
      d.set.call(this,v);
      if(!guarding)queueNormalize();
    }});
  new MutationObserver(()=>{if(!guarding)queueNormalize()}).observe(sel,{childList:true});
}
let normTimer=null;
function queueNormalize(){clearTimeout(normTimer);normTimer=setTimeout(normalizeSwiss,40)}
function normalizeSwiss(){
  const sel=$('eRailProduct');if(!sel||!fixIsSwiss())return;
  guarding=true;
  try{
    const models=allowedModels();
    let cur=sel.value;
    if(/^\d+$/.test(cur)){const p=byId(cur);cur=p?modelOf(p):''}
    // Mantém a escolha da pessoa; se ela não vale mais (ex.: COM ABA com WAVE), vai para o padrão.
    let want=models.find(m=>F(m)===F(cur));
    if(!want){
      const pref=['TRILHO DUPLO ESPAÇADO','TRILHO TRIPLO','TRILHO 3 VIAS'];
      want=pref.map(n=>models.find(m=>F(m)===F(n))).find(Boolean)||models[0]||'';
    }
    const same=sel.options.length===models.length+1&&models.every((m,i)=>sel.options[i+1]?.value===m&&sel.options[i+1].textContent===m);
    if(!same){
      sel.innerHTML='';
      sel.add(new Option('SELECIONE O MODELO',''));
      models.forEach(m=>sel.add(new Option(m,m)));
    }
    const d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
    if(d.get.call(sel)!==want)d.set.call(sel,want);
    // Cores do modelo escolhido.
    const c=$('eFixColor');
    if(c){
      const cols=colorsOf(want),old=String(c.value||'').toUpperCase();
      const ok=c.options.length===cols.length+1&&cols.every((x,i)=>c.options[i+1]?.value===x);
      if(!ok){c.innerHTML='';c.add(new Option('SELECIONE A COR',''));cols.forEach(x=>c.add(new Option(x,x)))}
      c.value=cols.includes(old)?old:(cols.includes('BRANCO')?'BRANCO':(cols[0]||''));
    }
    const wrap=$('eRailProductWrap');
    if(wrap){for(const n of wrap.childNodes){if(n.nodeType===3&&n.textContent.trim()){n.textContent='MODELO DO TRILHO SUÍÇO';break}}}
  }finally{guarding=false}
}
document.addEventListener('change',ev=>{
  const id=ev.target?.id;
  if(['eFixation','eFinishPleat','eLiningPleat','eModel','eRailProduct'].includes(id))setTimeout(()=>{normalizeSwiss();try{updatePreview()}catch(_){}},80);
},true);
document.addEventListener('click',ev=>{
  if(ev.target?.closest?.('.choice[data-model],[data-edit-env],[data-edit-environment]'))setTimeout(()=>{normalizeSwiss();try{updatePreview()}catch(_){}},150);
},true);

// Ao salvar: o produto do estoque sai do modelo + cor, nunca de um ID antigo.
const prevEnvFromForm=envFromForm;
envFromForm=function(){
  const e=prevEnvFromForm.apply(this,arguments);
  if(e&&e.fixation===SWISS&&!e.excludeFixation){
    const p=resolveSwiss($('eRailProduct')?.value||'',$('eFixColor')?.value||'');
    e.railProductId=p?.id||null;e.fixProductId=p?.id||null;
    e.railProductName=p?.product_name||'';e.fixProductName=p?.product_name||'';
    e.railInternalCode=p?.internal_code||'';
    if(p)e.fixColor=p.color||e.fixColor;
  }
  return e;
};

/* ------------------------------- combinação produto + cor inexistente */
function missingCombos(e){
  const out=[];
  if(!e)return out;
  const fabric=(cat,name,color,label)=>{
    if(!name)return;
    let ok=false;try{ok=officialQuoteProducts(cat).some(p=>quoteFabricName(p)===norm(name)&&norm(p.color)===norm(color))}catch(_){ok=true}
    if(!ok)out.push(`${label}: ${name} • ${color||'sem cor'}`);
  };
  if(e.model!=='LINING')fabric('TECIDO DE ACABAMENTO',e.finish,e.finishColor,'Tecido de acabamento');
  if(e.model!=='FINISH')fabric('TECIDO DE FORRO',e.lining,e.liningColor,'Forro');
  if(!e.excludeFixation){
    if(e.fixation===SWISS){
      const model=$('eRailProduct')?.value||e.railProductName||'',color=$('eFixColor')?.value||e.fixColor||'';
      if(!resolveSwiss(model,color))out.push(`Trilho: ${model||'modelo não escolhido'} • ${color||'sem cor'}`);
    }else if(e.fixation===ROD){
      if(!byName('VARÃO WAVE 28',e.fixColor))out.push(`Varão wave 28 • ${e.fixColor||'sem cor'}`);
    }
  }
  return out;
}
document.addEventListener('click',ev=>{
  if(ev.target?.closest?.('#addEnvBtn')==null)return;
  let e=null;try{e=envFromForm()}catch(_){return}
  if(!e||!e.name||!e.width||!e.height)return; // a rotina original avisa
  const miss=missingCombos(e);
  if(!miss.length)return;
  ev.stopImmediatePropagation();ev.preventDefault();
  alert('Essa combinação de cor e produto não existe no estoque:\n\n• '+miss.join('\n• ')+'\n\nEscolha outra cor/produto ou cadastre o item no estoque antes de continuar.');
},true);

/* --------------------------------------------- cálculo: trilhos e varões */
function swissRailsCount(e,rail){
  if(e.model!=='COMPLETE'||!rail)return 1;
  const n=F(rail.product_name);
  if(n==='TRILHO SIMPLES'||n==='TRILHO SIMPLES ALTO')return 2;
  const wave=e.finishPleat==='WAVE'||e.liningPleat==='WAVE';
  if(wave&&n==='TRILHO DUPLO')return 2; // duplo estreito (50 mm): wave e forro se travam
  return 1;
}
function fixSwiss(e,c){
  const f=c.fixationCalc;if(!f)return;
  const rail=byId(f.railProductId||e.railProductId);if(!rail)return;
  const rails=swissRailsCount(e,rail);if(rails<2)return;
  const w=Number(e.width||0)/100;
  const perRailM=Number(f.meters||0)>w*1.5?Number(f.meters)/2:Number(f.meters||w);
  const perRailClaws=Math.max(2,Math.ceil(w/0.60));
  const meters=perRailM*2,clamps=perRailClaws*2,ends=4;
  let claw=null,cap=null;try{claw=officialRailClaw(rail)}catch(_){}
  cap=(()=>{try{return officialProductLike(['TAMPA','TRILHO'],rail.color||'')||officialProductLike(['ACABAMENTO','TRILHO'],rail.color||'')}catch(_){return null}})();
  const delta=(meters-Number(f.meters||0))*Number(rail.price_4x||0)+(clamps-Number(f.clamps||0))*Number(claw?.price_4x||0)+(ends-Number(f.ends||0))*Number(cap?.price_4x||0);
  c.fixationCalc={...f,meters,clamps,ends,rails:2,total:Number(f.total||0)+delta,hardwareBase:Number(f.hardwareBase??f.total??0)+delta,
    detail:`${rail.product_name} • 2 trilhos de ${perRailM.toFixed(2)}m • ${clamps} garras (${perRailClaws} por trilho) • ${ends} tampas`};
  addDelta(c,delta);
}
function doubleSupport(color){
  return byName('SUPORTE 28/28',color)||(()=>{try{return officialProductLike(['SUPORTE','28/28'],color)||officialProductLike(['SUPORTE','DUPLO'],color)}catch(_){return null}})();
}
function fixRod(e,c){
  const f=c.fixationCalc;if(!f||e.model!=='COMPLETE')return;
  const teto=String(e.waveMount||'').toUpperCase().includes('TETO');
  const color=f.railColor||e.fixColor||'';
  const w=Number(e.width||0)/100;
  if(e.fixation===ROD){
    const rod=byId(f.railProductId)||byName('VARÃO WAVE 28',color);if(!rod)return;
    const perRod=Number(f.meters||0)>w*1.5?Number(f.meters)/2:Number(f.meters||w);
    const meters=perRod*2,ends=4;
    let delta=(meters-Number(f.meters||0))*Number(rod.price_4x||0);
    const cap=byId(f.capProductId)||byName('TAMPA VARÃO WAVE 28',color);
    delta+=(ends-Number(f.ends||0))*Number(cap?.price_4x||0);
    const out={...f,meters,ends,rods:2};
    if(!teto&&Number(f.supports||0)>0){
      const oldSup=byId(f.supportProductId)||byName('SUPORTE WAVE 28',color),dup=doubleSupport(color);
      if(dup&&Number(dup.id)!==Number(oldSup?.id)){
        delta+=Number(f.supports)*(Number(dup.price_4x||0)-Number(oldSup?.price_4x||0));
        Object.assign(out,{supportProductId:dup.id,supportName:dup.product_name,supportInternalCode:dup.internal_code||''});
      }else if(!dup)c.alerts=[...(c.alerts||[]),'SUPORTE DUPLO 28/28 NÃO CADASTRADO'];
    }
    out.total=Number(f.total||0)+delta;out.hardwareBase=Number(f.hardwareBase??f.total??0)+delta;
    out.detail=`${rod.product_name} • ${rod.color||''} • 2 varões de ${perRod.toFixed(2)}m • ${teto?(f.clamps||0)+' garras':(f.supports||0)+' '+(out.supportName||'suportes').toLowerCase()} • ${ends} ponteiras`;
    c.fixationCalc=out;addDelta(c,delta);
  }else if(e.fixation===CMD&&!teto){
    // Varão com comando: suporte duplo, mesma quantidade de um varão.
    const sup=byId(f.supportProductId),dup=doubleSupport(color);
    const units=Number(f.units||2),per=units>1?Math.max(2,Math.round(Number(f.supports||0)/units)):Number(f.supports||0);
    if(!dup||!Number(f.supports||0))return;
    const delta=per*Number(dup.price_4x||0)-Number(f.supports||0)*Number(sup?.price_4x||0);
    c.fixationCalc={...f,supports:per,supportProductId:dup.id,supportName:dup.product_name,total:Number(f.total||0)+delta,hardwareBase:Number(f.hardwareBase??f.total??0)+delta,
      detail:`${String(f.detail||'VARÃO COM COMANDO').split(' • ')[0]} • ${units} varões • ${per} ${dup.product_name.toLowerCase()}`};
    addDelta(c,delta);
  }
}
const prevCalc=calcEnvironment;
calcEnvironment=function(e){
  const c=prevCalc.apply(this,arguments);
  if(!c||!e||e.excludeFixation)return c;
  try{
    if(e.fixation===SWISS)fixSwiss(e,c);
    else if(e.fixation===ROD||e.fixation===CMD)fixRod(e,c);
  }catch(err){console.warn('V19 cálculo de fixação',err)}
  return c;
};
// Materiais do pedido: garras e tampas do trilho seguem a quantidade calculada.
const prevReq=officialOrderRequirements;
officialOrderRequirements=function(q){
  const rows=prevReq.apply(this,arguments)||[];
  try{
    for(const e of q?.environments||[]){
      if(e.fixation!==SWISS||e.excludeFixation)continue;
      const f=calcEnvironment(e)?.fixationCalc;if(!f||f.rails!==2)continue;
      const manual=e.manualItems||{};
      for(const r of rows){
        if(String(r.environment||'')!==String(e.name||'')||String(r.product_id) in manual)continue;
        const n=F(r.product_name),src=F(r.source);
        if(src.includes('GARRA ESPECIFICA DO TRILHO')||(n.startsWith('GARRA')&&n.includes('TRILHO')&&!n.includes('SQUARE')))r.qty=f.clamps;
        else if(src.includes('TAMPA / ACABAMENTO DE TRILHO'))r.qty=f.ends;
      }
    }
  }catch(err){console.warn('V19 materiais do trilho',err)}
  return rows;
};

/* --------------------------------- Inserir pagamento: link Mercado Pago */
function payLinkBox(o){
  const body=$('modalBody');if(!body||!$('paySave')||$('v19PayLink'))return;
  const max=12;
  const box=document.createElement('div');box.id='v19PayLink';
  box.style.cssText='margin:14px 0 4px;padding:12px;border:1px solid #cde3df;border-radius:10px;background:#f3faf8';
  box.innerHTML=`<strong>Link de pagamento • Mercado Pago</strong>
  <div class="grid two" style="margin-top:8px">
    <label class="field">Cliente<input id="v19PlClient" value="${E(o.client||'')}" readonly></label>
    <label class="field">Valor do link<input id="v19PlValue" type="number" min="0.01" step="0.01" value="${Number(orderBalance(o)).toFixed(2)}"></label>
    <label class="field">Parcelas (até)<select id="v19PlInst">${Array.from({length:max},(_,i)=>`<option value="${i+1}">${i+1}x</option>`).join('')}</select></label>
    <label class="field" style="justify-content:flex-end"><span style="visibility:hidden">.</span><button type="button" class="btn secondary" id="v19PlGo">CRIAR LINK DE PAGAMENTO</button></label>
  </div>
  <div id="v19PlOut" class="muted" style="margin-top:6px;font-size:12px"></div>`;
  $('paySave').before(box);
  const sync=()=>{$('v19PlValue').value=Number($('payVal')?.value||orderBalance(o)).toFixed(2)};
  $('payVal')?.addEventListener('input',sync);
  const last=(o.paymentLinks||[]).filter(l=>l.url).slice(-1)[0];
  if(last)showLink(last);
  $('v19PlGo').onclick=async()=>{
    try{modalClosingByAction=false}catch(_){}
    const value=Math.round(Number($('v19PlValue').value)*100)/100,inst=Number($('v19PlInst').value);
    if(!(value>0))return alert('Informe o valor do link.');
    if(value>orderBalance(o)+0.005)return alert(`O link não pode passar do saldo devedor (${BR(orderBalance(o))}).`);
    const btn=$('v19PlGo');btn.disabled=true;$('v19PlOut').textContent='Criando link...';
    const rec={id:uid(),value,installments:inst,client:o.client||'',createdAt:new Date().toISOString(),createdBy:currentUsername(),status:'AGUARDANDO INTEGRAÇÃO',url:''};
    try{
      const res=await fetch('/api/mercadopago?action=link',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({orderNo:o.numero,client:o.client||'',value,installments:inst,linkId:rec.id})});
      const d=await res.json().catch(()=>({}));
      if(res.ok&&d.url){rec.url=d.url;rec.preferenceId=d.id||'';rec.status='LINK CRIADO'}
      else rec.note=d.error||('HTTP '+res.status);
    }catch(err){rec.note=err.message}
    o.paymentLinks=o.paymentLinks||[];o.paymentLinks.push(rec);
    try{addOrderEvent(o,'LINK DE PAGAMENTO',`${BR(value)} • até ${inst}x • ${rec.status}`)}catch(_){}
    try{audit('FINANCEIRO','LINK DE PAGAMENTO',`PEDIDO ${o.numero}`,`${BR(value)} • até ${inst}x • ${rec.status}`)}catch(_){}
    queueSave();btn.disabled=false;showLink(rec);
  };
  function showLink(rec){
    const out=$('v19PlOut');if(!out)return;
    if(rec.url){
      const msg=`Olá${rec.client?' '+rec.client.split(' ')[0]:''}! Segue o link para pagamento do seu pedido na Nova Imagem Cortinas (${BR(rec.value)}, em até ${rec.installments}x): ${rec.url}`;
      out.innerHTML=`<b style="color:#23683c">Link criado.</b> <a href="${E(rec.url)}" target="_blank" rel="noopener">${E(rec.url)}</a><div class="actions" style="margin-top:6px"><button type="button" class="btn ghost" id="v19PlCopy">Copiar link</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Enviar no WhatsApp</a></div><span>A baixa automática entra quando a integração da API estiver ligada; até lá, registre o recebimento abaixo quando cair.</span>`;
      $('v19PlCopy').onclick=async()=>{try{await navigator.clipboard.writeText(rec.url);$('v19PlCopy').textContent='✔ Copiado'}catch(_){prompt('Copie o link:',rec.url)}};
    }else{
      out.innerHTML=`<b style="color:#9a5a00">Pedido de link salvo (${BR(rec.value)}, até ${rec.installments}x), mas a integração com o Mercado Pago ainda não está ligada.</b><br>Para ligar: Cloudflare › projeto › Settings › Variables and secrets › adicionar <code>MP_ACCESS_TOKEN</code> (Access Token de produção do Mercado Pago). Enquanto isso, crie o link no app do Mercado Pago.${rec.note&&!/MP_ACCESS_TOKEN/.test(rec.note)?'<br><small>Detalhe: '+E(rec.note)+'</small>':''}`;
    }
  }
}
/* V19.1.0: o quadro do link no Inserir pagamento agora é montado por mp-link.js. */

/* ------------------------------------------------------------- versão */
try{companySettings().version=VERSION}catch(_){}
const stamp=()=>{document.querySelectorAll('.footer span').forEach(s=>{if(/ERP V[\d.]+/.test(s.textContent))s.textContent=s.textContent.replace(/ERP V[\d.]+/,'ERP '+VERSION)});document.title=document.title.replace(/V[\d.]+/,VERSION)};
stamp();setTimeout(stamp,800);
document.addEventListener('DOMContentLoaded',()=>{guardSelect($('eRailProduct'));setTimeout(normalizeSwiss,900)});
if(document.readyState!=='loading'){guardSelect($('eRailProduct'));setTimeout(normalizeSwiss,900)}
if(typeof loadCloud==='function'){const prevLoad=loadCloud;loadCloud=async function(){const r=await prevLoad.apply(this,arguments);setTimeout(normalizeSwiss,300);return r}}
})();

/* V19.0.1 — Cadastro de Produto Oficial: confirma que gravou e mostra o produto novo na lista.
   Antes, se a gravação falhasse ou a lista estivesse filtrada, o produto "sumia" sem aviso claro. */
(function(){
  const val=id=>String(document.getElementById(id)?.value||'').trim();
  async function salvarProdutoNovo(btn){
    const body={action:'CRIAR',supplier:val('npSupplier'),supplier_code:val('npSupplierCode'),category:val('npCategory'),
      product_name:val('npName').toUpperCase(),color:(val('npColor')||'SEM COR').toUpperCase(),width_cm:Number(val('npWidth')||0),
      unit:val('npUnit'),stock_quantity:Number(val('npStock')||0),cost:Number(val('npCost')||0),markup_percent:Number(val('npMarkup')||0),
      ncm:val('npNcm'),cfop_internal:val('npCfopIn'),cfop_interstate:val('npCfopOut')};
    if(!body.supplier||!body.product_name)return alert('Informe fornecedor e produto.');
    const label=btn.textContent;btn.disabled=true;btn.textContent='SALVANDO...';
    let r;
    try{r=await api('prices',{method:'POST',body:JSON.stringify(body)})}
    catch(e){btn.disabled=false;btn.textContent=label;return alert('O produto NÃO foi cadastrado.\n\nMotivo: '+(e?.message||e))}
    closeModal();
    try{await reloadOfficialProducts()}catch(e){return alert('Produto gravado, mas a lista não recarregou. Atualize a página (F5).')}
    const id=Number(r?.product?.id||0),code=String(r?.product?.internal_code||'');
    const found=(priceProducts||[]).find(p=>Number(p.active??1)===1&&((id&&Number(p.id)===id)||(code&&p.internal_code===code)))
      ||(priceProducts||[]).find(p=>Number(p.active??1)===1&&norm(p.product_name)===body.product_name&&norm(p.color)===body.color&&norm(p.category)===norm(body.category));
    if(!found)return alert('A nuvem respondeu, mas o produto não apareceu no estoque.\nAtualize a página (F5) e procure por "'+body.product_name+'".');
    // Limpa filtros e mostra o produto recém-cadastrado
    ['productCategoryFilter','productSupplierFilter'].forEach(x=>{const el=document.getElementById(x);if(el)el.value=''});
    const s=document.getElementById('productSearch');if(s)s.value=found.internal_code;
    renderProducts();
    alert('Produto '+found.internal_code+' • '+found.product_name+' • '+found.color+' cadastrado com sucesso.');
  }
  // Captura o clique antes do handler antigo do app.js
  document.addEventListener('click',ev=>{
    const btn=ev.target&&ev.target.closest&&ev.target.closest('#npSave');
    if(!btn)return;
    ev.preventDefault();ev.stopImmediatePropagation();
    if(!btn.disabled)salvarProdutoNovo(btn);
  },true);
})();

/* V19.0.2 — Regras de quantidade WAVE
   1) Tecido (acabamento e/ou forro) com prega WAVE: +10% de tecido sobre o franzimento,
      para a cortina fechar. Fita wave e mão de obra continuam pelo franzimento.
   2) Deslizantes: 1 a cada 5 cm da largura, POR CAMADA. Se a cortina tem WAVE,
      as duas camadas da cortina completa recebem deslizantes (ex.: 3 m = 60 + 60 = 120),
      exceto camada com ilhós ou argolas. */
(function(){
  if(typeof calcEnvironment!=='function')return;
  const WAVE_EXTRA=0.10;
  const tube=p=>typeof isTubePleat==='function'&&isTubePleat(p);
  function addWaveFabric(calc){
    if(!calc||calc.waveExtraApplied)return 0;
    const old=Number(calc.consumption||0),need=Number(calc.gathered||0)*(1+WAVE_EXTRA);
    let cons;
    if(calc.mode==='ALTURA'&&Number(calc.fabricWidthCm)>0&&Number(calc.cutLength)>0){
      const panels=Math.ceil(need/(Number(calc.fabricWidthCm)/100));calc.panels=panels;cons=panels*Number(calc.cutLength);
    }else cons=need;
    cons=Math.round(cons*100)/100;
    if(cons<=old)return 0;
    calc.consumption=cons;calc.cost=cons*Number(calc.unitPrice||0);calc.waveExtraApplied=true;calc.waveExtraPct=WAVE_EXTRA*100;
    return (cons-old)*Number(calc.unitPrice||0);
  }
  const prevCalc=calcEnvironment;
  calcEnvironment=function(e){
    const c=prevCalc.apply(this,arguments);if(!c||!e)return c;
    let delta=0;
    try{
      if(c.finishCalc&&e.finishPleat==='WAVE'){c.finishCalc={...c.finishCalc};delta+=addWaveFabric(c.finishCalc)}
      if(c.liningCalc&&e.liningPleat==='WAVE'){c.liningCalc={...c.liningCalc};delta+=addWaveFabric(c.liningCalc)}
      const anyWave=(c.finishCalc&&e.finishPleat==='WAVE')||(c.liningCalc&&e.liningPleat==='WAVE');
      if(anyWave){
        const segs=e.angle&&Number(e.angleA)>0&&Number(e.angleB)>0?[Number(e.angleA),Number(e.angleB)]:[Number(e.width||0)];
        const perLayer=segs.reduce((s,w)=>s+Math.ceil(Math.max(0,w)/5),0);
        const fq=c.finishCalc&&!tube(e.finishPleat)?perLayer:0;
        const lq=c.liningCalc&&!tube(e.liningPleat)?perLayer:0;
        const oldCost=Number(c.sliderCost||0);
        const newCost=fq*Number(db.priceConfig?.sliders?.finish||0)+lq*Number(db.priceConfig?.sliders?.lining||0);
        c.finishSliders=fq;c.liningSliders=lq;c.sliderQtyPerLayer=perLayer;c.sliderCost=newCost;
        delta+=newCost-oldCost;
      }
      if(delta){
        const terms=db.priceConfig?.terms||{};
        c.base4=Number(c.base4||0)+delta;
        c.cash=c.base4*(1-Number(terms.cashDiscountPct||0)/100);
        c.p18=c.base4*(1+Number(terms.p18AddPct||0)/100);
      }
    }catch(err){console.warn('V19.0.1 regras WAVE',err)}
    return c;
  };
  // Lista de materiais: deslizantes = soma das duas camadas (antes só contava camada com prega WAVE).
  const prevReq=officialOrderRequirements;
  officialOrderRequirements=function(q){
    const rows=prevReq.apply(this,arguments)||[];
    try{
      for(const e of q?.environments||[]){
        const c=calcEnvironment(e);if(!c)continue;
        const total=Number(c.finishSliders||0)+Number(c.liningSliders||0);
        if(!total||!(e.finishPleat==='WAVE'||e.liningPleat==='WAVE'))continue;
        const manual=e.manualItems||{};
        const same=rows.filter(r=>String(r.environment||'')===String(e.name||'')&&norm(r.product_name)==='DESLIZANTE WAVE');
        if(!same.length){
          const p=typeof officialSliderProduct==='function'?officialSliderProduct(e.fixColor):null;
          if(p)rows.push({product_id:Number(p.id),internal_code:p.internal_code,product_name:p.product_name,color:p.color,unit:p.unit||'UN',qty:total,environment:e.name,environments:e.name?[e.name]:[],source:'DESLIZANTE WAVE',cost:Number(p.cost||0),markup_percent:Number(p.markup_percent||0),price_cash:Number(p.price_cash||0),price_4x:Number(p.price_4x||0),price_18x:Number(p.price_18x||0)});
          continue;
        }
        if(String(same[0].product_id) in manual)continue;
        same[0].qty=total;
        for(let i=rows.length-1;i>=0;i--)if(rows[i]!==same[0]&&same.includes(rows[i]))rows.splice(i,1);
      }
    }catch(err){console.warn('V19.0.1 deslizantes',err)}
    return rows;
  };
})();

/* V19.8.1 — Conversão em pedido: toda linha da lista de materiais precisa ter "environments" (lista).
   Linhas criadas por regras novas (ex.: deslizantes WAVE) vinham sem ela e travavam o GERAR PEDIDO
   com "Cannot read properties of undefined (reading 'join')". */
(function(){
  if(typeof officialOrderRequirements!=='function')return;
  const prev=officialOrderRequirements;
  officialOrderRequirements=function(q){
    const rows=prev.apply(this,arguments)||[];
    for(const r of rows){
      if(!r||typeof r!=='object')continue;
      if(!Array.isArray(r.environments))r.environments=r.environment?[String(r.environment)]:[];
    }
    return rows.filter(r=>r&&typeof r==='object');
  };
})();
