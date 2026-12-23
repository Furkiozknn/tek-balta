// Tarayıcı olay hattından klavye girdisi (DevTools Input.dispatchKeyEvent) ile tuş bağlantılarını sınar.
// Kullanım: node tools/girdi.js   (sunucu 8768'de açık olmalı)
'use strict';
const { spawn } = require('child_process');
const os = require('os'), path = require('path'), fs = require('fs');
const prof = path.join(os.tmpdir(), 'balta_girdi_prof_' + process.pid);
const port = 9335;
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`,
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--user-data-dir=${prof}`, '--window-size=1280,720',
  'http://127.0.0.1:8768/index.html'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEYS = { Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape'], KeyD: [68, 'd', 'd'], KeyA: [65, 'a', 'a'], KeyW: [87, 'w', 'w'], KeyS: [83, 's', 's'], KeyF: [70, 'f', 'f'],
  ArrowLeft: [37, 'ArrowLeft'], ArrowRight: [39, 'ArrowRight'], ArrowDown: [40, 'ArrowDown'], ArrowUp: [38, 'ArrowUp'] };
let ok = 0, bad = 0;
function check(c, m) { if (c) { ok++; console.log('GECTI  ' + m); } else { bad++; console.log('KALDI  ' + m); } }
(async () => {
  let page = null;
  for (let i = 0; i < 40 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch (e) { } }
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0, sid;
  const call = (method, params) => new Promise(r => {
    const my = ++id;
    ws.addEventListener('message', function f(m) { const d = JSON.parse(m.data); if (d.id === my) { ws.removeEventListener('message', f); r(d); } });
    ws.send(JSON.stringify({ id: my, method, params: params || {}, sessionId: sid }));
  });
  sid = (await call('Target.attachToTarget', { targetId: page.id, flatten: true })).result.sessionId;
  await sleep(1500);
  const ev = async e => (await call('Runtime.evaluate', { expression: e, returnByValue: true })).result.result.value;
  const key = async (code, type) => { const k = KEYS[code]; await call('Input.dispatchKeyEvent', { type, code, key: k[1], windowsVirtualKeyCode: k[0], nativeVirtualKeyCode: k[0], text: type === 'keyDown' ? k[2] : undefined }); };
  const down = c => key(c, 'keyDown'), up = c => key(c, 'keyUp');
  const tap = async c => { await down(c); await sleep(50); await up(c); };
  const G = '__tb.app.game';
  const still = `${G}.bots = ${G}.bots.map(b => b ? { think: () => ({ move: 0 }), reset() {} } : null), __tb.app.count = 0, true`;

  // 1) menü -> tek oyuncu, 1P tuşları
  check(await ev('__tb.app.screen') === 'menu', 'acilis menu');
  await ev('__tb.app.sel = 6'); const t0 = await ev('__tb.app.t'); await sleep(200);
  check(await ev('__tb.app.t') > t0 + 0.1, 'zorluk satiri secili menu cizimi calisiyor');
  await ev('localStorage.setItem("fo_sahne_tekbalta_giris", "1"), __tb.app.sel = 0');   // giriş sahnesi tuş sınamasını bekletmesin
  await tap('Enter'); await sleep(300);
  check(await ev('__tb.app.screen + "/" + __tb.app.mode') === 'oyun/tek', 'Enter ile tek oyuncu basladi');
  await ev(still); await sleep(100);
  let x0 = await ev(`${G}.f[0].x`);
  await down('KeyD'); await sleep(500); await up('KeyD');
  let x1 = await ev(`${G}.f[0].x`);
  check(x1 > x0 + 25, `D ile ileri yurudu (${(x1 - x0).toFixed(0)})`);
  await down('KeyA'); await sleep(400); await up('KeyA');
  check(await ev(`${G}.f[0].x`) < x1 - 15, 'A ile geri yurudu');
  await sleep(200);
  await down('KeyS'); await sleep(50); await up('KeyS'); await sleep(230);
  await tap('KeyF'); await sleep(80);
  let s = await ev(`${G}.f[0].stats`);
  check(s.backsteps === 1, 'S ile geri adim');
  check(s.swings === 1 && s.counters === 1, `geri adimdan sonra F = karsi atak (vurus ${s.swings}, karsi ${s.counters})`);
  await sleep(1100);
  await tap('KeyW'); await sleep(80);
  check((await ev(`${G}.f[0].stats`)).steps === 1, 'W ile ileri adim');
  await sleep(500);
  x0 = await ev(`${G}.f[0].x`);
  await down('ArrowRight'); await sleep(300); await up('ArrowRight');
  check(await ev(`${G}.f[0].x`) > x0 + 12, 'tek kiside sag ok da 1P yurutur');
  await tap('Enter'); await sleep(80);
  check((await ev(`${G}.f[0].stats`)).swings === 2, 'tek kiside Enter da 1P vurur');
  await sleep(900);
  await tap('Escape'); await sleep(150);
  check(await ev('__tb.app.paused') === true, 'Esc duraklatir');
  await tap('Enter'); await sleep(150);
  check(await ev('__tb.app.paused') === false, 'Enter devam ettirir');
  await sleep(100);
  check((await ev(`${G}.f[0].stats`)).swings === 2, 'devam ettiren Enter vurus sayilmadi');

  // 2) iki kişi: 2P okları ve Enter, 1P etkilenmez
  await ev('__tb.newGame("iki", 5), true'); await sleep(150); await ev('__tb.app.count = 0'); await sleep(50);
  x0 = await ev(`${G}.f[1].x`);
  await down('ArrowLeft'); await sleep(400); await up('ArrowLeft');
  check(await ev(`${G}.f[1].x`) < x0 - 20, '2P sol ok ile ileri (sola) yurudu');
  await sleep(150);
  await tap('ArrowDown'); await sleep(300);
  await tap('Enter'); await sleep(80);
  s = await ev(`${G}.f[1].stats`);
  check(s.backsteps === 1 && s.counters === 1, `2P asagi ok geri adim + Enter karsi atak (${s.backsteps}/${s.counters})`);
  const s0 = await ev(`${G}.f[0].stats`);
  check(s0.swings === 0 && s0.backsteps === 0, '1P 2P tuslarindan etkilenmedi');
  await sleep(1100);
  await tap('ArrowUp'); await sleep(80);
  check((await ev(`${G}.f[1].stats`)).steps === 1, '2P yukari ok ileri adim');

  // 3) maç sonu ve rövanş
  await sleep(600);
  await ev(`${G}.f[0].score = 4, ${G}.f[0].x = 240, ${G}.f[1].x = 310, true`);
  await tap('KeyF'); await sleep(3600);
  check(await ev(`${G}.state`) === 'over' && await ev(`${G}.winner`) === 0, 'besinci balta maci bitirdi');
  const g1 = await ev(`${G}.seed`);
  await tap('Enter'); await sleep(200);
  check(await ev(`${G}.state`) === 'play' && await ev(`${G}.f[0].score`) === 0, 'Enter ile rovans basladi');

  console.log(`SONUC: ${ok} gecti, ${bad} kaldi`);
  await call('Browser.close').catch(() => {});
  await sleep(1200); ws.close();
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.log('profil silinemedi: ' + prof); }
  process.exit(bad ? 1 : 0);
})();
