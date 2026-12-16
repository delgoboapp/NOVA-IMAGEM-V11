/* V19.8.0 — Portal promocional: funções comuns (seu portal e portal do parceiro).
   Relatório em PDF, contrato e mensagem de WhatsApp. */
(function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const date=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'—';
const dateTime=iso=>{if(!iso)return '—';const d=new Date(iso);return d.toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})+' '+d.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})};
const voucher=n=>String(n).padStart(6,'0');
const hora=t=>String(t||'').replace(':00','h').replace(':','h');

const NOVA_IMAGEM={fantasia:'NOVA IMAGEM CORTINAS E PERSIANAS',razao:'Luiz Sergio Delgobo - ME',cnpj:'15.115.803/0001-69',endereco:'Avenida Bonifácio Vilela, 170, Loja 03 – Centro, Ponta Grossa - PR, CEP 84.010-330',regime:'Optante pelo Simples Nacional'};

function fillMessage(tpl,{voucher:v,promo:p,partner:pa}){
  const qty=Number(v.kits||0);
  const map={cliente:String(v.client||'').split(' ')[0]||v.client,cliente_completo:v.client,quantidade:String(qty),brinde:qty>1?pluralGift(p.gift_name):p.gift_name,descricao:p.gift_description||'',parceiro:pa?.name||'',endereco:pa?.address||'',data_retirada:date(p.pickup_date),hora_inicio:hora(p.pickup_start),hora_fim:hora(p.pickup_end),voucher:voucher(v.order_no),validade_inicio:date(p.valid_from),validade_fim:date(p.valid_to)};
  return String(tpl||'').replace(/\[([a-z_]+)\]/gi,(m,k)=>k.toLowerCase() in map?map[k.toLowerCase()]:m).replace(/ \(\)/g,'');
}
function pluralGift(n){const s=String(n||'');return s.split(' ').map((w,i)=>i===0&&!/S$/i.test(w)?w+(w===w.toUpperCase()?'S':'s'):w).join(' ')}
function waLink(phone,text){let d=String(phone||'').replace(/\D/g,'');if(d.length>=10&&d.length<=11)d='55'+d;return `https://wa.me/${d}?text=${encodeURIComponent(text)}`}

const PLACEHOLDERS='[cliente] [quantidade] [brinde] [descricao] [parceiro] [endereco] [data_retirada] [hora_inicio] [hora_fim] [voucher] [validade_inicio] [validade_fim]';

