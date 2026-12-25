// Tek Balta — görünüm, ses, girdi. Mantık mantik.js içinde (BD).
'use strict';
(function () {
const B = window.BD, C = B.C;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const W = 1280, H = 720, LW = 320, LH = 180, S = 4;     // dünya 320x180'de çizilir, 4 kat büyütülür
const lo = document.createElement('canvas'); lo.width = LW; lo.height = LH;
let lx = lo.getContext('2d');                          // ara sahne aynı çizimi uzun bir tuvale yapar

// ------------------------------------------------------------------ palet (tek yer): iki ton + ara dither + tek vurgu
const PAL = { gece: '#0d1424', orta: '#3a4a6b', kemik: '#e8e1cf', kan: '#e4572e', kemikSoluk: '#a9a596' };
const RGB = { gece: [13, 20, 36], orta: [58, 74, 107], kemik: [232, 225, 207], kan: [228, 87, 46] };
// marketten takılan görünüm: palet yerinde değişir, atkı ve başlık 1. oyuncunundur
const PAL0 = Object.assign({}, PAL); let atkiRenk = '', baslik = '';
function paletKur(p) { Object.assign(PAL, PAL0, p); for (const k of ['gece', 'orta', 'kemik', 'kan']) [0, 1, 2].forEach(i => { RGB[k][i] = parseInt(PAL[k].substr(1 + i * 2, 2), 16); }); [0, 1].forEach(i => { bgs[i] = bgCiz(i); }); for (const k in katman) delete katman[k]; fogKey = ''; }
const FONT = '"Consolas", "Lucida Console", "Courier New", monospace';
const font = (s) => `bold ${s}px ${FONT}`;

const kis = (v, a, b) => Math.max(a, Math.min(b, v));
let genis = false;                                      // ara sahnede tuval pencereyi doldurur, dik telefonda da
let tam = false, EW = W, EH = H, EK = 1, UB = 1, pay = { u: 0, s: 0, a: 0, l: 0 };   // parmakla oynanırken de doldurur: ölçüler CSS pikseli, UB tablette yazı büyütme, EK tampon oranı, pay çentik ve hareket çubuğu payı
const payOlc = document.createElement('div'); payOlc.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(payOlc);
function fit() {
  tam = Ortak.dok; UB = kis(Math.min(innerWidth, innerHeight) / 560, 1, 1.4); EW = innerWidth / UB; EH = innerHeight / UB; const c = getComputedStyle(payOlc), p = k => (parseFloat(c[k]) || 0) / UB; pay = { u: p('paddingTop'), s: p('paddingRight'), a: p('paddingBottom'), l: p('paddingLeft') };
  if (genis) { const k = W / Math.max(innerWidth, innerHeight); cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; return; }
  if (tam) { EK = Math.min((devicePixelRatio || 1) * UB, 2 * UB, Math.sqrt(1.5e6 / (EW * EH))); const w = Math.round(EW * EK), h = Math.round(EH * EK); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; return; }
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const s = Math.min(window.innerWidth / W, window.innerHeight / H); cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', () => { const dik = EH > EW; fit(); if (tam && dik !== EH > EW) duraklat(); }); fit();
const params = new URLSearchParams(location.search);

// ------------------------------------------------------------------ kayıt
const SAVE_KEY = 'tekbalta_v1';
const save = (() => { const d = { zorluk: 0, ses: true, muzik: true, seriEnIyi: 0, oynanan: 0, galibiyet: 0, silah: 0, silah2: 0, arena: 0 }; try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); if (j && typeof j === 'object') Object.assign(d, j); } catch (e) { } d.zorluk = [0, 1, 2].includes(d.zorluk) ? d.zorluk : 1; d.arena = [0, 1, 2].includes(d.arena) ? d.arena : 0; d.silah = [0, 1, 2].includes(d.silah) ? d.silah : 0; d.silah2 = [0, 1, 2, 3].includes(d.silah2) ? d.silah2 : 0; return d; })();
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }

