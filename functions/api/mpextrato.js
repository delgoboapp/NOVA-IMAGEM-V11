// V19.2.0 — Extrato do Mercado Pago (relatório de Liberações) → conta MERCADO PAGO - NOVA IMAGEM.
// Cada movimento real do MP entra no saldo do sistema na hora da importação:
//   entradas que não vieram de link  → "A CONCILIAR" (vendas Point etc.) ou "PENDENTE" (outras entradas)
//   saídas feitas fora do sistema    → "PENDENTE" (Pix, pagamentos, saques, estornos)
// Classificar só troca o rótulo do lançamento (e, na venda, dá baixa no pedido pelo navegador).
// Pagamentos de link já lançados por mercadopago.js são reconhecidos e não duplicam.
// Acesso: somente gestores.
import {verifyToken,json} from './_shared.js';

const MP='https://api.mercadopago.com';
const ACCOUNT='MERCADO PAGO - NOVA IMAGEM';
const error=(m,s=400)=>json({error:m},s);
const COLUMNS=['DATE','SOURCE_ID','EXTERNAL_REFERENCE','RECORD_TYPE','DESCRIPTION','NET_CREDIT_AMOUNT','NET_DEBIT_AMOUNT','GROSS_AMOUNT','MP_FEE_AMOUNT','FINANCING_FEE_AMOUNT','TAXES_AMOUNT','INSTALLMENTS','PAYMENT_METHOD','PAYMENT_METHOD_TYPE','POS_NAME','STORE_NAME','OPERATION_TAGS','BALANCE_AMOUNT','PAYOUT_BANK_ACCOUNT_NUMBER','TRANSACTION_DATE'];
const CONFIG={file_name_prefix:'ni-liberacoes',columns:COLUMNS.map(key=>({key})),separator:';',display_timezone:'GMT-03',report_translation:'en',include_withdrawal_at_end:false,execute_after_withdrawal:false,check_available_balance:false,compensate_detail:true,frequency:{hour:6,type:'daily',value:1}};
// Se o MP recusar alguma coluna, tenta de novo só com as essenciais.
const BASIC=['DATE','SOURCE_ID','EXTERNAL_REFERENCE','RECORD_TYPE','DESCRIPTION','NET_CREDIT_AMOUNT','NET_DEBIT_AMOUNT','GROSS_AMOUNT','MP_FEE_AMOUNT','INSTALLMENTS','PAYMENT_METHOD','PAYMENT_METHOD_TYPE','BALANCE_AMOUNT'];

