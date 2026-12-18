const B=require('../mantik.js');
for (const sk of [[0,1],[1,1],[2,1],[2,0],[2,2],[0,0]]) { let w=[0,0], rounds=0, why={}, dur=0, rlen=[];
 for(let s=1;s<=40;s++){ const g=new B.Game({seed:s,ctrl:['bot','bot'],skill:sk}); let n=0, rs=0;
  while(g.state==='play'&&n<60*600){ g.step(1/60); n++; for(const e of g.drain()){ if(e.type==='kill') why[e.counter?'karsi':'oldurme']=(why[e.counter?'karsi':'oldurme']||0)+1; if(e.type==='fall') why.dusme=(why.dusme||0)+1; if(e.type==='double') why.cifte=(why.cifte||0)+1; if(e.type==='round') {rounds++; rs=n;} if(e.type==='roundend') rlen.push((n-rs)/60); } }
  if(g.winner>=0) w[g.winner]++; dur+=n/60; }
 rlen.sort((a,b)=>a-b);
 console.log(sk.join('v'), 'kazanan',w,'tur/mac',(rounds/40).toFixed(1),'mac sn',(dur/40).toFixed(0),'tur medyan sn',rlen[rlen.length>>1].toFixed(1), JSON.stringify(why)); }
