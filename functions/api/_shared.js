export const DEFAULT_USERS = [
  { username:'DCORATTA', name:'FERNANDA', role:'sales', hash:'1b33ff3ee1d5d1b8e554539c161eca70bebc9fefbd12b9c356113cd4707a54cd', commission:5, permissions:['quote','quotes','clients','orders','install','agenda'], builtIn:true },
  { username:'GARCIELLO', name:'JULIANO', role:'sales', hash:'d38c33f73addbeb5c2842d06a574650df43ec71962bf04c68d980b18542cb32c', commission:5, permissions:['quote','quotes','clients','orders','install','agenda'], builtIn:true },
  { username:'DECORE', name:'RONALDO', role:'sales', hash:'3078fe957a67442ab5a31ec2b22587e9262a6470746dd29b683a39d03f6260e5', commission:5, permissions:['quote','quotes','clients','orders','install','agenda'], builtIn:true },
  { username:'DINHO', name:'ODENIR JOSE FONTANA FILHO', role:'sales', hash:'81d4d328b1897bb1ba9e9217f98b5fbacb5624422c10144b3c9f81d50c701eaa', commission:5, permissions:['quote','quotes','clients','orders','install','agenda'], builtIn:true },
  { username:'VENDAS', name:'VENDEDOR', role:'sales', hash:'f0d37b52eb46c7248fe21233b4bfb0a16de4944d9e611a62f3b7feb6d4a53550', commission:5, permissions:['quote','quotes','clients','orders','install','agenda'], builtIn:true },
  { username:'VENDAS1', name:'Vendas 1', role:'sales', hash:'1602b4048b35882a346c6887360d0343cde72797314f81a36065c71320562615', builtIn:true },
  { username:'VENDAS2', name:'Vendas 2', role:'sales', hash:'68d31642d5ee64f81c7706f66f82a8041540bd682d0318634a45614385a7a322', builtIn:true },
  { username:'GESTOR', name:'Gestor', role:'gestor', hash:'c4240fe88a529a7242f70c1faef6e41697368c175499a49910fef9813585e7a3', builtIn:true },
  { username:'ERIC.DELGOBO', name:'Eric Luiz Delgobo', role:'gestor', hash:'c4240fe88a529a7242f70c1faef6e41697368c175499a49910fef9813585e7a3', builtIn:true },
  { username:'LUIZ.SERGIO', name:'Luiz Sergio Delgobo', role:'gestor', hash:'e3961846e5b6bf7d0afb975960d838306df6ccf09afe952150b534fbd8932647', builtIn:true }
];

const EMPTY_DB = () => ({
  quotes:[], orders:[], clients:[], wholesaleClients:[], wholesaleSales:[], users:[], disabledUsers:[], products:[], suppliers:[], payables:[], purchaseOrders:[], reworks:[], agenda:[], purchaseAlerts:[], auditLog:[], attachments:[], customerFeedback:[], discountApprovals:[], userAlerts:[], inspirations:[], blogPosts:[], candidates:[], jobs:[], portalAnalytics:{views:0,visitors:0,interactions:0,events:{},visitorIds:[]},
  priceConfig:null, settings:{}, updatedAt:null
});

export function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}})}

