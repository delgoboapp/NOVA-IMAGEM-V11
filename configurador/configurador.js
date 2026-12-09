(function () {
'use strict';
// ===== CONFIGURAÇÃO (edite aqui) =====
const WHATS = '5542988011435';
const LIM = { wMin: 30, wMax: 1500, hMin: 30, hMax: 500 };
const TECIDO = 'Linho sintético';
// nome, cor base do tecido iluminado, chave da amostra (img/sw-<chave>.jpg)
const CORES = [['Branco', '#f2f2f3', 'branco'], ['Off-white', '#ece5d7', 'offwhite'], ['Bege', '#d2c1a6', 'bege'], ['Trigo', '#bba99c', 'trigo'], ['Cinza', '#aba9a3', 'cinza']];
// id, nome, bloqueio de luz, opacidade base do tecido
const FORROS = [['sem', 'Sem forro', .10, .30], ['leve', 'Forro leve', .45, .62], ['gab', 'Gabardine', .70, .86], ['black', 'Blackout', 1, 1]];
const CAP = {
  teto: ['Wave em trilho suíço, direto no teto', 'Trilho branco fixado no forro de gesso; tecido do teto até o piso.'],
  parede: ['Wave em varão, suportes na parede', 'Varão wave em prata escovado, deslizantes internos, sem argolas; ponteiras quadradas.']
};
const FIXTXT = { teto: 'No teto, com trilho suíço', parede: 'Na parede, com varão wave e suportes' };
// =====================================

const st = { fix: 'teto', cor: 1, forro: 'leve', ab: 30 };
const F = () => FORROS.find(f => f[0] === st.forro);
const W = 1200, H = 900, FLOOR = 832, WIN = { x0: 330, x1: 870, y0: 200, y1: 744 };
const cv = document.getElementById('cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }

// máscara da janela (contraluz atrás do tecido), calculada uma vez
const WM = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = Math.max(WIN.x0 - x, 0, x - WIN.x1), dy = Math.max(WIN.y0 - y, 0, y - WIN.y1), d = Math.hypot(dx, dy);
  let v = Math.pow(Math.max(0, 1 - d / 70), 2);
  if (d === 0) {
    const e = Math.min(x - WIN.x0, WIN.x1 - x, y - WIN.y0, WIN.y1 - y); if (e < 14) v *= .72;
    if (Math.abs(x - 600) < 9) v *= .5; if (Math.abs(y - 480) < 6) v *= .68;
  }
  v += .18 * Math.exp(-Math.hypot(x - 600, y - 470) / 260);
  WM[y * W + x] = Math.min(1, v);
}

let texP = null;
function loadTex() {
  if (texP) return texP;
  return texP = new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, im.width, im.height).data, n = im.width * im.height, L = new Float32Array(n); let m = 0;
      for (let i = 0; i < n; i++) { L[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; m += L[i]; } m /= n;
      for (let i = 0; i < n; i++) L[i] = 1 + Math.max(-.09, Math.min(.09, (L[i] / m - 1) * .35));
      res({ L, w: im.width, h: im.height });
    };
    im.onerror = () => res({ L: new Float32Array(1).fill(1), w: 1, h: 1 });
    im.src = '/configurador/img/linho-tex.jpg';
  });
}

function geo(x0, x1) { const half = (x1 - x0) / 2, stack = half * .26; return stack + (half - stack) * (1 - st.ab / 100); }
function luz(x0, x1, w) { const a = WIN.x0, b = WIN.x1, ov = (p, q) => Math.max(0, Math.min(q, b) - Math.max(p, a)); const tot = b - a, cob = Math.min(tot, ov(x0, x0 + w) + ov(x1 - w, x1)); return ((tot - cob) + cob * (1 - F()[2])) / tot; }

function metal(y0, h) {
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  [[0, '#fbfcfd'], [.2, '#dfe2e5'], [.48, '#aeb2b7'], [.6, '#8d9196'], [.8, '#ced1d4'], [1, '#7f8388']].forEach(([o, c]) => g.addColorStop(o, c)); return g;
}

