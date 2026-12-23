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
  const O = window.Ortak = {
    T, eksik, get dok() { return dok; }, get en() { return en; }, degisti: null,
    ses(ac) { const g = ac.createGain(); g.connect(ac.destination); cikislar.push(g); uygula(); return g; },   // AudioContext çıkışı yerine buna bağlanılır
    kur({ menude, paylas, adres, kose, pay, ust, kaynak }) {   // ust: duraklatınca köşedeki göstergenin altına inmek için piksel
      const stil = document.createElement('style');
      stil.textContent = `
.ortak{position:fixed;z-index:40;display:none;gap:5px;align-items:center;font:600 13px system-ui,sans-serif;color:#fff}
.ortak button{font:inherit;color:#fff;background:rgba(22,25,36,.85);border:1.5px solid rgba(255,255,255,.45);border-radius:7px;min-width:32px;height:30px;padding:0 9px;cursor:pointer}
.ortak span{min-width:64px;text-align:center;text-shadow:0 0 4px #000,0 0 4px #000}`;
      stil.textContent += '.dk{display:none}.dok .dk{display:inline}.dok .kl{display:none}';   // .kl yalnız klavyede, .dk yalnız dokunmatikte görünür
      document.head.appendChild(stil); document.body.classList.toggle('dok', dok);
      const yap = yer => { const d = document.createElement('div'); d.className = 'ortak'; d.dataset.dilsiz = ''; Object.assign(d.style, yer); if (self !== top && yer.right && yer.bottom) d.style.right = '56px'; /* itch.io tam ekran düğmesi */ for (const o of ['pointerdown', 'mousedown', 'touchstart', 'click']) d.addEventListener(o, e => e.stopPropagation()); document.body.appendChild(d); return d; };
      const dg = (k, f) => { const b = document.createElement('button'); b.tabIndex = -1; b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', f); k.appendChild(b); return b; };
      const kutu = yap(kose || { right: '8px', top: '8px' });
      let kay = null;   // sürüm yazısı: dokununca hazır varlıkların kaynakları açılır
      if (surum) {
        const v = kaynak ? kay = dg(kutu, () => {
          const p = document.createElement('div'), k = document.createElement('div'); p.dataset.dilsiz = '';
          p.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);cursor:pointer';
          k.style.cssText = 'background:#161924;color:#fff;border:1.5px solid rgba(255,255,255,.4);border-radius:10px;padding:16px 22px;max-width:86vw;font:500 15px/1.6 system-ui,sans-serif;white-space:pre-line';
          k.textContent = (en ? 'Credits' : 'Kaynaklar') + '\n\n' + kaynak.join('\n'); p.appendChild(k); document.body.appendChild(p);
          const kapat = e => { e.stopImmediatePropagation(); e.preventDefault(); if (e.type === 'click' || e.type === 'keydown') { p.remove(); removeEventListener('keydown', kapat, true); } };
          for (const o of ['pointerdown', 'mousedown', 'touchstart', 'click']) p.addEventListener(o, kapat, o === 'touchstart' ? { passive: true } : undefined);
          addEventListener('keydown', kapat, true);
        }) : kutu.appendChild(document.createElement('span'));
        v.textContent = 'v' + surum; v.style.cssText = 'min-width:0;opacity:.75;font-weight:500;font-size:12px' + (kaynak ? ';background:none;border-color:transparent;text-shadow:0 0 4px #000,0 0 4px #000' : '');
      }
      const dil = dg(kutu, () => { en = !en; bellek.clear(); sakla('dil', en ? 'en' : 'tr'); yaz(); gez(document.body); if (O.degisti) O.degisti(); });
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
      function yaz() { if (kay) kay.textContent = 'v' + surum + (en ? ' · credits' : ' · kaynaklar'); dil.textContent = en ? 'Türkçe' : 'English'; sy.textContent = (en ? 'Volume ' : 'Ses ') + Math.round(ses * 10); document.documentElement.lang = en ? 'en' : 'tr'; }
      yaz(); gez(document.body); gozcu.observe(document.body, { subtree: true, childList: true, characterData: true });
      const parmak = d => { if (d === dok) return; dok = d; document.body.classList.toggle('dok', d); bellek.clear(); gez(document.body); };
      addEventListener('touchstart', () => parmak(true), { capture: true, passive: true });
      addEventListener('keydown', e => { if (e.isTrusted && !/^(INPUT|TEXTAREA)$/.test(e.target.nodeName)) parmak(false); }, true);
      // Android geri tuşu oyun sırasında sayfayı kapatmaz, oyunu durdurur (Esc); menüde ve durdurulmuşken olağan çalışır
      let dokundu = false;
      const iz = () => { if (dokundu && !menude() && !(history.state && history.state.fo)) try { history.pushState({ fo: 1 }, ''); } catch (e) { dokundu = false; /* çerçeve izin vermezse olağan geri */ } };
      addEventListener('touchend', () => { dokundu = true; iz(); }, { capture: true, passive: true });
      const geri = () => { if (dokundu && !menude()) for (const t of ['keydown', 'keyup']) { const e = new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); e.dokunmatik = true; window.dispatchEvent(e); } };
      addEventListener('popstate', geri); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) geri(); });
      (function kare() {
        iz();
        const g = menude() ? 'flex' : 'none'; if (kutu.style.display !== g) kutu.style.display = g;
        if (ust && g === 'flex') { const m = Math.round(ust()) + 'px'; if (kutu.style.marginTop !== m) kutu.style.marginTop = m; }
        const p = paylas && paylas() ? 'flex' : 'none'; if (pk.style.display !== p) pk.style.display = p;
        if (p === 'flex') { const y = performance.now() < kop ? (en ? 'Copied' : 'Kopyalandı') : (en ? 'Share score' : 'Skoru paylaş'); if (pb.textContent !== y) pb.textContent = y; }
        requestAnimationFrame(kare);
      })();
    },
  };
})();
