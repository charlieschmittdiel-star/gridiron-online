// Online test for Gridiron Lab (football), milestone 2: a friend plays as Player 2. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/p2-test.js [--shots DIR]     (from the repo root)
//
// Checks: the guest takes the Player 2 seat from the panel and couch mode comes on in the host's game for the session
// only (the host's saved settings never get it); a second "Player 2" request is turned down; on offense the guest picks
// the play, steers the QB with the keyboard and throws to receiver 1 with the 1 key; on defense the guest steers the
// defender nearest the ball and the F key gives him the hit stick; things a guest makes up (a play that does not exist,
// a key that is not a button, a huge stick value) change nothing; "Just watch" hands the team back to the CPU and puts
// the host's setting back; no errors on either page. --shots saves the guest's screen with the "YOU" ring.
// From the offense on, both pages hold every message back 40 ms (a ping of about 100 ms, like a real connection), and
// the test measures how soon the guest's own QB moves on the guest's screen after a key, with and without the
// moving-ahead (gp2Pred), and that he ends up where the host has him.
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 check(await h.evaluate(()=>!CAR()),'host is in a normal game (not career)');
 const code=await T.connect(h,g);
 check(await g.evaluate(()=>GOL.got&&GOL.cast),'guest joined room '+code);
 // take the seat
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000}).catch(()=>{});
 const hs=await h.evaluate(()=>({id:GP2.id,opt:OPT.p2,on:p2on()}));
 check(hs.id&&hs.opt===1&&hs.on,'guest is Player 2 and couch mode is on in the host game',JSON.stringify(hs));
 await g.waitForTimeout(300);
 check(await g.evaluate(()=>document.body.classList.contains('golp2')&&getComputedStyle($('gp2bar')).display!='none'),'guest shows the Player 2 bar');
 await h.evaluate(()=>optSave());
 check(await h.evaluate(()=>{const o=JSON.parse(localStorage.getItem('gdopt')||'{}');return o.p2!==1&&OPT.p2===1}),"saving settings keeps the host's own couch-mode setting (off)");
 // a second guest asking for the seat is turned down
 const g2=await T.open('guest2',{goName:'Third'});await g2.click('#golo');await g2.fill('#golc',code);await g2.click('#golj');
 await g2.waitForFunction(()=>GOL.got,null,{timeout:15000}).catch(()=>{});
 await g2.evaluate(()=>netSend({t:'p2',on:1}));await g2.waitForTimeout(600);
 check(await h.evaluate(()=>GP2.id)!=await g2.evaluate(()=>NET.myId)&&/Someone else/.test(await g2.evaluate(()=>(GOL.status||[''])[0])),'a second guest cannot take the seat');
 // made-up messages from Player 2 change nothing
 // (straight into the host's handler: the guest's page keeps sending its real stick 4 times a second)
 const bad=await h.evaluate(()=>{const id=GP2.id,k0=JSON.stringify(keys);golP2HostMsg({t:'call',n:'<b>Nope</b>'},id);golP2HostMsg({t:'tap',k:'__proto__'},id);
  golP2HostMsg({t:'tap',k:'constructor'},id);golP2HostMsg({t:'in',x:1e9,y:'zz'},id);return{x:GP2.x,y:GP2.y,name:P&&P.name,keys:JSON.stringify(keys)==k0}});
 check(bad.x===1&&bad.y===0&&bad.name!='<b>Nope</b>'&&bad.keys,'made-up messages are cut down to size or ignored',JSON.stringify(bad));

 // drive the game until Player 2 (the CPU team) has the ball, before the snap
 const until=async(cond,ms,what,noSnapC)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await h.evaluate(cond))return true;
   if(await T.popup(h)){await h.waitForTimeout(200);continue}
   const st=await h.evaluate(()=>({ph:G.phase,poss:G.poss}));
   // the host snaps its own plays, Player 2 snaps theirs (milestone 3); an open question to Player 2 gets the first answer
   if(await h.evaluate(()=>G.ch&&G.ch.k=='p2'))await g.evaluate(()=>{const b=document.querySelector('#gp2bar [data-k]');if(b)b.click()});
   else if(st.ph=='pre'&&st.poss=='U')await h.keyboard.press('Enter');
   else if(st.ph=='pre'&&st.poss=='C'&&!noSnapC)await g.keyboard.press('Enter');
   await h.waitForTimeout(250)}console.log('  ..   gave up waiting for '+what);return false};
 if(await until(()=>G.phase=='pre'&&G.poss=='C'&&!G.ch,120000,'Player 2 on offense',1)){
  await g.waitForFunction(()=>GP2.calls&&GP2.calls.side=='offense',null,{timeout:5000}).catch(()=>{});
  const calls=await g.evaluate(()=>GP2.calls);
  const want=calls&&calls.n.find(n=>n!=calls.cur&&n=='Verts')||calls&&calls.n.find(n=>n!=calls.cur);
  if(want){await g.click(`#gp2bar [data-c="${want}"]`);await g.waitForTimeout(500)}
  check(want&&await h.evaluate(n=>P.name==n,want),'Player 2 picks the offense play from the bar',want);
  await h.evaluate(()=>{NET.lag=40});await g.evaluate(()=>{NET.lag=40});await g.waitForTimeout(2500);   // (ping is measured every second or so)
  await g.keyboard.press('Enter');   // Player 2 snaps (milestone 3)
  await h.waitForFunction(()=>G.phase=='play'&&P.b.st=='qb'&&P.t>1.0,null,{timeout:8000}).catch(()=>{});
  // the guest notes, every frame, where its screen shows its QB (y) and where he would be without moving ahead (iy)
  await g.evaluate(()=>{window._sm=null;const f=gp2Pred;gp2Pred=function(n){const q=P&&P.off&&P.off[0],iy=q?q.y:0;f(n);
   if(!window._sm&&GP2.k.s&&q)window._sm={t0:n,y0:q.y,iy0:iy,a:null,b:null};const s=window._sm;
   if(s&&q){if(s.a==null&&q.y-s.y0>.1)s.a=n-s.t0;if(s.b==null&&iy-s.iy0>.1)s.b=n-s.t0}}});
  const y0=await h.evaluate(()=>P.off[0].y);await g.keyboard.down('s');await g.waitForTimeout(500);
  const steer=await h.evaluate(()=>({in:p2in(),y:P.off[0].y,st:P.b.st}));await g.keyboard.up('s');
  const sm=await g.evaluate(()=>({...window._sm,rtt:NET.rtt}));
  check(sm.a!=null&&sm.b!=null&&sm.a<90&&sm.a<sm.b-80,'your own QB moves at once on your screen',
   `after ${sm.a==null?'-':Math.round(sm.a)} ms; without moving ahead ${sm.b==null?'-':Math.round(sm.b)} ms; ping ${Math.round(sm.rtt)} ms`);
  await g.waitForTimeout(700);
  const hy=await h.evaluate(()=>P.off[0].y),gy=await g.evaluate(()=>P.off[0].y);
  check(Math.abs(hy-gy)<.35,'after you let go, your QB settles where the host has him',`host ${hy.toFixed(2)}, guest ${gy.toFixed(2)}`);
  check(steer.in[1]>.9&&steer.y>y0+.5,'Player 2 steers the QB with the keyboard',`QB y ${y0.toFixed(1)} -> ${steer.y.toFixed(1)}, ball ${steer.st}`);
  if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await g.screenshot({path:path.join(SHOTS,'p2-offense.png')})}
  if(steer.st=='qb'){await g.keyboard.press('1');await h.waitForFunction(()=>P.b.st!='qb',null,{timeout:3000}).catch(()=>{});
   const th=await h.evaluate(()=>({st:P.b.st,passer:!!P.passer,tgt:P.b.tgt?P.off.indexOf(P.b.tgt):null}));
   check(th.passer&&th.st!='qb','Player 2 throws with the 1 key',JSON.stringify(th))}
  else check(true,'(the QB was hit before the throw test; skipped)')}
 else check(false,'the CPU team never got the ball');
 // defense: Player 2 steers the defender nearest the ball and has the hit stick
 if(await until(()=>G.phase=='play'&&G.poss=='U'&&P.t>.3&&!P.over,120000,'Player 2 on defense')){
  await g.keyboard.press('f');await h.waitForTimeout(250);
  const d=await h.evaluate(()=>{const p=fP2Def();return p?{hs:p.hs,hc:p.hcool}:null});
  check(d&&d.hc>0,'Player 2 hit stick on the nearest defender',JSON.stringify(d));
  if(SHOTS)await g.screenshot({path:path.join(SHOTS,'p2-defense.png')})}
 else check(false,'never got to a play on defense');
 // back to watching
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2x');await h.waitForTimeout(600);
 const back=await h.evaluate(()=>({id:GP2.id,opt:OPT.p2,on:p2on()}));
 check(!back.id&&back.opt===undefined&&!back.on,"'Just watch' hands the team back to the CPU and restores the host setting",JSON.stringify(back));
 check(await g.evaluate(()=>!document.body.classList.contains('golp2')&&getComputedStyle($('gp2bar')).display=='none'),'guest back to watching');
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