// ------------------------------------------------------------------ ses
const Audio = (() => {
  let ac = null, master = null, nb = null, wind = null, mus = null;
  const askida = () => { if (ac && !document.hidden) (save.ses ? ac.resume() : ac.suspend()).catch(() => { }); };   // ses kapalıyken başka uygulamanın müziği sürer
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = save.ses ? 0.5 : 0; master.connect(Ortak.ses(ac)); if (!save.ses) askida();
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
      // savurma, isabet, çarpma, adım, buz ve gıcırtı kayıtları
      for (const k of ['savur1', 'savur2', 'savur3', 'isabet1', 'isabet2', 'carpis1', 'carpis2', 'adim1', 'adim2', 'adim3', 'kar1', 'kar2', 'kar3', 'buz1', 'buz2', 'buz3', 'gicir1', 'gicir2', 'gicir3']) kay(k, b => { kayit[k] = b; });
      // müzik: Abstraction (CC0), bkz. muzik/KAYNAK.txt; dosya açılamazsa oyun yalnız rüzgârla sürer
      mus = ac.createGain(); mus.gain.value = save.muzik ? 0.3 : 0; mus.connect(master);
      fetch('muzik/sis.ogg').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { const m = ac.createBufferSource(); m.buffer = b; m.loop = true; m.connect(mus); m.start(); window.__muzik = b.duration; }).catch(() => { });
    } catch (e) { ac = null; }
  }
  let tahta = null, gicirT = 0; const kayit = {};
  function cal(ad, n, v, hiz) {   // ad1..adn kayıtlarından biri; yoksa false, üretilen ses çalar
    const b = ac && kayit[ad + (1 + (Math.random() * n | 0))]; if (!b) return false; if (!save.ses) return true;   // ses askıdayken efektler birikmesin
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = hiz * (0.93 + Math.random() * 0.14); g.gain.value = v; s.connect(g); g.connect(master); s.start(); return true;
  }
  function vur(v, hiz) { if (!ac || !tahta || !save.ses) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tahta; s.playbackRate.value = hiz * (0.92 + Math.random() * 0.16); g.gain.value = v; s.connect(g); g.connect(master); s.start(); }
  function apply() { if (master) master.gain.value = save.ses ? 0.5 : 0; if (mus) mus.gain.value = save.muzik ? 0.3 : 0; askida(); }
  function noise(dur, f, q, vol, type) { if (!ac || !save.ses) return; const s = ac.createBufferSource(); s.buffer = nb; const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); const t = ac.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  function tone(f0, f1, dur, vol, type, delay) { if (!ac || !save.ses) return; const o = ac.createOscillator(); o.type = type || 'sine'; const g = ac.createGain(); const t = ac.currentTime + (delay || 0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
  return {
    init, apply, durum: () => ac ? ac.state : '',
    windup(fast) { tone(fast ? 500 : 220, fast ? 1400 : 700, fast ? 0.15 : 0.26, 0.06, 'sawtooth'); noise(fast ? 0.15 : 0.25, 1800, 2, 0.06); },
    strike() { noise(0.14, 2600, 0.8, cal('savur', 3, 0.6, 1.05) ? 0.07 : 0.22, 'highpass'); },
    whiff() { noise(0.2, 700, 0.7, 0.1); tone(160, 90, 0.12, 0.08, 'triangle'); },
    kill() { tone(90, 30, 0.5, 0.5, 'sine'); noise(0.35, 500, 0.6, cal('isabet', 2, 0.8, 0.9) ? 0.25 : 0.4, 'lowpass'); tone(1200, 300, 0.2, 0.08, 'square'); },
    back(buz) { noise(0.12, 400, 1, cal(buz ? 'kar' : 'adim', 3, 0.5, 1) ? 0.05 : 0.12, 'lowpass'); },
    dash(buz) { noise(0.1, 900, 1, cal(buz ? 'kar' : 'adim', 3, 0.6, 1.1) ? 0.05 : 0.12); },
    step(buz) { tone(70, 50, 0.05, 0.08, 'triangle'); if (!cal(buz ? 'kar' : 'adim', 3, 0.45, 0.9)) vur(0.12, 0.7); },
    gicir() { if (!ac || ac.currentTime < gicirT) return; if (gicirT) cal('gicir', 3, 0.16, 0.85); gicirT = ac.currentTime + 6 + Math.random() * 9; },   // köprü ara ara gıcırdar
    window() { tone(900, 1300, 0.08, 0.06, 'triangle'); },
    fall() { tone(600, 60, 0.9, 0.2, 'triangle'); noise(0.6, 300, 0.5, 0.15, 'lowpass'); },
    su() { noise(0.5, 700, 0.5, 0.35, 'lowpass'); noise(0.25, 2200, 0.8, 0.12); tone(300, 70, 0.35, 0.12, 'sine'); },
    catir() { if (cal('buz', 3, 1, 0.8)) { noise(0.4, 1400, 1.5, 0.08); tone(120, 40, 0.3, 0.2, 'sine'); return; } for (let i = 0; i < 4; i++) tone(1500 - i * 260, 300, 0.07, 0.1, 'square', i * 0.07); noise(0.4, 1400, 1.5, 0.18); },
    double() { tone(80, 30, 0.7, 0.45); noise(0.5, 300, 0.6, 0.4, 'lowpass'); },
    gong(hi) { tone(hi ? 330 : 220, hi ? 320 : 215, 1.2, 0.18, 'sine'); tone(hi ? 660 : 440, hi ? 650 : 430, 0.8, 0.06, 'sine'); },
    drum() { tone(70, 45, 0.18, 0.25, 'sine'); },
    ui() { tone(600, 800, 0.05, 0.07, 'square'); },
    win() { [220, 277, 330, 440].forEach((f, i) => tone(f, f, 0.5, 0.14, 'triangle', i * 0.15)); },
    aim() { tone(180, 420, 0.4, 0.07, 'sawtooth'); },
    throw() { cal('savur', 3, 0.4, 0.8); for (let i = 0; i < 4; i++) tone(520 - i * 40, 260, 0.09, 0.07, 'triangle', i * 0.1); noise(0.3, 1500, 1, 0.14); },
    catch() { vur(0.5, 1.1); tone(240, 160, 0.08, 0.14, 'square'); noise(0.06, 900, 1, 0.12); },
    clash() { if (cal('carpis', 2, 0.6, 1)) { tone(2600, 2100, 0.25, 0.04, 'sine'); return; } tone(1800, 1200, 0.35, 0.12, 'square'); tone(2600, 2100, 0.25, 0.07, 'sine'); },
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
    if (x < 0 || y < 0 || x >= id.width || y >= id.height) continue;
    const k = kf(x, y);
    if (k < 0) continue;
    const c = k > BAYER[(y & 3) * 4 + (x & 3)] ? cb : ca;
    const i = (y * id.width + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}

// ------------------------------------------------------------------ sahne ölçüsü
const GROUND = 132;                                   // köprü üst yüzü (düşük çözünürlük y)
const X0 = 20;                                         // sahne birimi 0 -> piksel
const px = x => X0 + x * 0.5;

// zemin: arena başına bir kez çizilir (0 köprü, 1 donmuş göl)
const bgCiz = gol => {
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
  kopruCiz(b);
  // uçurum kenarı kayalar
  b.fillStyle = PAL.orta; b.fillRect(0, GROUND + 2, px(0) - 2, LH); b.fillRect(px(B.STAGE) + 2, GROUND + 2, LW, LH);
  b.fillStyle = PAL.kemikSoluk; b.fillRect(0, GROUND + 1, px(0) - 2, 1); b.fillRect(px(B.STAGE) + 2, GROUND + 1, LW, 1);
  return bg;
};
const bgs = [0, 1].map(bgCiz);
// ekran kartı bağlantısı kopunca (telefonda oyun arkada beklerken olabilir) önceden çizilmiş katmanlar silinir: yeniden çiz
cv.addEventListener('contextrestored', () => setTimeout(() => { [0, 1].forEach(i => { bgs[i] = bgCiz(i); }); for (const k in katman) delete katman[k]; fogKey = ''; }));
// köprü: tahtalar ve iki uçta direk
function kopruCiz(b) {
  b.fillStyle = PAL.kemikSoluk; b.fillRect(px(0) - 2, GROUND, px(B.STAGE) - px(0) + 4, 2);
  b.fillStyle = PAL.orta; b.fillRect(px(0) - 2, GROUND + 2, px(B.STAGE) - px(0) + 4, 3);
  b.fillStyle = PAL.gece; for (let x = px(0); x < px(B.STAGE); x += 7) b.fillRect(x, GROUND + 2, 1, 3);
  // halat korkuluk
  b.fillStyle = PAL.orta;
  for (let x = px(0); x <= px(B.STAGE); x++) { const t = (x - px(0)) / (px(B.STAGE) - px(0)); b.fillRect(x, GROUND - 16 + Math.round(Math.sin(t * Math.PI) * 5), 1, 1); }
  for (const x of [px(0) - 2, px(B.STAGE) + 1]) { b.fillStyle = PAL.kemikSoluk; b.fillRect(x, GROUND - 20, 2, 26); }
  for (let x = px(0) + 35; x < px(B.STAGE); x += 35) { b.fillStyle = PAL.orta; b.fillRect(x, GROUND - 13 + Math.round(Math.sin((x - px(0)) / (px(B.STAGE) - px(0)) * Math.PI) * 5), 1, 13 - Math.round(Math.sin((x - px(0)) / (px(B.STAGE) - px(0)) * Math.PI) * 5)); }
}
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
  { id: 'tek', label: () => 'Tek oyuncu', desc: 'bilgisayara karşı, 5 kez vuran kazanır' },
  { id: 'iki', label: () => 'İki kişi', desc: 'aynı klavyede 1\'e 1' },
  { id: 'seri', label: () => 'Seri', desc: 'her galibiyette rakip güçlenir · en iyi seri: ' + save.seriEnIyi },
  { id: 'izle', label: () => 'İzle', desc: 'iki bot düello eder' },
  { id: 'market', label: () => 'Market: ' + save.demir + ' demir', desc: 'silah ustalığı, düello çantası, atkı ve palet · kısayol B' },
  { id: 'silah', label: () => 'Silahın: ' + B.WEAPONS[save.silah].ad, desc: () => WDESC[save.silah] },
  { id: 'silah2', label: () => 'Rakip / 2P silahı: ' + (save.silah2 ? B.WEAPONS[save.silah2 - 1].ad : 'Rastgele'), desc: () => save.silah2 ? WDESC[save.silah2 - 1] : 'her maç başka silah (Kolay rakip hep balta)' },
  { id: 'arena', label: () => 'Arena: ' + (save.arena ? B.ARENAS[save.arena - 1].ad : 'Sırayla'), desc: () => ['her maçta köprü ve göl değişir', 'uçurumun üstünde dar geçit', 'buz kaygan: durunca kayarsın, kenarlar kırılır'][save.arena] },
  { id: 'zorluk', label: () => 'Zorluk: ' + ['Kolay', 'Normal', 'Zor'][save.zorluk], desc: () => ['dalgın rakip · kenardan düşmezsin', 'dikkatli rakip', 'okuyan rakip · yem olmaz'][save.zorluk] },
  { id: 'ses', label: () => 'Ses: ' + (save.ses ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'muzik', label: () => 'Müzik: ' + (save.muzik ? 'Açık' : 'Kapalı'), desc: '' },
  { id: 'yardim', label: () => 'Nasıl oynanır', desc: '' },
  { id: 'hikaye', label: () => 'Hikâye', desc: 'açılış sahnesini yeniden izle' },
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
  app.game = new B.Game({ seed, ctrl, weapons, arena: arenaSec(mode), skill: mode === 'izle' ? [1, 2] : [1, sk], ek: donanim(mode), guard: [(mode === 'tek' || mode === 'seri') && sk === 0, false] });   // Kolay: korkuluk
  if (golde(app.game) && app.game.f[0].civi) Market.kullan('civi');
  app.skill = sk; app.karsi = 0; app.odul = null;
  app.screen = 'oyun'; app.paused = false; app.slow = 0; app.flash = 0; app.fx = []; app.reason = app.ders = app.ip = ''; app.endT = 0; app.ghosts = [];
  app.count = 1.1; app.sayim = false; app.lastRound = 0; pressed.clear();          // menüyü açan tuş ilk vuruş sayılmasın
  if (mode !== 'seri') app.streak = 0;
}

// ------------------------------------------------------------------ market: düellodan demir, zorlu galibiyetten rün. Donanım yalnız bota karşı.
function donanim(mode) {
  if (mode !== 'tek' && mode !== 'seri') return null; const n = Market.sahip, h = id => Market.hazir(id) ? 1 : 0;
  return [{ menzil: n('menzil') * 4, denge: n('denge') * 0.07, ayak: n('ayak') * 0.04, nazar: h('nazar'), halat: h('halat'), civi: h('civi') }, null];
}
function odulVer(kazandi) {
  const f = app.game.f, st = f[0].stats, sk = app.skill, d = Math.max(5, st.kills * 3 + (st.throwKills + app.karsi) * 2 + (kazandi ? [8, 14, 22][sk] : 0));   // yenilen de eli boş dönmez
  const rn = kazandi ? sk + (f[1].score === 0 ? 1 : 0) + (app.mode === 'seri' && (app.streak + 1) % 3 === 0 ? 1 : 0) : 0;
  save.demir += d; save.un += d; save.run += rn; if (kazandi && sk === 2) save.zorGal = (save.zorGal || 0) + 1; app.odul = { d, r: rn };
}
if (!Number.isFinite(save.demir)) { save.demir = save.un = Math.min(400, save.galibiyet * 20 + Math.max(0, save.oynanan - save.galibiyet) * 6) || 0; save.run = Math.min(6, Math.floor(save.galibiyet / 3)) || 0; }   // eski kayıt: oynanan düellolar sayılır
save.market = Market.kayit(save.market);
let paletId = '';
function gorunumKur() { const a = Market.takili('atki'), b = Market.takili('baslik'), p = Market.takili('palet'); atkiRenk = a ? a.renk : ''; baslik = b ? b.id : ''; if ((p ? p.id : '') !== paletId) { paletId = p ? p.id : ''; paletKur(p ? p.pal : null); } }
const palRenk = p => `linear-gradient(90deg,${p.gece} 35%,${p.orta} 35% 60%,${p.kemik} 60% 85%,${p.kan} 85%)`;
const PALET = { buz: { gece: '#071a24', orta: '#2b6578', kemik: '#e6fbff', kan: '#ff5d73', kemikSoluk: '#9fbcc4' }, orman: { gece: '#0e1a12', orta: '#3c6146', kemik: '#eef0cf', kan: '#ff8a3c', kemikSoluk: '#a9b08e' }, kanay: { gece: '#1a0a10', orta: '#6b2a38', kemik: '#f3dcc6', kan: '#ffb02e', kemikSoluk: '#b89a90' } };
Market.kur({
  adim: 40, seviyeAd: ['Savaşçı ünü', 'Warrior fame'], paralar: [{ id: 'demir', ad: ['demir', 'iron'], renk: '#a9b6cc', gorsel: 'market/p-demir.webp' }, { id: 'run', ad: ['rün', 'runes'], renk: '#e4572e', gorsel: 'market/p-run.webp' }],
  renk: { perde: 'rgba(7,11,20,.8)', zemin: '#0d1424', kart: 'rgba(58,74,107,.28)', cizgi: 'rgba(232,225,207,.24)', metin: '#e8e1cf', vurgu: '#e8e1cf', vurguYazi: '#0d1424', uyari: '#ff9a78' },
  gruplar: [{ id: 'usta', ad: ['Silah ustalığı', 'Weapon mastery'], not: ['Kalıcıdır, yalnız bota karşı çalışır.', 'Permanent, only against the bot.'] }, { id: 'canta', ad: ['Düello çantası', 'Duel kit'], not: ['Düello başına her birinden en çok bir tane, yalnız bota karşı.', 'At most one of each per duel, only against the bot.'] }, { id: 'atki', ad: ['Atkılar', 'Scarves'] }, { id: 'baslik', ad: ['Başlıklar', 'Headgear'] }, { id: 'palet', ad: ['Gece renkleri', 'Night colours'] }],
  nasil: ['Her can 3 demir, karşı atak ve fırlatmayla alınan can 2 fazlasını verir; galibiyet 8, 14 ya da 22 demir ekler. Yenilen de en az 5 demir alır. Rün Normal ve Zor galibiyetten, 5-0 biten düellodan ve serideki her üçüncü galibiyetten gelir. Demir ve rün gerçek para değildir.', 'Each kill gives 3 iron, counter and throw kills 2 more; a win adds 8, 14 or 22. Even a loss pays at least 5. Runes come from Normal and Hard wins, 5-0 duels and every third win in a streak. Iron and runes are not real money.'],
  urunler: [
    { id: 'menzil', grup: 'usta', kd: 'n', tur: 'kademe', ikon: 'balta', ad: ['Uzun sap', 'Longer shaft'], acik: ['Her kademe silahının menzilini biraz uzatır.', 'Each tier gives your weapon a little more reach.'], fiyat: [{ demir: 30 }, { demir: 90 }, { demir: 200 }], sv: [1, 4, 7] },
    { id: 'denge', grup: 'usta', kd: 'n', tur: 'kademe', ikon: 'tas', ad: ['Denge taşı', 'Balance stone'], acik: ['Iskaladıktan sonra her kademede %7 daha çabuk toparlanırsın.', 'You recover 7% faster per tier after a miss.'], fiyat: [{ demir: 40 }, { demir: 110 }, { demir: 240 }], sv: [2, 5, 8] },
    { id: 'ayak', grup: 'usta', kd: 'n', tur: 'kademe', ikon: 'simsek', ad: ['Çevik ayak', 'Quick feet'], acik: ['Yürüyüşün her kademede %4 hızlanır.', 'You walk 4% faster per tier.'], fiyat: [{ demir: 50 }, { demir: 130 }, { demir: 260 }], sv: [3, 6, 9] },
    { id: 'halat', grup: 'canta', tur: 'stok', max: 3, ikon: 'miknatis', ad: ['Can halatı', 'Lifeline'], acik: ['Köprüden ya da buzdan düşecekken bir kez tutunursun.', 'Saves you once when you would fall off the bridge or the ice.'], fiyat: [{ demir: 45 }], sv: [2] },
    { id: 'civi', grup: 'canta', tur: 'stok', max: 3, ikon: 'yildiz', ad: ['Buz çivisi', 'Ice cleats'], acik: ['Donmuş Göl\'de çok daha az kayarsın. Köprüde harcanmaz.', 'You slide far less on the Frozen Lake. Not used up on the bridge.'], fiyat: [{ demir: 35 }], sv: [3] },
    { id: 'nazar', grup: 'canta', kd: 'n', tur: 'stok', max: 2, ikon: 'goz', ad: ['Nazarlık', 'Evil eye charm'], acik: ['Seni öldürecek ilk vuruşu boşa çıkarır, sonra kırılır.', 'Turns away the first deadly blow, then breaks.'], fiyat: [{ run: 2 }], sv: [4] },
    { id: 'atkiMavi', grup: 'atki', yer: 'atki', renk: '#4fb3ff', ad: ['Mavi atkı', 'Blue scarf'], acik: ['Soğuk havada serin duruş.', 'Cool in the cold.'], fiyat: [{ demir: 40 }], sv: [1] },
    { id: 'atkiYesil', grup: 'atki', kd: 'n', yer: 'atki', renk: '#8fe05a', ad: ['Yosun atkı', 'Moss scarf'], acik: ['Ormandan gelen yolcuya.', 'For the traveller from the woods.'], fiyat: [{ demir: 90 }], sv: [3] },
    { id: 'atkiAltin', grup: 'atki', kd: 'a', yer: 'atki', renk: '#ffd24a', ad: ['Altın atkı', 'Golden scarf'], acik: ['Uzaktan tanınmak isteyene.', 'For those who like to be recognised.'], fiyat: [{ demir: 180, run: 2 }], sv: [5] },
    { id: 'kurt', grup: 'baslik', kd: 'a', yer: 'baslik', ikon: 'alev', ad: ['Kurt başlığı', 'Wolf hood'], acik: ['Kulakları rüzgârda dimdik durur.', 'The ears stand up straight in the wind.'], fiyat: [{ demir: 160 }], sv: [5] },
    { id: 'tac', grup: 'baslik', kd: 'e', yer: 'baslik', ikon: 'kule', ad: ['Seri tacı', 'Streak crown'], acik: ['Yalnız üst üste kazananın başında durur.', 'Only stays on the head of a streak winner.'], fiyat: [{}], sv: [1], kosul: () => save.seriEnIyi >= 5 ? null : ['Seri kipinde üst üste 5 galibiyet gerekir', 'Needs 5 wins in a row in Streak mode'] },
    { id: 'buz', grup: 'palet', kd: 'n', yer: 'palet', pal: PALET.buz, renk: palRenk(PALET.buz), ad: ['Buz gecesi', 'Ice night'], acik: ['Köprü ve göl camgöbeğine döner.', 'The bridge and lake turn teal.'], fiyat: [{ demir: 90 }], sv: [3] },
    { id: 'orman', grup: 'palet', kd: 'a', yer: 'palet', pal: PALET.orman, renk: palRenk(PALET.orman), ad: ['Orman gecesi', 'Forest night'], acik: ['Çamların yeşili sise karışır.', 'Pine green blends into the fog.'], fiyat: [{ demir: 150 }], sv: [5] },
    { id: 'kanay', grup: 'palet', kd: 'e', yer: 'palet', pal: PALET.kanay, renk: palRenk(PALET.kanay), ad: ['Kan ayı', 'Blood moon'], acik: ['Zor rakibi yenenlerin göğü.', 'The sky of those who beat the Hard rival.'], fiyat: [{}], sv: [1], kosul: () => save.zorGal > 0 ? null : ['Önce Zor rakibi bir kez yen', 'Beat the Hard rival once first'] },
  ].map(u => ({ ...u, gorsel: 'market/' + u.id + '.webp' })),   // her ürünün oyunun kendi çizimiyle resmi
  kayit: () => save.market, kaydet: writeSave, xp: () => save.un, cuzdan: () => ({ demir: save.demir, run: save.run }), ode: f => { save.demir -= f.demir || 0; save.run -= f.run || 0; },
  ses: t => { Audio.init(); if (t === 'al') { Audio.catch(); Audio.window(); } else Audio.ui(); }, degisti: gorunumKur, acildi: () => { keys.clear(); pressed.clear(); }, kapandi: () => { pressed.clear(); cv.focus({ preventScroll: true }); },
});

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
function duraklat() { keys.clear(); if (app.screen === 'oyun' && app.game.state === 'play' && app.mode !== 'izle') app.paused = true; }
function surdur() { app.paused = false; pressed.clear(); if (app.count < 1.5) { app.count = 1.5; app.sayim = true; } }   // düelloya 3-2-1 sayarak dönülür
window.addEventListener('blur', duraklat); document.addEventListener('visibilitychange', () => { if (document.hidden) duraklat(); });
function toWorld(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
cv.addEventListener('mousedown', e => { Audio.init(); if (tam) return dokun(e.clientX / UB, e.clientY / UB); const [x, y] = toWorld(e); uiClick(x, y); });
cv.addEventListener('mousemove', e => { if (app.screen !== 'menu' || tam) return; const [x, y] = toWorld(e); const i = menuHit(x, y); if (i >= 0) app.sel = i; });

// menü: en üstte tek büyük "Oyna", altında dört sütun sakin düğme
const menuKutu = i => i ? { x: 220 + (i - 1) % 4 * 212, y: 384 + ((i - 1) >> 2) * 62, w: 204, h: 54 } : { x: 420, y: 276, w: 440, h: 86 };
function menuHit(x, y) { return MENU.findIndex((m, i) => { const p = menuKutu(i); return x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h; }); }
function menuGit(dx, dy) {            // sağ sol: yandaki, yukarı aşağı: bir sıra
  const n = MENU.length, i = app.sel; Audio.ui();
  app.sel = dx ? (i + dx + n) % n : dy > 0 ? (i ? (i + 4 < n ? i + 4 : 0) : 1) : i ? Math.max(0, i - 4) : n - 4;
}
function menuDo(i) {
  const m = MENU[i]; Audio.ui();
  if (['tek', 'iki', 'izle'].includes(m.id)) basla(() => newGame(m.id), m.id);
  else if (m.id === 'seri') basla(() => { app.streak = 0; newGame('seri', 0, 0); }, m.id);
  else if (m.id === 'market') Market.ac();
  else if (m.id === 'silah') { save.silah = (save.silah + 1) % 3; writeSave(); }
  else if (m.id === 'silah2') { save.silah2 = (save.silah2 + 1) % 4; writeSave(); }
  else if (m.id === 'arena') { save.arena = (save.arena + 1) % 3; writeSave(); }
  else if (m.id === 'zorluk') { save.zorluk = (save.zorluk + 1) % 3; writeSave(); }
  else if (m.id === 'ses') { save.ses = !save.ses; writeSave(); Audio.apply(); }
  else if (m.id === 'muzik') { save.muzik = !save.muzik; writeSave(); Audio.apply(); }
  else if (m.id === 'yardim') app.screen = 'yardim';
  else if (m.id === 'hikaye') girisSahnesi(() => { });
}
function uiKey(code) {
  if (app.screen === 'menu') {
    if (code === 'ArrowDown' || code === 'KeyS') menuGit(0, 1);
    else if (code === 'ArrowUp' || code === 'KeyW') menuGit(0, -1);
    else if (code === 'ArrowRight' || code === 'KeyD') menuGit(1, 0);
    else if (code === 'ArrowLeft' || code === 'KeyA') menuGit(-1, 0);
    else if (code === 'Enter' || code === 'Space' || code === 'KeyF') menuDo(app.sel);
    else if (code === 'KeyB') Market.ac();
  } else if (app.screen === 'yardim') { if (['Escape', 'Enter', 'Space', 'Backspace'].includes(code)) app.screen = 'menu'; }
  else if (app.screen === 'oyun') {
    const g = app.game;
    if (code === 'Escape' || code === 'KeyP') {
      if (g.state === 'over' || app.mode === 'izle') { app.screen = 'menu'; return; }
      if (app.paused) surdur(); else app.paused = true; Audio.ui(); return true;
    }
    if (app.paused) { if (code === 'KeyM') { app.screen = 'menu'; app.paused = false; } else if (code === 'Enter' || code === 'Space') surdur(); return true; }
    if (g.state === 'over' && app.endT > 1.0 && (code === 'Enter' || code === 'KeyR' || code === 'Space')) endContinue();
    else if (g.state === 'over' && app.endT > 1.0 && code === 'KeyB' && app.mode !== 'izle') Market.ac();
    else if (app.mode === 'izle' && !DEV) app.screen = 'menu';
  }
}
function uiClick(x, y) {
  if (app.screen === 'menu') { const i = menuHit(x, y); if (i >= 0) { app.sel = i; menuDo(i); } }
  else if (app.screen === 'yardim') app.screen = 'menu';
  else if (app.screen === 'oyun') {
    if (app.game.state === 'over' && app.endT > 1.0) { if (Math.abs(y - 560) < 26) { const i = Math.floor((x - 370) / 180); if (i === 0) endContinue(); else if (i === 1 && app.mode !== 'izle') Market.ac(); else if (i === 2) app.screen = 'menu'; } }
    else if (app.paused) surdur();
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
const tekli = () => app.mode === 'tek' || app.mode === 'seri';
// ölünce ne yapmalı: oyuncunun o anki durumuna göre tek cümle
const DERS = { toparla: 'Boşa salladın. Yaklaş, öyle vur.', kaldir: 'O senden önce kaldırdı. Geri adım at, ıskalasın.', yuru: 'Üstüne yürüdün. Silahı inerken yaklaşma.', adim: 'Üstüne atıldın. Önce onu ıskalat.', hazir: 'Silahı kalkınca geri adım at.', geri: 'Geri adımı daha erken at.', vur: 'O senden önce kaldırdı. Geri adım at, ıskalasın.', firlat: 'Fırlatmak yavaştır. Uzaktayken fırlat.' };
// ilk iki düelloda mesafe ipucu: uzakta "yaklaş", menzilde "vur"
function ipucu(dt) {
  const g = app.game, f = g.f[0], o = g.f[1]; app.ipT = (app.ipT || 0) - dt; if (app.ipT > 0) return;
  const s = app.mode !== 'tek' || DEV || save.oynanan >= 2 || g.phase !== 'duel' || f.axe || (f.st !== 'hazir' && f.st !== 'yuru') ? '' : g.gap() > f.w.reach + 6 ? 'YAKLAŞ' : g.gap() > f.w.reach - 6 || g.gap() < (f.w.min || 0) ? '' : 'VUR!';
  if (s !== app.ip) { app.ip = s; app.ipT = s ? 0.3 : 0; }
}
function handleEvents() {
  const g = app.game;
  for (const e of g.drain()) {
    const f = e.side !== undefined ? g.f[e.side] : null;
    switch (e.type) {
      case 'round': app.count = e.n > 1 && tekli() ? 0.55 : 1.1; app.reason = app.ders = ''; banner(`${e.n}. TUR`, PAL.kemik, 1.0); Audio.gong(false); siradaki = () => sonBalta(); break;
      case 'windup': Audio.windup(e.fast); if (e.fast) banner('KARŞI ATAK', PAL.kan, 0.5); break;
      case 'strike': Audio.strike(); app.ghosts.push({ side: e.side, t: 0 }); break;
      case 'whiff': Audio.whiff(); break;
      case 'back': Audio.back(golde(g)); dust(f.x, 4, -f.dir); break;
      case 'dash': Audio.dash(golde(g)); dust(f.x, 4, f.dir); break;
      case 'window': Audio.window(); break;
      case 'aim': Audio.aim(); break;
      case 'throw': Audio.throw(); break;
      case 'catch': Audio.catch(); break;
      case 'empty': Audio.empty(); if (app.game.ctrl[e.side] !== 'bot') banner('ELİN BOŞ', PAL.kemikSoluk, 0.5); break;
      case 'duck': Audio.window(); banner('ALTINDAN GEÇTİ', e.side === 0 ? PAL.kemik : PAL.kan, 0.7); break;
      case 'clash': Audio.clash(); app.shake = 4; for (let i = 0; i < 16; i++) app.fx.push({ x: px(e.x), y: GROUND - 26, vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 60, t: 0, life: 0.4 + Math.random() * 0.4, c: PAL.kemik, g: 160 }); banner('HAVADA ÇARPIŞTI', PAL.kemik, 0.9); break;
      case 'kill': {
        if (e.side === 0 && e.counter) app.karsi++;
        Audio.kill(); blood(e.x, e.side); app.slow = 0.55; app.flash = 0.07; app.shake = 5;
        const vw = g.f[e.victim].w, kw = g.f[e.side].w;
        const how = e.victimState === 'kaldir' ? vw.ad.toLocaleLowerCase('tr') + ' kaldırırken' : (STATE_TR[e.victimState] || '');
        if (e.victim === 0 && tekli()) app.ders = e.thrown ? 'Uçan silahın altından ileri adımla geç.' : DERS[e.victimState] || '';
        app.reason = `${name(e.victim)} ${how} vuruldu` + (e.counter ? ' · karşı atak!' : '') + (e.thrown ? ' (fırlatılan ' + kw.ad.toLocaleLowerCase('tr') + ')' : e.victimState === 'adim' || e.victimState === 'yuru' ? ` (${WGEN[kw.id]} içine yürüdü)` : e.victimState === 'toparla' ? ' (ıskalamanın bedeli)' : '');
        break;
      }
      case 'double': Audio.double(); app.slow = 0.6; app.flash = 0.1; app.reason = 'İki balta aynı anda indi: tur yeniden.'; banner('ÇİFTE ÖLÜM', PAL.kan, 1.4); break;
      case 'fall':
        if (golde(g)) { Audio.su(); app.reason = `${name(e.side)} buz gibi suya düştü`; for (let i = 0; i < 22; i++) app.fx.push({ x: px(e.x) + (Math.random() - 0.5) * 8, y: GROUND, vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 60, t: 0, life: 0.5 + Math.random() * 0.4, c: i % 2 ? PAL.kemik : PAL.kemikSoluk, g: 170 }); }
        else { Audio.fall(); app.reason = `${name(e.side)} köprüden düştü`; }
        break;
      case 'nazar': Market.kullan('nazar', true); Audio.clash(); app.shake = 4; app.flash = 0.05; for (let i = 0; i < 18; i++) app.fx.push({ x: px(e.x), y: GROUND - 26, vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 60, t: 0, life: 0.4 + Math.random() * 0.4, c: PAL.kemik, g: 160 }); banner('NAZARLIK KIRILDI', PAL.kemik, 1); break;
      case 'halat': Market.kullan('halat', true); Audio.catch(); banner('HALATA TUTUNDUN', PAL.kemik, 1); break;
      case 'fog': banner(golde(g) ? 'BUZ KIRILIYOR' : 'SİS YAKLAŞIYOR', PAL.kemikSoluk, 1.6); if (golde(g)) Audio.catir(); else Audio.drum(); break;
      case 'roundend': if (e.winner === 0 && tekli()) g.pt = 0.7;   // kazanılan tur çabuk geçer, kaybedilende ders okunur
        if (e.winner >= 0) banner(`${name(e.winner)} +1`, e.winner === 0 ? PAL.kemik : PAL.kan, 1.2); break;
      case 'over': Audio.gong(true); onOver(e); siradaki = () => { if (!kapanis(e.winner)) setTimeout(() => Audio.win(), 500); }; break;
    }
  }
}
function onOver(e) {
  app.endT = 0;
  if (app.mode === 'izle') return;
  save.oynanan++;
  if (app.mode !== 'iki' && e.winner === 0) save.galibiyet++;
  if (app.mode !== 'iki' && !DEV) odulVer(e.winner === 0);
  if (app.mode === 'seri' && e.winner === 0) save.seriEnIyi = Math.max(save.seriEnIyi, app.streak + 1);
  writeSave();
}

// ------------------------------------------------------------------ güncelle
const DEV = params.has('demo') || params.has('sahne') || params.has('ileri');
function stepFx(dt) {
  app.t += dt;
  app.flash = Math.max(0, app.flash - dt); app.shake = Math.max(0, app.shake - dt * 20);
  if (app.banner) { app.banner.t += dt; if (app.banner.t > app.banner.dur) app.banner = null; }
  for (const f of app.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; if (f.y > GROUND - 1 && f.c === PAL.kan && Math.abs(f.x - LW / 2) < 140) { f.y = GROUND - 1; f.vx *= 0.3; f.vy = 0; } }
  app.fx = app.fx.filter(f => f.t < f.life + (f.c === PAL.kan ? 2.5 : 0));
  for (const gh of app.ghosts) gh.t += dt; app.ghosts = app.ghosts.filter(g => g.t < 0.2);
}
function update(dt) {
  if (app.screen === 'sahne') return;
  stepFx(dt);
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
  if (g.phase === 'end' && tekli() && g.pt > (g.roundWinner === 0 ? 0.8 : 0.9) && (['hit', 'step', 'dodge'].some(k => anyP(BIND[1][k])) || pressed.has('Enter'))) g.pt = C.pause;   // beklemek istemeyen bir tuşla sıradaki tura geçer
  if (app.count > 0) { app.ip = ''; app.count -= dt; if (app.count <= 0) { banner('BAŞLA', PAL.kemik, 0.5); Audio.drum(); } pressed.clear(); if (app.sayim) app.sayim = app.count > 0; else { g.step(0, null); handleEvents(); } return; }
  const inputs = g.ctrl.map((c, i) => c === 'oyuncu1' ? playerInput(1) : c === 'oyuncu2' ? playerInput(2) : null);
  pressed.clear();
  g.step(sdt, inputs);
  handleEvents(); ipucu(dt);
  Audio.windGain(0.05 + (g.rt > g.arena.fogAt ? 0.08 : 0)); if (!golde(g)) Audio.gicir();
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
    for (let i = 0; i < 9; i++) rect(hx - d * (3 + i * 1.8), sh - 1 + Math.sin(app.t * 9 + i * 0.8) * 1.4 + i * 0.35, 2, 2, atkiRenk || PAL.kan);
    if (baslik === 'tac') { rect(hx - 3 + d, sh - 11, 7, 2, PAL.kan); for (const q of [-3, 0, 3]) rect(hx + q + d, sh - 13, 1, 2, PAL.kan); }
    else if (baslik === 'kurt') { rect(hx - 4 + d, sh - 12, 2, 4, body); rect(hx + 3 + d, sh - 12, 2, 4, body); rect(hx - 4 + d, sh - 9, 9, 2, PAL.kemikSoluk); rect(hx + d * 4, sh - 5, 3, 2, PAL.kemikSoluk); }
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
  if (f.side === 0) for (let i = 0; i < 6; i++) rect(x - d * (19 + i * 2), GROUND - 2, 2, 1, atkiRenk || PAL.kan);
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
    drawKisiler(g);
  }
}
function drawKisiler(g, gizle) {
  for (const f of app.fx) { lx.fillStyle = f.c; lx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
  // vuruş izi (yay)
  for (const gh of app.ghosts) {
    const f = g.f[gh.side], x = px(f.x), k = 1 - gh.t / 0.2;
    lx.globalAlpha = k; lx.fillStyle = PAL.kemik;
    const r = f.w.id === 'mizrak' ? 46 : f.w.id === 'kilic' ? 30 : 34;
    for (let a = POSE.raised + 0.6; a < POSE.strike + 0.1; a += 0.05) { lx.fillRect(Math.round(x + f.dir * (5 + Math.cos(a) * r)), Math.round(GROUND - 30 + Math.sin(a) * r), 1, 1); }
    lx.globalAlpha = 1;
  }
  g.f.forEach(f => { if (f.side !== gizle) drawFighter(f, g); });
  g.f.forEach(drawAxe);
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
  if (app.reason && g.phase === 'end') { const y = g.state === 'over' ? 636 : 610; text(app.reason, 640, y, 24, PAL.kemik); if (app.ders) text(app.ders, 640, y + 36, 24, PAL.kan); }
  if (app.ip && !app.banner && !app.paused) text(app.ip, 640, 170, 34, app.ip === 'VUR!' ? PAL.kan : PAL.kemikSoluk);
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
  rows.forEach((r, i) => { const y = 340 + i * 27; text(String(r[1]), 470, y, 20, PAL.kemik); text(r[0], 640, y, 18, PAL.kemikSoluk); text(String(r[2]), 810, y, 20, PAL.kan); });
  if (app.mode === 'seri') text(w === 0 ? `Seri: ${app.streak + 1} · sıradaki rakip güçlenir` : `Seri bitti: ${app.streak} · en iyi ${save.seriEnIyi}`, 640, 500, 17, PAL.kemikSoluk);
  const cont = app.mode === 'seri' ? (w === 0 ? 'Sıradaki (Enter)' : 'Baştan (Enter)') : 'Rövanş (Enter)';
  if (app.odul) text(`+${app.odul.d} demir` + (app.odul.r ? ` · +${app.odul.r} rün` : ''), 640, app.mode === 'seri' ? 522 : 512, 18, PAL.kan);
  [[cont, PAL.kemik], ['Market (B)', app.mode === 'izle' ? '' : PAL.kemikSoluk], ['Menü (Esc)', PAL.kemikSoluk]].forEach(([yazi, renk], i) => { if (!renk) return; ctx.strokeStyle = renk; ctx.lineWidth = 3; ctx.strokeRect(372 + i * 180, 538, 176, 44); text(yazi, 460 + i * 180, 560, 18, renk); });
  ctx.globalAlpha = 1;
}
function drawMenu() {
  ctx.fillStyle = 'rgba(13,20,36,0.62)'; ctx.fillRect(0, 0, W, H);
  kutular = [];
  text('TEK BALTA', 640, 138, 96, PAL.kemik);
  ctx.fillStyle = PAL.kan; ctx.fillRect(470, 193, 340, 6);
  text('Bir vuruş. Savuşturma yok. Yalnız mesafe ve zamanlama.', 640, 230, 20, PAL.kemikSoluk);
  MENU.forEach((m, i) => { const p = menuKutu(i); if (i) dugme(m.label(), p.x, p.y, p.w, p.h, null, false, i === app.sel, 1.2); else oynaDugme(p.x, p.y, p.w, p.h, m.desc, null, app.sel === 0); });
  const dd = MENU[app.sel].desc, d = typeof dd === 'function' ? dd() : dd; if (d && app.sel) text(d, 640, 592, 18, PAL.kemikSoluk);
  text('Ok tuşları + Enter ya da fare · iki kişi aynı klavyede', 640, H - 30, 16, PAL.kemikSoluk);
}
const YARDIM = [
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
function drawHelp() {
  ctx.fillStyle = 'rgba(13,20,36,0.8)'; ctx.fillRect(0, 0, W, H);
  panel(140, 50, 1000, 620);
  text('NASIL OYNANIR', 640, 100, 40, PAL.kemik);
  YARDIM.forEach((r, i) => { text(r[0], 190, 148 + i * 39, 22, PAL.kan, 'left'); text(r[1], 345, 148 + i * 39, 18, PAL.kemik, 'left'); });
  text('1P: A/D yürü · W ileri adım · S geri adım · F/Boşluk vur · Q/G fırlat', 640, 549, 18, PAL.kemikSoluk);
  text('2P: ←/→ yürü · ↑ ileri adım · ↓ geri adım · Enter/L vur · K/Sağ Shift fırlat', 640, 578, 18, PAL.kemikSoluk);
  text('Kol: çubuk/yön · A vur · X/LB geri adım · Y/RB ileri adım · B fırlat       Esc: geri', 640, 610, 16, PAL.kemikSoluk);
}

function render() {
  if (tam) return renderTam();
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
    if (app.paused) { panel(440, 260, 400, 200); text('DURAKLATILDI', 640, 310, 34, PAL.kemik); text('Enter: devam · M: menü', 640, 380, 20, PAL.kemikSoluk); }
    if (app.sayim && !app.paused) text(String(Math.ceil(app.count * 2)), 640, 170, 64, PAL.kemik);
    if (app.game.state === 'over') drawEnd(app.game);
  }
  if (params.has('fps')) text(app.fps.toFixed(0) + ' fps', W - 70, H - 24, 14, PAL.kemikSoluk);
}

// ------------------------------------------------------------------ dokunmatik düzen: tuval bütün ekranı kaplar, dünya ara sahne kamerasıyla çizilir. Ölçüler CSS pikseli.
let kutular = [];                                     // o karede çizilen düğmeler: { x, y, w, h, f }
function dokun(x, y) {
  const k = kutular.find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); if (k) return k.f();
  if (app.screen === 'oyun' && app.mode === 'izle' && !DEV) app.screen = 'menu';
}
function yaz(s, x, y, boy, renk, en, hiza) {          // en: sığmazsa yazı küçülür
  s = Ortak.T(s); ctx.font = font(boy); if (en) { const g = ctx.measureText(s).width; if (g > en) ctx.font = font(boy *= en / g); }
  ctx.textAlign = hiza || 'center'; ctx.textBaseline = 'middle'; const g = Math.max(1, boy / 14); ctx.fillStyle = PAL.gece; ctx.fillText(s, x + g, y + g); ctx.fillStyle = renk; ctx.fillText(s, x, y);
}
const satirBellek = new Map();
function satirlar(s, boy, en) {
  const k0 = [Ortak.en, boy, en | 0, s].join('|'), v = satirBellek.get(k0); if (v) return v; if (satirBellek.size > 99) satirBellek.clear();
  ctx.font = font(boy); let l = [], a = '';
  for (const k of Ortak.T(s).split(' ')) { const b = a ? a + ' ' + k : k; if (a && ctx.measureText(b).width > en) { l.push(a); a = k; } else a = b; }
  if (a) l.push(a); satirBellek.set(k0, l); return l;
}
function paragraf(s, x, y, boy, renk, en) { const l = satirlar(s, boy, en); l.forEach((r, i) => yaz(r, x, y + i * boy * 1.35, boy, renk, en)); return l.length * boy * 1.35; }
function kutu(x, y, w, h) { ctx.fillStyle = 'rgba(13,20,36,.9)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = PAL.kemik; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.strokeStyle = PAL.orta; ctx.lineWidth = 1; ctx.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11); }
function oynaDugme(x, y, w, h, alt, f, secili) {     // menünün tek büyük düğmesi: vurgu renginde, altında ne başlattığı yazar
  kutular.push({ x, y, w, h, f, s: 'OYNA' }); ctx.fillStyle = PAL.kan; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + h - 5, w, 5);
  if (secili && !tam) { ctx.strokeStyle = PAL.kemik; ctx.lineWidth = 3; ctx.strokeRect(x - 5, y - 5, w + 10, h + 10); }
  const m = Ortak.T(alt), cx = x + w / 2; let b = Math.min(17, h * .22); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PAL.gece;
  ctx.font = font(Math.min(38, h * .44)); ctx.fillText('OYNA', cx, y + h * .37); ctx.font = font(b); const g = ctx.measureText(m).width; if (g > w - 16) ctx.font = font(b *= (w - 16) / g); ctx.fillText(m, cx, y + h * .73);
}
function dugme(s, x, y, w, h, f, ana, secili, k = 1) {   // "Ad: değer" iki satır yazılır
  kutular.push({ x, y, w, h, f, s }); ctx.fillStyle = ana ? PAL.kemik : 'rgba(13,20,36,.72)'; ctx.fillRect(x, y, w, h); if (!ana) { ctx.strokeStyle = secili ? PAL.kan : 'rgba(232,225,207,.32)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5); }
  const m = Ortak.T(s), i = m.indexOf(': '), cx = x + w / 2, cy = y + h / 2;
  if (ana) { ctx.font = font(20); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = PAL.gece; ctx.fillText(m, cx, cy + 1); }
  else if (i > 0) { yaz(m.slice(0, i), cx, cy - 10 * k, 12 * k, PAL.kemikSoluk, w - 14); yaz(m.slice(i + 2), cx, cy + 9 * k, 16 * k, PAL.kemik, w - 14); }
  else yaz(m, cx, cy + 1, 16 * k, PAL.kemik, w - 14);
}
const kam = { x: 160, gen: 320, t: 0 };
function dunyaTam(g, oyunda) {                         // dik ekranda kamera iki dövüşçüye yaklaşır, yan ekranda köprünün tamamı görünür
  const a = px(g.f[0].x), b = px(g.f[1].x), dik = EH > EW * .95, gen = dik && oyunda ? kis(Math.abs(a - b) + 96, 176, LW) : dik ? 230 : LW, x = dik ? (a + b) / 2 : LW / 2, k = Math.abs(app.t - kam.t) > .3 ? 1 : 1 - Math.exp(-(app.t - kam.t) * 5);
  kam.t = app.t; kam.x += (x - kam.x) * k; kam.gen += (gen - kam.gen) * k;
  const sh = cv.height / (cv.width / kam.gen), yer = !oyunda ? .74 : dik ? .5 : .585;   // köprünün ekrandaki yüksekliği: parmaklar dövüşçüleri örtmesin
  sahneCiz(kam.x, GROUND + (.44 - yer) * sh, kam.gen, 1, { g, kenar: { edgeL: g.edgeL, edgeR: g.edgeR } });
}
function hudTam(g) {
  const l = pay.l + 14, r = EW - pay.s - 8 - 64 / UB, u = pay.u, dik = EH > EW, o = EW / 2, m = EH * (dik ? .5 : .585) + 44;   // yazılar köprünün altında: ay ve dövüşçüler üstüne binmez
  const sira = (i, x, hiza, renk) => { const f = g.f[i]; yaz(name(i), x, u + 20, 16, PAL.kemik, 0, hiza); yaz(f.axe ? 'el boş' : f.w.ad, x, u + 66, 13, f.axe ? PAL.kan : PAL.kemikSoluk, 0, hiza);
    for (let n = 0; n < C.roundsToWin; n++) { ctx.save(); ctx.translate(hiza === 'left' ? x + n * 18 : x - 14 - n * 18, u + 34); ctx.scale(.6, .6); axeIcon(0, 4, n < f.score, renk); ctx.restore(); } };
  sira(0, l, 'left', PAL.kemik); sira(1, r, 'right', PAL.kan);
  const ust = app.mode === 'seri' ? `SERİ ${app.streak} · rakip ${['kolay', 'normal', 'zor'][app.skill]}` : app.mode === 'izle' ? '' : ['KOLAY', 'NORMAL', 'ZOR'][app.skill];
  if (ust) yaz(ust, r, u + 86, 12, PAL.kemikSoluk, EW - 100, 'right');
  const alt = s => { if (app.paused) return; if (dik) paragraf(s, o, m + 36, 15, PAL.kemik, EW - 40); else { const en = Math.max(200, EW - 400 / UB - pay.l - pay.s), n = satirlar(s, 14, en).length; paragraf(s, (pay.l + 160 / UB + EW - pay.s - 200 / UB) / 2, EH - pay.a - 16 - (n - 1) * 19, 14, PAL.kemik, en); } };
  if (app.mode === 'izle') yaz('İZLE · herhangi bir tuş: menü', o, EH - pay.a - 24, 14, PAL.kemikSoluk, EW - 40);
  else if (g.round === 1 && g.rt < 9 && g.phase === 'duel') alt('A/D ya da ←/→ yürü · W/↑ ileri adım · S/↓ geri adım · F/Boşluk vur · Q fırlat');
  if (app.reason && g.phase === 'end' && g.state !== 'over') alt(app.ders || app.reason);
  if (app.ip && !app.banner && !app.paused && !app.sayim) yaz(app.ip, o, m, 24, app.ip === 'VUR!' ? PAL.kan : PAL.kemikSoluk, EW - 40);
  if (app.sayim && !app.paused) yaz(String(Math.ceil(app.count * 2)), o, m, 52, PAL.kemik);
  else if (app.banner && g.state !== 'over') { const b = app.banner, a = Math.min(1, b.t * 8, (b.dur - b.t) * 4); ctx.globalAlpha = Math.max(0, a); yaz(b.s, o, m, dik ? 32 : 30, b.col, EW - 40); ctx.globalAlpha = 1; }
}
function menuTam() {
  ctx.fillStyle = 'rgba(13,20,36,.5)'; ctx.fillRect(0, 0, EW, EH);
  const dik = EH > EW, w = Math.min(EW - pay.l - pay.s - 28, dik ? 560 : 940), x0 = (pay.l + EW - pay.s - w) / 2, o = x0 + w / 2, ara = 8, sat = dik ? 7 : 4, alt = EH - pay.a - 40;
  const kisa = EH < 700, by = dik ? Math.min(64, w / 5.4) : kisa ? Math.min(46, EH * .125) : 72, u = pay.u + (dik ? (kisa ? 52 : 72) : kisa ? 10 : 60);
  yaz('TEK BALTA', o, u + by * .55, by, PAL.kemik, w); ctx.fillStyle = PAL.kan; ctx.fillRect(o - by * 1.8, u + by * 1.12, by * 3.6, 3);
  const yu = u + by * 1.12 + 20, pr = paragraf('Bir vuruş. Savuşturma yok. Yalnız mesafe ve zamanlama.', o, yu, 14, PAL.kemikSoluk, w - 10), ust = yu + pr + 4;
  const h = Math.min(dik ? 58 : 66, (alt - ust - ara * (sat - 1)) / (sat + .45)), ho = h * 1.45, top = h * (sat - 1) + ho + ara * (sat - 1); let y = ust + Math.max(0, (alt - ust - top) * (dik ? .7 : .4));
  const M = id => MENU.findIndex(m => m.id === id), bas = (id, x, y, w) => { const i = M(id); dugme(MENU[i].label(), x, y, w, h, () => { app.sel = i; menuDo(i); }, false, app.sel === i); };
  oynaDugme(x0, y, w, ho, MENU[0].desc, () => { app.sel = 0; menuDo(0); }); y += ho + ara;
  const duzen = dik ? [['seri', 'izle'], ['market'], ['silah', 'silah2'], ['arena', 'zorluk'], ['ses', 'muzik'], ['yardim', 'hikaye']] : [['seri', 'izle', 'market'], ['silah', 'silah2', 'arena', 'zorluk'], ['ses', 'muzik', 'yardim', 'hikaye']];   // iki kişilik kip klavye ister, burada yok
  for (const s of duzen) { const g = (w - ara * (s.length - 1)) / s.length; s.forEach((id, i) => bas(id, x0 + i * (g + ara), y, g)); y += h + ara; }
  const dd = MENU[app.sel].desc, a = typeof dd === 'function' ? dd() : dd; if (a && app.sel) { const n = satirlar(a, 13, w).length; paragraf(a, o, alt + 20 - (n - 1) * 9, 13, PAL.kemikSoluk, w); }
}
function duraklaTam() {
  ctx.fillStyle = 'rgba(13,20,36,.45)'; ctx.fillRect(0, 0, EW, EH); const w = Math.min(340, EW - 32), h = 158, x = (EW - w) / 2, y = (EH - h) / 2, g = (w - 44) / 2;
  kutu(x, y, w, h); yaz('DURAKLATILDI', EW / 2, y + 42, 26, PAL.kemik, w - 40); dugme('Devam', x + 18, y + 80, g, 56, surdur, true); dugme('Menü', x + 26 + g, y + 80, g, 56, anaMenu);
}
const anaMenu = () => { app.screen = 'menu'; app.paused = false; Audio.ui(); };
function sonTam(g) {
  const dik = EH > EW, w = Math.min(460, EW - (dik ? 28 : 280)), h = Math.min(app.mode === 'seri' ? 348 : 326, EH - 16), x = (EW - w) / 2, y = (EH - h) / 2, o = EW / 2, w1 = g.winner;
  ctx.globalAlpha = Math.min(1, app.endT * 3); kutu(x, y, w, h);
  yaz(app.mode === 'izle' ? `${name(w1)} KAZANDI` : w1 === 0 ? 'BALTA SENİN' : 'YENİLDİN', o, y + 32, 28, w1 === 0 ? PAL.kemik : PAL.kan, w - 40); yaz(`${g.f[0].score} — ${g.f[1].score}`, o, y + 64, 22, PAL.kemik);
  const a = g.f[0].stats, b = g.f[1].stats, yb = y + h - 64; let yy = y + 92; const dr = Math.min(22, (yb - 10 - yy - (app.odul ? 22 : 0) - (app.mode === 'seri' ? 22 : 0)) / 6);
  for (const [ad, p, q] of [['vuruş', a.swings, b.swings], ['ıskalama', a.whiffs, b.whiffs], ['karşı atak', a.counters, b.counters], ['geri adım', a.backsteps, b.backsteps], ['fırlatma', a.throws, b.throws], ['düşme', a.falls, b.falls]]) { yaz(String(p), o - w * .32, yy, 15, PAL.kemik); yaz(ad, o, yy, 14, PAL.kemikSoluk); yaz(String(q), o + w * .32, yy, 15, PAL.kan); yy += dr; }
  yy += 2; if (app.mode === 'seri') { yaz(w1 === 0 ? `Seri: ${app.streak + 1} · sıradaki rakip güçlenir` : `Seri bitti: ${app.streak} · en iyi ${save.seriEnIyi}`, o, yy, 13, PAL.kemikSoluk, w - 28); yy += 21; }
  if (app.odul) yaz(`+${app.odul.d} demir` + (app.odul.r ? ` · +${app.odul.r} rün` : ''), o, yy, 15, PAL.kan, w - 28);
  if (app.endT > 1) { const l = [[app.mode === 'seri' ? (w1 === 0 ? 'Sıradaki (Enter)' : 'Baştan (Enter)') : 'Rövanş (Enter)', endContinue], ...(app.mode === 'izle' ? [] : [['Market', () => Market.ac()]]), ['Menü (Esc)', anaMenu]], e = (w - 28 - (l.length - 1) * 8) / l.length; l.forEach(([s, f], i) => dugme(s, x + 14 + i * (e + 8), yb, e, 50, f, false, i === 0)); }
  ctx.globalAlpha = 1;
}
let yardimEl = null;
function yardimTam() {                                // kaydırılabilen sayfa: telefonda yazı küçülmez
  const d = yardimEl = document.createElement('div'), ek = (ad, s, k) => { const e = document.createElement(ad); e.textContent = s; if (k) e.className = k; return e; }; d.id = 'yardim';
  const ic = ek('div', ''), dl = ek('dl', ''); ic.append(ek('h2', 'NASIL OYNANIR'), dl); for (const [a, b] of [['Kontroller', 'Soldaki çubukla yürü. Sağda Vur, Fırlat, Geri adım ve İleri adım düğmeleri var.'], ...YARDIM]) dl.append(ek('dt', a), ek('dd', b));
  const b = ek('button', 'Menü'); b.addEventListener('click', anaMenu); d.append(ic, b); document.body.appendChild(d);
}
function renderTam() {
  const oyunda = app.screen === 'oyun', g = oyunda ? app.game : app.menuGame; kutular = [];
  if (g) dunyaTam(g, oyunda); ctx.setTransform(EK, 0, 0, EK, 0, 0);
  if (app.screen === 'menu') menuTam();
  else if (oyunda) { if (!params.has('temiz')) hudTam(g); if (app.paused) duraklaTam(); if (g.state === 'over') sonTam(g); }
  if (params.has('fps')) yaz(app.fps.toFixed(0) + ' fps', EW - 50, EH - 14, 12, PAL.kemikSoluk);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ------------------------------------------------------------------ ara sahneler
// Ayrı bir düello nesnesinde, oyunun kendi çizimi ve kurallarıyla oynar; bitince app eski hâline döner: skor, tur, sayım ve kayıt değişmez.
// Kamera 320x180'lik dünyanın üstüne ve altına da bakar: göğe ve uçurumun dibine uzayan katmanlar ilk sahnede bir kez çizilir.
const UH = 680, OY = 250, YAN = 100;                  // uzun tuvalin boyu, dünyada y=0'ın satırı, uzak katmanların yan payı
let siradaki = null, basili = false, yut = false, birikim = 0;
window.addEventListener('pointerdown', () => { basili = true; yut = false; }, true);
for (const o of ['pointerup', 'pointercancel']) window.addEventListener(o, () => { basili = false; }, true);
window.addEventListener('touchend', e => { if (yut && e.cancelable) e.preventDefault(); yut = false; }, { capture: true, passive: false });   // sahneyi geçen uzun dokunuş, kalkınca alttaki düğmeye basmaz
const yumus = k => k * k * (3 - 2 * k), ara = (a, b, k) => a + (b - a) * k, dilim = (t, a, b) => yumus(kis((t - a) / (b - a), 0, 1));
const katman = {}, uzun = document.createElement('canvas');
function kat(ad) {
  if (katman[ad]) return katman[ad];
  const genis = ['gok', 'safak', 'dag'].includes(ad), c = katman[ad] = document.createElement('canvas'), kx = genis ? YAN : 0; c.width = ad === 'gunes' ? 130 : ad === 'bulut' ? 150 : LW + 2 * kx; c.height = ad === 'gunes' ? 130 : ad === 'bulut' ? 26 : UH;
  const b = c.getContext('2d'), id = b.createImageData(c.width, c.height), G = RGB.gece, O = RGB.orta, K = RGB.kemik, r = B.mulberry32(23);
  const dolgu = (y0, y1, ca, cb, kf) => ditherFill(id, 0, y0 + OY, c.width, y1 - y0, ca, cb, (x, y) => kf(x - kx, y - OY));
  const yildiz = (n, alt) => { for (let i = 0; i < n; i++) { b.fillStyle = r() < 0.3 ? PAL.kemik : PAL.orta; b.fillRect((r() * c.width) | 0, (r() * (OY + alt)) | 0, 1, 1); } };
  if (ad === 'gok') {              // gece: ay iki dövüşçünün arasında kalır
    dolgu(-OY, 150, G, O, (x, y) => Math.max(0, (y - 20) / 160 * 0.9, (1 - (Math.hypot(x - 150, y - 56) - 17) / 29) * 0.8));
    dolgu(38, 74, O, K, (x, y) => Math.hypot(x - 150, y - 56) <= 16 ? 1 - Math.max(0, (Math.hypot(x - 155, y - 52) - 14) / 12) * 0.6 : -1);
    b.putImageData(id, 0, 0); yildiz(150, 20);
  } else if (ad === 'safak') {     // şafak: ufuk açılır
    dolgu(-OY, 150, G, O, (x, y) => kis((y + 90) / 130, 0, 1)); dolgu(20, 150, O, K, (x, y) => (y - 20) / 100 * 0.62);
    b.putImageData(id, 0, 0);
  } else if (ad === 'gunes') ditherFill(id, 0, 0, 130, 130, RGB.kan, RGB.kan, (x, y) => { const d = Math.hypot(x - 65, y - 65), k = d < 21 ? 1 : (1 - (d - 21) / 42) * 0.6; return k > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : -1; });
  else if (ad === 'bulut') ditherFill(id, 0, 0, 150, 26, O, O, (x, y) => (1 - Math.hypot((x - 75) / 75, (y - 13) / 13)) * 0.8 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : -1);
  else if (ad === 'dag') {         // iki sıra dağ, altında dibine doğru kararan uçurum
    const sirt = (x, a, f, o) => a + Math.sin(x * f + o) * 9 + Math.sin(x * f * 2.7 + o * 2) * 4;
    dolgu(60, 150, G, O, (x, y) => y > sirt(x, 98, 0.035, 1) ? 0.55 : -1); dolgu(70, 160, G, O, (x, y) => y > sirt(x, 114, 0.05, 4) ? 0.25 : -1);
    dolgu(138, UH - OY, G, O, (x, y) => y < 205 ? (y - 132) / 70 * 0.6 : Math.max(0.05, 0.62 - (y - 205) / 150 * 0.57));
  } else if (ad === 'yakin') {     // köprü ve iki yanda inen kayalık
    const duvar = y => 18 + Math.max(0, y - 150) * 0.1 + Math.sin(y * 0.23) * 2.5 + Math.sin(y * 0.061) * 6 * Math.min(1, (y - 134) / 60);
    dolgu(134, UH - OY, O, G, (x, y) => { const w = duvar(x < 160 ? y : y + 37), i = x < 160 ? w - x : x - (LW - 1 - w); return i < 0 ? -1 : i < 2 ? 0 : 0.12 + (y - 134) / 260 + 0.2 * Math.sin(y * 0.5 + x * 0.15); });
    b.putImageData(id, 0, 0); b.translate(0, OY); b.fillStyle = PAL.kemikSoluk; b.fillRect(0, GROUND + 1, px(0) - 2, 1); b.fillRect(px(B.STAGE) + 2, GROUND + 1, LW, 1); kopruCiz(b); return c;
  } else {                         // göl: gök yıldızlı, buzun altı kara su
    dolgu(178, UH - OY, G, O, (x, y) => Math.max(0, 0.16 - (y - 178) / 900) + 0.1 * Math.sin(y * 0.24 + Math.sin(x * 0.04) * 3)); b.putImageData(id, 0, 0);
    b.fillStyle = PAL.gece; b.fillRect(0, 0, LW, OY); yildiz(120, 0); b.drawImage(bgs[1], 0, OY); return c;
  }
  if (ad !== 'gok' && ad !== 'safak') b.putImageData(id, 0, 0);
  return c;
}
function sahneAc(l, bitti, koru) {
  if (Sahne.acik) return;
  const asil = {}; for (const k of ['screen', 'game', 'fx', 'ghosts', 'slow', 'flash', 'shake', 'banner', 'reason', 'count']) asil[k] = app[k];
  app.screen = 'sahne'; pressed.clear(); document.body.classList.add('sahnede'); genis = true; fit();
  Sahne.oyna(l, { koru, bitti() { Object.assign(app, asil); siradaki = null; pressed.clear(); yut = basili; genis = false; fit(); ctx.setTransform(1, 0, 0, 1, 0, 0); document.body.classList.remove('sahnede'); bitti(); } });
}
function sahneDuello(arena, x0, x1, silah) {
  const g = app.game = new B.Game({ seed: 3, ctrl: ['el', 'el'], arena, weapons: silah || [0, 0] }); g.drain(); g.f[0].x = x0; g.f[1].x = x1; birikim = 0;
  app.fx = []; app.ghosts = []; app.slow = app.flash = app.shake = 0; return g;
}
function sahneAdim(dt, girdi, hiz) {
  stepFx(dt); birikim = Math.min(birikim + dt * (hiz || 1), 0.1);
  while (birikim >= 1 / 60) { birikim -= 1 / 60; let s = 1 / 60; if (app.slow > 0) { app.slow -= s; s *= 0.22; } app.game.step(s, girdi ? girdi(app.game.rt) : null); handleEvents(); siradaki = null; }
}
// kamera: gen x yuk düşük çözünürlük pikseli her ekranda bantlarla yazının arasına sığar. o: safak güneşin yüksekliği, kenar sis/buz sınırı, arka ve on ek çizim, gizle çizilmeyen taraf
function sahneCiz(x, y, gen, yuk, o) {
  o = o || {}; const g = o.g || app.game, gol = golde(g), eski = lx, s = Math.max(cv.width / LW, Math.min(cv.width / gen, cv.height * 0.62 / yuk)), sw = cv.width / s, sh = cv.height / s;
  const sx = kis(x - sw / 2, 0, LW - sw), sy = kis(OY + y - sh * 0.44, 0, UH - sh), kay = sx + sw / 2 - LW / 2;
  if (uzun.width !== LW || uzun.height !== UH) { uzun.width = LW; uzun.height = UH; }
  lx = uzun.getContext('2d'); lx.setTransform(1, 0, 0, 1, 0, 0);
  if (gol) lx.drawImage(kat('gol'), 0, 0);
  else {                           // gök, güneş ve dağlar kameradan yavaş kayar
    lx.drawImage(kat(o.safak ? 'safak' : 'gok'), Math.round(kay * 0.8) - YAN, 0); if (o.safak) lx.drawImage(kat('gunes'), Math.round(205 + kay * 0.8) - 65, Math.round(OY + o.safak) - 65);
    lx.drawImage(kat('dag'), Math.round(kay * 0.5) - YAN, 0); lx.drawImage(kat('yakin'), 0, 0);
  }
  lx.setTransform(1, 0, 0, 1, 0, OY); const k = { edgeL: 0, edgeR: B.STAGE, ...o.kenar };
  if (gol) golKenar(k); if (o.arka) o.arka(); drawKisiler(g, o.gizle);
  if (!gol && o.kenar) { drawFog(k); if (k.edgeL > 0 || k.edgeR < B.STAGE) for (const d of [-2 * LH, -LH, LH, 2 * LH]) lx.drawImage(fogC, 0, d); }
  if (o.on) o.on();
  if (gol) for (let i = 0; i < 46; i++) rect((i * 71.3 + app.t * (14 + i % 5 * 4) + Math.sin(app.t + i) * 5) % LW, (i * 47.9 + app.t * (12 + i % 4 * 5)) % 250 - 70, 1, 1, i % 3 ? PAL.kemikSoluk : PAL.kemik);   // kar
  else for (let i = 0; i < 4; i++) lx.drawImage(kat('bulut'), Math.round((i * 137 + app.t * (7 + i * 3)) % (LW + 160) - 155 - kay * 0.4), GROUND + 12 + i * 23);   // köprünün altından geçen sis, öne yakın
  lx = eski; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = PAL.gece; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(uzun, sx, sy, sw, sh, app.shake > 0 ? Math.round((Math.random() - 0.5) * app.shake) * s : 0, 0, cv.width, cv.height);
  if (app.flash > 0) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; }
}
const adimSesi = (t, dt, h) => { if (Math.floor(t * h) !== Math.floor((t - dt) * h)) Audio.step(golde(app.game)); };
// tahtaya ya da buza saplanmış balta; dus 0..1 havadan iniş
function sapli(x, taraf, dus) {
  const y = GROUND - (1 - dus) * 70, c = taraf ? PAL.kan : PAL.kemik, d = taraf ? -1 : 1;
  line(x - d * 2, y - 7, x + d * 11, y - 25, PAL.kemikSoluk, 2); poly([[x - 2, y - 10], [x + 2, y - 10], [x + 5, y + 1], [x - 6, y + 1]], c); poly([[x - d * 2, y - 11], [x + d * 1, y - 11], [x - d * 4, y - 14]], c);
}
// kazanılan baltalar sırayla saplanır. sira: [taraf, başlangıç x, aralık, kaç tane, ilk iniş anı, iniş aralığı]
function balta5(t, dt, sira) {
  for (const [taraf, x0, d, n, t0, a] of sira) for (let i = 0; i < n; i++) {
    const z = t0 + i * a, q = kis((t - z + 0.14) / 0.14, 0, 1); if (q > 0) sapli(x0 + i * d, taraf, q * q);
    if (t >= z && t - dt < z) { Audio.catch(); Audio.drum(); app.shake = 2; for (let j = 0; j < 7; j++) app.fx.push({ x: x0 + i * d, y: GROUND - 1, vx: (Math.random() - 0.5) * 60, vy: -15 - Math.random() * 30, t: 0, life: 0.5, c: PAL.kemikSoluk, g: 120 }); }
  }
}
const bosYer = (x) => { if (Math.floor(app.t * 4) % 2) for (let i = -6; i < 7; i += 3) { rect(x + i, GROUND - 1, 2, 1, PAL.kan); rect(x + i, GROUND - 26, 2, 1, PAL.kan); } };

function girisSahnesi(bitti) {
  let g; sahneAc([
    { sure: 3.8, yazi: 'Uçurumu geçen tek bir köprü var.', gir() { g = sahneDuello(0, -20, 620); Audio.gong(false); }, kare(k, t, dt) {   // uçurumun dibinden köprüye yükseliş
      sahneAdim(dt); g.f[0].st = 'yuru'; g.f[0].t = 0; g.f[0].x = ara(-24, 96, k); adimSesi(t, dt, 3.4); const y = dilim(t, 0, 2.6); sahneCiz(ara(170, 116, y), ara(300, 94, y), ara(300, 190, y), 100, { gizle: 1 }); } },
    { sure: 3.8, yazi: 'Karşı uçta Boynuz bekliyor. Yol vermez.', gir() { g = sahneDuello(0, 100, 540); Audio.drum(); }, kare(k, t, dt) {   // ters taraf, yakın: sisin içinden çıkar, gözü yanar
      sahneAdim(dt); const f = g.f[1], yur = t < 1.3; f.st = yur ? 'yuru' : 'hazir'; f.x = ara(550, 474, dilim(t, 0, 1.4)); if (yur) adimSesi(t, dt, 3); if (t >= 2.1 && t - dt < 2.1) { Audio.drum(); app.shake = 2; }
      sahneCiz(ara(262, 240, yumus(k)), GROUND - 36, ara(120, 92, yumus(k)), ara(96, 74, yumus(k)), { gizle: 0, kenar: { edgeR: ara(440, 545, dilim(t, 0.1, 2.2)) }, on() { if (t > 2.1 && Math.floor(t * 9) % 5) rect(px(f.x) - 4, GROUND - 38, 4, 1, PAL.kan); } }); } },
    { sure: 3.6, yazi: 'Savuşturma yok. Balta kime değerse o ölür.', gir() { g = sahneDuello(0, 128, 432); }, kare(k, t, dt) {   // geniş: iki yandan yaklaşırlar; sonra kamera kalkan baltaya atılır
      sahneAdim(dt, () => [{ move: g.gap() > 118 ? 1 : 0 }, { move: g.gap() > 118 ? 1 : 0 }], 0.6); if (g.gap() > 119) adimSesi(t, dt, 5); const a = dilim(t, 2, 3.4), f = g.f[1]; if (a > 0) { f.st = 'kaldir'; f.t = Math.min(0.2, a * 0.2); } if (t >= 2 && t - dt < 2) { Audio.windup(false); Audio.drum(); app.shake = 2; }
      if (t < 2) sahneCiz(160, GROUND - ara(30, 38, t / 2), ara(290, 170, yumus(t / 2)), ara(100, 84, t / 2)); else sahneCiz(px(f.x) + 13, GROUND - 41, ara(84, 70, a), ara(48, 40, a)); } },
    { sure: 3.9, yazi: 'Geri adım at, ıskalasın. Sonra sen vur!', gir() { g = sahneDuello(0, 226, 310); }, kare(k, t, dt) {   // yakın: geri adım, boşa inen balta, karşı atak
      sahneAdim(dt, r => [{ move: 0, back: r > 0.33 && r < 0.36, hit: r > 0.66 && r < 0.69 }, { move: 0, hit: r > 0.3 && r < 0.33 }], t < 0.5 ? 0.6 : 0.42);
      const p = dilim(t, 0.35, 1.05); sahneCiz(ara(153, 139, p), GROUND - 25, ara(100, 126, p), 58); } },
  ], bitti);
}
function basla(f, mode) { if (mode !== 'izle' && Sahne.ilk('tekbalta', 'giris')) girisSahnesi(f); else f(); }

// biri dört baltaya ilk ulaştığında, turlar arasında: tek kişilikte ve yalnız bir kez
function sonBalta(zorla) {
  const g0 = app.game, a = g0.f[0].score, b = g0.f[1].score; if (!zorla && (DEV || !['tek', 'seri'].includes(app.mode) || g0.state !== 'play' || Math.max(a, b) !== 4 || !Sahne.ilk('tekbalta', 'son'))) return;
  const gol = golde(g0), es = a === 4 && b === 4, L = b === 4 && !es ? 1 : 0, silah = g0.f.map(f => B.WEAPONS.findIndex(w => w.id === f.w.id)); let g;
  sahneAc([
    { sure: 3.6, yazi: es ? 'Dörde dört. Son baltayı alan geçer.' : L ? 'Dört balta Boynuz\'un. Bir daha vurulma.' : 'Dört balta senin. Bir tane kaldı.', gir() { g = sahneDuello(+gol, es ? 60 : 160, es ? 500 : 400, silah); }, kare(k, t, dt) {   // alçak: baltalar yere saplanır, beşincinin yeri boş
      stepFx(dt); const s = es ? [[0, 72, 17, 4, 0.4, 0.3], [1, 248, -17, 4, 0.55, 0.3]] : L ? [[1, 196, -18, 4, 0.4, 0.32]] : [[0, 124, 18, 4, 0.4, 0.32]], bos = es ? 160 : L ? 124 : 196;
      sahneCiz(es ? 160 : L ? ara(186, 166, yumus(k)) : ara(134, 154, yumus(k)), GROUND - 25, es ? ara(280, 256, k) : ara(118, 150, k), 64, { gizle: es ? undefined : 1 - L, arka() { balta5(t, dt, s); if (t > 1.8) bosYer(bos); } }); } },
    { sure: 3.6, yazi: gol ? 'On beş saniye sonra buz kırılır: bekleme.' : 'Yirmi saniye sonra sis daralır: bekleme.', gir() { g = sahneDuello(+gol, 175, 385, silah); if (!gol) Audio.drum(); }, kare(k, t, dt) {   // yukarıdan geniş: kenarlar içeri yürür
      stepFx(dt); const e = dilim(t, 0.5, 3.4) * 120; if (gol && t > 0.5 && Math.floor(t * 1.3) !== Math.floor((t - dt) * 1.3)) { Audio.catir(); app.shake = 3; } sahneCiz(160, GROUND - ara(48, 34, k), ara(318, 250, yumus(k)), ara(150, 110, yumus(k)), { kenar: { edgeL: e, edgeR: B.STAGE - e } }); } },
  ], () => { }, 0.8);
}
// kapanış: ilk galibiyet, Zor rakibe karşı ilk galibiyet ve ilk yenilgi. true: sahne oynuyor, sonuç paneli sonra açılır
function kapanis(kazanan, zorla) {
  const zor = zorla === 'zor' || (!zorla && app.skill === 2), g0 = app.game; if (!zorla && (DEV || !['tek', 'seri'].includes(app.mode) || !Sahne.ilk('tekbalta', kazanan ? 'yenilgi' : zor ? 'zor' : 'galibiyet'))) return false;
  const gol = golde(g0), silah = g0.f.map(f => B.WEAPONS.findIndex(w => w.id === f.w.id)), kz = kazanan; let g; if (!kz) { if (zor) Sahne.ilk('tekbalta', 'galibiyet'); setTimeout(() => Audio.win(), 500); }
  const son = { sure: 3.8, yazi: kz ? 'Beşinci balta Boynuz\'un oldu.' : zor ? 'En zorlu rakip de düştü. Beş balta senin.' : 'Beşinci balta da senin. Boynuz düştü.', gir() { g = sahneDuello(+gol, 160, 400, silah); const d = g.f[1 - kz]; d.st = 'olu'; d.t = 1; d.x = kz ? 128 : 432; }, kare(k, t, dt) {   // alçak: beşinci balta sıranın sonuna iner, yanında yenilen yatar
    stepFx(dt); if (t >= 1.05 && t - dt < 1.05) { app.flash = 0.07; app.shake = 5; Audio.kill(); } const s = kz ? [[1, 196, -16, 4, -1, 0], [1, 132, 0, 1, 1.05, 0]] : [[0, 124, 16, 4, -1, 0], [0, 188, 0, 1, 1.05, 0]], y = yumus(k);
    sahneCiz(kz ? ara(176, 152, y) : ara(144, 169, y), GROUND - 25, ara(118, 178, y), ara(62, 76, y), { arka() { balta5(t, dt, s); } }); } };
  const gecis = { sure: 4, yazi: gol ? 'Buz sustu. Karşıya tek başına geçtin.' : 'Sis dağıldı. Karşıya tek başına geçtin.', gir() { g = sahneDuello(+gol, 210, 600, silah); Audio.gong(true); }, kare(k, t, dt) {   // geniş: şafakta (gölde kuzey ışığı altında) yürür, kamera göğe açılır
    stepFx(dt); g.f[0].st = 'yuru'; g.f[0].x = ara(170, 470, k); adimSesi(t, dt, 3.2); const y = yumus(k); sahneCiz(gol ? 160 : ara(130, 176, y), gol ? ara(100, 62, y) : ara(104, 84, y), ara(170, 300, y), ara(84, 140, y), { gizle: 1, safak: ara(112, 78, y) }); } };
  const nobet = { sure: 4, yazi: gol ? 'Artık gölde yol vermeyen sensin.' : 'Artık köprüde yol vermeyen sensin.', gir() { g = sahneDuello(+gol, 474, 60, silah); g.f[0].dir = -1; g.f[1].dir = 1; Audio.drum(); }, kare(k, t, dt) {   // girişin aynası: bu kez karşı uçta bekleyen sensin
    stepFx(dt); const f = g.f[1]; f.st = t < 3 ? 'yuru' : 'hazir'; f.x = ara(-30, 96, dilim(t, 1.2, 3.4)); const y = dilim(t, 1, 3.4); sahneCiz(ara(246, 160, y), GROUND - ara(32, 40, y), ara(96, 300, y), ara(64, 120, y), { kenar: { edgeL: gol ? 0 : 40 } }); } };
  const atki = { sure: 4, yazi: gol ? 'Atkın buzda kaldı. Göl yerinde, bir daha çık.' : 'Atkın uçuruma düştü. Köprü yerinde, bir daha çık.', gir() { g = sahneDuello(+gol, 330, 470, silah); Audio.fall(); }, kare(k, t, dt) {   // atkı rüzgârla uçuruma iner (gölde buzun üstünde sürüklenir), kamera peşinden
    stepFx(dt); const y = k * k * 0.75 + k * 0.25, ax = gol ? ara(110, 214, yumus(k)) : 150 + Math.sin(t * 1.9) * 26 - t * 4, ay = gol ? GROUND - 3 - Math.abs(Math.sin(t * 2.6)) * 16 * (1 - k) : ara(GROUND - 30, 330, y);
    sahneCiz(gol ? ara(140, 190, k) : ax * 0.5 + 76, gol ? GROUND - 26 : ay - 6, gol ? 150 : 130, 70, { gizle: 0, on() { for (let i = 0; i < 13; i++) rect(ax - i * 1.9, ay + Math.sin(app.t * 8 + i * 0.7) * 2.2 + i * 0.4 * Math.sin(t * 1.9), 2, 2, atkiRenk || PAL.kan); } }); } };
  sahneAc([son, kz ? atki : zor ? nobet : gecis], () => { }, 0.6); return true;
}
window.__sahne = { giris: () => girisSahnesi(() => { }), orta: () => sonBalta(true), son: (kazanan, zor) => kapanis(kazanan, zor ? 'zor' : true) };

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
  if (!genis && tam !== Ortak.dok) fit();
  if (app.screen === 'yardim' && tam) { if (!yardimEl) yardimTam(); } else if (yardimEl) { yardimEl.remove(); yardimEl = null; }
  if (app.screen === 'sahne' && Sahne.kare(dt)) { acc = 0; requestAnimationFrame(frame); return; }
  acc += dt; const t0 = performance.now(); let n = 0;
  while (acc >= 1 / 60 && n < 6) { if (!window.__dondur) update(1 / 60); acc -= 1 / 60; n++; }
  if (siradaki) { const f = siradaki; siradaki = null; f(); }
  if (app.screen !== 'sahne') render();
  if (OLC) olcKare(performance.now() - t0, dt);
  requestAnimationFrame(frame);
}
// ?mod=tek|iki|seri|izle, ?demo=1 (iki bot), ?tohum=N, ?ileri=sn, ?sahne=yardim|son, ?olc=1, ?fps=1
window.__tb = { app, B, newGame, save }; window.__durum = () => app.screen !== 'oyun' ? app.screen : app.game.state === 'over' ? 'result' : app.paused ? 'pause' : 'play'; window.__ses = () => Audio.durum(); window.__kutular = () => kutular.map(k => ({ s: Ortak.T(k.s), x: (k.x + k.w / 2) * UB, y: (k.y + k.h / 2) * UB, w: k.w * UB, h: k.h * UB }));   // deneme: düğmelerin ekrandaki yeri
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
  dik: true,    // dik ekranda da oynanır
  yer: [[68, 68, 46], [164, 58, 32], [136, 132, 32], [62, 164, 32]],
  duzen: () => {
    const g = app.game;
    if (app.screen !== 'oyun' || !g || app.mode === 'izle' || g.state === 'over' || app.paused) return null;   // duraklatınca düğmeler panelin içinde
    return [{ ad: 'Vur', tus: 'KeyF' }, { ad: 'Fırlat', tus: 'KeyQ' }, { ad: 'Geri adım', tus: 'KeyS' }, { ad: 'İleri adım', tus: 'KeyW' }];
  },
});
// dil, ses seviyesi, paylaşma
Ortak.kur({ adres: 'https://furkiozknn.github.io/tek-balta/', kaynak: ['Abstraction · FREE Music Loop Bundle · tallbeard.itch.io · CC0', 'The Soundrack · Swords & Blades Sound Pack · thesoundrack.itch.io · CC BY 4.0', 'NOX SOUND · Essentials Series · nox-sound-design.itch.io · CC0', 'ecfike · Ice Crack, sit_walk · wood creak · freesound.org · CC0', 'Polar_34 · Ambient + Material Sound Effects · polar-34.itch.io · CC0'], menude: () => !Market.acik && (app.screen === 'menu' || (app.screen === 'oyun' && app.paused)), ust: () => app.screen === 'oyun' && !tam ? cv.getBoundingClientRect().height * 0.18 : 0,
  gizlilik: window.GIZLILIK, ana: () => app.screen === 'menu', oyunda: () => __durum() === 'play' && app.mode !== 'izle', geri: () => { if (app.screen !== 'oyun' || !app.paused) return false; anaMenu(); return true; },
  paylas: () => Market.acik || app.screen !== 'oyun' || !app.game || app.game.state !== 'over' || app.mode === 'izle' ? '' : app.mode === 'seri' && app.game.f[0].score > app.game.f[1].score ? `Tek Balta'da üst üste ${app.streak + 1} rakip yendim. Serimi kırabilir misin?` : `Tek Balta'da düelloyu ${app.game.f[0].score} – ${app.game.f[1].score} bitirdim. Karşıma çıkar mısın?` });
gorunumKur();
requestAnimationFrame(frame);
})();
