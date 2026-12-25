// Balta düellosu mantık testleri: node tests/test.js
'use strict';
const B = require('../mantik.js');
const C = B.C;
let passed = 0, failed = 0;
function ok(c, m) { if (!c) throw new Error(m); }
function test(name, fn) { try { fn(); passed++; console.log('GECTI  ' + name); } catch (e) { failed++; console.log('KALDI  ' + name + ': ' + e.message); } }
const N0 = { move: 0 };
function duo() { return new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'] }); }
function run(g, sec, fn) { for (let i = 0; i < Math.round(sec * 60); i++) { g.step(1 / 60, fn ? fn(g, i) : [N0, N0]); g.drain(); } }
function place(g, gap) { const m = B.STAGE / 2; g.f[0].x = m - gap / 2; g.f[1].x = m + gap / 2; }

test('menzilde_vurus_oldurur', () => {
  const g = duo(); place(g, C.reach - 10);
  run(g, 0.5, (g, i) => [i === 0 ? { hit: true } : N0, N0]);
  ok(g.f[0].score === 1 && g.phase === 'end' && g.f[1].st === 'olu', 'olmedi');
});

test('menzil_disi_iskalar_ve_toparlanir', () => {
  const g = duo(); place(g, C.reach + 30);
  let whiff = false;
  for (let i = 0; i < 30; i++) { g.step(1 / 60, [i === 0 ? { hit: true } : N0, N0]); if (g.drain().some(e => e.type === 'whiff')) whiff = true; }
  ok(whiff && g.f[0].st === 'toparla' && g.f[1].score === 0 && g.f[0].score === 0, 'iskalamadi');
});

test('kaldiris_suresi_ve_toparlanma', () => {
  const g = duo(); place(g, C.reach + 30);
  g.step(1 / 60, [{ hit: true }, N0]);
  run(g, C.windup - 0.03);
  ok(g.f[0].st === 'kaldir', 'erken vurdu');
  run(g, 0.05 + C.active);
  ok(g.f[0].st === 'toparla', 'toparlanmada degil');
  run(g, C.recover);
  ok(g.f[0].st === 'hazir', 'toparlanmadi');
});

test('erken_geri_adim_kurtarir_gec_kurtarmaz', () => {
  // menzil sınırında: kaldırışın başında geri adım kurtarır
  const g = duo(); place(g, C.reach - 4);
  run(g, 0.6, (g, i) => [i === 0 ? { hit: true } : N0, i === 2 ? { back: true } : N0]);
  ok(g.f[1].score === 0 && g.f[0].score === 0, 'erken geri adim kurtarmadi');
  // menzilin derininde ve son anda: kurtarmaz
  const h = duo(); place(h, C.reach - 30);
  const late = Math.round((C.windup - 0.04) * 60);
  run(h, 0.6, (g, i) => [i === 0 ? { hit: true } : N0, i === late ? { back: true } : N0]);
  ok(h.f[0].score === 1, 'gec geri adim kurtardi');
});

test('geri_adim_karsi_pencere_hizli_ve_hamleli', () => {
  const g = duo(); place(g, 200);
  run(g, C.backT + 0.03, (g, i) => [i === 0 ? { back: true } : N0, N0]);
  ok(g.f[0].win > 0, 'pencere acilmadi');
  const x0 = g.f[0].x;
  g.step(1 / 60, [{ hit: true }, N0]); g.drain();
  ok(g.f[0].fast === true, 'hizli degil');
  run(g, C.fastWindup + 0.01);
  ok(g.f[0].st === 'vur' || g.f[0].st === 'toparla', 'hizli kaldiris surmedi');
  ok(g.f[0].x - x0 > C.lunge * 0.9, 'hamle yok ' + (g.f[0].x - x0).toFixed(0));
  ok(g.f[0].stats.counters === 1, 'sayilmadi');
});

test('pencere_kapaninca_normal_kaldiris', () => {
  const g = duo(); place(g, 250);
  run(g, C.backT + C.window + 0.05, (g, i) => [i === 0 ? { back: true } : N0, N0]);
  g.step(1 / 60, [{ hit: true }, N0]);
  ok(g.f[0].fast === false, 'pencere kapali ama hizli');
});

test('iskalayan_cezalandirilir', () => {
  const g = duo(); place(g, C.reach + 25);
  // 1 ıskalar; 2 vuruş inince adım atıp vurur
  const strikeEnd = Math.round((C.windup + C.active) * 60) + 1;
  run(g, 1.4, (g, i) => [i === 0 ? { hit: true } : N0, i === strikeEnd ? { step: true } : (g.f[1].st === 'hazir' && i > strikeEnd + 5 && !g.f[1]._v ? (g.f[1]._v = 1, { hit: true }) : N0)]);
  ok(g.f[1].score === 1, 'ceza tutmadi');
});

test('cifte_olum', () => {
  const g = duo(); place(g, C.reach - 10);
  run(g, 0.5, (g, i) => [i === 0 ? { hit: true } : N0, i === 0 ? { hit: true } : N0]);
  ok(g.f[0].score === 0 && g.f[1].score === 0 && g.roundWinner === -1, 'cifte degil');
  run(g, C.pause + 0.1);
  ok(g.round === 2 && g.phase === 'duel', 'yeni tur yok');
});

test('kenardan_dusen_kaybeder_ve_sis_daralir', () => {
  const g = duo(); g.f[0].x = 10;
  run(g, 0.5, () => [{ move: -1 }, N0]);
  ok(g.f[1].score === 1 && g.f[0].st === 'dus', 'dusmedi');
  const h = duo();
  run(h, C.fogAt + 3);
  ok(h.edgeL > 30 && h.edgeR < B.STAGE - 30, 'sis daralmadi');
});

test('govdeler_gecemez', () => {
  const g = duo(); place(g, 60);
  run(g, 2, () => [{ move: 1 }, { move: 1 }]);
  ok(g.gap() >= C.half * 2 - 0.01, 'gectiler');
});

test('bes_balta_mac_biter', () => {
  const g = duo();
  for (let k = 0; k < 5; k++) { place(g, C.reach - 10); run(g, 0.4, (g, i) => [i === 0 ? { hit: true } : N0, N0]); run(g, C.pause + 0.05); }
  ok(g.state === 'over' && g.winner === 0 && g.f[0].score === 5, 'bitmedi ' + g.f[0].score);
});

test('ayni_tohum_ayni_mac', () => {
  const a = new B.Game({ seed: 8, ctrl: ['bot', 'bot'] }), b = new B.Game({ seed: 8, ctrl: ['bot', 'bot'] });
  run(a, 20); run(b, 20);
  ok(a.f[0].x === b.f[0].x && a.f[0].score === b.f[0].score && a.round === b.round, 'farkli');
});

test('bot_maclari_biter_ve_zorluk_sirali', () => {
  let w = 0;
  for (let s = 1; s <= 20; s++) {
    const g = new B.Game({ seed: s, ctrl: ['bot', 'bot'], skill: [2, 0] });
    let n = 0; while (g.state === 'play' && n < 60 * 600) { g.step(1 / 60); g.drain(); n++; }
    ok(g.state === 'over', 'bitmedi');
    for (const f of g.f) ok(isFinite(f.x), 'konum bozuk');
    if (g.winner === 0) w++;
  }
  ok(w >= 15, 'zor kolayi yenmeli ' + w);
});

function spam(skill) {
  let w = 0;
  for (let s = 1; s <= 10; s++) {
    const g = new B.Game({ seed: s, ctrl: ['oyuncu1', 'bot'], skill: [1, skill] });
    let n = 0; while (g.state === 'play' && n < 60 * 600) { g.step(1 / 60, [g.gap() < C.reach + 20 ? { hit: true } : { move: 1 }, null]); g.drain(); n++; }
    if (g.winner === 0) w++;
  }
  return w;
}
test('surekli_vurmak_normalde_yetmez_zorda_hic', () => {
  const n = spam(1), z = spam(2);
  ok(n <= 4, 'normalde spam kazaniyor ' + n);
  ok(z <= 1, 'zorda spam kazaniyor ' + z);
});

test('korkuluk_dusurmez', () => {
  const g = new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'], guard: [true, false] }); g.f[0].x = 10;
  run(g, 0.6, () => [{ move: -1 }, N0]);
  ok(g.f[0].st !== 'dus' && g.f[1].score === 0 && g.f[0].x >= 0, 'korkuluklu dustu');
  run(g, 0.3, (g, i) => [i === 0 ? { back: true } : N0, N0]);
  ok(g.f[0].st !== 'dus' && g.f[1].score === 0, 'geri adimla dustu');
});

test('silah_menzilleri', () => {
  const W = B.WEAPONS, mk = (w) => new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'], weapons: w });
  const swing = (g) => run(g, 0.5, (g, i) => [i === 0 ? { hit: true } : N0, N0]);
  let g = mk([1, 0]); place(g, W[1].reach - 4); swing(g);
  ok(g.f[1].st === 'olu', 'mizrak uzaktan vurmadi');
  g = mk([0, 0]); place(g, W[1].reach - 4); swing(g);
  ok(g.f[1].st !== 'olu', 'balta mizrak mesafesinden vurdu');
  g = mk([1, 0]); place(g, W[1].min - 10); swing(g);
  ok(g.f[1].st !== 'olu', 'mizragin dibi kor degil');
  g = mk([2, 0]); place(g, W[2].reach + 6); swing(g);
  ok(g.f[1].st !== 'olu', 'kilic menzil disindan vurdu');
  g = mk([2, 0]); place(g, W[2].reach - 4); swing(g);
  ok(g.f[1].st === 'olu', 'kilic menzilde vurmadi');
});

test('silah_eslesmeleri_dengeli', () => {
  // Zor bot-bot, taraflar yarı yarıya: hiçbir silah eşleşmesi 40 maçta %25'ten az ya da %75'ten çok kazanmasın
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
    let wa = 0;
    for (let s = 1; s <= 40; s++) {
      const sw = s % 2 === 0;
      const g = new B.Game({ seed: 1000 + s * 13, ctrl: ['bot', 'bot'], skill: [2, 2], weapons: sw ? [b, a] : [a, b] });
      let n = 0; while (g.state === 'play' && n < 60 * 900) { g.step(1 / 60); g.drain(); n++; }
      if (sw ? g.winner === 1 : g.winner === 0) wa++;
    }
    ok(wa >= 10 && wa <= 30, B.WEAPONS[a].ad + '-' + B.WEAPONS[b].ad + ' ' + wa + '/40');
  }
});

