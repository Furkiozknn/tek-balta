// Gerçek zamanlı başlıksız Chrome'da ?olc=1 ölçümünü okur (DevTools protokolü, Node'un yerleşik WebSocket'i).
// Kullanım: node tools/fps.js "<sorgu>" [genislik] [yukseklik]
'use strict';
const { spawn } = require('child_process');
const os = require('os'), path = require('path'), fs = require('fs');
const q = process.argv[2] || '', w = process.argv[3] || 1280, h = process.argv[4] || 720;
const prof = path.join(os.tmpdir(), 'balta_fps_prof_' + process.pid);
const port = 9334;
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--mute-audio', `--remote-debugging-port=${port}`,
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', `--user-data-dir=${prof}`, `--window-size=${w},${h}`,
  `http://127.0.0.1:8768/index.html?olc=1&${q}`], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let page = null;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(250);
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); page = l.find(x => x.type === 'page'); } catch (e) { /* bekle */ }
  }
  if (!page) { console.log('OLC hata: sayfa yok'); ch.kill(); return; }
  await sleep(15000);
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0;
  const call = (method, params, sessionId) => new Promise(r => {
    const my = ++id;
    ws.addEventListener('message', function f(m) { const d = JSON.parse(m.data); if (d.id === my) { ws.removeEventListener('message', f); r(d); } });
    ws.send(JSON.stringify({ id: my, method, params: params || {}, sessionId }));
  });
  const att = await call('Target.attachToTarget', { targetId: page.id, flatten: true });
  const expr = 'document.title + " | gpu=" + (()=>{try{const c=document.createElement("canvas").getContext("webgl");const e=c.getExtension("WEBGL_debug_renderer_info");return c.getParameter(e.UNMASKED_RENDERER_WEBGL)}catch(x){return "?"}})()';
  const res = await call('Runtime.evaluate', { expression: expr }, att.result.sessionId);
  console.log(res.result.result.value);
  ws.send(JSON.stringify({ id: 2, method: 'Browser.close' }));
  await sleep(1500); ws.close();
  try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.log('profil silinemedi: ' + prof); }
})();
