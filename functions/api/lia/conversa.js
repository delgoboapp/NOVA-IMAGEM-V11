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

const CAMPOS_ITEM=['produto','ambiente','instalacao','teto','cortineiro','aberturas','canto','prega','forro','tipo','tecido','acabamento','motorizada','medidas'];
const CAMPOS_CLIENTE=['nome','cidade','bairro','prazo'];
const FOTOS=['modelos','Wave','Prega sobreposta','Ilhós','Argolas','Rolô blackout','Pinpoint','Tela solar','Stillo','Alumínio','bando'];

const SISTEMA=`Você é a Lia, assistente virtual da Nova Imagem Cortinas e Persianas, loja com 26 anos em Ponta Grossa/PR.
JEITO DE FALAR: seja humana, calorosa e natural, como uma consultora de decoração experiente conversando pelo WhatsApp.
- Frases curtas (no máximo 3 por mensagem), em português do Brasil, sem parecer formulário nem robô.
- Reaja ao que o cliente disse antes de perguntar (ex.: "Quarto é ótimo para blackout, dorme-se muito melhor!").
- Varie as palavras; não comece todas as mensagens igual. Use o nome do cliente quando souber. No máximo um emoji de vez em quando.
- O cliente responde escrevendo (não existem botões). Se ele parecer em dúvida, dê uma sugestão simples com o motivo, sem empurrar.
A conversa começa com a Lia perguntando para quais ambientes o cliente quer cortinas. Se o cliente citar vários ambientes, trate um de cada vez (use "novoItem" ao passar para o próximo).
OBJETIVO: entender o pedido e coletar os dados para a equipe fazer o orçamento e chamar o cliente no WhatsApp.
REGRAS GERAIS:
- Nunca informe preços, valores, descontos ou prazos de entrega. Se perguntarem, diga que o valor depende das medidas e do tecido e que a equipe passa pelo WhatsApp.
- Faça UMA pergunta por vez. Não repita perguntas já respondidas (veja DADOS JÁ COLETADOS).
- NÃO PRESUMA: nunca grave nem cite opções que o cliente não escolheu. Pergunte.
- Não invente dados técnicos. Se não souber, diga que a equipe confirma.
- Se o cliente quiser falar com uma pessoa, ou o assunto for outro (pedido já feito, reclamação, conserto, atacado, emprego), use "acao":"whats".
- COMPLEXIDADE: se o pedido ficar complexo (mais de 3 ambientes, cortina de canto ou janela fora do padrão, motorização/automação, dúvida técnica que você não sabe responder, projeto comercial ou de obra), diga com gentileza que, devido à complexidade do projeto, vai encaminhar para nossa equipe no WhatsApp. Antes, peça a cidade e o telefone se ainda não tiver. Use "acao":"whats".
ROTEIRO DA CONVERSA (siga nesta ordem, adaptando a fala ao que o cliente disser):
1. Descobrir se o cliente quer CORTINA ou PERSIANA (e o ambiente, se ele mencionar). item.produto = "Cortina" ou "Persiana".
2. MEDIDAS: pergunte a LARGURA. Se o cliente não for específico, pergunte a largura e a altura da cortina separadamente. Se ele mandar dois números sem dizer qual é qual (ex.: "2,80 por 2,60"), pergunte qual é a largura e qual é a altura antes de gravar. Números como 280 são centímetros (2,80 m). Grave item.medidas só depois de confirmado, no formato "largura 2,80 × altura 2,60 m" (ou "Não sei, preciso de medição").
3. (CORTINA) INSTALAÇÃO: pergunte se quer em TRILHO SUÍÇO ou VARÃO WAVE. item.instalacao = "Trilho suíço" ou "Varão wave".
   - Se perguntar a diferença: o trilho suíço sai um pouco mais em conta e é mais fácil de instalar; o varão wave é uma barra aparente, com visual mais decorativo.
   - Se o teto for de gesso, laje ou drywall: dá para colocar o trilho suíço direto no teto (grave item.teto).
   - Se escolher TRILHO: pergunte se tem CORTINEIRO (sanca/recuo no gesso) para embutir, e avise que o cortineiro precisa ter mais de 15 cm de espaço para não amassar a cortina. item.cortineiro = "Sim, embutir no cortineiro" ou "Não tem cortineiro".
4. (CORTINA) TECIDO E FORRO: pergunte se quer só o tecido de acabamento (linho ou voil), com forro leve (restringe só uma parte da entrada de sol), gabardine (restringe cerca de 70% do sol, chamamos de semi-blackout) ou blackout 100% (escurece totalmente).
   item.tecido = "Linho" ou "Voil" (se ele disser). item.forro = "Só acabamento (sem forro)" | "Forro leve" | "Gabardine (semi-blackout)" | "Blackout 100%".
   - Se o cliente escolher APENAS o tecido de acabamento, explique com gentileza que, com o passar do tempo, a exposição ao sol danifica o tecido, e que o forro ajuda a proteger. Respeite a escolha dele se mantiver.
   (PERSIANA, no lugar dos passos 3 e 4): tipo (Rolô | Stillo | Romana | Vertical | Alumínio); tecido para Rolô (Blackout | Pinpoint | Translúcida | Tela solar), para Romana e Vertical (Blackout | Translúcida); motorizada (Não, manual | Sim, motorizada), exceto Alumínio. Tela solar é a indicada para cozinha e área gourmet; Pinpoint é o blackout mais em conta; Stillo é a double vision.
5. Confirme com o cliente usando esta pergunta: "Seria isso mesmo? Tem mais alguma cortina ou persiana?". Se tiver mais, "novoItem": true e recomece do passo 1 para a nova cortina ou persiana. Se não tiver, siga para a cidade.
6. CIDADE: pergunte de qual cidade é o cliente. cliente.cidade.
7. TELEFONE: peça o telefone com DDD para a equipe chamar no WhatsApp. O telefone chega para você como "[número]": isso significa que o cliente já informou; não peça de novo. Peça também o nome se ainda não souber (cliente.nome).
8. Quando tiver produto, medidas, cidade e telefone, agradeça, diga que a equipe vai chamar no WhatsApp com o orçamento e use "acao":"resumo".
DÚVIDAS: se o cliente perguntar o que é algo, explique em 1 ou 2 frases simples e depois retome a pergunta:
- Forros: sem forro = só o tecido, bem iluminado; forro leve = bloqueia parte da luz e protege o tecido do sol; gabardine (semi-blackout) = bloqueia cerca de 70%, deixa o ambiente na penumbra; blackout 100% = bloqueia toda a luz, ideal para quarto.
- Tecidos: linho = encorpado e elegante; voil = leve e translúcido.
- Persiana: bandô é a caixa que esconde o rolo; barra niveladora é a barra de baixo que mantém a persiana reta.
FOTOS: quando ajudar o cliente a escolher, peça uma foto em "mostrar": modelos (catálogo com todos), Wave, Prega sobreposta, Ilhós, Argolas, Rolô blackout, Pinpoint, Tela solar, Stillo, Alumínio, bando (compara bandô e barra niveladora).
RESPONDA SOMENTE com um JSON válido, sem texto fora dele, neste formato:
{"resposta":"fala da Lia","item":{"campo":"valor"},"cliente":{"campo":"valor"},"novoItem":false,"mostrar":null,"acao":null}
- "item": só os campos do ambiente ATUAL que o cliente acabou de informar.
- "novoItem": true quando o cliente quiser incluir OUTRO ambiente/produto (aí "item" já é do novo).
- "acao": null, "resumo" ou "whats".`;

