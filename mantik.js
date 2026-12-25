// Balta düellosu — saf oyun mantığı (görünüm, ses, girdi yok). Node ve tarayıcıda çalışır.
// Kural: tek vuruş öldürür, savuşturma yok. Mesafe, ileri adım ve geri adım; geri adımdan sonraki kısa pencerede balta hızlı kalkar.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BD = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------------ sabitler (birim: sahne birimi, 1 birim = 0.5 piksel düşük çözünürlükte)
  const STAGE = 560;                 // sahne genişliği
  const C = {
    half: 12,                        // gövde yarı genişliği
    reach: 88,                       // merkezden merkeze vuruş menzili
    walkF: 88, walkB: 70,            // yürüme hızları
    windup: 0.26, active: 0.06, recover: 0.46,
    stepT: 0.18, stepD: 52,          // ileri adım
    backT: 0.20, backD: 66,          // geri adım
    stepCd: 0.12,                    // adım sonrası yeni adım beklemesi
    window: 0.35, fastWindup: 0.16,  // geri adım sonrası karşı pencere: balta hızlı kalkar
    lunge: 72,                       // karşı atakta kaldırış boyunca öne hamle (geri adımı kapatır)
    startGap: 210,
    fogAt: 20, fogSpeed: 14,         // 20 sn sonra kenarlar daralır
    // fırlatma: ip bağlı silah uçar, ıskalarsa geri çekilir; o sürede eller boş. İleri adım altından geçer.
    throwT: 0.42, throwV: 400, throwR: 230, pullV: 250, throwCd: 0.5,
    roundsToWin: 5,
    pause: 1.6,                      // tur arası
  };
  // Silahlar: menzil uzadıkça kaldırış ve toparlanma yavaşlar. walk/step yürüme ve ileri adımı ölçekler.
  // min: bu mesafeden yakına vuruş işlemez (mızrağın dibi kör). Kaldırış en az 0,26 sn: insan tepkisiyle kaçılabilsin.
  // Denge bot-bot ölçüldü (tools/silah.js): her eşleşme Normal ve Zor'da yaklaşık %35–65.
  const WEAPONS = [
    { id: 'balta', ad: 'Balta', reach: 88, windup: 0.26, recover: 0.46, fastWindup: 0.16, lunge: 72, walk: 1, step: 1 },
    { id: 'mizrak', ad: 'Mızrak', reach: 106, min: 56, windup: 0.36, recover: 0.66, fastWindup: 0.23, lunge: 58, walk: 0.85, step: 0.85 },
    { id: 'kilic', ad: 'Kılıç', reach: 74, windup: 0.26, recover: 0.32, fastWindup: 0.15, lunge: 74, walk: 1.15, step: 1.2 },
  ];

  // Arenalar. buz: hız birikir ve kayarak söner (akis: hıza yetişme, surt: ayak basmazken sönme, birim/sn²; vururken iki kat);
  // adım bitince kalan hız sürer. Kenarda su vardır; sis yerine buz kırılır.
  const ARENAS = [
    { id: 'kopru', ad: 'Köprü', fogAt: 20, fogSpeed: 14 },
    { id: 'gol', ad: 'Donmuş Göl', buz: true, akis: 420, surt: 170, artik: 60, fogAt: 15, fogSpeed: 11 },
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // durumlar: hazir | yuru | adim | geri | kaldir | vur | toparla | firlat | olu | dus
  function fighter(side, w) {
    return { side, w: WEAPONS[w] || WEAPONS[0], x: 0, dir: side === 0 ? 1 : -1, st: 'hazir', t: 0, win: 0, cd: 0, vx: 0, score: 0, fast: false, walk: 0, v: 0, axe: null, thr: 0,
      stats: { throws: 0, throwKills: 0, ducks: 0, swings: 0, whiffs: 0, kills: 0, counters: 0, backsteps: 0, steps: 0, falls: 0 } };
  }

  class Game {
    // opts: { seed, ctrl: ['oyuncu1'|'oyuncu2'|'bot', x2], skill: [0..2, 0..2], weapons: [0..2, 0..2], arena: 0|1 }
    constructor(opts = {}) {
      this.seed = opts.seed || 1;
      this.r = mulberry32(this.seed);
      this.ctrl = opts.ctrl || ['oyuncu1', 'bot'];
      this.skill = opts.skill || [1, 1];
      this.guard = opts.guard || [false, false];      // korkuluk (Kolay yardımı): bu taraf köprüden düşmez
      this.weapons = opts.weapons || [0, 0];
      this.arena = ARENAS[opts.arena] || ARENAS[0];
      this.f = [fighter(0, this.weapons[0]), fighter(1, this.weapons[1])];
      // market donanımı (yalnız bota karşı): silah kopyalanır, ortak tablo değişmez
      (opts.ek || []).forEach((e, i) => { if (!e) return; const f = this.f[i], w = f.w; f.w = Object.assign({}, w, { reach: w.reach + (e.menzil || 0), recover: w.recover * (1 - (e.denge || 0)), walk: w.walk * (1 + (e.ayak || 0)) }); f.nazar = e.nazar | 0; f.halat = e.halat | 0; f.civi = !!e.civi; });
      this.events = [];
      this.round = 0; this.state = 'play'; this.winner = -1;
      this.bots = this.f.map((f, i) => this.ctrl[i] === 'bot' ? new Bot(this, i, this.skill[i]) : null);
      this.startRound();
    }
    emit(type, data) { this.events.push(Object.assign({ type }, data || {})); }
    drain() { const e = this.events; this.events = []; return e; }

    startRound() {
      this.round++;
      this.rt = 0; this.edgeL = 0; this.edgeR = STAGE; this.phase = 'duel'; this.pt = 0; this.roundWinner = -2;
      const mid = STAGE / 2;
      this.f[0].x = mid - C.startGap / 2; this.f[1].x = mid + C.startGap / 2;
      for (const f of this.f) { f.st = 'hazir'; f.t = 0; f.win = 0; f.cd = 0; f.fast = false; f.walk = 0; f.v = 0; f.axe = null; f.thr = 0; }
      for (const b of this.bots) if (b) b.reset();
      this.emit('round', { n: this.round });
    }
    gap() { return this.f[1].x - this.f[0].x; }
    // arkada kalan yer; buzda geriye kayacağı yol da düşülür
    room(f) { const d = f.dir > 0 ? f.x - this.edgeL : this.edgeR - f.x; return this.arena.buz ? d - 12 - (f.v < 0 ? f.v * f.v / (2 * this.arena.surt) : 0) : d; }

    // inputs[i] = { move: -1|0|1 (rakibe göre: +1 ileri), step: bool, back: bool, hit: bool, thr: bool }
    step(dt, inputs) {
      if (this.state !== 'play') return;
      if (this.phase === 'end') {
        this.pt += dt;
        for (const f of this.f) this.tickState(f, dt, { move: 0 }, true);
        if (this.pt >= C.pause) {
          if (this.f.some(f => f.score >= C.roundsToWin)) {
            this.state = 'over'; this.winner = this.f[0].score > this.f[1].score ? 0 : 1;
            this.emit('over', { winner: this.winner });
          } else this.startRound();
        }
        return;
      }
      this.rt += dt;
      const fogAt = this.arena.fogAt;
      if (this.rt > fogAt) {
        const d = this.arena.fogSpeed * dt;
        this.edgeL = Math.min(this.edgeL + d, STAGE / 2 - 40); this.edgeR = Math.max(this.edgeR - d, STAGE / 2 + 40);
        if (this.rt - dt <= fogAt) this.emit('fog');
      }
      const inp = [0, 1].map(i => this.bots[i] ? this.bots[i].think(dt) : ((inputs && inputs[i]) || { move: 0 }));
      for (let i = 0; i < 2; i++) this.tickState(this.f[i], dt, inp[i], false);
      // gövdeler geçemez
      const minGap = C.half * 2;
      const g = this.gap();
      if (g < minGap) { const o = (minGap - g) / 2; this.f[0].x -= o; this.f[1].x += o; }
      this.resolveHits();
      if (this.phase !== 'end') this.tickAxes(dt);
      if (this.phase !== 'end') this.checkFalls();
    }

    tickState(f, dt, inp, frozen) {
      f.t += dt; f.cd = Math.max(0, f.cd - dt); f.win = Math.max(0, f.win - dt); f.thr = Math.max(0, f.thr - dt);
      const fwd = f.dir;
      if (this.arena.buz && f.st !== 'dus') this.slide(f, dt, frozen);
      switch (f.st) {
        case 'olu': case 'dus':
          if (f.st === 'dus') f.x += f.vx * dt;
          return;
        case 'adim': {
          const k = Math.min(1, f.t / C.stepT), prev = Math.min(1, (f.t - dt) / C.stepT);
          f.x += fwd * C.stepD * f.w.step * (ease(k) - ease(prev));
          if (f.t >= C.stepT) { this.toIdle(f); if (this.arena.buz) f.v = this.arena.artik; }
          return;
        }
        case 'geri': {
          const k = Math.min(1, f.t / C.backT), prev = Math.min(1, (f.t - dt) / C.backT);
          f.x -= fwd * C.backD * (f.w.back || 1) * (smooth(k) - smooth(prev));          // ağır başlar: son anda tepkiyle kaçmak zor
          if (f.t >= C.backT) { this.toIdle(f); if (this.arena.buz) f.v = -this.arena.artik; f.win = f.w.window || C.window; this.emit('window', { side: f.side }); }
          return;
        }
        case 'kaldir':
          if (f.fast) { const k = Math.min(1, f.t / f.w.fastWindup), prev = Math.min(1, (f.t - dt) / f.w.fastWindup); f.x += fwd * f.w.lunge * (ease(k) - ease(prev)); }
          if (f.t >= (f.fast ? f.w.fastWindup : f.w.windup)) { f.st = 'vur'; f.t = 0; f.hitDone = false; this.emit('strike', { side: f.side, fast: f.fast }); }
          return;
        case 'firlat':
          if (f.t >= C.throwT) {
            f.axe = { x: f.x + fwd * 16, d: 0, back: false, passed: false }; f.stats.throws++;
            this.emit('throw', { side: f.side }); this.toIdle(f);
          }
          return;
        case 'vur':
          if (f.t >= C.active) { f.st = 'toparla'; f.t = 0; if (!f.hitDone) { f.stats.whiffs++; this.emit('whiff', { side: f.side }); } }
          return;
        case 'toparla':
          if (f.t >= f.w.recover) this.toIdle(f);
          return;
      }
      // hazir / yuru
      if (frozen) return;
      if ((inp.hit || inp.thr) && f.axe) { if (!f.emptyT || this.rt - f.emptyT > 0.3 || this.rt < f.emptyT) { f.emptyT = this.rt; this.emit('empty', { side: f.side }); } inp = Object.assign({}, inp, { hit: false, thr: false }); }
      if (inp.thr && !inp.hit && f.thr <= 0) { f.st = 'firlat'; f.t = 0; f.win = 0; this.emit('aim', { side: f.side }); return; }
      if (inp.hit) {
        f.st = 'kaldir'; f.t = 0; f.fast = f.win > 0; f.stats.swings++;
        if (f.fast) f.stats.counters++;
        f.win = 0;
        this.emit('windup', { side: f.side, fast: f.fast });
        return;
      }
      if (inp.back && f.cd <= 0) { f.st = 'geri'; f.t = 0; f.stats.backsteps++; this.emit('back', { side: f.side }); return; }
      if (inp.step && f.cd <= 0) { f.st = 'adim'; f.t = 0; f.win = 0; f.stats.steps++; this.emit('dash', { side: f.side }); return; }
      const m = inp.move || 0;
      f.walk = m;
      f.st = m ? 'yuru' : 'hazir';
      const hedef = m * (m > 0 ? C.walkF : C.walkB) * f.w.walk;
      if (!this.arena.buz) f.x += fwd * hedef * dt;
      else if (m) { const d = this.arena.akis * (f.civi ? 1.6 : 1) * dt; f.v += Math.max(-d, Math.min(d, hedef - f.v)); }
    }
    // buzda kayma: f.v rakibe doğru hız; adım sırasında durur, ayak basmazken yavaşça söner
    slide(f, dt, frozen) {
      if (f.st === 'adim' || f.st === 'geri') { f.v = 0; return; }
      f.x += f.dir * f.v * dt;
      if (f.st !== 'yuru' || frozen) { const d = this.arena.surt * (f.st === 'hazir' || f.st === 'yuru' ? 1 : 2) * (f.civi ? 2.4 : 1) * dt; f.v = Math.abs(f.v) <= d ? 0 : f.v - Math.sign(f.v) * d; }
    }
    toIdle(f) { f.st = 'hazir'; f.t = 0; f.cd = C.stepCd; }

    resolveHits() {
      const g = this.gap();
      const hits = [false, false];
      for (let i = 0; i < 2; i++) {
        const a = this.f[i], b = this.f[1 - i];
        if (a.st === 'vur' && !a.hitDone && g <= a.w.reach && g >= (a.w.min || 0) && b.st !== 'olu' && b.st !== 'dus') hits[i] = true;
      }
      if (hits[0] && hits[1]) {
        for (const f of this.f) { f.hitDone = true; f.st = 'olu'; f.t = 0; }
        this.emit('double', {});
        this.endRound(-1);
        return;
      }
      for (let i = 0; i < 2; i++) if (hits[i]) {
        const a = this.f[i], b = this.f[1 - i];
        a.hitDone = true;
        if (b.nazar > 0) { this.nazarKir(b); return; }
        a.stats.kills++;
        const was = b.st;
        b.st = 'olu'; b.t = 0;
        this.emit('kill', { side: i, victim: 1 - i, counter: a.fast, victimState: was, x: b.x });
        a.score++;
        this.endRound(i);
        return;
      }
    }
    nazarKir(b) { b.nazar--; b.st = 'geri'; b.t = 0; b.v = 0; this.emit('nazar', { side: b.side, x: b.x }); }   // ölüm vuruşu boşa gider, vurulan geri sıçrar
    // uçan silahlar: giderken gövdeye değerse öldürür; ileri adım atan altından geçer; iki silah havada çarpışırsa ikisi de döner
    tickAxes(dt) {
      const [p, q] = this.f;
      for (const f of this.f) {
        const a = f.axe; if (!a) continue;
        if (a.back) {
          const d = f.x - a.x, s = C.pullV * dt;
          if (Math.abs(d) <= s + C.half) { f.axe = null; f.thr = C.throwCd; this.emit('catch', { side: f.side }); } else a.x += Math.sign(d) * s;
        } else { a.x += f.dir * C.throwV * dt; a.d += C.throwV * dt; if (a.d >= C.throwR) a.back = true; }
      }
      if (p.axe && q.axe && !p.axe.back && !q.axe.back && p.axe.x >= q.axe.x) { p.axe.back = q.axe.back = true; this.emit('clash', { x: (p.axe.x + q.axe.x) / 2 }); return; }
      const hit = this.f.map((f, i) => {
        const a = f.axe, o = this.f[1 - i]; if (!a || a.back || a.passed) return false;
        if ((a.x - o.x) * f.dir < -C.half) return false;
        if (o.st === 'adim') { a.passed = true; o.stats.ducks++; this.emit('duck', { side: 1 - i }); return false; }
        return true;
      });
      if (hit[0] && hit[1]) { for (const f of this.f) { f.st = 'olu'; f.t = 0; } this.emit('double', {}); this.endRound(-1); return; }
      for (let i = 0; i < 2; i++) if (hit[i]) {
        const a = this.f[i], b = this.f[1 - i], was = b.st;
        if (b.nazar > 0) { a.axe.back = true; this.nazarKir(b); return; }
        a.axe.back = true; a.stats.kills++; a.stats.throwKills++; b.st = 'olu'; b.t = 0;
        this.emit('kill', { side: i, victim: 1 - i, counter: false, thrown: true, victimState: was, x: b.x });
        a.score++; this.endRound(i); return;
      }
    }
    checkFalls() {
      for (const f of this.f) {
        if (f.st === 'olu' || f.st === 'dus') continue;
        if (this.guard[f.side]) { f.x = Math.max(this.edgeL, Math.min(this.edgeR, f.x)); continue; }
        if (f.halat > 0 && (f.x < this.edgeL || f.x > this.edgeR)) { f.halat--; f.x = f.x < this.edgeL ? this.edgeL + 26 : this.edgeR - 26; f.v = 0; this.emit('halat', { side: f.side }); continue; }
        if (f.x < this.edgeL || f.x > this.edgeR) {
          f.st = 'dus'; f.t = 0; f.vx = f.x < this.edgeL ? -60 : 60; f.stats.falls++;
          const o = this.f[1 - f.side]; o.score++;
          this.emit('fall', { side: f.side, x: f.x });
          this.endRound(o.side);
          return;
        }
      }
    }
    endRound(w) { this.phase = 'end'; this.pt = 0; this.roundWinner = w; this.emit('roundend', { winner: w, score: [this.f[0].score, this.f[1].score] }); }
  }
  function ease(k) { return 1 - (1 - k) * (1 - k); }
  function smooth(k) { return k * k * (3 - 2 * k); }

  // ------------------------------------------------------------------ bot
  // Ayak oyunu: rakibin menzil sınırında dolaş; rakip kaldırınca geri adım at ve pencerede karşı vur;
  // rakip toparlanırken ya da menzile yürürken vur. skill 0 kolay, 1 normal, 2 zor.
  const UYAN = 0.35;   // Kolay rakibin her boşa vuruşta uyanma olasılığı
  class Bot {
    constructor(game, side, skill) {
      this.g = game; this.side = side; this.skill = skill;
      this.react = [0.34, 0.29, 0.21][skill];   // insan aralığı: zorluk karar kalitesinden gelir
      this.greed = [0.4, 1.2, 2.0][skill];            // menzildeki rakibe saniyede vurma isteği
      this.poke = [0.2, 1.0, 1.4][skill];             // menzil sınırına "alan vuruşu" isteği (saniyede)
      this.read = [0.12, 0.8, 1.1][skill];               // önceden geri adım (saniyede)
      this.mistake = [0.8, 0.2, 0.05][skill];         // yanlış zamanda vurma (saniyede)
      this.focus = [0.45, 0.7, 1][skill];             // dikkat: dalgınken tehlikeyi görmez, menzile yürür
      this.reset();
    }
    reset() { this.seen = {}; this.plan = null; this.t = 0; this.want = 0.0; this.dodge = null; this.prefer = (this.g.f[this.side].w.reach + this.g.f[1 - this.side].w.reach) / 2 + 20 + this.g.r() * 30; this.myWind = false; if (this.backRate === undefined) { this.backRate = 0.3; this.pokeRate = 0.3; } }
    think(dt) {
      const out = this.karar(dt), g = this.g, me = g.f[this.side];
      // buzda fren: duracağı yer rakibin menziline giriyorsa ters bas (kolay bot kayıp gider)
      if (g.arena.buz && this.skill >= 1 && me.v > 12 && !out.hit && !out.step && !out.back && !out.thr && g.gap() - me.v * me.v / (2 * g.arena.surt) < this.prefer - 4 && g.f[1 - this.side].st !== 'toparla') out.move = -1;
      return out;
    }
    // rakip ara vermeden en az iki kez boşa vurdu mu? (yalnız Kolay kullanır)
    bosSay(op) {
      const n = op.stats.whiffs, t = this.g.rt; if (this.bos === undefined || t < this.bosT) { this.bos = n; this.bosT = t; this.bosN = 0; }
      if (n > this.bos) { this.uyan = this.g.r() < UYAN; this.bosN = t - this.bosT < 1.5 ? this.bosN + n - this.bos : 1; this.bos = n; this.bosT = t; } else if (t - this.bosT > 1.5) this.bosN = 0;
      return this.bosN >= 2 && this.uyan;
    }
    karar(dt) {
      const g = this.g, me = g.f[this.side], op = g.f[1 - this.side];
      const out = { move: 0, step: false, back: false, hit: false };
      const R = me.w.reach, OR = op.w.reach, mw = me.w, ow = op.w;   // benim ve rakibin silahı
      // rakibin geri adım eğilimini öğren: benim kaldırışıma geri adımla mı cevap verdi?
      if (me.st === 'kaldir' && !this.myWind) { this.myWind = true; this.answered = false; }
      if (this.myWind && !this.answered && op.st === 'geri') { this.answered = true; this.backRate = this.backRate * 0.7 + 0.3; }
      if (this.myWind && me.st === 'toparla') { if (!this.answered) this.backRate *= 0.8; this.myWind = false; }
      // rakibin menzil sınırından vurma eğilimini öğren
      const opWind = op.st === 'kaldir';
      if (opWind && !this.opWind) { const al = [0.15, 0.25, 0.35][this.skill]; this.pokeRate = this.pokeRate * (1 - al) + al * (g.gap() > OR - 6 ? 1 : 0); }
      this.opWind = opWind;
      // plan: ileri adım bitince hemen vur
      if (this.plan === 'adimvur' && (me.st === 'hazir' || me.st === 'yuru')) { this.plan = null; if (g.gap() <= R + 4) { out.hit = true; return out; } }
      if (me.st !== 'hazir' && me.st !== 'yuru') return out;
      const gap = g.gap();
      // uçan ya da fırlatılmak üzere olan silah: vaktinde ileri adımla altından geç (kolay bot çoğunlukla kaçıramaz)
      const oa = op.axe && !op.axe.back && !op.axe.passed ? op.axe : null;
      if (op.st === 'firlat' || oa) {
        if (this.dodge === null) this.dodge = g.r() < [0.3, 0.6, 0.85][this.skill] ? 0.05 + g.r() * 0.09 : -1;
        const eta = oa ? (gap - Math.abs(oa.x - op.x) - C.half) / C.throwV : 9;
        if (this.dodge > 0) { if (eta < this.dodge && me.cd <= 0) { out.step = true; return out; } if (!me.axe) return out; }
      } else this.dodge = null;
      if (me.axe) {                                     // eller boş: rakipten uzak dur
        const room = g.room(me);
        if (gap < OR + 34 && room > 24) out.move = -1;
        if (gap < OR + 14 && me.cd <= 0 && room > C.backD + 8 && g.r() < (1 + this.skill * 2) * dt) out.back = true;
        return out;
      }
      if (op.axe && op.st !== 'geri') {                 // rakip silahsız: üstüne git
        if (gap <= R - 8) { if (g.r() < (3 + this.skill * 4) * dt) out.hit = true; else out.move = 1; return out; }
        if (gap <= R + C.stepD * mw.step - 6 && me.cd <= 0 && g.r() < (1 + this.skill * 2.5) * dt) { this.plan = 'adimvur'; out.step = true; return out; }
        out.move = 1; return out;
      }
      if (me.thr <= 0 && gap > R + 45 && gap < C.throwR - 25 && op.st !== 'adim' && g.r() < [0.06, 0.16, 0.22][this.skill] * dt * (op.st === 'yuru' ? 1.6 : 1)) { out.thr = true; return out; }
      // uzun silahın dibi kör: rakip çok yakınsa önce açıl
      if (mw.min && gap < mw.min + 6) {
        const room0 = g.room(me);
        if (me.cd <= 0 && room0 > C.backD + 8 && g.r() < 0.5 + 0.25 * this.skill) out.back = true; else out.move = room0 > 30 ? -1 : 0;
        return out;
      }
      // Kolay: arka arkaya boşa sallayana uyanır; menzilin dışında bekler, iniş biter bitmez girer. Oyuncu durup düşününce yine dalgınlaşır.
      const uyanik = this.skill === 0 && this.bosSay(op);
      if (uyanik && op.st !== 'toparla') { if (op.st === 'vur' || gap > OR + 26) { out.move = op.st === 'vur' ? 0 : 1; return out; } if (g.room(me) > 40) { out.move = gap < OR + 14 ? -1 : 0; return out; } }
      // dalgınlık: arada bir dikkat dağılır; o sürede yalnız yürür ve gelişigüzel vurur
      this.ft = (this.ft || 0) - dt;
      if (this.ft <= 0) { this.ft = 0.6 + g.r() * 0.8; this.alert = g.r() < this.focus; }
      if (!this.alert && !uyanik && !(this.skill >= 1 && (op.st === 'kaldir' || op.st === 'toparla'))) {   // Normal belirgin hareketi yine görür
        if (g.r() < this.mistake * dt * 1.5 && gap < R + 40) { out.hit = true; return out; }
        out.move = gap > R - 20 ? 1 : 0; return out;
      }
      // rakibin durumunu tepki gecikmesiyle "görür"
      const key = op.st + ':' + (op.st === 'kaldir' ? 1 : 0);
      if (this.lastKey !== key) { this.lastKey = key; this.seenAt = g.rt; }
      const seenLong = g.rt - this.seenAt >= this.react;
      const r = g.r();
      // karşı pencere açıksa ve rakip toparlanıyorsa ya da menzildeyse vur
      if (me.win > 0 && gap <= R + mw.lunge + 6 && (op.st === 'toparla' || op.st === 'vur' || op.st === 'kaldir' && !op.fast)) { out.hit = true; return out; }
      // önceden okunan geri adımdan sonra: rakip pencereye yürüdüyse karşı atak
      if (this.plan === 'karsi') { if (me.win > 0 && gap <= R + mw.lunge - 6 && op.st !== 'geri') { this.plan = null; out.hit = true; return out; } if (me.win <= 0 && me.st !== 'geri') this.plan = null; }
      // rakip kaldırıyor ve menzildeyse: geri adım (tepki süresi geçince)
      if (op.st === 'kaldir' && seenLong) {
        const left = (op.fast ? ow.fastWindup : ow.windup) - op.t;
        const room = g.room(me);
        if (gap <= OR + C.stepD * 0.6 && left > 0.05 && room > C.backD + 8) { out.back = true; return out; }
      }
      // rakip kaldırıyor ama menzil dışındayım: ıskalayacak, yerimde bekle (vuruş anında cezalandıracağım)
      if (op.st === 'kaldir' && gap > OR + 2 + (op.fast ? ow.lunge : 0)) { this.punish = true; out.move = 0; return out; }
      if (this.punish && op.st === 'toparla') {                 // balta indi ve ıskaladı: şimdi gir
        this.punish = false;
        if (gap <= R - 4) { out.hit = true; return out; }
        if (gap <= R + C.stepD * mw.step - 6 && me.cd <= 0 && g.r() < [0.2, 0.8, 0.95][this.skill]) { this.plan = 'adimvur'; out.step = true; return out; }
      }
      if (op.st !== 'kaldir' && op.st !== 'vur') this.punish = false;
      // rakip karşı penceresindeyse: iyi bot ona yem olmaz (pencere menzili dışında bekler)
      if (op.win > 0 && op.st !== 'kaldir') {
        if (this.respect === undefined) this.respect = g.r() < [0.1, 0.4, 0.9][this.skill];
        if (this.respect) { out.move = gap < OR + ow.lunge + 10 ? -1 : 0; return out; }
      } else this.respect = undefined;
      // rakip toparlanıyorsa: yaklaşıp cezalandır (kolay bot çoğu zaman fırsatı kaçırır)
      if (op.st !== 'toparla') this.punishOk = undefined;
      else if (this.punishOk === undefined) this.punishOk = g.r() < (uyanik ? 0.75 : [0.3, 0.6, 1][this.skill]);
      if (op.st === 'toparla' && seenLong && this.punishOk) {
        const left = ow.recover - op.t;
        if (gap <= R - 2 && left > mw.windup * 0.8) { out.hit = true; return out; }
        if (gap <= R + C.stepD * mw.step && left > mw.windup + C.stepT * 0.7) { out.step = true; return out; }
        out.move = 1; return out;
      }
      const behind = g.room(me);
      const opBehind = g.room(op);
      const opIn = op.st === 'adim' || (op.st === 'yuru' && op.walk > 0);
      // okuma: rakip menzil sınırına geliyor, önceden geri adım at ve pencereyi kullan
      if (me.cd <= 0 && behind > C.backD + 12 && gap > OR - 8 && gap < OR + 26 && (opIn || op.st === 'hazir') && r < this.read * dt * (opIn ? 1.6 : 0.5)) { this.plan = 'karsi'; out.back = true; return out; }
      // rakip menzile giriyor: vuruş anında menzilde olacak mı?
      const willGap = gap - (opIn ? (op.st === 'adim' ? C.stepD * ow.step * 0.5 : C.walkF * ow.walk * mw.windup) : 0);
      if (seenLong && opIn && willGap <= R - 4 && r < this.greed * dt) { out.hit = true; return out; }
      // menzilde hazır rakip: vur (rakip geri adım atabilir; risk)
      if (gap <= R - 6 && op.st !== 'geri' && r < this.greed * dt * 0.6) { out.hit = true; return out; }
      // alan vuruşu: menzil sınırında ve rakip öne gelmeye meyilli (rakip geri adımcıysa az)
      const safe = 1 - Math.min(0.9, this.backRate * (this.skill >= 1 ? 1 : 0.3));
      if (gap > R - 6 && gap <= R + 14 && r < this.poke * dt * (opIn ? 1.5 : 0.4) * safe) { out.hit = true; return out; }
      // derin saldırı: ileri adım + vuruş (geri adımcıya karşı)
      if (this.skill >= 1 && me.cd <= 0 && (op.st === 'hazir' || op.st === 'yuru' && op.walk <= 0)) {
        if (me.cd <= 0 && gap > R && gap <= R + C.stepD * mw.step - 8 && r < dt * (0.4 + this.backRate * 1.6) * (this.skill === 2 ? 1.3 : 0.8) * (1 - Math.min(0.9, this.pokeRate * (this.skill === 2 ? 1.2 : 0.6)))) { this.plan = 'adimvur'; out.step = true; return out; }
      }
      // hata: rastgele vuruş
      if (r < this.mistake * dt && gap < R + 50) { out.hit = true; return out; }
      // kenara sıkıştıysa öne atıl
      if (behind < 40 && gap > R + 10 && me.cd <= 0) { out.step = true; return out; }
      // mesafe ayarı: zamanla sabırsızlanır; rakip kenardaysa baskı kurar
      this.t -= dt;
      if (this.t <= 0) {
        this.t = 0.25 + g.r() * 0.5;
        const imp = Math.min(40, g.rt * 3);
        this.prefer = (R + OR) / 2 + 18 + g.r() * 40 - imp - (opBehind < 90 ? 20 : 0);
        this.bait = g.r() < 0.15 * (this.skill + 1);
      }
      if (this.bait && gap > R + 4 && gap < R + 30) { out.move = 1; return out; }
      if (gap > this.prefer + 8) out.move = 1;
      else if (gap < this.prefer - 8 && behind > 60) out.move = -1;
      if (gap < R - 30 && op.st === 'hazir' && behind > 80 && r < 2 * dt) out.back = true;
      return out;
    }
  }

  return { STAGE, C, WEAPONS, ARENAS, Game, Bot, mulberry32 };
}));
