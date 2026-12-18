// İnsan benzeri basit oyuncu profilleri, 1. oyuncu yerine; rakip bot Kolay/Normal/Zor. Kullanım: node tools/profiller.js [mac]
'use strict';
const B = require('../mantik.js');
const N = Number(process.argv[2] || 20);
const C = B.C;
// her profil: (oyun, ben, rakip, rng, dt) -> girdi
const P = {
  // rastgele basar, yavaş tepki
  acemi: (g, me, op, r, dt, mem) => {
    mem.t = (mem.t || 0) - dt;
    if (mem.t <= 0) { mem.t = 0.3 + r() * 0.5; mem.a = r(); }
    const gap = g.gap();
    if (mem.a < 0.25 && gap < C.reach + 30) return { hit: true };
    if (mem.a < 0.35) return { back: true };
    return { move: gap > C.reach + 20 ? 1 : (r() < 0.5 ? -1 : 0) };
  },
  // sürekli vurur ve ilerler (spam)
  vurucu: (g, me, op, r) => (g.gap() < C.reach + 20 ? { hit: true } : { move: 1 }),
  // her kaldırışta geri adım, sonra karşı atak (insan tepkisi 0.22 sn)
  karsici: (g, me, op, r, dt, mem) => {
    if (op.st === 'kaldir') { mem.s = (mem.s || 0) + dt; if (mem.s > 0.22) return { back: true }; } else mem.s = 0;
    if (me.win > 0) return { hit: true };
    const gap = g.gap();
    return { move: gap > C.reach + 25 ? 1 : gap < C.reach + 5 ? -1 : 0 };
  },
  // yerinde bekler, menzile girene vurur (tepki 0.25)
  bekleyen: (g, me, op, r, dt, mem) => {
    const gap = g.gap();
    if (gap <= C.reach) { mem.s = (mem.s || 0) + dt; if (mem.s > 0.25) { mem.s = 0; return { hit: true }; } } else mem.s = 0;
    return { move: 0 };
  },
  // sürekli kaçar (geri adım)
  kacak: (g, me, op) => ({ back: true }),
  // iyi oyuncu: botun Zor zekâsı ama 0.2 sn insan tepkisi
  usta: null,
};
function play(name, diff, seed) {
  const g = new B.Game({ seed, ctrl: ['oyuncu1', 'bot'], skill: [2, diff], guard: [diff === 0, false] });   // oyundaki gibi: Kolay'da korkuluk
  if (name === 'usta') { g.bots[0] = new B.Bot(g, 0, 2); g.bots[0].react = 0.2; }
  const r = B.mulberry32(seed * 31), mem = {};
  let n = 0;
  while (g.state === 'play' && n < 60 * 600) {
    const inp = name === 'usta' ? null : [P[name](g, g.f[0], g.f[1], r, 1 / 60, mem), null];
    g.step(1 / 60, inp); g.drain(); n++;
  }
  return { win: g.winner === 0 ? 1 : 0, score: g.f[0].score, opp: g.f[1].score, time: n / 60, cnt: g.f[0].stats.counters };
}
console.log('profil    | zorluk | mac kazanma | tur (ben-rakip) | mac sn | karsi atak');
for (const name of Object.keys(P)) for (const diff of [0, 1, 2]) {
  let w = 0, s = 0, o = 0, t = 0, c = 0;
  for (let i = 1; i <= N; i++) { const x = play(name, diff, i * 13 + diff); w += x.win; s += x.score; o += x.opp; t += x.time; c += x.cnt; }
  console.log(`${name.padEnd(9)} | ${['kolay ', 'normal', 'zor   '][diff]} | ${String(w).padStart(3)}/${N}      | ${(s / N).toFixed(1)}-${(o / N).toFixed(1)}         | ${(t / N).toFixed(0).padStart(4)}   | ${(c / N).toFixed(1)}`);
}
