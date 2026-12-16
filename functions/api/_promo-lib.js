// V19.8.0 — Portal promocional (white label): base compartilhada entre /api/promo (Eric) e /api/parceiro.
// Separado do ERP de propósito, para poder virar produto da Stratéchne depois.
import {json,readDB} from './_shared.js';

export const OWNER='ERIC.DELGOBO';
export const error=(m,s=400)=>json({error:m},s);
export {json};

/* ---------- horário de Brasília (UTC-3, sem horário de verão) ---------- */
export function nowLocal(){const d=new Date(Date.now()-3*3600e3);return d.toISOString().slice(0,16)} // AAAA-MM-DDTHH:MM
export const todayLocal=()=>nowLocal().slice(0,10);
const isoNow=()=>new Date().toISOString();
export const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,16);

/* ---------- textos padrão ---------- */
export const DEFAULT_MSG=`Olá, [cliente]! 🎉

Obrigado por comprar na Nova Imagem Cortinas e Persianas!

Sua compra garantiu [quantidade] [brinde] ([descricao]) na promoção em parceria com a [parceiro].

📅 Retirada: [data_retirada], das [hora_inicio] às [hora_fim]
📍 Local: [parceiro], [endereco]
🎟️ Seu voucher: [voucher]

Na retirada, informe o número do voucher e os 4 últimos dígitos do seu CPF.

⚠️ NÃO SERÁ POSSÍVEL RETIRAR O BRINDE FORA DA DATA E HORA ESTIPULADAS! NA DATA E HORA LIMITE, O SISTEMA DE RETIRADA DE BRINDES SERÁ DESATIVADO AUTOMATICAMENTE.

Bom apetite! 😋`;
export const DEFAULT_REMINDER=`Olá, [cliente]! Amanhã, [data_retirada], é o dia de retirar seu brinde: [quantidade] [brinde], na [parceiro], das [hora_inicio] às [hora_fim].
📍 [endereco]
🎟️ Voucher: [voucher] (leve também os 4 últimos dígitos do seu CPF)
⚠️ Fora desse horário não será possível retirar.`;

/* ---------- banco ---------- */
let ready=false;
export async function setup(env){
  if(ready)return;
  if(!env.DB)throw Error('Binding DB ausente');
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_pp_partners (id TEXT PRIMARY KEY,name TEXT NOT NULL,legal_name TEXT,cnpj TEXT,phone TEXT,email TEXT,address TEXT,color TEXT,logo TEXT,login TEXT,pass_hash TEXT,pass_salt TEXT,created_at TEXT NOT NULL,updated_at TEXT)`),
    env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS idx_ni_pp_partner_login ON ni_pp_partners(login) WHERE login IS NOT NULL`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_pp_promos (id TEXT PRIMARY KEY,partner_id TEXT NOT NULL,name TEXT NOT NULL,gift_name TEXT NOT NULL,gift_description TEXT,gift_value REAL NOT NULL DEFAULT 0,rule REAL NOT NULL DEFAULT 2800,max_per_client INTEGER NOT NULL DEFAULT 3,gift_limit INTEGER,valid_from TEXT NOT NULL,valid_to TEXT NOT NULL,pickup_date TEXT NOT NULL,pickup_start TEXT NOT NULL,pickup_end TEXT NOT NULL,extended_until TEXT,active INTEGER NOT NULL DEFAULT 0,finalized_at TEXT,msg_template TEXT,reminder_template TEXT,contract_fields TEXT,contract_text TEXT,created_at TEXT NOT NULL,updated_at TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_pp_vouchers (promo_id TEXT NOT NULL,order_no TEXT NOT NULL,client TEXT NOT NULL,document TEXT,phone TEXT,order_value REAL NOT NULL DEFAULT 0,kits INTEGER NOT NULL DEFAULT 0,kits_auto INTEGER NOT NULL DEFAULT 0,retirados INTEGER NOT NULL DEFAULT 0,cancelled_at TEXT,msg_sent_at TEXT,reminder_sent_at TEXT,added_at TEXT NOT NULL,added_by TEXT,PRIMARY KEY(promo_id,order_no))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_pp_retiradas (id INTEGER PRIMARY KEY AUTOINCREMENT,promo_id TEXT NOT NULL,order_no TEXT NOT NULL,qty INTEGER NOT NULL,at TEXT NOT NULL,by TEXT,by_kind TEXT)`)
  ]);
  // Pré-cadastro: Nelore Brasil + promoção KIT ALMOÇO (só na primeira vez).
  const has=await env.DB.prepare('SELECT COUNT(*) AS n FROM ni_pp_partners').first();
  if(!Number(has?.n)){
    const pid='nelore-brasil';
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO ni_pp_partners(id,name,legal_name,cnpj,phone,email,address,color,logo,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)`)
        .bind(pid,'NELORE BRASIL','Nelore Brasil Comércio de Carnes LTDA','61.916.062/0001-32','(42) 99843-8685','contato.nelorebrasil@gmail.com','Rua Siqueira Campos, 1998 — Cara Cara, Ponta Grossa/PR, CEP 84033-000','#9e0b0f','/promo/logos/nelore-brasil.png',isoNow()),
      env.DB.prepare(`INSERT INTO ni_pp_promos(id,partner_id,name,gift_name,gift_description,gift_value,rule,max_per_client,gift_limit,valid_from,valid_to,pickup_date,pickup_start,pickup_end,active,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)`)
        .bind('kit-almoco-2027',pid,'KIT ALMOÇO — NELORE BRASIL','KIT ALMOÇO','carne assada + arroz + maionese',0,2800,3,null,'2027-01-08','2027-01-16','2027-01-17','09:00','17:00',isoNow())
    ]);
  }
  ready=true;
}

