// Online test for Gridiron Lab (football), milestone 3: Player 2 runs their own team. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/m3-test.js [--shots DIR]     (from the repo root)
//
// Checks: on Player 2's offense the host's Snap does nothing and Player 2 snaps with Enter; Player 2 calls a timeout
// (Y); on 4th down Player 2 sends out the punt team and snaps it; after a Player 2 touchdown the host's game asks Player 2 (extra point
// or two) and Player 2's answer counts, and if nobody answers the CPU does; behind late, Player 2 picks deep or onside
// for the kickoff; the CPU's own calls for that team (4th downs, timeouts) are off while Player 2 plays; calls the rules
// don't allow right now change nothing; when Player 2 leaves, an open question is answered by the CPU.
// Some situations (4th down, a running clock, a touchdown) are set up directly on the host, so the test doesn't
// have to wait for them to happen in a game.
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 const code=await T.connect(h,g);
 check(await g.evaluate(()=>GOL.got&&GOL.cast),'guest joined room '+code);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000}).catch(()=>{});
 check(await h.evaluate(()=>gp2Live()),'guest is Player 2 and couch mode runs');
 const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};

 // drive the game until Player 2 has the ball, before the snap (the host snaps its own plays)
 const until=async(cond,ms,what)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await h.evaluate(cond))return true;
   if(await T.popup(h)){await h.waitForTimeout(200);continue}
   const st=await h.evaluate(()=>({ph:G.phase,poss:G.poss,ch:G.ch&&G.ch.k}));
   if(st.ch=='p2')await g.evaluate(()=>{const b=document.querySelector('#plays [data-a]');if(b)b.click()});
   else if(st.ph=='kick'){await g.keyboard.press(' ');await h.keyboard.press(' ')}
   else if(st.ph=='pre'&&st.poss=='U')await h.keyboard.press('Enter');
   else if(st.ph=='pre'&&st.poss=='C')await g.keyboard.press('Enter');
   await h.waitForTimeout(250)}console.log('  ..   gave up waiting for '+what);return false};
 const pre2=()=>G.phase=='pre'&&G.poss=='C'&&!G.ch&&$('modal').hidden&&!G.rp;
 if(!await until(pre2,120000,'Player 2 on offense')){check(false,'the CPU team never got the ball');return T.done()}

 // the host can't snap Player 2's play; Player 2 can
 await h.keyboard.press('Enter');await h.waitForTimeout(400);
 const hs=await h.evaluate(()=>({ph:G.phase,msg:G.msg,btn:$('snap').disabled,txt:$('snap').textContent}));
 check(hs.ph=='pre'&&/snaps the ball/.test(hs.msg),"the host's Enter doesn't snap Player 2's play",JSON.stringify(hs));
 const sb=()=>/^Snap/.test($('snap').textContent)&&!$('snap').disabled&&$('snap').getBoundingClientRect().height>0;
 await g.waitForFunction(sb,null,{timeout:4000}).catch(()=>{});
 check(await g.evaluate(sb),"the game's own Snap button is on the guest's screen");
 await shot(g,'m3-snap');
 await g.keyboard.press('Enter');
 await h.waitForFunction(()=>G.phase=='play'||G.phase=='motion',null,{timeout:4000}).catch(()=>{});
 check(await h.evaluate(()=>G.phase=='play'||G.phase=='motion'),'Player 2 snaps with Enter');

 // the CPU's own calls for Player 2's team are off
 const cpu=await h.evaluate(()=>{const s={down:G.down,to:G.to.slice(),run:G.run,ph:G.phase};G.down=4;const a=cpuClockPre(),b=cpu4th();G.to[1]=3;G.run=true;G.phase='pre';cpuTimeouts();const r={a,b,to:G.to[1]};Object.assign(G,{down:s.down,to:s.to,run:s.run,phase:s.ph});return r});
 check(cpu.a===false&&cpu.b===false&&cpu.to===3,"the CPU makes no 4th-down, clock or timeout calls for Player 2's team",JSON.stringify(cpu));

 // a timeout (Y) with the clock running
 if(await until(pre2,90000,'Player 2 on offense again')){
  await h.evaluate(()=>{G.run=true;G.to[1]=2;ui()});await g.waitForTimeout(500);
  await g.keyboard.press('y');await h.waitForTimeout(500);
  const t=await h.evaluate(()=>({to:G.to[1],run:G.run,msg:G.msg}));
  check(t.to==1&&!t.run&&/Guesty called a timeout/.test(t.msg),'Player 2 calls a timeout with Y',JSON.stringify(t));
  // not allowed right now: a fake punt on 1st-3rd down, an unknown call, a spike with the clock stopped
  const bad=await h.evaluate(()=>{const id=GP2.id,ph=G.phase;G.down=Math.min(G.down,3);for(const a of['fakep','__proto__','spike','xp','onside','penacc'])golP2HostMsg({t:'btn',d:{a}},id);return{ph:G.phase,was:ph,spk:!!P.spk,arm:!!(GV.pv.G.stPre)}});
  check(bad.ph==bad.was&&!bad.spk&&!bad.arm,"calls the rules don't allow right now change nothing",JSON.stringify(bad));
  // 4th down: send out the punt team (the host sees them come out), then snap it
  await h.evaluate(()=>{G.down=4;G.ytg=9;ui()});await g.waitForTimeout(500);
  await g.waitForFunction(()=>!!document.querySelector('#plays [data-a="punt"]'),null,{timeout:4000}).catch(()=>{});
  await shot(g,'m3-4th');
  const hasFG=await g.evaluate(()=>!!document.querySelector('#plays [data-a="fg"]'));
  await g.evaluate(()=>{const b=document.querySelector('#plays [data-a="punt"]');if(b)b.click()});
  await g.waitForTimeout(500);
  const ar=await h.evaluate(()=>({k:G.st4&&G.st4.k,msg:G.msg,mine:!!G.stPre})),ga=await g.evaluate(()=>!!(G.stPre&&G.stPre.k=='punt'));
  check(hasFG&&ga&&ar.k=='punt'&&/Guesty is sending out the punt team/.test(ar.msg)&&!ar.mine,'on 4th down Player 2 sends out the punt team, and the host sees it',JSON.stringify(ar));
  await g.keyboard.press('Enter');
  await h.waitForFunction(()=>G.phase=='kick',null,{timeout:4000}).catch(()=>{});
  const pk=await h.evaluate(()=>({ph:G.phase,kind:P.kk&&P.kk.kind,p2:P.kk&&P.kk.p2}));
  check(pk.kind=='punt'&&pk.p2==1,'then Player 2 snaps the punt',JSON.stringify(pk))}
 else check(false,'Player 2 never had the ball again');

 // after a Player 2 touchdown: Player 2 is asked; their answer counts
 await until(()=>(G.phase=='pre'||G.phase=='post')&&!G.ch&&$('modal').hidden&&!G.rp,60000,'a quiet moment');
 await h.evaluate(()=>{G.poss='C';G.dir=-1;G.next='xp';G.phase='post';G.pt=0;next()});
 const ask=await h.evaluate(()=>({ch:G.ch,plays:$('plays').textContent}));
 check(ask.ch&&ask.ch.k=='p2'&&ask.ch.w=='xp'&&/Waiting for Guesty/.test(ask.plays),'after a Player 2 touchdown the host waits for Player 2',JSON.stringify(ask));
 await g.waitForFunction(()=>!!document.querySelector('#plays [data-a="two"]'),null,{timeout:4000}).catch(()=>{});
 await shot(g,'m3-xp');
 await g.evaluate(()=>{const b=document.querySelector('#plays [data-a="two"]');if(b)b.click()});
 await h.waitForFunction(()=>!G.ch,null,{timeout:4000}).catch(()=>{});
 const two=await h.evaluate(()=>({two:G.two,ch:G.ch,poss:G.poss,ytg:G.ytg}));
 check(two.two==1&&!two.ch&&two.poss=='C','Player 2 goes for two',JSON.stringify(two));
 // nobody answers: the CPU does
 await h.evaluate(()=>{G.two=0;G.poss='C';G.next='xp';G.phase='post';next();GP2.askT=performance.now()-1});await h.waitForTimeout(400);
 check(await h.evaluate(()=>!G.ch||G.ch.k!='p2'),'no answer in time: the CPU answers');
 // behind late, kicking off: deep or onside
 const fk=await h.evaluate(()=>feat('fakes'));
 if(fk){await until(()=>(G.phase=='pre'||G.phase=='post')&&!G.ch&&$('modal').hidden&&!G.rp,60000,'a quiet moment');
  await h.evaluate(()=>{G.sc=[21,14];G.q=4;G.clk=100;G.koOK=0;G.poss='C';startKick('ko','C')});
  const ko=await h.evaluate(()=>G.ch&&G.ch.w);
  await g.waitForFunction(()=>!!document.querySelector('#plays [data-a="onside"]'),null,{timeout:4000}).catch(()=>{});
  await g.evaluate(()=>{const b=document.querySelector('#plays [data-a="onside"]');if(b)b.click()});await h.waitForTimeout(600);
  const os=await h.evaluate(()=>({ch:G.ch,msg:G.msg}));
  check(ko=='ko'&&!os.ch&&/onside/i.test(os.msg),'behind late, Player 2 picks an onside kick',JSON.stringify({ko,...os}))}
 else check(true,'(onside kicks are switched off in this game; skipped)');
 // Player 2 leaves while a question is open: the CPU answers it
 await until(()=>(G.phase=='pre'||G.phase=='post')&&!G.ch&&$('modal').hidden&&!G.rp,60000,'a quiet moment');
 await h.evaluate(()=>{G.poss='C';G.next='xp';G.phase='post';next()});
 await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2x');await h.waitForTimeout(700);
 const left=await h.evaluate(()=>({id:GP2.id,ch:G.ch&&G.ch.k,live:gp2Live()}));
 check(!left.id&&left.ch!='p2'&&!left.live,'Player 2 leaves with a question open: the CPU answers it',JSON.stringify(left));
 // the host snaps the CPU team's plays again (couch mode is off)
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