async function ensureSchema(env){
  if(!env.DB) throw new Error('D1 binding DB não configurado.');
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT)`).run();
}

function normalize(parsed={}){
  const base=EMPTY_DB();
  for(const k of ['quotes','orders','clients','wholesaleClients','wholesaleSales','users','disabledUsers','products','suppliers','payables','purchaseOrders','reworks','agenda','purchaseAlerts','auditLog','attachments','customerFeedback','discountApprovals','userAlerts','inspirations','blogPosts','candidates','jobs']) base[k]=Array.isArray(parsed[k])?parsed[k]:[];
  base.priceConfig=parsed.priceConfig&&typeof parsed.priceConfig==='object'?parsed.priceConfig:null;
  base.settings=parsed.settings&&typeof parsed.settings==='object'?parsed.settings:{};
  base.portalAnalytics=parsed.portalAnalytics&&typeof parsed.portalAnalytics==='object'?parsed.portalAnalytics:{views:0,visitors:0,interactions:0,events:{},visitorIds:[]};
  base.updatedAt=parsed.updatedAt||null;
  return base;
}

export async function readDB(env){
  await ensureSchema(env);
  const row=await env.DB.prepare('SELECT data FROM app_state WHERE id = 1').first();
  if(!row?.data) return EMPTY_DB();
  try{return normalize(JSON.parse(row.data))}catch{return EMPTY_DB()}
}

export async function writeDB(env,db){
  await ensureSchema(env);
  const clean=normalize(db);
  clean.updatedAt=new Date().toISOString();
  const existing=await env.DB.prepare('SELECT data,updated_at FROM app_state WHERE id=1').first();
  if(existing?.data){
    let before;
    try{before=JSON.parse(existing.data)}catch{throw new Error('Banco inválido. Gravação bloqueada.')} 
    for(const key of ['orders','clients','quotes']){
      if(Array.isArray(before[key])&&before[key].length>0&&(!Array.isArray(db[key])||db[key].length===0))throw new Error('Proteção D1: '+key+' não pode ser esvaziado.');
    }
    const previous=existing.updated_at||before.updatedAt||null;
    const expected=db.updatedAt||null;
    if(previous!==expected)throw new Error('Conflito de versão D1. Recarregue o sistema.');
    const result=await env.DB.prepare('UPDATE app_state SET data=?,updated_at=? WHERE id=1 AND updated_at IS ?').bind(JSON.stringify(clean),clean.updatedAt,existing.updated_at).run();
    if(result.meta?.changes!==1)throw new Error('Concorrência detectada. Gravação recusada.');
  }else{
    await env.DB.prepare('INSERT INTO app_state (id,data,updated_at) VALUES (1,?,?)').bind(JSON.stringify(clean),clean.updatedAt).run();
  }
  return clean;
}

function bytesToB64Url(bytes){let binary='';for(const b of bytes) binary+=String.fromCharCode(b);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'')}
function b64UrlToBytes(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const binary=atob(s);return Uint8Array.from(binary,c=>c.charCodeAt(0))}
function encodePayload(obj){return bytesToB64Url(new TextEncoder().encode(JSON.stringify(obj)))}
async function hmac(secret,body){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(body)))}
// A chave secreta é OBRIGATÓRIA. Sem ela, ninguém consegue logar (antes havia uma chave padrão
// escrita no código, que permitia a quem lesse o código criar um login falso de gestor).
export const SECRET_MISSING='Configuração de segurança ausente: cadastre a variável NOVA_IMAGEM_SECRET no Cloudflare (mínimo 32 caracteres).';
function secret(env){const s=String(env.NOVA_IMAGEM_SECRET||'');if(s.length<32||s==='nova-imagem-erp-v8-change-this-secret')throw new Error(SECRET_MISSING);return s}
export async function signToken(env,user){const p={u:user.username,r:user.role,n:user.name||user.username,exp:Date.now()+12*60*60*1000};const body=encodePayload(p);const sig=bytesToB64Url(await hmac(secret(env),body));return `${body}.${sig}`}
function safeEqual(a,b){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a[i]^b[i];return x===0}
export async function verifyToken(env,request){try{const h=request.headers.get('authorization')||'';const token=h.startsWith('Bearer ')?h.slice(7):'';const [body,sigText]=token.split('.');if(!body||!sigText)return null;const expected=await hmac(secret(env),body),provided=b64UrlToBytes(sigText);if(!safeEqual(expected,provided))return null;const p=JSON.parse(new TextDecoder().decode(b64UrlToBytes(body)));if(!p.exp||p.exp<Date.now())return null;return {username:p.u,role:p.r,name:p.n}}catch{return null}}


/* ===================== SENHAS (V14.6 SEGURANÇA) =====================
   O navegador envia o SHA-256 da senha. No servidor, guardamos esse valor
   protegido com sal individual + chave secreta (HMAC) na tabela ni_credentials,
   que NUNCA é enviada ao navegador. Usuários antigos migram sozinhos no 1º login. */
const HEX64=/^[a-f0-9]{64}$/i;
export function isPasswordHash(v){return typeof v==='string'&&HEX64.test(v)}
const toHex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
async function ensureCredentials(env){await env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_credentials (username TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, updated_at TEXT NOT NULL)').run()}
async function protect(env,salt,clientHash){return toHex(await hmac(secret(env),'pw1:'+salt+':'+String(clientHash).toLowerCase()))}
function sameText(a,b){a=String(a||'');b=String(b||'');if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0}
export async function setCredential(env,username,clientHash){
  if(!isPasswordHash(clientHash))throw new Error('Senha inválida.');
  await ensureCredentials(env);
  const u=String(username||'').trim().toUpperCase();
  const salt=toHex(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.prepare('INSERT INTO ni_credentials(username,salt,hash,updated_at) VALUES(?,?,?,?) ON CONFLICT(username) DO UPDATE SET salt=excluded.salt,hash=excluded.hash,updated_at=excluded.updated_at').bind(u,salt,await protect(env,salt,clientHash),new Date().toISOString()).run();
}
/** Confere a senha. Ordem: credencial nova → senha antiga (migra automaticamente). */
export async function checkPassword(env,db,username,clientHash){
  if(!isPasswordHash(clientHash))return false;
  await ensureCredentials(env);
  const u=String(username||'').trim().toUpperCase();
  const row=await env.DB.prepare('SELECT salt,hash FROM ni_credentials WHERE username=?').bind(u).first();
  if(row)return sameText(await protect(env,row.salt,clientHash),row.hash);
  const custom=(db.users||[]).find(x=>String(x.username||'').trim().toUpperCase()===u);
  const builtIn=DEFAULT_USERS.find(x=>x.username===u);
  const legacy=db.settings?.userPasswordOverrides?.[u]||(builtIn?builtIn.hash:custom?.hash);
  if(!legacy||!sameText(String(legacy).toLowerCase(),String(clientHash).toLowerCase()))return false;
  await setCredential(env,u,clientHash);
  return true;
}

/* ===================== LIMITE DE TENTATIVAS DE LOGIN ===================== */
export async function loginAllowed(env,request,scope){
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_login_attempts (k TEXT PRIMARY KEY, attempts INTEGER NOT NULL, window_start INTEGER NOT NULL)').run();
  const k=scope+':'+(request.headers.get('CF-Connecting-IP')||'unknown'),now=Date.now();
  const row=await env.DB.prepare('SELECT attempts,window_start FROM ni_login_attempts WHERE k=?').bind(k).first();
  if(!row||now-Number(row.window_start)>15*60*1000){await env.DB.prepare('INSERT INTO ni_login_attempts(k,attempts,window_start) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET attempts=1,window_start=excluded.window_start').bind(k,now).run();return true}
  if(Number(row.attempts)>=10)return false;
  await env.DB.prepare('UPDATE ni_login_attempts SET attempts=attempts+1 WHERE k=?').bind(k).run();
  return true;
}
export async function loginSucceeded(env,request,scope){const k=scope+':'+(request.headers.get('CF-Connecting-IP')||'unknown');await env.DB.prepare('DELETE FROM ni_login_attempts WHERE k=?').bind(k).run()}

/* ===================== O QUE CADA PERFIL RECEBE ===================== */
// Áreas exclusivas do gestor. O servidor já impedia não-gestores de ALTERAR estes dados;
// agora eles também deixam de ser ENVIADOS a quem não é gestor.
export const GESTOR_ONLY_KEYS=['payables','suppliers','wholesaleClients','wholesaleSales','candidates','auditLog','portalAnalytics'];
export function forClient(db,user){
  const out={...db,settings:{...(db.settings||{})}};
  delete out.settings.userPasswordOverrides;
  out.users=(db.users||[]).map(({hash,...rest})=>rest);
  if(user?.role!=='gestor')for(const k of GESTOR_ONLY_KEYS)delete out[k];
  return out;
}