/* ---------- fases da promoção ---------- */
export function phase(p,now=nowLocal()){
  const today=now.slice(0,10);
  const start=`${p.pickup_date}T${p.pickup_start}`,end=`${p.pickup_date}T${p.pickup_end}`;
  const until=p.extended_until&&p.extended_until>end?p.extended_until:end;
  const finalized=!!p.finalized_at;
  const inValidity=today>=p.valid_from&&today<=p.valid_to;
  const validityEnded=today>p.valid_to;
  const pickupOpen=!finalized&&now>=start&&now<until;
  const pickupClosed=!finalized&&now>=until;
  let code,label;
  if(finalized){code='finalizada';label='FINALIZADA'}
  else if(pickupClosed){code='retirada_encerrada';label='RETIRADA ENCERRADA'}
  else if(pickupOpen){code='retirada_aberta';label='RETIRADA ABERTA'}
  else if(validityEnded){code='aguardando_retirada';label='AGUARDANDO RETIRADA'}
  else if(p.active&&inValidity){code='ativa';label='ATIVA'}
  else if(p.active){code='ativada';label=today<p.valid_from?'ATIVADA — AGUARDANDO INÍCIO':'ATIVADA'}
  else {code='inativa';label='INATIVA'}
  return {code,label,inValidity,validityEnded,pickupOpen,pickupClosed,finalized,promoButton:!!p.active&&inValidity&&!finalized,pickupUntil:until,contractAvailable:validityEnded};
}

export const digits=v=>String(v||'').replace(/\D/g,'');
export const key4=doc=>{const d=digits(doc);return d.length>=4?d.slice(-4):''};
export const kitsFor=(value,p)=>Math.max(0,Math.min(Number(p.max_per_client||3),Math.floor(Number(value||0)/Number(p.rule||2800)+1e-9)));

/* Pedido excluído no ERP → voucher cancelado (se ainda não retirou nada). */
export async function syncCancelled(env,promoId){
  const rows=(await env.DB.prepare('SELECT order_no FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL AND retirados=0').bind(promoId).all()).results||[];
  if(!rows.length)return;
  const db=await readDB(env);
  const alive=new Set((db.orders||[]).map(o=>String(Number(o.numero))));
  if(!alive.size)return; // proteção: base vazia/indisponível não cancela nada
  const gone=rows.filter(r=>!alive.has(String(r.order_no)));
  if(gone.length)await env.DB.batch(gone.map(r=>env.DB.prepare('UPDATE ni_pp_vouchers SET cancelled_at=? WHERE promo_id=? AND order_no=?').bind(isoNow(),promoId,r.order_no)));
}

export async function getPromo(env,id){return env.DB.prepare('SELECT * FROM ni_pp_promos WHERE id=?').bind(id).first()}
export async function getPartner(env,id){return env.DB.prepare('SELECT * FROM ni_pp_partners WHERE id=?').bind(id).first()}
export const publicPartner=p=>p&&({id:p.id,name:p.name,legal_name:p.legal_name,cnpj:p.cnpj,phone:p.phone,email:p.email,address:p.address,color:p.color||'#9e0b0f',logo:p.logo||'',login:p.login||'',hasLogin:!!p.pass_hash});