function room(lit, teto) {
  ctx.filter = 'none'; ctx.globalAlpha = 1;
  ctx.fillStyle = '#e2dfd9'; ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(600, 470, 40, 600, 470, 760); g.addColorStop(0, `rgba(255,252,246,${.15 + .55 * lit})`); g.addColorStop(1, 'rgba(255,252,246,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(.2, 'rgba(0,0,0,0)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.10)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // teto
  const cy = teto ? 72 : 40;
  g = ctx.createLinearGradient(0, 0, 0, cy); g.addColorStop(0, '#efede9'); g.addColorStop(1, '#e4e1dc'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, cy);
  if (teto) {
    ctx.fillStyle = '#d9d5cf'; ctx.fillRect(0, 30, W, 2); ctx.fillStyle = '#f6f4f1'; ctx.fillRect(0, 0, W, 30);
    [260, 600, 940].forEach(x => { const s = ctx.createRadialGradient(x, 15, 1, x, 15, 40); s.addColorStop(0, 'rgba(255,250,235,1)'); s.addColorStop(.15, 'rgba(255,248,230,.8)'); s.addColorStop(1, 'rgba(255,248,230,0)'); ctx.fillStyle = s; ctx.fillRect(x - 40, 0, 80, 50); ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.ellipse(x, 15, 9, 3.5, 0, 0, 7); ctx.fill(); });
  }
  g = ctx.createLinearGradient(0, cy, 0, cy + 30); g.addColorStop(0, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, cy, W, 30);
  // janela (aparece onde a cortina abre)
  ctx.fillStyle = '#b8bbbf'; ctx.fillRect(WIN.x0 - 12, WIN.y0 - 12, WIN.x1 - WIN.x0 + 24, WIN.y1 - WIN.y0 + 24);
  g = ctx.createLinearGradient(0, WIN.y0, 0, WIN.y1); g.addColorStop(0, '#f7f9fb'); g.addColorStop(.55, '#eef2f5'); g.addColorStop(1, '#e4e9e6'); ctx.fillStyle = g; ctx.fillRect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
  g = ctx.createRadialGradient(600, 330, 20, 600, 330, 420); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
  ctx.fillStyle = '#a9adb2'; ctx.fillRect(594, WIN.y0, 12, WIN.y1 - WIN.y0); ctx.fillRect(WIN.x0, 476, WIN.x1 - WIN.x0, 8);
  // piso porcelanato
  g = ctx.createLinearGradient(0, FLOOR, 0, H); g.addColorStop(0, '#d4d2ce'); g.addColorStop(1, '#e2e0dc'); ctx.fillStyle = g; ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.strokeStyle = 'rgba(120,118,112,.18)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = -6; i <= 6; i++) { ctx.moveTo(600 + i * 120, FLOOR); ctx.lineTo(600 + i * 260, H); } ctx.moveTo(0, 866); ctx.lineTo(W, 866); ctx.stroke();
  const r = rng(5); ctx.strokeStyle = 'rgba(130,128,124,.12)';
  for (let i = 0; i < 7; i++) { ctx.beginPath(); const x = r() * W, y = FLOOR + r() * 60; ctx.moveTo(x, y); ctx.bezierCurveTo(x + 60, y + r() * 20, x + 120, y - 10, x + 200 + r() * 100, y + r() * 30); ctx.stroke(); }
  ctx.fillStyle = '#ecebe8'; ctx.fillRect(0, FLOOR - 8, W, 8); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, FLOOR, W, 3);
  g = ctx.createLinearGradient(0, FLOOR, 0, H); g.addColorStop(0, `rgba(255,250,236,${.45 * lit * lit})`); g.addColorStop(1, 'rgba(255,250,236,0)'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(WIN.x0, FLOOR); ctx.lineTo(WIN.x1, FLOOR); ctx.lineTo(WIN.x1 + 160, H); ctx.lineTo(WIN.x0 - 160, H); ctx.fill();
  // ambiente escurece com menos luz (menos a própria janela)
  ctx.fillStyle = `rgba(28,23,17,${((1 - lit) * .5).toFixed(3)})`; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0); ctx.fill('evenodd');
}

