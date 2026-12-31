// Online test for Hardwood Lab (basketball) and Pitch Lab (soccer): watching, Player 2, a dropped connection, chat.
// Runs a local matchmaking (PeerJS) server (lib.js), so it needs no internet. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/court-test.js --game hoops   [--secs 20] [--shots DIR]     (from the repo root)
//   node build/online-test/court-test.js --game soccer
//
// Checks: the guest joins through the panel and nothing can be saved on its page; after the host's game runs a while
// (CPU on both sides) and is paused, the guest shows the same score, period, clock, players and ball; the host's sounds
// reach the guest; the "in the menus" sign; an instant replay reaches the guest and follows the host's playhead; a
// friend becomes Player 2 and steers the other team (stick and a button) while the host's own keys stay the host's;
// "Just watch" hands the team back; Player 2's own player moves at once on their screen; a Player 2 whose connection drops gets back in by themselves and is Player 2 again;
// quick chat; when the host closes the room the guest's page starts fresh with its own league exactly as it was; no
// errors on either page. Prints the bandwidth the host used. --shots saves host and guest screenshots side by side.
const fs=require('fs'),path=require('path'),{setup,arg}=require('./lib.js');
const GAME=arg('--game','hoops'),SECS=+arg('--secs',20),SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;T.PAGE=T.PAGE.replace('football.html',GAME+'.html');
 console.log(`${GAME}:`);
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 // the guest has a league of its own, which must come through untouched
 // (big saves are packed and stored a moment later: storeFlush stores them now)
 const mine=()=>g.evaluate(()=>{try{storeFlush()}catch(e){}R=null;hLoad();return R?JSON.stringify([R.t.map(t=>t.n||t.ab),R.pl.length,R.uid,R.season]).slice(0,300):'no league'});
 await g.evaluate(()=>{if(!R){startUI();newLeagueGo()}hSave()});const before=await mine();
 await h.evaluate(()=>{if(!R){startUI();newLeagueGo()}playGame();closeModal();G.paused=false});await h.waitForTimeout(800);
 await T.connect(h,g);
 check(await g.evaluate(()=>GOL.role=='guest'&&GOL.cast&&document.body.classList.contains('golw')),'the guest joins and watches');
 check(await g.evaluate(()=>{localStorage.setItem('gol-x','1');return localStorage.getItem('gol-x')===null}),'nothing can be saved on the guest page while watching');

 // ---- watching: the CPU plays both teams for a while
 await g.evaluate(()=>{GOL.evN=0;const _h=hEvents;hEvents=function(...a){if(G&&G.ev&&G.ev.length)GOL.evN+=G.ev.length;return _h.apply(this,a)}});
 await h.evaluate(()=>{G.auto=1;G.ctl=null});
 const t0=Date.now();let maxKB=0;while(Date.now()-t0<SECS*1000){await h.waitForTimeout(1000);maxKB=Math.max(maxKB,await h.evaluate(()=>GOL.rate))}
 if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await Promise.all([h.screenshot({path:path.join(SHOTS,GAME+'-host.png')}),g.screenshot({path:path.join(SHOTS,GAME+'-guest.png')})])}
 await h.evaluate(()=>{G.paused=true});await h.waitForTimeout(1200);
 const pic=p=>p.evaluate(()=>({sc:G.sc.join('-'),per:G.q||G.half,clk:Math.round(G.clk*100)/100,n:G.ent.length,
  pos:G.ent.map(e=>[e.x,e.y]),b:[G.b.x,G.b.y],st:G.b.st||(G.b.own?'own':'loose'),names:G.ent.map(e=>e.p&&e.p.ln||e.p&&e.p.n).join('|')}));
 const hp=await pic(h),gp=await pic(g);
 const far=Math.max(...hp.pos.map((q,i)=>gp.pos[i]?Math.hypot(q[0]-gp.pos[i][0],q[1]-gp.pos[i][1]):99));
 check(hp.sc===gp.sc&&hp.per===gp.per&&Math.abs(hp.clk-gp.clk)<.02,'after a while the guest shows the same score, period and clock',`host ${hp.sc} ${hp.per} ${hp.clk}s, guest ${gp.sc} ${gp.per} ${gp.clk}s`);
 check(hp.n===gp.n&&hp.names===gp.names&&far<.3,'the same players, in the same places',`${gp.n} players, furthest apart ${far.toFixed(2)}`);
 check(Math.hypot(hp.b[0]-gp.b[0],hp.b[1]-gp.b[1])<.5,'the ball in the same place',`host ${hp.b.map(v=>v.toFixed(1))} ${hp.st}, guest ${gp.b.map(v=>v.toFixed(1))} ${gp.st}`);
 const evN=await g.evaluate(()=>GOL.evN);check(evN>0,"the host's sounds and pop-ups reach the guest",evN+' events');
 console.log(`        bandwidth: up to ${maxKB.toFixed(1)} KB/s per guest`);
 check(await g.evaluate(()=>!GOL.drawErr),'the guest draws every frame without trouble');
 // the menus
 await h.evaluate(()=>{G.paused=false;gameMenu()});await h.waitForTimeout(900);
 check(await g.evaluate(()=>/in the menus/.test($('golov').textContent)&&$('golov').style.display!='none'),'the guest sees "... is in the menus" while the host has a menu open');
 await h.evaluate(()=>{closeModal();G.paused=false});await h.waitForTimeout(1500);

 // ---- an instant replay (Pitch Lab only records while someone plays, not CPU against CPU: so a few seconds of that first)
 await h.evaluate(()=>{G.auto=0;G.rec=[];setCtl&&setCtl()});
 // (a goal meanwhile may start the game's own replay, which records nothing: close it and keep waiting, 12 s at most)
 for(let n=0;n<12&&!(await h.evaluate(()=>{if(G.rp){if(typeof rpKey=='function')rpKey('Escape',true);else G.rp=null}return G.rec&&G.rec.length>=120}));n++)await h.waitForTimeout(1000);
 const rp=await h.evaluate(()=>{if(!G.rec||G.rec.length<30)return'no recording '+JSON.stringify({n:G.rec&&G.rec.length,ph:G.phase,pz:G.paused,rp:!!G.rp,modal:!$('modal').hidden,auto:G.auto,fr:typeof LOOP});startReplay(G.rec.slice(-180),'Instant replay');return G.rp?'ok':'no replay'});
 if(rp=='ok'){await h.waitForTimeout(1800);
  const r=await Promise.all([h,g].map(p=>p.evaluate(()=>G.rp?{n:G.rp.fr.length,i:G.rp.i,t:G.rp.title}:null)));
  check(r[1]&&r[1].n===r[0].n&&Math.abs(r[1].i-r[0].i)<12&&r[1].t===r[0].t,"the host's instant replay plays on the guest, at the host's spot",JSON.stringify(r));
  await h.evaluate(()=>{if(G.rp)G.rp.pause=1});await h.waitForTimeout(800);const pz=await g.evaluate(()=>G.rp&&G.rp.pause);
  await h.evaluate(()=>{G.rp=null;G.paused=false});await h.waitForTimeout(800);
  check(pz&&await g.evaluate(()=>!G.rp),'pausing it and ending it follow the host')}
 else check(false,'an instant replay',rp);

 // ---- Player 2 (Pitch Lab: everyone waits for the host's kick-off pass, so the host takes it)
 await h.evaluate(()=>{G.auto=0;G.koHold=null;setCtl&&setCtl()});
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2j');await h.waitForTimeout(900);
 const on=await h.evaluate(()=>({id:GP2.id,live:gp2Live(),t:G.ctl2&&G.ctl2.t}));
 check(on.id=='g1'&&on.live&&on.t===1,'a friend becomes Player 2 and gets a player on the other team',JSON.stringify(on));
 check(await g.evaluate(()=>GP2.me&&/Playing Hosty/.test($("golp").textContent)&&$('gp2bar').style.display!='block'&&G.ctl.t===0&&!G.ctl2),"Player 2's panel says so, and their page shows their team as \"you\" (court-view-test.js looks closer)");
 // give Player 2's team the ball, in open play (the CPU may have fouled, or the ball gone out, meanwhile)
 const give=GAME=='soccer'?()=>{if(G.phase!='live'){G.sp=null;G.dead=null;G.spPost=null;G.pen=null;G.phase='live'}G.koHold=null;
  const e=G.ent.find(x=>x.t===1&&x.pos!='GK'&&!x.off);give(e);G.ctl2=e;return!!e}:()=>{giveBall(1,'top');return true};
 // the stick: hold D for a second. Right on their screen is left on the host's (their picture is turned half round)
 await h.evaluate(give);await h.waitForTimeout(300);await h.evaluate(()=>{GOL.t2=G.ctl2;GOL.x0=G.ctl2.x});await g.keyboard.down('KeyD');await g.waitForTimeout(1000);
 const st=await h.evaluate(()=>({gx:GP2.x,v:cvIn(1,()=>moveVec()),dx:GOL.t2.x-GOL.x0}));await g.keyboard.up('KeyD');
 check(st.gx===1&&st.v&&st.v[0]<-.9&&st.dx<-1,"Player 2's stick moves their player",JSON.stringify(st));
 // the host's own keys are still the host's: the arrows move the host's player, not Player 2's
 // (the arrows move or pass, by the host's settings, exactly as in a game without a Player 2)
 await h.waitForTimeout(300);   // (their stick is back in the middle)
 const hk=await h.evaluate(()=>{const solo=f=>{const c=G.ctl2;G.ctl2=null;try{return f()}finally{G.ctl2=c}};
  KEYS.ArrowRight=1;const v=JSON.stringify(moveVec()),vs=JSON.stringify(solo(moveVec));KEYS.ArrowRight=0;KEYS.KeyD=1;const w=moveVec(),t=cvIn(1,()=>moveVec());KEYS.KeyD=0;
  return{same:v===vs,v,w,t}});
 check(hk.same&&hk.w&&hk.w[0]>.9&&!hk.t,"the host's keys stay the host's while a friend is Player 2",JSON.stringify(hk));
 // your own player moves at once: with a pretend 60 ms each way, how long from pressing D (right) until Player 2's
 // player moves on Player 2's own screen, with and without gp2Pred; and after letting go, both screens agree
 await h.evaluate(()=>{NET.lag=60});await g.evaluate(()=>{NET.lag=60});
 // (a try where play stopped meanwhile, a foul or a steal or the ball going out, doesn't count: up to 4 tries)
 const react1=async on=>{await h.evaluate(give);await g.waitForTimeout(700);
  return g.evaluate(async on=>{if(!on){if(!GP2.predOff)GP2.predOff=gp2Pred;gp2Pred=function(){}}else if(GP2.predOff){gp2Pred=GP2.predOff}
   const key=t=>document.body.dispatchEvent(new KeyboardEvent(t,{key:'d',code:'KeyD',bubbles:true}));
   const e=G.ctl,x0=e&&e.x,t0=performance.now(),b0=G.b&&(G.b.h||G.b.own)===e;let t=null,ok=!!e&&b0&&G.phase=='live',hop=0,lx=x0,lt=t0;key('keydown');
   while(performance.now()-t0<700){await new Promise(r=>requestAnimationFrame(r));if(G.phase!='live'||G.ctl!==e)ok=false;if(t==null&&ok&&e.x-x0>.1)t=Math.round(performance.now()-t0);const d=Math.abs(e.x-lx),n=performance.now();if(ok&&d-topSpd(e)*1.2*(n-lt)/1000>hop)hop=d-topSpd(e)*1.2*(n-lt)/1000;lx=e.x;lt=n}
   key('keyup');return{t,ok,hop}},on)};
 let hop=0;const react=async on=>{let r;for(let n=0;n<4;n++){r=await react1(on);if(r.ok)break;await g.waitForTimeout(800)}if(on)hop=r.hop;return r.t};
 const slow=await react(false),fast=await react(true);await g.waitForTimeout(1500);
 // (the CPU may still be running him somewhere, and Player 2 sees that a moment later: up to 5 s for the two to agree)
 let apart=99;for(const t0=Date.now();Date.now()-t0<5000&&apart>=.8;await g.waitForTimeout(100)){
  const gap=await Promise.all([h.evaluate(()=>G.ctl2?[CVG.W-G.ctl2.x,CVG.H-G.ctl2.y]:null),g.evaluate(()=>G.ctl?[G.ctl.x,G.ctl.y]:null)]);
  apart=gap[0]&&gap[1]?Math.hypot(gap[0][0]-gap[1][0],gap[0][1]-gap[1][1]):99}
 check(hop<1,'... and he gets going like in your own game, without a hop',hop.toFixed(2));
 check(fast!=null&&fast<140&&(slow==null||slow>fast+60)&&apart<.8,"Player 2's own player moves at once on their screen, and ends up where the host has him",`${fast} ms (${slow==null?'over 700':slow} ms without), then ${apart.toFixed(2)} apart`);
 await h.evaluate(()=>{NET.lag=0});await g.evaluate(()=>{NET.lag=0});
 for(let n=0;n<4;n++){await h.evaluate(give);await h.waitForTimeout(400);if(await h.evaluate(()=>{const b=G.b;return G.phase=='live'&&(b.h||b.own)===G.ctl2}))break}
 await h.evaluate(()=>{GOL.p2pass=0;const me=G.ctl2;const _p=passTo;passTo=function(e,...a){if(e&&e===me)GOL.p2pass++;return _p.call(this,e,...a)}});
 const hold=await h.evaluate(()=>{const b=G.b,o=b.h||b.own;return{mine:!!o&&o===G.ctl2,st:b.st,ph:G.phase}});
 await g.keyboard.down('KeyE');await g.waitForTimeout(120);await g.keyboard.up('KeyE');await h.waitForTimeout(500);
 const ps=await h.evaluate(()=>({passes:GOL.p2pass,st:G.b.st}));
 check(hold.mine&&ps.passes>=1,"Player 2's pass button passes",JSON.stringify({before:hold,after:ps}));
 // Just watch
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2x');await h.waitForTimeout(700);
 check(await h.evaluate(()=>!GP2.id&&!G.ctl2),'"Just watch" hands the team back to the CPU');

 // ---- a dropped connection: Player 2's page loses the host without a goodbye, comes back by itself, is Player 2 again
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2j');await h.waitForTimeout(700);
 await g.evaluate(()=>{NET.host.close()});
 await h.waitForFunction(()=>GP2.hold,null,{timeout:10000}).catch(()=>{});
 const held=await h.evaluate(()=>!!GP2.hold&&!G.ctl2);
 await h.waitForFunction(()=>GP2.id&&!GP2.hold,null,{timeout:20000}).catch(()=>{});await g.waitForTimeout(1500);
 const back=await Promise.all([h.evaluate(()=>({id:GP2.id,t:G.ctl2&&G.ctl2.t})),g.evaluate(()=>({me:GP2.me,w:document.body.classList.contains('golw')}))]);
 check(held&&back[0].id&&back[0].t===1&&back[1].me&&back[1].w,'a Player 2 who drops gets back in by themselves and plays on (the CPU covers meanwhile)',JSON.stringify({held,back}));

 // ---- quick chat
 await g.evaluate(()=>golChatSend(0));await h.waitForTimeout(600);
 check(await h.evaluate(()=>[...document.querySelectorAll('#golchat .golt')].some(d=>/Guesty: Nice!/.test(d.textContent))),"a guest's quick chat line reaches the host");

 // ---- the host closes the room: the guest's page starts fresh, its own league as it was
 await h.evaluate(()=>{GOL.mini=0;golUI();$('golx').click()});await g.waitForTimeout(2500);
 const after=await mine(),gst=await g.evaluate(()=>({w:document.body.classList.contains('golw'),s:GOL.status&&GOL.status[0]}));
 check(!gst.w&&/closed the room/.test(gst.s||'')&&after===before,"when the host closes the room the guest's page starts fresh, its own league untouched",gst.s);
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
