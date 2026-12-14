// V19.1.0 — Link de pagamento do Mercado Pago (Checkout Pro) com baixa automática. V19.2.0: integra com o extrato (mpextrato.js). V19.3.0: boleto.
// Variáveis no Cloudflare (Settings › Variables and secrets, tipo Secret):
//   MP_ACCESS_TOKEN    → Access Token de PRODUÇÃO (APP_USR-...)
//   MP_WEBHOOK_SECRET  → assinatura secreta dos Webhooks (opcional, recomendado)
// Ações:
//   POST ?action=link     (logado)  cria o link do pedido
//   POST ?action=webhook  (Mercado Pago) aviso de pagamento
//   POST ?action=sync     (logado)  confere links em aberto no MP e devolve pagamentos aprovados
//   POST ?action=cancel   (logado)  expira um link em aberto
// O dinheiro aprovado é lançado direto nas tabelas do financeiro (conta MERCADO PAGO - NOVA IMAGEM):
//   + valor pago pelo cliente (RECEBIMENTO_PEDIDO)  − taxa cobrada pelo MP (TAXA_CARTAO)  = líquido.
// O pedido (bloco principal) é atualizado pelo navegador ao sincronizar, para não gerar conflito de gravação.
import {verifyToken,json} from './_shared.js';

const MP='https://api.mercadopago.com';
const ACCOUNT='MERCADO PAGO - NOVA IMAGEM';
const LINK_DAYS=7;
const error=(message,status=400)=>json({error:message},status);
const C=v=>Math.round((Number(v)||0)*100);

