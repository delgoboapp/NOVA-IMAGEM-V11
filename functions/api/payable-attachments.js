// V14.11.0 — anexos de Contas a Pagar (boleto / NF) no R2.
// Tabela própria no D1 (ni_payable_attachments), criada automaticamente.
import {verifyToken,json,trashAttachment} from './_shared.js';
const error=(message,status=400)=>json({error:message},status);
const safeName=s=>String(s||'arquivo').replace(/[\\/\r\n<>"']/g,'_').slice(0,180);
const ALLOW={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',xml:'application/xml'};
const INLINE=['application/pdf','image/png','image/jpeg','image/webp'];
export async function onRequest({env,request}){
 const u=await verifyToken(env,request);if(!u)return error('Sessão inválida',401);
 if(u.role!=='gestor')return error('Apenas gestores podem acessar anexos de contas a pagar',403);
 try{
  if(!env.ANEXOS_R2||!env.DB)throw Error('Configure DB e ANEXOS_R2 no Cloudflare.');
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_payable_attachments (id TEXT PRIMARY KEY,payable_id TEXT NOT NULL,original_name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,r2_key TEXT NOT NULL,username TEXT NOT NULL,created_at TEXT NOT NULL)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_ni_payable_att ON ni_payable_attachments(payable_id)').run();
  const url=new URL(request.url),action=url.searchParams.get('action')||'list';
  if(request.method==='GET'&&action==='list'){
   const pid=String(url.searchParams.get('payable')||'');
   const rows=(await env.DB.prepare('SELECT id,payable_id,original_name AS name,mime,size,username,created_at FROM ni_payable_attachments WHERE payable_id=? ORDER BY created_at').bind(pid).all()).results;
   return json({attachments:rows});
  }
  if(request.method==='GET'&&['view','download'].includes(action)){
   const row=await env.DB.prepare('SELECT * FROM ni_payable_attachments WHERE id=?').bind(url.searchParams.get('id')).first();if(!row)return error('Anexo inexistente',404);
   const obj=await env.ANEXOS_R2.get(row.r2_key);if(!obj)return error('Arquivo não localizado',404);
   const inline=action==='view'&&INLINE.includes(row.mime);
   return new Response(obj.body,{headers:{'Content-Type':row.mime,'Content-Disposition':`${inline?'inline':'attachment'}; filename="anexo"; filename*=UTF-8''${encodeURIComponent(row.original_name)}`,'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(request.method==='POST'&&action==='upload'){
   const form=await request.formData(),file=form.get('file'),pid=String(form.get('payableId')||'').trim();
   if(!/^[a-zA-Z0-9_-]{3,100}$/.test(pid))return error('Título inválido');
   if(!file||typeof file.stream!=='function')return error('Anexe um arquivo');
   if(!file.size||file.size>15*1024*1024)return error('Arquivo vazio ou maior que 15 MB');
   const ext=String(file.name).split('.').pop().toLowerCase();
   if(!ALLOW[ext])return error('Tipo não permitido. Use PDF, JPG, PNG, WEBP ou XML.');
   const id=crypto.randomUUID(),key='contas-a-pagar/'+pid+'/'+id,name=safeName(file.name),mime=ALLOW[ext];
   await env.ANEXOS_R2.put(key,file.stream(),{httpMetadata:{contentType:mime}});
   try{await env.DB.prepare('INSERT INTO ni_payable_attachments VALUES(?,?,?,?,?,?,?,?)').bind(id,pid,name,mime,file.size,key,u.username,new Date().toISOString()).run()}
   catch(e){await env.ANEXOS_R2.delete(key);throw e}
   return json({ok:true,id,name});
  }
  if(request.method==='DELETE'&&action==='delete'){
   const row=await env.DB.prepare('SELECT * FROM ni_payable_attachments WHERE id=?').bind(url.searchParams.get('id')).first();if(!row)return error('Não encontrado',404);
   await trashAttachment(env,{kind:'conta-a-pagar',table:'ni_payable_attachments',row,by:u.username});
   return json({ok:true});
  }
  return error('Método não permitido',405);
 }catch(e){return error(e.message||'Falha nos anexos',500)}
}
