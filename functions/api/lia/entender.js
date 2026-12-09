// Lia • entende o texto livre do cliente com Workers AI (binding "AI").
// Só é chamada quando o texto não bate com as opções do roteiro.
import {json} from '../_shared.js';
import {rateLimit} from './lead.js';

const MODELO='@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const s=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001F]/g,' ').trim().slice(0,n);

export async function onRequestPost(context){
  const {env,request}=context;
  try{
    if(!(await rateLimit(env,request,'lia-ia',80)))return json({intencao:'resposta',resposta:'Recebi muitas mensagens seguidas. Pode escolher uma das opções?'});
    const b=await request.json();
    const opcoes=(Array.isArray(b.opcoes)?b.opcoes:[]).slice(0,12).map(o=>s(o,40));
    const texto=s(b.texto,300),pergunta=s(b.pergunta,300);
    if(!env.AI||!texto)return json({intencao:'resposta',opcao:null});
    const sistema=`Você é a Lia, assistente virtual da Nova Imagem Cortinas e Persianas (Ponta Grossa/PR).
Sua função é entender a resposta do cliente a uma pergunta do atendimento. Não informe preços nem prazos de entrega.
Responda SOMENTE com um JSON válido, sem texto fora dele, no formato:
{"intencao":"resposta|saudacao|preco|humano|fora|duvida","opcao":<índice da opção escolhida ou null>,"campos":{},"resposta":"<frase curta, opcional>"}
- "resposta": o cliente respondeu à pergunta. Em "opcao" coloque o índice (0, 1, 2...) da opção que corresponde ao que ele disse.
- "preco": ele quer saber valor/preço/orçamento.
- "humano": quer falar com uma pessoa/atendente.
- "saudacao": cumprimento ou conversa social (bom dia, oi, tudo bem, obrigado). Em "resposta" cumprimente de volta em 1 frase curta e simpática. Isso NUNCA é "fora".
- "fora": SOMENTE quando o cliente fala claramente de outro assunto: pedido já feito, reclamação, conserto, atacado ou emprego. Na dúvida, use "resposta" com opcao null. Em "resposta" diga que a equipe vai ajudar pelo WhatsApp.
- "duvida": ele fez uma pergunta sobre os produtos. Em "resposta" explique em até 2 frases simples, sem inventar dados técnicos, e não escolha opção.
Em "campos" você pode preencher o que o cliente disse sem ser perguntado, usando só estas chaves: ambiente, prega, forro, tipo, tecido, instalacao.`;
    const usuario=`Pergunta feita: ${pergunta}\nOpções: ${opcoes.map((o,i)=>i+'='+o).join(' | ')||'(resposta livre)'}\nResposta do cliente: "${texto}"`;
    const r=await env.AI.run(MODELO,{messages:[{role:'system',content:sistema},{role:'user',content:usuario}],max_tokens:220,temperature:0.1});
    const raw=typeof r?.response==='string'?r.response:JSON.stringify(r?.response||'');
    const m=raw.match(/\{[\s\S]*\}/);
    let j={};try{j=JSON.parse(m?m[0]:raw)}catch{return json({intencao:'resposta',opcao:null})}
    const out={intencao:['resposta','saudacao','preco','humano','fora','duvida'].includes(j.intencao)?j.intencao:'resposta'};
    if(Number.isInteger(j.opcao)&&j.opcao>=0&&j.opcao<opcoes.length)out.opcao=j.opcao;
    if(j.resposta)out.resposta=s(j.resposta,280);
    if(j.campos&&typeof j.campos==='object'){out.campos={};for(const k of ['ambiente','prega','forro','tipo','tecido','instalacao'])if(typeof j.campos[k]==='string'&&j.campos[k].trim())out.campos[k]=s(j.campos[k],60)}
    return json(out);
  }catch(e){return json({intencao:'resposta',opcao:null})}
}
