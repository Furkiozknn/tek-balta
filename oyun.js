// Tek Balta — görünüm, ses, girdi. Mantık mantik.js içinde (BD).
'use strict';
(function () {
const B = window.BD, C = B.C;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const W = 1280, H = 720, LW = 320, LH = 180, S = 4;     // dünya 320x180'de çizilir, 4 kat büyütülür
const lo = document.createElement('canvas'); lo.width = LW; lo.height = LH;
const lx = lo.getContext('2d');

// ------------------------------------------------------------------ palet (tek yer): iki ton + ara dither + tek vurgu
const PAL = { gece: '#0d1424', orta: '#3a4a6b', kemik: '#e8e1cf', kan: '#e4572e', kemikSoluk: '#a9a596' };
const RGB = { gece: [13, 20, 36], orta: [58, 74, 107], kemik: [232, 225, 207], kan: [228, 87, 46] };
const FONT = '"Consolas", "Lucida Console", "Courier New", monospace';
const font = (s) => `bold ${s}px ${FONT}`;

function fit() { const s = Math.min(window.innerWidth / W, window.innerHeight / H); cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px'; }
window.addEventListener('resize', fit); fit();
const params = new URLSearchParams(location.search);

// ------------------------------------------------------------------ kayıt
const SAVE_KEY = 'tekbalta_v1';
const save = (() => { const d = { zorluk: 1, ses: true, muzik: true, seriEnIyi: 0, oynanan: 0, galibiyet: 0, silah: 0, silah2: 0, arena: 0 }; try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); if (j && typeof j === 'object') Object.assign(d, j); } catch (e) { } d.zorluk = [0, 1, 2].includes(d.zorluk) ? d.zorluk : 1; d.arena = [0, 1, 2].includes(d.arena) ? d.arena : 0; d.silah = [0, 1, 2].includes(d.silah) ? d.silah : 0; d.silah2 = [0, 1, 2, 3].includes(d.silah2) ? d.silah2 : 0; return d; })();
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

// ------------------------------------------------------------------ ses
const Audio = (() => {
  let ac = null, master = null, nb = null, wind = null, mus = null;
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = save.ses ? 0.5 : 0; master.connect(Ortak.ses(ac));
      nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // rüzgâr: süzülmüş gürültü döngüsü
      const s = ac.createBufferSource(); s.buffer = nb; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
      wind = ac.createGain(); wind.gain.value = 0.05;
      s.connect(f); f.connect(wind); wind.connect(master); s.start();
      // köprü rüzgârı ve tahta sesi: Polar_34 (CC0), bkz. ses/KAYNAK.txt; açılamazsa üretilen rüzgâr sürer
      const kay = (ad, f) => fetch('ses/' + ad + '.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(f).catch(() => { });
      kay('ruzgar', b => { const r = ac.createBufferSource(), g = ac.createGain(); r.buffer = b; r.loop = true; g.gain.value = 1.6; r.connect(g); g.connect(wind); r.start(); s.stop(); });
      kay('tahta', b => { tahta = b; });
      // müzik: Abstraction (CC0), bkz. muzik/KAYNAK.txt; dosya açılamazsa oyun yalnız rüzgârla sürer
      mus = ac.createGain(); mus.gain.value = save.muzik ? 0.3 : 0; mus.connect(master);
      fetch('muzik/sis.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { const m = ac.createBufferSource(); m.buffer = b; m.loop = true; m.connect(mus); m.start(); window.__muzik = b.duration; }).catch(() => { });
    } catch (e) { ac = null; }
  }
  let tahta = null;
  function vur(v, hiz) { if (!ac || !tahta) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tahta; s.playbackRate.value = hiz * (0.92 + Math.random() * 0.16); g.gain.value = v; s.connect(g); g.connect(master); s.start(); }
  function apply() { if (master) master.gain.value = save.ses ? 0.5 : 0; if (mus) mus.gain.value = save.muzik ? 0.3 : 0; }
  function noise(dur, f, q, vol, type) { if (!ac) return; const s = ac.createBufferSource(); s.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); const t = ac.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  function tone(f0, f1, dur, vol, type, delay) { if (!ac) return; const o = ac.createOscillator(); o.type = type || 'sine'; const g = ac.createGain(); const t = ac.currentTime + (delay || 0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
  return {
    init, apply,
    windup(fast) { tone(fast ? 500 : 220, fast ? 1400 : 700, fast ? 0.15 : 0.26, 0.06, 'sawtooth'); noise(fast ? 0.15 : 0.25, 1800, 2, 0.06); },
    strike() { noise(0.14, 2600, 0.8, 0.22, 'highpass'); },
    whiff() { noise(0.2, 700, 0.7, 0.1); tone(160, 90, 0.12, 0.08, 'triangle'); },
    kill() { tone(90, 30, 0.5, 0.5, 'sine'); noise(0.35, 500, 0.6, 0.4, 'lowpass'); tone(1200, 300, 0.2, 0.08, 'square'); },
    back() { noise(0.12, 400, 1, 0.12, 'lowpass'); },
    dash() { noise(0.1, 900, 1, 0.12); },
    step() { tone(70, 50, 0.05, 0.08, 'triangle'); vur(0.12, 0.7); },
    window() { tone(900, 1300, 0.08, 0.06, 'triangle'); },
    fall() { tone(600, 60, 0.9, 0.2, 'triangle'); noise(0.6, 300, 0.5, 0.15, 'lowpass'); },
    su() { noise(0.5, 700, 0.5, 0.35, 'lowpass'); noise(0.25, 2200, 0.8, 0.12); tone(300, 70, 0.35, 0.12, 'sine'); },
    catir() { for (let i = 0; i < 4; i++) tone(1500 - i * 260, 300, 0.07, 0.1, 'square', i * 0.07); noise(0.4, 1400, 1.5, 0.18); },
    double() { tone(80, 30, 0.7, 0.45); noise(0.5, 300, 0.6, 0.4, 'lowpass'); },
    gong(hi) { tone(hi ? 330 : 220, hi ? 320 : 215, 1.2, 0.18, 'sine'); tone(hi ? 660 : 440, hi ? 650 : 430, 0.8, 0.06, 'sine'); },
    drum() { tone(70, 45, 0.18, 0.25, 'sine'); },
    ui() { tone(600, 800, 0.05, 0.07, 'square'); },
    win() { [220, 277, 330, 440].forEach((f, i) => tone(f, f, 0.5, 0.14, 'triangle', i * 0.15)); },
    aim() { tone(180, 420, 0.4, 0.07, 'sawtooth'); },
    throw() { for (let i = 0; i < 4; i++) tone(520 - i * 40, 260, 0.09, 0.07, 'triangle', i * 0.1); noise(0.3, 1500, 1, 0.14); },
    catch() { vur(0.5, 1.1); tone(240, 160, 0.08, 0.14, 'square'); noise(0.06, 900, 1, 0.12); },
    clash() { tone(1800, 1200, 0.35, 0.12, 'square'); tone(2600, 2100, 0.25, 0.07, 'sine'); },
    empty() { tone(140, 100, 0.08, 0.1, 'square'); },
    windGain(v) { if (wind) wind.gain.value = v; },
  };
})();

// ------------------------------------------------------------------ dither yardımcıları (Bayer 4x4)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
// k=0 -> renk a, k=1 -> renk b; aradaki değerler dither deseni
function ditherFill(id, x0, y0, w, h, ca, cb, kf) {
  const d = id.data;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (x < 0 || y < 0 || x >= LW || y >= LH) continue;
    const k = kf(x, y);
    if (k < 0) continue;
    const c = k > BAYER[(y & 3) * 4 + (x & 3)] ? cb : ca;
    const i = (y * LW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}

// ------------------------------------------------------------------ sahne ölçüsü
const GROUND = 132;                                   // köprü üst yüzü (düşük çözünürlük y)
const X0 = 20;                                         // sahne birimi 0 -> piksel
const px = x => X0 + x * 0.5;

// zemin: arena başına bir kez çizilir (0 köprü, 1 donmuş göl)
const bgs = [0, 1].map(gol => {
  const bg = document.createElement('canvas'); bg.width = LW; bg.height = LH;
  const b = bg.getContext('2d');
  const id = b.createImageData(LW, LH);
  if (gol) { golZemin(b, id); return bg; }
  // gökyüzü: üstte gece, ufka doğru ortaya karışır
  ditherFill(id, 0, 0, LW, LH, RGB.gece, RGB.orta, (x, y) => Math.max(0, (y - 20) / 160) * 0.9);
  // ay ve halesi
  const mx = 236, my = 42;
  ditherFill(id, 0, 0, LW, 110, RGB.gece, RGB.orta, (x, y) => { const d = Math.hypot(x - mx, y - my); return d < 40 && d > 17 ? (1 - (d - 17) / 23) * 0.8 : -1; });
  ditherFill(id, mx - 18, my - 18, 36, 36, RGB.orta, RGB.kemik, (x, y) => { const d = Math.hypot(x - mx, y - my); return d <= 16 ? 1 - Math.max(0, (Math.hypot(x - mx - 5, y - my + 4) - 14) / 12) * 0.6 : -1; });
  // uzak dağlar (iki sıra)
  const ridge = (x, a, f, o) => a + Math.sin(x * f + o) * 9 + Math.sin(x * f * 2.7 + o * 2) * 4;
  ditherFill(id, 0, 60, LW, 90, RGB.gece, RGB.orta, (x, y) => y > ridge(x, 98, 0.035, 1) ? 0.55 : -1);
  ditherFill(id, 0, 70, LW, 90, RGB.gece, RGB.orta, (x, y) => y > ridge(x, 114, 0.05, 4) ? 0.25 : -1);
  // uçurum altı: koyu, aşağıda sis
  ditherFill(id, 0, GROUND + 6, LW, LH - GROUND - 6, RGB.gece, RGB.orta, (x, y) => (y - GROUND) / 70 * 0.6);
  b.putImageData(id, 0, 0);
  // köprü: tahtalar ve iki uçta direk
  b.fillStyle = PAL.kemikSoluk; b.fillRect(px(0) - 2, GROUND, px(B.STAGE) - px(0) + 4, 2);
  b.fillStyle = PAL.orta; b.fillRect(px(0) - 2, GROUND + 2, px(B.STAGE) - px(0) + 4, 3);
  b.fillStyle = PAL.gece; for (let x = px(0); x < px(B.STAGE); x += 7) b.fillRect(x, GROUND + 2, 1, 3);
  // halat korkuluk
  b.fillStyle = PAL.orta;
  for (let x = px(0); x <= px(B.STAGE); x++) { const t = (x - px(0)) / (px(B.STAGE) - px(0)); b.fillRect(x, GROUND - 16 + Math.round(Math.sin(t * Math.PI) * 5), 1, 1); }
  for (const x of [px(0) - 2, px(B.STAGE) + 1]) { b.fillStyle = PAL.kemikSoluk; b.fillRect(x, GROUND - 20, 2, 26); }
  for (let x = px(0) + 35; x < px(B.STAGE); x += 35) { b.fillStyle = PAL.orta; b.fillRect(x, GROUND - 13 + Math.round(Math.sin((x - px(0)) / (px(B.STAGE) - px(0)) * Math.PI) * 5), 1, 13 - Math.round(Math.sin((x - px(0)) / (px(B.STAGE) - px(0)) * Math.PI) * 5)); }
  // uçurum kenarı kayalar
  b.fillStyle = PAL.orta; b.fillRect(0, GROUND + 2, px(0) - 2, LH); b.fillRect(px(B.STAGE) + 2, GROUND + 2, LW, LH);
  b.fillStyle = PAL.kemikSoluk; b.fillRect(0, GROUND + 1, px(0) - 2, 1); b.fillRect(px(B.STAGE) + 2, GROUND + 1, LW, 1);
  return bg;
});
// donmuş göl: kuzey ışığı, çam kıyısı, buz levhası ve altında kara su. Kırılan kenarı golKenar çizer.
function golZemin(b, id) {
  ditherFill(id, 0, 0, LW, LH, RGB.gece, RGB.orta, (x, y) => Math.max(0, (y - 55) / 55) * 0.85);
  const isik = (x, o) => 34 + Math.sin(x * 0.021 + o) * 13 + Math.sin(x * 0.053 + o * 2) * 5;      // ışık perdesi: alt kenarı parlak, yukarı söner
  for (const o of [0.6, 3.4]) ditherFill(id, 0, 0, LW, 80, RGB.gece, RGB.orta, (x, y) => { const d = isik(x, o) + (o > 3 ? 14 : 0) - y; return d < 0 || d > 30 ? -1 : (1 - d / 30) * (0.5 + 0.22 * Math.sin(x * 0.31 + o) + 0.22 * Math.sin(x * 0.117 + o * 3)); });
  const mx = 62, my = 34;
  ditherFill(id, mx - 9, my - 9, 18, 18, RGB.orta, RGB.kemik, (x, y) => Math.hypot(x - mx, y - my) <= 8 && Math.hypot(x - mx - 4, y - my + 2) > 6.5 ? 0.95 : -1);   // hilal
  // karşı kıyı: tepe ve çamlar
  ditherFill(id, 0, 80, LW, 30, RGB.gece, RGB.orta, (x, y) => y > 98 + Math.sin(x * 0.03 + 2) * 5 ? 0.3 : -1);
  b.putImageData(id, 0, 0);
  const r = B.mulberry32(11);
  b.fillStyle = PAL.gece;
  for (let x = -4; x < LW; x += 5 + r() * 9) { const h = 10 + r() * 17, tx = Math.round(x), y0 = 112; for (let i = 0; i < h; i++) { const w = Math.floor((i % 6) * 0.7 + i * 0.16); b.fillRect(tx - w, Math.round(y0 - h + i), w * 2 + 1, 1); } }
  b.fillRect(0, 110, LW, 3);
  // göl yüzeyi: uzakta mat, öne doğru parlak; ayın yansıması ve çatlaklar
  const id2 = b.getImageData(0, 0, LW, LH);
  ditherFill(id2, 0, 113, LW, GROUND - 113, RGB.orta, RGB.kemik, (x, y) => 0.04 + (y - 113) / 19 * 0.2);
  ditherFill(id2, 0, GROUND + 7, LW, LH - GROUND - 7, RGB.gece, RGB.orta, (x, y) => Math.max(0, 0.3 - (y - GROUND) / 48 * 0.4));
  b.putImageData(id2, 0, 0);
  b.fillStyle = PAL.kemik; for (let y = 114; y < GROUND - 1; y += 2) { const w = 3 + (y * 7 % 5) + (y - 113) * 0.3; b.fillRect(Math.round(mx - w / 2 + (y * 3 % 4) - 2), y, Math.round(w), 1); }   // ayın yansıması
  b.fillStyle = PAL.kemikSoluk; b.fillRect(0, GROUND, LW, 2);
  b.fillStyle = PAL.orta; b.fillRect(0, GROUND + 2, LW, 5);
  b.fillStyle = PAL.gece;
  for (let i = 0; i < 16; i++) { let x = r() * LW, y = GROUND + 2; for (let k = 0; k < 5; k++) { b.fillRect(Math.round(x), y + k, 1, 1); x += r() * 3 - 1.5; } }
  b.fillStyle = PAL.kemikSoluk;
  for (let i = 0; i < 9; i++) { let x = r() * LW, y = 117 + r() * 10; const d = r() < 0.5 ? -1 : 1; for (let k = 0; k < 14; k++) { b.fillRect(Math.round(x), Math.round(y), 1, 1); x += d * 1.6; y += r() * 1.2 - 0.6; if (y > GROUND - 1 || y < 114) break; } }
}
// kırık kenarın dışı: kara su ve batıp çıkan buz parçaları
function golKenar(g) {
  const l = Math.round(px(g.edgeL)), r = Math.round(px(g.edgeR));
  for (const [a, w, yon] of [[0, l, 1], [r, LW - r, -1]]) {
    if (w <= 0) continue;
    rect(a, GROUND - 1, w, 8, PAL.gece);
    for (let x = a; x < a + w; x += 2) if (Math.sin(x * 0.5 + app.t * 2.2) > 0.3) rect(x, GROUND + 2, 2, 1, PAL.orta);
    const k = yon > 0 ? l : r;                       // dişli kopma yeri
    for (let i = 0; i < 4; i++) rect(yon > 0 ? k - 3 + i : k + 2 - i, GROUND + i * 2, 1, 7 - i * 2, i % 2 ? PAL.orta : PAL.kemikSoluk);
    for (let i = 0; i * 17 + 8 < w; i++) {
      const x = yon > 0 ? k - 10 - i * 17 : k + 5 + i * 17, y = GROUND + 1 + Math.sin(app.t * 1.7 + i * 2.1) * 1.4;
      rect(x, y, 6 + i % 3 * 2, 2, PAL.kemikSoluk); rect(x + 1, y + 2, 5 + i % 3 * 2, 1, PAL.orta);
    }
  }
}
const golde = g => !!(g && g.arena.buz);

// ------------------------------------------------------------------ durum
const app = { screen: 'menu', t: 0, game: null, mode: 'tek', sel: 0, paused: false, count: 0, slow: 0, flash: 0, shake: 0,
  banner: null, fx: [], reason: '', streak: 0, endT: 0, fps: 60, ghosts: [] };
const MENU = [
  { id: 'tek', label: () => 'Tek oyuncu', desc: 'bota karşı, 5 balta alan kazanır' },
  { id: 'iki', label: () => 'İki kişi', desc: 'aynı klavyede 1\'e 1' },
  { id: 'seri', label: () => 'Seri', desc: 'her galibiyette rakip güçlenir · en iyi seri: ' + save.seriEnIyi },
  { id: 'izle', label: () => 'İzle', desc: 'iki bot düello eder' },
  { id: 'silah', label: () => 'Silahın: ' + B.WEAPONS[save.silah].ad, desc: () => WDESC[save.silah] },
  { id: 'silah2', label: () => 'Rakip / 2P silahı: ' + (save.silah2 ? B.WEAPONS[save.silah2 - 1].ad : 'Rastgele'), desc: () => save.silah2 ? WDESC[save.silah2 - 1] : 'her maç başka silah (Kolay rakip hep balta)' },
  { id: 'arena', label: () => 'Arena: ' + (save.arena ? B.ARENAS[save.arena - 1].ad : 'Sırayla'), desc: () => ['her maçta köprü ve göl değişir', 'uçurumun üstünde dar geçit', 'buz kaygan: durunca kayarsın, kenarlar kırılır'][save.arena] },
  { id: 'zorluk', label: () => 'Zorluk: ' + ['Kolay', 'Normal', 'Zor'][save.zorluk], desc: () => ['dalgın rakip · kenardan düşmezsin', 'dikkatli rakip', 'okuyan rakip · yem olmaz'][save.zorluk] },
  { id: 'ses', label: () => 'Ses: ' + (save.ses ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'muzik', label: () => 'Müzik: ' + (save.muzik ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'yardim', label: () => 'Nasıl oynanır', desc: '' },
];
const WDESC = ['dengeli: orta menzil, orta hız', 'uzun menzil, yavaş kalkar · dibi kör: çok yakına işlemez', 'kısa menzil · çabuk toparlanır · çevik'];
const WGEN = { balta: 'baltanın', mizrak: 'mızrağın', kilic: 'kılıcın' };       // "...içine yürüdü"
const rnd3 = (r) => Math.floor(r() * 3);
// Sırayla: ilk maç köprüde, sonra her maçta değişir
function arenaSec(mode) {
  if (params.has('arena')) return Number(params.get('arena')) % 2;
  if (save.arena) return save.arena - 1;
  return mode === 'izle' ? rnd3(Math.random) % 2 : save.oynanan % 2;
}
function newGame(mode, seed, skillOverride) {
  app.mode = mode;
  const sk = skillOverride !== undefined ? skillOverride : save.zorluk;
  const ctrl = { tek: ['oyuncu1', 'bot'], seri: ['oyuncu1', 'bot'], iki: ['oyuncu1', 'oyuncu2'], izle: ['bot', 'bot'] }[mode];
  seed = seed || (Math.random() * 1e9) | 0;
  const wr = B.mulberry32(seed ^ 0x5bd1);
  let w2 = save.silah2 ? save.silah2 - 1 : (mode === 'iki' ? rnd3(wr) : sk === 0 ? 0 : rnd3(wr));   // Kolay bot ayarı baltayla ölçüldü
  if (params.has('silah2')) w2 = Number(params.get('silah2')) % 3;
  const weapons = mode === 'izle' ? [rnd3(wr), rnd3(wr)] : [params.has('silah') ? Number(params.get('silah')) % 3 : save.silah, w2];
  app.game = new B.Game({ seed, ctrl, weapons, arena: arenaSec(mode), skill: mode === 'izle' ? [1, 2] : [1, sk], guard: [(mode === 'tek' || mode === 'seri') && sk === 0, false] });   // Kolay: korkuluk
  app.skill = sk;
  app.screen = 'oyun'; app.paused = false; app.slow = 0; app.flash = 0; app.fx = []; app.reason = ''; app.endT = 0; app.ghosts = [];
  app.count = 1.1; app.lastRound = 0; pressed.clear();          // menüyü açan tuş ilk vuruş sayılmasın
  if (mode !== 'seri') app.streak = 0;
}

// ------------------------------------------------------------------ girdi
const keys = new Set(), pressed = new Set();
const BIND = {
  1: { fwd: ['KeyD'], back: ['KeyA'], step: ['KeyW'], dodge: ['KeyS'], hit: ['KeyF', 'Space'], thr: ['KeyQ', 'KeyG'] },
  2: { fwd: ['ArrowLeft'], back: ['ArrowRight'], step: ['ArrowUp'], dodge: ['ArrowDown'], hit: ['Enter', 'KeyL', 'Numpad0', 'NumpadEnter'], thr: ['ShiftRight', 'KeyK', 'NumpadDecimal'] },
};
const any = (l) => l.some(k => keys.has(k)), anyP = (l) => l.some(k => pressed.has(k));
const padPrev = [{}, {}];
function pad(i) {
  const ps = navigator.getGamepads ? navigator.getGamepads() : []; const p = ps && ps[i]; if (!p) return null;
  const b = n => !!(p.buttons[n] && p.buttons[n].pressed);
  const now = { hit: b(0), dodge: b(2) || b(4), step: b(3) || b(5), thr: b(1) };
  const o = { hit: now.hit && !padPrev[i].hit, dodge: now.dodge && !padPrev[i].dodge, step: now.step && !padPrev[i].step, thr: now.thr && !padPrev[i].thr };
  padPrev[i] = now;
  let ax = p.axes[0] || 0; if (b(14)) ax = -1; if (b(15)) ax = 1;
  o.ax = Math.abs(ax) > 0.3 ? ax : 0;
  return o;
}
function playerInput(n) {
  const b = BIND[n], dir = n === 1 ? 1 : -1;
  let move = (any(b.fwd) ? 1 : 0) - (any(b.back) ? 1 : 0);
  let hit = anyP(b.hit), step = anyP(b.step), back = anyP(b.dodge), thr = anyP(b.thr);
  if (app.mode !== 'iki' && n === 1) {           // tek kişide oklar + Enter da 1. oyuncuya
    const b2 = { fwd: ['ArrowRight'], back: ['ArrowLeft'], step: ['ArrowUp'], dodge: ['ArrowDown'], hit: ['Enter', 'KeyL'] };
    move += (any(b2.fwd) ? 1 : 0) - (any(b2.back) ? 1 : 0); hit = hit || anyP(b2.hit); step = step || anyP(b2.step); back = back || anyP(b2.dodge); thr = thr || anyP(BIND[2].thr);
  }
  const p = pad(n - 1);
  if (p) { if (p.ax) move = Math.sign(p.ax) * dir; hit = hit || p.hit; step = step || p.step; back = back || p.dodge; thr = thr || p.thr; }
  return { move: Math.max(-1, Math.min(1, move)), hit, step, back, thr };
}
window.addEventListener('keydown', e => {
  Audio.init();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code); pressed.add(e.code); if (uiKey(e.code)) pressed.delete(e.code);   // arayüzün kullandığı tuş vuruş sayılmaz
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); if (app.screen === 'oyun' && app.game.state === 'play' && app.mode !== 'izle') app.paused = true; });
function toWorld(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
cv.addEventListener('mousedown', e => { Audio.init(); const [x, y] = toWorld(e); uiClick(x, y); });
cv.addEventListener('mousemove', e => { if (app.screen !== 'menu') return; const [x, y] = toWorld(e); const i = menuHit(x, y); if (i >= 0) app.sel = i; });

const MY0 = 278, MSTEP = 34;
// dokunmatikte satırlar parmağa göre: iki sütun, geniş aralık
const menuYer = i => Ortak.dok ? { x: i % 2 ? 880 : 400, y: 300 + (i >> 1) * 62, h: 31 } : { x: 640, y: MY0 + i * MSTEP, h: MSTEP / 2 };
function menuHit(x, y) { for (let i = 0; i < MENU.length; i++) { const p = menuYer(i); if (Math.abs(y - p.y) <= p.h && Math.abs(x - p.x) < 220) return i; } return -1; }
function menuDo(i) {
  const m = MENU[i]; Audio.ui();
  if (['tek', 'iki', 'izle'].includes(m.id)) newGame(m.id);
  else if (m.id === 'seri') { app.streak = 0; newGame('seri', 0, 0); }
  else if (m.id === 'silah') { save.silah = (save.silah + 1) % 3; writeSave(); }
  else if (m.id === 'silah2') { save.silah2 = (save.silah2 + 1) % 4; writeSave(); }
  else if (m.id === 'arena') { save.arena = (save.arena + 1) % 3; writeSave(); }
  else if (m.id === 'zorluk') { save.zorluk = (save.zorluk + 1) % 3; writeSave(); }
  else if (m.id === 'ses') { save.ses = !save.ses; writeSave(); Audio.apply(); }
  else if (m.id === 'muzik') { save.muzik = !save.muzik; writeSave(); Audio.apply(); }
  else if (m.id === 'yardim') app.screen = 'yardim';
}
function uiKey(code) {
  if (app.screen === 'menu') {
    if (code === 'ArrowDown' || code === 'KeyS') { app.sel = (app.sel + 1) % MENU.length; Audio.ui(); }
    else if (code === 'ArrowUp' || code === 'KeyW') { app.sel = (app.sel + MENU.length - 1) % MENU.length; Audio.ui(); }
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF') menuDo(app.sel);
  } else if (app.screen === 'yardim') { if (['Escape', 'Enter', 'Space', 'Backspace'].includes(code)) app.screen = 'menu'; }
  else if (app.screen === 'oyun') {
    const g = app.game;
    if (code === 'Escape' || code === 'KeyP') {
      if (g.state === 'over' || app.mode === 'izle') { app.screen = 'menu'; return; }
      app.paused = !app.paused; Audio.ui(); return true;
    }
    if (app.paused) { if (code === 'KeyM') { app.screen = 'menu'; app.paused = false; } else if (code === 'Enter' || code === 'Space') app.paused = false; return true; }
    if (g.state === 'over' && app.endT > 1.0 && (code === 'Enter' || code === 'KeyR' || code === 'Space')) endContinue();
    else if (app.mode === 'izle' && !DEV) app.screen = 'menu';
  }
}
function uiClick(x, y) {
  if (app.screen === 'menu') { const i = menuHit(x, y); if (i >= 0) { app.sel = i; menuDo(i); } }
  else if (app.screen === 'yardim') app.screen = 'menu';
  else if (app.screen === 'oyun') {
    if (app.game.state === 'over' && app.endT > 1.0) { if (Math.abs(y - 560) < 24 && Math.abs(x - 530) < 110) endContinue(); else if (Math.abs(y - 560) < 24 && Math.abs(x - 750) < 110) app.screen = 'menu'; }
    else if (app.paused) { if (Ortak.dok && x > 640) app.screen = 'menu'; if (!Ortak.dok || Math.abs(x - 640) < 200) app.paused = false; }
    else if (app.mode === 'izle' && !DEV) app.screen = 'menu';
  }
}
function endContinue() {
  const g = app.game;
  if (app.mode === 'seri') {
    if (g.winner === 0) { app.streak++; newGame('seri', 0, Math.min(2, Math.floor(app.streak / 2))); }
    else { app.streak = 0; newGame('seri', 0, 0); }
  } else newGame(app.mode);
}

// ------------------------------------------------------------------ olaylar
const STATE_TR = { hazir: 'beklerken', yuru: 'yürürken', adim: 'ileri adım atarken', geri: 'geri adım atarken', kaldir: 'balta kaldırırken', vur: 'vururken', toparla: 'ıskaladıktan sonra toparlanırken', firlat: 'fırlatmaya hazırlanırken' };
function name(side) { const c = app.game.ctrl[side]; if (app.mode === 'iki') return side ? '2P' : '1P'; if (app.mode === 'izle') return side ? 'BOYNUZ' : 'ATKI'; return c === 'bot' ? 'RAKİP' : 'SEN'; }
function banner(s, col, dur) { app.banner = { s, col: col || PAL.kemik, t: 0, dur: dur || 1.2 }; }
function blood(x, side) {
  for (let i = 0; i < 26; i++) app.fx.push({ x: px(x), y: GROUND - 14 - Math.random() * 8, vx: (side ? -1 : 1) * (20 + Math.random() * 70), vy: -30 - Math.random() * 50, t: 0, life: 0.8 + Math.random() * 0.6, c: PAL.kan, g: 160 });
}
function dust(x, n, dir) { for (let i = 0; i < n; i++) app.fx.push({ x: px(x) + (Math.random() - 0.5) * 6, y: GROUND - 1, vx: (dir || (Math.random() - 0.5)) * (10 + Math.random() * 25), vy: -5 - Math.random() * 12, t: 0, life: 0.4 + Math.random() * 0.3, c: PAL.orta, g: 30 }); }
function handleEvents() {
  const g = app.game;
  for (const e of g.drain()) {
    const f = e.side !== undefined ? g.f[e.side] : null;
    switch (e.type) {
      case 'round': app.count = 1.1; app.reason = ''; banner(`${e.n}. TUR`, PAL.kemik, 1.0); Audio.gong(false); break;
      case 'windup': Audio.windup(e.fast); if (e.fast) banner('KARŞI ATAK', PAL.kan, 0.5); break;
      case 'strike': Audio.strike(); app.ghosts.push({ side: e.side, t: 0 }); break;
      case 'whiff': Audio.whiff(); break;
      case 'back': Audio.back(); dust(f.x, 4, -f.dir); break;
      case 'dash': Audio.dash(); dust(f.x, 4, f.dir); break;
      case 'window': Audio.window(); break;
      case 'aim': Audio.aim(); break;
      case 'throw': Audio.throw(); break;
      case 'catch': Audio.catch(); break;
      case 'empty': Audio.empty(); if (app.game.ctrl[e.side] !== 'bot') banner('ELİN BOŞ', PAL.kemikSoluk, 0.5); break;
      case 'duck': Audio.window(); banner('ALTINDAN GEÇTİ', e.side === 0 ? PAL.kemik : PAL.kan, 0.7); break;
      case 'clash': Audio.clash(); app.shake = 4; for (let i = 0; i < 16; i++) app.fx.push({ x: px(e.x), y: GROUND - 26, vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 60, t: 0, life: 0.4 + Math.random() * 0.4, c: PAL.kemik, g: 160 }); banner('HAVADA ÇARPIŞTI', PAL.kemik, 0.9); break;
      case 'kill': {
        Audio.kill(); blood(e.x, e.side); app.slow = 0.55; app.flash = 0.07; app.shake = 5;
        const vw = g.f[e.victim].w, kw = g.f[e.side].w;
        const how = e.victimState === 'kaldir' ? vw.ad.toLocaleLowerCase('tr') + ' kaldırırken' : (STATE_TR[e.victimState] || '');
        app.reason = `${name(e.victim)} ${how} vuruldu` + (e.counter ? ' · karşı atak!' : '') + (e.thrown ? ' (fırlatılan ' + kw.ad.toLocaleLowerCase('tr') + ')' : e.victimState === 'adim' || e.victimState === 'yuru' ? ` (${WGEN[kw.id]} içine yürüdü)` : e.victimState === 'toparla' ? ' (ıskalamanın bedeli)' : '');
        break;
      }
      case 'double': Audio.double(); app.slow = 0.6; app.flash = 0.1; app.reason = 'İki balta aynı anda indi: tur yeniden.'; banner('ÇİFTE ÖLÜM', PAL.kan, 1.4); break;
      case 'fall':
        if (golde(g)) { Audio.su(); app.reason = `${name(e.side)} buz gibi suya düştü`; for (let i = 0; i < 22; i++) app.fx.push({ x: px(e.x) + (Math.random() - 0.5) * 8, y: GROUND, vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 60, t: 0, life: 0.5 + Math.random() * 0.4, c: i % 2 ? PAL.kemik : PAL.kemikSoluk, g: 170 }); }
        else { Audio.fall(); app.reason = `${name(e.side)} köprüden düştü`; }
        break;
      case 'fog': banner(golde(g) ? 'BUZ KIRILIYOR' : 'SİS YAKLAŞIYOR', PAL.kemikSoluk, 1.6); if (golde(g)) Audio.catir(); else Audio.drum(); break;
      case 'roundend': if (e.winner >= 0) banner(`${name(e.winner)} +1`, e.winner === 0 ? PAL.kemik : PAL.kan, 1.2); break;
      case 'over': Audio.gong(true); setTimeout(() => Audio.win(), 500); onOver(e); break;
    }
  }
}
function onOver(e) {
  app.endT = 0;
  if (app.mode === 'izle') return;
  save.oynanan++;
  if (app.mode !== 'iki' && e.winner === 0) save.galibiyet++;
  if (app.mode === 'seri' && e.winner === 0) save.seriEnIyi = Math.max(save.seriEnIyi, app.streak + 1);
  writeSave();
}

// ------------------------------------------------------------------ güncelle
const DEV = params.has('demo') || params.has('sahne') || params.has('ileri');
function update(dt) {
  app.t += dt;
  app.flash = Math.max(0, app.flash - dt); app.shake = Math.max(0, app.shake - dt * 20);
  if (app.banner) { app.banner.t += dt; if (app.banner.t > app.banner.dur) app.banner = null; }
  for (const f of app.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; if (f.y > GROUND - 1 && f.c === PAL.kan && Math.abs(f.x - LW / 2) < 140) { f.y = GROUND - 1; f.vx *= 0.3; f.vy = 0; } }
  app.fx = app.fx.filter(f => f.t < f.life + (f.c === PAL.kan ? 2.5 : 0));
  for (const gh of app.ghosts) gh.t += dt; app.ghosts = app.ghosts.filter(g => g.t < 0.2);
  if (app.screen !== 'oyun') {
    pressed.clear();
    if (!app.menuGame || app.menuGame.state !== 'play') app.menuGame = new B.Game({ seed: (Math.random() * 1e6) | 0, ctrl: ['bot', 'bot'], skill: [1, 2], weapons: [rnd3(Math.random), rnd3(Math.random)], arena: save.arena ? save.arena - 1 : rnd3(Math.random) % 2 });
    app.menuGame.step(dt); app.menuGame.drain();
    return;
  }
  const g = app.game;
  if (g.state === 'over') { app.endT += dt; pressed.clear(); return; }
  if (app.paused) { pressed.clear(); return; }
  let sdt = dt;
  if (app.slow > 0) { app.slow -= dt; sdt = dt * 0.22; }
  if (app.count > 0) { app.count -= dt; if (app.count <= 0) { banner('BAŞLA', PAL.kemik, 0.5); Audio.drum(); } pressed.clear(); g.step(0, null); handleEvents(); return; }
  const inputs = g.ctrl.map((c, i) => c === 'oyuncu1' ? playerInput(1) : c === 'oyuncu2' ? playerInput(2) : null);
  pressed.clear();
  g.step(sdt, inputs);
  handleEvents();
  Audio.windGain(0.05 + (g.rt > g.arena.fogAt ? 0.08 : 0));
}

// ------------------------------------------------------------------ çizim: dövüşçü (düşük çözünürlük, el yapımı pikseller)
function rect(x, y, w, h, c) { lx.fillStyle = c; lx.fillRect(Math.round(x), Math.round(y), w, h); }
function line(x0, y0, x1, y1, c, w) {
  lx.fillStyle = c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; lx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w || 1, w || 1); }
}
// dolu çokgen, kenar yumuşatması olmadan (1-bit görünüm bozulmasın)
function poly(pts, c) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  lx.fillStyle = c;
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    const qx = x + 0.5, qy = y + 0.5; let inside = false;
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      const [ax, ay] = pts[a], [bx, by] = pts[b];
      if ((ay > qy) !== (by > qy) && qx < (bx - ax) * (qy - ay) / (by - ay) + ax) inside = !inside;
    }
    if (inside) lx.fillRect(x, y, 1, 1);
  }
}
// açı: 0 = sap yatay ileri, eksi = yukarı. Dinlenme duruşu: balta önde, ağız yukarıda.
const POSE = { rest: -0.75, raised: -2.75, strike: 0.25, low: 0.7 };
function drawFighter(f, g) {
  const x = px(f.x);
  let lean = 0, axeA = POSE.rest, crouch = 0;
  const st = f.st, t = f.t;
  if (st === 'yuru') crouch = Math.abs(Math.sin(app.t * 12));
  if (st === 'adim') { lean = 3; axeA = POSE.rest + 0.2; }
  if (st === 'geri') { lean = -3; axeA = POSE.rest - 0.3; }
  if (st === 'kaldir') { const k = Math.min(1, t / (f.fast ? f.w.fastWindup : f.w.windup)); axeA = POSE.rest + (POSE.raised - POSE.rest) * (1 - (1 - k) * (1 - k)); lean = -2 * k; crouch = k; }
  if (st === 'firlat') { const k = Math.min(1, t / C.throwT); axeA = POSE.rest + (-3.6 - POSE.rest) * k; lean = -4 * k; crouch = 2 * k; }
  if (f.axe) axeA = 0.1;
  if (st === 'vur') { axeA = POSE.strike; lean = 5; crouch = 2; }
  if (st === 'toparla') { const k = Math.min(1, t / f.w.recover); axeA = POSE.low + (POSE.rest - POSE.low) * Math.max(0, (k - 0.6) / 0.4); lean = 4 * (1 - k); crouch = 4 * (1 - k); }
  if (st === 'olu') { drawDead(f); return; }
  if (st === 'dus') { const k = Math.min(1, t / 0.9); lx.globalAlpha = 1 - k; drawStanding(f, x, GROUND + k * k * 60, -4, POSE.raised, 0); lx.globalAlpha = 1; return; }
  // karşı pencere: ayak altında yanıp sönen kırmızı çizgi
  if (f.win > 0) { const w = Math.max(2, Math.round(28 * f.win / (f.w.window || C.window))); rect(x - w / 2, GROUND + 1, w, 2, PAL.kan); }   // daralan karşı penceresi
  drawStanding(f, x, GROUND, lean, axeA, crouch);
}
// uçan ya da ipiyle çekilen silah
function drawAxe(f) {
  const a = f.axe; if (!a || f.st === 'dus') return;
  const x = px(a.x), y = GROUND - 27, d = f.dir, hx = px(f.x) + d * 10, hy = GROUND - 29;
  const n = Math.max(2, Math.abs(x - hx) / 3 | 0);                 // ip: noktalı, giderken gergin, dönerken sarkık
  for (let i = 0; i < n; i++) { const t = i / n; rect(hx + (x - hx) * t, hy + (y - hy) * t + Math.sin(t * Math.PI) * (a.back ? 9 : 2), 1, 1, PAL.kemikSoluk); }
  const w = f.w.id, ang = w === 'mizrak' ? (d > 0 ? 0 : Math.PI) : app.t * 26 * d * (a.back ? -0.5 : 1), ux = Math.cos(ang), uy = Math.sin(ang);
  const P = (q, v) => [x + ux * q - uy * v, y + uy * q + ux * v], col = a.back ? PAL.kemikSoluk : Math.floor(app.t * 24) % 2 ? PAL.kan : PAL.kemik;
  const L = w === 'mizrak' ? 17 : 8;
  line(...P(-L, 0), ...P(L, 0), PAL.kemikSoluk, 1);
  if (w === 'balta') poly([P(3, 0), P(9, 0), P(11, 7), P(1, 7)], col); else if (w === 'mizrak') poly([P(L, -3), P(L + 9, 0), P(L, 3)], col); else line(...P(-3, 0), ...P(12, 0), col, 2);
}
function drawStanding(f, x, gy, lean, ang, crouch) {
  const d = f.dir, side = f.side, body = PAL.kemik;
  const hip = gy - 17 + crouch, sh = gy - 32 + crouch;
  const hx = x + d * lean;
  // bacaklar
  const stride = f.st === 'yuru' ? Math.sin(app.t * 12) * 4 : f.st === 'adim' ? 6 : f.st === 'geri' ? -4 : 4;
  line(x, hip, x + d * stride, gy - 1, body, 2);
  line(x, hip, x - d * (stride - 1), gy - 1, body, 2);
  // gövde (üstte kalınlaşan)
  line(x, hip, hx, sh, body, 3); rect(hx - 2, sh, 4, 5, body);
  // baş
  rect(hx - 3 + d, sh - 9, 7, 7, body);
  if (side === 0) {               // 1P: rüzgârda uçuşan kırmızı atkı
    for (let i = 0; i < 9; i++) rect(hx - d * (3 + i * 1.8), sh - 1 + Math.sin(app.t * 9 + i * 0.8) * 1.4 + i * 0.35, 2, 2, PAL.kan);
  } else {                        // 2P: boynuzlu miğfer ve göz yarığı
    rect(hx - 4 + d, sh - 10, 9, 2, body);
    rect(hx - 5 + d, sh - 14, 2, 4, body); rect(hx + 5 + d, sh - 14, 2, 4, body);
    rect(hx - 6 + d, sh - 15, 1, 2, body); rect(hx + 7 + d, sh - 15, 1, 2, body);
    rect(hx - 1 + d * 2, sh - 6, 4, 1, PAL.gece);
  }
  // kol: omuzdan ele
  const ux = Math.cos(ang) * d, uy = Math.sin(ang);
  const hand = [hx + ux * 9, sh + 2 + uy * 9];
  line(hx, sh + 2, hand[0], hand[1], body, 2);
  if (f.axe) return;                                   // silah havada: eller boş
  const wid = f.w.id, shaft = wid === 'mizrak' ? 34 : wid === 'kilic' ? 4 : 22;
  const tip = [hand[0] + ux * shaft, hand[1] + uy * shaft];
  const vx = -Math.sin(ang) * d, vy = Math.cos(ang);
  const P = (a, b) => [tip[0] + ux * a + vx * b, tip[1] + uy * a + vy * b];
  const raising = f.st === 'kaldir' || f.st === 'firlat';
  const kRaise = raising ? Math.min(1, f.t / (f.st === 'firlat' ? C.throwT : f.fast ? f.w.fastWindup : f.w.windup)) : 0;
  const col = raising && kRaise > 0.35 && Math.floor(app.t * 24) % 2 === 0 ? PAL.kan : body;   // kalkan silah kırmızı yanıp söner
  if (wid === 'mizrak') {          // uzun sap, sivri temren
    line(hand[0] - ux * 8, hand[1] - uy * 8, tip[0], tip[1], PAL.kemikSoluk, 1);
    poly([P(0, -3), P(9, 0), P(0, 3)], col);
    if (raising && kRaise > 0.6) { const q = P(4, 5); rect(q[0] - 1, q[1] - 1, 3, 3, PAL.kan); }
  } else if (wid === 'kilic') {    // kısa kabza, düz ağız
    line(hand[0] - ux * 3, hand[1] - uy * 3, tip[0], tip[1], PAL.kemikSoluk, 1);
    line(tip[0] - vx * 3, tip[1] - vy * 3, tip[0] + vx * 3, tip[1] + vy * 3, body, 1);    // balçak
    line(tip[0], tip[1], tip[0] + ux * 17, tip[1] + uy * 17, col, 2);
    if (raising && kRaise > 0.6) { const q = P(9, 3); rect(q[0] - 1, q[1] - 1, 3, 3, PAL.kan); }
  } else {                         // balta başı: sapın ucunda, savuruş yönüne bakan geniş ağız
    line(hand[0] - ux * 3, hand[1] - uy * 3, tip[0], tip[1], PAL.kemikSoluk, 1);
    poly([P(-5, 0), P(1, 0), P(3, 7), P(-8, 7)], col);
    poly([P(-3, 0), P(0, 0), P(-1, -3)], body);      // arka diken
    if (raising && kRaise > 0.6) { const q = P(-2, 9); rect(q[0] - 1, q[1] - 1, 3, 3, PAL.kan); }
  }
}
function drawDead(f) {
  const x = px(f.x), d = f.dir;
  const k = Math.min(1, f.t / 0.35);
  if (k < 1) { drawStanding(f, x - d * k * 5, GROUND, -k * 8, POSE.raised * 0.6, k * 9); return; }
  // yerde yatan siluet: baş geride, balta düşmüş
  rect(x - d * 4 - 9, GROUND - 4, 18, 4, PAL.kemik);
  rect(x - d * 15 - 3, GROUND - 7, 7, 7, PAL.kemik);
  if (f.side === 0) for (let i = 0; i < 6; i++) rect(x - d * (19 + i * 2), GROUND - 2, 2, 1, PAL.kan);
  line(x + d * 8, GROUND - 1, x + d * 26, GROUND - 3, PAL.kemikSoluk, 1);
  poly([[x + d * 24, GROUND - 7], [x + d * 29, GROUND - 7], [x + d * 29, GROUND], [x + d * 24, GROUND]], PAL.kemikSoluk);
}
// sis: kendi tuvalinde, ekran okumadan (getImageData yok); 15 kare/sn güncellenir
const fogC = document.createElement('canvas'); fogC.width = LW; fogC.height = LH;
const fogX = fogC.getContext('2d'), fogId = fogX.createImageData(LW, LH);
let fogKey = '';
function drawFog(g) {
  if (g.edgeL <= 0 && g.edgeR >= B.STAGE) return;
  const l = Math.round(px(g.edgeL)), r = Math.round(px(g.edgeR)), ph = Math.floor(app.t * 8);
  const key = l + ':' + r + ':' + ph;
  if (key !== fogKey) {
    fogKey = key;
    const d = fogId.data; d.fill(0);
    const t = ph / 8 * 7, G = 22;
    const lx1 = Math.min(LW, l + G), rx0 = Math.max(0, r - G);
    for (let y = 0; y < LH; y++) {
      const waveL = 0.45 + 0.25 * Math.sin(y * 0.15 + t), waveR = 0.45 + 0.25 * Math.sin(y * 0.15 - t), row = (y & 3) * 4;
      for (let pass = 0; pass < 2; pass++) {
        const xa = pass ? rx0 : 0, xb = pass ? LW : lx1, wave = pass ? waveR : waveL;
        for (let x = xa; x < xb; x++) {
          const dens = pass ? (x > r ? 1 : 1 - (r - x) / G) : (x < l ? 1 : 1 - (x - l) / G);
          const bi = row + (x & 3);
          if (dens <= BAYER[bi]) continue;
          const c = wave > BAYER[15 - bi] ? RGB.orta : RGB.gece;
          const i = (y * LW + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
      }
    }
    fogX.putImageData(fogId, 0, 0);
  }
  lx.drawImage(fogC, 0, 0);
}
function drawWorld(g) {
  const gol = golde(g);
  lx.drawImage(bgs[+gol], 0, 0);
  if (g) {
    if (gol) golKenar(g); else drawFog(g);
    for (const f of app.fx) { lx.fillStyle = f.c; lx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
    // vuruş izi (yay)
    for (const gh of app.ghosts) {
      const f = g.f[gh.side], x = px(f.x), k = 1 - gh.t / 0.2;
      lx.globalAlpha = k; lx.fillStyle = PAL.kemik;
      const r = f.w.id === 'mizrak' ? 46 : f.w.id === 'kilic' ? 30 : 34;
      for (let a = POSE.raised + 0.6; a < POSE.strike + 0.1; a += 0.05) { lx.fillRect(Math.round(x + f.dir * (5 + Math.cos(a) * r)), Math.round(GROUND - 30 + Math.sin(a) * r), 1, 1); }
      lx.globalAlpha = 1;
    }
    g.f.forEach(f => drawFighter(f, g));
    g.f.forEach(drawAxe);
  }
}

// ------------------------------------------------------------------ çizim: arayüz (yüksek çözünürlük)
function text(s, x, y, size, col, align) { ctx.font = font(size); ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PAL.gece; ctx.fillText(s, x + 3, y + 3); ctx.fillStyle = col; ctx.fillText(s, x, y); }
function axeIcon(x, y, on, col) {
  ctx.fillStyle = on ? col : 'rgba(232,225,207,0.18)';
  ctx.fillRect(x + 6, y - 4, 4, 32);
  ctx.beginPath(); ctx.moveTo(x + 10, y - 1); ctx.lineTo(x + 22, y - 7); ctx.quadraticCurveTo(x + 17, y + 5, x + 22, y + 17); ctx.lineTo(x + 10, y + 11); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 6, y + 1); ctx.lineTo(x, y + 4); ctx.lineTo(x + 6, y + 8); ctx.fill();
}
function drawHud(g) {
  const n0 = name(0), n1 = name(1);
  text(n0, 40, 46, 26, PAL.kemik, 'left');
  text(n1, W - 40, 46, 26, PAL.kemik, 'right');
  text(g.f[0].axe ? 'el boş' : g.f[0].w.ad, 40, 118, 18, g.f[0].axe ? PAL.kan : PAL.kemikSoluk, 'left');
  text(g.f[1].axe ? 'el boş' : g.f[1].w.ad, W - 40, 118, 18, g.f[1].axe ? PAL.kan : PAL.kemikSoluk, 'right');
  for (let i = 0; i < C.roundsToWin; i++) { axeIcon(40 + i * 30, 70, i < g.f[0].score, PAL.kemik); axeIcon(W - 58 - i * 30, 70, i < g.f[1].score, PAL.kan); }
  if (app.mode === 'seri') text(`SERİ ${app.streak} · rakip ${['kolay', 'normal', 'zor'][app.skill]}`, 640, 46, 20, PAL.kemikSoluk);
  else if (app.mode !== 'iki' && app.mode !== 'izle') text(['KOLAY', 'NORMAL', 'ZOR'][app.skill], 640, 46, 18, PAL.kemikSoluk);
  if (app.mode === 'izle') text('İZLE · herhangi bir tuş: menü', 640, H - 40, 18, PAL.kemikSoluk);
  else if (g.round === 1 && g.rt < 8 && g.phase === 'duel') {
    if (app.mode === 'iki') { text('1P: A/D yürü · W ileri adım · S geri adım · F vur · Q fırlat', 330, H - 40, 17, PAL.kemikSoluk); text('2P: ←/→ yürü · ↑ ileri · ↓ geri · Enter vur · K fırlat', 950, H - 40, 17, PAL.kemikSoluk); }
    else text('A/D ya da ←/→ yürü · W/↑ ileri adım · S/↓ geri adım · F/Boşluk vur · Q fırlat', 640, H - 40, 18, PAL.kemikSoluk);
  }
  if (app.reason && g.phase === 'end') text(app.reason, 640, g.state === 'over' ? 640 : 610, 24, PAL.kemik);
  if (app.banner && g.state !== 'over') { const b = app.banner, a = Math.min(1, b.t * 8, (b.dur - b.t) * 4); ctx.globalAlpha = Math.max(0, a); text(b.s, 640, 170, 52, b.col); ctx.globalAlpha = 1; }
}
function panel(x, y, w, h) { ctx.fillStyle = 'rgba(13,20,36,0.9)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = PAL.kemik; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); ctx.strokeStyle = PAL.orta; ctx.lineWidth = 2; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20); }
function drawEnd(g) {
  const k = Math.min(1, app.endT * 3); ctx.globalAlpha = k;
  panel(340, 180, 600, 420);
  const w = g.winner;
  let title = `${name(w)} KAZANDI`;
  if (app.mode === 'tek' || app.mode === 'seri') title = w === 0 ? 'BALTA SENİN' : 'YENİLDİN';
  text(title, 640, 240, 48, w === 0 ? PAL.kemik : PAL.kan);
  text(`${g.f[0].score} — ${g.f[1].score}`, 640, 300, 40, PAL.kemik);
  const s0 = g.f[0].stats, s1 = g.f[1].stats;
  const rows = [['vuruş', s0.swings, s1.swings], ['ıskalama', s0.whiffs, s1.whiffs], ['karşı atak', s0.counters, s1.counters], ['geri adım', s0.backsteps, s1.backsteps], ['fırlatma', s0.throws, s1.throws], ['düşme', s0.falls, s1.falls]];
  rows.forEach((r, i) => { const y = 344 + i * 28; text(String(r[1]), 470, y, 20, PAL.kemik); text(r[0], 640, y, 18, PAL.kemikSoluk); text(String(r[2]), 810, y, 20, PAL.kan); });
  if (app.mode === 'seri') text(w === 0 ? `Seri: ${app.streak + 1} · sıradaki rakip güçlenir` : `Seri bitti: ${app.streak} · en iyi ${save.seriEnIyi}`, 640, 512, 18, PAL.kemikSoluk);
  const cont = app.mode === 'seri' ? (w === 0 ? 'Sıradaki (Enter)' : 'Baştan (Enter)') : 'Rövanş (Enter)';
  ctx.strokeStyle = PAL.kemik; ctx.lineWidth = 3; ctx.strokeRect(420, 538, 220, 44); text(cont, 530, 560, 20, PAL.kemik);
  ctx.strokeStyle = PAL.kemikSoluk; ctx.strokeRect(640, 538, 220, 44); text('Menü (Esc)', 750, 560, 20, PAL.kemikSoluk);
  ctx.globalAlpha = 1;
}
function drawMenu() {
  ctx.fillStyle = 'rgba(13,20,36,0.62)'; ctx.fillRect(0, 0, W, H);
  text('TEK BALTA', 640, 150, 96, PAL.kemik);
  ctx.fillStyle = PAL.kan; ctx.fillRect(470, 205, 340, 6);
  text('Bir vuruş. Savuşturma yok. Yalnız mesafe ve zamanlama.', 640, 240, 20, PAL.kemikSoluk);
  MENU.forEach((m, i) => { const { x, y } = menuYer(i), sel = i === app.sel; if (Ortak.dok) { ctx.strokeStyle = sel ? PAL.kan : 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.strokeRect(x - 215, y - 26, 430, 52); } else if (sel) { ctx.fillStyle = PAL.kan; ctx.fillRect(420, y - 3, 14, 8); } text(m.label(), x, y, sel ? 30 : 26, sel ? PAL.kemik : PAL.kemikSoluk); });
  const dd = MENU[app.sel].desc, d = typeof dd === 'function' ? dd() : dd; if (d) text(d, Ortak.dok ? 880 : 640, Ortak.dok ? 610 : MY0 + MENU.length * MSTEP + 6, 18, PAL.kemikSoluk);
  text('↑/↓ + Enter ya da fare · iki kişi aynı klavyede', 640, H - 30, 16, PAL.kemikSoluk);
}
function drawHelp() {
  ctx.fillStyle = 'rgba(13,20,36,0.8)'; ctx.fillRect(0, 0, W, H);
  panel(140, 50, 1000, 620);
  text('NASIL OYNANIR', 640, 100, 40, PAL.kemik);
  const L = [
    ['Tek vuruş', 'Balta değen ölür. 5 balta alan düelloyu kazanır.'],
    ['Kaldırış', 'Balta önce kalkar (kırmızı yanıp söner), sonra iner. Iskalayan uzun süre açık.'],
    ['Mesafe', 'Menzilin derininden vuruş kaçırılmaz; sınırdan vuruşa geri adım yetişir.'],
    ['Geri adım', 'Ağır başlar: son anda değil, önceden at. Ayaktaki kırmızı çizgi = pencere.'],
    ['Karşı atak', 'Pencerede vurursan balta hızlı kalkar ve öne atılırsın.'],
    ['Köprü', 'Kenardan düşen kaybeder. 20 saniyeden sonra sis kenarlardan daralır.'],
    ['Donmuş Göl', 'Buz kaygan: bırakınca kayarsın, ters bas frenle. 15 sn sonra kenarlar kırılır.'],
    ['Çifte ölüm', 'İki vuruş aynı anda inerse tur yeniden oynanır.'],
    ['Fırlat', 'Silahın ipiyle uçar. Iskalarsa dönene dek elin boş. İleri adım altından geçer.'],
    ['Silahlar', 'Balta dengeli. Mızrak uzun ama yavaş, dibi kör. Kılıç kısa ama çabuk.'],
  ];
  L.forEach((r, i) => { text(r[0], 190, 148 + i * 39, 22, PAL.kan, 'left'); text(r[1], 345, 148 + i * 39, 18, PAL.kemik, 'left'); });
  text('1P: A/D yürü · W ileri adım · S geri adım · F/Boşluk vur · Q/G fırlat', 640, 549, 18, PAL.kemikSoluk);
  text('2P: ←/→ yürü · ↑ ileri adım · ↓ geri adım · Enter/L vur · K/Sağ Shift fırlat', 640, 578, 18, PAL.kemikSoluk);
  text('Kol: çubuk/yön · A vur · X/LB geri adım · Y/RB ileri adım · B fırlat       Esc: geri', 640, 610, 16, PAL.kemikSoluk);
}

function render() {
  const inGame = app.screen === 'oyun';
  const g = inGame ? app.game : app.menuGame;
  drawWorld(g);
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (app.shake > 0 && inGame) ctx.translate(Math.round((Math.random() - 0.5) * app.shake) * S, 0);
  ctx.drawImage(lo, 0, 0, W, H);
  ctx.restore();
  if (app.flash > 0) {             // tek karelik ters renk: vuruş anı
    ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  }
  if (!inGame) { if (app.screen === 'menu') drawMenu(); else drawHelp(); }
  else {
    if (!params.has('temiz')) drawHud(app.game);       // ?temiz=1: tanıtım görseli için arayüzsüz
    if (app.paused) { panel(440, 260, 400, 200); text('DURAKLATILDI', 640, 310, 34, PAL.kemik); text(Ortak.dok ? '' : 'Enter: devam · M: menü', 640, 380, 20, PAL.kemikSoluk); if (Ortak.dok) { ctx.lineWidth = 3; ctx.strokeStyle = PAL.kemik; ctx.strokeRect(460, 358, 170, 70); text('Devam', 545, 394, 24, PAL.kemik); ctx.strokeStyle = PAL.kemikSoluk; ctx.strokeRect(650, 358, 170, 70); text('Menü', 735, 394, 24, PAL.kemikSoluk); } }
    if (app.game.state === 'over') drawEnd(app.game);
  }
  if (params.has('fps')) text(app.fps.toFixed(0) + ' fps', W - 70, H - 24, 14, PAL.kemikSoluk);
}

// ------------------------------------------------------------------ döngü ve ölçüm
const OLC = params.has('olc'); const olc = { ms: [], dt: [], t: 0 };
function olcKare(ms, dt) {
  olc.t += dt; if (olc.t < 2) return;
  if (olc.t < 12) { olc.ms.push(ms); olc.dt.push(dt); return; }
  if (olc.done) return; olc.done = true;
  const a = olc.ms.slice().sort((x, y) => x - y), ort = a.reduce((x, y) => x + y, 0) / a.length, fps = olc.dt.length / olc.dt.reduce((x, y) => x + y, 0);
  document.title = `OLC kare=${a.length} is_ort_ms=${ort.toFixed(2)} is_p99_ms=${a[Math.floor(a.length * 0.99)].toFixed(2)} fps=${fps.toFixed(1)}`;
}
let last = performance.now(), acc = 0, fT = 0, fN = 0;
function frame(now) {
  let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1;
  fT += dt; fN++; if (fT >= 0.5) { app.fps = fN / fT; fT = 0; fN = 0; }
  acc = window.Dokunmatik.dik ? 0 : acc + dt; const t0 = performance.now(); let n = 0;
  while (acc >= 1 / 60 && n < 6) { if (!window.__dondur) update(1 / 60); acc -= 1 / 60; n++; }
  render();
  if (OLC) olcKare(performance.now() - t0, dt);
  requestAnimationFrame(frame);
}
// ?mod=tek|iki|seri|izle, ?demo=1 (iki bot), ?tohum=N, ?ileri=sn, ?sahne=yardim|son, ?olc=1, ?fps=1
window.__tb = { app, B, newGame };
if (params.has('mod') || params.has('demo')) {
  newGame(params.get('mod') || 'izle', Number(params.get('tohum') || 7));
  if (params.has('demo')) app.game.bots = [new B.Bot(app.game, 0, 2), new B.Bot(app.game, 1, 1)];
}
if (params.get('sahne') === 'yardim') app.screen = 'yardim';
if (params.has('ileri')) { const n = Math.round(Number(params.get('ileri')) * 60); for (let i = 0; i < n; i++) update(1 / 60); }
if (params.has('bekle') && app.game) {         // ?bekle=kaldir|olum|pencere: o ana kadar ilerle (ekran görüntüsü için)
  const w = params.get('bekle'), G = () => app.game;
  const cond = { kaldir: () => G().f.some(f => f.st === 'kaldir' && f.t > 0.2), olum: () => G().f.some(f => f.st === 'olu' && f.t > 0.3), pencere: () => G().f.some(f => f.win > 0 && f.win < 0.3) }[w];
  for (let i = 0; cond && i < 60 * 90 && !cond(); i++) update(1 / 60);
  window.__dondur = true;
}
if (params.get('sahne') === 'son' && app.game) { app.game.bots = [new B.Bot(app.game, 0, 2), new B.Bot(app.game, 1, 1)]; while (app.game.state === 'play') { app.game.step(1 / 60); } app.game.drain(); app.endT = 2; app.count = 0; app.banner = null; }
// Telefon tuşları: yalnız oyun sırasında.
window.Dokunmatik({
  cubuk: ['KeyA', 'KeyD', 'KeyW', 'KeyS'],
  esikY: 0.6,   // yatay yürürken yanlışlıkla adım/eğilme olmasın
  duzen: () => {
    const g = app.game;
    if (app.screen !== 'oyun' || !g || app.mode === 'izle' || g.state === 'over' || app.paused) return null;   // duraklatınca düğmeler panelin içinde
    return [{ ad: 'Vur', tus: 'KeyF' }, { ad: 'Fırlat', tus: 'KeyQ' }];
  },
});
// dil, ses seviyesi, paylaşma
Ortak.kur({ adres: 'https://furkiozknn.github.io/tek-balta/', kaynak: ['Abstraction · FREE Music Loop Bundle · tallbeard.itch.io · CC0', 'Polar_34 · Ambient + Material Sound Effects · polar-34.itch.io · CC0'], menude: () => app.screen === 'menu' || (app.screen === 'oyun' && app.paused), ust: () => app.screen === 'oyun' ? cv.getBoundingClientRect().height * 0.18 : 0,
  paylas: () => app.screen !== 'oyun' || !app.game || app.game.state !== 'over' || app.mode === 'izle' ? '' : app.mode === 'seri' && app.game.f[0].score > app.game.f[1].score ? `Tek Balta'da üst üste ${app.streak + 1} rakip yendim. Serimi kırabilir misin?` : `Tek Balta'da düelloyu ${app.game.f[0].score} – ${app.game.f[1].score} bitirdim. Karşıma çıkar mısın?` });
requestAnimationFrame(frame);
})();