export async function summary(env,p){
  const v=(await env.DB.prepare(`SELECT COUNT(*) AS clients,COALESCE(SUM(kits),0) AS kits,COALESCE(SUM(retirados),0) AS retirados,COALESCE(SUM(order_value),0) AS vendas FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL`).bind(p.id).first())||{};
  const kits=Number(v.kits||0),ret=Number(v.retirados||0),val=Number(p.gift_value||0);
  return {clients:Number(v.clients||0),kits,retirados:ret,aRetirar:Math.max(0,kits-ret),vendas:Number(v.vendas||0),valorBrinde:val,aPagar:Math.round(ret*val*100)/100,previsto:Math.round(kits*val*100)/100,limite:p.gift_limit==null?null:Number(p.gift_limit)};
}

/* ---------- retirada (usada pelos dois portais) ---------- */
export async function doRetirada(env,p,{order,key,qty,by,kind}){
  const ph=phase(p);
  if(!ph.pickupOpen)return error(ph.finalized?'Promoção finalizada.':ph.pickupClosed?'Retiradas encerradas: o horário limite já passou.':`Retiradas só em ${p.pickup_date.split('-').reverse().join('/')}, das ${p.pickup_start} às ${p.pickup_end}.`);
  const no=String(Number(digits(order))||'');
  const v=no&&await env.DB.prepare('SELECT * FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(p.id,no).first();
  if(!v||v.cancelled_at)return error('Voucher não encontrado nesta promoção.',404);
  if(key!==undefined){const k=key4(v.document);if(!k||digits(key)!==k)return error('Os 4 dígitos do CPF não conferem com o voucher.',403)}
  const falta=Number(v.kits)-Number(v.retirados);
  const n=Math.floor(Number(qty||falta));
  if(falta<=0)return error('Todos os brindes deste voucher já foram retirados.');
  if(!(n>=1)||n>falta)return error(`Este voucher tem ${falta} brinde(s) para retirar.`);
  await env.DB.batch([
    env.DB.prepare('UPDATE ni_pp_vouchers SET retirados=retirados+? WHERE promo_id=? AND order_no=?').bind(n,p.id,no),
    env.DB.prepare('INSERT INTO ni_pp_retiradas(promo_id,order_no,qty,at,by,by_kind) VALUES(?,?,?,?,?,?)').bind(p.id,no,n,isoNow(),by,kind)
  ]);
  return null;
}

/* ---------- senha e sessão do parceiro (separada da sessão do ERP) ---------- */
function partnerSecret(env){const s=String(env.NOVA_IMAGEM_SECRET||'');if(s.length<32)throw new Error('Configuração de segurança ausente (NOVA_IMAGEM_SECRET).');return s+'|portal-parceiro'}
const b64u=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
async function hmac(secret,text){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(text)))}
function same(a,b){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a[i]^b[i];return x===0}
export async function hashPartnerPass(env,clientHash,salt){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(clientHash)),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt+'|'+partnerSecret(env)),iterations:100000},key,256);
  return b64u(new Uint8Array(bits));
}
export async function checkPartnerPass(env,partner,clientHash){
  if(!partner?.pass_hash||!partner.pass_salt)return false;
  const h=await hashPartnerPass(env,clientHash,partner.pass_salt);
  return same(new TextEncoder().encode(h),new TextEncoder().encode(partner.pass_hash));
}
export async function signPartner(env,partnerId){const body=b64u(new TextEncoder().encode(JSON.stringify({p:partnerId,exp:Date.now()+12*3600e3})));return `pp.${body}.${b64u(await hmac(partnerSecret(env),body))}`}
export async function verifyPartner(env,request){
  try{
    const t=(request.headers.get('authorization')||'').replace(/^Bearer /,'');const [pre,body,sig]=t.split('.');
    if(pre!=='pp'||!body||!sig)return null;
    if(!same(await hmac(partnerSecret(env),body),ub64(sig)))return null;
    const d=JSON.parse(new TextDecoder().decode(ub64(body)));if(!d.exp||d.exp<Date.now())return null;
    const partner=await getPartner(env,d.p);return partner?.pass_hash?partner:null; // senha removida → sessão cai
  }catch{return null}
}
