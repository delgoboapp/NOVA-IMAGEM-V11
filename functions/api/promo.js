// V19.8.0 — Portal promocional: API do administrador (somente ERIC.DELGOBO).
// GET  /api/promo               → painel: parceiros + promoções (fase e resumo)
// GET  /api/promo?promo=ID      → promoção aberta: dados, parceiro, vouchers, retiradas
// GET  /api/promo?current=1     → promoção ativa para o botão PROMO do ERP
// GET  /api/promo?export=1      → BACKUP JSON PROMO (todas as tabelas do portal)
// POST {action:'import',backup}  → SUBIR JSON PROMO (substitui tudo pelo backup)
// POST /api/promo {action,...}  → ver "switch" abaixo
import {verifyToken,readDB} from './_shared.js';
import {OWNER,error,json,setup,phase,summary,getPromo,getPartner,publicPartner,syncCancelled,doRetirada,kitsFor,digits,uid,hashPartnerPass,nowLocal,DEFAULT_MSG,DEFAULT_REMINDER} from './_promo-lib.js';

const isoNow=()=>new Date().toISOString();
const DATE=/^\d{4}-\d{2}-\d{2}$/,TIME=/^\d{2}:\d{2}$/,COLOR=/^#[0-9a-f]{6}$/i;
const clean=(v,n=200)=>String(v??'').trim().slice(0,n);

async function dashboard(env){
  const partners=((await env.DB.prepare('SELECT * FROM ni_pp_partners ORDER BY name').all()).results||[]).map(publicPartner);
  const promos=(await env.DB.prepare('SELECT p.*,pa.name AS partner_name FROM ni_pp_promos p LEFT JOIN ni_pp_partners pa ON pa.id=p.partner_id ORDER BY p.valid_from DESC').all()).results||[];
  const out=[];
  for(const p of promos){out.push({...strip(p),phase:phase(p),summary:await summary(env,p)})}
  return {partners,promos:out,now:nowLocal()};
}
const strip=p=>{const {contract_text,...rest}=p;return rest};

async function detail(env,id){
  const p=await getPromo(env,id);if(!p)return null;
  await syncCancelled(env,id);
  const partner=publicPartner(await getPartner(env,p.partner_id));
  const vouchers=(await env.DB.prepare('SELECT * FROM ni_pp_vouchers WHERE promo_id=? ORDER BY cancelled_at IS NOT NULL, added_at DESC').bind(id).all()).results||[];
  const retiradas=(await env.DB.prepare('SELECT r.*,v.client FROM ni_pp_retiradas r LEFT JOIN ni_pp_vouchers v ON v.promo_id=r.promo_id AND v.order_no=r.order_no WHERE r.promo_id=? ORDER BY r.at').bind(id).all()).results||[];
  return {promo:{...p,contract_fields:safeJSON(p.contract_fields),msg_template:p.msg_template||DEFAULT_MSG,reminder_template:p.reminder_template||DEFAULT_REMINDER},partner,phase:phase(p),summary:await summary(env,p),vouchers,retiradas,now:nowLocal()};
}
/* ---------- backup ---------- */
const TABLES={
  ni_pp_partners:['id','name','legal_name','cnpj','phone','email','address','color','logo','login','pass_hash','pass_salt','created_at','updated_at'],
  ni_pp_promos:['id','partner_id','name','gift_name','gift_description','gift_value','rule','max_per_client','gift_limit','valid_from','valid_to','pickup_date','pickup_start','pickup_end','extended_until','active','finalized_at','msg_template','reminder_template','contract_fields','contract_text','created_at','updated_at'],
  ni_pp_vouchers:['promo_id','order_no','client','document','phone','order_value','kits','kits_auto','retirados','cancelled_at','msg_sent_at','reminder_sent_at','added_at','added_by'],
  ni_pp_retiradas:['id','promo_id','order_no','qty','at','by','by_kind']
};
async function exportAll(env){
  const tables={};
  for(const [t,cols] of Object.entries(TABLES))tables[t]=(await env.DB.prepare(`SELECT ${cols.join(',')} FROM ${t}`).all()).results||[];
  return {format:'nova-imagem-portal-promocional',version:1,exported_at:isoNow(),counts:Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,v.length])),tables};
}
async function importAll(env,bk){
  if(!bk||bk.format!=='nova-imagem-portal-promocional'||!bk.tables)throw new Error('Arquivo inválido: não é um BACKUP JSON PROMO.');
  for(const t of Object.keys(TABLES))if(!Array.isArray(bk.tables[t]))throw new Error('Backup incompleto: falta '+t+'.');
  if(!bk.tables.ni_pp_partners.length)throw new Error('Backup sem parceiros: parece vazio. Nada foi alterado.');
  const st=[];
  for(const t of ['ni_pp_retiradas','ni_pp_vouchers','ni_pp_promos','ni_pp_partners'])st.push(env.DB.prepare(`DELETE FROM ${t}`));
  for(const [t,cols] of Object.entries(TABLES))for(const row of bk.tables[t])st.push(env.DB.prepare(`INSERT INTO ${t}(${cols.join(',')}) VALUES(${cols.map(()=>'?').join(',')})`).bind(...cols.map(c=>row[c]===undefined?null:row[c])));
  await env.DB.batch(st); // tudo ou nada
  return Object.fromEntries(Object.keys(TABLES).map(t=>[t,bk.tables[t].length]));
}
const safeJSON=s=>{try{return JSON.parse(s||'{}')||{}}catch{return {}}};

