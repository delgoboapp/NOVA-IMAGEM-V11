import {readDB,writeDB,verifyToken,json,forClient,setCredential,isPasswordHash} from './_shared.js';
import {portalAnalyticsFor,portalMigrated,PORTAL_SLIM} from './_portal-analytics.js';
export async function onRequestGet(context){const user=await verifyToken(context.env,context.request);if(!user)return json({error:'Sessão inválida ou expirada.'},401);try{const db=await readDB(context.env);const out=forClient(db,user);if(user.role==='gestor')out.portalAnalytics=await portalAnalyticsFor(context.env,db);return json(out)}catch(e){return json({error:e?.message||'Não foi possível carregar os dados.'},500)}}
export async function onRequestPost(context){const user=await verifyToken(context.env,context.request);if(!user)return json({error:'Sessão inválida ou expirada.'},401);try{const incoming=await context.request.json(),current=await readDB(context.env);if(!incoming||typeof incoming!=='object'||!Array.isArray(incoming.orders)||!Array.isArray(incoming.clients)||!Array.isArray(incoming.quotes))return json({error:'Estado incompleto recusado.'},422);if(current.updatedAt&&incoming.updatedAt!==current.updatedAt)return json({error:'Outra sessão alterou o banco. Recarregue a página antes de salvar.'},409);for(const key of ['orders','clients','quotes']){if((current[key]||[]).length>0&&incoming[key].length===0)return json({error:'Proteção D1: tentativa de zerar '+key+' bloqueada.'},409)}
// SEGURANÇA V14.6: senhas nunca chegam pelo /api/data. Mantém as do banco; usuário NOVO com senha
// vira credencial protegida (gravada só depois que o salvamento der certo).
const newCredentials=[];
{const before=new Map((current.users||[]).map(x=>[String(x.username||'').trim().toUpperCase(),x]));
 if(Array.isArray(incoming.users))incoming.users=incoming.users.map(x=>{if(!x||typeof x!=='object')return x;const key=String(x.username||'').trim().toUpperCase();const {hash,...rest}=x;const old=before.get(key);if(old){return old.hash?{...rest,hash:old.hash}:rest}if(isPasswordHash(hash))newCredentials.push([key,hash]);return rest});}
incoming.settings=incoming.settings&&typeof incoming.settings==='object'?incoming.settings:{};
if(current.settings?.userPasswordOverrides)incoming.settings.userPasswordOverrides=current.settings.userPasswordOverrides;else delete incoming.settings.userPasswordOverrides;
// Contagem de visitas do portal agora fica em tabelas próprias; o navegador não altera mais este campo.
incoming.portalAnalytics=(await portalMigrated(context.env))?PORTAL_SLIM:(current.portalAnalytics||{});// Não permitir remover nem alterar registros de auditoria existentes.
const previousAudit=current.auditLog||[];
const currentIds=new Set((incoming.auditLog||[]).map(x=>String(x.id)));
// Eventos anteriores são recuperados do D1, nunca da cópia enviada pelo navegador.
const changes=[];
const now=new Date().toISOString();
const logChange=(area,action,reference,detail)=>changes.push({id:crypto.randomUUID(),at:now,by:user.username,area,action,reference,detail});
const priorRates=JSON.stringify(current.settings?.cardInstallmentRates||{}),nextRates=JSON.stringify(incoming.settings?.cardInstallmentRates||{});
if(user.role==='gestor'&&priorRates!==nextRates){
 const rates=incoming.settings?.cardInstallmentRates||{};
 for(let i=1;i<=18;i++){const v=rates[String(i)];if(!Number.isFinite(Number(v))||v===''||v==null||Number(v)<0||Number(v)>=100)return json({error:'Configure todas as taxas do cartão (1x a 18x) entre 0 e 99,99%.'},422)}
 logChange('FINANCEIRO','TAXAS ALTERADAS','1x a 18x','Anterior: '+priorRates+' | Novo: '+nextRates);
}
const keys=new Set([...Object.keys(current.settings?.personalQuoteProfiles||{}),...Object.keys(incoming.settings?.personalQuoteProfiles||{})]);
for(const k of keys){const old=Number(current.settings?.personalQuoteProfiles?.[k]?.marginPercent??0),v=Number(incoming.settings?.personalQuoteProfiles?.[k]?.marginPercent??0);if(old!==v){if(user.role!=='gestor'&&k!==String(user.username||'').toUpperCase())return json({error:'Não é permitido alterar o markup de terceiros.'},403);logChange('PERFIL','MARKUP ALTERADO',k,old+'% → '+v+'%')}}
if(user.role!=='gestor'){incoming.wholesaleClients=current.wholesaleClients||[];incoming.wholesaleSales=current.wholesaleSales||[];incoming.users=current.users||[];incoming.disabledUsers=current.disabledUsers||[];incoming.priceConfig=current.priceConfig||null;incoming.products=current.products||[];incoming.suppliers=current.suppliers||[];incoming.payables=current.payables||[];// Usuários não gestores podem alterar APENAS as próprias preferências de perfil.
// A tabela de preços, os perfis de terceiros e as demais configurações continuam protegidos.
const username=String(user.username||'').trim().toUpperCase();
const incomingSettings=incoming.settings&&typeof incoming.settings==='object'?incoming.settings:{};
const ownProfile=incomingSettings.personalQuoteProfiles?.[username];
incoming.settings={...(current.settings||{})};
if(ownProfile&&typeof ownProfile==='object'&&!Array.isArray(ownProfile)){
  const margin=Number(ownProfile.marginPercent);
  if(!Number.isFinite(margin)||margin<0||margin>60) return json({error:'Acréscimo do perfil deve estar entre 0% e 60%.'},422);
  const customBrand=ownProfile.customBrand===true;
  const name=String(ownProfile.name||'').slice(0,120);
  const address=String(ownProfile.address||'').slice(0,250);
  const logo=String(ownProfile.logo||'');
  if(customBrand&&(!name.trim()||!address.trim()))return json({error:'Nome e endereço são obrigatórios para identidade personalizada.'},422);
  if(logo.length>350000||(logo&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo)))return json({error:'Logomarca inválida.'},422);
  const profiles={...(current.settings?.personalQuoteProfiles||{})};
  profiles[username]={...(profiles[username]||{}),marginPercent:margin,customBrand,name,address,logo};
  incoming.settings.personalQuoteProfiles=profiles;
}
incoming.customerFeedback=current.customerFeedback||[];incoming.inspirations=current.inspirations||[];incoming.blogPosts=current.blogPosts||[];incoming.candidates=current.candidates||[];incoming.jobs=current.jobs||[]}const previousAuditIds=new Set(previousAudit.map(x=>String(x.id)));
const submittedNew=(incoming.auditLog||[]).filter(x=>x&&typeof x==='object'&&!previousAuditIds.has(String(x.id))).map(x=>({...x,by:user.username,at:new Date().toISOString()})).slice(0,50);
incoming.auditLog=[...changes,...submittedNew,...previousAudit].slice(0,5000);
const saved=await writeDB(context.env,incoming,{user:user.username});for(const [u,h] of newCredentials)await setCredential(context.env,u,h);return json({ok:true,updatedAt:saved.updatedAt})}catch(e){return json({error:e?.message||'Não foi possível salvar os dados.'},400)}}
export function onRequest(){return json({error:'Método não permitido.'},405)}
