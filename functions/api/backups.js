/* V14.6 • /api/backups — pontos de restauração, exportação e lixeira de anexos (somente GESTOR) */
import {verifyToken,json,readDB,snapshotState,ensureHistory,gunzip,countsOf,writeDB} from './_shared.js';
const err=(m,s=400)=>json({error:m},s);
async function loadSnapshot(env,id){
  const r=await env.DB.prepare('SELECT * FROM app_state_history WHERE id=?').bind(Number(id)).first();
  if(!r)return null;
  let gz=null;
  if(r.data_gz){gz=r.data_gz instanceof ArrayBuffer?new Uint8Array(r.data_gz):Uint8Array.from(r.data_gz)}
  else if(r.r2_key&&env.ANEXOS_R2){const o=await env.ANEXOS_R2.get(r.r2_key);if(o)gz=new Uint8Array(await o.arrayBuffer())}
  if(!gz)return null;
  return {meta:r,text:await gunzip(gz)};
}
export async function onRequest({request,env}){
  const u=await verifyToken(env,request);
  if(!u)return err('Sessão inválida.',401);
  if(String(u.role).toLowerCase()!=='gestor')return err('Apenas o GESTOR acessa as cópias de segurança.',403);
  if(!env.DB)return err('Binding DB ausente.',500);
  try{
    await ensureHistory(env);
    const url=new URL(request.url),action=url.searchParams.get('action')||'status';
    if(request.method==='GET'&&action==='status'){
      const list=(await env.DB.prepare('SELECT id,created_at,reason,by_user,raw_bytes,gz_bytes,counts,r2_key FROM app_state_history ORDER BY id DESC LIMIT 100').all()).results.map(r=>({...r,counts:safeJson(r.counts)}));
      let trash=[];try{trash=(await env.DB.prepare('SELECT id,kind,nome,deleted_at,deleted_by,restored_at FROM anexos_lixeira WHERE restored_at IS NULL ORDER BY id DESC LIMIT 200').all()).results}catch{}
      const cur=await env.DB.prepare('SELECT data,updated_at FROM app_state WHERE id=1').first();
      return json({ok:true,snapshots:list,trash,current:{updated_at:cur?.updated_at||null,bytes:cur?.data?.length||0,counts:cur?.data?countsOf(JSON.parse(cur.data)):{}},secretConfigured:!!env.NOVA_IMAGEM_SECRET&&String(env.NOVA_IMAGEM_SECRET).length>=24,r2Bound:!!env.ANEXOS_R2});
    }
    if(request.method==='POST'&&action==='snapshot'){
      const id=await snapshotState(env,'MANUAL',u.username,{force:true});
      return id?json({ok:true,id}):err('Não foi possível criar o ponto de restauração.',500);
    }
    if(request.method==='GET'&&action==='download'){
      const s=await loadSnapshot(env,url.searchParams.get('id'));if(!s)return err('Ponto de restauração não encontrado.',404);
      return new Response(s.text,{headers:{'content-type':'application/json; charset=utf-8','content-disposition':`attachment; filename="nova-imagem-ponto-${s.meta.id}-${s.meta.created_at.slice(0,10)}.json"`,'cache-control':'no-store'}});
    }
    if(request.method==='GET'&&action==='export'){
      const row=await env.DB.prepare('SELECT data FROM app_state WHERE id=1').first();
      return new Response(row?.data||'{}',{headers:{'content-type':'application/json; charset=utf-8','content-disposition':`attachment; filename="nova-imagem-estado-atual-${new Date().toISOString().slice(0,10)}.json"`,'cache-control':'no-store'}});
    }
    if(request.method==='POST'&&action==='restore'){
      const body=await request.json().catch(()=>({}));
      if(body.confirm!=='RESTAURAR')return err('Confirmação ausente.');
      const s=await loadSnapshot(env,body.id);if(!s)return err('Ponto de restauração não encontrado.',404);
      let state;try{state=JSON.parse(s.text)}catch{return err('Ponto de restauração corrompido.',422)}
      if(!state||typeof state!=='object'||!Array.isArray(state.orders)||!Array.isArray(state.clients))return err('Ponto de restauração inválido.',422);
      await snapshotState(env,'PRE-RESTAURACAO',u.username,{force:true}); // o estado atual também fica guardado
      const cur=await env.DB.prepare('SELECT updated_at FROM app_state WHERE id=1').first();
      const next=new Date().toISOString();state.updatedAt=next;
      const r=await env.DB.prepare('UPDATE app_state SET data=?,updated_at=? WHERE id=1 AND updated_at IS ?').bind(JSON.stringify(state),next,cur?.updated_at??null).run();
      if(r.meta?.changes!==1)return err('O sistema foi alterado durante a restauração. Tente novamente.',409);
      return json({ok:true,restoredFrom:s.meta.created_at});
    }
    if(request.method==='POST'&&action==='trash-restore'){
      const body=await request.json().catch(()=>({}));
      const t=await env.DB.prepare('SELECT * FROM anexos_lixeira WHERE id=? AND restored_at IS NULL').bind(Number(body.id)).first();
      if(!t)return err('Item da lixeira não encontrado.',404);
      const obj=await env.ANEXOS_R2.get(t.trash_key);if(!obj)return err('Arquivo não está mais na lixeira.',410);
      const row=JSON.parse(t.row_json),cols=Object.keys(row);
      if(!/^[a-z0-9_]+$/.test(t.tabela)||!cols.every(c=>/^[a-z0-9_]+$/.test(c)))return err('Registro inválido.',422);
      await env.ANEXOS_R2.put(t.orig_key,obj.body,{httpMetadata:obj.httpMetadata});
      await env.DB.prepare(`INSERT OR REPLACE INTO ${t.tabela} (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`).bind(...cols.map(c=>row[c])).run();
      await env.DB.prepare('UPDATE anexos_lixeira SET restored_at=? WHERE id=?').bind(new Date().toISOString(),t.id).run();
      await env.ANEXOS_R2.delete(t.trash_key);
      return json({ok:true});
    }
    return err('Ação desconhecida.');
  }catch(e){console.error('backups',e);return err(e?.message||'Erro nas cópias de segurança.',500)}
}
function safeJson(s){try{return JSON.parse(s)}catch{return {}}}