test('firlatma_oldurur_ve_iskalar', () => {
  const mk = () => new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'] });
  let g = mk(); place(g, 170); run(g, 1.2, (g, i) => [i === 0 ? { thr: true } : N0, N0]);
  ok(g.f[1].st === 'olu' && g.f[0].score === 1, 'firlatilan balta oldurmedi');
  g = mk(); place(g, 280); run(g, 1.1, (g, i) => [i === 0 ? { thr: true } : { hit: true }, N0]);
  ok(g.f[1].st !== 'olu' && g.f[0].axe && g.f[0].stats.swings === 0, 'menzil disi oldurdu ya da elsiz vurdu');
  run(g, 1.5, () => [N0, N0]); ok(!g.f[0].axe, 'balta donmedi');
});
test('ileri_adim_altindan_gecer', () => {
  const g = new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'] }); place(g, 180);
  run(g, 1.3, (g, i) => { const a = g.f[0].axe; return [i === 0 ? { thr: true } : N0, a && !a.back && g.f[1].x - a.x < 45 ? { step: true } : N0]; });
  ok(g.f[1].st !== 'olu' && g.f[1].stats.ducks === 1, 'altindan gecemedi');
});
test('havada_carpisir', () => {
  const g = new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'] }); place(g, 200);
  run(g, 1.2, (g, i) => i === 0 ? [{ thr: true }, { thr: true }] : [N0, N0]);
  ok(g.f[0].st !== 'olu' && g.f[1].st !== 'olu' && g.f[0].score + g.f[1].score === 0, 'carpisma olmadi');
});