/* ---------- contrato ---------- */
function contractText(d){
  const p=d.promo,pa=d.partner||{},s=d.summary||{},f=p.contract_fields||{};
  const blank=(v,n=30)=>v&&String(v).trim()?String(v).trim():'_'.repeat(n);
  const vouchers=(d.vouchers||[]).filter(v=>!v.cancelled_at);
  return `CONTRATO DE PARCERIA PROMOCIONAL — ${p.name}

Pelo presente instrumento particular, as partes abaixo qualificadas:

CONTRATANTE: ${NOVA_IMAGEM.razao} (nome fantasia ${NOVA_IMAGEM.fantasia}), inscrita no CNPJ sob o nº ${NOVA_IMAGEM.cnpj}, com sede na ${NOVA_IMAGEM.endereco}, neste ato representada por ${blank(f.ni_signer)}, CPF ${blank(f.ni_signer_cpf,14)}.

PARCEIRA: ${blank(pa.legal_name||pa.name)}${pa.legal_name&&pa.name?` (nome fantasia ${pa.name})`:''}, inscrita no CNPJ sob o nº ${blank(pa.cnpj,18)}, com sede na ${blank(pa.address)}, telefone ${blank(pa.phone,14)}, e-mail ${blank(pa.email,20)}, neste ato representada por ${blank(f.partner_signer)}, CPF ${blank(f.partner_signer_cpf,14)}.

têm entre si justo e contratado o seguinte:

CLÁUSULA 1 — DO OBJETO
1.1. O presente contrato regula a promoção "${p.name}", pela qual os clientes da CONTRATANTE recebem, como brinde, ${p.gift_name}${p.gift_description?` (${p.gift_description})`:''}, fornecido pela PARCEIRA.
1.2. Regra: a cada ${money(p.rule)} em compras na CONTRATANTE, o cliente tem direito a 1 (um) brinde, limitado a ${p.max_per_client} brinde(s) por cliente${p.gift_limit?` e a ${p.gift_limit} brindes no total da promoção`:''}.
1.3. Validade da promoção: compras realizadas de ${date(p.valid_from)} a ${date(p.valid_to)}.

CLÁUSULA 2 — DA RETIRADA
2.1. Os brindes serão retirados pelos clientes no estabelecimento da PARCEIRA, em ${date(p.pickup_date)}, das ${hora(p.pickup_start)} às ${hora(p.pickup_end)}.
2.2. A retirada só será feita mediante apresentação do número do voucher (número do pedido) e dos 4 (quatro) últimos dígitos do CPF/CNPJ do cliente, conferidos no portal do parceiro, onde a PARCEIRA registrará a baixa no ato da entrega.
2.3. Não será possível retirar o brinde fora da data e do horário estipulados. No horário limite, o sistema de retirada será desativado automaticamente.

CLÁUSULA 3 — DA QUANTIDADE E DO VALOR
3.1. Foram emitidos ${s.kits||0} brinde(s) em ${s.clients||0} voucher(s), conforme relação anexa.
3.2. Valor unitário de cada brinde: ${money(p.gift_value)}. Valor máximo previsto: ${money(s.previsto)}.
3.3. A CONTRATANTE pagará à PARCEIRA SOMENTE os brindes efetivamente retirados e registrados no portal. Brindes não retirados não geram qualquer cobrança.

CLÁUSULA 4 — DO PAGAMENTO
4.1. O pagamento será feito em até ${blank(f.pay_days,4)} dias após a data de retirada, por meio de ${blank(f.pay_method,20)}, mediante o relatório de retiradas do portal.

CLÁUSULA 5 — DAS OBRIGAÇÕES DA PARCEIRA
5.1. Entregar o brinde descrito na Cláusula 1, em boas condições de qualidade, higiene e consumo, a todo cliente que apresentar voucher válido no período de retirada.
5.2. Registrar no portal cada retirada no momento da entrega.

CLÁUSULA 6 — DA PROTEÇÃO DE DADOS (LGPD)
6.1. A PARCEIRA utilizará os dados dos clientes a que tiver acesso exclusivamente para a entrega dos brindes desta promoção, sendo vedado qualquer outro uso, cessão ou armazenamento.

CLÁUSULA 7 — DO FORO
7.1. Fica eleito o foro da Comarca de Ponta Grossa/PR para dirimir quaisquer questões oriundas deste contrato.

E, por estarem justas e contratadas, as partes assinam o presente em 2 (duas) vias de igual teor.

${blank(f.city||'Ponta Grossa/PR',20)}, ${new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'})}.


_______________________________________
${NOVA_IMAGEM.razao}
${blank(f.ni_signer)} — CPF ${blank(f.ni_signer_cpf,14)}


_______________________________________
${pa.legal_name||pa.name||'PARCEIRA'}
${blank(f.partner_signer)} — CPF ${blank(f.partner_signer_cpf,14)}


ANEXO — RELAÇÃO DE VOUCHERS
${vouchers.map(v=>`Voucher ${voucher(v.order_no)} — ${v.client} — ${v.kits} brinde(s)`).join('\n')||'(nenhum voucher emitido)'}`;
}