async function setup(env){
  if(!env.DB)throw Error('Binding DB ausente');
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_state (key TEXT PRIMARY KEY,value TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_reports (id INTEGER PRIMARY KEY AUTOINCREMENT,begin_date TEXT NOT NULL,end_date TEXT NOT NULL,requested_at TEXT NOT NULL,requested_by TEXT,status TEXT NOT NULL,file_name TEXT,imported_at TEXT,rows INTEGER,new_rows INTEGER,initial_balance INTEGER,final_balance INTEGER,error TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_extrato (id TEXT PRIMARY KEY,report_id INTEGER,date TEXT,local_date TEXT,source_id TEXT,description TEXT,record_type TEXT,credit INTEGER NOT NULL DEFAULT 0,debit INTEGER NOT NULL DEFAULT 0,gross INTEGER NOT NULL DEFAULT 0,fee INTEGER NOT NULL DEFAULT 0,installments INTEGER,method TEXT,method_type TEXT,pos TEXT,ext_ref TEXT,tags TEXT,balance INTEGER,status TEXT NOT NULL,category TEXT,note TEXT,order_no TEXT,classified_by TEXT,classified_at TEXT,created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_ni_mp_extrato_status ON ni_mp_extrato(status)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_ni_mp_extrato_source ON ni_mp_extrato(source_id)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ni_mp_payments (payment_id TEXT PRIMARY KEY,link_id TEXT,order_no TEXT,status TEXT NOT NULL,gross INTEGER NOT NULL DEFAULT 0,net INTEGER NOT NULL DEFAULT 0,fee INTEGER NOT NULL DEFAULT 0,installments INTEGER,method TEXT,approved_at TEXT,local_date TEXT,booked INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL)`),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_accounts (id TEXT PRIMARY KEY,kind TEXT NOT NULL,opening INTEGER NOT NULL DEFAULT 0,opening_at TEXT,created_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_movements (id TEXT PRIMARY KEY,account_id TEXT NOT NULL,amount INTEGER NOT NULL,date TEXT NOT NULL,kind TEXT NOT NULL,description TEXT NOT NULL,person TEXT NOT NULL,reference TEXT,transfer_id TEXT,created_at TEXT NOT NULL)'),
    env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_ni_mov_reference ON ni_movements(reference) WHERE reference IS NOT NULL'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ni_finance_audit (id INTEGER PRIMARY KEY AUTOINCREMENT,at TEXT NOT NULL,person TEXT NOT NULL,action TEXT NOT NULL,account_id TEXT NOT NULL,detail TEXT NOT NULL)')
  ]);
  await env.DB.prepare('INSERT OR IGNORE INTO ni_accounts(id,kind,created_at) VALUES(?,?,?)').bind(ACCOUNT,'COMPANY',new Date().toISOString()).run();
}
const getState=async(env,k)=>(await env.DB.prepare('SELECT value FROM ni_mp_state WHERE key=?').bind(k).first())?.value??null;
const setState=(env,k,v)=>env.DB.prepare('INSERT INTO ni_mp_state(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k,String(v)).run();

async function mp(env,path,init={},raw=false){
  const r=await fetch(MP+path,{...init,headers:{Authorization:'Bearer '+env.MP_ACCESS_TOKEN,'Content-Type':'application/json',...(init.headers||{})}});
  if(raw)return r;
  const text=await r.text();let d={};try{d=text?JSON.parse(text):{}}catch{d={raw:text}}
  if(!r.ok){const e=Error(`Mercado Pago (${init.method||'GET'} ${path.split('?')[0]} → HTTP ${r.status}): `+(d.message||d.error||String(text).slice(0,200)||'sem detalhe'));e.status=r.status;e.detail=d.cause?JSON.stringify(d.cause).slice(0,300):'';throw e}
  return {status:r.status,data:d};
}
async function ensureConfig(env){
  if(await getState(env,'config_ok')==='3')return;
  let exists=true;
  try{await mp(env,'/v1/account/release_report/config')}catch(e){if(e.status===404)exists=false;else throw e}
  const send=cfg=>mp(env,'/v1/account/release_report/config',{method:exists?'PUT':'POST',body:JSON.stringify(cfg)});
  // O MP valida alguns campos de forma diferente da documentação: tenta as variações até uma ser aceita.
  // (A frequência não importa: o sistema pede os relatórios manualmente; o agendamento fica desligado.)
  const freqs=[{hour:6,type:'daily',value:0},{hour:0,type:'monthly',value:1},{hour:6,type:'weekly',value:'monday'}];
  const cols=[CONFIG.columns,BASIC.map(key=>({key}))];
  let lastErr=null;
  tries:for(const columns of cols)for(const frequency of freqs){
    try{await send({...CONFIG,columns,frequency});lastErr=null;break tries}
    catch(e){lastErr=e;if(!/frequency|column/i.test(e.message))throw e}
  }
  if(lastErr)throw lastErr;
  await setState(env,'config_ok','3');
}

/* ------------------------------------------------------------------ CSV */
function parseCsv(text,sep){
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c;continue}
    if(c==='"')q=true;else if(c===sep){row.push(cell);cell=''}else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=''}else if(c!=='\r')cell+=c;
  }
  if(cell!==''||row.length){row.push(cell);rows.push(row)}
  return rows.filter(r=>r.some(x=>String(x).trim()!==''));
}
function money(v){
  let s=String(v??'').trim().replace(/\s/g,'');if(!s)return 0;
  if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');
  const n=Number(s);return Number.isFinite(n)?Math.round(n*100):0;
}
function rowsFromCsv(text){
  const first=text.split('\n')[0]||'',sep=(first.split(';').length>=first.split(',').length)?';':',';
  const all=parseCsv(text.replace(/^﻿/,''),sep);if(!all.length)return [];
  const head=all[0].map(h=>String(h).trim().toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,''));
  return all.slice(1).map(r=>Object.fromEntries(head.map((h,i)=>[h,String(r[i]??'').trim()])));
}
async function rowId(parts){
  const d=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(parts.join('|'))));
  return [...d.slice(0,12)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

/* ---------------------------------------------------------- importação */
async function importCsv(env,report,text){
  const rows=rowsFromCsv(text),now=new Date().toISOString();
  let total=0,fresh=0,initial=null,final=null,lastBal=null,sum=0;
  for(const r of rows){
    const type=String(r.RECORD_TYPE||'').toLowerCase(),desc=String(r.DESCRIPTION||'').toLowerCase();
    const credit=money(r.NET_CREDIT_AMOUNT),debit=money(r.NET_DEBIT_AMOUNT),bal=r.BALANCE_AMOUNT!==undefined&&r.BALANCE_AMOUNT!==''?money(r.BALANCE_AMOUNT):null;
    if(type==='initial_available_balance'){initial=bal??(credit-debit);continue}
    // A linha "total" e as de "available_balance" trazem saldo 0/parcial: não servem como saldo final.
    if(type==='total'||type==='available_balance'||(!credit&&!debit))continue;
    if(bal)lastBal=bal;
    sum+=credit-debit;
    total++;
    const date=String(r.DATE||r.TRANSACTION_DATE||now),local=date.slice(0,10);
    const src=String(r.SOURCE_ID||''),id=await rowId([src,desc,date,credit,debit]);
    if(await env.DB.prepare('SELECT 1 FROM ni_mp_extrato WHERE id=?').bind(id).first())continue;
    fresh++;
    let gross=Math.max(money(r.GROSS_AMOUNT),credit),fee=credit?Math.max(0,gross-credit):0;
    if(!credit)gross=0;
    // Pagamento de link já lançado pelo webhook → só registra, sem movimento.
    const linkPaid=desc==='payment'&&src?await env.DB.prepare('SELECT booked FROM ni_mp_payments WHERE payment_id=? AND booked=1').bind(src).first():null;
    const status=linkPaid?'AUTO_LINK':(credit&&desc==='payment')?'A_CONCILIAR':'PENDENTE';
    const ops=[env.DB.prepare(`INSERT INTO ni_mp_extrato(id,report_id,date,local_date,source_id,description,record_type,credit,debit,gross,fee,installments,method,method_type,pos,ext_ref,tags,balance,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id,report.id,date,local,src,desc,type,credit,debit,gross,fee,Number(r.INSTALLMENTS||0)||null,r.PAYMENT_METHOD||'',r.PAYMENT_METHOD_TYPE||'',[r.STORE_NAME,r.POS_NAME].filter(Boolean).join(' / '),r.EXTERNAL_REFERENCE||'',r.OPERATION_TAGS||'',bal,status,now)];
    if(!linkPaid){
      const label=`Mercado Pago • ${desc||type}${src?' • '+src:''}${r.PAYMENT_METHOD?' • '+r.PAYMENT_METHOD:''}${r.POS_NAME?' • '+r.POS_NAME:''}`;
      const mov=(amount,kind,ref,text)=>env.DB.prepare('INSERT OR IGNORE INTO ni_movements VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),ACCOUNT,amount,local,kind,text,'MERCADO PAGO',ref,null,now);
      if(credit){
        ops.push(mov(gross,'MP_ENTRADA_A_CLASSIFICAR','NI-MPX:'+id,'A CLASSIFICAR • '+label));
        if(fee)ops.push(mov(-fee,'TAXA_CARTAO','NI-MPX-FEE:'+id,`Taxa Mercado Pago • venda ${(gross/100).toFixed(2)} • recebido ${(credit/100).toFixed(2)} • ${label}`));
      }
      if(debit)ops.push(mov(-debit,'MP_SAIDA_A_CLASSIFICAR','NI-MPX:'+id,'A CLASSIFICAR • '+label));
    }
    await env.DB.batch(ops);
  }
  // Saldo final = saldo do início do relatório + entradas − saídas (confere com o app do MP).
  final=initial!==null?initial+sum:lastBal;
  await env.DB.prepare("UPDATE ni_mp_reports SET status='IMPORTADO',imported_at=?,rows=?,new_rows=?,initial_balance=?,final_balance=?,error=NULL WHERE id=?").bind(now,total,fresh,initial,final,report.id).run();
  // Só um relatório mais recente atualiza o saldo do MP e o ponto de partida do próximo.
  const prevAt=await getState(env,'mp_balance_at'),prevEnd=await getState(env,'last_import_end'),prevId=Number(await getState(env,'mp_balance_report')||0);
  const mpEnd=report.mp_end||report.end_date,mpId=Number(report.mp_id||0);
  const newer=!prevAt||Date.parse(mpEnd)>Date.parse(prevAt)||(Math.abs(Date.parse(mpEnd)-Date.parse(prevAt))<2000&&mpId>=prevId);
  if(final!==null&&newer){await setState(env,'mp_balance',final);await setState(env,'mp_balance_at',mpEnd);await setState(env,'mp_balance_report',mpId);await setState(env,'mp_balance_seen',report.mp_generated||now)}
  if(!prevEnd||Date.parse(report.end_date)>Date.parse(prevEnd))await setState(env,'last_import_end',report.end_date);
  return {rows:total,new:fresh,initial,final};
}

async function checkReports(env){
  const pending=(await env.DB.prepare("SELECT * FROM ni_mp_reports WHERE status='SOLICITADO' ORDER BY id").all()).results;
  if(!pending.length)return {pending:0};
  const list=(await mp(env,'/v1/account/release_report/list')).data;
  const items=Array.isArray(list)?list:(list.results||[]);
  let imported=0;
  for(const rep of pending){
    // O MP pode devolver as datas em UTC ou no horário de Brasília, e ARREDONDA a data final para o fim do dia
    // (pedido até 11:39 → relatório até 23:59:59). Por isso: mesma data inicial e data final igual ou posterior.
    const used=new Set((await env.DB.prepare('SELECT file_name FROM ni_mp_reports WHERE file_name IS NOT NULL').all()).results.map(r=>r.file_name));
    const off=(a,b)=>{const d=Date.parse(a)-Date.parse(b);return [0,3*3600e3,-3*3600e3].some(o=>Math.abs(d-o)<2000)};
    const fileOf=x=>x.file_name||x.fileName||'';
    const cands=items.filter(x=>fileOf(x)&&!used.has(fileOf(x))&&off(x.begin_date,rep.begin_date)&&Date.parse(x.end_date)>=Date.parse(rep.end_date)-3*3600e3-2000);
    let it=cands.sort((a,b)=>Number(b.id||0)-Number(a.id||0))[0];
    // Último recurso: o relatório manual mais novo, criado depois do pedido e ainda não importado.
    if(!it)it=items.filter(x=>fileOf(x)&&!used.has(fileOf(x))&&Date.parse(x.date_created||x.generation_date||x.last_modified||0)>=Date.parse(rep.requested_at)-120e3).sort((a,b)=>Number(b.id||0)-Number(a.id||0))[0];
    const file=it?.file_name||it?.fileName;
    if(!file){
      if(Date.now()-Date.parse(rep.requested_at)>3*3600e3)await env.DB.prepare("UPDATE ni_mp_reports SET status='FALHOU',error=? WHERE id=?").bind('O Mercado Pago não entregou o relatório em 3 horas'+(it?' (status '+(it.status||'?')+')':''),rep.id).run();
      continue;
    }
    const r=await mp(env,'/v1/account/release_report/'+encodeURIComponent(file),{},true);
    if(!r.ok){await env.DB.prepare('UPDATE ni_mp_reports SET error=? WHERE id=?').bind(`Relatório ${file} encontrado, download ainda não liberado (HTTP ${r.status}${it.status?', status '+it.status:''}). Tentando de novo.`,rep.id).run();continue}
    await env.DB.prepare('UPDATE ni_mp_reports SET file_name=? WHERE id=?').bind(file,rep.id).run();
    // "Saldo em" = quando o MP GEROU o relatório (os dados vão até ali), não quando o sistema baixou.
    const gen=[it.date_created,it.generation_date,it.last_modified].map(x=>Date.parse(x||'')).find(x=>x>0);
    await importCsv(env,{...rep,file_name:file,mp_end:it.end_date,mp_id:it.id,mp_generated:gen?new Date(gen).toISOString():rep.requested_at},await r.text());imported++;
  }
  return {pending:pending.length-imported,imported};
}

async function status(env){
  const reports=(await env.DB.prepare('SELECT id,begin_date,end_date,requested_at,requested_by,status,imported_at,rows,new_rows,initial_balance,final_balance,error FROM ni_mp_reports ORDER BY id DESC LIMIT 10').all()).results;
  const open=(await env.DB.prepare("SELECT * FROM ni_mp_extrato WHERE status IN ('PENDENTE','A_CONCILIAR') ORDER BY date LIMIT 300").all()).results;
  const done=(await env.DB.prepare("SELECT * FROM ni_mp_extrato WHERE status NOT IN ('PENDENTE','A_CONCILIAR') ORDER BY date DESC LIMIT 40").all()).results;
  const sys=await env.DB.prepare('SELECT a.opening+COALESCE((SELECT SUM(amount) FROM ni_movements m WHERE m.account_id=a.id),0) bal FROM ni_accounts a WHERE a.id=?').bind(ACCOUNT).first();
  const c=v=>v==null?null:Number(v)/100,row=x=>({...x,credit:c(x.credit),debit:c(x.debit),gross:c(x.gross),fee:c(x.fee),balance:c(x.balance)});
  const mpBal=await getState(env,'mp_balance');
  return {configured:!!env.MP_ACCESS_TOKEN,paused:(await getState(env,'paused'))==='1',cutoff:await getState(env,'cutoff'),lastImportEnd:await getState(env,'last_import_end'),
    mpBalance:mpBal==null?null:Number(mpBal)/100,mpBalanceAt:(await getState(env,'mp_balance_seen'))||(await getState(env,'mp_balance_at')),systemBalance:c(sys?.bal??0),account:ACCOUNT,
    reports:reports.map(r=>({...r,initial_balance:c(r.initial_balance),final_balance:c(r.final_balance)})),open:open.map(row),recent:done.map(row)};
}

/* -------------------------------------------------------- classificação */
const TYPES={
  PEDIDO:{dir:'IN',kind:'RECEBIMENTO_PEDIDO',label:'Venda do pedido'},
  OUTRA_ENTRADA:{dir:'IN',kind:'ENTRADA',label:'Outra entrada'},
  TRANSF_RECEBIDA:{dir:'IN',kind:'TRANSFERÊNCIA',label:'Transferência recebida de'},
  FORNECEDOR:{dir:'OUT',kind:'PAGAMENTO',label:'Pagamento de fornecedor/despesa'},
  PESSOAL:{dir:'OUT',kind:'RETIRADA_PESSOAL',label:'Conta pessoal'},
  TRANSFERENCIA:{dir:'OUT',kind:'TRANSFERÊNCIA',label:'Transferência para'},
  ESTORNO:{dir:'OUT',kind:'ESTORNO_VENDA',label:'Estorno/devolução de venda'},
  TAXA:{dir:'OUT',kind:'TAXA_CARTAO',label:'Taxa/tarifa Mercado Pago'},
  OUTRA_SAIDA:{dir:'OUT',kind:'SAÍDA',label:'Outra saída'}
};
async function classify(env,u,b){
  const row=await env.DB.prepare('SELECT * FROM ni_mp_extrato WHERE id=?').bind(String(b.id||'')).first();
  if(!row)return error('Movimento não encontrado',404);
  if(!['PENDENTE','A_CONCILIAR'].includes(row.status))return error('Este movimento já foi classificado.',409);
  const t=TYPES[b.type];if(!t)return error('Tipo de classificação inválido');
  const isIn=row.credit>0;if((t.dir==='IN')!==isIn)return error(isIn?'Este movimento é uma ENTRADA.':'Este movimento é uma SAÍDA.');
  const note=String(b.note||'').trim().slice(0,300),orderNo=String(b.orderNo||'').replace(/\D/g,'').slice(0,12),other=String(b.account||'').trim();
  if(t.kind==='RECEBIMENTO_PEDIDO'&&!orderNo)return error('Escolha o pedido.');
  if(['OUTRA_ENTRADA','FORNECEDOR','OUTRA_SAIDA'].includes(b.type)&&note.length<3)return error('Descreva o movimento.');
  if(b.type==='PESSOAL'&&!['ERIC','LUIZ','ELIANE'].includes(String(b.person||'')))return error('Escolha a pessoa.');
  const now=new Date().toISOString(),amount=isIn?row.gross:row.debit;
  let text=`${t.label}${orderNo?' '+orderNo.padStart(6,'0'):''}${b.person?' '+b.person:''}${other?' '+other:''}${note?' • '+note:''} • Mercado Pago${row.source_id?' '+row.source_id:''}`;
  const ops=[
    env.DB.prepare('UPDATE ni_movements SET kind=?,description=? WHERE reference=?').bind(t.kind,text,'NI-MPX:'+row.id),
    env.DB.prepare('UPDATE ni_mp_extrato SET status=?,category=?,note=?,order_no=?,classified_by=?,classified_at=? WHERE id=?').bind('CLASSIFICADO',b.type,note||b.person||other||null,orderNo||null,u.username,now,row.id),
    env.DB.prepare('INSERT INTO ni_finance_audit(at,person,action,account_id,detail) VALUES(?,?,?,?,?)').bind(now,u.username,'CLASSIFICAR MERCADO PAGO',ACCOUNT,text+' | centavos: '+(isIn?amount:-amount))
  ];
  if(b.type==='TRANSFERENCIA'||b.type==='TRANSF_RECEBIDA'){
    const acc=await env.DB.prepare('SELECT id FROM ni_accounts WHERE id=?').bind(other).first();
    if(!acc||other===ACCOUNT)return error('Escolha a outra conta.');
    // Contrapartida na outra conta (entra lá o que saiu do MP, ou sai de lá o que entrou no MP).
    ops.push(env.DB.prepare('INSERT OR IGNORE INTO ni_movements VALUES(?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),other,isIn?-amount:amount,row.local_date,'TRANSFERÊNCIA',text,u.username,'NI-MPX-T:'+row.id,'MPX:'+row.id,now));
  }
  await env.DB.batch(ops);
  return json({ok:true,row:{id:row.id,gross:row.gross/100,fee:row.fee/100,net:row.credit/100,date:row.local_date,installments:row.installments,method:row.method,method_type:row.method_type,source_id:row.source_id}});
}

export async function onRequest({env,request}){
  try{
  const u=await verifyToken(env,request);if(!u)return error('Sessão inválida',401);
  if(u.role!=='gestor')return error('Acesso restrito a gestores',403);
  const url=new URL(request.url),action=url.searchParams.get('action')||'status';
    await setup(env);
    if(action==='status')return json(await status(env));
    if(request.method!=='POST')return error('Método não permitido',405);
    if(!env.MP_ACCESS_TOKEN)return error('Integração não configurada: falta MP_ACCESS_TOKEN no Cloudflare.',424);
    let b={};try{b=await request.json()}catch{}
    if(action==='start'){
      let cutoff=await getState(env,'cutoff');
      if(!cutoff){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(String(b.cutoff||'')))return error('Informe a data de início do extrato.');
        cutoff=new Date(b.cutoff+'T00:00:00-03:00').toISOString();await setState(env,'cutoff',cutoff);
      }
      const recent=await env.DB.prepare("SELECT * FROM ni_mp_reports WHERE status='SOLICITADO' AND requested_at>? ORDER BY id DESC").bind(new Date(Date.now()-40*60e3).toISOString()).first();
      if(recent)return json({ok:true,already:true,report:recent});
      await ensureConfig(env);
      const last=await getState(env,'last_import_end');
      // Sobreposição de 2 dias: o MP pode lançar retroativamente; linhas repetidas são ignoradas.
      const begin=new Date(Math.max(Date.parse(cutoff),last?Date.parse(last)-2*864e5:0)).toISOString().replace(/\.\d{3}Z$/,'Z');
      const end=new Date(Date.now()-60e3).toISOString().replace(/\.\d{3}Z$/,'Z');
      const r=await mp(env,'/v1/account/release_report',{method:'POST',body:JSON.stringify({begin_date:begin,end_date:end})});
      if(r.status===203)return error('O Mercado Pago não aceitou gerar o relatório agora. Tente de novo em alguns minutos.',424);
      const res=await env.DB.prepare('INSERT INTO ni_mp_reports(begin_date,end_date,requested_at,requested_by,status) VALUES(?,?,?,?,?)').bind(begin,end,new Date().toISOString(),u.username,'SOLICITADO').run();
      return json({ok:true,reportId:res.meta?.last_row_id,begin,end});
    }
    if(action==='check')return json({ok:true,...await checkReports(env),...await status(env)});
    if(action==='diag')return json(await diag(env));
    // Pausar/retomar as consultas automáticas (abertura diária e conferência a cada minuto).
    if(action==='pause'){await setState(env,'paused',b.paused?'1':'0');await env.DB.prepare('INSERT INTO ni_finance_audit(at,person,action,account_id,detail) VALUES(?,?,?,?,?)').bind(new Date().toISOString(),u.username,b.paused?'PAUSAR EXTRATO MP':'RETOMAR EXTRATO MP',ACCOUNT,b.paused?'Consultas automáticas pausadas':'Consultas automáticas retomadas').run();return json(await status(env))}
    if(action==='classify')return await classify(env,u,b);
    if(action==='reset-cutoff'){
      const n=await env.DB.prepare('SELECT COUNT(*) n FROM ni_mp_extrato').first();
      if(n.n)return error('Já existem movimentos importados; a data de início não pode mais ser trocada.',409);
      await env.DB.prepare("DELETE FROM ni_mp_state WHERE key IN ('cutoff','last_import_end')").run();
      await env.DB.prepare("DELETE FROM ni_mp_reports").run();return json({ok:true});
    }
    return error('Ação inválida',404);
  }catch(e){console.error('mpextrato',e);return error((e.message||'Erro no extrato do Mercado Pago')+(e.detail?' • '+e.detail:''),424)}
}

// Diagnóstico passo a passo (botão TESTAR CONEXÃO): mostra exatamente o que o Mercado Pago respondeu.
async function diag(env){
  const steps=[];
  const step=async(name,path,init)=>{
    try{const r=await fetch(MP+path,{...(init||{}),headers:{Authorization:'Bearer '+env.MP_ACCESS_TOKEN,'Content-Type':'application/json'}});
      const t=(await r.text()).slice(0,name.startsWith('Lista')?1500:400);steps.push({name,status:r.status,ok:r.ok,body:t});return r}
    catch(e){steps.push({name,status:0,ok:false,body:String(e.message||e)});return null}
  };
  const tok=String(env.MP_ACCESS_TOKEN||'');
  steps.push({name:'Token no Cloudflare',ok:!!tok,status:tok?200:0,body:tok?`cadastrado (${tok.slice(0,8)}…, ${tok.length} caracteres)${tok.startsWith('APP_USR-')?'':' — ATENÇÃO: não começa com APP_USR- (é o token de produção?)'}`:'MP_ACCESS_TOKEN não encontrado'});
  if(!tok)return {steps};
  await step('Conta do token (users/me)','/users/me');
  await step('Configuração do relatório (GET)','/v1/account/release_report/config');
  await step('Lista de relatórios','/v1/account/release_report/list');
  return {steps,reports:(await env.DB.prepare('SELECT id,begin_date,end_date,status,error FROM ni_mp_reports ORDER BY id DESC LIMIT 5').all()).results};
}