function folds(x0, x1, seed, pClosed) {
  const r = rng(seed), n = 13, ws = []; let sum = 0; for (let i = 0; i < n; i++) { const v = .8 + .4 * r(); ws.push(v); sum += v; }
  const w = x1 - x0, b = [x0]; for (let i = 0; i < n; i++) b.push(b[i] + ws[i] / sum * w);
  return { b, n, pClosed };
}

function curtainPass(img, bd, panels, teto, tex) {
  const d = img.data, block = F()[2], op0 = F()[3], pass = 1 - block, base = hx(CORES[st.cor][1]), TL = tex.L, TW = tex.w, TH = tex.h;
  const Lx = -.4, Lz = .92, Ln = Math.hypot(Lx, Lz), HEM = 60, topAmp = teto ? 1.6 : 4.5;
  for (const P of panels) {
    const { x0, x1, yT, fd } = P;
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
      let f = 0; while (f < fd.n - 1 && x >= fd.b[f + 1]) f++;
      const pf = fd.b[f + 1] - fd.b[f], t0 = (x + .5 - fd.b[f]) / pf;
      const m0 = Math.min(3, 1.35 * Math.sqrt(fd.pClosed / pf)), amp = pf * .2;
      const covX = Math.min(1, x + 1 - x0, x1 - x);
      for (let y = Math.max(0, yT - 8); y < FLOOR + 8; y++) {
        const t = t0 + .045 * Math.sin(y * .0036 + f * 2.1) * (y - yT) / 700;
        const th = 2 * Math.PI * t, sn = Math.sin(th), cs = Math.cos(th);
        const m = m0 * (1 + .12 * Math.sin(y * .0055 + f * 1.7));
        const yTop = yT - topAmp * sn, yBot = FLOOR + 3 - amp * (1 - sn) * .5;
        const cov = Math.min(1, Math.max(0, y + 1 - yTop)) * Math.min(1, Math.max(0, yBot - y)) * covX;
        if (cov <= 0) continue;
        const s = m * cs, nh = Math.hypot(s, 1), nx = -s / nh, nz = 1 / nh;
        const dif = Math.max(0, (nx * Lx + nz * Lz) / Ln), ao = .82 + .18 * (sn + 1) / 2;
        const edge = Math.abs(s) / nh;
        let b = (.64 + .46 * dif) * ao;
        b *= 1 - .12 * (1 - sm(0, 46, y - yT)) - .05 * sm(FLOOR - 140, FLOOR, y);
        const hem = y > yBot - HEM;
        if (Math.abs(y - (yBot - HEM)) < 1.2) b *= .9;
        const tv = TL[(((y >> 1) % TH) * TW) + ((x + (f * 37)) % TW)];
        let a = op0 + (1 - op0) * edge * .7; if (hem) a = a + (1 - a) * .55; a *= cov;
        const bl = pass * WM[y * W + x] * (.35 + .65 * Math.pow(1 - edge, 1.3)) * (hem ? .45 : 1) * .95;
        const i = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) {
          let v = bd[i + c] * (1 - a) + base[c] * b * tv * a;
          const warm = c === 0 ? 255 : c === 1 ? 251 : 243;
          v = v + (warm - v) * bl * cov;
          d[i + c] = v;
        }
      }
    }
  }
}