/* ---------- relatório ---------- */
function reportHTML(d,{partnerView=false}={}){
  const p=d.promo,pa=d.partner||{},s=d.summary||{},ph=d.phase||{};
  const vs=(d.vouchers||[]).filter(v=>!v.cancelled_at);
  const st=v=>Number(v.retirados)>=Number(v.kits)&&Number(v.kits)>0?'RETIRADO':Number(v.retirados)>0?'PARCIAL':'PENDENTE';
  const logo=pa.logo?`<div style="background:#111;border-radius:8px;padding:6px 10px"><img src="${esc(pa.logo)}" style="height:64px;max-width:200px;object-fit:contain;display:block" alt=""></div>`:'';
  return `<div class="rep">
  <div class="rep-head">${logo}<div><h1>RELATÓRIO DA PROMOÇÃO</h1><h2>${esc(p.name)}</h2><p>${esc(pa.name||'')} × ${NOVA_IMAGEM.fantasia}</p></div></div>
  <table class="rep-kv"><tr><td>Brinde</td><td><b>${esc(p.gift_name)}</b>${p.gift_description?' — '+esc(p.gift_description):''}</td><td>Situação</td><td><b>${esc(ph.label||'')}</b></td></tr>
  <tr><td>Regra</td><td>1 a cada ${money(p.rule)} (até ${p.max_per_client} por cliente)${p.gift_limit?` • limite ${p.gift_limit}`:''}</td><td>Validade</td><td>${date(p.valid_from)} a ${date(p.valid_to)}</td></tr>
  <tr><td>Retirada</td><td>${date(p.pickup_date)}, das ${hora(p.pickup_start)} às ${hora(p.pickup_end)}</td><td>Emitido em</td><td>${dateTime(new Date().toISOString())}</td></tr></table>
  <div class="rep-boxes"><div><span>VOUCHERS</span><b>${s.clients||0}</b></div><div><span>BRINDES</span><b>${s.kits||0}</b></div><div class="o"><span>RETIRADOS</span><b>${s.retirados||0}</b></div><div class="g"><span>A RETIRAR</span><b>${s.aRetirar||0}</b></div></div>
  <div class="rep-pay"><span>Valor por brinde: <b>${money(s.valorBrinde)}</b></span><span>VALOR A PAGAR PELA NOVA IMAGEM (${s.retirados||0} retirados): <b>${money(s.aPagar)}</b></span>${!partnerView&&s.vendas?`<span>Vendas nos pedidos da promoção: <b>${money(s.vendas)}</b></span>`:''}</div>
  <h3>VOUCHERS</h3>
  <table class="rep-t"><thead><tr><th>VOUCHER</th><th>CLIENTE</th>${partnerView?'':'<th>CPF/CNPJ</th><th>TELEFONE</th><th>VALOR</th>'}<th>BRINDES</th><th>RETIRADOS</th><th>STATUS</th></tr></thead><tbody>
  ${vs.map(v=>`<tr><td>${voucher(v.order_no)}</td><td>${esc(v.client)}</td>${partnerView?'':`<td style="white-space:nowrap">${esc(v.document)}</td><td style="white-space:nowrap">${esc(v.phone)}</td><td style="white-space:nowrap">${money(v.order_value)}</td>`}<td>${v.kits}</td><td>${v.retirados}</td><td>${st(v)}</td></tr>`).join('')||'<tr><td colspan="8">Nenhum voucher.</td></tr>'}
  </tbody></table>
  <h3>HISTÓRICO DE RETIRADAS</h3>
  <table class="rep-t"><thead><tr><th>DATA E HORA</th><th>VOUCHER</th><th>CLIENTE</th><th>QTD.</th><th>BAIXA POR</th></tr></thead><tbody>
  ${(d.retiradas||[]).map(r=>`<tr><td>${dateTime(r.at)}</td><td>${voucher(r.order_no)}</td><td>${esc(r.client||'')}</td><td>${r.qty}</td><td>${esc(r.by_kind||'')}</td></tr>`).join('')||'<tr><td colspan="5">Nenhuma retirada.</td></tr>'}
  </tbody></table>
  <p class="rep-foot">Portal promocional • ${NOVA_IMAGEM.fantasia} • CNPJ ${NOVA_IMAGEM.cnpj}</p></div>`;
}

const PRINT_CSS=`@page{size:A4;margin:14mm}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.rep,.ctr{font-family:Inter,Arial,sans-serif;color:#111;font-size:11.5pt}
.rep-head{display:flex;gap:18px;align-items:center;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:12px}
.rep h1{font-size:13pt;margin:0;letter-spacing:1px}.rep h2{font-size:17pt;margin:2px 0}.rep-head p{margin:0;color:#444}
.rep h3{font-size:11pt;letter-spacing:1px;margin:16px 0 6px}
.rep-kv{width:100%;border-collapse:collapse;margin-bottom:10px}.rep-kv td{padding:4px 6px;border:1px solid #ccc;font-size:10pt}.rep-kv td:nth-child(odd){background:#f3f3f3;width:12%;font-weight:600}
.rep-boxes{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.rep-boxes div{border:1px solid #bbb;border-radius:6px;padding:8px}.rep-boxes span{display:block;font-size:8.5pt;letter-spacing:1px;color:#444}.rep-boxes b{font-size:18pt}
.rep-boxes .o{background:#fde3c8}.rep-boxes .g{background:#d3f0dc}
.rep-pay{display:flex;flex-direction:column;gap:3px;border:2px solid #111;border-radius:6px;padding:8px 10px;font-size:11pt}
.rep-t{width:100%;border-collapse:collapse;font-size:9.5pt}.rep-t th{background:#111;color:#fff;text-align:left;padding:5px}.rep-t td{border-bottom:1px solid #ddd;padding:5px}
.rep-foot{margin-top:18px;color:#666;font-size:8.5pt;text-align:center}
.ctr{white-space:pre-wrap;line-height:1.5;font-size:11pt}`;

/* Abre uma janela só com o conteúdo e chama a impressão (Salvar como PDF / imprimir / compartilhar). */
function printDoc(title,innerHTML){
  const w=window.open('','_blank');
  if(!w){alert('Libere as janelas (pop-up) deste site para gerar o PDF.');return}
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;background:#fff}${PRINT_CSS}</style></head><body>${innerHTML}<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`);
  w.document.close();
}

window.PromoShared={esc,money,date,dateTime,voucher,hora,fillMessage,waLink,PLACEHOLDERS,contractText,reportHTML,printDoc,NOVA_IMAGEM};
})();