async function setup(env){
  if(!env.DB)throw Error('Binding DB ausente');
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_links (id TEXT PRIMARY KEY,order_no TEXT NOT NULL,client TEXT,amount INTEGER NOT NULL,installments INTEGER NOT NULL,preference_id TEXT,url TEXT,status TEXT NOT NULL,created_by TEXT,created_at TEXT NOT NULL,expires_at TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_ni_mp_links_order ON ni_mp_links(order_no)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_payments (payment_id TEXT PRIMARY KEY,link_id TEXT,order_no TEXT,status TEXT NOT NULL,gross INTEGER NOT NULL DEFAULT 0,net INTEGER NOT NULL DEFAULT 0,fee INTEGER NOT NULL DEFAULT 0,installments INTEGER,method TEXT,approved_at TEXT,local_date TEXT,booked INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL)`),
    // Mesmas tabelas do financeiro (finance.js): só garante que existem.
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_accounts (id TEXT PRIMARY KEY,kind TEXT NOT NULL,opening INTEGER NOT NULL DEFAULT 0,opening_at TEXT,created_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_movements (id TEXT PRIMARY KEY,account_id TEXT NOT NULL,amount INTEGER NOT NULL,date TEXT NOT NULL,kind TEXT NOT NULL,description TEXT NOT NULL,person TEXT NOT NULL,reference TEXT,transfer_id TEXT,created_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_ni_mov_reference ON ni_movements(reference) WHERE reference IS NOT NULL')
  ]);
  await env.DB.prepare('INSERT OR IGNORE INTO ni_accounts(id,kind,created_at) VALUES(?,?,?)').bind(ACCOUNT,'COMPANY',new Date().toISOString()).run();
}

async function mp(env,path,init={}){
  const r=await fetch(MP+path,{...init,headers:{Authorization:'Bearer '+env.MP_ACCESS_TOKEN,'Content-Type':'application/json',...(init.headers||{})}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){const cause=Array.isArray(d.cause)?d.cause.map(c=>c.description||c.code).filter(Boolean).join('; '):'';throw Error('Mercado Pago: '+(d.message||d.error||('HTTP '+r.status))+(cause?' ('+cause+')':''))}
  return d;
}
// Data/hora de Brasília no formato aceito pelo MP (2026-12-21T23:59:59.000-03:00)
const brIso=ms=>new Date(ms-3*3600e3).toISOString().replace('Z','-03:00');
const brDate=iso=>new Date(Date.parse(iso||new Date().toISOString())-3*3600e3).toISOString().slice(0,10);

async function expirePreference(env,prefId){
  if(!prefId)return;
  // V19.3: boletos guardam 'BOLETO:<id do pagamento>'. Boleto em aberto é cancelado; pago não é tocado.
  if(String(prefId).startsWith('BOLETO:')){
    try{const pid=String(prefId).slice(7),p=await mp(env,'/v1/payments/'+pid);if(p.status==='pending')await mp(env,'/v1/payments/'+pid,{method:'PUT',body:JSON.stringify({status:'cancelled'})})}catch(e){console.warn('cancelar boleto',e.message)}
    return;
  }
  try{await mp(env,'/checkout/preferences/'+encodeURIComponent(prefId),{method:'PUT',body:JSON.stringify({expires:true,expiration_date_to:brIso(Date.now()-60e3)})})}catch(e){console.warn('expirar link',e.message)}
}

// Registra um pagamento consultado na API do MP. Idempotente: pode ser chamado várias vezes.
async function processPayment(env,p){
  const m=/^PEDIDO-(\d+)-(.+)$/.exec(String(p?.external_reference||''));
  if(!m)return {ignored:true};
  const [,orderNo,linkId]=m,link=await env.DB.prepare('SELECT * FROM ni_mp_links WHERE id=?').bind(linkId).first();
  if(!link)return {ignored:true};
  const pid=String(p.id),now=new Date().toISOString(),status=String(p.status||'').toUpperCase();
  const gross=C(p.transaction_amount);
  let net=p.transaction_details?.net_received_amount!=null?C(p.transaction_details.net_received_amount):gross-(p.fee_details||[]).reduce((a,f)=>a+C(f.amount),0);
  if(net>gross)net=gross;
  const fee=gross-net,method=[p.payment_type_id,p.payment_method_id].filter(Boolean).join(' / ');
  const prev=await env.DB.prepare('SELECT * FROM ni_mp_payments WHERE payment_id=?').bind(pid).first();
  await env.DB.prepare(`INSERT INTO ni_mp_payments(payment_id,link_id,order_no,status,gross,net,fee,installments,method,approved_at,local_date,booked,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,0,?)
    ON CONFLICT(payment_id) DO UPDATE SET status=excluded.status,gross=excluded.gross,net=excluded.net,fee=excluded.fee,installments=excluded.installments,method=excluded.method,approved_at=COALESCE(excluded.approved_at,approved_at),local_date=COALESCE(excluded.local_date,local_date),updated_at=excluded.updated_at`)
    .bind(pid,linkId,orderNo,status,gross,net,fee,Number(p.installments||0)||null,method,p.date_approved||null,p.date_approved?brDate(p.date_approved):null,now).run();
  if(status==='APPROVED'&&!(prev&&prev.booked)){
    const day=brDate(p.date_approved),who='MERCADO PAGO',ref='NI-MP:'+pid;
    const desc=`Pedido ${orderNo} • link Mercado Pago • ${Number(p.installments||1)}x • pagamento ${pid}`;
    // V19.2: se o extrato do MP (mpextrato.js) já importou este pagamento, só reaproveita o lançamento.
    let ex=null;try{ex=await env.DB.prepare("SELECT id FROM ni_mp_extrato WHERE source_id=? AND description='payment' AND status IN ('PENDENTE','A_CONCILIAR')").bind(pid).first()}catch(_){}
    if(ex){
      await env.DB.batch([
        env.DB.prepare('UPDATE ni_movements SET kind=?,description=? WHERE reference=?').bind('RECEBIMENTO_PEDIDO',desc,'NI-MPX:'+ex.id),
        env.DB.prepare("UPDATE ni_mp_extrato SET status='AUTO_LINK',order_no=?,classified_by='MERCADO PAGO',classified_at=? WHERE id=?").bind(orderNo,now,ex.id),
        env.DB.prepare('UPDATE ni_mp_payments SET booked=1 WHERE payment_id=?').bind(pid),
        env.DB.prepare("UPDATE ni_mp_links SET status='PAGO' WHERE id=?").bind(linkId)
      ]);
      await expirePreference(env,link.preference_id);
      return {ok:true,status,reused:true};
    }
    const ops=[env.DB.prepare('INSERT OR IGNORE INTO ni_movements VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),ACCOUNT,gross,day,'RECEBIMENTO_PEDIDO',desc,who,ref,null,now)];
    if(fee>0)ops.push(env.DB.prepare('INSERT OR IGNORE INTO ni_movements VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),ACCOUNT,-fee,day,'TAXA_CARTAO',`Taxa Mercado Pago • venda ${(gross/100).toFixed(2)} • recebido ${(net/100).toFixed(2)} • ${desc}`,who,'NI-MP-FEE:'+pid,ref,now));
    ops.push(env.DB.prepare('UPDATE ni_mp_payments SET booked=1 WHERE payment_id=?').bind(pid));
    ops.push(env.DB.prepare("UPDATE ni_mp_links SET status='PAGO' WHERE id=?").bind(linkId));
    await env.DB.batch(ops);
    // Link pago não pode ser pago de novo.
    await expirePreference(env,link.preference_id);
  }
  return {ok:true,status};
}

async function validSignature(env,request,url){
  if(!env.MP_WEBHOOK_SECRET)return true;
  const sig=request.headers.get('x-signature')||'',reqId=request.headers.get('x-request-id')||'';
  if(!sig)return true; // avisos antigos (IPN) não vêm assinados; a consulta na API garante a veracidade
  const parts=Object.fromEntries(sig.split(',').map(s=>s.trim().split('=')));
  const dataId=String(url.searchParams.get('data.id')||'').toLowerCase();
  const manifest=`id:${dataId};request-id:${reqId};ts:${parts.ts};`;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.MP_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const mac=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(manifest)));
  const hex=[...mac].map(b=>b.toString(16).padStart(2,'0')).join('');
  return hex===parts.v1;
}

async function listForClient(env){
  const since=new Date(Date.now()-150*864e5).toISOString();
  const links=(await env.DB.prepare('SELECT id,order_no,amount,installments,url,status,created_by,created_at,expires_at FROM ni_mp_links WHERE created_at>=? ORDER BY created_at DESC LIMIT 500').bind(since).all()).results;
  const payments=(await env.DB.prepare('SELECT payment_id,link_id,order_no,status,gross,net,fee,installments,method,approved_at,local_date FROM ni_mp_payments WHERE updated_at>=? ORDER BY updated_at DESC LIMIT 500').bind(since).all()).results;
  return {
    links:links.map(l=>({...l,amount:l.amount/100,expired:l.status==='ABERTO'&&l.expires_at&&Date.parse(l.expires_at)<Date.now()})),
    payments:payments.map(p=>({...p,gross:p.gross/100,net:p.net/100,fee:p.fee/100}))
  };
}

export async function onRequest({env,request}){
  const url=new URL(request.url),action=url.searchParams.get('action')||'';
  try{
    // ---------------------------------------------------------- aviso do Mercado Pago
    if(action==='webhook'){
      if(!env.MP_ACCESS_TOKEN)return json({ok:true});
      await setup(env);
      if(!await validSignature(env,request,url))return error('Assinatura inválida',401);
      let b={};try{b=await request.json()}catch{}
      const type=b.type||b.topic||url.searchParams.get('type')||url.searchParams.get('topic')||'';
      const id=b.data?.id||url.searchParams.get('data.id')||(type==='payment'?url.searchParams.get('id'):'');
      if(type!=='payment'||!id)return json({ok:true,ignored:true});
      // Nunca confia no conteúdo do aviso: busca o pagamento na API com o token da loja.
      const p=await mp(env,'/v1/payments/'+encodeURIComponent(id));
      return json(await processPayment(env,p));
    }

    const u=await verifyToken(env,request);if(!u)return error('Sessão inválida',401);
    if(request.method!=='POST')return error('Método não permitido',405);
    if(!env.MP_ACCESS_TOKEN)return error('Integração não configurada: falta MP_ACCESS_TOKEN no Cloudflare.',424);
    await setup(env);
    let b={};try{b=await request.json()}catch{}

    // ---------------------------------------------------------- criar link
    if(action==='link'){
      const value=Math.round(Number(b.value)*100)/100,inst=Math.min(18,Math.max(1,Math.floor(Number(b.installments)||1)));
      const orderNo=String(b.orderNo||'').replace(/\D/g,'').slice(0,12);
      if(!(value>0)||!orderNo)return error('Informe pedido e valor.');
      // Links anteriores ainda em aberto do mesmo pedido são encerrados (evita pagamento em dobro).
      const open=(await env.DB.prepare("SELECT id,preference_id FROM ni_mp_links WHERE order_no=? AND status='ABERTO' AND (preference_id IS NULL OR preference_id NOT LIKE 'BOLETO:%')").bind(orderNo).all()).results;
      for(const l of open){await expirePreference(env,l.preference_id);await env.DB.prepare("UPDATE ni_mp_links SET status='SUBSTITUÍDO' WHERE id=?").bind(l.id).run()}
      const linkId=crypto.randomUUID(),now=Date.now(),expires=brIso(now+LINK_DAYS*864e5);
      const pref={
        items:[{id:'PEDIDO-'+orderNo,title:`Pedido ${orderNo.padStart(6,'0')} • Nova Imagem Cortinas`,quantity:1,unit_price:value,currency_id:'BRL'}],
        payer:b.client?{name:String(b.client).slice(0,120)}:undefined,
        // Só cartão de crédito: o valor já inclui a taxa do crédito.
        payment_methods:{installments:inst,default_installments:inst,excluded_payment_types:[{id:'ticket'},{id:'bank_transfer'},{id:'atm'},{id:'debit_card'},{id:'prepaid_card'}]},
        external_reference:`PEDIDO-${orderNo}-${linkId}`,
        notification_url:`${url.origin}/api/mercadopago?action=webhook`,
        statement_descriptor:'NOVA IMAGEM',
        expires:true,expiration_date_from:brIso(now-60e3),expiration_date_to:expires,
        metadata:{pedido:orderNo,criado_por:u.username,link_id:linkId}
      };
      const d=await mp(env,'/checkout/preferences',{method:'POST',body:JSON.stringify(pref)});
      await env.DB.prepare('INSERT INTO ni_mp_links(id,order_no,client,amount,installments,preference_id,url,status,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(linkId,orderNo,String(b.client||'').slice(0,120),C(value),inst,d.id||null,d.init_point||null,'ABERTO',u.username,new Date(now).toISOString(),new Date(now+LINK_DAYS*864e5).toISOString()).run();
      return json({ok:true,linkId,id:d.id,url:d.init_point,expiresAt:new Date(now+LINK_DAYS*864e5).toISOString(),replaced:open.length});
    }

    // ---------------------------------------------------------- boleto (V19.3)
    // Um boleto do Mercado Pago (bolbradesco) com vencimento de até 30 dias. A baixa usa o mesmo caminho do link.
    if(action==='boleto'){
      const value=Math.round(Number(b.value)*100)/100,orderNo=String(b.orderNo||'').replace(/\D/g,'').slice(0,12),py=b.payer||{};
      if(!(value>0)||!orderNo)return error('Informe pedido e valor.');
      const doc=String(py.document||'').replace(/\D/g,''),cep=String(py.zip||'').replace(/\D/g,''),uf=String(py.uf||'').trim().toUpperCase();
      const name=String(py.name||'').trim().replace(/\s+/g,' '),email=String(py.email||'').trim();
      const miss=[];if(name.length<3)miss.push('nome');if(!(doc.length===11||doc.length===14))miss.push('CPF/CNPJ');if(!/^\S+@\S+\.\S+$/.test(email))miss.push('e-mail');
      if(cep.length!==8)miss.push('CEP');if(!String(py.street||'').trim())miss.push('rua');if(!String(py.neighborhood||'').trim())miss.push('bairro');if(!String(py.city||'').trim())miss.push('cidade');if(!/^[A-Z]{2}$/.test(uf))miss.push('UF');
      if(miss.length)return error('Para emitir o boleto falta: '+miss.join(', ')+'.');
      const due=String(b.dueDate||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(due))return error('Informe o vencimento.');
      const now=Date.now(),dueMs=Date.parse(due+'T23:59:59-03:00');
      if(dueMs<now+20*3600e3)return error('O vencimento precisa ser a partir de amanhã.');
      if(dueMs>now+30*864e5)return error('O Mercado Pago aceita boleto com vencimento de até 29 dias.');
      // Limite real do MP: no máximo 29 dias da emissão. Se a data escolhida passar disso, vence no 29º dia, no horário da emissão.
      const exp=Math.min(dueMs,now+29*864e5-10*60e3);
      // Boletos anteriores ainda em aberto do mesmo pedido são cancelados (evita pagamento em dobro).
      const open=(await env.DB.prepare("SELECT id,preference_id FROM ni_mp_links WHERE order_no=? AND status='ABERTO' AND preference_id LIKE 'BOLETO:%'").bind(orderNo).all()).results;
      for(const l of open){await expirePreference(env,l.preference_id);await env.DB.prepare("UPDATE ni_mp_links SET status='SUBSTITUÍDO' WHERE id=?").bind(l.id).run()}
      const id=crypto.randomUUID(),parts=name.split(' ');
      const body={transaction_amount:value,description:`Pedido ${orderNo.padStart(6,'0')} • Nova Imagem Cortinas`,payment_method_id:'bolbradesco',
        date_of_expiration:brIso(exp).replace(/\.\d{3}-03:00$/,'.000-03:00'),external_reference:`PEDIDO-${orderNo}-${id}`,notification_url:`${url.origin}/api/mercadopago?action=webhook`,
        statement_descriptor:'NOVA IMAGEM',metadata:{pedido:orderNo,criado_por:u.username,link_id:id,tipo:'boleto'},
        payer:{email,first_name:doc.length===14?name:parts[0],last_name:doc.length===14?'.':(parts.slice(1).join(' ')||'.'),identification:{type:doc.length===14?'CNPJ':'CPF',number:doc},
          address:{zip_code:cep,street_name:String(py.street).trim().slice(0,120),street_number:String(py.number||'S/N').trim().slice(0,20)||'S/N',neighborhood:String(py.neighborhood).trim().slice(0,80),city:String(py.city).trim().slice(0,80),federal_unit:uf}}};
      const d=await mp(env,'/v1/payments',{method:'POST',body:JSON.stringify(body),headers:{'X-Idempotency-Key':id}});
      const pageUrl=d.transaction_details?.external_resource_url||d.point_of_interaction?.transaction_data?.ticket_url||'';
      const line=d.transaction_details?.digitable_line||d.barcode?.content||'';
      try{await env.DB.prepare('ALTER TABLE ni_mp_links ADD COLUMN barcode TEXT').run()}catch(_){}
      await env.DB.prepare('INSERT INTO ni_mp_links(id,order_no,client,amount,installments,preference_id,url,status,created_by,created_at,expires_at,barcode) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id,orderNo,name.slice(0,120),C(value),1,'BOLETO:'+d.id,pageUrl,'ABERTO',u.username,new Date(now).toISOString(),new Date(exp).toISOString(),line).run();
      return json({ok:true,linkId:id,paymentId:d.id,url:pageUrl,barcode:line,expiresAt:new Date(exp).toISOString(),replaced:open.length,status:d.status});
    }

    // ---------------------------------------------------------- encerrar link
    if(action==='cancel'){
      const l=await env.DB.prepare('SELECT * FROM ni_mp_links WHERE id=?').bind(String(b.linkId||'')).first();
      if(!l)return error('Link não encontrado',404);
      if(l.status!=='ABERTO')return error('Este link não está em aberto ('+l.status+').',409);
      if(String(l.preference_id||'').startsWith('BOLETO:')){
        // Boleto: confere no MP antes; pago não se cancela, e erro do MP aparece para o usuário.
        const pid=String(l.preference_id).slice(7),p=await mp(env,'/v1/payments/'+pid);
        if(p.status==='approved'){await processPayment(env,p);return error('Este boleto já foi pago — não dá para cancelar. A baixa foi registrada no pedido.',409)}
        if(p.status==='pending'||p.status==='in_process')await mp(env,'/v1/payments/'+pid,{method:'PUT',body:JSON.stringify({status:'cancelled'})});
        await env.DB.prepare("UPDATE ni_mp_links SET status='CANCELADO' WHERE id=?").bind(l.id).run();
        try{await env.DB.prepare('INSERT INTO ni_finance_audit(at,person,action,account_id,detail) VALUES(?,?,?,?,?)').bind(new Date().toISOString(),u.username,'CANCELAR BOLETO','MERCADO PAGO - NOVA IMAGEM',`Pedido ${l.order_no} • boleto ${pid} • R$ ${(l.amount/100).toFixed(2)}`).run()}catch(_){}
        return json({ok:true});
      }
      await expirePreference(env,l.preference_id);
      await env.DB.prepare("UPDATE ni_mp_links SET status='CANCELADO' WHERE id=?").bind(l.id).run();
      return json({ok:true});
    }

    // ---------------------------------------------------------- sincronizar
    // Rede de segurança caso algum aviso do MP não chegue: consulta os links em aberto dos últimos dias.
    if(action==='sync'){
      // Links valem 7 dias; boletos até 30 dias (+3 de compensação): olha tudo que ainda pode ser pago.
      const since=new Date(Date.now()-(LINK_DAYS+3)*864e5).toISOString(),sinceBol=new Date(Date.now()-35*864e5).toISOString();
      const open=(await env.DB.prepare("SELECT id,order_no FROM ni_mp_links WHERE status IN ('ABERTO','EXPIRADO') AND ((preference_id LIKE 'BOLETO:%' AND created_at>=?) OR created_at>=?) ORDER BY created_at DESC LIMIT 40").bind(sinceBol,since).all()).results;
      let checked=0;
      for(const l of open){
        try{
          const r=await mp(env,'/v1/payments/search?sort=date_created&criteria=desc&external_reference='+encodeURIComponent(`PEDIDO-${l.order_no}-${l.id}`));
          for(const p of r.results||[])await processPayment(env,p);
          checked++;
        }catch(e){console.warn('sync link',l.id,e.message)}
      }
      // Pagamentos aprovados nos últimos 30 dias: confere se houve estorno/contestação.
      const recent=(await env.DB.prepare("SELECT payment_id FROM ni_mp_payments WHERE status='APPROVED' AND approved_at>=? LIMIT 25").bind(new Date(Date.now()-30*864e5).toISOString()).all()).results;
      if(b.deep)for(const r of recent){try{await processPayment(env,await mp(env,'/v1/payments/'+r.payment_id))}catch(_){}}
      await env.DB.prepare("UPDATE ni_mp_links SET status='EXPIRADO' WHERE status='ABERTO' AND ((preference_id LIKE 'BOLETO:%' AND expires_at<?) OR ((preference_id IS NULL OR preference_id NOT LIKE 'BOLETO:%') AND expires_at<?))").bind(new Date(Date.now()-3*864e5).toISOString(),new Date().toISOString()).run();
      return json({ok:true,checked,...await listForClient(env)});
    }

    return error('Ação inválida',404);
  }catch(e){
    console.error('mercadopago',e);
    return error(e.message||'Erro no Mercado Pago',424);
  }
}
