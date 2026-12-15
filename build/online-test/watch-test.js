// Online test for Gridiron Lab (football), milestone 1: one browser hosts and plays, a second one watches.
// Runs a local matchmaking (PeerJS) server, so it needs no internet. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/watch-test.js [--secs 30] [--shots DIR]     (from the repo root)
//
// Checks: the guest joins through the panel; while watching, nothing can be saved on the guest's page; after the host
// plays for a while (moving, throwing, snapping) and the game is paused, the guest shows the same score, quarter, down,
// distance, ball and message; the "in the menus" sign appears while the host has a menu open; when the host closes the
// room the guest's page starts fresh with its own career exactly as it was; no errors on either page.
// Prints the bandwidth the host used. --shots saves host and guest screenshots taken at the same moment, mid-play.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const {ExpressPeerServer}=require('peer'),express=require('express');
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d};
const SECS=+arg('--secs',30),SHOTS=arg('--shots',null),ROOT=path.resolve(__dirname,'..','..');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
let failed=0;const check=(ok,what,extra)=>{console.log((ok?'  ok   ':'  FAIL ')+what+(extra?'  ('+extra+')':''));if(!ok)failed++};
(async()=>{
 // the game's files, and a PeerJS server, both on this computer only
 const web=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 await new Promise(ok=>web.listen(0,'127.0.0.1',ok));const BASE=`http://127.0.0.1:${web.address().port}`;
 const app=express(),broker=await new Promise(ok=>{const s=app.listen(0,'127.0.0.1',()=>ok(s))});app.use('/',ExpressPeerServer(broker,{path:'/'}));
 const PAGE=`${BASE}/online/football.html?broker=127.0.0.1:${broker.address().port}`;
 const b=await chromium.launch(),errs=[];
 const open=async(tag,store)=>{const c=await b.newContext({viewport:{width:1100,height:700}});
  await c.route(u=>!u.href.startsWith(BASE)&&!u.href.includes('127.0.0.1'),r=>r.abort());
  const p=await c.newPage();
  p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()=='error'&&!/ERR_FAILED|ERR_CONNECTION/.test(m.text()))errs.push(tag+': '+m.text().slice(0,200))});
  await p.addInitScript(store=>{if(sessionStorage.getItem('t'))return;sessionStorage.setItem('t','1');for(const k in store)localStorage.setItem(k,store[k])},{...store,gddev:'TEST-ABCD'});
  await p.goto(PAGE);await p.waitForTimeout(1500);
  // test only: the access-code screens would cover everything (the real page keeps them, above the online panel)
  await p.evaluate(()=>setInterval(()=>[...document.body.children].forEach(e=>{if(e.id!='golp'&&+getComputedStyle(e).zIndex>=100)e.remove()}),200));
  return p};
 const h=await open('host',{goName:'Hosty'}),g=await open('guest',{goName:'Guesty'});
 const career=p=>p.evaluate(()=>{try{return R.pl.length+' players, '+JSON.stringify(R.lg).length+' league, first '+(R.pl[0]&&R.pl[0].n)}catch(e){return'?'}});
 await g.evaluate(()=>playNext());await g.waitForTimeout(1200);const mine=await career(g);   // the guest's own game and career
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 await h.click('#golo');await h.click('#golh');await h.waitForFunction(()=>NET.code,null,{timeout:15000});
 const code=await h.evaluate(()=>NET.code);
 await g.click('#golo');await g.fill('#golc',code);await g.click('#golj');
 await g.waitForFunction(()=>GOL.got&&GOL.cast,null,{timeout:15000}).catch(()=>{});
 check(await g.evaluate(()=>GOL.got&&GOL.cast&&GOL.host=='Hosty'),'guest joined room '+code+' and gets the game');
 check(await g.evaluate(()=>{localStorage.setItem('olTest','1');return localStorage.getItem('olTest')===null}),'nothing can be saved on the guest page while watching');
 // the host plays: a scripted player with its own fixed dice
 let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 const box=await h.$eval('#c',e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});
 const t0=Date.now(),sent0=await h.evaluate(()=>NET.sent);let preT=0,plays=0,lastPh='',drag=0,shot=0,maxQ=0;
 while(Date.now()-t0<SECS*1000){
  await h.waitForTimeout(50);
  const st=await h.evaluate(()=>({ph:G.phase,poss:G.poss,bst:P&&P.b&&P.b.st,t:P?P.t:0,modal:!$('modal').hidden}));
  if(st.ph!=lastPh){if(st.ph=='post')plays++;lastPh=st.ph;preT=0}
  if(st.modal){await h.evaluate(()=>{const bs=[...document.querySelectorAll('#modal button')],oc=x=>x.getAttribute('onclick')||'';
   const pick=bs.find(x=>/coin\(/.test(oc(x)))||bs.find(x=>/continue|kick ?off|start|let.s play|back to the game|resume|^ok$|close|done|next play|play on/i.test(x.textContent.trim()))||bs[bs.length-1];if(pick)pick.click()});continue}
  if(st.ph=='pre'){if(++preT==12)await h.keyboard.press('Enter');continue}
  if(st.ph!='play')continue;
  if(rnd()<.15){const d=[[],['d'],['a'],['w'],['s'],['d','w']][(rnd()*6)|0];for(const k of 'wasd')await h.keyboard.up(k);for(const k of d)await h.keyboard.down(k)}
  if(st.poss=='U'&&st.bst=='qb'&&st.t>1.1&&!drag&&rnd()<.15){const x=box[0]+box[2]*(.3+rnd()*.4),y=box[1]+box[3]*(.3+rnd()*.4);
   await h.mouse.move(x,y);await h.mouse.down();await h.mouse.move(x-60-rnd()*120,y+(rnd()-.5)*120,{steps:3});drag=3}
  if(drag&&--drag==0)await h.mouse.up();
  if(SHOTS&&!shot&&plays>=2&&st.t>1){shot=1;fs.mkdirSync(SHOTS,{recursive:true});
   await Promise.all([h.screenshot({path:path.join(SHOTS,'host.png')}),g.screenshot({path:path.join(SHOTS,'guest.png')})])}
  maxQ=Math.max(maxQ,await g.evaluate(()=>GOL.q.length))}
 for(const k of 'wasd')await h.keyboard.up(k);
 const kbs=(await h.evaluate(()=>NET.sent)-sent0)/1024/SECS;
 // pause the host's game, give the guest time to catch up, compare
 await h.evaluate(()=>{window._olGt=gameTick;gameTick=function(){}});await h.waitForTimeout(700);
 const pick=()=>({ph:G.phase,sc:G.sc.join('-'),q:G.q,clk:Math.round(G.clk),down:G.down,ytg:G.ytg,poss:G.poss,msg:G.msg,ball:P&&P.b?[P.b.st,Math.round(P.b.x*10)/10,Math.round(P.b.y*10)/10].join(' '):''});
 const hs=JSON.stringify(await h.evaluate(pick)),gs=JSON.stringify(await g.evaluate(pick));
 check(hs==gs,`after ${plays} plays the guest shows the same game`,hs==gs?hs.slice(0,90)+'...':'host '+hs+' guest '+gs);
 await h.evaluate(()=>{gameTick=window._olGt});
 console.log(`  ..   host sent ${kbs.toFixed(1)} KB/s; the guest held up to ${maxQ} updates (normal: 2-4)`);
 // the host opens a menu
 await h.evaluate(()=>{$('modal').hidden=false;$('modal').innerHTML='<div><h2>Pretend menu</h2></div>'});await h.waitForTimeout(500);
 const sign=await g.evaluate(()=>$('golov').style.display!='none'?$('golov').textContent:'');
 await h.evaluate(()=>{$('modal').hidden=true});await h.waitForTimeout(500);
 const gone=await g.evaluate(()=>$('golov').style.display=='none');
 check(sign=='Hosty is in the menus...'&&gone,'"in the menus" sign while the host has a menu open, gone after',sign);
 // the host closes the room
 await h.evaluate(()=>{GOL.mini=0;golUI()});await h.click('#golx');await g.waitForTimeout(2500);
 const after=await g.evaluate(()=>({q:location.search,note:(document.querySelector('#golp .gols')||{}).textContent||'',w:document.body.classList.contains('golw')}));
 check(after.q.includes('bye=host')&&!after.w&&/host left/.test(after.note),'guest page starts fresh when the host leaves',after.note);
 const back=await career(g);check(back==mine,"guest's own career is untouched",back);
 check(await h.evaluate(()=>!GOL.role&&!!G),'host plays on after closing the room');
 check(!errs.length,'no errors on either page',errs.slice(0,5).join(' | '));
 await b.close();broker.close();web.close();
 console.log(failed?`${failed} check(s) FAILED`:'All checks passed.');process.exit(failed?1:0)
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
