/* AGROVELYX 2.7 · Modo offline + PWA
   - Guarda no aparelho (IndexedDB, criptografado com AES-GCM) a sessão e os registros da granja.
   - Sem internet: o tema fica laranja, os lançamentos são salvos no aparelho e entram numa fila.
   - Internet de volta: a fila é enviada na ordem em que foi lançada. Lançamento novo só soma;
     edição sobrepõe apenas aquele registro, pela ID. O tema volta ao verde.
   Carregar ANTES do app.js (index.html e rh/index.html). */
(()=>{
'use strict';
const DBNAME='agrovelyx-offline',STORE='kv',PING_MS=15000,MAX_GET=2_000_000;
const realFetch=window.fetch.bind(window);
const S={offline:!navigator.onLine,syncing:false,uid:null,user:null,snap:null,queue:[],rejected:[],ready:null,snapTimer:null,pingTimer:null,lastSent:0,needLogin:false};

/* ---------- IndexedDB + criptografia ---------- */
let dbp,keyp;
function idb(){return dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(DBNAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));}
async function kv(mode,fn){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(STORE,mode);const q=fn(t.objectStore(STORE));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);});}
const kvGet=k=>kv('readonly',s=>s.get(k)),kvSet=(k,v)=>kv('readwrite',s=>s.put(v,k)),kvDel=k=>kv('readwrite',s=>s.delete(k));
function key(){return keyp||(keyp=(async()=>{
  let k=await kvGet('key');if(k instanceof CryptoKey)return k;
  if(k&&k.raw)return crypto.subtle.importKey('raw',k.raw,'AES-GCM',false,['encrypt','decrypt']);
  k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  try{await kvSet('key',k);return k;}catch{ /* navegador que não guarda CryptoKey */
    const raw=crypto.getRandomValues(new Uint8Array(32));await kvSet('key',{raw});return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
})());}
async function save(name,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),new TextEncoder().encode(JSON.stringify(obj)));await kvSet('d:'+name,{iv,ct});}
async function load(name){const x=await kvGet('d:'+name);if(!x)return null;try{const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:x.iv},await key(),x.ct);return JSON.parse(new TextDecoder().decode(pt));}catch{return null}}
const drop=name=>kvDel('d:'+name);

/* ---------- estado salvo ---------- */
async function boot(){
  try{
    S.user=await load('me');S.uid=S.user?.id||null;
    S.queue=(await load('queue'))||[];S.rejected=(await load('rejected'))||[];
  }catch(e){console.warn('AGROVELYX offline: armazenamento indisponível',e);}
}
S.ready=boot();
const saveQueue=()=>save('queue',S.queue).catch(()=>{});
const saveRejected=()=>save('rejected',S.rejected).catch(()=>{});
async function snap(){if(!S.snap)S.snap=(await load('records'))||[];return S.snap;}
function saveSnapSoon(){clearTimeout(S.snapTimer);S.snapTimer=setTimeout(()=>{if(S.snap)save('records',S.snap).catch(()=>{});},400);}
async function upsert(type,id,value){const list=await snap();const i=list.findIndex(x=>x.id===id&&x.type===type);const item={id,type,value};if(i>=0)list[i]=item;else list.unshift(item);saveSnapSoon();}
const findRec=async(type,id)=>(await snap()).find(x=>x.type===type&&(x.id===id||x.value?._id===id));

/* ---------- respostas ---------- */
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','x-agv-offline':'1'}});
const needNet=msg=>json({error:msg||'Esta função precisa de internet. Lançamentos de manejo e cadastros continuam funcionando sem conexão.'},503);
async function bodyOf(init){try{return JSON.parse(init&&init.body||'{}')}catch{return {}}}
const sourceId=a=>String(a?.['Identificação interna']||a?._id||'').trim();
const isActive=a=>!['Morto','Vendido','Descartado','Inativo'].includes(a?.Situação||'Ativo');