let busy = false, again = false;
async function render() {
  if (busy) { again = true; return; } busy = true;
  try {
    const teto = st.fix === 'teto';
    const x0 = teto ? 200 : 214, x1 = teto ? 1000 : 986, yT = teto ? 80 : 176;
    const w = geo(x0, x1), lit = luz(x0, x1, w), pClosed = (x1 - x0) / 2 / 13;
    const tex = await loadTex();
    room(lit, teto);
    // sombras na parede e no piso
    const block = F()[2];
    ctx.save(); ctx.filter = 'blur(16px)'; ctx.fillStyle = `rgba(0,0,0,${(.10 + .12 * block).toFixed(2)})`;
    ctx.fillRect(x0 + 12, yT + 8, w, FLOOR - yT); ctx.fillRect(x1 - w + 12, yT + 8, w, FLOOR - yT);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0 - 4, FLOOR - 4, w + 8, 14); ctx.fillRect(x1 - w - 4, FLOOR - 4, w + 8, 14);
    if (!teto) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(200, 176, 800, 10); }
    ctx.restore();
    const img = ctx.getImageData(0, 0, W, H);
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H; const og = oc.getContext('2d', { willReadFrequently: true }); og.filter = 'blur(10px)'; og.drawImage(cv, 0, 0);
    const bd = og.getImageData(0, 0, W, H).data;
    curtainPass(img, bd, [{ x0, x1: x0 + w, yT, fd: folds(x0, x0 + w, 7, pClosed) }, { x0: x1 - w, x1, yT, fd: folds(x1 - w, x1, 11, pClosed) }], teto, tex);
    // granulado de foto
    const d = img.data, r = rng(3); for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(img, 0, 0);
    // ferragens
    if (teto) {
      const g = ctx.createLinearGradient(0, 72, 0, 82); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#efefed'); g.addColorStop(1, '#cfcfcb');
      ctx.fillStyle = g; ctx.fillRect(188, 72, 824, 10); ctx.fillStyle = '#a9a8a3'; ctx.fillRect(188, 81, 824, 1.5);
      ctx.fillStyle = '#e6e6e3'; ctx.fillRect(184, 71, 6, 12); ctx.fillRect(1010, 71, 6, 12);
    } else {
      const y0 = 160, h = 17;
      [250, 950].forEach(x => { ctx.fillStyle = metal(y0 - 34, 26); ctx.fillRect(x - 12, y0 - 36, 24, 26); ctx.fillStyle = '#8f9398'; ctx.beginPath(); ctx.arc(x, y0 - 23, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = metal(y0 - 10, 10); ctx.fillRect(x - 5, y0 - 10, 10, 10); });
      ctx.fillStyle = metal(y0, h); ctx.fillRect(206, y0, 788, h);
      const r2 = rng(21); for (let i = 0; i < 70; i++) { ctx.fillStyle = r2() < .5 ? `rgba(255,255,255,${(r2() * .18).toFixed(2)})` : `rgba(0,0,0,${(r2() * .08).toFixed(2)})`; ctx.fillRect(206, y0 + r2() * h, 788, .6); }
      ctx.fillStyle = 'rgba(40,42,45,.7)'; ctx.fillRect(206, y0 + h - 3, 788, 2);
      [194, 994].forEach(a => { ctx.fillStyle = metal(y0 - 3, h + 6); ctx.fillRect(a, y0 - 3, 12, h + 6); ctx.strokeStyle = 'rgba(60,62,66,.6)'; ctx.lineWidth = 1; ctx.strokeRect(a + .5, y0 - 2.5, 11, h + 5); });
    }
    // reflexo no porcelanato
    ctx.save(); ctx.beginPath(); ctx.rect(0, FLOOR + 2, W, H - FLOOR); ctx.clip(); ctx.globalAlpha = .2; ctx.filter = 'blur(3px)';
    ctx.translate(0, 2 * FLOOR + 4); ctx.scale(1, -1); ctx.drawImage(cv, 0, FLOOR - 170, W, 170, 0, FLOOR - 170, W, 170); ctx.restore();
    ctx.filter = 'none'; ctx.globalAlpha = 1;
  } finally {
    busy = false; if (again) { again = false; render(); }
  }
}

// ===== controles =====
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => String(v).replace('.', ',');

