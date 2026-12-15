(function () {
'use strict';
// ===== CONFIGURAÇÃO (edite aqui) =====
const WHATS = '5542988011435';
const LIM = { wMin: 30, wMax: 1500, hMin: 30, hMax: 500 };
const TECIDO = 'Linho sintético';
// nome, cor base do tecido iluminado, chave da amostra (img/sw-<chave>.jpg)
const CORES = [['Branco', '#f2f2f3', 'branco'], ['Off-white', '#ece5d7', 'offwhite'], ['Bege', '#d2c1a6', 'bege'], ['Trigo', '#bba99c', 'trigo'], ['Cinza', '#aba9a3', 'cinza']];
// id, nome, bloqueio de luz, opacidade base do tecido
const FORROS = [['sem', 'Sem forro', .10, .30], ['leve', 'Forro leve', .45, .62], ['gab', 'Gabardine', .70, .86], ['black', 'Blackout 100% leve', 1, 1]];
// Cores do forro por tipo (blackout: só o leve). Para incluir outra cor, acrescente aqui e no cotacoes.js.
const CORFORRO = { leve: ['Branco', 'Off-white', 'Areia', 'Trigo'], gab: ['Branco', 'Cinza', 'Marfim'], black: ['Branco', 'Marfim'] };
const CAP = {
  teto: ['No teto, com trilho suíço duplo espaçado', 'Trilho branco fixado no teto (laje, drywall, gesso ou cortineiro embutido).'],
  parede: ['Na parede, com varão wave', 'Varão wave com suportes na parede e deslizantes internos.']
};
// Cores do trilho suíço (teto) e do varão wave (parede). Para incluir outra cor, é só acrescentar aqui e no cotacoes.js.
const CORFIX = { teto: ['Branco', 'Preto'], parede: ['Branco', 'Preto fosco', 'Cromado', 'Prata escovado', 'Dourado', 'Ouro velho'] };
const FIXNOME = { teto: 'trilho suíço duplo espaçado', parede: 'varão wave' };
const FIXTXT = { teto: 'No teto, com trilho suíço duplo espaçado', parede: 'Na parede, com varão wave e suportes' };
// V19.5 • fluxo em 7 telas
const ABERTURAS = [[0, 'Sem abertura', 'A cortina abre de um lado para o outro, sem abertura no meio (1 folha).'], [1, '1 abertura central', 'Abre do meio para os cantos (2 folhas de tecido).'], [2, '2 aberturas', 'Para cortinas mais largas, especialmente em portas (3 folhas).'], [3, '3 aberturas', '4 folhas de tecido.'], [4, '4 aberturas', '5 folhas de tecido.']];
const FRANZ = [['minimo', 'Franzimento mínimo', '2,5 m de tecido para cada m de cortina.', '2,5×1'], ['padrao', 'Franzimento padrão', '3,0 m de tecido para cada m de cortina.', '3×1'], ['plus', 'Franzimento plus', '3,5 m de tecido para cada m de cortina.', '3,5×1'], ['fixo4', 'Franzimento fixo da prega sobreposta', '4,0 m de tecido para cada m de cortina.', '4×1']];
const FRANZ_OPC = FRANZ.filter(f => f[0] !== 'fixo4');
// Franzimento do forro: FIXO pelo tipo (forro leve 2:1; gabardine e blackout 1,5:1)
const FORRO_FR = { leve: ['2:1', '2,0 m de tecido para cada m de cortina'], gab: ['1,5:1', '1,5 m de tecido para cada m de cortina'], black: ['1,5:1', '1,5 m de tecido para cada m de cortina'] };
const FORRO_REGRA = 'O franzimento do forro é fixo: <b>forro leve 2:1</b> (2,0 m de tecido por m de cortina) e <b>gabardine ou blackout 1,5:1</b> (1,5 m por m).';
const COMPS = [['forro', 'Apenas o forro', 'Forro leve, gabardine ou blackout, sem tecido de acabamento.'], ['acabamento', 'Apenas o tecido de acabamento', 'Só o linho, sem forro.'], ['completa', 'Cortina completa', 'Forro + tecido de acabamento.']];
const PREGAS = [['wave', 'Wave', 'Ondas suaves e contínuas, visual moderno.'], ['sobreposta', 'Prega sobreposta (tombada)', 'Macho e fêmea: pregas retas e marcadas, visual clássico.'], ['franzida', 'Franzida', 'Franzido delicado com fita, visual leve.']];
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


// ===================== V19.6 • um ambiente por vez =====================
// 1 manual • 2 cookies e contato • 3 seus dados • 4 seus ambientes + valores • 5 a 8 editor do ambiente (medidas, composição, prega, cores)
const MAXAMB = 10;
const STEP = { 1: 'Manual de conferência de medida', 2: 'Cookies e contato', 3: 'Seus dados', 4: 'Seus ambientes', 5: 'Medidas e fixação', 6: 'Forro, acabamento ou completa', 7: 'Tipo de prega', 8: 'Cores' };
const cli = { nome: '', tel: '', cid: '', cidade: '' };
let AMBS = [], ED = null, EDI = -1, TELA = 1;
const novoId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'a' + Date.now() + Math.random().toString(36).slice(2);
function novoAmb() {
  const u = AMBS[AMBS.length - 1], b = { id: novoId(), nome: '', w: '', h: '', fr: null, ab: null, fix: null, comp: null, prega: null, forro: null, cor: null, corFix: null, corForro: null };
  // facilita: o próximo ambiente já vem com as escolhas do último (o cliente pode trocar)
  if (u) Object.assign(b, { fix: u.fix, comp: u.comp, prega: u.prega, fr: u.fr, forro: u.forro, cor: u.cor, corFix: u.corFix, corForro: u.corForro });
  return b;
}
const A = () => ED;
const temForro = a => a.comp === 'forro' || a.comp === 'completa';
const temAcab = a => a.comp === 'acabamento' || a.comp === 'completa';
function drawTabs() { document.querySelectorAll('.ambn').forEach(s => s.textContent = '— ' + (ED && ED.nome ? ED.nome : 'ambiente')); }

function phoneMask(v) { const d = v.replace(/\D/g, '').slice(0, 11); if (d.length > 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4); if (d.length > 2) return '(' + d.slice(0, 2) + ') ' + d.slice(2); return d; }
$('#tel').addEventListener('input', function () { this.value = phoneMask(this.value); });
document.addEventListener('input', () => document.querySelectorAll('[data-err]').forEach(e => e.textContent = ''));
function bad(m, el) { const e = document.querySelector('#t' + TELA + ' [data-err]'); if (e) e.textContent = m; if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return false; }
function cmNum(v) { const s = String(v || '').trim().replace(',', '.'); return s === '' ? NaN : Number(s); }

// --------- tela 5: nome, medidas, abertura e fixação
function drawMed() {
  const a = ED; $('#aNome').value = a.nome; $('#aW').value = a.w; $('#aH').value = a.h;
  $('#aAb').innerHTML = ABERTURAS.map(([v, n, d]) => `<label class="opt"><input type="radio" name="ab" value="${v}" ${a.ab === v ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('');
  document.querySelectorAll('#aFix [data-fix]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fix === a.fix));
  $('#t5 h2').textContent = EDI < 0 ? 'Novo ambiente' : 'Editar ambiente';
}
$('#aNome').addEventListener('input', e => ED.nome = e.target.value);
$('#aW').addEventListener('input', e => ED.w = e.target.value);
$('#aH').addEventListener('input', e => ED.h = e.target.value);
$('#aAb').addEventListener('change', e => { if (e.target.name === 'ab') ED.ab = +e.target.value; });
$('#aFix').addEventListener('click', e => { const f = e.target.closest('[data-fix]'); if (!f) return; ED.fix = f.dataset.fix; if (ED.corFix && !CORFIX[ED.fix].includes(ED.corFix)) ED.corFix = null; drawMed(); });
function validaMed() {
  const a = ED;
  if (!a.nome.trim()) return bad('Informe o nome do ambiente.', $('#aNome'));
  for (const [k, nm, mn, mx, el] of [['w', 'largura', LIM.wMin, LIM.wMax, '#aW'], ['h', 'altura', LIM.hMin, LIM.hMax, '#aH']]) {
    const v = cmNum(a[k]);
    if (isNaN(v)) return bad('Informe a ' + nm + ' em centímetros.', $(el));
    if (v > 0 && v < 15) return bad('A ' + nm + ' parece estar em metros. Preencha em CM: ' + String(v).replace('.', ',') + ' m = ' + Math.round(v * 100) + ' cm.', $(el));
    if (!(v >= mn && v <= mx)) return bad('A ' + nm + ' deve ficar entre ' + mn + ' e ' + mx + ' cm.', $(el));
  }
  if (a.ab === null) return bad('Escolha a abertura.', $('#aAb input'));
  if (!a.fix) return bad('Escolha onde será fixada.', $('#aFix [data-fix]'));
  return true;
}
function ok(a, n) { if (n === 6) return !!a.comp; if (n === 7) return !!a.prega && !!a.fr; if (n === 8) return (!temAcab(a) || a.cor !== null) && (!temForro(a) || (!!a.forro && !!a.corForro)) && !!a.corFix; return true; }

// tela 6: composição
function drawComp() { $('#comp').innerHTML = COMPS.map(([v, n, d]) => `<label class="opt big"><input type="radio" name="comp" value="${v}" ${A().comp === v ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join(''); }
function fixFr(a) { if (a.comp === 'forro' && a.prega === 'sobreposta') { a.prega = null; a.fr = null; } if (a.comp === 'forro') { if (a.prega) a.fr = 'forro'; } else if (a.prega === 'sobreposta') a.fr = 'fixo4'; else if (a.fr === 'forro' || a.fr === 'fixo4') a.fr = null; }
$('#comp').addEventListener('change', e => { const a = A(); a.comp = e.target.value; if (!temForro(a)) { a.forro = null; a.corForro = null; } if (!temAcab(a)) a.cor = null; fixFr(a); drawTabs(); });
// tela 7: prega e franzimento
function drawPrega() {
  const a = A(), fx = a.fix || 'teto';
  $('#pregaHint').innerHTML = (temAcab(a) ? 'Prega do <b>tecido de acabamento</b>' : 'Prega do <b>forro</b>') + ' • ' + (fx === 'teto' ? 'no teto, com trilho suíço duplo espaçado' : 'na parede, com varão wave') + '. Toque na imagem para escolher.' + (a.comp === 'completa' ? '<span class="info" style="display:block;margin-top:8px"><b>Forro da cortina completa</b>Na cortina completa, o forro é sempre <b>franzido suíço</b>. A prega escolhida abaixo é a do tecido de acabamento.</span>' : '');
  const fb = $('#franzBox');
  if (!a.prega) fb.innerHTML = '';
  else if (a.comp === 'forro' && a.prega === 'sobreposta') fb.innerHTML = '<div class="info"><b>Franzimento fixo</b>A prega sobreposta (tombada) usa franzimento fixo: <b>4,0 m de tecido para cada m de cortina</b>.</div>';
  else if (a.comp === 'forro') fb.innerHTML = '<div class="info"><b>Franzimento do forro (fixo)</b>' + FORRO_REGRA + '</div>';
  else if (a.prega === 'sobreposta') fb.innerHTML = '<div class="info"><b>Franzimento fixo</b>A prega sobreposta (tombada) usa franzimento fixo: <b>4,0 m de tecido para cada m de cortina</b>.</div>';
  else fb.innerHTML = '<span class="lbl">Franzimento</span><div class="opts">' + FRANZ_OPC.map(([v, n, d]) => `<label class="opt"><input type="radio" name="fr" value="${v}" ${a.fr === v ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('') + '</div>';
  $('#prega').innerHTML = PREGAS.filter(p => !(a.comp === 'forro' && p[0] === 'sobreposta')).map(([v, n, d]) => `<button type="button" data-p="${v}" aria-pressed="${a.prega === v}"><img src="/configurador/img/prega-${v}-${fx}.jpg" alt="${n}"><span><b>${n}</b><small>${d}</small></span></button>`).join('');
}
$('#prega').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const a = A(); a.prega = b.dataset.p; if (a.comp === 'forro') a.fr = 'forro'; else if (a.prega === 'sobreposta') a.fr = 'fixo4'; else if (a.fr === 'fixo4' || a.fr === 'forro') a.fr = null; drawPrega(); drawTabs(); });
document.addEventListener('change', e => { if (e.target.name === 'fr') { A().fr = e.target.value; drawTabs(); } });
// tela 8: cores
const sw = $('#sw');
sw.innerHTML = CORES.map(([n, , k], i) => `<button type="button" title="${n}" aria-label="${n}" data-i="${i}"><img src="/configurador/img/sw-${k}.jpg" alt=""><span>${n}</span></button>`).join('');
sw.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A().cor = +b.dataset.i; drawTec(); drawTabs(); } });
const fo = $('#forro');
fo.innerHTML = FORROS.filter(f => f[0] !== 'sem').map(([v, n, b]) => `<button type="button" data-v="${v}" title="Bloqueia ${Math.round(b * 100)}% da luz">${n} <small>${Math.round(b * 100)}%</small></button>`).join('');
$('#corFix').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A().corFix = b.dataset.v; drawTec(); drawTabs(); } });
fo.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { const a = A(); a.forro = b.dataset.v; if (a.corForro && !CORFORRO[a.forro].includes(a.corForro)) a.corForro = null; drawTec(); drawTabs(); } });
$('#corForro').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { A().corForro = b.dataset.v; drawTec(); drawTabs(); } });
const abR = $('#ab'); abR.value = st.ab;
let abT = 0; abR.addEventListener('input', e => { st.ab = +e.target.value; $('#abv').textContent = st.ab + '%'; clearTimeout(abT); abT = setTimeout(render, 30); });
function drawTec() {
  const a = A();
  $('#gCor').hidden = !temAcab(a); $('#gForro').hidden = !temForro(a);
  $('#forroRegra').innerHTML = '<b>Franzimento do forro (fixo)</b>' + FORRO_REGRA.replace('O franzimento do forro é fixo: ', '') + (a.comp === 'completa' ? ' Na cortina completa o forro é sempre franzido suíço.' : '');
  $('#cname').textContent = a.cor !== null ? CORES[a.cor][0] : '';
  const fxn = a.fix || 'teto'; if (a.corFix && !CORFIX[fxn].includes(a.corFix)) a.corFix = null;
  $('#gCorForro').hidden = !temForro(a) || !a.forro;
  $('#corForro').innerHTML = a.forro ? CORFORRO[a.forro].map(c => `<button type="button" data-v="${c}" aria-pressed="${a.corForro === c}">${c}</button>`).join('') : '';
  $('#corFixLbl').textContent = 'Cor do ' + FIXNOME[fxn];
  $('#corFix').innerHTML = CORFIX[fxn].map(c => `<button type="button" data-v="${c}" aria-pressed="${a.corFix === c}">${c}</button>`).join('');
  document.querySelectorAll('#sw button').forEach((b, i) => b.setAttribute('aria-pressed', i === a.cor));
  document.querySelectorAll('#forro button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === a.forro));
  // prévia: wave → simulação ao vivo; outras pregas → gravura da prega com a fixação
  const fx = a.fix || 'teto', wave = a.prega === 'wave';
  $('#cv').hidden = !wave; $('#pv').hidden = wave; $('#gAb').hidden = !wave;
  $('#capT').textContent = (PREGAS.find(p => p[0] === a.prega) || ['', 'Cortina'])[1] + ' • ' + CAP[fx][0];
  $('#capS').textContent = CAP[fx][1];
  if (wave) {
    st.fix = fx; st.cor = temAcab(a) ? (a.cor ?? 1) : 0; st.forro = temForro(a) ? (a.forro || 'leve') : 'sem';
    $('#abv').textContent = st.ab + '%'; render();
  } else { $('#pv').src = '/configurador/img/prega-' + (a.prega || 'wave') + '-' + fx + '.jpg'; $('#pv').alt = 'Ilustração da prega escolhida'; }
}

// --------- textos do resumo
const frTxt = a => { const f = FRANZ.find(x => x[0] === a.fr); return f[1] + ' (' + f[3] + ')'; };
const forroFr = a => a.comp === 'forro' && a.prega === 'sobreposta' ? '4:1 (prega sobreposta)' : FORRO_FR[a.forro] ? FORRO_FR[a.forro][0] + ' (' + FORRO_FR[a.forro][1] + ')' : '';
const abTxt = v => ABERTURAS[v][1] + ' (' + (v + 1) + ' folha' + (v ? 's' : '') + ')';
const compTxt = a => COMPS.find(c => c[0] === a.comp)[1];
const pregaTxt = a => PREGAS.find(p => p[0] === a.prega)[1];
const forroTxt = a => { const f = FORROS.find(x => x[0] === a.forro); return f[1] + ' (bloqueia ' + Math.round(f[2] * 100) + '% da luz)'; };
const TIPO = { forro: 'Só forro', acabamento: 'Só acabamento', completa: 'Forro e acabamento' };
function linhas(a) {
  const l = ['• Medidas: ' + num(cmNum(a.w)) + ' × ' + num(cmNum(a.h)) + ' cm (largura × altura)', '• Abertura: ' + abTxt(a.ab), '• Fixação: ' + FIXTXT[a.fix] + ' • cor ' + (a.corFix || '').toLowerCase(), '• Cortina: ' + compTxt(a), '• Prega: ' + pregaTxt(a) + (a.comp === 'completa' ? ' (tecido de acabamento)' : '')];
  if (a.comp !== 'forro') l.push('• Franzimento' + (a.comp === 'completa' ? ' do acabamento' : '') + ': ' + frTxt(a));
  if (temAcab(a)) l.push('• Tecido: ' + TECIDO + ' ' + CORES[a.cor][0].toLowerCase());
  if (temForro(a)) l.push('• Forro: ' + forroTxt(a) + ' • cor ' + (a.corForro || '').toLowerCase() + (a.comp === 'completa' ? ' • franzido suíço' : '') + ' • franzimento fixo ' + forroFr(a));
  return l;
}

// --------- tela 4: lista de ambientes (resumo sem valores por ambiente) + valores totais
const money = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function linhaLista(a, i) {
  const fr = a.comp === 'forro' ? '—' : frTxt(a);
  const tec = [temForro(a) ? 'Forro: ' + FORROS.find(x => x[0] === a.forro)[1] + ' ' + a.corForro.toLowerCase() : '', temAcab(a) ? 'Acabamento: ' + TECIDO + ' ' + CORES[a.cor][0].toLowerCase() : ''].filter(Boolean).join(' • ');
  return `<div class="amblin"><div class="ambtop"><b>${esc(a.nome)}</b><span>${num(cmNum(a.w))} × ${num(cmNum(a.h))} cm</span></div>
    <dl><dt>Tipo</dt><dd>${TIPO[a.comp]}</dd><dt>Tecidos</dt><dd>${esc(tec)}</dd><dt>Franzimento do acabamento</dt><dd>${esc(fr)}</dd><dt>Prega</dt><dd>${esc(pregaTxt(a))}</dd>
    <dt>Fixação</dt><dd>${a.fix === 'teto' ? 'Teto • trilho suíço duplo espaçado' : 'Parede • varão wave'} • ${esc(a.corFix.toLowerCase())}</dd><dt>Aberturas</dt><dd>${esc(abTxt(a.ab))}</dd></dl>
    <div class="ambact"><button type="button" class="lnk" data-ed="${i}">editar</button><button type="button" class="lnk rm" data-rm="${i}">remover</button></div></div>`;
}
function drawLista() {
  $('#lista').innerHTML = AMBS.length ? AMBS.map(linhaLista).join('') : '<p class="hint">Nenhum ambiente ainda. Toque em <b>+ AMBIENTE</b> para começar.</p>';
  $('#addAmb').hidden = AMBS.length >= MAXAMB;
  $('#addAmb').textContent = AMBS.length ? '+ AMBIENTE' : '+ ADICIONAR O PRIMEIRO AMBIENTE';
  $('#valores').hidden = !AMBS.length;
  if (AMBS.length >= MAXAMB) $('#lista').insertAdjacentHTML('beforeend', '<p class="hint">Limite de ' + MAXAMB + ' ambientes por cotação. Para mais, fale com o vendedor.</p>');
  if (AMBS.length) precos();
}
// --------- valor estimado: usa o MESMO motor de cálculo do orçamento do sistema (carregado escondido)
// com a tabela pública de preços de venda (/api/cotacoes?tabela=1).
let MOTOR = null, PSEQ = 0;
const EST = {};
function motor() {
  if (MOTOR) return MOTOR;
  MOTOR = new Promise((res, rej) => {
    const fim = setTimeout(() => rej(new Error('tempo')), 25000);
    fetch('/api/cotacoes?tabela=1').then(r => r.ok ? r.json() : Promise.reject(new Error('tabela'))).then(t => {
      if (!t.products || !t.products.length) throw new Error('tabela vazia');
      const f = document.createElement('iframe');
      f.src = '/?motor=1'; f.title = 'motor'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;border:0;visibility:hidden';
      f.onload = () => {
        let n = 0; const tenta = () => {
          try {
            const w = f.contentWindow;
            if (typeof w.calcEnvironment !== 'function' || typeof w.quoteTotals !== 'function') { if (++n < 60) return setTimeout(tenta, 250); throw new Error('motor'); }
            w.alert = () => {}; w.confirm = () => false;
            w.__P = t.products; w.__C = t.priceConfig;
            const calc = w.eval(`(function(){priceProducts=window.__P;if(window.__C)db.priceConfig=mergeConfig(window.__C);
              const N=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9%]/g,'');
              const nomes=cat=>[...new Set(officialQuoteProducts(cat).map(quoteFabricName))];
              const cores=(cat,nome)=>officialQuoteProducts(cat).filter(p=>quoteFabricName(p)===nome).map(p=>p.color);
              const acha=(lista,v)=>lista.find(x=>N(x)===N(v))||lista.find(x=>N(x).replace('WHITE','')===N(v).replace('WHITE',''));
              const FORRO={leve:n=>n.startsWith('FORRO LEVE')||n.startsWith('MICROFIBRA LEVE'),gab:n=>n.startsWith('GABARDINE'),black:n=>n==='BLACKOUT 100% LEVE'};
              const PREGA={wave:'WAVE',sobreposta:'SOBREPOSTO',franzida:'FRANZIDO SUÍÇO'},FR={minimo:'2.5',padrao:'3.0',plus:'3.5',fixo4:'4.0'};
              function env(a){
                const e={id:a.id,name:a.nome,width:a.w,height:a.h,leaves:a.folhas,model:a.comp==='forro'?'LINING':a.comp==='acabamento'?'FINISH':'COMPLETE',supportMaterial:'ALUMINIO',customPleat:0,notes:''};
                if(a.comp!=='forro'){const nm=nomes('TECIDO DE ACABAMENTO').find(n=>n==='LINHO SINTÉTICO');const c=nm&&acha(cores('TECIDO DE ACABAMENTO',nm),a.cor);if(!c)throw new Error('tecido');
                  e.finish=nm;e.finishColor=c;const k=resolveOfficialFabric('TECIDO DE ACABAMENTO',nm,c,a.h);e.finishProductId=k&&k.id;e.finishPleat=PREGA[a.prega];e.finishGather=FR[a.fr];}
                if(a.comp!=='acabamento'){const nm=nomes('TECIDO DE FORRO').find(FORRO[a.forro]);const c=nm&&acha(cores('TECIDO DE FORRO',nm),a.corForro);if(!c)throw new Error('forro');
                  e.lining=nm;e.liningColor=c;const k=resolveOfficialFabric('TECIDO DE FORRO',nm,c,a.h);e.liningProductId=k&&k.id;
                  e.liningPleat=a.comp==='completa'?'FRANZIDO SUÍÇO':PREGA[a.prega];e.liningGather=a.comp==='forro'&&a.prega==='sobreposta'?'4.0':a.forro==='leve'?'2.0':'1.5';}
                if(a.fix==='teto'){const r=officialSwissRails().filter(p=>N(p.product_name)===N('TRILHO DUPLO ESPAÇADO'));const rail=r.find(p=>N(p.color)===N(a.corFix));if(!rail)throw new Error('trilho');e.fixation='TRILHO SUÍÇO';e.railProductId=rail.id;e.railInternalCode=rail.internal_code;e.railProductName=rail.product_name;e.fixColor=rail.color;}
                else{const cs=[...new Set((priceProducts||[]).filter(p=>N(p.product_name)===N('VARÃO WAVE 28')).map(p=>p.color))];const c=acha(cs,a.corFix);if(!c)throw new Error('varao');e.fixation='VARÃO WAVE';e.fixColor=c;}
                return e;}
              return function(lista){const envs=lista.map(env),q={environments:envs,blinds:[],looseProducts:[]};const t=quoteTotals(q);
                const por=envs.map(e=>{const c=calcEnvironment(e);return {id:e.id,base4:c?c.base4:0,inst:c?Number(c.installCost||0):0}});
                return {p4:t.p4,cash:t.cash,p18:t.p18,por};};})()`);
            clearTimeout(fim); res(calc);
          } catch (e) { clearTimeout(fim); rej(e); }
        }; tenta();
      };
      document.body.appendChild(f);
    }).catch(e => { clearTimeout(fim); rej(e); });
  });
  MOTOR.catch(() => { MOTOR = null; });
  return MOTOR;
}
function uteis(n) { const d = new Date(); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w < 6) k++; } return d.toLocaleDateString('pt-BR'); }
async function precos() {
  const box = $('#precos'), seq = ++PSEQ;
  box.innerHTML = '<p class="hint">Calculando o valor…</p>';
  try {
    const calc = await motor(); if (seq !== PSEQ) return;
    const r = calc(AMBS.map(a => ({ id: a.id, nome: a.nome.trim(), w: cmNum(a.w), h: cmNum(a.h), folhas: a.ab + 1, comp: a.comp, prega: a.prega, fr: a.fr, cor: temAcab(a) ? CORES[a.cor][0] : '', forro: a.forro, corForro: a.corForro, fix: a.fix, corFix: a.corFix })));
    // fora de Ponta Grossa: instalação sai do valor e é combinada com o vendedor
    const pg = cli.cid === 'pg', inst = pg ? 0 : r.por.reduce((t, x) => t + x.inst, 0), rc = r.p4 ? r.cash / r.p4 : 0, r18 = r.p4 ? r.p18 / r.p4 : 0;
    const vista = r.cash - inst * rc, p18 = r.p18 - inst * r18;
    if (!(vista > 0)) throw new Error('valor');
    r.por.forEach(x => { const b = x.base4 - (pg ? 0 : x.inst); EST[x.id] = { vista: Math.round(b * rc * 100) / 100, p18: Math.round(b * r18 * 100) / 100, instalacao: pg ? 'inclusa' : 'consultar vendedor' }; });
    box.innerHTML = `<div class="tot"><div><span>À VISTA</span><b>${money(vista)}</b><small>no PIX ou dinheiro</small></div>
      <div><span>EM ATÉ 18X</span><b>18x de ${money(p18 / 18)}</b><small>total ${money(p18)}</small></div></div>
      <p class="hint">${AMBS.length} ambiente${AMBS.length > 1 ? 's' : ''} • tecidos, confecção e ${AMBS.some(a => a.fix === 'teto') ? 'trilho' : 'varão'}${AMBS.some(a => a.fix === 'teto') && AMBS.some(a => a.fix === 'parede') ? '/varão' : ''}. ${pg ? '<b>Instalação inclusa (Ponta Grossa).</b>' : '<b>Instalação em ' + esc(cli.cidade) + ': consultar vendedor.</b>'}<br>Orçamento válido por 5 dias úteis (até ${uteis(5)}).</p>`;
  } catch (e) { if (seq === PSEQ) box.innerHTML = '<p class="hint">Não foi possível calcular o valor agora. Toque no botão abaixo e o vendedor envia seu orçamento pelo WhatsApp.</p>'; }
}
$('#addAmb').onclick = () => { if (AMBS.length >= MAXAMB) return; ED = novoAmb(); EDI = -1; tela(5); };
$('#lista').addEventListener('click', e => {
  const ed = e.target.closest('[data-ed]'); if (ed) { EDI = +ed.dataset.ed; ED = JSON.parse(JSON.stringify(AMBS[EDI])); tela(5); return; }
  const rm = e.target.closest('[data-rm]'); if (rm && confirm('Remover este ambiente?')) {
    const a = AMBS.splice(+rm.dataset.rm, 1)[0];
    fetch('/api/cotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'remover', id: a.id, grupo: GRUPO }) }).catch(() => {});
    drawLista();
  }
});

// --------- salvar no sistema
const GRUPO = novoId();
function payload(a) {
  return { id: a.id, nome: cli.nome, telefone: cli.tel, ambiente: a.nome.trim(), largura: cmNum(a.w), altura: cmNum(a.h), fixacao: a.fix, fixTxt: FIXTXT[a.fix],
    tecidoTipo: 'sintetico', tecido: TECIDO, cor: temAcab(a) ? CORES[a.cor][0] : '', forroTipo: temForro(a) ? a.forro : 'sem', corFixacao: a.corFix, corForro: temForro(a) ? a.corForro : '', persiana: $('#persiana').checked,
    abertura: a.ab, franzimento: a.fr, composicao: a.comp, prega: a.prega, obs: $('#obs').value.trim(), grupo: GRUPO, consentimento: CONS, cidade: cli.cidade, estimativa: EST[a.id] || null, versao: 'CONFIG-19.6' };
}
async function salvar(a) {
  const r = await fetch('/api/cotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload(a)) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Não foi possível salvar agora. Tente novamente.');
}
let BUSY = false;
$('#salvarAmb').onclick = async function () {
  if (BUSY) return;
  if (!ok(ED, 8)) return bad(temAcab(ED) && ED.cor === null ? 'Escolha a cor do tecido de acabamento.' : temForro(ED) && !ED.forro ? 'Escolha o tipo de forro.' : temForro(ED) && !ED.corForro ? 'Escolha a cor do tecido de forro.' : 'Escolha a cor do ' + FIXNOME[ED.fix] + '.');
  BUSY = true; const btn = this, old = btn.textContent; btn.disabled = true; btn.textContent = 'Salvando…';
  try {
    await salvar(ED);
    if (EDI < 0) AMBS.push(ED); else AMBS[EDI] = ED;
    ED = null; EDI = -1; tela(4);
  } catch (e) { bad(e.message); }
  finally { BUSY = false; btn.disabled = false; btn.textContent = old; }
};
$('#ask').onclick = async function () {
  if (BUSY || !AMBS.length) return; BUSY = true; const btn = this, old = btn.textContent; btn.disabled = true; btn.textContent = 'Abrindo o WhatsApp…';
  try {
    // regrava os ambientes com observação e persianas
    for (const a of AMBS) await salvar(a);
    track('CONFIG_ENVIOU');
    const m = ['Olá! Sou ' + cli.nome + ' (' + cli.tel + ') e montei meu orçamento no configurador.', 'Instalação em: ' + cli.cidade, ''];
    AMBS.forEach((a, i) => { m.push('*Ambiente: ' + a.nome.trim() + '*', ...linhas(a)); if (i < AMBS.length - 1) m.push(''); });
    const pv = $('#precos .tot b'); if (pv) m.push('', '*Valor estimado no configurador:* ' + [...document.querySelectorAll('#precos .tot b')].map(b => b.textContent).join(' ou ') + (cli.cid === 'pg' ? ' (instalação inclusa)' : ' (instalação a combinar)'));
    if ($('#persiana').checked) m.push('', '*Também preciso de persianas.*');
    const obs = $('#obs').value.trim(); if (obs) m.push('', '• Obs.: ' + obs);
    location.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(m.join('\n'));
  } catch (e) { bad(e.message); }
  finally { BUSY = false; btn.disabled = false; btn.textContent = old; }
};

// --------- cookies e contato (tela 2)
let CONS = null;
try { CONS = localStorage.getItem('niConsent'); } catch (e) {}
var TRK = {};
function track(ev) { if (!CONS || TRK[ev]) return; TRK[ev] = 1; try { var v = localStorage.getItem('niVisitor'); if (!v) { v = novoId(); localStorage.setItem('niVisitor', v); } fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'EVENT', event: ev, visitor: v, meta: {} }), keepalive: true }).catch(function () {}); } catch (e) {} }
track('CONFIG_VISITA');
if (CONS) { $('#okCookies').checked = true; $('#okContato').checked = true; }

// --------- navegação
function desenhaTela() {
  if (TELA >= 6) drawTabs();
  if (TELA === 4) drawLista(); if (TELA === 5) drawMed(); if (TELA === 6) drawComp(); if (TELA === 7) drawPrega(); if (TELA === 8) drawTec();
}
function tela(n) {
  if (n >= 5 && !ED) n = 4;
  TELA = n;
  for (let i = 1; i <= 8; i++) $('#t' + i).hidden = i !== n;
  $('#ttl').textContent = n === 1 ? 'Manual de conferência de medida' : 'Configure sua cortina';
  const ed = n >= 5;
  $('#bar').style.width = (ed ? (n - 4) / 4 * 100 : n / 4 * 100) + '%';
  $('#stp').textContent = ed ? (ED.nome ? ED.nome + ' • ' : 'Novo ambiente • ') + 'etapa ' + (n - 4) + ' de 4 • ' + STEP[n] : 'Passo ' + n + ' de 4 • ' + STEP[n];
  $('#cliBar').hidden = n < 4; $('#cliNome').textContent = cli.nome; $('#cliTel').textContent = cli.tel;
  document.querySelectorAll('[data-err]').forEach(e => e.textContent = '');
  if (n === 1) guia(gi); else clearTimeout(gT);
  desenhaTela();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function avancar(to) {
  const de = TELA;
  if (de === 2) {
    if (!$('#okCookies').checked) return bad('Para continuar, aceite o uso de cookies.', $('#okCookies'));
    if (!$('#okContato').checked) return bad('Para continuar, aceite informar seus dados de contato.', $('#okContato'));
    if (!CONS) { CONS = new Date().toISOString(); try { localStorage.setItem('niConsent', CONS); } catch (e) {} track('CONFIG_VISITA'); }
  }
  if (de === 3) {
    cli.nome = $('#nome').value.trim(); cli.tel = $('#tel').value.trim();
    if (cli.nome.length < 2) return bad('Informe seu nome.', $('#nome'));
    if (cli.tel.replace(/\D/g, '').length < 10) return bad('Informe seu WhatsApp com DDD.', $('#tel'));
    cli.cid = (document.querySelector('input[name=cid]:checked') || {}).value || '';
    if (!cli.cid) return bad('Informe onde será a instalação.', $('#cidade input'));
    cli.cidade = cli.cid === 'pg' ? 'Ponta Grossa' : $('#outra').value.trim();
    if (cli.cid === 'fora' && cli.cidade.length < 2) return bad('Informe a cidade.', $('#outra'));
    track('CONFIG_INICIOU'); motor().catch(() => {});
    if (!AMBS.length) { ED = novoAmb(); EDI = -1; return tela(5); }
  }
  if (de === 5 && !validaMed()) return;
  if (de >= 6 && de <= 7 && !ok(ED, de)) return bad(de === 6 ? 'Escolha uma opção.' : (ED.prega ? 'Escolha o franzimento.' : 'Toque na imagem da prega que você quer.'));
  tela(to);
}
document.addEventListener('click', e => {
  const nx = e.target.closest('[data-next]'); if (nx) { avancar(+nx.dataset.next); return; }
  const g = e.target.closest('[data-go]'); if (g) { const n = +g.dataset.go; if (n === 4 && TELA === 5) { ED = null; EDI = -1; } if (n === 3 && TELA >= 4) { $('#nome').value = cli.nome; $('#tel').value = cli.tel; } tela(n); }
});
$('#t3 [data-next]').textContent = 'INFORMAR AMBIENTES';
$('#cidade').addEventListener('change', () => { $('#outraW').hidden = (document.querySelector('input[name=cid]:checked') || {}).value !== 'fora'; });
// botão discreto do WhatsApp em todas as telas
$('#waFlut').addEventListener('click', function () { this.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent('Olá! Estou no configurador de cortinas do site' + (cli.nome ? ' (sou ' + cli.nome + ')' : '') + ' e tenho uma dúvida.'); });
tela(1);
})();