/* ---------- operações enfileiradas (mesmas regras do servidor) ---------- */
function enqueue(url,body){S.queue.push({qid:crypto.randomUUID(),uid:S.uid,url,body,at:new Date().toISOString()});saveQueue();ui();}

async function offlineRecord(init){
  const b=await bodyOf(init);
  if(!b.type||!b.value||typeof b.value!=='object')return json({error:'Registro inválido.'},400);
  const id=b.id||b.value._id||crypto.randomUUID();b.id=id;b.value._id??=id;
  enqueue('/api/records',b);await upsert(b.type,id,b.value);
  return json({ok:true,id,queued:true});
}
async function offlineBatch(init){
  const b=await bodyOf(init),now=new Date().toISOString(),records=[];
  if(!Array.isArray(b.entries)||!b.entries.length)return json({error:'Selecione pelo menos um animal ou lote.'},400);
  for(const e of b.entries){
    const id=e.clientId||(e.clientId=crypto.randomUUID());
    const animal=e.animalId?(await findRec('Animais e lotes',e.animalId))?.value:null;
    const lot=e.lotId?(await findRec('Lotes e movimentações',e.lotId))?.value:null;
    if(e.animalId&&!animal)return json({error:'Um dos animais não está salvo neste aparelho.'},404);
    if(animal&&!isActive(animal))return json({error:'Um dos animais está inativo.'},409);
    const v=e.values||{};
    records.push({...v,_id:id,_created:now,_updated:now,'Animal ID':e.animalId||'','Lote ID':e.lotId||'',
      'ID animal / lote':animal?sourceId(animal):lot?.['Código do lote']||e.lotId||'','Identificação interna':animal?sourceId(animal):'',
      'Brinco':animal?.Brinco||'','Tatuagem':animal?.Tatuagem||'','Mossa':animal?.Mossa||'',
      'Lote atual':animal?.['Lote atual']||lot?.['Código do lote']||'','Responsável pelo lançamento':S.user?.name||'',_offline:true});
  }
  enqueue('/api/v231/operational/batch',b);
  for(const r of records)await upsert(b.type,r._id,r);
  return json({ok:true,records,queued:true});
}
async function offlineMovement(init){
  const b=await bodyOf(init),found=await findRec('Animais e lotes',b.animalId);
  if(!found)return json({error:'Animal não está salvo neste aparelho.'},404);
  if(!isActive(found.value))return json({error:'Animal inativo: movimentação bloqueada.'},409);
  const now=new Date().toISOString(),old=found.value,evId=b.eventId||(b.eventId=crypto.randomUUID());
  const animal={...old,'Fase atual':b.phase,'Lote atual':b.lot,'Baia / localização':b.facility,_id:found.id,_updated:now};
  const event={_id:evId,'Identificação interna':sourceId(old),'Animal ID':found.id,'ID animal / lote':sourceId(old),'Movimentação':'Mudança de fase','Fase anterior':old['Fase atual']||'Não informada','Fase atual':b.phase,'Lote anterior':old['Lote atual']||'','Lote atual':b.lot,'Instalação anterior':old['Baia / localização']||'','Destino / instalação':b.facility,'Data do manejo':b.date,'Justificativa':b.reason,'Responsável':S.user?.name||'',_updated:now,_offline:true};
  enqueue('/api/v231/movement',b);
  await upsert('Animais e lotes',found.id,animal);await upsert('Lotes e movimentações',evId,event);
  return json({ok:true,animal,event,queued:true});
}

async function handleOffline(url,method,init){
  await S.ready;const p=url.pathname;
  if(method==='GET'){
    if(p.startsWith('/api/backup'))return needNet('Backup só com internet.');
    if(p==='/api/me')return S.user?json({user:S.user,offline:true}):needNet('Sem conexão. O primeiro acesso neste aparelho precisa de internet.');
    if(p==='/api/records'){const list=await snap();const off=Number(url.searchParams.get('offset'))||0;return json({records:off?[]:list,hasMore:false,nextOffset:list.length,offline:true});}
    const cached=await load('get:'+p+url.search);return cached?json(cached):needNet('Esta consulta precisa de internet (ainda não foi aberta neste aparelho com conexão).');
  }
  if(method==='POST'){
    if(p==='/api/records')return offlineRecord(init);
    if(p==='/api/v231/operational/batch')return offlineBatch(init);
    if(p==='/api/v231/movement')return offlineMovement(init);
    if(p==='/api/login')return needNet('Sem conexão. Para entrar é preciso internet.');
  }
  return needNet();
}

