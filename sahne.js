// Kısa ara sahneler: oyunun kendi çizimi üstünde sinema bantları ve alt yazı. Dokunuş, tuş ya da oyun kolu düğmesi sahneyi hemen geçer.
// Oyun her karede Sahne.kare(dt) çağırır; true dönerse o kareyi sahne çizmiştir, oyun ilerletilmez.
//   Sahne.oyna([{ sure, yazi, gir(), kare(k, t, dt) }], { bitti(), koru })   k: karenin 0..1 ilerleyişi; koru: ilk kaç sn geçilemesin
//   Sahne.ilk('kor-izi', 'giris')   bu tarayıcıda ilk kez mi? (sorunca görüldü sayılır)
(function () {
  'use strict';
  const T = s => window.Ortak ? window.Ortak.T(s) : s, bellek = {};
  let kok = null, yz, noktalar, perde, a = null, sus = 0, pad = true;
  const saat = () => performance.now();
  function kur() {
    const st = document.createElement('style');
    st.textContent = `
.sahne{--b:max(30px,9vh);position:fixed;inset:0;z-index:50;display:none;overflow:hidden;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff;transition:opacity .22s}
.sahne i{position:absolute;left:0;right:0;pointer-events:none}
.sahne .golge{bottom:0;height:48%;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.72))}
.sahne .perde{inset:0;background:#000;opacity:0}
.sahne .bant{height:var(--b);background:#000;transition:transform .45s ease-out}
.sahne .ust{top:0;transform:translateY(-100%)} .sahne .altb{bottom:0;transform:translateY(100%)}
.sahne.acik .bant{transform:none}
.sahne p{position:absolute;left:50%;bottom:calc(var(--b) + 3.5vh);width:min(760px,calc(100vw - 36px));margin:0;transform:translateX(-50%);text-align:center;font-weight:700;font-size:clamp(18px,calc(8px + 1vw + 1.3vh),31px);line-height:1.35;letter-spacing:.2px;text-wrap:balance;text-shadow:0 2px 12px rgba(0,0,0,.95),0 0 3px #000;animation:sahneYazi .6s .2s both}
@keyframes sahneYazi{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
.sahne .gec{position:absolute;right:max(14px,env(safe-area-inset-right));top:0;height:var(--b);display:flex;align-items:center;font-weight:600;font-size:14px;opacity:.85}
.sahne .nk{position:absolute;left:max(16px,env(safe-area-inset-left));top:0;height:var(--b);display:flex;align-items:center;gap:6px}
.sahne .nk b{width:7px;height:7px;border-radius:50%;background:#fff;opacity:.28} .sahne .nk b.on{opacity:.95}`;
    document.head.appendChild(st);
    kok = document.createElement('div'); kok.className = 'sahne'; kok.dataset.dilsiz = '';
    kok.innerHTML = '<i class="golge"></i><i class="perde"></i><i class="bant ust"></i><i class="bant altb"></i><div class="nk"></div><div class="gec"></div>';
    document.body.appendChild(kok); perde = kok.querySelector('.perde'); noktalar = kok.querySelector('.nk');
    // sahne açıkken basışlar oyuna geçmez; bırakışlar geçer, tuş takılı kalmaz. Kapandıktan sonra aynı dokunuşun tıklaması da yutulur.
    const bas = e => {
      if (!a) { if (saat() < sus && e.type !== 'keydown') { e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'touchstart') e.preventDefault(); } return; }
      e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'touchstart') e.preventDefault();
      if (e.repeat || e.type === 'click' || e.type === 'mousedown' || e.type === 'touchstart') return;
      S.gec();
    };
    for (const o of ['pointerdown', 'mousedown', 'touchstart', 'click', 'keydown']) addEventListener(o, bas, o === 'touchstart' ? { capture: true, passive: true } : true);
  }
  function gir(i) {
    a.i = i; a.t = 0; const s = a.l[i], m = T(s.yazi || '');
    a.sure = Math.max(s.sure || 3, m ? 1.2 + m.length * 0.055 : 0);   // yazı okunacak kadar kalır
    if (yz) yz.remove(); yz = document.createElement('p'); yz.textContent = m; yz.setAttribute('aria-live', 'polite'); kok.appendChild(yz);
    [...noktalar.children].forEach((n, k) => n.classList.toggle('on', k <= i));
    if (s.gir) s.gir();
  }
  function kapat() {
    const f = a.bitti; a = null; sus = saat() + 260; kok.classList.remove('acik'); kok.style.opacity = 0;
    setTimeout(() => { if (!a) kok.style.display = 'none'; }, 260);
    if (f) f();
  }
  const dugme = () => { try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected && p.buttons.some(b => b.pressed)) return true; } catch (e) { /* izin yoksa kol yok sayılır */ } return false; };
  const S = window.Sahne = {
    get acik() { return !!a; }, get durum() { return a ? [a.i, a.l.length, +a.t.toFixed(2), yz.textContent] : null; },
    ilk(oyun, ad) {
      const k = 'fo_sahne_' + oyun + '_' + ad; if (bellek[k]) return false; bellek[k] = 1;
      try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); } catch (e) { /* saklanamazsa oturumda bir kez */ } return true;
    },
    oyna(l, o) {
      if (!kok) kur(); if (a) kapat(); o = o || {};
      a = { l, i: 0, t: 0, top: 0, bitti: o.bitti, koru: o.koru == null ? 0.35 : o.koru }; pad = true;
      kok.querySelector('.gec').textContent = T('Geç') + ' ▸'; noktalar.innerHTML = l.length > 1 ? '<b></b>'.repeat(l.length) : '';
      kok.style.display = 'block'; kok.style.opacity = 1; kok.offsetWidth; kok.classList.add('acik'); gir(0);
    },
    gec() { if (a && a.top >= a.koru) kapat(); },
    kare(dt) {
      if (!a) return false;
      a.t += dt; a.top += dt; const d = dugme(); if (d && !pad) { S.gec(); if (!a) return false; } pad = d;
      if (a.t >= a.sure) { if (a.i + 1 >= a.l.length) { kapat(); return false; } gir(a.i + 1); }
      // kareler arası kısa kararma
      const g = a.t < 0.3 ? 1 - a.t / 0.3 : a.sure - a.t < 0.22 ? 1 - (a.sure - a.t) / 0.22 : 0; perde.style.opacity = Math.min(1, Math.max(0, g)).toFixed(2);
      a.l[a.i].kare(Math.min(1, a.t / a.sure), a.t, dt); return true;
    },
  };
})();
