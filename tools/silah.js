// Silah eşleşme tablosu (bot-bot, taraflar yarı yarıya değişir): node tools/silah.js [mac_sayisi] [zorluk 0-2]
const BD = require('../mantik.js');
const N = +process.argv[2] || 40, sk = +(process.argv[3] ?? 2);
const W = BD.WEAPONS;
for (let a = 0; a < 3; a++) {
  let row = W[a].ad.padEnd(7);
  for (let b = 0; b < 3; b++) {
    let wa = 0, wb = 0, falls = 0, t = 0;
    for (let s = 1; s <= N; s++) {
      // taraf yanlılığını kaldır: yarısında yer değiştir
      const swap = s % 2 === 0;
      const g = new BD.Game({ seed: s * 7 + a * 100 + b * 1000, ctrl: ['bot', 'bot'], skill: [sk, sk], weapons: swap ? [b, a] : [a, b] });
      let n = 0; while (g.state === 'play' && n < 60 * 900) { g.step(1 / 60); for (const e of g.drain()) if (e.type === 'fall') falls++; n++; }
      t += n / 60;
      const aw = swap ? g.winner === 1 : g.winner === 0;
      if (aw) wa++; else wb++;
    }
    row += `  ${W[b].ad}:${String(wa).padStart(2)}-${String(wb).padEnd(2)}`;
  }
  console.log(row);
}