/* ---------- cache do que veio do servidor ---------- */
let snapBuf=[];
async function remember(url,method,init,res){
  const p=url.pathname;let data;try{data=await res.json()}catch{return}
  if(method==='GET'){
    if(p==='/api/me'&&data.user){
      if(S.uid&&data.user.id!==S.uid&&S.queue.some(q=>q.uid===S.uid)){/* outro usuário: fila do anterior fica guardada */}
      else if(S.uid&&data.user.id!==S.uid){S.snap=[];await drop('records');}
      S.user=data.user;S.uid=data.user.id;S.needLogin=false;save('me',data.user);ui();return;
    }
    if(p==='/api/records'){
      const off=Number(url.searchParams.get('offset'))||0;if(!off)snapBuf=[];
      snapBuf.push(...(data.records||[]));
      if(!data.hasMore){S.snap=snapBuf;snapBuf=[];save('records',S.snap).catch(()=>{});}
      return;
    }
    if(p.startsWith('/api/backup')||p.startsWith('/api/rh/files')||p.includes('/documents/file'))return; /* backups e arquivos não ficam no aparelho */
    const s=JSON.stringify(data);if(s.length<MAX_GET)save('get:'+p+url.search,data).catch(()=>{});
    return;
  }
  if(method==='POST'){
    if(p==='/api/records'){const b=await bodyOf(init);if(b.type&&b.value)await upsert(b.type,b.id||data.id||b.value._id,b.value);}
    else if(p==='/api/v231/operational/batch'){const b=await bodyOf(init);for(const r of data.records||[])await upsert(b.type,r._id,r);}
    else if(p==='/api/v231/movement'){if(data.animal)await upsert('Animais e lotes',data.animal._id,data.animal);if(data.event)await upsert('Lotes e movimentações',data.event._id,data.event);}
  }
}

/* ---------- fetch: todas as chamadas /api/ passam por aqui ---------- */
window.fetch=async function(input,init={}){
  const url=new URL(typeof input==='string'?input:input.url,location.href);
  if(url.origin!==location.origin||!url.pathname.startsWith('/api/'))return realFetch(input,init);
  const method=String(init.method||(typeof input==='object'&&input.method)||'GET').toUpperCase();
  await S.ready;
  if(!S.offline){
    if(S.syncP)await S.syncP;
    else if(S.queue.length&&!(method==='POST'&&url.pathname==='/api/login'))await sync();
    if(!S.offline){
      try{
        const res=await realFetch(input,init);
        if(res.ok)remember(url,method,init,res.clone()).catch(()=>{});
        if(res.ok&&method==='POST'&&url.pathname==='/api/logout')wipe();
        return res;
      }catch(e){if(e&&e.name==='AbortError')throw e;setOffline(true);}
    }
  }
  return handleOffline(url,method,init);
};

