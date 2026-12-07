(function () {
  'use strict';
  // ===== CONFIGURAÇÃO (edite aqui) =====
  var WHATS = '5542988011435';
  var LIM = { wMin: 30, wMax: 1500, hMin: 30, hMax: 500 };
  var FIX = [
    { k: 'teto', t: 'Colocarei essa cortina fixada no teto', d: '(drywall, gesso, laje, cortineiro embutido)' },
    { k: 'parede', t: 'Colocarei essa cortina fixada na parede', d: 'com suportes e varão wave.' }
  ];
  // foto: caminho de uma imagem (ex.: '/configurador/img/sintetico.jpg'). Vazio = mostra a textura da cor.
  var TECIDOS = [
    { k: 'sintetico', n: 'Linho sintético', d: 'Caimento suave, leveza nas curvas e translucidez.', foto: '',
      cores: [['Branco', '#efede8'], ['Off white', '#e6e0d2'], ['Bege', '#d3c8ae'], ['Cinza', '#a9aca5'], ['Trigo', '#b9ac91']] },
    { k: 'linho6', n: 'Linho composto com 6% de linho natural', d: 'Elegância em todos os detalhes do tecido, com fibras de linho natural em sua composição.', foto: '',
      cores: [['Branco', '#efede8'], ['Cru', '#dcd3bd'], ['Bege', '#d3c8ae'], ['Cinza', '#a9aca5'], ['Trigo', '#b9ac91']] },
    { k: 'linho12', n: 'Linho composto com 12% de linho natural', d: 'Sofisticação pura, caimento perfeito, tecido estruturado e feito para os ambientes que clamam por requinte!', foto: '',
      cores: [['Branco', '#efede8'], ['Cru', '#dcd3bd'], ['Bege', '#d3c8ae'], ['Cinza', '#a9aca5'], ['Trigo', '#b9ac91']] }
  ];
  var FORROS = [
    { k: 'leve', n: 'Forro leve', b: 'Bloqueio de 50%', d: 'Proteja sua casa dos efeitos nocivos da radiação, sem abrir mão da privacidade e luminosidade.', f: 'Franzimento 2:1', c: '#f3f0e8' },
    { k: 'gabardine', n: 'Blackout Gabardine', b: 'Bloqueio de 70%', d: 'Para ambientes que precisam de mais proteção, mas não necessitam ser 100% escuros.', f: 'Franzimento 2:1', c: '#d9d3c4' },
    { k: 'blackout', n: 'Blackout 100%', b: 'Bloqueio de 100% da luminosidade', d: 'Sem o aspecto plástico. O blackout de microfibra garante o aconchego do seu quarto ou da sua sala de cinema sem comprometer o charme e a elegância da sua cortina.', f: 'Franzimento 1,5:1', c: '#3b3b3d' }
  ];
  var FRANZ_LINHO = '3:1';
  // =====================================
  var $ = function (s) { return document.querySelector(s); };
  var NOMES = ['Dados e ambiente', 'Fixação', 'Tecido de acabamento', 'Forro', 'Resumo'];
  var P = 1, S = { fix: null, tec: null, cor: null, forro: null }, DONE = [], GRUPO = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()), SAVED = false, BUSY = false;
  var num = function (v) { return String(v).replace('.', ','); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var byK = function (a, k) { return a.filter(function (x) { return x.k === k; })[0]; };

  function buildOptions() {
    var f = $('#fix'); f.innerHTML = '';
    FIX.forEach(function (o) { var b = el('button', '', '<span class="bx"></span><span><b>' + esc(o.t) + '</b><small>' + esc(o.d) + '</small></span>'); b.type = 'button'; b.dataset.k = o.k; b.onclick = function () { S.fix = o.k; mark(); art(); }; f.appendChild(b); });
    var t = $('#tec'); t.innerHTML = '';
    TECIDOS.forEach(function (o) {
      var th = o.foto ? '<img src="' + esc(o.foto) + '" alt="">' : '<span style="display:block;width:100%;height:100%;background:' + o.cores[0][1] + '"></span>';
      var b = el('button', '', '<span class="th">' + th + '</span><span><b>' + esc(o.n) + '</b><small>' + esc(o.d) + '</small></span>'); b.type = 'button'; b.dataset.k = o.k;
      b.onclick = function () { if (S.tec !== o.k) { S.tec = o.k; S.cor = null; } mark(); art(); }; t.appendChild(b);
    });
    var f2 = $('#for'); f2.innerHTML = '';
    FORROS.forEach(function (o) { var b = el('button', '', '<span class="th"><span style="display:block;width:100%;height:100%;background:' + o.c + '"></span></span><span><b>' + esc(o.n) + ' — ' + esc(o.b) + '</b><small>' + esc(o.d) + '</small><small><b style="display:inline">' + esc(o.f) + '</b></small></span>'); b.type = 'button'; b.dataset.k = o.k; b.onclick = function () { S.forro = o.k; mark(); art(); }; f2.appendChild(b); });
  }
  function mark() {
    $('#err').textContent = '';
    document.querySelectorAll('#fix button').forEach(function (b) { b.classList.toggle('on', b.dataset.k === S.fix); b.querySelector('.bx').textContent = b.dataset.k === S.fix ? '✓' : ''; });
    document.querySelectorAll('#tec button').forEach(function (b) { b.classList.toggle('on', b.dataset.k === S.tec); });
    document.querySelectorAll('#for button').forEach(function (b) { b.classList.toggle('on', b.dataset.k === S.forro); });
    var cb = $('#corbox'), tc = byK(TECIDOS, S.tec); cb.hidden = !tc;
    if (tc) {
      var box = $('#cores'); box.innerHTML = '';
      tc.cores.forEach(function (c) { var b = el('button', S.cor === c[0] ? 'on' : '', '<i style="background:' + c[1] + '"></i>' + esc(c[0])); b.type = 'button'; b.onclick = function () { S.cor = c[0]; mark(); art(); }; box.appendChild(b); });
    }
  }
  function corHex() { var tc = byK(TECIDOS, S.tec); if (!tc) return '#e6e0d2'; var c = tc.cores.filter(function (x) { return x[0] === S.cor; })[0]; return c ? c[1] : tc.cores[0][1]; }
  function shade(hex, p) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; var f = function (v) { return Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p))); }; return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
  function slug(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function art() {
    var tc0 = byK(TECIDOS, S.tec), fo0 = byK(FORROS, S.forro), cap = [];
    if (tc0) cap.push(tc0.n.replace('Linho composto com ', 'Linho ').replace(' de linho natural', '') + (S.cor ? ' ' + S.cor.toLowerCase() : ''));
    if (fo0) cap.push(fo0.n.toLowerCase());
    $('#cap').textContent = cap.length ? cap.join(' • ') : 'Sua cortina aparece aqui conforme você escolhe.';
    if (S.cor) { var im = new Image(); im.alt = 'Cortina em ' + S.cor; im.className = 'photo'; im.onload = function () { $('#art').innerHTML = ''; $('#art').appendChild(im); }; im.onerror = function () { draw(); }; im.src = '/configurador/img/sala-' + slug(S.cor) + '.jpg'; return; }
    draw();
  }
  function draw() {
    var w = parseFloat($('#w').value) || 300, h = parseFloat($('#h').value) || 250;
    var H = 300, W = Math.max(240, Math.min(520, 300 * Math.min(2.2, Math.max(.75, w / h)))), L = 28, T = 40, bw = W - 2 * L, bh = H - T - 18, col = corHex(), n = Math.max(7, Math.round(bw / 24)), p = '';
    var fc = S.forro ? byK(FORROS, S.forro).c : null;
    if (fc) p += '<rect x="' + L + '" y="' + (T + bh - 6) + '" width="' + bw + '" height="6" fill="' + fc + '"/>';
    for (var i = 0; i < n; i++) { var x = L + i * bw / n, ww = bw / n, t = i % 2 ? .1 : -.13; p += '<path d="M' + x + ' ' + T + 'L' + (x + ww) + ' ' + T + 'L' + (x + ww) + ' ' + (T + bh) + ' Q' + (x + ww / 2) + ' ' + (T + bh - 9) + ' ' + x + ' ' + (T + bh) + 'Z" fill="' + shade(col, t) + '"/>'; }
    var top = S.fix === 'parede'
      ? '<rect x="' + (L - 14) + '" y="' + (T - 11) + '" width="' + (bw + 28) + '" height="6" rx="3" fill="#6d5a3d"/><circle cx="' + (L - 14) + '" cy="' + (T - 8) + '" r="6" fill="#4c3d27"/><circle cx="' + (L + bw + 14) + '" cy="' + (T - 8) + '" r="6" fill="#4c3d27"/>'
      : '<rect x="0" y="0" width="' + W + '" height="' + (T - 14) + '" fill="#ebe6dc"/><rect x="' + (L - 8) + '" y="' + (T - 18) + '" width="' + (bw + 16) + '" height="12" rx="2" fill="#2a2a2a" opacity=".85"/>';
    $('#art').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg"><defs><filter id="lin" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .05" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .13 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs><rect width="' + W + '" height="' + H + '" fill="#f6f3ec"/>' + p + '<g filter="url(#lin)"><rect x="' + L + '" y="' + T + '" width="' + bw + '" height="' + bh + '" fill="#000"/></g>' + top + '</svg>';
  }

  function phoneMask(v) { var d = v.replace(/\D/g, '').slice(0, 11); if (d.length > 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4); if (d.length > 2) return '(' + d.slice(0, 2) + ') ' + d.slice(2); return d; }
  function validate() {
    var err = $('#err'); err.textContent = '';
    function bad(m, f) { err.textContent = m; if (f) $(f).focus(); return false; }
    if (P === 1) {
      if ($('#nome').value.trim().length < 2) return bad('Informe seu nome.', '#nome');
      if ($('#tel').value.replace(/\D/g, '').length < 10) return bad('Informe um telefone com DDD.', '#tel');
      if (!$('#amb').value.trim()) return bad('Informe o ambiente (ex.: Sala).', '#amb');
      var w = parseFloat($('#w').value), h = parseFloat($('#h').value);
      if (!(w >= LIM.wMin && w <= LIM.wMax)) return bad('Informe a largura em centímetros (entre ' + LIM.wMin + ' e ' + LIM.wMax + ').', '#w');
      if (!(h >= LIM.hMin && h <= LIM.hMax)) return bad('Informe a altura em centímetros (entre ' + LIM.hMin + ' e ' + LIM.hMax + ').', '#h');
    }
    if (P === 2 && !S.fix) return bad('Escolha onde a cortina será fixada.');
    if (P === 3) { if (!S.tec) return bad('Escolha o tecido de acabamento.'); if (!S.cor) return bad('Escolha a cor do tecido.'); }
    if (P === 4 && !S.forro) return bad('Escolha o tipo de forro.');
    return true;
  }
  function current() {
    var tc = byK(TECIDOS, S.tec), fo = byK(FORROS, S.forro), fx = byK(FIX, S.fix);
    return { nome: $('#nome').value.trim(), telefone: $('#tel').value.trim(), ambiente: $('#amb').value.trim(), largura: parseFloat($('#w').value), altura: parseFloat($('#h').value), fixacao: S.fix, fixTxt: fx.t.replace('Colocarei essa cortina ', ''), tecidoTipo: S.tec, tecido: tc.n, cor: S.cor, forroTipo: S.forro, forro: fo.n + ' (' + fo.b.toLowerCase() + ', ' + fo.f.toLowerCase() + ')', obs: $('#obs').value.trim(), grupo: GRUPO };
  }
  function row(k, v) { return '<div class="r"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }
  function go(n) {
    P = n;
    document.querySelectorAll('.step').forEach(function (e) { e.hidden = +e.dataset.s !== n; });
    $('#bar').style.width = (n * 20) + '%'; $('#stp').textContent = 'Passo ' + n + ' de 5 • ' + NOMES[n - 1];
    $('#bk').hidden = n === 1 || n === 5; $('#nx').hidden = n === 5; $('#final').hidden = n !== 5; $('#finh').hidden = n !== 5;
    $('#nx').textContent = n === 3 ? 'PROSSEGUIR PARA O FORRO' : n === 4 ? 'FINALIZAR AMBIENTE' : 'PROSSEGUIR';
    $('#err').textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function summary(c) {
    $('#sum').innerHTML = row('Cliente', c.nome) + row('Telefone', c.telefone) + row('Ambiente', c.ambiente) + row('Medidas', num(c.largura) + ' × ' + num(c.altura) + ' cm (largura × altura)') + row('Fixação', c.fixTxt.charAt(0).toUpperCase() + c.fixTxt.slice(1)) + row('Tecido', c.tecido) + row('Cor', c.cor) + row('Franzimento do linho', FRANZ_LINHO) + row('Forro', c.forro) + (c.obs ? row('Observações', c.obs) : '');
    var o = DONE.slice(0, -1);
    $('#others').innerHTML = o.length ? '<b>Outros ambientes neste pedido:</b> ' + o.map(function (x) { return esc(x.ambiente); }).join(', ') : '';
  }
  async function finalizar() {
    if (BUSY) return; BUSY = true; var nx = $('#nx'); nx.disabled = true; nx.textContent = 'Salvando…';
    var c = current();
    try {
      var r = await fetch('/api/cotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(j.error || 'Não foi possível salvar agora. Tente novamente.');
      DONE.push(c); summary(c); go(5);
    } catch (e) { $('#err').textContent = e.message; $('#nx').textContent = 'FINALIZAR AMBIENTE'; }
    nx.disabled = false; BUSY = false;
  }
  function pedir() {
    var c0 = DONE[DONE.length - 1], m = ['Olá! Sou ' + c0.nome + ' (' + c0.telefone + ') e gostaria de solicitar o valor da minha cortina.', ''];
    DONE.forEach(function (c, i) {
      m.push('*Ambiente: ' + c.ambiente + '*', '• Largura: ' + num(c.largura) + ' cm', '• Altura: ' + num(c.altura) + ' cm', '• Fixação: ' + c.fixTxt, '• Tecido: ' + c.tecido, '• Cor: ' + c.cor, '• Franzimento do linho: ' + FRANZ_LINHO, '• Forro: ' + c.forro);
      if (c.obs) m.push('• Obs.: ' + c.obs);
      if (i < DONE.length - 1) m.push('');
    });
    location.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(m.join('\n'));
  }
  function outro() {
    S = { fix: null, tec: null, cor: null, forro: null }; $('#amb').value = ''; $('#w').value = ''; $('#h').value = ''; $('#obs').value = '';
    mark(); art(); go(1); $('#amb').focus();
  }

  buildOptions(); mark(); art(); go(1);
  $('#tel').addEventListener('input', function () { this.value = phoneMask(this.value); });
  ['#w', '#h'].forEach(function (s) { $(s).addEventListener('input', art); });
  document.addEventListener('input', function () { $('#err').textContent = ''; });
  $('#nx').onclick = function () { if (!validate()) return; if (P === 4) finalizar(); else go(P + 1); };
  $('#bk').onclick = function () { go(P - 1); };
  $('#more').onclick = outro;
  $('#ask').onclick = pedir;
})();
