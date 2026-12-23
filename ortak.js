// Oyunların ortak köşesi: dil (Türkçe/English), genel ses seviyesi ve oyun sonunda skor paylaşma.
// Kodda Türkçe metin anahtardır; CEVIRI tablosu (ceviri.js) biçim kalıbıyla eşler: `#` sayı, `{}` herhangi bir metin.
// Çeviri çizim anında yapılır: canvas yazıları fillText/strokeText/measureText'te, sayfa yazıları metin düğümlerinde.
(function () {
  'use strict';
  const surum = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9.]+)/) || [])[1];
  const oku = (k, y) => { try { return localStorage.getItem('fo_' + k) || y; } catch (e) { return y; } };
  const sakla = (k, v) => { try { localStorage.setItem('fo_' + k, v); } catch (e) { /* saklanamazsa bu oturumluk */ } };
  let dok = matchMedia('(pointer: coarse)').matches;      // parmakla oynanıyor: DOKUNMA tablosu klavye anlatımının yerine geçer
  const desen = t => new RegExp('^' + t.split(/(#|\{\})/).map(p => p === '#' ? '([-+]?[0-9][0-9.,:]*)' : p === '{}' ? '(.+?)' : p.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('') + '$');
  const dTam = new Map(), dKalip = [];
  for (const [t, a, b] of window.DOKUNMA || []) if (/#|\{\}/.test(t)) dKalip.push([desen(t), a, b]); else dTam.set(t, [a, b]);
  const tam = new Map(), kalip = [], bellek = new Map(), eksik = new Set();
  for (const [t, e] of window.CEVIRI || []) {
    if (!/#|\{\}/.test(t)) { tam.set(t, e); continue; }
    kalip.push([desen(t), e, t.length, t.toLowerCase() === t.toUpperCase()]);
  }
  kalip.sort((a, b) => b[2] - a[2]);
  let en = oku('dil', (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en') === 'en';
  let ses = Math.min(1, Math.max(0, parseFloat(oku('ses', '1')))); if (isNaN(ses)) ses = 1;
  function coz(s) {
    if (dok) {
      if (dTam.has(s)) return dTam.get(s)[en ? 1 : 0];
      for (const [r, a, b] of dKalip) { const m = r.exec(s); if (m) { let i = 0; return (en ? b : a).replace(/#|\{\}/g, () => cevir(m[++i] || '')); } }
      const ek = /\s*\((Enter|Esc|R|P|M|N|F|H|Boşluk|Space)\)$/;
      if (en && tam.has(s)) return tam.get(s).replace(ek, '');
      s = s.replace(ek, '');
    }
    if (!en) { for (const a of ['\n', '  ·  ', ' · ', '    ']) if (s.includes(a)) return s.split(a).map(cevir).join(a); return s; }
    if (tam.has(s)) return tam.get(s);
    if (s.toLowerCase() === s.toUpperCase()) return s.replace(/%([0-9][0-9.,]*)/g, (_, n) => n.replace(',', '.') + '%');
    if (s.includes('\n')) return s.split('\n').map(cevir).join('\n');
    const c = s.trim(); if (c !== s) return s.replace(c, () => cevir(c));
    let y = kalipla(s, false); if (y !== null) return y;
    for (const a of ['  ·  ', ' · ', '    ', '   ', '  ']) if (s.includes(a)) return s.split(a).map(cevir).join(a);
    y = kalipla(s, true); if (y !== null) return y;   // "{}: {}" gibi harfsiz kalıplar en son
    if (eksik.size < 400) eksik.add(s); return s;
  }
  function kalipla(s, genel) {
    for (const [r, e, , g] of kalip) { if (g !== genel) continue; const m = r.exec(s); if (m) { let i = 0; return e.replace(/#|\{\}/g, () => { const p = m[++i] || ''; return /^[0-9]+,[0-9]{1,2}$/.test(p) ? p.replace(',', '.') : cevir(p); }); } }
    return null;
  }
  function cevir(s) {
    if (en && !dok && tam.has(s)) return tam.get(s);
    let y = bellek.get(s); if (y !== undefined) return y;
    if (bellek.size > 3000) bellek.clear();
    y = coz(s); bellek.set(s, y); return y;
  }
  const T = s => (en || dok) && typeof s === 'string' && s ? cevir(s) : s;
  const P = CanvasRenderingContext2D.prototype;
  for (const ad of ['fillText', 'strokeText', 'measureText']) { const eski = P[ad]; P[ad] = function (s, ...k) { return eski.call(this, T(s), ...k); }; }

  const yerel = Number.prototype.toLocaleString;     // 1.234 -> 1,234
  Number.prototype.toLocaleString = function (d, ...k) { return yerel.call(this, en && d === 'tr-TR' ? 'en-US' : d, ...k); };

  // sayfa yazıları: her metin düğümünün Türkçesi saklanır, dil değişince geri konur
  const asil = new WeakMap();
  function dugum(n) {
    const v = n.nodeValue, a = asil.get(n);
    const src = a && v === a.son ? a.src : v, m = /^(\s*)([\s\S]*?)(\s*)$/.exec(src);
    if (!m[2]) return;
    const y = m[1] + T(m[2]) + m[3];
    asil.set(n, { src, son: y }); if (y !== v) n.nodeValue = y;
  }
  function gez(k) {
    if (k.nodeType === 3) { if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(k.parentNode ? k.parentNode.nodeName : '')) dugum(k); return; }
    if (k.nodeType !== 1 || k.dataset.dilsiz !== undefined || /^(SCRIPT|STYLE)$/.test(k.nodeName)) return;
    if (k.title) { const a = asil.get(k), src = a && k.title === a.son ? a.src : k.title, y = T(src); asil.set(k, { src, son: y }); if (y !== k.title) k.title = y; }
    for (const c of k.childNodes) gez(c);
  }
  const gozcu = new MutationObserver(l => { if (en || dok) for (const m of l) { if (m.type === 'characterData') gez(m.target); else m.addedNodes.forEach(gez); } });

  const cikislar = [];
  const uygula = () => { for (const g of cikislar) g.gain.value = ses * ses; };
  // arka planda ses durur; dönünce yalnız burada durdurulan bağlam sürer (sesi kapalı oyun bağlamını kendisi askıda tutar)
  const baglamlar = new Set(), gizlendi = () => {
    for (const c of baglamlar) if (document.hidden) { if (c.state === 'running') { c.foDurdu = true; c.suspend(); } } else if (c.foDurdu) { c.foDurdu = false; c.resume().catch(() => { /* ilk dokunuşta açılır */ }); }
  };
  document.addEventListener('visibilitychange', gizlendi);
  let pencere = null, kapatPencere = null, anaMenude = () => true, oynaniyor = () => false, oyunGeri = null;
  const O = window.Ortak = {
    T, eksik, get dok() { return dok; }, get en() { return en; }, degisti: null,
    ses(ac) { const g = ac.createGain(); g.connect(ac.destination); cikislar.push(g); baglamlar.add(ac); uygula(); return g; },   // AudioContext çıkışı yerine buna bağlanılır
    // Android geri tuşu (paketteki kopru.js çağırır): açık pencere, market, sahne ya da oyun varsa Esc gibi davranır; ana menüde false döner
    get oyunda() { return !pencere && !(window.Market && Market.acik) && !(window.Sahne && Sahne.acik) && oynaniyor(); },   // oynanıyor: Android'de kenardan kaydırma oyuna kalır
    geri() {
      if (!pencere && !(window.Market && Market.acik) && !(window.Sahne && Sahne.acik) && anaMenude()) return false;
      if (!pencere && !(window.Market && Market.acik) && !(window.Sahne && Sahne.acik) && oyunGeri && oyunGeri()) return true;
      for (const t of ['keydown', 'keyup']) { const e = new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); e.dokunmatik = true; window.dispatchEvent(e); }
      return true;
    },
    // ust: duraklatınca köşedeki göstergenin altına inmek için piksel. ana: geri tuşunun oyundan çıkabileceği ekran. gizlilik: [Türkçe, İngilizce] metin
    // kaynak satırı: düz yazı ya da [Türkçe, İngilizce]
    kur({ menude, paylas, adres, kose, pay, ust, kaynak, gizlilik, ana, oyunda, geri: gk }) {   // geri: oyunun geri tuşuna özel cevabı, true dönerse Esc gönderilmez. oyunda: oynanan ekran (verilmezse menude'nin tersi)
      anaMenude = ana || menude; oynaniyor = oyunda || (() => !menude()); oyunGeri = gk || null;
      const stil = document.createElement('style');
      stil.textContent = `
.ortak{position:fixed;z-index:40;display:none;gap:5px;align-items:center;font:600 13px system-ui,sans-serif;color:#fff}
.ortak button{font:inherit;color:#fff;background:rgba(22,25,36,.85);border:1.5px solid rgba(255,255,255,.45);border-radius:7px;min-width:32px;height:30px;padding:0 9px;cursor:pointer}
.ortak span{min-width:64px;text-align:center;text-shadow:0 0 4px #000,0 0 4px #000}`;
      stil.textContent += `
.ortak .ayar{display:none;width:48px;height:48px;padding:0;border-radius:12px;align-items:center;justify-content:center}.ortak .ayar svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ortak.dar>*{display:none}.ortak.dar .ayar{display:flex}.dok .ortak button{min-height:48px;min-width:48px;font-size:15px}
.ortak-p{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.62);touch-action:none;box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}
.ortak-p>div{display:flex;flex-direction:column;gap:10px;box-sizing:border-box;width:min(440px,100%);max-height:100%;padding:12px 16px 14px;border-radius:14px;background:#161924;color:#fff;border:1.5px solid rgba(255,255,255,.35);font:500 15px/1.55 system-ui,sans-serif;text-align:left;letter-spacing:0;text-shadow:none}
.ortak-p.genis>div{width:min(640px,100%)}.ortak-p header{display:flex;align-items:center;justify-content:space-between;gap:10px}.ortak-p h2{margin:0;font:700 20px/1.2 system-ui,sans-serif;color:#fff;text-shadow:none;letter-spacing:0}
.ortak-p .sat{display:flex;align-items:center;gap:8px}.ortak-p .sat>span:first-child{flex:1}.ortak-p .sat b{min-width:34px;text-align:center;font-size:18px;font-variant-numeric:tabular-nums}
.ortak-p button{font:600 15px system-ui,sans-serif;min-width:48px;min-height:48px;padding:0 14px;margin:0;border-radius:10px;border:1.5px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;box-shadow:none}.ortak-p button.on{background:#ffd84a;border-color:#ffd84a;color:#241a10}.ortak-p button:focus-visible{outline:3px solid #7dffd9;outline-offset:2px}
.ortak-p .iki{display:flex;gap:8px}.ortak-p .iki button{flex:1}.ortak-p small{opacity:.7;font-size:13px}.ortak-p .yz{overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;white-space:pre-line;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}`;
      stil.textContent += '.dk{display:none}.dok .dk{display:inline}.dok .kl{display:none}';   // .kl yalnız klavyede, .dk yalnız dokunmatikte görünür
      document.head.appendChild(stil); document.body.classList.toggle('dok', dok);
      const yap = yer => { const d = document.createElement('div'); d.className = 'ortak'; d.dataset.dilsiz = ''; for (const k in yer) d.style[k] = /^[0-9.]+px$/.test(yer[k]) ? `calc(${yer[k]} + env(safe-area-inset-${k}, 0px))` : yer[k]; if (self !== top && yer.right && yer.bottom) d.style.right = '56px'; /* itch.io tam ekran düğmesi */ for (const o of ['pointerdown', 'mousedown', 'touchstart', 'click']) d.addEventListener(o, e => e.stopPropagation()); document.body.appendChild(d); return d; };
      const dg = (k, f) => { const b = document.createElement('button'); b.tabIndex = -1; b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', f); k.appendChild(b); return b; };
      const kutu = yap(kose || { right: '8px', top: '8px' });
      // pencere: ayarlar, kaynaklar ve gizlilik metni. Açıkken tuşlar oyuna geçmez; Esc, çarpı ya da dışına dokunmak kapatır.
      const el = (ad, yz, ust) => { const e = document.createElement(ad); if (yz) e.textContent = yz; if (ust) ust.appendChild(e); return e; };
      const dm = (ust, yz, f, on) => { const b = el('button', yz, ust); b.type = 'button'; b.addEventListener('click', f); if (on) b.className = 'on'; return b; };
      const ac = (baslik, doldur, genis, donus) => {
        if (kapatPencere) kapatPencere();
        const p = pencere = el('div'), k = el('div', '', p), h = el('header', '', k); p.className = 'ortak-p' + (genis ? ' genis' : ''); p.dataset.dilsiz = ''; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
        el('h2', baslik, h); const x = dm(h, '✕', () => kapat(true)); x.setAttribute('aria-label', en ? 'Close' : 'Kapat'); doldur(k);
        const tus = e => { if (e.type === 'keydown' && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); kapat(true); } else if (!/^(Tab|Enter| )$/.test(e.key)) e.stopImmediatePropagation(); else if (e.key !== 'Tab') e.stopPropagation(); };
        const kapat = kapatPencere = geriDon => { if (pencere !== p) return; pencere = kapatPencere = null; p.remove(); removeEventListener('keydown', tus, true); if (geriDon && donus) donus(); };
        for (const o of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel']) p.addEventListener(o, e => e.stopPropagation(), { passive: true });
        p.addEventListener('click', e => { e.stopPropagation(); if (e.target === p) kapat(true); });
        addEventListener('keydown', tus, true); document.body.appendChild(p); x.focus({ preventScroll: true });
      };
      const metin = (baslik, yz, donus) => ac(baslik, k => { el('div', yz, k).className = 'yz'; }, true, donus);
      const kaynakAc = donus => metin(en ? 'Credits' : 'Kaynaklar', kaynak.map(x => Array.isArray(x) ? x[en ? 1 : 0] : x).join('\n'), donus);
      const ayarAc = () => ac(en ? 'Settings' : 'Ayarlar', k => {
        const s1 = el('div', '', k), s2 = el('div', '', k); s1.className = s2.className = 'sat';
        el('span', en ? 'Language' : 'Dil', s1); dm(s1, 'Türkçe', () => { if (en) dilSec(); ayarAc(); }, !en); dm(s1, 'English', () => { if (!en) dilSec(); ayarAc(); }, en);
        el('span', en ? 'Volume' : 'Ses düzeyi', s2); const az = dm(s2, '−', () => { sesSec(-0.1); n.textContent = Math.round(ses * 10); }), n = el('b', String(Math.round(ses * 10)), s2), cok = dm(s2, '+', () => { sesSec(0.1); n.textContent = Math.round(ses * 10); });
        az.setAttribute('aria-label', en ? 'Quieter' : 'Sesi kıs'); cok.setAttribute('aria-label', en ? 'Louder' : 'Sesi aç');
        const s3 = el('div', '', k); s3.className = 'iki'; if (kaynak) dm(s3, en ? 'Credits' : 'Kaynaklar', () => kaynakAc(ayarAc)); if (gizlilik) dm(s3, en ? 'Privacy' : 'Gizlilik', () => metin(en ? 'Privacy' : 'Gizlilik', gizlilik[en ? 1 : 0], ayarAc));
        if (surum) el('small', 'v' + surum, k);
      });
      const ayar = dg(kutu, ayarAc); ayar.className = 'ayar'; ayar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M18 7h2M4 12h3M12 12h8M4 17h9M18 17h2"/><circle cx="15.500" cy="7" r="2.300"/><circle cx="9.500" cy="12" r="2.300"/><circle cx="15.500" cy="17" r="2.300"/></svg>';
      const darMi = () => dok || innerWidth < 720 || innerHeight < 480;   // parmakla oynanırken ve küçük pencerede köşede tek ayar düğmesi durur
      let kay = null;   // sürüm yazısı: dokununca hazır varlıkların kaynakları açılır
      if (surum) {
        const v = kaynak ? kay = dg(kutu, () => kaynakAc()) : kutu.appendChild(document.createElement('span'));
        v.textContent = 'v' + surum; v.style.cssText = 'min-width:0;opacity:.75;font-weight:500;font-size:12px' + (kaynak ? ';background:none;border-color:transparent;text-shadow:0 0 4px #000,0 0 4px #000' : '');
      }
      const dilSec = () => { en = !en; bellek.clear(); sakla('dil', en ? 'en' : 'tr'); yaz(); gez(document.body); if (O.degisti) O.degisti(); };
      if (gizlilik) dg(kutu, () => metin(en ? 'Privacy' : 'Gizlilik', gizlilik[en ? 1 : 0])).className = 'giz';
      const dil = dg(kutu, dilSec);
      dg(kutu, () => sesSec(-0.1)).textContent = '-';
      const sy = document.createElement('span'); kutu.appendChild(sy);
      dg(kutu, () => sesSec(0.1)).textContent = '+';
      const pk = yap(pay || { right: '8px', bottom: '8px' }); let kop = 0;
      const pb = dg(pk, async () => {
        const t = T(paylas()), s = t + ' ' + adres; kop = performance.now() + 2000;
        if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: t, url: adres }); return; } catch (e) { if (e.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(s); } catch (e) { const a = document.createElement('textarea'); a.value = s; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
      });
      function sesSec(d) { ses = Math.min(1, Math.max(0, Math.round((ses + d) * 10) / 10)); sakla('ses', String(ses)); uygula(); yaz(); }
      function yaz() { if (kay) kay.textContent = 'v' + surum + (en ? ' · credits' : ' · kaynaklar'); dil.textContent = en ? 'Türkçe' : 'English'; const gz = kutu.querySelector('.giz'); if (gz) gz.textContent = en ? 'Privacy' : 'Gizlilik'; ayar.setAttribute('aria-label', en ? 'Settings' : 'Ayarlar'); sy.textContent = (en ? 'Volume ' : 'Ses ') + Math.round(ses * 10); document.documentElement.lang = en ? 'en' : 'tr'; }
      yaz(); gez(document.body); gozcu.observe(document.body, { subtree: true, childList: true, characterData: true });
      const parmak = d => { if (d === dok) return; dok = d; document.body.classList.toggle('dok', d); bellek.clear(); gez(document.body); };
      addEventListener('touchstart', () => parmak(true), { capture: true, passive: true });
      addEventListener('keydown', e => { if (e.isTrusted && (e.key.length === 1 || /^(Arrow|Enter|Escape|Tab)/.test(e.key)) && !/^(INPUT|TEXTAREA)$/.test(e.target.nodeName)) parmak(false);   /* telefonun ses tuşu klavye sayılmaz */ }, true);
      // Android geri tuşu oyun sırasında sayfayı kapatmaz, oyunu durdurur (Esc); menüde ve durdurulmuşken olağan çalışır
      let dokundu = false;
      const iz = () => { if (dokundu && (pencere || !menude()) && !(history.state && history.state.fo)) try { history.pushState({ fo: 1 }, ''); } catch (e) { dokundu = false; /* çerçeve izin vermezse olağan geri */ } };
      addEventListener('touchend', () => { dokundu = true; iz(); }, { capture: true, passive: true });
      const geriWeb = () => { if (dokundu && (pencere || !menude())) for (const t of ['keydown', 'keyup']) { const e = new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); e.dokunmatik = true; window.dispatchEvent(e); } };
      addEventListener('popstate', geriWeb); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) geriWeb(); });
      (function kare() {
        iz();
        const g = menude() ? 'flex' : 'none'; if (kutu.style.display !== g) kutu.style.display = g;
        if (kutu.classList.contains('dar') !== darMi()) kutu.classList.toggle('dar');
        if (ust && g === 'flex') { const m = Math.round(ust()) + 'px'; if (kutu.style.marginTop !== m) kutu.style.marginTop = m; }
        const p = paylas && paylas() ? 'flex' : 'none'; if (pk.style.display !== p) pk.style.display = p;
        if (p === 'flex') { const y = performance.now() < kop ? (en ? 'Copied' : 'Kopyalandı') : (en ? 'Share score' : 'Skoru paylaş'); if (pb.textContent !== y) pb.textContent = y; }
        requestAnimationFrame(kare);
      })();
    },
  };
})();