/* ---------- sincronização ---------- */
function sync(){if(S.syncP)return S.syncP;S.syncP=doSync().finally(()=>{S.syncP=null;});return S.syncP;}
async function doSync(){
  if(S.syncing||S.offline)return;await S.ready;
  const mine=S.queue.filter(q=>q.uid===S.uid);if(!mine.length)return;
  S.syncing=true;ui();let sent=0,refused=0;
  try{
    for(const item of mine){
      let r;
      try{r=await realFetch(item.url,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(item.body)});}
      catch{setOffline(true);break;}
      if(r.status===401){S.needLogin=true;break;}
      if(r.status>=500){break;}
      if(r.ok)sent++;
      else{const j=await r.json().catch(()=>({}));refused++;S.rejected.push({...item,error:j.error||('Erro '+r.status),refusedAt:new Date().toISOString()});saveRejected();}
      S.queue=S.queue.filter(q=>q.qid!==item.qid);await saveQueue();ui();
    }
  }finally{S.syncing=false;}
  if(sent){S.lastSent=sent;flash(`${sent} lançamento${sent>1?'s':''} enviado${sent>1?'s':''} para a nuvem.`);}
  if(refused)toast(`${refused} lançamento${refused>1?'s':''} não ${refused>1?'foram aceitos':'foi aceito'} pelo servidor. Toque em "Ver" na faixa do topo.`,true);
  ui();
}

/* ---------- conexão ---------- */
function setOffline(v){
  if(S.offline===v)return;S.offline=v;ui();
  if(v){clearInterval(S.pingTimer);S.pingTimer=setInterval(ping,PING_MS);}
  else{clearInterval(S.pingTimer);sync();}
  try{window.updateConnection&&window.updateConnection();}catch{}
}
async function ping(){
  if(!navigator.onLine)return;
  try{const r=await realFetch('/api/me',{credentials:'same-origin',cache:'no-store'});if(r.status<500){if(r.status===401)S.needLogin=true;setOffline(false);}}catch{}
}
window.addEventListener('online',()=>ping());
window.addEventListener('offline',()=>setOffline(true));
if(S.offline)S.pingTimer=setInterval(ping,PING_MS);

/* ---------- saída ---------- */
async function wipe(){S.snap=null;S.user=null;S.uid=null;for(const k of await kv('readonly',s=>s.getAllKeys()))if(String(k).startsWith('d:')&&k!=='d:queue'&&k!=='d:rejected')await kvDel(k);}
async function beforeLogout(){
  await S.ready;
  if(!S.offline&&S.queue.length)await sync();
  const n=S.queue.filter(q=>q.uid===S.uid).length;
  if(n){alert(`Há ${n} lançamento${n>1?'s':''} salvo${n>1?'s':''} neste aparelho que ainda não ${n>1?'foram enviados':'foi enviado'}.\n\nConecte-se à internet para enviar antes de sair.`);return false;}
  if(S.offline){await drop('me');S.user=null;}
  return true;
}

