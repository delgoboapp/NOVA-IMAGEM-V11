/* Lia — assistente virtual Nova Imagem (v2: conversa com IA)
   Inclua no site:  <script src="/lia/lia.js" defer></script>
   A conversa é conduzida pela IA (/api/lia/conversa → Módulo de IA do Portal Stratéchne,
   com plano B na IA da Cloudflare). Aqui ficam a tela, as fotos, o resumo e o WhatsApp. */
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
    itens: [], atual: {}, cliente: {}, historico: [], enviado: false, fotosVistas: {}, ocupado: false
  };
  const INICIO = ['Sala', 'Quarto', 'Cozinha', 'Escritório', 'Outro ambiente', 'Ver modelos'];

  function completo() {
    const todos = S.itens.concat(S.atual.produto ? [S.atual] : []);
    return todos.length > 0 && todos.every(i => i.produto && i.medidas) && !!S.cliente.cidade && !!S.cliente.telefone;
  }
  function fecharItem() {
    if (S.atual.produto) S.itens.push(S.atual);
    S.atual = {};
  }

  // ---------- conversa (IA) ----------
  function responder(texto, viaChip) {
    if (S.ocupado) return;
    if (viaChip && texto === 'Ver modelos') { eu(texto); return mostrarModelos(); }
    eu(texto);
    const tel = pegarTelefone(texto);
    if (tel) S.cliente.telefone = tel;
    conversar();
  }
  // o telefone fica só aqui e na gravação do lead; para a IA ele vai mascarado como [número]
  function pegarTelefone(t) {
    const m = String(t).match(/(\+?\d[\d\s().-]{8,}\d)/);
    if (!m) return '';
    let d = m[1].replace(/\D/g, '');
    if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
    if (d.length < 10 || d.length > 11) return '';
    return '(' + d.slice(0, 2) + ') ' + (d.length === 11 ? d.slice(2, 7) + '-' + d.slice(7) : d.slice(2, 6) + '-' + d.slice(6));
  }

  async function conversar() {
    S.ocupado = true; entrada.disabled = true;
    const digitando = lia('digitando…', true); digitando.classList.add('lia-dig');
    let j = null;
    try {
      const r = await fetch(API + '/conversa', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ historico: S.historico.slice(-16), itens: S.itens, atual: S.atual, cliente: S.cliente }) });
      j = await r.json();
    } catch (e) { j = { erro: true }; }
    digitando.remove();
    S.ocupado = false; entrada.disabled = false;
    if (!j || j.erro) {
      lia('Tive um probleminha para responder agora. Para não te deixar esperando, nossa equipe continua pelo WhatsApp com o que você já me contou.');
      botaoWhats('Abrir WhatsApp da loja');
      return salvar(false);
    }
    if (j.novoItem) fecharItem();
    if (j.item) for (const [k, v] of Object.entries(j.item)) S.atual[k] = v;
    if (S.atual.produto === 'As duas') { S.atual.produto = 'Cortina'; }
    if (j.cliente) for (const [k, v] of Object.entries(j.cliente)) S.cliente[k] = v;
    if (j.resposta) lia(j.resposta);
    if (j.mostrar === 'modelos') mostrarModelos(true);
    else if (j.mostrar && !S.fotosVistas[j.mostrar]) { S.fotosVistas[j.mostrar] = true; if (j.mostrar === 'bando') fotos(['bando.jpg', 'barra.jpg'], 'Com bandô × barra niveladora'); else galeria(j.mostrar); }
    const pronto = completo() || (j.acao === 'whats' && !!S.cliente.telefone);
    salvar(pronto);
    if (j.acao === 'resumo') return mostrarResumo();
    if (j.acao === 'whats') { mostrarResumo(true); return; }
    setTimeout(() => entrada.focus(), 50);
  }

  function fotos(lista, alt) {
    const c = el('div', 'lia-galeria');
    lista.forEach(f => { const im = el('img'); im.src = IMG + f; im.alt = alt; im.loading = 'lazy'; im.style.background = '#fff'; if (lista.length > 1) { im.style.flex = '0 0 calc(50% - 4px)'; im.style.width = 'calc(50% - 4px)'; im.style.height = '180px'; } c.appendChild(im); });
    add(c);
  }

  function mostrarModelos(semFala) {
    if (!semFala) lia('Claro! Toque no modelo que você quer conhecer:');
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
        if (S.atual.produto && S.atual.produto !== m.set.produto) fecharItem();
        Object.assign(S.atual, m.set);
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
    if (foto) { S.historico.push({ de: 'cliente', t: 'Escolhi o modelo ' + nome + '.' }); conversar(); }
  }

  function itensTexto() {
    const todos = S.itens.concat(S.atual.produto ? [S.atual] : []);
    return todos.map(i => {
      const l = [];
      if (i.produto === 'Cortina') {
        l.push([i.instalacao, i.teto && ('teto: ' + i.teto), i.cortineiro, i.aberturas && i.aberturas.toLowerCase(), i.canto && (i.canto.startsWith('Sim') ? 'de canto' : 'não é de canto')].filter(Boolean).join(' · '));
        l.push([i.tecido && ('Tecido: ' + i.tecido), i.prega && ('Prega ' + i.prega.toLowerCase()), i.forro && ('Forro: ' + i.forro)].filter(Boolean).join(' · '));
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
    if (c.nome) m += '*Nome:* ' + c.nome + '\n';
    if (c.cidade || c.bairro) m += '*Cidade:* ' + [c.cidade, c.bairro].filter(Boolean).join(' · ') + '\n';
    if (c.telefone) m += '*Telefone:* ' + c.telefone + '\n';
    itensTexto().forEach(it => { m += '\n*' + it.titulo + '*\n' + it.linhas.join('\n') + '\n'; });
    if (c.prazo) m += '\n*Prazo:* ' + c.prazo;
    if (!completo()) m += '\n\n(atendimento iniciado pelo chat, informações parciais)';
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

  function mostrarResumo(semFala) {
    if (!semFala && !S.cliente.telefone) lia('Prontinho' + (S.cliente.nome ? ', ' + S.cliente.nome.split(' ')[0] : '') + '! Confira o resumo. Toque no botão e nossa equipe te responde no WhatsApp com o valor.');
    if (!itensTexto().length) { botaoWhats('Abrir WhatsApp da loja'); return; }
    const card = el('div', 'lia-resumo');
    const h = el('div', 'lia-resumo-t'); h.textContent = 'RESUMO DA SUA COTAÇÃO'; card.appendChild(h);
    itensTexto().forEach(it => {
      const b = el('div', 'lia-resumo-b');
      const t = el('div', 'lia-resumo-i'); t.textContent = it.titulo; b.appendChild(t);
      it.linhas.forEach(x => { const d = el('div'); d.textContent = x; b.appendChild(d); });
      card.appendChild(b);
    });
    add(card);
    if (S.cliente.telefone) { const p = el('div', 'lia-msg lia-dela'); p.textContent = 'Nossa equipe vai te chamar no WhatsApp ' + S.cliente.telefone + '. Se preferir, pode chamar agora:'; add(p); botaoWhats('Chamar a loja no WhatsApp agora'); }
    else botaoWhats();
  }

  function oferecerWhats(msg, perguntarAntes) {
    lia(msg);
    if (perguntarAntes) chips(['Sim, me passa para a equipe', 'Não, vamos continuar'], v => {
      eu(v);
      if (v.startsWith('Sim')) mostrarResumo(true); else lia('Combinado! Me conta mais, então.');
    });
    else mostrarResumo(true);
  }

  // ---------- grava o lead (completo ou parcial) ----------
  let tSalvar;
  function salvar(enviado) {
    if (enviado) S.enviado = true;
    if (!S.historico.some(h => h.de === 'cliente')) return; // só abriu o chat: ainda não conta
    clearTimeout(tSalvar);
    const corpo = () => JSON.stringify({ id: S.id, enviado: S.enviado, completo: completo(), passo: 'conversa',
      cliente: S.cliente, itens: S.itens.concat(S.atual.produto ? [S.atual] : []), historico: S.historico.slice(-80), pagina: location.pathname });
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
      lia('Olá! Meu nome é Lia, e eu estou aqui para te auxiliar com suas cortinas! Para quais ambientes você gostaria de cortinas?');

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
  .lia-dig{color:#6b7f7d;font-style:italic}
  .lia-pe input:disabled{background:#f2f2f2}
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