// ---- donmuş göl
function gol() { return new B.Game({ seed: 4, ctrl: ['oyuncu1', 'oyuncu2'], arena: 1 }); }
test('buzda_birakinca_kayar_kopruda_durur', () => {
  const kay = g => { place(g, 300); run(g, 0.4, () => [{ move: 1 }, N0]); const x = g.f[0].x; run(g, 1.2); return g.f[0].x - x; };
  const a = kay(duo()), b = kay(gol());
  ok(Math.abs(a) < 1.6 && b > 12 && b < 40, `kopru ${a.toFixed(1)} gol ${b.toFixed(1)}`);
});
test('buzda_ters_basmak_frendir', () => {
  const g = gol(); place(g, 300); run(g, 0.4, () => [{ move: 1 }, N0]); run(g, 0.25, () => [{ move: -1 }, N0]);
  ok(g.f[0].v <= 0, 'v ' + g.f[0].v);
});
test('golde_kenar_erken_kirilir_ve_suya_dusulur', () => {
  const g = gol(); g.f[0].x = 60; g.f[1].x = 400; run(g, 14.5); ok(g.edgeL === 0, 'erken kirildi');
  run(g, 6.5); ok(g.f[0].stats.falls === 1 && g.f[1].score === 1, 'dusmedi');
});
test('golde_tur_basinda_hiz_sifirlanir', () => {
  const g = gol(); place(g, C.reach - 30); run(g, 0.5, (g, i) => [i === 0 ? { hit: true } : N0, { move: 1 }]); g.f[0].v = 80;
  run(g, C.pause + 0.05); ok(g.round === 2 && g.f[0].v === 0 && g.f[1].v === 0, 'hiz kaldi');
});
test('golde_bot_kendi_kendine_suya_dusmez', () => {
  let d = 0, t = 0;
  for (let s = 1; s <= 20; s++) { const g = new B.Game({ seed: s, ctrl: ['bot', 'bot'], skill: [1, 2], arena: 1 }); let n = 0; while (g.state === 'play' && n++ < 36000) g.step(1 / 60); ok(g.state === 'over', 'bitmedi'); d += g.f[0].stats.falls + g.f[1].stats.falls; t += g.round; }
  ok(d <= t * 0.05, d + '/' + t);
});

