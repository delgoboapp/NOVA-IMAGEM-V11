import {DEFAULT_USERS,readDB,signToken,verifyToken,json,checkPassword,setCredential,isPasswordHash,loginAllowed,loginSucceeded,SECRET_MISSING} from './_shared.js';

// /api/auth
//  • login:            {username, passwordHash}
//  • trocar a própria: {action:'change', oldHash, newHash}          (precisa estar logado)
//  • gestor redefine:  {action:'reset', username, newHash}          (somente gestor)

const norm=v=>String(v||'').trim().toUpperCase();

function findUser(db,u){
  const disabled=new Set((db.disabledUsers||[]).map(norm));
  if(disabled.has(u))return null;
  return [...DEFAULT_USERS,...(db.users||[])].find(x=>norm(x.username)===u)||null;
}

async function login(context,body){
  const {env,request}=context;
  if(!(await loginAllowed(env,request,'staff')))return json({error:'Muitas tentativas. Aguarde 15 minutos e tente novamente.'},429);
  const u=norm(body.username);
  const db=await readDB(env);
  const user=findUser(db,u);
  if(!user||!(await checkPassword(env,db,u,body.passwordHash)))return json({error:'Usuário ou senha inválidos.'},401);
  await loginSucceeded(env,request,'staff');
  const profile=db.settings?.builtInUserProfiles?.[u]||{};
  const effective={...user,...profile,username:u};
  return json({token:await signToken(env,effective),username:u,role:effective.role,name:effective.name||u});
}

async function changeOwn(context,body){
  const me=await verifyToken(context.env,context.request);
  if(!me)return json({error:'Sessão inválida ou expirada.'},401);
  if(!isPasswordHash(body.newHash))return json({error:'Nova senha inválida.'},422);
  const db=await readDB(context.env);
  const u=norm(me.username);
  if(!(await checkPassword(context.env,db,u,body.oldHash)))return json({error:'Senha atual incorreta.'},403);
  await setCredential(context.env,u,body.newHash);
  return json({ok:true});
}

async function resetOther(context,body){
  const me=await verifyToken(context.env,context.request);
  if(!me)return json({error:'Sessão inválida ou expirada.'},401);
  if(me.role!=='gestor')return json({error:'Somente o gestor pode redefinir senhas.'},403);
  if(!isPasswordHash(body.newHash))return json({error:'Nova senha inválida.'},422);
  const db=await readDB(context.env);
  const u=norm(body.username);
  if(!findUser(db,u))return json({error:'Usuário não encontrado.'},404);
  await setCredential(context.env,u,body.newHash);
  return json({ok:true});
}

export async function onRequestPost(context){
  try{
    const body=await context.request.json();
    if(body.action==='change')return await changeOwn(context,body);
    if(body.action==='reset')return await resetOther(context,body);
    return await login(context,body);
  }catch(e){
    const msg=String(e?.message||'');
    return json({error:msg===SECRET_MISSING||msg.includes('binding DB')?msg:'Falha ao autenticar.'},400);
  }
}
export function onRequest(){return json({error:'Método não permitido.'},405)}
