// Lia • grava a conversa como cotação online (tabela online_quotes, origem LIA).
// Enquanto o cliente não toca em "enviar para o WhatsApp" a linha fica como RASCUNHO (não aparece na lista,
// mas entra na taxa de conclusão). Ao enviar vira NOVA, igual às cotações do configurador.
import {json} from '../_shared.js';
import {ensure} from '../cotacoes.js';

const s=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,n);

export async function rateLimit(env,request,escopo,max){
  try{
    await ensure(env);
    const ip=escopo+':'+(request.headers.get('CF-Connecting-IP')||'unknown'),now=Date.now();
    const r=await env.DB.prepare('SELECT n,t FROM online_quotes_rate WHERE ip=?').bind(ip).first();
    if(r&&now-r.t<3600000){if(r.n>=max)return false;await env.DB.prepare('UPDATE online_quotes_rate SET n=n+1 WHERE ip=?').bind(ip).run()}
    else await env.DB.prepare('INSERT INTO online_quotes_rate(ip,n,t) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET n=1,t=excluded.t').bind(ip,now).run();
    return true;
  }catch{return true}
}

const metros=t=>{const n=(String(t||'').replace(/,/g,'.').match(/\d+(\.\d+)?/g)||[]).map(Number);return n.length>=2?[Math.round(n[0]*100),Math.round(n[1]*100)]:[null,null]};

export async function onRequestPost(context){
  const {env,request}=context;
  try{
    await ensure(env);
    if(!(await rateLimit(env,request,'lia-lead',300)))return json({error:'Muitos envios.'},429);
    const b=JSON.parse(await request.text());
    const id=s(b.id,60);if(!/^[a-zA-Z0-9.-]{8,60}$/.test(id))return json({error:'id inválido'},422);
    const cli=b.cliente||{};
    const itens=(Array.isArray(b.itens)?b.itens:[]).slice(0,10).map(i=>{const o={};for(const k of ['produto','ambiente','instalacao','teto','cortineiro','aberturas','canto','prega','forro','tipo','tecido','acabamento','motorizada','medidas'])if(i&&i[k]!=null)o[k]=s(i[k],80);return o});
    const p=itens[0]||{};
    const [L,A]=metros(p.medidas);
    const ambiente=itens.map(i=>(i.ambiente||'?')+' ('+(i.produto||'?')+')').join(', ')||'(conversa iniciada)';
    const fix=p.produto==='Persiana'?[p.tipo,p.acabamento,p.motorizada&&('motorizada: '+p.motorizada)].filter(Boolean).join(' · '):[p.instalacao,p.aberturas&&p.aberturas.toLowerCase(),p.canto].filter(Boolean).join(' · ');
    const tecido=p.produto==='Persiana'?(p.tecido||''):(p.prega?'Prega '+p.prega:'');
    const forro=p.produto==='Persiana'?'':(p.forro||'');
    const tel=s(cli.telefone,20).replace(/[^0-9()+\-\s]/g,'');
    const obs=[cli.cidade&&('Cidade: '+s(cli.cidade,60)),cli.bairro&&('Bairro: '+s(cli.bairro,60)),cli.prazo&&('Prazo: '+s(cli.prazo,30)),!b.completo&&'Informações parciais',p.medidas&&!L&&('Medida: '+p.medidas)].filter(Boolean).join(' • ');
    const enviado=b.enviado?1:0,completo=b.completo?1:0,agora=new Date().toISOString();
    const historico=(Array.isArray(b.historico)?b.historico:[]).slice(-80).map(h=>({de:h&&h.de==='cliente'?'cliente':'lia',t:s(h&&h.t,600)})).filter(h=>h.t);
    const dados=JSON.stringify({itens,cliente:{nome:s(cli.nome,80),cidade:s(cli.cidade,60),bairro:s(cli.bairro,60),prazo:s(cli.prazo,30)},cidade:s(cli.cidade,60),historico,passo:s(b.passo,30),pagina:s(b.pagina,120)});
    const ex=await env.DB.prepare('SELECT status,origem FROM online_quotes WHERE id=?').bind(id).first();
    if(ex&&ex.origem!=='LIA')return json({error:'id inválido'},422);
    if(!ex){
      await env.DB.prepare('INSERT INTO online_quotes(id,grupo,created_at,status,nome,telefone,ambiente,largura,altura,fixacao,tecido,cor,forro,obs,ip,origem,dados,completo,enviado,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(id,id,agora,enviado?'NOVA':'RASCUNHO',s(cli.nome,80)||'(sem nome)',tel,ambiente,L,A,fix,tecido,'',forro,obs,request.headers.get('CF-Connecting-IP')||'','LIA',dados,completo,enviado,agora).run();
    }else{
      // depois de enviada, a situação (NOVA/ATENDIDA) é da loja: a Lia só atualiza os dados.
      const status=ex.status==='RASCUNHO'?(enviado?'NOVA':'RASCUNHO'):ex.status;
      const quando=ex.status==='RASCUNHO'&&enviado?agora:null;
      await env.DB.prepare('UPDATE online_quotes SET status=?,nome=?,telefone=CASE WHEN ?<>\'\' THEN ? ELSE telefone END,ambiente=?,largura=?,altura=?,fixacao=?,tecido=?,forro=?,obs=?,dados=?,completo=?,enviado=MAX(enviado,?),updated_at=?,created_at=COALESCE(?,created_at) WHERE id=?')
        .bind(status,s(cli.nome,80)||'(sem nome)',tel,tel,ambiente,L,A,fix,tecido,forro,obs,dados,completo,enviado,agora,quando,id).run();
    }
    return json({ok:true});
  }catch(e){return json({error:'Não foi possível salvar.'},400)}
}
