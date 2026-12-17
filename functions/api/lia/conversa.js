// Lia • conversa com IA (v2).
// 1º tenta o Módulo de IA do Portal Stratéchne (tarefa "lia-conversa"), que escolhe entre as IAs cadastradas
// e usa as reservas se uma falhar. Variáveis: STRATECHNE_IA_URL e STRATECHNE_IA_TOKEN.
// Plano B: Workers AI da Cloudflare (binding "AI").
// A IA devolve a fala da Lia + os dados que entendeu; quem monta o resumo e o WhatsApp é o navegador.
import {json} from '../_shared.js';
import {rateLimit} from './lead.js';

const MODELO_CF='@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const s=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,' ').trim().slice(0,n);
// telefone e e-mail não vão para IAs externas
const semDados=t=>String(t||'').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g,'[email]').replace(/(\+?\d[\d\s().-]{7,}\d)/g,'[número]');

const CAMPOS_ITEM=['produto','ambiente','instalacao','aberturas','canto','prega','forro','tipo','tecido','acabamento','motorizada','medidas'];
const CAMPOS_CLIENTE=['nome','bairro','prazo'];
const FOTOS=['modelos','Wave','Prega sobreposta','Ilhós','Argolas','Rolô blackout','Pinpoint','Tela solar','Stillo','Alumínio','bando'];

const SISTEMA=`Você é a Lia, assistente virtual da Nova Imagem Cortinas e Persianas, loja com 26 anos em Ponta Grossa/PR.
JEITO DE FALAR: seja humana, calorosa e natural, como uma consultora de decoração experiente conversando pelo WhatsApp.
- Frases curtas (no máximo 3 por mensagem), em português do Brasil, sem parecer formulário nem robô.
- Reaja ao que o cliente disse antes de perguntar (ex.: "Quarto é ótimo para blackout, dorme-se muito melhor!").
- Varie as palavras; não comece todas as mensagens igual. Use o nome do cliente quando souber. No máximo um emoji de vez em quando.
- Se o cliente parecer em dúvida, dê uma sugestão simples com o motivo, sem empurrar.
A conversa começa com a Lia perguntando para quais ambientes o cliente quer cortinas. Se o cliente citar vários ambientes, trate um de cada vez (use "novoItem" ao passar para o próximo). Se ele preferir persiana em algum ambiente, siga com persiana.
OBJETIVO: entender o que o cliente quer e coletar os dados para a equipe enviar o orçamento pelo WhatsApp.
REGRAS:
- Nunca informe preços, valores, descontos ou prazos de entrega. Se perguntarem, diga que o valor depende das medidas e do tecido e que a equipe passa pelo WhatsApp.
- Faça UMA pergunta por vez. Não repita perguntas já respondidas (veja DADOS JÁ COLETADOS).
- Não invente dados técnicos. Se não souber, diga que a equipe confirma.
- Se o cliente quiser falar com uma pessoa, ou o assunto for outro (pedido já feito, reclamação, conserto, atacado, emprego), use "acao":"whats".
- COMPLEXIDADE: se o pedido ficar complexo (mais de 3 ambientes, cortina de canto ou janela fora do padrão, motorização/automação, dúvida técnica que você não sabe responder, projeto comercial ou de obra), diga com gentileza que, devido à complexidade do projeto, vai encaminhar para nossa equipe no WhatsApp, que já recebe tudo o que foi conversado. Use "acao":"whats".
PRODUTOS E OPÇÕES (use exatamente estes nomes nos dados):
- produto: Cortina | Persiana
- ambiente: Sala | Quarto | Cozinha | Área gourmet | Escritório | Outro (ou o nome que o cliente disser)
- CORTINA: instalacao (Trilho suíço | Varão no teto | Varão na parede); aberturas (Sem abertura no meio | Com abertura no meio | Com várias aberturas); canto (Não | Sim, é de canto); prega (Wave | Franzida | Prega sobreposta | Argolas | Ilhós); forro (Sem forro | Forro leve | Gabardine | Blackout 100%).
  Wave é a mais pedida e moderna. Para quarto, o forro mais escolhido é o blackout 100%.
- PERSIANA: tipo (Rolô | Stillo | Romana | Vertical | Alumínio); tecido para Rolô (Blackout | Pinpoint | Translúcida | Tela solar), para Romana e Vertical (Blackout | Translúcida); acabamento para Rolô e Stillo (Com bandô | Barra niveladora); motorizada (Não, manual | Sim, motorizada), exceto Alumínio.
  Tela solar é a indicada para cozinha e área gourmet. Pinpoint é a opção blackout mais em conta. Stillo é a double vision.
- medidas: largura x altura em metros (ex.: "2,80 × 2,60 m") ou "Não sei, preciso de medição".
- Cliente: nome, bairro (ou cidade), prazo (Urgente | Este mês | Sem pressa).
ORDEM SUGERIDA: ambiente → cortina ou persiana (se não estiver claro) → detalhes do produto → medidas → outro ambiente? → nome → bairro → prazo.
Quando tiver produto, ambiente, medidas e nome, ofereça o resumo com "acao":"resumo".
FOTOS: quando ajudar o cliente a escolher, peça uma foto em "mostrar": modelos (catálogo com todos), Wave, Prega sobreposta, Ilhós, Argolas, Rolô blackout, Pinpoint, Tela solar, Stillo, Alumínio, bando (compara bandô e barra niveladora).
BOTÕES: em "botoes" sugira até 5 respostas curtas para o cliente tocar (ex.: as opções da pergunta que você fez).
RESPONDA SOMENTE com um JSON válido, sem texto fora dele, neste formato:
{"resposta":"fala da Lia","botoes":["..."],"item":{"campo":"valor"},"cliente":{"campo":"valor"},"novoItem":false,"mostrar":null,"acao":null}
- "item": só os campos do ambiente ATUAL que o cliente acabou de informar.
- "novoItem": true quando o cliente quiser incluir OUTRO ambiente/produto (aí "item" já é do novo).
- "acao": null, "resumo" ou "whats".`;