test('market_donanimi_kopyada_kalir_ve_birer_kez_kurtarir', () => {
  const ek = [{ menzil: 12, denge: 0.21, ayak: 0.12, nazar: 1, halat: 1, civi: 1 }, null], g = new B.Game({ seed: 4, ctrl: ['el', 'el'], ek });
  ok(g.f[0].w.reach === C.reach + 12 && B.WEAPONS[0].reach === C.reach && g.f[1].w === B.WEAPONS[0], 'ortak silah tablosu degisti');
  place(g, C.reach - 30); run(g, 0.6, (g, i) => [N0, i === 0 ? { hit: true } : N0]); ok(g.f[0].st !== 'olu' && g.f[0].nazar === 0 && g.f[1].score === 0, 'nazarlik tutmadi');
  g.f[0].x = -5; run(g, 0.02, () => [N0, N0]); ok(g.f[0].x > 0 && g.f[0].halat === 0 && g.phase === 'duel', 'halat tutmadi');
  g.f[0].x = -5; run(g, 0.02, () => [N0, N0]); ok(g.f[0].st === 'dus' && g.f[1].score === 1, 'halat iki kez tuttu');
});
test('market_donanimi_bot_dengesini_bozmaz', () => {
  const say = ek => { let k = 0, n = 0; for (let s = 1; s <= 60; s++) { const g = new B.Game({ seed: s, ctrl: ['bot', 'bot'], skill: [2, 2], ek }); let i = 0; while (g.state === 'play' && i++ < 60 * 600) g.step(1 / 60); n++; if (g.winner === 0) k++; } return k / n; };
  const a = say(null), b = say([{ menzil: 12, denge: 0.21, ayak: 0.12 }, null]); console.log('  donanimsiz ' + a.toFixed(2) + ', tam donanim ' + b.toFixed(2)); ok(b >= a - 0.08 && b < 0.97, a + ' / ' + b);
});

test('kolay_rakip_kor_vurusa_uyanir_ama_yenilir_kalir', () => {
  let w = 0; const N = 200;
  for (let i = 1; i <= N; i++) {
    const g = new B.Game({ seed: i * 17, ctrl: ['oyuncu1', 'bot'], skill: [1, 0], guard: [true, false] });
    for (let n = 0; g.state === 'play' && n < 36000; n++) { g.step(1 / 60, [{ move: 1, hit: n % 9 === 0 }, null]); g.drain(); }
    if (g.winner === 0) w++;
  }
  ok(w > N * 0.5 && w < N * 0.8, 'yuruyup durmadan vuran ' + w + '/' + N + ' kazandi');
});

console.log(`SONUC: ${passed} gecti, ${failed} kaldi`);
process.exit(failed ? 1 : 0);
