// Cotações online (configurador público). Tabela própria no D1: não mexe no banco principal (app_state).
import {verifyToken,json,readDB} from './_shared.js';
const s=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,n);
let colunasOk=false;
export async function ensure(env){
  if(!env.DB)throw new Error('D1 binding DB não configurado.');
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS online_quotes (id TEXT PRIMARY KEY, grupo TEXT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'NOVA', nome TEXT, telefone TEXT, ambiente TEXT, largura REAL, altura REAL, fixacao TEXT, tecido TEXT, cor TEXT, forro TEXT, obs TEXT, ip TEXT)`).run();
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS online_quotes_rate (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)`).run();
  // V18.2 • Lia: origem (CONFIGURADOR/LIA), dados da conversa e conclusão. Colunas novas, sem apagar nada.
  if(!colunasOk){
    for(const c of ["origem TEXT DEFAULT 'CONFIGURADOR'",'dados TEXT','completo INTEGER DEFAULT 1','enviado INTEGER DEFAULT 1','updated_at TEXT']){try{await env.DB.prepare('ALTER TABLE online_quotes ADD COLUMN '+c).run()}catch(_){}}
    colunasOk=true;
  }
}
// Indicadores: um lead = um cliente (as cotações do configurador com vários ambientes contam 1 vez). Datas no horário de Brasília.
async function indicadores(env){
  const L="status NOT IN ('RASCUNHO','EXCLUIDA')",D="date(created_at,'-3 hours')",hoje="date('now','-3 hours')";
  const um=async(where)=>(await env.DB.prepare(`SELECT COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${where}`).first())?.n||0;
  const cards={
    hoje:await um(`${D}=${hoje}`),ontem:await um(`${D}=date(${hoje},'-1 day')`),
    semana:await um(`${D}>=date(${hoje},'-6 days','weekday 1')`),semanaAnterior:await um(`${D}>=date(${hoje},'-13 days','weekday 1') AND ${D}<date(${hoje},'-6 days','weekday 1')`),
    mes:await um(`${D}>=date(${hoje},'start of month')`),mesAnterior:await um(`${D}>=date(${hoje},'start of month','-1 month') AND ${D}<date(${hoje},'start of month')`)
  };
  const dia=(await env.DB.prepare(`SELECT ${D} d,COALESCE(origem,'CONFIGURADOR') o,COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${D}>=date(${hoje},'-29 days') GROUP BY d,o`).all()).results||[];
  const mes=(await env.DB.prepare(`SELECT substr(${D},1,7) m,COALESCE(origem,'CONFIGURADOR') o,COUNT(DISTINCT COALESCE(grupo,id)) n FROM online_quotes WHERE ${L} AND ${D}>=date(${hoje},'start of month','-11 months') GROUP BY m,o`).all()).results||[];
  const lia=await env.DB.prepare(`SELECT COUNT(*) iniciadas,SUM(CASE WHEN status<>'RASCUNHO' THEN 1 ELSE 0 END) enviadas,SUM(CASE WHEN status<>'RASCUNHO' AND completo=1 THEN 1 ELSE 0 END) completas FROM online_quotes WHERE origem='LIA' AND ${D}>=date(${hoje},'-29 days')`).first();
  const hojeTxt=(await env.DB.prepare(`SELECT ${hoje} h`).first())?.h;
  return {cards,dia,mes,lia:{iniciadas:lia?.iniciadas||0,enviadas:lia?.enviadas||0,completas:lia?.completas||0},hoje:hojeTxt};
}
const TECIDOS={'linho':'Linho sintético (prega wave)','sintetico':'Linho sintético','linho6':'Linho composto com 6% de linho natural','linho12':'Linho composto com 12% de linho natural'};
const FIX={'teto':'No teto, com trilho suíço duplo espaçado','parede':'Na parede, com varão wave e suportes'};
const COMPS={'forro':'Apenas o forro','acabamento':'Apenas o tecido de acabamento','completa':'Cortina completa (forro + acabamento)'};
const PREGAS={'wave':'Wave','sobreposta':'Prega sobreposta/tombada (macho/fêmea)','franzida':'Franzida'};
const FRANZ={'minimo':'Franzimento mínimo (2,5 m de tecido por m de cortina)','padrao':'Franzimento padrão (3,0 m de tecido por m de cortina)','plus':'Franzimento plus (3,5 m de tecido por m de cortina)','fixo4':'Franzimento fixo da prega sobreposta (4,0 m de tecido por m de cortina)'};
const CORFIX={'teto':['Branco','Preto'],'parede':['Branco','Preto fosco','Cromado','Prata escovado','Dourado','Ouro velho']};
const CORFORRO={'leve':['Branco','Off-white','Areia','Trigo'],'gab':['Branco','Cinza','Marfim'],'black':['Branco','Marfim']};
const FORRO_FR={'leve':'2:1','gab':'1,5:1','black':'1,5:1','gabardine':'1,5:1','blackout':'1,5:1'};
const ABERT=['Sem abertura (1 folha)','1 abertura central (2 folhas)','2 aberturas (3 folhas)','3 aberturas (4 folhas)','4 aberturas (5 folhas)'];
const FORROS={'sem':'Sem forro','leve':'Forro leve (bloqueio 45%)','gab':'Gabardine (bloqueio 70%)','black':'Blackout 100% leve (bloqueio 100%)','gabardine':'Blackout Gabardine (bloqueio 70%)','blackout':'Blackout 100% microfibra'};
// POST público: o cliente grava a cotação do ambiente. Limite: 30 envios/hora por IP.
export async function onRequestPost(context){
  try{
    await ensure(context.env);
    const b=await context.request.json();
    // V19.6 • o cliente remove um ambiente que já tinha salvo (só dentro da mesma cotação)
    if(b.action==='remover'){const id=s(b.id,60),g=s(b.grupo,60);if(!id||!g)return json({error:'Dados inválidos.'},422);await context.env.DB.prepare("UPDATE online_quotes SET status='EXCLUIDA',updated_at=? WHERE id=? AND grupo=? AND COALESCE(origem,'CONFIGURADOR')='CONFIGURADOR'").bind(new Date().toISOString(),id,g).run();return json({ok:true})}
    const ip=context.request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now();
    const r=await context.env.DB.prepare('SELECT n,t FROM online_quotes_rate WHERE ip=?').bind(ip).first();
    if(r&&now-r.t<3600000){if(r.n>=120)return json({error:'Muitos envios. Tente novamente mais tarde.'},429);await context.env.DB.prepare('UPDATE online_quotes_rate SET n=n+1 WHERE ip=?').bind(ip).run()}
    else await context.env.DB.prepare('INSERT INTO online_quotes_rate(ip,n,t) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET n=1,t=excluded.t').bind(ip,now).run();
    const nome=s(b.nome,80),tel=s(b.telefone,30).replace(/[^0-9()+\-\s]/g,''),amb=s(b.ambiente,60),L=Number(b.largura),A=Number(b.altura);
    if(nome.length<2)return json({error:'Informe seu nome.'},422);
    if(tel.replace(/\D/g,'').length<10)return json({error:'Informe um telefone com DDD.'},422);
    if(!amb)return json({error:'Informe o ambiente.'},422);
    if(!(L>=30&&L<=1500)||!(A>=30&&A<=500))return json({error:'Medidas inválidas.'},422);
    if(!FIX[b.fixacao]||!TECIDOS[b.tecidoTipo]||!FORROS[b.forroTipo])return json({error:'Opções inválidas.'},422);
    // V19.5 • configurador em 7 telas: abertura, composição (forro/acabamento/completa) e prega.
    const comp=COMPS[b.composicao]?b.composicao:'',prega=PREGAS[b.prega]?b.prega:'',ab=Number.isInteger(b.abertura)&&b.abertura>=0&&b.abertura<=4?b.abertura:null;
    if(b.composicao!=null&&!comp)return json({error:'Opções inválidas.'},422);
    if(b.prega!=null&&!prega)return json({error:'Opções inválidas.'},422);
    if(comp==='forro'&&prega==='sobreposta')return json({error:'A prega sobreposta não é feita só no forro.'},422);
    // Prega sobreposta (tombada): franzimento sempre fixo em 4,0 m de tecido por m de cortina.
    const fr=comp==='forro'?'':prega==='sobreposta'?'fixo4':(FRANZ[b.franzimento]&&b.franzimento!=='fixo4'?b.franzimento:'');
    const frForro=comp==='forro'&&prega==='sobreposta'?'4:1':(FORRO_FR[b.forroTipo]||'');
    const corFix=CORFIX[b.fixacao]&&CORFIX[b.fixacao].includes(b.corFixacao)?b.corFixacao:'',persiana=b.persiana===true;
    const corForro=CORFORRO[b.forroTipo]&&CORFORRO[b.forroTipo].includes(b.corForro)?b.corForro:'';
    if(comp&&comp!=='acabamento'&&!corForro)return json({error:'Escolha a cor do forro.'},422);
    if(comp&&!corFix)return json({error:'Escolha a cor do trilho ou do varão.'},422);
    if(comp==='forro'&&b.forroTipo==='sem')return json({error:'Escolha o tipo de forro.'},422);
    const cor=s(b.cor,30);if(!cor&&comp!=='forro')return json({error:'Escolha a cor.'},422);
    let tecidoTxt=TECIDOS[b.tecidoTipo],forroTxt=FORROS[b.forroTipo],obsTxt=s(b.obs,500);
    if(comp){
      tecidoTxt=comp==='forro'?'Somente forro (sem tecido de acabamento)':tecidoTxt+' • prega '+PREGAS[prega];
      forroTxt=comp==='acabamento'?'Sem forro':forroTxt+(corForro?' • cor '+corForro.toLowerCase():'')+(comp==='forro'?' • prega '+PREGAS[prega]:' • franzido suíço')+(frForro?' • franzimento fixo '+frForro:'');
      obsTxt=s([persiana?'TAMBÉM PRECISA DE PERSIANAS':'','Cortina: '+COMPS[comp],fr?'Franzimento'+(comp==='completa'?' do acabamento':'')+': '+FRANZ[fr]:'',frForro?'Franzimento do forro (fixo): '+frForro:'',ab!=null?'Abertura: '+ABERT[ab]:'',obsTxt].filter(Boolean).join(' • '),500);
    }
    const est=b.estimativa&&typeof b.estimativa==='object'?{vista:Number(b.estimativa.vista)||0,p18:Number(b.estimativa.p18)||0,instalacao:s(b.estimativa.instalacao,40)}:null;
    const dados=comp?JSON.stringify({versao:s(b.versao,20),cidade:s(b.cidade,60),consentimento:s(b.consentimento,40),estimativa:est,composicao:comp,prega,franzimento:fr,franzimentoForro:frForro,corFixacao:corFix,corForro,persiana,abertura:ab,folhas:ab!=null?ab+1:null}):null;
    // V19.6 • cada ambiente tem um id do próprio configurador: salvar de novo (editar) atualiza a mesma linha
    const cid=/^[0-9a-f-]{36}$/i.test(String(b.id||''))?String(b.id).toLowerCase():'',id=cid||crypto.randomUUID(),grupo=s(b.grupo,40)||id,agora=new Date().toISOString();
    await context.env.DB.prepare(`INSERT INTO online_quotes(id,grupo,created_at,status,nome,telefone,ambiente,largura,altura,fixacao,tecido,cor,forro,obs,ip,dados,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET nome=excluded.nome,telefone=excluded.telefone,ambiente=excluded.ambiente,largura=excluded.largura,altura=excluded.altura,fixacao=excluded.fixacao,tecido=excluded.tecido,cor=excluded.cor,forro=excluded.forro,obs=excluded.obs,dados=excluded.dados,updated_at=excluded.updated_at,status=CASE WHEN online_quotes.status='EXCLUIDA' THEN 'NOVA' ELSE online_quotes.status END
      WHERE online_quotes.grupo=excluded.grupo`)
      .bind(id,grupo,agora,'NOVA',nome,tel,amb,L,A,FIX[b.fixacao]+(corFix?' • cor '+corFix.toLowerCase():''),tecidoTxt,cor||'—',forroTxt,obsTxt,ip,dados,agora).run();
    return json({ok:true,id,grupo});
  }catch(e){return json({error:e.message||'Não foi possível salvar.'},400)}
}
// GET/PATCH/DELETE: só usuários logados no sistema.
// V19.6 • tabela pública para o valor estimado do configurador: só preços de venda (sem custo nem markup)
// dos tecidos do configurador e dos acessórios. O cálculo usa o mesmo motor do orçamento do sistema.
async function tabela(env){
  const st=await readDB(env);
  const {results}=await env.DB.prepare('SELECT id,internal_code,category,product_name,color,width_cm,unit,price_4x,price_cash,price_18x,active FROM price_products WHERE active=1').all();
  const U=x=>String(x||'').toUpperCase();
  const tecido=p=>U(p.category).includes('TECIDO');
  const okTecido=p=>{const n=U(p.product_name);return n.includes('LINHO')&&n.includes('SINT')||n.startsWith('FORRO LEVE')||n.startsWith('MICROFIBRA LEVE')||n.startsWith('GABARDINE')||n.startsWith('BLACKOUT 100% LEVE')||n.startsWith('BLACKOUT 100% WIDE')};
  const products=(results||[]).filter(p=>tecido(p)?okTecido(p):!U(p.category).includes('PERSIANA'));
  return {priceConfig:st.priceConfig||null,products,at:new Date().toISOString()};
}
export async function onRequestGet(context){
  if(new URL(context.request.url).searchParams.get('tabela')){try{return new Response(JSON.stringify(await tabela(context.env)),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=300'}})}catch(e){return json({error:e.message},500)}}
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  try{await ensure(context.env);
    if(new URL(context.request.url).searchParams.get('stats'))return json(await indicadores(context.env));
    const {results}=await context.env.DB.prepare("SELECT id,grupo,created_at,status,nome,telefone,ambiente,largura,altura,fixacao,tecido,cor,forro,obs,COALESCE(origem,'CONFIGURADOR') origem,dados,completo FROM online_quotes WHERE status<>'EXCLUIDA' AND (status<>'RASCUNHO' OR COALESCE(origem,'')='LIA') ORDER BY COALESCE(updated_at,created_at) DESC LIMIT 500").all();return json({items:results||[]})}
  catch(e){return json({error:e.message},500)}
}
export async function onRequestPatch(context){
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  try{await ensure(context.env);const b=await context.request.json();if(!['NOVA','ATENDIDA'].includes(b.status))return json({error:'Status inválido.'},422);await context.env.DB.prepare('UPDATE online_quotes SET status=? WHERE id=?').bind(b.status,s(b.id,60)).run();return json({ok:true})}
  catch(e){return json({error:e.message},400)}
}
export async function onRequestDelete(context){
  const u=await verifyToken(context.env,context.request);if(!u)return json({error:'Sessão inválida ou expirada.'},401);
  if(u.role!=='gestor')return json({error:'Somente o gestor pode excluir.'},403);
  try{await ensure(context.env);const b=await context.request.json();await context.env.DB.prepare('DELETE FROM online_quotes WHERE id=?').bind(s(b.id,60)).run();return json({ok:true})}
  catch(e){return json({error:e.message},400)}
}
