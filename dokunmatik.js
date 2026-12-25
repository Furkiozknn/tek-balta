// Telefon ve tablette ekran tuşları: dokunuşu klavye olayına çevirir, oyunun girdi kodu değişmez.
// Dokunmatik({ duzen: () => [{ ad, tus }] | null, cubuk: [sol, sağ, yukarı, aşağı], yer: düğme yerleri, dik: oyun dik ekranda da oynanır, "yan çevir" uyarısı çıkmaz })
(function () {
  'use strict';
  window.Dokunmatik = function (o) {
    const kok = document.createElement('div'), cub = document.createElement('div'), uc = document.createElement('div'), uyari = document.createElement('div');
    const stil = document.createElement('style');
    stil.textContent = `
#dok{position:fixed;inset:0;z-index:20;display:none;padding:0 0 env(safe-area-inset-bottom) env(safe-area-inset-left);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font:700 15px system-ui,sans-serif;color:#fff}
#dok .t{position:absolute;border-radius:50%;background:rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.6);display:flex;align-items:center;justify-content:center;text-align:center;box-sizing:border-box;padding:0 5px;line-height:1.1;text-shadow:0 1px 3px #000}
#dok .t.b{background:rgba(255,255,255,.45)}
#dok .c{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:rgba(0,0,0,.25);border:2px solid rgba(255,255,255,.4);box-sizing:border-box}
#dok .u{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(255,255,255,.45)}
#dokyan{position:fixed;inset:0;z-index:30;display:none;background:rgba(8,10,16,.94);color:#fff;font:700 24px system-ui,sans-serif;align-items:center;justify-content:center;text-align:center;line-height:1.6}
#dokyan small{display:block;font-weight:400;font-size:16px;opacity:.7}`;
    document.head.appendChild(stil);
    kok.id = 'dok'; cub.className = 'c'; uc.className = 'u'; kok.append(cub, uc);
    uyari.id = 'dokyan'; uyari.innerHTML = '<div>Telefonu yan çevir<small>ya da dokun: tam ekran</small></div>';
    document.body.append(kok, uyari);
    let dokundu = false, yonlendir = !o.dik, acik = false, imza = '', dugmeler = [], merkez = null, cubukParmak = null;
    const basili = new Set(), R = 56;
    const tus = (k, bas) => {
      if (!k || basili.has(k) === bas) return;
      if (bas) basili.add(k); else basili.delete(k);
      const e = new KeyboardEvent(bas ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true, cancelable: true });
      e.dokunmatik = true; window.dispatchEvent(e);
    };
    const birak = () => { [...basili].forEach(k => tus(k, false)); dugmeler.forEach(d => { d.parmak = null; d.el.classList.remove('b'); }); cubukParmak = null; merkez = null; cubukCiz(); };
    let payL = 0, payA = 0;
    const taban = () => [92 + payL, innerHeight - 88 - payA];
    function cubukCiz(x, y) {
      const m = merkez || taban(); let ux = m[0], uy = m[1];
      if (merkez && x !== undefined) { const dx = x - m[0], dy = y - m[1], l = Math.hypot(dx, dy) || 1, s = Math.min(1, R / l); ux += dx * s; uy += dy * s; }
      cub.style.left = m[0] + 'px'; cub.style.top = m[1] + 'px'; uc.style.left = ux + 'px'; uc.style.top = uy + 'px';
    }
    function cubukOynat(x, y) {
      let dx = x - merkez[0], dy = y - merkez[1], l = Math.hypot(dx, dy);
      if (l > R * 1.25) { merkez = [x - dx / l * R * 1.25, y - dy / l * R * 1.25]; dx = x - merkez[0]; dy = y - merkez[1]; l = R * 1.25; }
      const nx = l > 12 ? dx / l : 0, ny = l > 12 ? dy / l : 0, c = o.cubuk;
      tus(c[0], nx < -.38); tus(c[1], nx > .38); tus(c[2], ny < -(o.esikY || .38)); tus(c[3], ny > (o.esikY || .38)); cubukCiz(x, y);
    }
    const YER = o.yer || [[74, 74, 48], [172, 60, 36], [158, 152, 36], [64, 178, 36]];   // sağ alttan uzaklık ve yarıçap
    function kur(liste) {
      const eski = dugmeler;   // basılı tutulan düğme, liste değişince elden düşmesin
      eski.forEach(d => { if (d.tus === 'Escape' || liste.some(l => l.tus === d.tus)) return; if (d.parmak !== null) tus(d.tus, false); d.el.remove(); });
      dugmeler = liste.map((d, i) => ({ ...d, y: YER[i] })).concat([{ ad: 'II', tus: 'Escape', y: null }]).map(d => {
        const e = eski.find(e => e.tus === d.tus), el = e ? e.el : document.createElement('div'); if (!e) el.className = 't'; el.style.cssText = ''; el.textContent = d.ad; const r = d.y ? d.y[2] : 24; if (r < 36 && d.y) el.style.fontSize = '12.5px';
        el.style.width = el.style.height = r * 2 + 'px';
        el.style.right = `calc(${d.y ? d.y[0] - r : 8}px + env(safe-area-inset-right, 0px))`; if (d.y) el.style.bottom = `calc(${d.y[1] - r}px + env(safe-area-inset-bottom, 0px))`; else el.style.top = 'calc(8px + env(safe-area-inset-top, 0px))';
        if (!e) kok.appendChild(el); return { ...d, el, r, parmak: e ? e.parmak : null };
      });
    }
    kok.addEventListener('touchstart', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const d = dugmeler.find(d => { const b = d.el.getBoundingClientRect(); return d.parmak === null && Math.hypot(t.clientX - b.left - d.r, t.clientY - b.top - d.r) < d.r + 9; });
        if (d) { d.parmak = t.identifier; d.el.classList.add('b'); tus(d.tus, true); }
        else if (cubukParmak === null && t.clientX < innerWidth * .5) { cubukParmak = t.identifier; merkez = [t.clientX, t.clientY]; cubukOynat(t.clientX, t.clientY); }
      }
    }, { passive: false });
    kok.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === cubukParmak) cubukOynat(t.clientX, t.clientY); }, { passive: false });
    const bitti = e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === cubukParmak) { cubukParmak = null; merkez = null; o.cubuk.forEach(k => tus(k, false)); cubukCiz(); }
        dugmeler.forEach(d => { if (d.parmak === t.identifier) { d.parmak = null; d.el.classList.remove('b'); tus(d.tus, false); } });
      }
    };
    kok.addEventListener('touchend', bitti, { passive: false }); kok.addEventListener('touchcancel', bitti, { passive: false });
    window.addEventListener('touchstart', () => { dokundu = true; }, { capture: true, passive: true });
    window.addEventListener('keydown', e => { if (!e.dokunmatik && e.isTrusted) dokundu = false; }, true);
    window.addEventListener('blur', birak);
    let uyariDokunus = 0;
    uyari.addEventListener('click', async () => {
      if (++uyariDokunus > 1) yonlendir = false;
      setTimeout(() => { if (innerHeight > innerWidth) yonlendir = false; }, 1500);   // tam ekran olmadıysa oyun dik sürer
      try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { /* iPhone desteklemez: telefon elle çevrilir */ }
    });
    const parmakli = matchMedia('(pointer: coarse)');
    (function kare() {
      const dik = yonlendir && innerHeight > innerWidth && (dokundu || parmakli.matches);
      uyari.style.display = dik ? 'flex' : 'none'; window.Dokunmatik.dik = dik;   // uyarı açıkken oyun ilerlemez
      const liste = dokundu && !dik ? o.duzen() : null, a = !!liste;
      if (a) { const im = liste.map(d => d.ad).join(); if (im !== imza) { imza = im; kur(liste); } }
      if (a !== acik) { acik = a; birak(); kok.style.display = a ? 'block' : 'none'; }
      if (a) { const c = getComputedStyle(kok); payL = parseFloat(c.paddingLeft) || 0; payA = parseFloat(c.paddingBottom) || 0; }
      if (a && cubukParmak === null) cubukCiz();
      requestAnimationFrame(kare);
    })();
  };
})();