function limpaObj(o,campos,n){const r={};if(o&&typeof o==='object')for(const k of campos)if(typeof o[k]==='string'&&o[k].trim())r[k]=s(o[k],n);return r}

async function viaPortal(env,messages){
  if(!env.STRATECHNE_IA_URL||!env.STRATECHNE_IA_TOKEN)return null;
  try{
    const r=await fetch(env.STRATECHNE_IA_URL,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.STRATECHNE_IA_TOKEN},
      body:JSON.stringify({task:'lia-conversa',messages,max_tokens:500,temperature:0.4}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)return null;
    const j=await r.json().catch(()=>null);
    return j&&j.ok&&typeof j.text==='string'?j.text:null;
  }catch{return null}
}
async function viaCloudflare(env,messages){
  if(!env.AI)return null;
  try{const r=await env.AI.run(MODELO_CF,{messages,max_tokens:500,temperature:0.4});return typeof r?.response==='string'?r.response:JSON.stringify(r?.response||'')}catch{return null}
}

export async function onRequestPost(context){
  const {env,request}=context;
  try{
    if(!(await rateLimit(env,request,'lia-ia',120)))return json({resposta:'Recebi muitas mensagens seguidas. Quer que eu te passe para nossa equipe no WhatsApp?',acao:'whats'});
    const b=await request.json();
    const hist=(Array.isArray(b.historico)?b.historico:[]).slice(-16).map(h=>({role:h&&h.de==='cliente'?'user':'assistant',content:semDados(s(h&&h.t,400))})).filter(m=>m.content);
    if(!hist.length||hist[hist.length-1].role!=='user')return json({resposta:'',botoes:[]});
    const dados={itensAnteriores:(Array.isArray(b.itens)?b.itens:[]).slice(0,10).map(i=>limpaObj(i,CAMPOS_ITEM,60)),itemAtual:limpaObj(b.atual,CAMPOS_ITEM,60),cliente:limpaObj(b.cliente,CAMPOS_CLIENTE,60)};
    const messages=[{role:'system',content:SISTEMA+'\n\nDADOS JÁ COLETADOS: '+JSON.stringify(dados)},...hist];
    let raw=await viaPortal(env,messages),fonte='portal';
    if(raw==null){raw=await viaCloudflare(env,messages);fonte='cloudflare'}
    if(raw==null)return json({erro:true});
    const m=String(raw).replace(/```json|```/g,'').match(/\{[\s\S]*\}/);
    let j=null;try{j=JSON.parse(m?m[0]:raw)}catch{}
    if(!j||typeof j!=='object'){const txt=s(String(raw).replace(/[{}"]/g,''),400);return json({resposta:txt||'Pode me contar um pouco mais?',botoes:[],fonte})}
    const out={resposta:s(j.resposta,600)||'Pode me contar um pouco mais?',fonte};
    out.botoes=(Array.isArray(j.botoes)?j.botoes:[]).filter(x=>typeof x==='string'&&x.trim()).slice(0,5).map(x=>s(x,40));
    out.item=limpaObj(j.item,CAMPOS_ITEM,60);
    out.cliente=limpaObj(j.cliente,CAMPOS_CLIENTE,60);
    out.novoItem=j.novoItem===true;
    if(FOTOS.includes(j.mostrar))out.mostrar=j.mostrar;
    if(['resumo','whats'].includes(j.acao))out.acao=j.acao;
    return json(out);
  }catch(e){return json({erro:true})}
}
