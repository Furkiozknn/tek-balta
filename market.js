// Market: oyunda kazanılan kaynakla alışveriş. Seviye kilidi, kademe ve stok sınırı, takılan ürünler. Gerçek para yoktur.
// Ürünleri ve cüzdanı oyun verir (Market.kur); bu dosya kuralları ve ekranı taşır, bütün web oyunlarında aynıdır.
//   ürün: { id, grup, ad:[tr,en], acik:[tr,en], ikon | renk, fiyat:[{para:n}…], sv:[…], max, tur:'tek'|'kademe'|'stok', yer, kosul(), kd }
//   kd (kademe rozeti): yoksa standart · 'n' nadir · 'a' altın · 'e' efsane; efsane parayla alınmaz, yalnız kosul() ile açılır
//   gorsel (isteğe bağlı): ürünün resmi, 4:3; varsa kart resimli çizilir, resim gelmezse yerinde ikon ya da renk görünür. paralar da `gorsel` alabilir
//   tek: bir kez alınır, `yer` varsa takılıp çıkarılır · kademe: fiyat/sv dizisi kadar yükselir · stok: en çok `max` taşınır, kullanınca azalır
(function () {
  'use strict';
  const K = typeof window === 'undefined' ? globalThis : window;
  let a = null, kok = null, oncekiOdak = null, uyari = '';
  const bul = id => a.urunler.find(u => u.id === id), sahip = id => a.kayit().al[id] || 0;
  const tavan = u => u.max || (u.tur === 'kademe' ? u.fiyat.length : 1), son = (d, n) => d[Math.min(n, d.length - 1)];
  const esik = n => (a.adim || 50) * n * (n - 1) / 2;              // n. seviye için gereken toplam kazanç
  const seviye = xp => { let n = 1; while (xp >= esik(n + 1)) n++; return n; };
  // oyunun kendi seviyesi varsa a.sv() verir: { n, oran, not:[tr,en] }; yoksa toplam kazançtan hesaplanır
  const SV = () => a.sv ? a.sv().n : seviye(a.xp());
  function durum(u) {
    const n = sahip(u.id), sv = SV(), fiyat = son(u.fiyat, n), gerek = son(u.sv || [1], n), c = a.cuzdan();
    const eksik = Object.keys(fiyat).filter(p => (c[p] || 0) < fiyat[p]).map(p => [p, fiyat[p] - (c[p] || 0)]);
    const dolu = n >= tavan(u), kosul = !dolu && u.kosul ? u.kosul() : null;
    return { n, max: tavan(u), dolu, fiyat, gerek, kilit: !dolu && sv < gerek, kosul, eksik, alinir: !dolu && sv >= gerek && !kosul && !eksik.length };
  }
  function al(id) {
    const u = bul(id), d = u && durum(u); if (!d || !d.alinir) return false;
    a.ode(d.fiyat); const k = a.kayit(); k.al[id] = d.n + 1; if (u.yer) k.tak[u.yer] = id; a.kaydet(); return true;
  }
  function tak(id) { const u = bul(id), k = a.kayit(); if (!u || !u.yer || !sahip(id)) return false; if (k.tak[u.yer] === id) delete k.tak[u.yer]; else k.tak[u.yer] = id; a.kaydet(); return true; }
  function kullan(id, girdi) { const k = a.kayit(); if (!sahip(id) || k.kapali[id] && !girdi) return false; k.al[id]--; a.kaydet(); return true; }   // stoktan bir tane düşer; `girdi`: oyuna girmişti, arada kapatılsa da düşer
  const M = K.Market = {
    acik: false, durum: id => durum(bul(id)), sahip, seviye: SV, esik, al, tak, kullan,
    takili: yer => { const id = a.kayit().tak[yer]; return id && sahip(id) ? bul(id) : null; },
    hazir: id => sahip(id) > 0 && !a.kayit().kapali[id],
    // kayıt nesnesini eksik alanlarla tamamlar; bozuk ya da eski kayıt oyunu durdurmaz
    kayit: k => { k = k && typeof k === 'object' ? k : {}; for (const x of ['al', 'tak', 'kapali']) if (!k[x] || typeof k[x] !== 'object') k[x] = {}; return k; },
    kur(ayar) { a = ayar; return M; },
    ac, kapat, ciz,
  };
  if (typeof document === 'undefined') return;

  const EN = () => K.Ortak && K.Ortak.en, D = p => typeof p === 'string' ? p : p[EN() ? 1 : 0], Y = (t, e) => EN() ? e : t, S = n => n.toLocaleString(EN() ? 'en-US' : 'tr-TR');
  const IKON = {   // 24x24 çizimler
    motor: 'M4 10h2V8h3V6h6v2h2l2 3h2v5h-2v2h-9l-2-2H6v-2H4z', lastik: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10 5 5 0 010-10z', simsek: 'M13 2L4 14h6l-1 8 9-12h-6z',
    kalkan: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z', kalp: 'M12 21C5 15 2 12 2 8a5 5 0 0110-1 5 5 0 0110 1c0 4-3 7-10 13z', miknatis: 'M4 3h5v9a3 3 0 006 0V3h5v9a8 8 0 01-16 0zM4 6h5M15 6h5',
    alev: 'M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', duman: 'M7 19a4 4 0 01-1-7.9A5 5 0 0115 8a4 4 0 014 5 3 3 0 01-1 6z', yildiz: 'M12 2l3 7 7 .6-5.4 4.6L18.300 22 12 17.800 5.700 22l1.700-7.800L2 9.600 9 9z',
    gunes: 'M12 7a5 5 0 110 10 5 5 0 010-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.500L5.500 4l3 3L7 8.500zM15.500 17L17 15.500l3 3-1.500 1.500zM4 18.500l3-3L8.500 17l-3 3zM15.500 7l3-3L20 5.500l-3 3z',
    saat: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1 4h2v6l4 3-1 1.700-5-3.700z', tup: 'M9 2h6v3l2 2v13a2 2 0 01-2 2H9a2 2 0 01-2-2V7l2-2zM9 11h6v5H9z', isik: 'M9 21h6v-2H9zM12 2a7 7 0 00-4 12.700V17h8v-2.300A7 7 0 0012 2z',
    kilit: 'M6 10V7a6 6 0 0112 0v3h1v11H5V10zm3 0h6V7a3 3 0 00-6 0z', bomba: 'M10 8a7 7 0 100 14 7 7 0 000-14zM13 7l3-3 2 2-3 3zM18 3l1-2 1 2 2 1-2 1-1 2-1-2-2-1z', balta: 'M4 20L14 8l2 2L6 22zM12 3c4-2 8 0 9 4-1 4-4 6-8 5l3-3-4-3z', kitap: 'M4 3h7l1 1 1-1h7v16h-7l-1 1-1-1H4zM12 6v12',
    tas: 'M3 17l3-9 6-4 7 3 2 8-5 6H7z', kule: 'M5 22V9H4V3h3v2h3V3h4v2h3V3h3v6h-1v13h-5v-5h-4v5z', firca: 'M20 2L9 13l2 2L22 4zM8 14c-3 0-3 3-6 6 4 2 9 1 9-3z', nota: 'M9 3l11-2v14a3 3 0 11-2-2.800V6L11 7.500V18a3 3 0 11-2-2.800z', goz: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 3a4 4 0 110 8 4 4 0 010-8z', kutu: 'M3 7l9-5 9 5v10l-9 5-9-5zM12 12v9M3 7l9 5 9-5', kanat: 'M2 6c7-2 13 0 20 8-5-1-7 0-9 3-1-3-3-4-6-4 1-2-1-5-5-7z', tamam: 'M9.300 19.300L2.800 12.800 5.300 10.300l4 4L18.700 4.800l2.500 2.500z',
  };
  const KD = { s: ['Standart', 'Standard'], n: ['Nadir', 'Rare'], a: ['Altın', 'Gold'], e: ['Efsane', 'Legendary'] };
  const KDN = { s: ['erken açılır', 'opens early'], n: ['seviye atladıkça açılır', 'opens as you level up'], a: ['en gösterişlileri', 'the showiest ones'], e: ['parayla alınmaz, başarıyla açılır', 'not for sale, earned by a feat'] };
  const rozet = k => `<span class="mk-kd mk-${k}">${D(KD[k])}</span>`;
  const SA = () => D(a.seviyeAd || ['Seviye', 'Level']);
  const ikon = u => u.renk ? `<i class="mk-renk" style="background:${u.renk}"></i>` : `<svg viewBox="0 0 24 24"><path d="${IKON[u.ikon] || IKON.kutu}"/></svg>`;
  // resim, altındaki ikonun üstüne biner; yüklenince ikon gizlenir, yüklenmezse resim kalkar ve ikon kalır
  const geldi = new Set(), sakla = [], GS = g => geldi.has(g) ? ' geldi' : '', IMG = g => `<img src="${g}" alt="" decoding="sync" draggable="false">`;
  const sembol = p => p.gorsel ? `<span class="mk-pi${GS(p.gorsel)}"><i style="background:${p.renk}"></i>${IMG(p.gorsel)}</span>` : `<i style="background:${p.renk}"></i>`;
  // resmin köşesinde kilit ya da onay, altında kademe ve stok noktaları: okumadan da anlaşılır
  const resim = (u, d) => `<div class="mk-res${GS(u.gorsel)}">${ikon(u)}${IMG(u.gorsel)}${d.kilit || d.kosul ? `<svg class="mk-im" viewBox="0 0 24 24"><path d="${IKON.kilit}"/></svg>` : d.n && u.tur !== 'stok' && d.dolu ? `<svg class="mk-im mk-ok" viewBox="0 0 24 24"><path d="${IKON.tamam}"/></svg>` : ''}${d.max > 1 ? `<span class="mk-nk">${'<i class="d"></i>'.repeat(d.n)}${'<i></i>'.repeat(d.max - d.n)}</span>` : ''}</div>`;
  const para = p => a.paralar.find(q => q.id === p), PA = (p, n) => n === 1 && EN() ? D(para(p).ad).replace(/s$/, '') : D(para(p).ad), fiyatYazi = f => Object.keys(f).map(p => `<span class="mk-f">${sembol(para(p))}${S(f[p])} ${PA(p, f[p])}</span>`).join(' + ');

  function kart(u) {
    const d = durum(u), k = a.kayit(), takili = u.yer && k.tak[u.yer] === u.id; let dg = '', not = '';
    const sinir = u.tur === 'stok' ? Y('Stok ', 'Stock ') + d.n + '/' + d.max : u.tur === 'kademe' ? Y('Kademe ', 'Tier ') + d.n + '/' + d.max : d.n ? Y('Senin', 'Owned') : Y('Bir kez alınır', 'One-time');
    if (d.dolu && u.tur !== 'stok' && u.yer) dg = `<button data-tak="${u.id}" class="${takili ? 'on' : ''}">${takili ? Y('Kullanılıyor', 'In use') : Y('Kullan', 'Use')}</button>`;
    else if (d.dolu) dg = `<button disabled>${u.tur === 'stok' ? Y('Stok dolu', 'Stock full') : Y('Tamamlandı', 'Maxed')}</button>`;
    else {
      not = d.kilit && !(d.kosul && u.kd === 'e') ? Y(SA() + ' ' + d.gerek + ' gerekir, seninki ' + SV(), 'Needs ' + SA().toLowerCase() + ' ' + d.gerek + ', yours is ' + SV())
        : d.kosul ? D(d.kosul) : d.eksik.map(([p, n]) => S(n) + ' ' + PA(p, n) + Y(' eksik', ' short')).join(', ');
      dg = `<button data-al="${u.id}" ${d.alinir ? '' : 'disabled'}>${d.kilit || d.kosul ? '<svg viewBox="0 0 24 24"><path d="' + IKON.kilit + '"/></svg>' : ''}${fiyatYazi(d.fiyat) || (d.kosul || d.kilit ? Y('Kilitli', 'Locked') : Y('Al', 'Get'))}</button>`;
    }
    const ac = u.tur === 'stok' ? `<button data-kapali="${u.id}" class="mk-ince ${k.kapali[u.id] ? '' : 'on'}"${d.n ? '' : ' disabled style="visibility:hidden"'}>${k.kapali[u.id] ? Y('Sıradaki oyunda: kapalı', 'Next game: off') : Y('Sıradaki oyunda: açık', 'Next game: on')}</button>` : '';
    return `<div class="mk-kart mk-c${u.kd || 's'}${u.gorsel ? ' mk-g' : ''}${d.kilit || d.kosul ? ' kilitli' : ''}${takili ? ' takili' : ''}" data-id="${u.id}">${u.gorsel ? `${resim(u, d)}<div class="mk-ust"><b>${D(u.ad)}</b><em>${sinir}</em>` : `<div class="mk-ust">${ikon(u)}<div><b>${D(u.ad)}</b><em>${sinir}</em></div>`}${rozet(u.kd || 's')}</div><p>${D(u.acik)}</p><small${u.gorsel && Object.keys(d.fiyat).length > 1 ? ' class="mk-iki"' : ''}>${not || '&nbsp;'}</small><div class="mk-dg">${dg}${ac}</div></div>`;
  }
  function ciz() {
    if (!kok) return; const x = a.sv ? a.sv() : (xp => { const n = seviye(xp), b = esik(n), s = esik(n + 1); return { n, oran: (xp - b) / (s - b), not: ['Sonraki seviyeye ' + S(s - xp), 'Next level in ' + S(s - xp)] }; })(a.xp()), c = a.cuzdan(), kay = kok.querySelector('.mk-liste'), y = kay ? kay.scrollTop : 0;
    const odak = kok.contains(document.activeElement) && document.activeElement.closest('.mk-kart'), oid = odak && odak.dataset.id;
    kok.innerHTML = `<div class="mk-ic"><div class="mk-bas"><h2>${D(a.baslik || ['Market', 'Shop'])}</h2><div class="mk-cuz">${a.paralar.map(p => `<span>${sembol(p)}<b>${S(c[p.id] || 0)}</b> ${D(p.ad)}</span>`).join('')}</div>
<div class="mk-sv"><b>${SA()} ${x.n}</b><div><i style="width:${Math.round(x.oran * 100)}%"></i></div><small>${D(x.not)}</small></div><button class="mk-kapat" data-kapat aria-label="${Y('Kapat', 'Close')}">×</button></div>
<div class="mk-liste"><p class="mk-lej">${['s', 'n', 'a', 'e'].map(k => `<span>${rozet(k)} ${D(KDN[k])}</span>`).join('')}</p>${a.gruplar.map(g => { const l = a.urunler.filter(u => u.grup === g.id); return `<h3>${D(g.ad)}</h3>${g.not ? `<p class="mk-not">${D(g.not)}</p>` : ''}<div class="mk-izgara${l.some(u => u.gorsel) ? ' mk-gi' : ''}">${l.map(kart).join('')}</div>`; }).join('')}<p class="mk-not">${D(a.nasil)}</p></div></div>`;
    kok.querySelector('.mk-liste').scrollTop = y;
    const hedef = oid && kok.querySelector(`[data-id="${oid}"] button:not(:disabled)`); if (hedef) hedef.focus({ preventScroll: true });
  }
  function tikla(e) {
    const t = e.target.closest('button'); if (!t) { if (e.target === kok) kapat(); return; }
    if (t.dataset.kapat !== undefined) return kapat();
    let tamam = false;
    if (t.dataset.al) tamam = al(t.dataset.al); else if (t.dataset.tak) tamam = tak(t.dataset.tak);
    else if (t.dataset.kapali) { const k = a.kayit(), id = t.dataset.kapali; if (k.kapali[id]) delete k.kapali[id]; else k.kapali[id] = 1; a.kaydet(); tamam = true; }
    if (tamam) { if (a.ses) a.ses(t.dataset.al ? 'al' : 'tak'); if (a.degisti) a.degisti(); ciz(); if (t.dataset.al) { const k = kok.querySelector(`[data-id="${t.dataset.al}"]`); if (k) k.classList.add('yeni'); } }
  }
  function tus(e) {   // market açıkken oyun tuş almaz
    if (!M.acik) return; e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); return kapat(); }
    const yon = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!yon) return;
    e.preventDefault(); const l = [...kok.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); (l[(i + yon + l.length) % l.length] || l[0]).focus();
  }
  function ac() {
    if (!kok) {
      const r = a.renk || {}, st = document.createElement('style');
      st.textContent = `.mk{position:fixed;inset:0;z-index:45;display:none;justify-content:center;background:${r.perde || 'rgba(10,8,18,.78)'};color:${r.metin || '#fff'};text-align:left;touch-action:pan-y;user-select:none;-webkit-user-select:none;font-size:14px;line-height:1.35;letter-spacing:0;cursor:default}
.mk.on{display:flex}.mk *{box-sizing:border-box}.mk-ic{display:flex;flex-direction:column;width:min(1080px,100%);max-height:100%;padding:calc(10px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 0 calc(14px + env(safe-area-inset-left,0px));background:${r.zemin || '#1b1726'}}
.mk-bas{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;padding:2px 56px 10px 0;position:relative;border-bottom:1px solid ${r.cizgi || 'rgba(255,255,255,.14)'}}.mk h2{margin:0;font-size:24px;line-height:1.1;font-weight:800;color:${r.vurgu || '#ffd166'}}
.mk-cuz{display:flex;gap:6px 14px;flex-wrap:wrap}.mk-cuz span{white-space:nowrap}.mk-f{white-space:nowrap}.mk-cuz i,.mk-f i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.25)}.mk-cuz b{font-size:17px;font-variant-numeric:tabular-nums}
.mk-sv{flex:1 1 auto;display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}.mk-sv div{flex:1;min-width:40px;height:7px;border-radius:4px;background:${r.cizgi || 'rgba(255,255,255,.14)'};overflow:hidden}.mk-sv div i{display:block;height:100%;background:${r.vurgu || '#ffd166'}}.mk-sv small{opacity:.75;font-size:12px}
.dok .mk button{min-height:48px}.mk .mk-kapat{position:absolute;right:0;top:0;width:48px;height:48px;min-height:0;padding:0;font-size:26px;line-height:1;background:none;border:1.5px solid ${r.cizgi || 'rgba(255,255,255,.3)'};color:inherit}
.mk-liste{overflow-y:auto;scrollbar-width:thin;scrollbar-color:${r.cizgi || 'rgba(255,255,255,.3)'} transparent;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 5px calc(18px + env(safe-area-inset-bottom,0px)) 4px;flex:1}.mk h3{margin:14px 0 8px;font-size:15px;font-weight:700;letter-spacing:0;text-transform:none;color:inherit;opacity:.9}.mk .mk-not{margin:-4px 0 10px;font-size:13px;opacity:.72}.mk .mk-izgara+.mk-not{margin-top:14px}
.mk-izgara{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:10px}.mk-kart{display:flex;flex-direction:column;gap:6px;padding:11px 12px;border-radius:12px;background:${r.kart || 'rgba(255,255,255,.06)'};border:1.5px solid ${r.cizgi || 'rgba(255,255,255,.14)'}}.mk-kart.takili{box-shadow:inset 0 0 0 2px ${r.vurgu || '#ffd166'}}.mk-kart.kilitli .mk-ust>:not(.mk-kd),.mk-kart.kilitli p{opacity:.6}
.mk-ust{display:flex;gap:10px;align-items:center}.mk-ust svg{width:34px;height:34px;flex:none;fill:${r.vurgu || '#ffd166'};fill-rule:evenodd}.mk-renk{width:34px;height:34px;flex:none;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)}.mk-ust b{display:block;font-size:15.500px}.mk-ust em{font-style:normal;font-size:12px;opacity:.72}.mk-kart p{margin:0;font-size:13px;flex:1}.mk-kart small{font-size:12.500px;color:${r.uyari || '#ffb38a'}}
.mk-ust>div{flex:1;min-width:0}.mk-kd{flex:none;align-self:flex-start;padding:2px 7px;border-radius:5px;font-size:11px;line-height:1.35;font-weight:800;background:#5d6470;color:#fff}.mk-n{background:#1f62c9}.mk-a{background:#f2bd36;color:#2a1c00}.mk-e{background:#7a2bb8;box-shadow:0 0 0 1.5px #ffd98a}
.mk-lej{display:flex;flex-wrap:wrap;gap:5px 16px;margin:10px 0 0;font-size:12.500px}.mk-lej .mk-kd{white-space:nowrap}.mk-cn{border:2px solid #4b8df0}.mk-ca{border:4px double #e0a526}.mk-ce{border:2px solid #a45be0;outline:1.5px solid #e0a526;outline-offset:2px}
.mk-dg{display:flex;flex-direction:column;gap:6px}.mk button{font:inherit;font-weight:700;min-height:40px;padding:6px 12px;border-radius:9px;border:1.5px solid transparent;background:${r.vurgu || '#ffd166'};color:${r.vurguYazi || '#241a10'};cursor:pointer;letter-spacing:0;text-transform:none;box-shadow:none;width:auto;margin:0}.mk button svg{width:15px;height:15px;fill:currentColor;fill-rule:evenodd;vertical-align:-2px;margin-right:5px}
.mk-dg button:disabled{background:${r.cizgi || 'rgba(255,255,255,.12)'};color:inherit;opacity:.8;cursor:default}.mk-dg button[data-tak],.mk-dg .mk-ince{background:none;border-color:${r.vurgu || '#ffd166'};color:inherit}.mk-dg button[data-tak].on{background:${r.vurgu || '#ffd166'};color:${r.vurguYazi || '#241a10'}}.mk-dg .mk-ince{min-height:34px;font-weight:600;font-size:13px}.mk-dg .mk-ince:not(.on){opacity:.6}.mk button:focus-visible{outline:3px solid ${r.metin || '#fff'};outline-offset:2px}
.mk-gi{grid-template-columns:repeat(3,minmax(0,1fr))}.mk-kart.mk-g{position:relative;padding:0 0 11px;overflow:hidden}.mk-g>:not(.mk-res){margin-left:11px;margin-right:11px}.mk-g.takili{box-shadow:none}.mk-g.takili::after{content:'';position:absolute;inset:0;margin:0;border-radius:10px;box-shadow:inset 0 0 0 3px ${r.vurgu || '#ffd166'};pointer-events:none}
.mk-res{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:4/3;overflow:hidden;background:rgba(0,0,0,.22)}.mk-res>svg:first-child{width:38%;height:auto;fill:${r.vurgu || '#ffd166'};fill-rule:evenodd}.mk-res>.mk-renk{width:34%;height:auto;aspect-ratio:1}.mk img{pointer-events:none}.mk-res>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.mk-res.geldi>:first-child{visibility:hidden}.kilitli .mk-res>img{filter:brightness(.6) saturate(.75)}
.mk-im{position:absolute;left:7px;top:7px;width:30px;height:30px;padding:6px;border-radius:50%;background:rgba(18,10,38,.82);fill:#fff;fill-rule:evenodd}.mk-ok{background:#1b9c4b;box-shadow:0 0 0 2px #fff}.mk-nk{position:absolute;left:7px;bottom:7px;display:flex;gap:4px;padding:4px 6px;border-radius:9px;background:rgba(18,10,38,.72)}.mk-nk i{width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.75)}.mk-nk .d{background:${r.vurgu || '#ffd166'};box-shadow:none}
.mk-g .mk-ust{flex-wrap:wrap;gap:3px 6px}.mk-g .mk-ust b{flex:1 1 100%;line-height:1.2;overflow-wrap:anywhere}.mk-g .mk-ust em{flex:1 1 auto}.mk-g .mk-kd{align-self:center}.mk-g .mk-f{display:inline-block;white-space:normal}.mk-g .mk-dg button{padding-left:7px;padding-right:7px}
.mk .mk-pi{display:inline-block;position:relative;width:20px;height:20px;margin-right:4px;vertical-align:-5px}.mk-pi i{position:absolute;left:5px;top:5px;margin:0!important}.mk-pi img{position:absolute;inset:0;width:100%;height:100%}.mk-pi.geldi i{visibility:hidden}.mk-dg button:disabled .mk-pi{opacity:.75}
@media (min-width:640px) and (max-height:480px){.mk-gi{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:519px){.mk-gi{grid-template-columns:repeat(2,minmax(0,1fr))}.mk-gi .mk-iki{min-height:2.700em}
.mk-gi>.mk-g:last-child:nth-child(odd){grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr;gap:6px 0}.mk-gi>.mk-g:last-child:nth-child(odd)>.mk-res{grid-row:1/3;align-self:start;border-radius:0 0 10px 0}.mk-gi>.mk-g:last-child:nth-child(odd)>.mk-ust{margin-top:9px}.mk-gi>.mk-g:last-child:nth-child(odd)>small{grid-column:1/-1;min-height:0}.mk-gi>.mk-g:last-child:nth-child(odd)>.mk-dg{grid-column:1/-1;flex-direction:row}.mk-gi>.mk-g:last-child:nth-child(odd)>.mk-dg>button{flex:1}}
.mk-kart.yeni{animation:mkyeni .5s ease-out}@keyframes mkyeni{0%{background:${r.vurgu || '#ffd166'}}}@media (prefers-reduced-motion:reduce){.mk-kart.yeni{animation:none}}@media (max-width:560px){.mk-sv{flex-basis:100%}.mk h2{font-size:21px}}@media (max-height:430px){.mk-bas{padding-bottom:6px}.mk h3{margin:8px 0 6px}}`;
      document.head.appendChild(st); kok = document.createElement('div'); kok.className = 'mk'; kok.dataset.dilsiz = ''; document.body.appendChild(kok);
      kok.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG') { geldi.add(i.getAttribute('src')); i.parentNode.classList.add('geldi'); } }, true); kok.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
      for (const x of a.urunler.concat(a.paralar)) if (x.gorsel) { const i = new Image(); i.src = x.gorsel; sakla.push(i); }   // elde tutulur: alışverişte kart yeniden çizilince resim titremez
      kok.addEventListener('click', tikla); for (const o of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel', 'contextmenu']) kok.addEventListener(o, e => e.stopPropagation(), { passive: true });
    }
    oncekiOdak = document.activeElement; M.acik = true; kok.classList.add('on'); ciz(); kok.querySelector('.mk-kapat').focus({ preventScroll: true }); if (a.acildi) a.acildi();
  }
  function kapat() { if (!M.acik) return; M.acik = false; kok.classList.remove('on'); if (oncekiOdak && oncekiOdak.focus && oncekiOdak !== document.body) oncekiOdak.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); if (a.kapandi) a.kapandi(); }
  for (const o of ['keydown', 'keyup', 'keypress']) K.addEventListener(o, tus, true);
})();
