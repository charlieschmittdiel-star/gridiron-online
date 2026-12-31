// Online test for Gridiron Lab (football), milestone 2: a friend plays as Player 2. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/p2-test.js [--shots DIR]     (from the repo root)
//
// Checks: the guest takes the Player 2 seat from the panel and couch mode comes on in the host's game for the session
// only (the host's saved settings never get it); a second "Player 2" request is turned down; Player 2's screen is the
// normal game: their team is "you" (offense to the right, their score first), with the game's own playbook, buttons and
// Snap, and no Player 2 bar; nothing of Player 2's shows on the host's screen (no "P2" plays, no "PLAYER 2" sign), and
// neither side's call ever becomes the other's; on offense the guest picks the play from the playbook, steers the QB
// with the keyboard, throws to receiver 1 with the 1 key, and pulls back with the mouse to snap and throw; on defense the
// guest picks a defense, steers their defender and the F key gives him the hit stick; things a guest makes up (a play
// that does not exist, a key that is not a button, a huge stick value) change nothing; "Just watch" hands the team back
// to the CPU and puts the host's setting back; no errors on either page. --shots saves the guest's screen.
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
 // Player 2's screen: the normal game, from their side
 const scr=await g.evaluate(()=>({on:document.body.classList.contains('golp2'),bar:getComputedStyle($('gp2bar')).display,me:R.lg.t[0].n,opp:G.opp.n,sc:G.sc,poss:G.poss,dir:G.dir,off:P.off.every(p=>p.t==G.poss)}));
 const hst=await h.evaluate(()=>({me:R.lg.t[0].n,opp:G.opp.n,sc:G.sc,poss:G.poss,dir:G.dir}));
 check(scr.on&&scr.bar=='none'&&scr.me==hst.opp&&scr.opp==hst.me&&scr.poss!=hst.poss&&scr.dir==-hst.dir&&scr.off&&scr.sc[0]===hst.sc[1],"the guest's screen is a normal game with their own team as \"you\"",JSON.stringify(scr));
 await h.evaluate(()=>optSave());
 check(await h.evaluate(()=>{const o=JSON.parse(localStorage.getItem('gdopt')||'{}');return o.p2!==1&&OPT.p2===1}),"saving settings keeps the host's own couch-mode setting (off)");
 // a second guest asking for the seat is turned down
 const g2=await T.open('guest2',{goName:'Third'});await g2.click('#golo');await g2.fill('#golc',code);await g2.click('#golj');
 await g2.waitForFunction(()=>GOL.got,null,{timeout:15000}).catch(()=>{});
 await g2.evaluate(()=>netSend({t:'p2',on:1}));await g2.waitForTimeout(600);
 check(await h.evaluate(()=>GP2.id)!=await g2.evaluate(()=>NET.myId)&&/Someone else/.test(await g2.evaluate(()=>(GOL.status||[''])[0])),'a second guest cannot take the seat');
 check(await g2.evaluate(()=>R.lg.t[0].n+G.opp.n)==hst.me+hst.opp,"a watcher still sees the game from the host's side");
 // made-up messages from Player 2 change nothing
 // (straight into the host's handler: the guest's page keeps sending its real stick 4 times a second)
 const bad=await h.evaluate(()=>{const id=GP2.id,k0=JSON.stringify(keys);const m0=[P.name,P.dpn,G.phase].join();
  for(const m of[{t:'play',n:'<b>Nope</b>'},{t:'play',n:'__proto__'},{t:'btn',d:{p:'constructor',d:'constructor'}},{t:'btn',d:{a:'xp'}},{t:'btn',d:{a:'skip'}},{t:'btn'},{t:'key',k:'escape'},{t:'key',k:'__proto__'},{t:'throw',x:'a',y:{}},{t:'cd',i:99},{t:'hot',i:-1},{t:'ktap',ph:'pow',v:9},{t:'constructor'}])golP2HostMsg(m,id);
  const same=m0==[P.name,P.dpn,G.phase].join();golP2HostMsg({t:'in',x:1e9,y:'zz'},id);return{x:GP2.x,y:GP2.y,same,keys:JSON.stringify(keys)==k0}});
 check(bad.x===1&&bad.y===0&&bad.same&&bad.keys,'made-up messages are cut down to size or ignored',JSON.stringify(bad));

 // drive the game until Player 2 (the CPU team) has the ball, before the snap
 const until=async(cond,ms,what,noSnapC)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await h.evaluate(cond))return true;
   if(await T.popup(h)){await h.waitForTimeout(200);continue}
   const st=await h.evaluate(()=>({ph:G.phase,poss:G.poss}));
   // the host snaps its own plays, Player 2 snaps theirs (milestone 3); an open question to Player 2 gets the first answer
   if(await h.evaluate(()=>G.ch&&G.ch.k=='p2'))await g.evaluate(()=>{const b=document.querySelector('#plays [data-a]');if(b)b.click()});
   else if(st.ph=='kick'){await g.keyboard.press(' ');await h.keyboard.press(' ')}
   else if(st.ph=='pre'&&st.poss=='U')await h.keyboard.press('Enter');
   else if(st.ph=='pre'&&st.poss=='C'&&!noSnapC)await g.keyboard.press('Enter');
   await h.waitForTimeout(250)}console.log('  ..   gave up waiting for '+what);return false};
 if(await until(()=>G.phase=='pre'&&G.poss=='C'&&!G.ch,120000,'Player 2 on offense',1)){
  await g.waitForFunction(()=>G.phase=='pre'&&G.poss=='U'&&!!document.querySelector('#pb [data-p]'),null,{timeout:5000}).catch(()=>{});
  const vis=await g.evaluate(()=>{const v=q=>{const e=document.querySelector(q);return!!e&&e.getBoundingClientRect().height>0};return{pb:v('#pb [data-p]'),d:v('#pb [data-d]'),snap:v('#snap')&&!$('snap').disabled&&/^Snap/.test($('snap').textContent),kneel:v('#plays [data-a="kneel"]'),right:G.dir}});
  check(vis.pb&&!vis.d&&vis.snap&&vis.kneel&&vis.right==1,"Player 2 on offense has the game's own playbook, buttons and Snap, going to the right",JSON.stringify(vis));
  const h0=await h.evaluate(()=>({name:P.name,dpn:P.dpn,called:G.called,aud:G.aud,lp:G.lp,ldp:G.ldp,lc:JSON.stringify(G.lastCall||0)}));
  const want=h0.name!='Verts'?'Verts':'Go';
  await g.click(`#pb [data-p="${want}"]`);await g.waitForTimeout(600);
  check(await h.evaluate(n=>P.name==n,want)&&await g.evaluate(n=>P.name==n&&!G.pbOpen,want),'Player 2 picks the play from the playbook',want);
  // the bug this test is for: the call shows nowhere on the host's screen and isn't the host's
  const leak=await h.evaluate(async want=>{const said=[],f=X.fillText;X.fillText=function(t,...a){said.push(String(t));return f.call(this,t,...a)};
   await new Promise(r=>setTimeout(r,300));X.fillText=f;
   return{p2:document.querySelectorAll('.p2l,.p2b,[data-p2]').length,sign:said.filter(t=>/PLAYER 2|I J K L/.test(t)).length,said:said.length,
    txt:[$('hint').textContent,$('plays').textContent,$('msg').textContent,G.msg].some(t=>t.includes(want)),off:document.querySelectorAll('#pb [data-p]').length,
    now:{name:0,dpn:P.dpn,called:G.called,aud:G.aud,lp:G.lp,ldp:G.ldp,lc:JSON.stringify(G.lastCall||0)}}},want);
  check(!leak.p2&&!leak.sign&&leak.said&&!leak.txt&&!leak.off,"Player 2's call and couch mode's sign are not on the host's screen",JSON.stringify({...leak,now:0}));
  h0.name=0;check(JSON.stringify(h0)==JSON.stringify(leak.now),"Player 2's call doesn't change the host's own calls",JSON.stringify(leak.now));
  // the other way round: the host's defense stays the host's
  const g0=await g.evaluate(()=>JSON.stringify([P.name,G.called,G.aud,G.ldp,G.lp]));
  await h.evaluate(()=>{const n=P.dpn=='Blitz'?'Cover 3':'Blitz';pickPlay(n,false)});await g.waitForTimeout(500);
  check(g0==await g.evaluate(()=>JSON.stringify([P.name,G.called,G.aud,G.ldp,G.lp])),"the host's defense call doesn't change Player 2's calls",g0);
  await h.evaluate(()=>{NET.lag=40});await g.evaluate(()=>{NET.lag=40});await g.waitForTimeout(2500);   // (ping is measured every second or so)
  await h.evaluate(()=>pickPlay('Prevent',false));   // (against the blitz, about one snap in seven ended in a sack before the checks below)
  await g.keyboard.press('Enter');   // Player 2 snaps (milestone 3)
  await h.waitForFunction(()=>G.phase=='play'&&P.b.st=='qb'&&P.t>1.0,null,{timeout:8000}).catch(()=>{});
  // the guest notes, every frame, where its screen shows its QB (y) and where he would be without moving ahead (iy)
  await g.evaluate(()=>{window._sm=null;const f=gp2Pred;gp2Pred=function(n){const q=P&&P.off&&P.off[0],iy=q?q.y:0;f(n);
   if(!window._sm&&keys.s&&q)window._sm={t0:n,y0:q.y,iy0:iy,a:null,b:null};const s=window._sm;
   if(s&&q){if(s.a==null&&Math.abs(q.y-s.y0)>.1)s.a=n-s.t0;if(s.b==null&&Math.abs(iy-s.iy0)>.1)s.b=n-s.t0}}});
  const y0=await h.evaluate(()=>P.off[0].y);await g.keyboard.down('s');await g.waitForTimeout(500);
  const steer=await h.evaluate(()=>({in:gvStick(),y:P.off[0].y,st:P.b.st,msg:G.msg}));await g.keyboard.up('s');
  const sm=await g.evaluate(()=>({...window._sm,rtt:NET.rtt}));
  // (a busy computer draws fewer pictures and has a longer ping: then the limit is a third of the time without)
  const sb=sm.b==null?500:sm.b;check(sm.a!=null&&sm.a<Math.max(90,sb/3)&&sm.a<sb-80,'your own QB moves at once on your screen',
   `after ${sm.a==null?'-':Math.round(sm.a)} ms; without moving ahead ${sm.b==null?'-':Math.round(sm.b)} ms; ping ${Math.round(sm.rtt)} ms`);
  let hy,gy,ms=0;for(const t0=Date.now();ms<1500;){await g.waitForTimeout(150);hy=await h.evaluate(()=>P.off[0].y);gy=53-await g.evaluate(()=>P.off[0].y);ms=Date.now()-t0;if(Math.abs(hy-gy)<.15)break}   // (their field is the host's, turned around)
  check(Math.abs(hy-gy)<.15,'after you let go, your QB settles where the host has him',`host ${hy.toFixed(2)}, guest ${gy.toFixed(2)}, after ${ms} ms`);
  check(steer.in[1]<-.9&&steer.y<y0-.5,'Player 2 steers the QB with the keyboard (down on their screen is up on the host\'s)',`QB y ${y0.toFixed(1)} -> ${steer.y.toFixed(1)}, ball ${steer.st}, ${steer.msg}`);
  if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await g.screenshot({path:path.join(SHOTS,'p2-offense.png')})}
  if(steer.st=='qb'){await g.keyboard.press('1');await h.waitForFunction(()=>P.b.st!='qb',null,{timeout:3000}).catch(()=>{});
   const th=await h.evaluate(()=>({st:P.b.st,passer:!!P.passer,tgt:P.b.tgt?P.off.indexOf(P.b.tgt):null}));
   check(th.passer&&th.st!='qb','Player 2 throws with the 1 key',JSON.stringify(th))}
  else check(true,'(the QB was hit before the throw test; skipped)');
  // the mouse, as in your own game: pull back to snap it, keep pulling to aim, let go to throw
  if(await until(()=>G.phase=='pre'&&G.poss=='C'&&!G.ch&&G.down<4,120000,'Player 2 on offense again',1)){
   await g.waitForFunction(()=>G.phase=='pre'&&G.poss=='U'&&!!document.querySelector('#pb [data-p="Slants"]'),null,{timeout:5000}).catch(()=>{});
   await g.click('#pb [data-p="Slants"]');await g.waitForTimeout(400);
   const at=await g.evaluate(()=>{const q=P.off[0],s=P2(q.x,q.y),r=$('c').getBoundingClientRect();return[r.left+s[0]*r.width/W,r.top+s[1]*r.height/H]});
   await g.mouse.move(at[0]+40,at[1]);await g.mouse.down();for(let i=1;i<=8;i++){await g.mouse.move(at[0]+40-i*8,at[1]+i);await g.waitForTimeout(20)}
   await h.waitForFunction(()=>G.phase=='play',null,{timeout:4000}).catch(()=>{});const sn=await h.evaluate(()=>G.phase);
   await h.waitForFunction(()=>P.t>.75||P.b.st!='qb',null,{timeout:4000}).catch(()=>{});await g.mouse.move(at[0]-40,at[1]+14);await g.waitForTimeout(150);
   const aim=await g.evaluate(()=>!!P.aim),look=await h.evaluate(()=>!!(P.look&&GV.aim)||P.b.st!='qb');
   if(SHOTS)await g.screenshot({path:path.join(SHOTS,'p2-aim.png')});
   const t=await g.evaluate(()=>{const t=aimT();return[t[0],t[1]]}),st=await h.evaluate(()=>P.b.st);await g.mouse.up();
   await h.waitForFunction(()=>P.b.st!='qb',null,{timeout:3000}).catch(()=>{});
   const th=await h.evaluate(()=>({st:P.b.st,passer:!!P.passer,tx:P.b.tx,ty:P.b.ty}));
   check(sn=='play'&&aim&&look,'Player 2 pulls back to snap, and the same pull aims',JSON.stringify({sn,aim,look}));
   if(st=='qb')check(th.passer&&(th.st!='air'||Math.hypot(120-t[0]-th.tx,53-t[1]-th.ty)<9),'letting go throws it where they aimed',JSON.stringify({aim:[120-t[0],53-t[1]].map(v=>+v.toFixed(1)),...th}));
   else check(true,'(the QB was hit before the throw; skipped)')}
  else check(false,'Player 2 never got the ball again')}
 else check(false,'the CPU team never got the ball');
 // defense: Player 2 picks a defense, steers their defender and has the hit stick
 if(await until(()=>G.phase=='pre'&&G.poss=='U'&&!G.ch&&G.down<4&&$('modal').hidden,120000,'the host on offense')){
  await g.waitForFunction(()=>G.phase=='pre'&&G.poss=='C'&&!!document.querySelector('#pb [data-d]'),null,{timeout:5000}).catch(()=>{});
  const v=await g.evaluate(()=>({d:document.querySelectorAll('#pb [data-d]').length,p:document.querySelectorAll('#pb [data-p]').length,snap:$('snap').disabled&&$('snap').textContent}));
  check(v.d>5&&!v.p&&/^Hosty snaps/.test(v.snap),"Player 2 on defense has the defense playbook, and the host snaps",JSON.stringify(v));
  const h0=await h.evaluate(()=>JSON.stringify([P.name,G.called,G.aud,G.lp,G.ldp,$('plays').textContent])),want=await h.evaluate(()=>P.dpn=='Man Free'?'Cover 1':'Man Free');
  await g.click(`#pb [data-d="${want}"]`);await g.waitForTimeout(600);
  const h1=await h.evaluate(()=>({s:JSON.stringify([P.name,G.called,G.aud,G.lp,G.ldp,$('plays').textContent]),dpn:P.dpn,p2:document.querySelectorAll('.p2l,.p2b,[data-p2]').length}));
  check(h1.dpn==want&&h1.s==h0&&!h1.p2,"Player 2's defense is on the field, and the host's screen doesn't tell",JSON.stringify({want,...h1}));
  await h.keyboard.press('Enter');await h.waitForFunction(()=>G.phase=='play'&&P.t>.35,null,{timeout:8000}).catch(()=>{});
  const c0=await h.evaluate(()=>{const c=GV.pv.cd;return{i:P.def.indexOf(c),x:c.x,y:c.y,mine:cd&&cd!==c?1:0}});
  await g.keyboard.down('d');await g.keyboard.press('f');await g.waitForTimeout(600);
  // (a deep man may be running back, and turns around first: up to 2 s more)
  await h.waitForFunction(c0=>{const c=P.def[c0.i];return c.x<c0.x-.4||c.eng||P.over||G.phase!='play'},c0,{timeout:2000}).catch(()=>{});
  const c1=await h.evaluate(i=>{const c=P.def[i];return{x:c.x,y:c.y,hc:c.hcool,s:gvStick(),eng:!!c.eng,over:!!P.over}},c0.i),gi=await g.evaluate(()=>P.def.indexOf(cd));await g.keyboard.up('d');
  check(c1.s[0]<-.9&&(c1.x<c0.x-.4||c1.eng||c1.over),'Player 2 steers their defender (right on their screen is left on the host\'s)',JSON.stringify({c0,c1}));
  check(c1.hc>0,'Player 2 hit stick on that defender');
  check(gi==c0.i,"their screen's ring is on the same defender",gi+' = '+c0.i);
  if(SHOTS)await g.screenshot({path:path.join(SHOTS,'p2-defense.png')})}
 else check(false,'never got to a play on defense');
 // back to watching
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2x');await h.waitForTimeout(600);
 const back=await h.evaluate(()=>({id:GP2.id,opt:OPT.p2,on:p2on()}));
 check(!back.id&&back.opt===undefined&&!back.on,"'Just watch' hands the team back to the CPU and restores the host setting",JSON.stringify(back));
 check(await g.evaluate(()=>!document.body.classList.contains('golp2')&&getComputedStyle($('gp2bar')).display=='none'),'guest back to watching');
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
