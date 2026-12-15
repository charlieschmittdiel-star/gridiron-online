// Replay test for Gridiron Lab (football). Plays a game in a hidden browser with fixed dice, a frozen clock and a
// scripted player, and writes a fingerprint of the game's state after every frame. Same code => same fingerprints.
// Change the code, run it again, and compare: any difference shows the first frame where the game played out
// differently. Not part of the game; needs Playwright with Chromium (see README.md here).
//
//   node build/replay/replay.js OUT.json [options]        (from the repo root)
//     --page index.src.html   the page to test (index.html is the built one)
//     --frames 7200           how long (60 frames = one second of game time)
//     --seed 12345            the dice
//     --p2                    turn on 2-player couch mode and press player 2's keys too
//     --nodraw                switch drawing off: the game must play out exactly the same as with it on
//     --dumpAt N --dumpFile F save the full state at frame N (for compare.js --why)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d},has=k=>process.argv.includes(k);
const OUT=process.argv[2],PAGE=arg('--page','index.src.html'),FRAMES=+arg('--frames',7200),SEED=+arg('--seed',12345);
if(!OUT||OUT.startsWith('--')){console.log('usage: node build/replay/replay.js OUT.json [--page index.html] [--frames N] [--seed N] [--p2] [--nodraw]');process.exit(1)}
const ROOT=path.resolve(__dirname,'..','..');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
// a tiny local web server for the repo (pages must be served, not opened as files)
const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
 if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const BASE=`http://127.0.0.1:${server.address().port}`;
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1100,height:700}});
 await c.route(u=>!u.href.startsWith(BASE),r=>r.abort());   // no internet: nothing outside can change the run
 const p=await c.newPage();const errs=[];
 p.on('pageerror',e=>errs.push('PAGE ERROR '+e.message));p.on('console',m=>{if(m.type()=='error'&&!/ERR_FAILED/.test(m.text()))errs.push(m.text())});
 await p.addInitScript(seed=>{
  let s=seed;window.__reseed=v=>{s=v};
  Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  // test-only unlock: the access-code screen would cover the game
  localStorage.setItem('gddev','TEST-ABCD');localStorage.setItem('gdsl',JSON.stringify({c:'AAAAAAAAAAAA',d:'TEST-ABCD'}));
  // The fingerprint: G, P, the controlled defender and the selected receiver. Field names are sorted, objects shared by
  // reference are written once, and display-only values are left out: names starting with _ (screen positions,
  // animation smoothing), pbT (play-by-play banner), cv (crowd noise), rin (run-to-the-line picture).
  const VIEW=new Set(['pbT','cv','rin']);
  window.__state=()=>{const seen=new Map();let n=0;
   return JSON.stringify({G,P,cd,sel},function(k,v){if(k&&(k[0]=='_'||VIEW.has(k)))return undefined;
    if(v&&typeof v=='object'){if(v instanceof Node)return'#node';if(seen.has(v))return'#'+seen.get(v);seen.set(v,n++);
     if(v instanceof Map)return['#map',...v];if(v instanceof Set)return['#set',...v];
     if(!Array.isArray(v)){const o={};for(const kk of Object.keys(v).sort())o[kk]=v[kk];return o}}
    if(typeof v=='number'&&!isFinite(v))return'#'+v;return v})};
  window.__hash=()=>{const t=__state();let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)}return(h>>>0).toString(16)};
 },SEED);
 await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));  // time moves only when we say
 await p.goto(`${BASE}/${PAGE}`);await p.evaluate(()=>STORE_IDB);await p.clock.runFor(2000);
 if(has('--p2'))await p.evaluate(()=>{OPT.p2=1;try{optSave()}catch(e){}});
 await p.evaluate(v=>{__reseed(v);if(typeof rndSeed=='function')rndSeed(v);playNext()},SEED);await p.clock.runFor(500);
 // drawing: switched off, or watched for rolling the game's dice (it must never do that)
 await p.evaluate(nd=>{window.__diceInDraw=[];const d0=draw;
  draw=nd?function(){}:function(){const r0=typeof RND_S!='undefined'?RND_S:0;try{return d0.apply(this,arguments)}
   finally{if(typeof RND_S!='undefined'&&RND_S!==r0&&__diceInDraw.length<20)__diceInDraw.push(G.phase)}}},has('--nodraw'));
 // ---- the scripted player: its own seeded dice, never the game's ----
 let s2=SEED*7+1;const R=()=>{s2=(s2*1103515245+12345)%2147483648;return s2/2147483648};
 const held=new Set();const hold=async ks=>{for(const k of[...held])if(!ks.includes(k)){await p.keyboard.up(k);held.delete(k)}for(const k of ks)if(!held.has(k)){await p.keyboard.down(k);held.add(k)}};
 const box=await p.$eval('#c',e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});
 const hashes=[],log=[];let preT=0,lastPh='',plays=0,dragging=0,throws=0,lastMod='';
 for(let f=0;f<FRAMES;f++){
  await p.clock.runFor(16);
  const st=await p.evaluate(()=>{const m=document.getElementById('modal');return{h:__hash(),ph:G.phase,poss:G.poss,live:G.live,bst:P&&P.b&&P.b.st,t:P?P.t:0,ch:!!G.ch,
   modal:m.hidden?'':m.innerText.slice(0,60).replace(/\s+/g,' '),btn:m.hidden?0:m.querySelectorAll('button').length,sc:G.sc.join('-')}});
  hashes.push(st.h);
  if(has('--dumpAt')&&f==+arg('--dumpAt'))fs.writeFileSync(arg('--dumpFile'),await p.evaluate(()=>__state()));
  if(st.ph!=lastPh){if(st.ph=='post')plays++;lastPh=st.ph;preT=0}
  if(!st.live&&st.ph=='over'){log.push(`frame ${f}: game over ${st.sc}`);break}
  if(st.modal){ // a popup (coin toss, halftime...): the coin, else a "go on" button, else the last button
   if(st.modal!=lastMod){log.push(`frame ${f}: popup "${st.modal}"`);lastMod=st.modal}
   if(f%30==0){if(st.btn)await p.evaluate(()=>{const bs=[...document.querySelectorAll('#modal button')],oc=x=>x.getAttribute('onclick')||'';
     const pick=bs.find(x=>/coin\(/.test(oc(x)))||bs.find(x=>/continue|kick ?off|start|let.s play|back to the game|resume|^ok$|close|done|next play|play on/i.test(x.textContent.trim()))||bs[bs.length-1];pick.click()});
    else await p.keyboard.press('Escape')}
   continue}
  lastMod='';
  if(st.ph=='pre'){preT++;if(st.ch&&preT==30)await p.evaluate(()=>{const x=document.querySelector('#plays button');if(x)x.click()});
   if(preT==20+((R()*20)|0)&&R()<.5)await p.evaluate(i=>{const bs=[...document.querySelectorAll('#plays button[data-p],#plays button[data-d]')];if(bs.length)bs[Math.floor(i*bs.length)].click()},R());
   if(preT==60){await hold([]);await p.keyboard.press('Enter')}
   if(preT>200&&preT%60==0)await p.keyboard.press('Enter');
   continue}
  if(st.ph!='play')continue;
  if(f%15==0){const dirs=[[],['d'],['a'],['w'],['s'],['d','w'],['d','s'],['a','w']];await hold(dirs[(R()*dirs.length)|0])}
  if(f%23==0){const k=st.poss=='U'?' qezxc'[(R()*6)|0]:' efrg1'[(R()*6)|0];if(k&&R()<.35)await p.keyboard.press(k==' '?'Space':k)}
  if(has('--p2')&&f%17==0){const k='ijklu67890o'[(R()*11)|0];if(R()<.4)await p.keyboard.press(k)}
  if(st.poss=='U'&&st.bst=='qb'&&st.t>1.1&&!dragging&&R()<.04){ // throw: drag back on the field, let go a few frames later
   const x=box[0]+box[2]*(.3+R()*.4),y=box[1]+box[3]*(.3+R()*.4);await p.mouse.move(x,y);await p.mouse.down();
   await p.mouse.move(x-40-R()*120,y+(R()-.5)*120,{steps:3});dragging=5}
  if(dragging&&--dragging==0){await p.mouse.up();throws++}
 }
 await hold([]);
 const end=await p.evaluate(()=>({score:G.sc,quarter:G.q,clock:Math.round(G.clk),phase:G.phase,down:G.down}));
 const dice=await p.evaluate(()=>window.__diceInDraw);
 fs.writeFileSync(OUT,JSON.stringify({page:PAGE,seed:SEED,p2:has('--p2'),nodraw:has('--nodraw'),frames:hashes.length,plays,throws,end,errors:errs.slice(0,20),diceInDraw:dice,log:log.slice(0,40),hashes}));
 console.log(`${OUT}: ${hashes.length} frames, ${plays} plays, ${throws} throws, end ${JSON.stringify(end)}, errors ${errs.length}`);
 if(dice.length)console.log('  WARNING: drawing rolled the game\'s dice in these phases: '+dice.join(' '));
 for(const e of errs.slice(0,5))console.log('  '+e);
 await b.close();server.close()})().catch(e=>{console.error('REPLAY FAILED',e);server.close();process.exit(1)});
