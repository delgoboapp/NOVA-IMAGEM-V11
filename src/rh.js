/* AGROVELYX /RH — rotas do Worker
   - /api/rh/next-matricula  (autenticada) próxima matrícula: 6 dígitos, começa em 101020, de 2 em 2, sem "13"
   - /api/rh/files           (autenticada) envio e download de anexos no R2 (binding FILES)
   - /api/public/certificado/CODIGO        (pública) página de verificação do certificado
   - /api/public/certificado/CODIGO/pdf    (pública) certificado em PDF, montado na hora */
const JSON_HEADERS={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:JSON_HEADERS});
const fail=(m,s=400)=>json({error:m},s);
export const RH_TYPES=new Set(['RH Backups','Documentos','ASO','CAT','Ocorrências','Certificados','Ponto importações','Ponto marcações','RH Configuração']);

export const MATRICULA_START=101020;
export function nextMatricula(max){let n=Math.max(MATRICULA_START-2,Number(max)||0);if(n%2)n++;do{n+=2;}while(String(n).includes('13'));if(n>999998)throw Error('Faixa de matrículas esgotada.');return n;}

export async function handleRH(req,env,u,url,can){const db=env.DB;
 if(url.pathname==='/api/rh/next-matricula'&&req.method==='GET'){
  if(!await can(db,u,'Colaboradores','write'))return fail('Não autorizado.',403);
  const r=await db.prepare("SELECT MAX(CAST(json_extract(payload_json,'$.Matrícula') AS INTEGER)) AS m FROM erp_records WHERE organization_id=? AND record_type='Colaboradores' AND json_extract(payload_json,'$.Matrícula') GLOB '[1-9][0-9][0-9][0-9][0-9][0-9]'").bind(u.organization_id).first();
  return json({next:nextMatricula(r?.m||0)});}
 if(url.pathname==='/api/rh/files'){
  if(!env.FILES)return fail('Armazenamento de arquivos (R2) ainda não foi ligado. Veja as instruções do pacote.',503);
  const prefix=`${u.organization_id}/${u.farm_id}/`;
  if(req.method==='POST'){
   if(!await can(db,u,'Colaboradores','write')&&!await can(db,u,'Documentos e conformidade','write'))return fail('Não autorizado.',403);
   const type=(req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   if(!['application/pdf','image/jpeg','image/png','image/webp','text/plain','text/csv','application/octet-stream','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(type))return fail('Tipo de arquivo não permitido. Use PDF ou imagem.');
   const len=Number(req.headers.get('content-length')||0);if(len>10*1024*1024)return fail('Arquivo maior que 10 MB.',413);
   const buf=await req.arrayBuffer();if(!buf.byteLength)return fail('Arquivo vazio.');if(buf.byteLength>10*1024*1024)return fail('Arquivo maior que 10 MB.',413);
   const folder=(url.searchParams.get('folder')||'geral').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40)||'geral';
   const name=(url.searchParams.get('name')||'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-80);
   const key=`${prefix}${folder}/${new Date().toISOString().slice(0,10)}/${crypto.randomUUID()}-${name}`;
   await env.FILES.put(key,buf,{httpMetadata:{contentType:type},customMetadata:{user:u.username,name}});
   await db.prepare('INSERT INTO audit_logs(id,organization_id,farm_id,user_id,action_type,module_name,entity_type,entity_id,occurred_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),u.organization_id,u.farm_id,u.user_id,'UPLOAD','RH','r2_file',key.slice(0,200),new Date().toISOString()).run();
   return json({ok:true,key,size:buf.byteLength,type,name});}
  if(req.method==='GET'){
   if(!(await can(db,u,'Colaboradores','read')||await can(db,u,'Colaboradores','write')||await can(db,u,'Documentos e conformidade','read')||await can(db,u,'Documentos e conformidade','write')))return fail('Não autorizado.',403);
   const key=url.searchParams.get('key')||'';if(!key.startsWith(prefix)||key.includes('..'))return fail('Arquivo não encontrado.',404);
   const obj=await env.FILES.get(key);if(!obj)return fail('Arquivo não encontrado.',404);
   const name=obj.customMetadata?.name||key.split('/').pop();
   return new Response(obj.body,{headers:{'content-type':obj.httpMetadata?.contentType||'application/octet-stream','content-disposition':`inline; filename="${name.replace(/"/g,'')}"`,'cache-control':'private, no-store','x-content-type-options':'nosniff'}});}
  return fail('Método inválido.',405);}
 return fail('Endpoint não encontrado.',404);}

/* ============================ Certificado público ============================ */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br=iso=>/^\d{4}-\d{2}-\d{2}/.test(iso||'')?iso.slice(0,10).split('-').reverse().join('/'):(iso||'');
export function maskCpf(c){const d=String(c||'').replace(/\D/g,'');if(d.length!==11)return '';return `***.${d.slice(3,6)}.${d.slice(6,9)}-**`;}
async function loadCert(db,code){
 if(!/^[A-Z0-9]{6,16}$/.test(code))return null;
 const row=await db.prepare("SELECT payload_json,farm_id,organization_id FROM erp_records WHERE record_type='Certificados' AND json_extract(payload_json,'$.Código')=? LIMIT 1").bind(code).first();if(!row)return null;
 const c=JSON.parse(row.payload_json);if(c.Situação==='Cancelado')return {c,cancel:true};
 const t=c['Treinamento ID']?await db.prepare("SELECT payload_json FROM erp_records WHERE id=? AND farm_id=? AND record_type='Treinamentos'").bind(c['Treinamento ID'],row.farm_id).first():null;
 const cfg=await db.prepare("SELECT payload_json FROM erp_records WHERE farm_id=? AND record_type='RH Configuração' ORDER BY updated_at DESC LIMIT 1").bind(row.farm_id).first();
 const g=await db.prepare("SELECT payload_json FROM erp_records WHERE farm_id=? AND record_type='Dados da granja' ORDER BY updated_at DESC LIMIT 1").bind(row.farm_id).first();
 const farm=await db.prepare('SELECT name FROM farms WHERE id=?').bind(row.farm_id).first();
 return {c,t:t?JSON.parse(t.payload_json):{},cfg:cfg?JSON.parse(cfg.payload_json):{},g:g?JSON.parse(g.payload_json):{},farm:farm?.name||''};}
export async function handlePublic(req,env,url){
 const m=url.pathname.match(/^\/api\/public\/certificado\/([A-Za-z0-9]+)(\/pdf)?$/);if(!m||req.method!=='GET')return fail('Endpoint não encontrado.',404);
 const code=m[1].toUpperCase();const d=await loadCert(env.DB,code);
 const farmName=d?(d.g['Nome fantasia']||d.g['Razão social']||d.farm):'';
 if(m[2]){if(!d||d.cancel)return fail('Certificado não encontrado.',404);
  const pdf=buildCertPdf(d,farmName,code,url.origin);
  return new Response(pdf,{headers:{'content-type':'application/pdf','content-disposition':`inline; filename="Certificado_${code}.pdf"`,'cache-control':'no-store'}});}
 const ok=d&&!d.cancel;const c=d?.c||{};
 const val=c['Validade até'];const expired=val&&val<new Date().toISOString().slice(0,10);
 const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Verificação de certificado</title><style>body{font:16px/1.5 Arial,sans-serif;background:#eef3ef;margin:0;color:#173b2b}main{max-width:560px;margin:30px auto;background:#fff;border-radius:16px;padding:26px;box-shadow:0 6px 24px #0b412b1a}h1{font-size:22px;margin:0 0 6px}.ok{background:#e1f5e7;color:#0f6b38}.bad{background:#fde4e4;color:#9b1c1c}.st{padding:10px 14px;border-radius:10px;font-weight:700;margin:14px 0}dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0}dt{color:#5d7566}dd{margin:0;font-weight:600}a.btn{display:block;text-align:center;background:#1a7f45;color:#fff;text-decoration:none;padding:14px;border-radius:10px;font-weight:700;margin-top:20px}small{color:#6b7f73;display:block;margin-top:18px}</style></head><body><main>
 <h1>Verificação de certificado</h1><div>Código <b>${esc(code)}</b></div>
 ${ok?`<div class="st ${expired?'bad':'ok'}">${expired?'Certificado autêntico, mas com validade vencida':'Certificado autêntico'}</div>
 <dl><dt>Participante</dt><dd>${esc(c.Participante)}</dd>${maskCpf(c.CPF)?`<dt>CPF</dt><dd>${maskCpf(c.CPF)}</dd>`:''}<dt>Treinamento</dt><dd>${esc(c.Treinamento)}</dd><dt>Carga horária</dt><dd>${esc(c['Carga horária']||'')} h</dd><dt>Realizado em</dt><dd>${br(c.Data)}</dd>${val?`<dt>Válido até</dt><dd>${br(val)}</dd>`:''}<dt>Instrutor</dt><dd>${esc(c.Instrutor||'')}${c['Empresa do instrutor']?' — '+esc(c['Empresa do instrutor']):''}</dd><dt>Emitido por</dt><dd>${esc(farmName)}</dd></dl>
 <a class="btn" href="/api/public/certificado/${esc(code)}/pdf">Baixar certificado (PDF)</a>`
 :`<div class="st bad">${d?.cancel?'Este certificado foi cancelado.':'Certificado não encontrado. Confira o código.'}</div>`}
 <small>Verificação emitida pelo AgroVelyx /RH · Stratéchne</small></main></body></html>`;
 return new Response(html,{status:ok?200:404,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});}

/* ===================== PDF em paisagem (A4) sem biblioteca ===================== */
const W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const tw=(s,size,bold)=>{let w=0;for(const ch of String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'')){const c=ch.charCodeAt(0);const b=c>=32&&c<=126?W[c-32]:556;w+=bold?b*1.06:b;}return w*size/1000;};
const WIN={'€':128,'‚':130,'„':132,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151};
function pstr(s){let o='';for(const ch of String(s)){let c=WIN[ch]??ch.charCodeAt(0);if(c>255)c=63;const k=String.fromCharCode(c);o+=k==='\\'||k==='('||k===')'?'\\'+k:k;}return '('+o+')';}
function wrap(text,max,size,bold){const words=String(text).split(/\s+/);const lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(tw(t,size,bold)>max&&cur){lines.push(cur);cur=w;}else cur=t;}if(cur)lines.push(cur);return lines;}
function jpegFromDataUrl(u){const m=/^data:image\/jpeg;base64,(.+)$/.exec(u||'');if(!m)return null;const bin=atob(m[1]);const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
 let p=2;while(p<b.length){if(b[p]!==0xFF){p++;continue;}const mk=b[p+1];if(mk>=0xC0&&mk<=0xCF&&![0xC4,0xC8,0xCC].includes(mk)){const h=(b[p+5]<<8)|b[p+6],w=(b[p+7]<<8)|b[p+8],comp=b[p+9];return {bytes:b,w,h,comp};}p+=2+((b[p+2]<<8)|b[p+3]);}return null;}
export function buildCertPdf(d,farmName,code,origin){
 const c=d.c,t=d.t,cfg=d.cfg;const PW=842,PH=595;const ops=[];
 const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
 const text=(s,x,y,size,bold,color='#1d2b4f',align='left')=>{const w=tw(s,size,bold);const xx=align==='center'?x-w/2:align==='right'?x-w:x;ops.push(`BT ${rgb(color)} rg /${bold?'F2':'F1'} ${size} Tf ${xx.toFixed(2)} ${y.toFixed(2)} Td ${pstr(s)} Tj ET`);};
 const line=(x1,y1,x2,y2,color,w=1)=>ops.push(`${rgb(color)} RG ${w} w ${x1} ${y1} m ${x2} ${y2} l S`);
 const rect=(x,y,w,h,color,lw)=>ops.push(`${rgb(color)} RG ${lw} w ${x} ${y} ${w} ${h} re S`);
 const fill=(x,y,w,h,color)=>ops.push(`${rgb(color)} rg ${x} ${y} ${w} ${h} re f`);
 // moldura
 fill(0,0,PW,PH,'#fbfaf6');rect(18,18,PW-36,PH-36,'#1d2b4f',2.2);rect(26,26,PW-52,PH-52,'#b8964f',0.8);
 // logomarcas
 const imgs=[];const logos=[t['Logo do treinamento'],t['Logo da empresa do instrutor'],cfg['Logo da granja (JPEG)']].map(jpegFromDataUrl);
 const slots=[[70,PH-120],[PW/2-75,PH-120],[PW-220,PH-120]];
 logos.forEach((im,i)=>{if(!im||!im.w||!im.h)return;const bw=150,bh=62;const s=Math.min(bw/im.w,bh/im.h);const w=im.w*s,h=im.h*s;const [x,y]=slots[i];const name='Im'+(imgs.length+1);imgs.push({name,im});ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${(x+(bw-w)/2).toFixed(2)} ${(y+(bh-h)/2).toFixed(2)} cm /${name} Do Q`);});
 text('CERTIFICADO',PW/2,PH-170,34,true,'#1d2b4f','center');
 text('DE PARTICIPAÇÃO EM TREINAMENTO',PW/2,PH-192,11,true,'#b8964f','center');
 text('Certificamos que',PW/2,PH-228,13,false,'#3d4a63','center');
 const name=String(c.Participante||'').toUpperCase();const ns=tw(name,26,true)>PW-160?20:26;
 text(name,PW/2,PH-262,ns,true,'#1d2b4f','center');line(PW/2-230,PH-270,PW/2+230,PH-270,'#b8964f',0.8);
 const cpf=maskCpf(c.CPF);
 const body=`${cpf?'portador(a) do CPF '+cpf+', ':''}participou do treinamento "${c.Treinamento||''}", com carga horária de ${c['Carga horária']||'—'} hora(s), realizado em ${br(c.Data)}${c.Local?', em '+c.Local:''}, ministrado por ${c.Instrutor||'—'}${c['Empresa do instrutor']?' ('+c['Empresa do instrutor']+')':''}.`;
 let y=PH-300;for(const l of wrap(body,PW-200,13,false)){text(l,PW/2,y,13,false,'#3d4a63','center');y-=19;}
 if(c['Validade até']){text(`Válido até ${br(c['Validade até'])}`,PW/2,y-4,12,true,'#1d2b4f','center');}
 // assinaturas
 const sy=110;line(120,sy,350,sy,'#1d2b4f',0.8);line(PW-350,sy,PW-120,sy,'#1d2b4f',0.8);
 text(c.Instrutor||'Instrutor',235,sy-15,11,true,'#1d2b4f','center');text('Instrutor'+(c['Empresa do instrutor']?' — '+c['Empresa do instrutor']:''),235,sy-29,9,false,'#5b667d','center');
 text(cfg['Responsável pelos certificados']||farmName,PW-235,sy-15,11,true,'#1d2b4f','center');text(cfg['Cargo do responsável']||farmName,PW-235,sy-29,9,false,'#5b667d','center');
 text(`${farmName} · Emitido em ${br(c['Emitido em']||c.Data)}`,PW/2,58,9,false,'#5b667d','center');
 text(`Código de verificação: ${code} · ${origin}/api/public/certificado/${code}`,PW/2,44,8.5,false,'#5b667d','center');
 // montagem
 const enc=new TextEncoder();const chunks=[];let off=0;const offs=[];
 const push=s=>{const b=typeof s==='string'?latin1(s):s;chunks.push(b);off+=b.length;};
 const latin1=s=>{const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u;};
 const objs=[];const add=v=>{objs.push(v);return objs.length;};
 const cat=add(null),pages=add(null),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 const imgIds=imgs.map(({im})=>add({head:`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace ${im.comp===1?'/DeviceGray':im.comp===4?'/DeviceCMYK':'/DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode${im.comp===4?' /Decode [1 0 1 0 1 0 1 0]':''} /Length ${im.bytes.length} >>\nstream\n`,bin:im.bytes}));
 const st=ops.join('\n');const cont=add(`<< /Length ${latin1(st).length} >>\nstream\n${st}\nendstream`);
 const xo=imgs.length?`/XObject << ${imgs.map((x,i)=>`/${x.name} ${imgIds[i]} 0 R`).join(' ')} >>`:'';
 const page=add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> ${xo} >> /Contents ${cont} 0 R >>`);
 objs[cat-1]=`<< /Type /Catalog /Pages ${pages} 0 R >>`;objs[pages-1]=`<< /Type /Pages /Kids [${page} 0 R] /Count 1 >>`;
 const info=add(`<< /Title ${pstr('Certificado '+code)} /Producer (AgroVelyx RH) >>`);
 push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
 objs.forEach((o,i)=>{offs.push(off);push(`${i+1} 0 obj\n`);if(typeof o==='string')push(o);else{push(o.head);push(o.bin);push('\nendstream');}push('\nendobj\n');});
 const xs=off;push(`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${offs.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xs}\n%%EOF`);
 const out=new Uint8Array(off);let p=0;for(const ch of chunks){out.set(ch,p);p+=ch.length;}return out;}

/* ===================== Backup total do sistema (somente leitura) =====================
   Exporta, desta granja, todas as tabelas que têm farm_id (inclui erp_records e as tabelas agv23_/agv24_).
   Não exporta tabelas de login/senha/sessão. Só OWNER/ADMIN. */
const BACKUP_SKIP=new Set(['auth_sessions','auth_login_attempts','app_users','user_permissions','user_farm_access','access_permissions','_cf_KV','d1_migrations','sqlite_sequence']);
export async function handleBackup(req,env,u){if(!['OWNER','ADMIN'].includes(u.role))return fail('Somente o administrador pode fazer o backup total.',403);
 const db=env.DB;const t=await db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();const tables={},counts={};
 for(const {name,sql} of t.results){if(BACKUP_SKIP.has(name)||!/\bfarm_id\b/i.test(sql||''))continue;const safe=name.replace(/[^A-Za-z0-9_]/g,'');if(safe!==name)continue;
  const rows=await db.prepare(`SELECT * FROM "${safe}" WHERE farm_id=? LIMIT 100000`).bind(u.farm_id).all();tables[name]=rows.results;counts[name]=rows.results.length;}
 return json({format:'agrovelyx-backup-total',version:1,farmId:u.farm_id,farm:u.farm_name,createdAt:new Date().toISOString(),createdBy:u.username,counts,tables});}