// ===== guia "como medir" (tela 1) =====
const GUIA = [
  ['1) Largura da cortina', 'a) <em>Parede toda:</em> tire a medida entre as duas paredes.'],
  ['1) Largura da cortina', 'b) <em>Sobre a janela:</em> tire a medida da janela e adicione <em>50 cm de cada lado</em>.'],
  ['2) Altura da cortina', 'a) Meça no <em>lado esquerdo, no centro e no lado direito</em>, pois o piso pode ter irregularidades. Considere a <em>menor medida</em>!<br>b) Não desconte nenhum centímetro: precisamos da altura exata da parede!'],
  ['3) Agora preencha no configurador!', 'Coloque a largura e a altura que você mediu nos campos e toque em <em>Prosseguir</em>.']
];
const GDUR = [5200, 6200, 7200, 4800];
let gi = 0, gT = 0, gAuto = true;
function guia(n, manual) {
  gi = n; if (manual) gAuto = false;
  document.querySelectorAll('#gtabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === n));
  document.querySelectorAll('.gs').forEach(sv => {
    const on = +sv.dataset.g === n; sv.classList.toggle('on', on); sv.classList.remove('play');
    if (on) { void sv.getBoundingClientRect(); sv.classList.add('play'); }
  });
  $('#gcap').innerHTML = '<b>' + GUIA[n][0] + '</b>' + GUIA[n][1];
  clearTimeout(gT);
  gT = setTimeout(() => guia((gi + 1) % GUIA.length), gAuto ? GDUR[n] : GDUR[n] + 6000);
}
$('#gtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) guia(+b.dataset.g, true); });

// ===== tela 2 =====
function draw() {
  document.querySelectorAll('#fix button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === st.fix));
  $('#cname').textContent = CORES[st.cor][0];
  $('#abv').textContent = st.ab + '%';
  document.querySelectorAll('#sw button').forEach((b, i) => b.setAttribute('aria-pressed', i === st.cor));
  document.querySelectorAll('#forro button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.forro));
  $('#capT').textContent = CAP[st.fix][0]; $('#capS').textContent = CAP[st.fix][1];
  render();
}
const sw = $('#sw');
sw.innerHTML = CORES.map(([n, , k], i) => `<button type="button" title="${n}" aria-label="${n}" data-i="${i}"><img src="/configurador/img/sw-${k}.jpg" alt=""><span>${n}</span></button>`).join('');
sw.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.cor = +b.dataset.i; draw(); } });
const fo = $('#forro');
fo.innerHTML = FORROS.map(([v, n, b]) => `<button type="button" data-v="${v}" title="Bloqueia ${Math.round(b * 100)}% da luz">${n} <small>${Math.round(b * 100)}%</small></button>`).join('');
fo.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.forro = b.dataset.v; draw(); } });
$('#fix').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.fix = b.dataset.f; draw(); } });
const ab = $('#ab'); ab.value = st.ab;
let abT = 0; ab.addEventListener('input', e => { st.ab = +e.target.value; $('#abv').textContent = st.ab + '%'; clearTimeout(abT); abT = setTimeout(render, 30); });

// ===== navegação =====
let TELA = 1, drawn = false;
function tela(n) {
  TELA = n; $('#tela1').hidden = n !== 1; $('#tela2').hidden = n !== 2;
  $('#bar').style.width = (n * 50) + '%';
  $('#stp').textContent = n === 1 ? 'Passo 1 de 2 • Como medir e suas medidas' : 'Passo 2 de 2 • Monte sua cortina';
  $('#err1').textContent = ''; $('#err2').textContent = '';
  if (n === 1) guia(gi); else { clearTimeout(gT); resumo(); if (!drawn) { drawn = true; draw(); } }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== pedido =====
const GRUPO = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now());
const DONE = []; let BUSY = false;
function phoneMask(v) { const d = v.replace(/\D/g, '').slice(0, 11); if (d.length > 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4); if (d.length > 2) return '(' + d.slice(0, 2) + ') ' + d.slice(2); return d; }
$('#tel').addEventListener('input', function () { this.value = phoneMask(this.value); });
document.addEventListener('input', () => { $('#err1').textContent = ''; $('#err2').textContent = ''; });

