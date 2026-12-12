// V19.0.0 — Link de pagamento do Mercado Pago (Checkout Pro).
// Pré-pronto: só funciona depois de cadastrar MP_ACCESS_TOKEN nas variáveis do Cloudflare.
// A baixa automática (webhook / sincronização diária) entra na próxima etapa.
import {verifyToken,json} from './_shared.js';
const error=(message,status=400)=>json({error:message},status);
export async function onRequest({env,request}){
  const u=await verifyToken(env,request);if(!u)return error('Sessão inválida',401);
  const url=new URL(request.url),action=url.searchParams.get('action')||'';
  if(request.method!=='POST'||action!=='link')return error('Ação inválida',404);
  if(!env.MP_ACCESS_TOKEN)return error('Integração não configurada: falta MP_ACCESS_TOKEN no Cloudflare.',501);
  let b;try{b=await request.json()}catch{return error('Dados inválidos')}
  const value=Math.round(Number(b.value)*100)/100,inst=Math.min(12,Math.max(1,Math.floor(Number(b.installments)||1)));
  const orderNo=String(b.orderNo||'').replace(/\D/g,'').slice(0,12);
  if(!(value>0)||!orderNo)return error('Informe pedido e valor.');
  const pref={
    items:[{id:'PEDIDO-'+orderNo,title:`Pedido ${orderNo.padStart(6,'0')} • Nova Imagem Cortinas`,quantity:1,unit_price:value,currency_id:'BRL'}],
    payer:b.client?{name:String(b.client).slice(0,120)}:undefined,
    payment_methods:{installments:inst},
    external_reference:`PEDIDO-${orderNo}-${String(b.linkId||'').slice(0,40)}`,
    statement_descriptor:'NOVA IMAGEM',
    metadata:{pedido:orderNo,criado_por:u.username,link_id:String(b.linkId||'')}
  };
  const r=await fetch('https://api.mercadopago.com/checkout/preferences',{method:'POST',headers:{Authorization:'Bearer '+env.MP_ACCESS_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(pref)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)return error('Mercado Pago recusou: '+(d.message||d.error||('HTTP '+r.status)),502);
  return json({ok:true,id:d.id,url:d.init_point});
}