/* ---------- interface: faixa e tema ---------- */
let bar;
function ensureBar(){
  if(bar||!document.body)return bar;
  bar=document.createElement('div');bar.id='agv-netbar';bar.setAttribute('role','status');document.body.prepend(bar);
  bar.addEventListener('click',e=>{if(e.target.closest('[data-agv="rejected"]'))showRejected();if(e.target.closest('[data-agv="retry"]'))ping();});
  return bar;
}
let flashTimer;
function flash(msg){S.flashMsg=msg;clearTimeout(flashTimer);flashTimer=setTimeout(()=>{S.flashMsg='';ui();},5000);ui();}
function ui(){
  if(!document.body)return;
  const b=ensureBar(),mine=S.queue.filter(q=>q.uid===S.uid).length;
  document.body.classList.toggle('agv-offline',S.offline);
  document.body.classList.toggle('agv-syncing',S.syncing);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',S.offline?'#7c2d12':'#092c1d');
  const rej=S.rejected.length?` <button type="button" data-agv="rejected">Ver ${S.rejected.length} recusado${S.rejected.length>1?'s':''}</button>`:'';
  let html='',cls='';
  if(S.offline){cls='off';html=`<strong>● MODO OFFLINE</strong><span>Os lançamentos ficam salvos neste aparelho e serão enviados quando a internet voltar.</span><em>${mine} aguardando envio</em><button type="button" data-agv="retry">Verificar conexão</button>${rej}`;}
  else if(S.syncing){cls='sync';html=`<strong>↻ Enviando</strong><span>${mine} lançamento${mine!==1?'s':''} para a nuvem…</span>`;}
  else if(S.needLogin&&mine){cls='off';html=`<strong>Sessão expirada</strong><span>Entre novamente para enviar ${mine} lançamento${mine>1?'s':''} guardado${mine>1?'s':''} neste aparelho.</span>`;}
  else if(S.flashMsg){cls='on';html=`<strong>✓ Online</strong><span>${S.flashMsg}</span>${rej}`;}
  else if(S.rejected.length){cls='warn';html=`<span>Alguns lançamentos feitos sem internet não foram aceitos pelo servidor.</span>${rej}`;}
  b.className=cls;b.innerHTML=html;b.hidden=!html;
  document.body.classList.toggle('agv-has-bar',Boolean(html));
  requestAnimationFrame(()=>document.documentElement.style.setProperty('--agv-bar',(html?b.offsetHeight:0)+'px'));
}
function esc(t){return String(t??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function showRejected(){
  const old=document.getElementById('agv-rejected');old?.remove();
  const box=document.createElement('div');box.id='agv-rejected';
  const rows=S.rejected.map((r,i)=>{const b=r.body||{};const what=b.type||(r.url.includes('movement')?'Movimentação':'Lançamento');const who=b.value?.['Identificação interna']||b.value?.['ID animal / lote']||b.value?.['Nome completo']||(b.entries?b.entries.length+' animal(is)/lote(s)':'')||b.animalId||'';
    return `<tr><td>${esc(new Date(r.at).toLocaleString('pt-BR'))}</td><td>${esc(what)}</td><td>${esc(who)}</td><td>${esc(r.error)}</td><td><button type="button" data-i="${i}">Descartar</button></td></tr>`;}).join('');
  box.innerHTML=`<div class="agv-rej-card"><h3>Lançamentos recusados pelo servidor</h3><p>Foram feitos sem internet e, ao enviar, o servidor não aceitou (por exemplo: animal inativado, matrícula repetida). Confira e lance de novo se for preciso.</p><div class="agv-rej-scroll"><table><thead><tr><th>Lançado em</th><th>Tipo</th><th>Animal / item</th><th>Motivo</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="5">Nenhum.</td></tr>'}</tbody></table></div><div class="agv-rej-foot"><button type="button" data-close>Fechar</button></div></div>`;
  box.addEventListener('click',e=>{const d=e.target.closest('[data-i]');if(d){S.rejected.splice(Number(d.dataset.i),1);saveRejected();ui();showRejected();}if(e.target.closest('[data-close]')||e.target===box){box.remove();}});
  document.body.append(box);
}
function toast(msg,err){try{(window.notify||alert)(msg,err)}catch{}}

/* ---------- ajustes nas mensagens do app ---------- */
function patchApp(){
  const orig=window.notify;
  if(typeof orig==='function'&&!orig.__agv){
    const wrapped=function(msg,err){
      const m=String(msg||'');
      if(/^Conexão perdida|^Conexão restaurada/.test(m))return;           /* a faixa do topo já avisa */
      if(S.offline&&!err&&/D1|servidor|nuvem|auditoria/i.test(m))msg='Salvo neste aparelho. Será enviado quando a internet voltar.';
      return orig.call(this,msg,err);
    };wrapped.__agv=true;window.notify=wrapped;
  }
  window.updateConnection=function(){const node=document.getElementById('net-state');if(!node)return;const t=S.offline?'● Offline · salvando no aparelho':'● Conectado à nuvem',c='offline-tag '+(S.offline?'offline':'online');if(node.textContent!==t)node.textContent=t;if(node.className!==c)node.className=c;};
  window.updateConnection();ui();
}
document.addEventListener('DOMContentLoaded',()=>{S.ready.then(()=>{ui();setTimeout(patchApp,0);});});
new MutationObserver(()=>{if(document.getElementById('net-state')&&window.updateConnection)window.updateConnection();}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- PWA ---------- */
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{}));
}

window.AGVOffline={get offline(){return S.offline},pending:()=>S.queue.filter(q=>q.uid===S.uid).length,sync,beforeLogout,showRejected};
})();