function bad(m, f) { $(TELA === 1 ? '#err1' : '#err2').textContent = m; if (f) $(f).focus(); return false; }
function validate() {
  if ($('#nome').value.trim().length < 2) return bad('Informe seu nome.', '#nome');
  if ($('#tel').value.replace(/\D/g, '').length < 10) return bad('Informe um telefone com DDD.', '#tel');
  if (!$('#amb').value.trim()) return bad('Informe o ambiente (ex.: Sala).', '#amb');
  const w = parseFloat($('#w').value), h = parseFloat($('#h').value);
  if (!(w >= LIM.wMin && w <= LIM.wMax)) return bad('Informe a largura em centímetros (entre ' + LIM.wMin + ' e ' + LIM.wMax + ').', '#w');
  if (!(h >= LIM.hMin && h <= LIM.hMax)) return bad('Informe a altura em centímetros (entre ' + LIM.hMin + ' e ' + LIM.hMax + ').', '#h');
  return true;
}
function current() {
  const f = F();
  return {
    nome: $('#nome').value.trim(), telefone: $('#tel').value.trim(), ambiente: $('#amb').value.trim(),
    largura: parseFloat($('#w').value), altura: parseFloat($('#h').value),
    fixacao: st.fix, fixTxt: FIXTXT[st.fix], tecidoTipo: 'linho', tecido: TECIDO, cor: CORES[st.cor][0],
    forroTipo: st.forro, forro: f[1] + ' (bloqueia ' + Math.round(f[2] * 100) + '% da luz)', obs: $('#obs').value.trim(), grupo: GRUPO
  };
}
function resumo() {
  let h = '<b>' + esc($('#amb').value.trim()) + ' — ' + num($('#w').value) + ' × ' + num($('#h').value) + ' cm</b>';
  if (DONE.length) h += 'Já salvos neste pedido: ' + DONE.map(c => esc(c.ambiente)).join(', ');
  $('#resumo').innerHTML = h;
}
function lista() {
  const l = $('#lista'); l.hidden = !DONE.length;
  l.innerHTML = DONE.length ? '<b>Ambientes já salvos neste pedido</b>' + DONE.map(c => esc(c.ambiente) + ' — ' + num(c.largura) + ' × ' + num(c.altura) + ' cm, ' + esc(c.cor) + ', ' + esc(c.forro.split(' (')[0])).join('<br>') : '';
}
async function salvar(btn) {
  const c = current(), old = btn.textContent;
  BUSY = true; btn.disabled = true; btn.textContent = 'Salvando…';
  try {
    const r = await fetch('/api/cotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Não foi possível salvar agora. Tente novamente.');
    DONE.push(c); track('CONFIG_ENVIOU'); return true;
  } catch (e) { bad(e.message); return false; }
  finally { BUSY = false; btn.disabled = false; btn.textContent = old; }
}
function whats() {
  const c0 = DONE[DONE.length - 1], m = ['Olá! Sou ' + c0.nome + ' (' + c0.telefone + ') e gostaria de solicitar o valor da minha cortina wave.', ''];
  DONE.forEach((c, i) => {
    m.push('*Ambiente: ' + c.ambiente + '*', '• Medidas: ' + num(c.largura) + ' × ' + num(c.altura) + ' cm (largura × altura)', '• Fixação: ' + c.fixTxt, '• Tecido: ' + c.tecido + ' ' + c.cor.toLowerCase(), '• Forro: ' + c.forro);
    if (c.obs) m.push('• Obs.: ' + c.obs);
    if (i < DONE.length - 1) m.push('');
  });
  location.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(m.join('\n'));
}
/* Contagem de visitas (aparece em Overview > Visitas no configurador de cortinas) */
var TRK = {};
function track(ev) { if (TRK[ev]) return; TRK[ev] = 1; try { var v = localStorage.getItem('niVisitor'); if (!v) { v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random(); localStorage.setItem('niVisitor', v); } fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'EVENT', event: ev, visitor: v, meta: {} }), keepalive: true }).catch(function () {}); } catch (e) {} }
track('CONFIG_VISITA');
$('#nx').onclick = () => { if (validate()) { track('CONFIG_INICIOU'); tela(2); } };
$('#bk').onclick = () => tela(1);
$('#ask').onclick = async function () {
  if (BUSY) return;
  if (!(await salvar(this))) return;
  whats();
};
$('#more').onclick = async function () {
  if (BUSY) return;
  if (!(await salvar(this))) return;
  lista(); $('#amb').value = ''; $('#w').value = ''; $('#h').value = ''; $('#obs').value = '';
  tela(1); $('#amb').focus();
};

tela(1);
})();