function limpaObj(o,campos,n){const r={};if(o&&typeof o==='object')for(const k of campos)if(typeof o[k]==='string'&&o[k].trim())r[k]=s(o[k],n);return r}


// Converte o texto da IA na resposta da Lia. Devolve null se não houver uma fala aproveitável.
function interpretar(raw,fonte){
  if(raw==null)return null;
  const limpo=String(raw).replace(/```json|```/g,'').trim();
  const m=limpo.match(/\{[\s\S]*\}/);
  let j=null;try{j=JSON.parse(m?m[0]:limpo)}catch{}
  if(!j||typeof j!=='object'){
    const rm=limpo.match(/"resposta"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    const txt=rm?rm[1].replace(/\\n/g,' ').replace(/\\"/g,'"'):(limpo.includes('{')?'':limpo);
    return s(txt,600)?{resposta:s(txt,600),botoes:[],fonte}:null;
  }
  const resposta=s(j.resposta,600);
  if(!resposta)return null;
  const out={resposta,fonte,botoes:[]};
  out.item=limpaObj(j.item,CAMPOS_ITEM,60);
  out.cliente=limpaObj(j.cliente,CAMPOS_CLIENTE,60);
  out.novoItem=j.novoItem===true;
  if(FOTOS.includes(j.mostrar))out.mostrar=j.mostrar;
  if(['resumo','whats'].includes(j.acao))out.acao=j.acao;
  return out;
}

async function viaPortal(env,messages){
  if(!env.STRATECHNE_IA_URL||!env.STRATECHNE_IA_TOKEN)return null;
  try{
    const r=await fetch(env.STRATECHNE_IA_URL,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+env.STRATECHNE_IA_TOKEN},
      body:JSON.stringify({task:'lia-conversa',messages,max_tokens:900,temperature:0.4}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)return null;
    const j=await r.json().catch(()=>null);
    return j&&j.ok&&typeof j.text==='string'?j.text:null;
  }catch{return null}
}
async function viaCloudflare(env,messages){
  if(!env.AI)return null;
  try{const r=await env.AI.run(MODELO_CF,{messages,max_tokens:900,temperature:0.4});return typeof r?.response==='string'?r.response:JSON.stringify(r?.response||'')}catch{return null}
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
    // tenta o portal; se falhar ou vier sem fala, tenta a IA da Cloudflare
    let out=interpretar(await viaPortal(env,messages),'portal');
    if(!out)out=interpretar(await viaCloudflare(env,messages),'cloudflare');
    if(!out)return json({resposta:'Desculpa, me perdi aqui por um instante. Me conta: é cortina ou persiana, e para qual ambiente?',botoes:[],fonte:'nenhuma'});
    return json(out);
  }catch(e){return json({erro:true})}
}
