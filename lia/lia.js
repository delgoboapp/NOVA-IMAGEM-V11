/* Lia — assistente virtual Nova Imagem (v1)
   Inclua no site:  <script src="/lia/lia.js" defer></script>
   O roteiro roda aqui no navegador; a IA (Workers AI) só é chamada
   quando o cliente digita texto livre que não bate com as opções. */
(function () {
  'use strict';
  const WHATS = '5542988011435';
  const API = '/api/lia';
  const IMG = '/lia/img/';

  const FOTOS = {
    'Wave': ['wave.jpg'], 'Prega sobreposta': ['prega.jpg'], 'Ilhós': ['ilhos.jpg'], 'Argolas': ['ilhos.jpg'],
    'Rolô blackout': ['blackout.jpg'], 'Pinpoint': ['blackout.jpg'], 'Tela solar': ['telasolar.jpg'],
    'Stillo': ['stillo.jpg'], 'Alumínio': ['aluminio.jpg']
  };
  const MODELOS = [
    { nome: 'Cortina wave', foto: 'wave.jpg', set: { produto: 'Cortina', prega: 'Wave' } },
    { nome: 'Pregas sobrepostas', foto: 'prega.jpg', set: { produto: 'Cortina', prega: 'Prega sobreposta' } },
    { nome: 'Ilhós e argola', foto: 'ilhos.jpg', set: { produto: 'Cortina', prega: 'Ilhós' } },
    { nome: 'Rolô blackout', foto: 'blackout.jpg', set: { produto: 'Persiana', tipo: 'Rolô', tecido: 'Blackout' } },
    { nome: 'Rolô tela solar', sub: 'Cozinhas e áreas gourmet', foto: 'telasolar.jpg', set: { produto: 'Persiana', tipo: 'Rolô', tecido: 'Tela solar' } },
    { nome: 'Persiana Stillo', sub: 'Double vision / stripe', foto: 'stillo.jpg', set: { produto: 'Persiana', tipo: 'Stillo' } },
    { nome: 'Persiana de alumínio', foto: 'aluminio.jpg', set: { produto: 'Persiana', tipo: 'Alumínio' } }
  ];

  // ---------- estado ----------
  const S = {
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)),
    itens: [], atual: {}, cliente: {}, passo: null, historico: [], enviado: false, _explicou: {}
  };

  // ---------- roteiro ----------
  // Cada passo: pergunta, opções (chips), campo onde grava, e quando se aplica.
  const PASSOS = {
    produto: { q: 'Você procura cortina, persiana ou as duas?', op: ['Cortina', 'Persiana', 'As duas', 'Ver modelos'], campo: 'produto' },
    ambiente: { q: 'Para qual ambiente?', op: ['Sala', 'Quarto', 'Cozinha', 'Área gourmet', 'Escritório', 'Outro'], campo: 'ambiente' },
    // cortina
    instalacao: { q: 'Como vai ser a instalação?', op: ['Trilho suíço', 'Varão no teto', 'Varão na parede'], campo: 'instalacao', se: i => i.produto === 'Cortina',
      ajuda: ['Me explica as instalações', 'Trilho suíço: fica fixado no teto, é discreto e a cortina corre leve.\nVarão no teto: barra aparente presa no teto, com ponteiras nas pontas.\nVarão na parede: barra aparente presa na parede, acima da janela.'] },
    aberturas: { q: 'Como a cortina vai abrir?', op: ['Sem abertura no meio', 'Com abertura no meio', 'Com várias aberturas'], campo: 'aberturas', se: i => i.produto === 'Cortina',
      ajuda: ['Me explica as aberturas', 'Sem abertura no meio: a cortina é uma peça só e corre toda para um lado.\nCom abertura no meio: duas partes que se abrem do centro para os lados.\nCom várias aberturas: mais de duas partes, comum em janelas grandes ou com portas no meio.'] },
    canto: { q: 'A cortina é de canto (em ângulo)?', op: ['Não', 'Sim, é de canto'], campo: 'canto', se: i => i.produto === 'Cortina' },
    prega: { q: 'Qual acabamento de prega você prefere?', op: ['Wave', 'Franzida', 'Prega sobreposta', 'Argolas', 'Ilhós'], campo: 'prega', se: i => i.produto === 'Cortina',
      ajuda: ['Me explica as pregas', 'Wave: ondas regulares e modernas, é a mais pedida hoje.\nFranzida: pregas soltas, visual mais clássico e aconchegante.\nPrega sobreposta (prega macho): pregas dobradas e alinhadas, visual elegante.\nArgolas e ilhós: a cortina corre pelo varão em argolas, visual mais despojado.'] },
    forro: { q: i => 'E o forro?' + (i.ambiente === 'Quarto' ? ' Para quarto, o mais escolhido é o blackout 100%, que escurece totalmente.' : ' Para salas, forro leve ou gabardine deixam a luz mais suave.'),
      op: ['Sem forro', 'Forro leve', 'Gabardine', 'Blackout 100%'], campo: 'forro', se: i => i.produto === 'Cortina',
      ajuda: ['Me explica os forros', 'O forro fica atrás do tecido da cortina e define quanta luz entra:\n• Sem forro: só o tecido, a luz passa bastante e o visual fica leve.\n• Forro leve: bloqueia cerca de 45% da luz e protege o tecido do sol.\n• Gabardine: bloqueia cerca de 70%, deixa o ambiente na penumbra.\n• Blackout 100%: bloqueia toda a luz, ideal para quarto e para quem dorme de dia.'] },
    // persiana
    tipo: { q: 'Qual tipo de persiana?', op: ['Rolô', 'Stillo (double vision)', 'Romana', 'Vertical', 'Alumínio'], campo: 'tipo', se: i => i.produto === 'Persiana',
      norm: v => v.startsWith('Stillo') ? 'Stillo' : v },
    tecido: { q: i => i.tipo === 'Rolô'
        ? 'Qual tecido?' + (['Cozinha', 'Área gourmet'].includes(i.ambiente) ? ' Para ' + i.ambiente.toLowerCase() + ', a tela solar é a mais indicada.' : (i.ambiente === 'Quarto' ? ' Para quarto, o blackout é o mais pedido. O Pinpoint é a opção blackout mais em conta.' : ''))
        : 'Precisa escurecer totalmente (blackout) ou deixar passar luz (translúcida)?',
      op: i => i.tipo === 'Rolô' ? ['Blackout', 'Pinpoint', 'Translúcida', 'Tela solar'] : ['Blackout', 'Translúcida'],
      campo: 'tecido', se: i => i.produto === 'Persiana' && ['Rolô', 'Romana', 'Vertical'].includes(i.tipo),
      ajuda: ['Me explica os tecidos', '• Blackout: escurece totalmente o ambiente.\n• Pinpoint: também é blackout, numa coleção mais em conta.\n• Translúcida: filtra a luz, mas o ambiente continua claro.\n• Tela solar: filtra o sol e o calor sem tirar a vista para fora, ideal para cozinha e área gourmet.'] },
    acabamento: { q: 'Prefere com bandô (caixa que esconde o rolo) ou só a barra niveladora?', op: ['Com bandô', 'Barra niveladora'], campo: 'acabamento',
      ajuda: ['Me explica a diferença', '1ª foto, com bandô: uma caixa em cima esconde o rolo e o mecanismo, e o acabamento fica mais limpo e elegante.\n2ª foto, só com barra niveladora: sem a caixa, o rolo de tecido fica aparente em cima. É a opção mais simples.\n(A barra niveladora é a peça embaixo do tecido que mantém a persiana reta. As duas opções têm.)', ['bando.jpg', 'barra.jpg']],
      se: i => i.produto === 'Persiana' && ['Rolô', 'Stillo'].includes(i.tipo) },
    motor: { q: 'Vai ser motorizada?', op: ['Não, manual', 'Sim, motorizada'], campo: 'motorizada', se: i => i.produto === 'Persiana' && i.tipo !== 'Alumínio' },
    // comum
    medidas: { q: 'Qual a medida? Pode escrever largura × altura em metros (ex.: 2,80 x 2,60).', op: ['Não sei, preciso de medição'], campo: 'medidas', livre: true },
    mais: { q: 'Quer incluir outro ambiente?', op: ['Sim, outro ambiente', 'Não, é só isso'], campo: '_mais' },
    nome: { q: 'Para eu deixar tudo pronto: qual seu nome?', op: [], campo: 'nome', cliente: true, livre: true },
    bairro: { q: 'Em qual bairro/cidade fica o imóvel?', op: ['Centro', 'Uvaranas', 'Oficinas', 'Outro'], campo: 'bairro', cliente: true, livre: true },
    prazo: { q: 'Tem algum prazo?', op: ['Urgente', 'Este mês', 'Sem pressa'], campo: 'prazo', cliente: true }
  };
  const ORDEM_ITEM = ['ambiente', 'instalacao', 'aberturas', 'canto', 'prega', 'forro', 'tipo', 'tecido', 'acabamento', 'motor', 'medidas'];

  function proximo() {
    const i = S.atual;
    if (!S._perguntouMais) {
      if (!i.produto) return 'produto';
      for (const p of ORDEM_ITEM) {
        const d = PASSOS[p];
        if (i[d.campo] == null && (!d.se || d.se(i))) return p;
      }
      return 'mais';
    }
    for (const p of ['nome', 'bairro', 'prazo']) if (!S.cliente[PASSOS[p].campo]) return p;
    return 'resumo';
  }

  function aplicar(passo, valor) {
    const d = PASSOS[passo];
    if (d.norm) valor = d.norm(valor);
    if (passo === 'produto' && valor === 'As duas') { S.fila = ['Persiana']; valor = 'Cortina'; }
    if (passo === 'produto' && valor === 'Ver modelos') { mostrarModelos(); return false; }
    if (passo === 'mais') {
      S._perguntouMais = true;
      fecharItem();
      if (valor.startsWith('Sim')) { S._perguntouMais = false; }
      return true;
    }
    if (d.cliente) S.cliente[d.campo] = valor; else S.atual[d.campo] = valor;
    if (passo === 'medidas' && S.fila && S.fila.length) { // "as duas": abre o próximo item
      fecharItem(); S.atual = { produto: S.fila.shift() };
    }
    // mostra a foto do modelo assim que o cliente diz qual é (se ainda não viu pelo catálogo)
    let foto = null;
    if (passo === 'prega') foto = valor;
    if (passo === 'tipo' && (valor === 'Stillo' || valor === 'Alumínio')) foto = valor;
    if (passo === 'tecido' && S.atual.tipo === 'Rolô') foto = { 'Blackout': 'Rolô blackout', 'Pinpoint': 'Pinpoint', 'Tela solar': 'Tela solar' }[valor];
    if (foto && FOTOS[foto] && !S.atual._viuFoto) S._mostrarFoto = foto;
    return true;
  }

  function fecharItem() {
    if (S.atual.produto) S.itens.push(S.atual);
    S.atual = {};
  }

  // ---------- conversa ----------
  function perguntar() {
    const p = proximo();
    S.passo = p;
    salvar(false);
    if (p === 'resumo') return mostrarResumo(true);
    const d = PASSOS[p];
    const op = typeof d.op === 'function' ? d.op(S.atual) : d.op;
    if (!S._repetindo) lia(typeof d.q === 'function' ? d.q(S.atual) : d.q);
    S._repetindo = false;
    chips(d.ajuda && !S._explicou[p] ? op.concat([d.ajuda[0]]) : op);
  }

  function responder(texto, viaChip) {
    eu(texto);
    const dA = PASSOS[S.passo];
    if (dA && dA.ajuda && (texto === dA.ajuda[0] || (!viaChip && /(explica|diferen[çc]a|qual a diferen|o que [ée])/i.test(texto)))) {
      S._explicou[S.passo] = true;
      if (dA.ajuda[2]) { const c = el('div', 'lia-galeria'); [].concat(dA.ajuda[2]).forEach((f, k) => { const im = el('img'); im.src = IMG + f; im.alt = dA.ajuda[0] + ' ' + (k + 1); im.style.background = '#fff'; if ([].concat(dA.ajuda[2]).length > 1) { im.style.flex = '0 0 calc(50% - 4px)'; im.style.width = 'calc(50% - 4px)'; im.style.height = '180px'; } c.appendChild(im); }); add(c); }
      lia(dA.ajuda[1]);
      S._repetindo = true;
      lia('Qual você prefere?');
      return setTimeout(perguntar, 300);
    }
    if (viaChip) { if (aplicar(S.passo, texto) !== false) depoisDeResponder(); return; }
    const t = texto.toLowerCase();
    if (/^\s*(oi+|ol[aá]|opa|e a[ií]|bom dia|boa tarde|boa noite|tudo bem|tudo bom|como vai)[\s!.,?]*(tudo bem|tudo bom|lia)?[\s!.,?]*$/i.test(texto)) {
      lia(saudacao() + '! Tudo ótimo por aqui, obrigada. 😊');
      return setTimeout(perguntar, 400);
    }
    if (/^\s*(obrigad[oa]|valeu|ok|certo|beleza|blz|show)[\s!.]*$/i.test(texto) && S.passo !== 'resumo') return setTimeout(perguntar, 200);
    if (/(atendente|pessoa|humano|falar com (algu|a loja|voc))/.test(t)) return oferecerWhats('Claro! Vou te passar para nossa equipe agora.');
    if (/(pre[çc]o|valor|quanto (custa|fica|sai)|or[çc]amento)/.test(t) && S.passo !== 'medidas')
      return oferecerWhats('O valor depende das medidas e do tecido escolhido. Quer que eu já te passe para nossa equipe com o que você me contou?', true);
    // tenta casar com as opções sem gastar IA
    const d = PASSOS[S.passo] || {};
    const op = typeof d.op === 'function' ? d.op(S.atual) : (d.op || []);
    const achou = casar(t, op);
    if (achou) { if (aplicar(S.passo, achou) !== false) depoisDeResponder(); return; }
    if (S.passo === 'medidas') {
      const n = (texto.replace(/,/g, '.').match(/\d+(\.\d+)?/g) || []).map(Number).map(v => v > 15 ? v / 100 : v); // 280 = cm
      if (n.length >= 2 && n[0] >= 0.3 && n[0] <= 15 && n[1] >= 0.3 && n[1] <= 6) { aplicar('medidas', fmt(n[0]) + ' × ' + fmt(n[1]) + ' m'); return depoisDeResponder(); }
    }
    if (d.livre && S.passo !== 'medidas') { aplicar(S.passo, texto.trim().slice(0, 80)); return depoisDeResponder(); }
    entenderComIA(texto, op);
  }

  function depoisDeResponder() {
    if (S._mostrarFoto) { const k = S._mostrarFoto; S._mostrarFoto = null; galeria(k); }
    setTimeout(perguntar, 350);
  }

  async function entenderComIA(texto, op) {
    const digitando = lia('…', true);
    try {
      const r = await fetch(API + '/entender', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passo: S.passo, pergunta: S.passo && PASSOS[S.passo] ? String(typeof PASSOS[S.passo].q === 'function' ? PASSOS[S.passo].q(S.atual) : PASSOS[S.passo].q) : '', opcoes: op, texto, dados: S.atual }) });
      const j = await r.json();
      digitando.remove();
      if (j.intencao === 'humano') return oferecerWhats('Claro! Vou te passar para nossa equipe agora.');
      if (j.intencao === 'preco') return oferecerWhats('O valor depende das medidas e do tecido. Quer que eu já te passe para nossa equipe com o que você me contou?', true);
      if (j.intencao === 'saudacao') { lia(j.resposta || (saudacao() + '! 😊')); return setTimeout(perguntar, 400); }
      if (j.intencao === 'fora') return oferecerWhats(j.resposta || 'Esse assunto nossa equipe resolve melhor. Vou te passar para o WhatsApp da loja.');
      if (j.campos) for (const [k, v] of Object.entries(j.campos)) if (v && S.atual[k] == null && typeof v === 'string') S.atual[k] = v.slice(0, 60);
      if (typeof j.opcao === 'number' && op[j.opcao] != null) { if (aplicar(S.passo, op[j.opcao]) !== false) return depoisDeResponder(); return; }
      if (j.resposta) lia(j.resposta);
      setTimeout(perguntar, 400);
    } catch (e) {
      digitando.remove();
      lia('Não entendi bem. Pode escolher uma das opções?');
      setTimeout(perguntar, 300);
    }
  }

  function mostrarModelos() {
    lia('Claro! Toque no modelo que você quer conhecer:');
    const g = el('div', 'lia-grade');
    MODELOS.forEach(m => {
      const b = el('button', 'lia-card');
      b.innerHTML = '<img alt="" loading="lazy"><span class="lia-card-n"></span>' + (m.sub ? '<span class="lia-card-s"></span>' : '');
      b.querySelector('img').src = IMG + m.foto;
      b.querySelector('.lia-card-n').textContent = m.nome;
      if (m.sub) b.querySelector('.lia-card-s').textContent = m.sub;
      b.onclick = () => {
        g.querySelectorAll('button').forEach(x => x.disabled = true);
        eu(m.nome);
        S.atual = Object.assign({}, S.atual.produto && S.atual.produto !== m.set.produto ? {} : S.atual, m.set, { _viuFoto: true });
        galeria(null, m.foto, m.nome);
      };
      g.appendChild(b);
    });
    add(g);
  }

  function galeria(chave, foto, nome) {
    const fotos = foto ? [foto] : (FOTOS[chave] || []);
    if (!fotos.length) return;
    lia((nome || chave) + ': olha como fica.');
    const c = el('div', 'lia-galeria');
    fotos.forEach(f => { const i = el('img'); i.src = IMG + f; i.alt = nome || chave; i.loading = 'lazy'; c.appendChild(i); });
    add(c);
    if (foto) chips(['Gostei, quero essa', 'Ver outros modelos'], v => {
      eu(v);
      if (v.startsWith('Ver')) { S.atual = {}; mostrarModelos(); } else setTimeout(perguntar, 300);
    });
  }

  function itensTexto() {
    const todos = S.itens.concat(S.atual.produto ? [S.atual] : []);
    return todos.map(i => {
      const l = [];
      if (i.produto === 'Cortina') {
        l.push([i.instalacao, i.aberturas && i.aberturas.toLowerCase(), i.canto && (i.canto.startsWith('Sim') ? 'de canto' : 'não é de canto')].filter(Boolean).join(' · '));
        l.push([i.prega && ('Prega ' + i.prega.toLowerCase()), i.forro && ('Forro: ' + i.forro)].filter(Boolean).join(' · '));
      } else {
        l.push([i.tipo, i.tecido, i.acabamento].filter(Boolean).join(' · '));
        if (i.motorizada) l.push('Motorizada: ' + (i.motorizada.startsWith('Sim') ? 'sim' : 'não'));
      }
      l.push('Medida: ' + (!i.medidas ? 'não informada' : /^Não sei/.test(i.medidas) ? 'precisa de medição' : i.medidas));
      return { titulo: ((i.ambiente || 'Ambiente') + ' — ' + i.produto).toUpperCase(), linhas: l.filter(Boolean) };
    });
  }

  function mensagemWhats() {
    const c = S.cliente;
    let m = 'Olá! Vim pelo chat do site (Lia).\n';
    if (c.nome) m += '*Nome:* ' + c.nome + (c.bairro ? ' · *Bairro:* ' + c.bairro : '') + '\n';
    itensTexto().forEach(it => { m += '\n*' + it.titulo + '*\n' + it.linhas.join('\n') + '\n'; });
    if (c.prazo) m += '\n*Prazo:* ' + c.prazo;
    if (proximo() !== 'resumo') m += '\n\n(atendimento iniciado pelo chat, informações parciais)';
    return m.slice(0, 1800);
  }

  function botaoWhats(rotulo) {
    const a = el('a', 'lia-whats');
    a.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(mensagemWhats());
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = rotulo || 'Enviar para a loja no WhatsApp';
    a.onclick = () => salvar(true);
    add(a);
  }

  function mostrarResumo() {
    lia('Prontinho' + (S.cliente.nome ? ', ' + S.cliente.nome.split(' ')[0] : '') + '! Confira o resumo. Toque no botão e nossa equipe te responde no WhatsApp com o valor.');
    const card = el('div', 'lia-resumo');
    const h = el('div', 'lia-resumo-t'); h.textContent = 'RESUMO DA SUA COTAÇÃO'; card.appendChild(h);
    itensTexto().forEach(it => {
      const b = el('div', 'lia-resumo-b');
      const t = el('div', 'lia-resumo-i'); t.textContent = it.titulo; b.appendChild(t);
      it.linhas.forEach(x => { const d = el('div'); d.textContent = x; b.appendChild(d); });
      card.appendChild(b);
    });
    add(card);
    botaoWhats();
  }

  function oferecerWhats(msg, perguntarAntes) {
    lia(msg);
    if (perguntarAntes) chips(['Sim, me passa para a equipe', 'Não, vamos continuar'], v => {
      eu(v);
      if (v.startsWith('Sim')) botaoWhats('Abrir WhatsApp da loja'); else setTimeout(perguntar, 300);
    });
    else botaoWhats('Abrir WhatsApp da loja');
  }

  // ---------- grava o lead (completo ou parcial) ----------
  let tSalvar;
  function salvar(enviado) {
    if (enviado) S.enviado = true;
    if (!S.historico.some(h => h.de === 'cliente')) return; // só abriu o chat: ainda não conta
    clearTimeout(tSalvar);
    const corpo = () => JSON.stringify({ id: S.id, enviado: S.enviado, completo: proximo() === 'resumo', passo: S.passo,
      cliente: S.cliente, itens: S.itens.concat(S.atual.produto ? [S.atual] : []), pagina: location.pathname });
    if (enviado && navigator.sendBeacon) return navigator.sendBeacon(API + '/lead', new Blob([corpo()], { type: 'application/json' }));
    tSalvar = setTimeout(() => fetch(API + '/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo(), keepalive: true }).catch(() => {}), 800);
  }

  // ---------- interface ----------
  let corpo, janela, entrada;
  function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function add(n) { corpo.appendChild(n); corpo.scrollTop = corpo.scrollHeight; return n; }
  function lia(t, temp) { const d = el('div', 'lia-msg lia-dela'); d.textContent = t; if (!temp) S.historico.push({ de: 'lia', t }); return add(d); }
  function eu(t) { const d = el('div', 'lia-msg lia-eu'); d.textContent = t; if (!S.historico.length || S.historico[S.historico.length - 1].t !== t) S.historico.push({ de: 'cliente', t }); return add(d); }
  function chips(lista, cb) {
    if (!lista || !lista.length) return;
    const w = el('div', 'lia-chips');
    lista.forEach(o => {
      const b = el('button', 'lia-chip'); b.type = 'button'; b.textContent = o;
      b.onclick = () => { w.remove(); cb ? cb(o) : responder(o, true); };
      w.appendChild(b);
    });
    add(w);
  }
  // escolhe a opção com mais palavras presentes no texto (só se não houver empate)
  function casar(t, op) {
    const tx = ' ' + norm(t).replace(/[^a-z0-9% ]/g, ' ') + ' ';
    const pts = op.map(o => norm(o).replace(/[^a-z0-9% ]/g, ' ').split(/\s+/).filter(w => w.length > 2 || /^\d$/.test(w)).filter(w => tx.includes(' ' + w + ' ')).length);
    const max = Math.max(0, ...pts);
    return max > 0 && pts.filter(p => p === max).length === 1 ? op[pts.indexOf(max)] : null;
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function fmt(n) { return n.toFixed(2).replace('.', ','); }

  function saudacao() {
    let h = new Date().getHours();
    try { h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(new Date())); } catch (_) {}
    return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  function abrir() {
    janela.hidden = false; balao.hidden = true;
    if (!corpo.childElementCount) {
      lia(saudacao() + '! Sou a Lia, assistente virtual da Nova Imagem. Me conta o que você precisa que eu deixo tudo pronto para nossa equipe te atender no WhatsApp.');
      perguntar();
    }
    setTimeout(() => entrada.focus(), 100);
  }
  let fechar = function () { janela.hidden = true; balao.hidden = false; };

  const css = `
  .lia-balao{position:fixed;right:16px;bottom:20px;z-index:9998;display:flex;align-items:center;gap:10px;border:0;background:none;cursor:pointer;font-family:inherit}
  .lia-balao-txt{background:#fff;border-radius:14px;padding:9px 13px;box-shadow:0 6px 20px rgba(15,58,56,.18);text-align:left;color:#3d5755;font-size:12px}
  .lia-balao-txt b{display:block;font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;color:#b08a55}
  .lia-balao-ic{width:60px;height:60px;border-radius:30px;border:2px solid #e6c9a0;background:#0b7570;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(11,117,112,.4)}
  .lia-jan{position:fixed;right:16px;bottom:16px;z-index:9999;width:380px;max-width:calc(100vw - 16px);height:min(640px,calc(100vh - 32px));background:#f7f6f2;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#12302f}
  .lia-jan[hidden],.lia-balao[hidden]{display:none}
  @media(max-width:520px){.lia-jan{right:0;bottom:0;width:100vw;max-width:100vw;height:100dvh;border-radius:0}}
  .lia-top{background:#173b3a;padding:14px 16px;display:flex;align-items:center;gap:12px}
  .lia-av{width:40px;height:40px;border-radius:20px;background:#0b7570;border:2px solid #e6c9a0;color:#fff;display:flex;align-items:center;justify-content:center;font:600 20px 'Cormorant Garamond',Georgia,serif}
  .lia-nome{flex:1;color:#b9cfcc;font-size:12px}.lia-nome b{display:block;font:600 22px/1 'Cormorant Garamond',Georgia,serif;color:#e6c9a0}
  .lia-top button{background:none;border:0;color:#fff;width:44px;height:44px;cursor:pointer;font-size:22px}
  .lia-humano{font-size:12px!important;width:auto!important;padding:0 6px;text-decoration:underline}
  .lia-corpo{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}
  .lia-corpo>*{flex-shrink:0}
  .lia-msg{max-width:85%;padding:10px 13px;font-size:14px;line-height:1.45;white-space:pre-line}
  .lia-dela{align-self:flex-start;background:#fff;border:1px solid #e3e5e2;border-radius:4px 16px 16px 16px}
  .lia-eu{align-self:flex-end;background:#0b7570;color:#fff;border-radius:16px 4px 16px 16px}
  .lia-chips{display:flex;flex-wrap:wrap;gap:8px}
  .lia-chip{padding:9px 13px;border-radius:20px;border:1px solid #0b7570;background:#fff;color:#0b5c58;font-size:13px;cursor:pointer;font-family:inherit}
  .lia-chip:hover{background:#e7f2f0}
  .lia-grade{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .lia-card{padding:0;border:1px solid #dfe4e2;border-radius:12px;background:#fff;overflow:hidden;text-align:left;cursor:pointer;font-family:inherit;display:flex;flex-direction:column}
  .lia-card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
  .lia-card-n{padding:7px 9px 2px;font-size:13px;font-weight:600;color:#12302f}.lia-card-s{padding:0 9px 7px;font-size:11px;color:#4d6361}
  .lia-card-n:last-child{padding-bottom:7px}
  .lia-galeria{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory}
  .lia-galeria img{flex:0 0 240px;width:240px;height:300px;object-fit:cover;border-radius:14px;scroll-snap-align:start}
  .lia-resumo{background:#fff;border:1px solid #dfe4e2;border-radius:14px;padding:14px;font-size:13.5px;line-height:1.5;display:flex;flex-direction:column;gap:10px}
  .lia-resumo-t{font:600 20px 'Cormorant Garamond',Georgia,serif}
  .lia-resumo-i{font-size:11.5px;font-weight:600;letter-spacing:1px;color:#0b7570}
  .lia-whats{display:block;text-align:center;padding:14px;border-radius:14px;background:#1f8f5f;color:#fff!important;font-weight:600;text-decoration:none;font-size:15px}
  .lia-pe{padding:10px 12px 14px;background:#fff;border-top:1px solid #e3e5e2;display:flex;gap:8px}
  .lia-pe input{flex:1;height:44px;border-radius:22px;border:1px solid #d5d8d6;padding:0 15px;font-size:15px;font-family:inherit}
  .lia-pe button{width:44px;height:44px;border-radius:22px;border:0;background:#0b7570;color:#fff;cursor:pointer;font-size:18px}`;

  let balao;
  function montar() {
    const st = el('style'); st.textContent = css; document.head.appendChild(st);
    balao = el('button', 'lia-balao'); balao.type = 'button'; balao.setAttribute('aria-label', 'Fale com a Lia');
    balao.innerHTML = '<span class="lia-balao-txt"><b>Lia</b>Posso te ajudar a escolher?</span><span class="lia-balao-ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg></span>';
    balao.onclick = abrir;
    setTimeout(() => { const t = balao.querySelector('.lia-balao-txt'); if (t) t.style.display = 'none'; }, 9000); // a frase some depois de 9 s, fica só o botão
    janela = el('div', 'lia-jan'); janela.hidden = true; janela.setAttribute('role', 'dialog'); janela.setAttribute('aria-label', 'Chat com a Lia');
    janela.innerHTML = '<div class="lia-top"><div class="lia-av" aria-hidden="true">L</div><div class="lia-nome"><b>Lia</b>assistente virtual · Nova Imagem</div><button type="button" class="lia-humano">Falar com a equipe</button><button type="button" class="lia-x" aria-label="Fechar">×</button></div><div class="lia-corpo" aria-live="polite"></div><form class="lia-pe"><input maxlength="300" placeholder="Escreva sua mensagem…" aria-label="Mensagem"><button aria-label="Enviar">➜</button></form>';
    corpo = janela.querySelector('.lia-corpo');
    entrada = janela.querySelector('input');
    janela.querySelector('.lia-x').onclick = () => fechar();
    janela.querySelector('.lia-humano').onclick = () => oferecerWhats('Claro! Toque abaixo e já vai com o que você me contou.');
    janela.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const v = entrada.value.trim(); if (!v) return;
      entrada.value = '';
      corpo.querySelectorAll('.lia-chips').forEach(c => c.remove());
      responder(v, false);
    };
    document.body.append(balao, janela);
    const site = document.getElementById('publicHome');
    const sync = () => { const ok = !site || !site.classList.contains('hidden'); if (!ok) janela.hidden = true; balao.hidden = !ok || !janela.hidden; };
    if (site) new MutationObserver(sync).observe(site, { attributes: true, attributeFilter: ['class'] });
    const fecharOrig = fechar; fechar = () => { fecharOrig(); sync(); };
    sync();
    document.querySelectorAll('[data-abrir-lia]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); abrir(); }));
    window.abrirLia = abrir;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