async function current(env){
  const p=await env.DB.prepare('SELECT * FROM ni_pp_promos WHERE active=1 LIMIT 1').first();
  if(!p)return {promo:null};
  const ph=phase(p);
  const orders=((await env.DB.prepare('SELECT order_no FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL').bind(p.id).all()).results||[]).map(r=>r.order_no);
  return {promo:{id:p.id,name:p.name,gift_name:p.gift_name,valid_from:p.valid_from,valid_to:p.valid_to},promoButton:ph.promoButton,orders};
}

async function addOrder(env,me,orderNo){
  const p=await env.DB.prepare('SELECT * FROM ni_pp_promos WHERE active=1 LIMIT 1').first();
  if(!p||!phase(p).promoButton)return error('Nenhuma promoção ativa dentro da validade.');
  const no=String(Number(digits(orderNo))||'');if(!no)return error('Pedido inválido.');
  const ex=await env.DB.prepare('SELECT * FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(p.id,no).first();
  if(ex&&!ex.cancelled_at)return json({ok:true,already:true,voucher:ex,promo:p.name});
  const db=await readDB(env);
  const o=(db.orders||[]).find(x=>String(Number(x.numero))===no);
  if(!o)return error('Pedido não encontrado.',404);
  if(digits(o.document).length<11)return error('Este pedido está sem CPF/CNPJ completo. Os 4 últimos dígitos são a chave da retirada: complete o cadastro do cliente antes de incluir.');
  const value=Number(o.agreedValue||0);
  let kits=kitsFor(value,p),warning='';
  if(kits<1)return error(`Pedido de ${value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}: abaixo de ${Number(p.rule).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}, não ganha brinde.`);
  if(p.gift_limit!=null){
    const used=Number((await env.DB.prepare('SELECT COALESCE(SUM(kits),0) AS n FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL').bind(p.id).first())?.n||0);
    const free=Number(p.gift_limit)-used;
    if(free<=0)return error(`Limite de ${p.gift_limit} brindes da promoção atingido.`);
    if(kits>free){warning=`Pelo valor seriam ${kits} brindes, mas só restavam ${free} no limite da promoção.`;kits=free}
  }
  const row=[p.id,no,clean(o.client,120)||'SEM NOME',clean(o.document,30),clean(o.contact,40),value,kits,kitsFor(value,p),isoNow(),me.username];
  await env.DB.prepare(`INSERT INTO ni_pp_vouchers(promo_id,order_no,client,document,phone,order_value,kits,kits_auto,retirados,added_at,added_by) VALUES(?,?,?,?,?,?,?,?,0,?,?)
    ON CONFLICT(promo_id,order_no) DO UPDATE SET client=excluded.client,document=excluded.document,phone=excluded.phone,order_value=excluded.order_value,kits=excluded.kits,kits_auto=excluded.kits_auto,retirados=0,cancelled_at=NULL,msg_sent_at=NULL,reminder_sent_at=NULL,added_at=excluded.added_at,added_by=excluded.added_by`).bind(...row).run();
  return json({ok:true,voucher:{order_no:no,client:row[2],kits},promo:p.name,gift:p.gift_name,warning});
}

function promoFields(b){
  const f={partner_id:clean(b.partner_id,60),name:clean(b.name,120),gift_name:clean(b.gift_name,80),gift_description:clean(b.gift_description,200),gift_value:Number(b.gift_value||0),rule:Number(b.rule||0),max_per_client:Math.floor(Number(b.max_per_client||0)),gift_limit:b.gift_limit===''||b.gift_limit==null?null:Math.floor(Number(b.gift_limit)),valid_from:clean(b.valid_from,10),valid_to:clean(b.valid_to,10),pickup_date:clean(b.pickup_date,10),pickup_start:clean(b.pickup_start,5),pickup_end:clean(b.pickup_end,5),msg_template:clean(b.msg_template,4000)||null,reminder_template:clean(b.reminder_template,4000)||null};
  if(!f.partner_id)return 'Escolha o parceiro.';
  if(!f.name)return 'Informe o nome da promoção.';
  if(!f.gift_name)return 'Informe o tipo do brinde.';
  if(!(f.gift_value>=0))return 'Valor do brinde inválido.';
  if(!(f.rule>0))return 'A regra precisa ser maior que zero.';
  if(!(f.max_per_client>=1))return 'Máximo por cliente precisa ser pelo menos 1.';
  if(f.gift_limit!=null&&!(f.gift_limit>=1))return 'Limite de brindes inválido (deixe em branco para sem limite).';
  if(![f.valid_from,f.valid_to,f.pickup_date].every(d=>DATE.test(d)))return 'Preencha as datas de validade e de retirada.';
  if(![f.pickup_start,f.pickup_end].every(t=>TIME.test(t)))return 'Preencha o horário de retirada.';
  if(f.valid_to<f.valid_from)return 'A validade termina antes de começar.';
  if(f.pickup_date<f.valid_to)return 'A retirada precisa ser depois do fim da validade.';
  if(f.pickup_end<=f.pickup_start)return 'O horário final da retirada precisa ser depois do inicial.';
  return f;
}

export async function onRequest({env,request}){
  const me=await verifyToken(env,request);
  if(!me)return error('Sessão inválida ou expirada. Entre novamente.',401);
  if(String(me.username||'').toUpperCase()!==OWNER)return error('Acesso restrito.',403);
  await setup(env);
  const url=new URL(request.url);
  if(request.method==='GET'){
    if(url.searchParams.get('current'))return json(await current(env));
    if(url.searchParams.get('export'))return json(await exportAll(env));
    const id=url.searchParams.get('promo');
    if(id){const d=await detail(env,id);return d?json(d):error('Promoção não encontrada.',404)}
    return json(await dashboard(env));
  }
  if(request.method!=='POST')return error('Método não permitido.',405);
  let b={};try{b=await request.json()}catch{return error('Dados inválidos.')}
  const pid=clean(b.promo||b.id,60);
  const promoReq=async()=>{const p=await getPromo(env,pid);if(!p)throw Object.assign(new Error('Promoção não encontrada.'),{status:404});return p};
  const back=async()=>json({ok:true,...(await detail(env,pid))});
  try{
    switch(b.action){
      /* ---------- parceiros ---------- */
      case 'partner_save':{
        const name=clean(b.name,80);if(!name)return error('Informe o nome do parceiro.');
        const color=clean(b.color,7)||'#9e0b0f';if(!COLOR.test(color))return error('Cor inválida.');
        const vals=[name,clean(b.legal_name,120),clean(b.cnpj,20),clean(b.phone,30),clean(b.email,120),clean(b.address,200),color];
        let id=clean(b.id,60);
        if(id){if(!(await getPartner(env,id)))return error('Parceiro não encontrado.',404);await env.DB.prepare('UPDATE ni_pp_partners SET name=?,legal_name=?,cnpj=?,phone=?,email=?,address=?,color=?,updated_at=? WHERE id=?').bind(...vals,isoNow(),id).run()}
        else{id=uid();await env.DB.prepare('INSERT INTO ni_pp_partners(id,name,legal_name,cnpj,phone,email,address,color,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,...vals,isoNow()).run()}
        return json({ok:true,id,...(await dashboard(env))});
      }
      case 'partner_logo':{
        const logo=String(b.logo||'');
        if(logo&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo))return error('Logomarca inválida. Use PNG, JPG ou WEBP.');
        if(logo.length>700000)return error('Logomarca muito grande. Use uma imagem menor.');
        await env.DB.prepare('UPDATE ni_pp_partners SET logo=?,updated_at=? WHERE id=?').bind(logo,isoNow(),clean(b.id,60)).run();
        return json({ok:true,...(await dashboard(env))});
      }
      case 'partner_login':{
        const id=clean(b.id,60),login=clean(b.login,40).toUpperCase();
        if(!/^[A-Z0-9._-]{3,40}$/.test(login))return error('Usuário: de 3 a 40 letras ou números, sem espaços.');
        if(!/^[a-f0-9]{64}$/i.test(String(b.passHash||'')))return error('Senha inválida.');
        const other=await env.DB.prepare('SELECT id FROM ni_pp_partners WHERE login=? AND id<>?').bind(login,id).first();
        if(other)return error('Esse usuário já é usado por outro parceiro.');
        const salt=uid()+uid();
        await env.DB.prepare('UPDATE ni_pp_partners SET login=?,pass_salt=?,pass_hash=?,updated_at=? WHERE id=?').bind(login,salt,await hashPartnerPass(env,b.passHash,salt),isoNow(),id).run();
        return json({ok:true,...(await dashboard(env))});
      }
      case 'partner_login_remove':
        await env.DB.prepare('UPDATE ni_pp_partners SET pass_hash=NULL,pass_salt=NULL,updated_at=? WHERE id=?').bind(isoNow(),clean(b.id,60)).run();
        return json({ok:true,...(await dashboard(env))});
      case 'partner_delete':{
        const id=clean(b.id,60);
        const n=(await env.DB.prepare('SELECT COUNT(*) AS n FROM ni_pp_promos WHERE partner_id=?').bind(id).first())?.n;
        if(Number(n))return error('Esse parceiro tem promoções. Exclua as promoções antes.');
        await env.DB.prepare('DELETE FROM ni_pp_partners WHERE id=?').bind(id).run();
        return json({ok:true,...(await dashboard(env))});
      }
      /* ---------- promoções ---------- */
      case 'promo_save':{
        const f=promoFields(b);if(typeof f==='string')return error(f);
        if(!(await getPartner(env,f.partner_id)))return error('Parceiro não encontrado.');
        const cols=Object.keys(f);
        let id=pid;
        if(id){
          const old=await promoReq();
          await env.DB.prepare(`UPDATE ni_pp_promos SET ${cols.map(c=>c+'=?').join(',')},updated_at=? WHERE id=?`).bind(...cols.map(c=>f[c]),isoNow(),id).run();
          if(Number(old.rule)!==f.rule||Number(old.max_per_client)!==f.max_per_client){ // regra mudou: recalcula quem está no automático
            const vs=(await env.DB.prepare('SELECT order_no,order_value,kits,kits_auto,retirados FROM ni_pp_vouchers WHERE promo_id=?').bind(id).all()).results||[];
            const st=vs.map(v=>{const auto=kitsFor(v.order_value,f);const manual=Number(v.kits)!==Number(v.kits_auto);return env.DB.prepare('UPDATE ni_pp_vouchers SET kits_auto=?,kits=? WHERE promo_id=? AND order_no=?').bind(auto,manual?Number(v.kits):Math.max(auto,Number(v.retirados)),id,v.order_no)});
            if(st.length)await env.DB.batch(st);
          }
        }else{
          id=uid();
          await env.DB.prepare(`INSERT INTO ni_pp_promos(id,${cols.join(',')},active,created_at) VALUES(?,${cols.map(()=>'?').join(',')},0,?)`).bind(id,...cols.map(c=>f[c]),isoNow()).run();
        }
        return json({ok:true,id,...(await detail(env,id))});
      }
      case 'promo_delete':{
        await promoReq();
        const n=(await env.DB.prepare('SELECT COUNT(*) AS n FROM ni_pp_vouchers WHERE promo_id=?').bind(pid).first())?.n;
        // V19.8.3: com clientes só exclui com force:true (o portal pede para digitar EXCLUIR e baixa um backup antes).
        if(Number(n)&&b.force!==true)return error('Essa promoção já tem clientes. Confirme a exclusão total para apagar a promoção com vouchers e retiradas.');
        await env.DB.batch([ // tudo ou nada
          env.DB.prepare('DELETE FROM ni_pp_retiradas WHERE promo_id=?').bind(pid),
          env.DB.prepare('DELETE FROM ni_pp_vouchers WHERE promo_id=?').bind(pid),
          env.DB.prepare('DELETE FROM ni_pp_promos WHERE id=?').bind(pid)
        ]);
        return json({ok:true,...(await dashboard(env))});
      }
      case 'promo_activate':{
        const p=await promoReq();if(p.finalized_at)return error('Promoção finalizada não pode ser ativada.');
        await env.DB.batch([env.DB.prepare('UPDATE ni_pp_promos SET active=0 WHERE id<>?').bind(pid),env.DB.prepare('UPDATE ni_pp_promos SET active=1,updated_at=? WHERE id=?').bind(isoNow(),pid)]);
        return back();
      }
      case 'promo_deactivate':{
        const p=await promoReq();const ph=phase(p);
        // Depois do horário de retirada, DESATIVAR encerra de vez (finaliza).
        await env.DB.prepare('UPDATE ni_pp_promos SET active=0,finalized_at=?,updated_at=? WHERE id=?').bind(ph.pickupClosed?isoNow():p.finalized_at,isoNow(),pid).run();
        return back();
      }
      case 'promo_extend':{
        const p=await promoReq();if(p.finalized_at)return error('Promoção finalizada.');
        const until=clean(b.until,16);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(until))return error('Informe até quando a retirada fica aberta.');
        if(until<=nowLocal())return error('Escolha um horário depois de agora.');
        await env.DB.prepare('UPDATE ni_pp_promos SET extended_until=?,updated_at=? WHERE id=?').bind(until,isoNow(),pid).run();
        return back();
      }
      case 'contract_save':{
        await promoReq();
        const f=b.fields&&typeof b.fields==='object'?b.fields:{};
        const fields={};for(const k of ['pay_days','pay_method','ni_signer','ni_signer_cpf','partner_signer','partner_signer_cpf','city'])fields[k]=clean(f[k],120);
        const text=b.text===undefined?undefined:String(b.text||'').slice(0,60000);
        if(text===undefined)await env.DB.prepare('UPDATE ni_pp_promos SET contract_fields=?,updated_at=? WHERE id=?').bind(JSON.stringify(fields),isoNow(),pid).run();
        else await env.DB.prepare('UPDATE ni_pp_promos SET contract_fields=?,contract_text=?,updated_at=? WHERE id=?').bind(JSON.stringify(fields),text||null,isoNow(),pid).run();
        return back();
      }
      /* ---------- clientes / vouchers ---------- */
      case 'add':return addOrder(env,me,b.order);
      case 'kits':{
        const p=await promoReq();const no=String(Number(digits(b.order)));
        const v=await env.DB.prepare('SELECT * FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(pid,no).first();if(!v)return error('Voucher não encontrado.',404);
        const kits=Math.floor(Number(b.kits));if(!(kits>=0))return error('Quantidade inválida.');
        if(kits<Number(v.retirados))return error(`Esse cliente já retirou ${v.retirados}. A quantidade não pode ficar menor que isso.`);
        if(p.gift_limit!=null){const used=Number((await env.DB.prepare('SELECT COALESCE(SUM(kits),0) AS n FROM ni_pp_vouchers WHERE promo_id=? AND cancelled_at IS NULL AND order_no<>?').bind(pid,no).first())?.n||0);if(used+kits>Number(p.gift_limit))return error(`Passa do limite de ${p.gift_limit} brindes da promoção (restam ${Math.max(0,p.gift_limit-used)}).`)}
        await env.DB.prepare('UPDATE ni_pp_vouchers SET kits=? WHERE promo_id=? AND order_no=?').bind(kits,pid,no).run();
        return back();
      }
      case 'retirada':{
        const p=await promoReq();
        const fail=await doRetirada(env,p,{order:b.order,qty:b.qty,by:me.username,kind:'NOVA IMAGEM'});
        return fail||back();
      }
      case 'undo':{
        await promoReq();const no=String(Number(digits(b.order)));
        const last=await env.DB.prepare('SELECT id,qty FROM ni_pp_retiradas WHERE promo_id=? AND order_no=? ORDER BY id DESC LIMIT 1').bind(pid,no).first();
        if(!last)return error('Nenhuma retirada para desfazer.');
        await env.DB.batch([env.DB.prepare('DELETE FROM ni_pp_retiradas WHERE id=?').bind(last.id),env.DB.prepare('UPDATE ni_pp_vouchers SET retirados=MAX(0,retirados-?) WHERE promo_id=? AND order_no=?').bind(last.qty,pid,no)]);
        return back();
      }
      case 'remove':{
        await promoReq();const no=String(Number(digits(b.order)));
        const v=await env.DB.prepare('SELECT retirados FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(pid,no).first();
        if(Number(v?.retirados))return error('Esse cliente já retirou brinde. Desfaça a retirada antes de remover.');
        await env.DB.prepare('DELETE FROM ni_pp_vouchers WHERE promo_id=? AND order_no=?').bind(pid,no).run();
        return back();
      }
      case 'sent':{
        await promoReq();const col=b.kind==='reminder'?'reminder_sent_at':'msg_sent_at';
        await env.DB.prepare(`UPDATE ni_pp_vouchers SET ${col}=? WHERE promo_id=? AND order_no=?`).bind(isoNow(),pid,String(Number(digits(b.order)))).run();
        return back();
      }
      case 'import':{
        let counts;try{counts=await importAll(env,b.backup)}catch(e){return error(/^(Arquivo|Backup)/.test(e.message)?e.message:'O backup tem dados inconsistentes e não foi aplicado. Nada foi alterado.')}
        return json({ok:true,imported:counts,...(await dashboard(env))});
      }
      default:return error('Ação desconhecida.');
    }
  }catch(e){return error(e.message||'Erro.',e.status||500)}
}
