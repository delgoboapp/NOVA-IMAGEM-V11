// V19.8.0 — Portal do parceiro (parceiro.novaimagemcortinas.com.br).
// Login próprio do parceiro (criado pela Nova Imagem). O parceiro NÃO vê CPF, telefone nem valor dos pedidos.
// A retirada só acontece com voucher + 4 últimos dígitos do CPF/CNPJ, dentro da data e do horário.
// POST {action:'login',login,passHash}
// GET                       → parceiro + promoções dele
// GET ?promo=ID             → promoção: resumo, lista de vouchers, histórico (relatório)
// POST {action:'lookup',promo,order,key}       → confere voucher
// POST {action:'retirada',promo,order,key,qty} → dá baixa
import {loginAllowed,loginSucceeded} from './_shared.js';
import {error,json,setup,phase,summary,getPromo,publicPartner,verifyPartner,signPartner,checkPartnerPass,doRetirada,syncCancelled,digits,key4,nowLocal} from './_promo-lib.js';

const pub=p=>{const {pass_hash,pass_salt,...rest}=p;return publicPartner(rest)};
const promoInfo=p=>({id:p.id,name:p.name,gift_name:p.gift_name,gift_description:p.gift_description,gift_value:p.gift_value,rule:p.rule,max_per_client:p.max_per_client,valid_from:p.valid_from,valid_to:p.valid_to,pickup_date:p.pickup_date,pickup_start:p.pickup_start,pickup_end:p.pickup_end,extended_until:p.extended_until});
const visible=p=>p.active||p.finalized_at||phase(p).validityEnded;

async function promoFor(env,partner,id){const p=await getPromo(env,id);return p&&p.partner_id===partner.id&&visible(p)?p:null}

export async function onRequest({env,request}){
  await setup(env);
  if(request.method==='POST'){
    let b={};try{b=await request.json()}catch{return error('Dados inválidos.')}
    if(b.action==='login'){
      if(!(await loginAllowed(env,request,'parceiro')))return error('Muitas tentativas. Aguarde 15 minutos.',429);
      const login=String(b.login||'').trim().toUpperCase();
      const partner=login&&await env.DB.prepare('SELECT * FROM ni_pp_partners WHERE login=?').bind(login).first();
      if(!partner||!(await checkPartnerPass(env,partner,String(b.passHash||''))))return error('Usuário ou senha inválidos.',401);
      await loginSucceeded(env,request,'parceiro');
      return json({token:await signPartner(env,partner.id),partner:pub(partner)});
    }
    const partner=await verifyPartner(env,request);if(!partner)return error('Sessão expirada. Entre novamente.',401);
    const p=await promoFor(env,partner,String(b.promo||''));if(!p)return error('Promoção não encontrada.',404);
    if(b.action==='lookup'){
      const no=String(Number(digits(b.order))||'');
      const v=no&&await env.DB.prepare('SELECT * FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(p.id,no).first();
      if(!v||v.cancelled_at)return error('Voucher não encontrado nesta promoção.',404);
      const k=key4(v.document);if(!k||digits(b.key)!==k)return error('Os 4 dígitos do CPF não conferem com o voucher.',403);
      return json({voucher:{order_no:v.order_no,client:v.client,kits:v.kits,retirados:v.retirados,falta:Math.max(0,v.kits-v.retirados)},phase:phase(p)});
    }
    if(b.action==='retirada'){
      const fail=await doRetirada(env,p,{order:b.order,key:String(b.key??''),qty:b.qty,by:partner.login||partner.name,kind:'PARCEIRO'});
      if(fail)return fail;
      return json({ok:true,...(await detail(env,p))});
    }
    return error('Ação desconhecida.');
  }
  const partner=await verifyPartner(env,request);if(!partner)return error('Sessão expirada. Entre novamente.',401);
  const id=new URL(request.url).searchParams.get('promo');
  if(id){const p=await promoFor(env,partner,id);return p?json(await detail(env,p)):error('Promoção não encontrada.',404)}
  const promos=(await env.DB.prepare('SELECT * FROM ni_pp_promos WHERE partner_id=? ORDER BY pickup_date DESC').bind(partner.id).all()).results||[];
  const list=[];for(const p of promos.filter(visible))list.push({...promoInfo(p),phase:phase(p),summary:partnerSummary(await summary(env,p))});
  return json({partner:pub(partner),promos:list,now:nowLocal()});
}

const partnerSummary=s=>({clients:s.clients,kits:s.kits,retirados:s.retirados,aRetirar:s.aRetirar,valorBrinde:s.valorBrinde,aPagar:s.aPagar,previsto:s.previsto});
async function detail(env,p){
  await syncCancelled(env,p.id);
  const vouchers=((await env.DB.prepare('SELECT order_no,client,kits,retirados FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL ORDER BY client').bind(p.id).all()).results||[]);
  const retiradas=(await env.DB.prepare('SELECT r.order_no,r.qty,r.at,r.by_kind,v.client FROM ni_pp_retiradas r LEFT JOIN ni_pp_vouchers v ON v.promo_id=r.promo_id AND v.order_no=r.order_no WHERE r.promo_id=? ORDER BY r.at').bind(p.id).all()).results||[];
  return {promo:promoInfo(p),phase:phase(p),summary:partnerSummary(await summary(env,p)),vouchers,retiradas,now:nowLocal()};
}
