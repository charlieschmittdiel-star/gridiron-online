// Online test for Gridiron Lab (football): instant replays and pop-ups reach the guest.
//
//   node build/online-test/fx-test.js [--secs 25] [--shots DIR]     (from the repo root, after npm install here)
//
// Checks: while the host plays, the guest gets the host's sounds (hike, whistle...), pops up the play-by-play line and
// keeps the same play-by-play list as the host (sent a line at a time); a stat card, a result banner and a screen shake
// the host's rules start show on the guest too; when the host starts an instant replay, the guest plays its own
// recording of that play, follows the host's playhead (also when the host pauses it), and goes back to the field when
// the host's replay ends; no errors on either page. --shots saves host and guest mid-replay.
const fs=require('fs'),path=require('path'),{setup,arg}=require('./lib.js');
const SECS=+arg('--secs',25),SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 await T.connect(h,g);
 check(await g.evaluate(()=>GOL.got&&GOL.cast),'guest joined');
 // count what the guest is asked to repeat, and whether the play-by-play line ever shows
 await g.evaluate(()=>{window._fx={};const f=golFxRun;golFxRun=function(fx){(fx||[]).forEach(e=>{window._fx[e[0]+(e[0]=='sfx'?':'+e[1][0]:'')]=1});return f(fx)};
  window._pbp=0;setInterval(()=>{const e=$('pbp');if(e&&e.textContent&&+e.style.opacity>0)window._pbp++},100)});
 // the host plays a few snaps (Enter snaps the play the game picked)
 const t0=Date.now();let preT=0,last='',plays=0;
 while(Date.now()-t0<SECS*1000){
  await h.waitForTimeout(80);
  const st=await h.evaluate(()=>({ph:G.phase,modal:!$('modal').hidden,lp:!!(G.lastP&&G.lastP.rf&&G.lastP.rf.length>12)}));
  if(st.ph!=last){if(st.ph=='post')plays++;last=st.ph;preT=0}
  if(st.modal){await T.popup(h);continue}
  if(st.ph=='pre'){if(plays>=2&&st.lp)break;if(++preT==8)await h.keyboard.press('Enter')}}
 const fx=await g.evaluate(()=>window._fx);
 check(fx['sfx:hike']&&fx['sfx:whistle'],'guest plays the host’s sounds',Object.keys(fx).join(', '));
 check(await g.evaluate(()=>window._pbp>0),'the play-by-play line pops up on the guest');
 await h.waitForTimeout(400);
 // (the guest's page takes characters HTML needs, like quotes, out of all text: golTxt in watch.js)
 const hp=await h.evaluate(()=>JSON.stringify(golClean(G.pbp||[]))),gp=await g.evaluate(()=>JSON.stringify(G.pbp||[]));
 check(hp==gp&&hp.length>2,'guest has the same play-by-play as the host',JSON.parse(hp).length+' lines'+(await g.evaluate(()=>GOL.rsT?', had to resync':'')));
 // pop-ups the rules start: a stat card, a banner, a shake (called here the way the rules call them)
 await h.evaluate(()=>{const p=P.off.find(q=>q.pid);ltShow(p,'TEST CARD');xBanner('TEST BANNER','from the host','good');shakeT=.5;shakeA=6});
 let shook=0;for(let i=0;i<12&&!shook;i++){await g.waitForTimeout(40);shook=await g.evaluate(()=>shakeT>.05)}
 const pop=await g.evaluate(()=>({lt:$('lt').className.includes('show')&&$('lt').textContent.includes('TEST CARD'),res:$('res').textContent.includes('TEST BANNER')}));
 check(pop.lt,'a stat card on the host shows on the guest');
 check(pop.res,'a result banner on the host shows on the guest');
 check(shook,'a screen shake on the host shakes the guest');
 // instant replay of the last play
 const okRp=await h.evaluate(()=>{rpStart();return G.phase=='replay'});
 check(okRp,'host starts an instant replay');
 await g.waitForTimeout(700);
 const gr=await g.evaluate(()=>({ph:G.phase,rp:!!G.rp,n:G.rp&&G.rp.P&&G.rp.P.rf?G.rp.P.rf.length:0,sign:$('golov').style.display!='none'?$('golov').textContent:''}));
 check(gr.ph=='replay'&&gr.rp&&gr.n>12,'guest plays its own recording of that play',gr.n+' frames'+(gr.sign?', sign: '+gr.sign:''));
 if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await Promise.all([h.screenshot({path:path.join(SHOTS,'replay-host.png')}),g.screenshot({path:path.join(SHOTS,'replay-guest.png')})])}
 // the playhead: same spot on both (the guest is 110 ms behind, at half speed that is about 0.06 s of play)
 const ph=async()=>{const [a,b]=await Promise.all([h.evaluate(()=>G.rp?G.rp.t:null),g.evaluate(()=>G.rp?G.rp.t:null)]);return[a,b]};
 const [a1,b1]=await ph();
 check(a1!=null&&b1!=null&&Math.abs(a1-b1)<.2,'guest follows the host’s playhead',`host ${a1&&a1.toFixed(2)}, guest ${b1&&b1.toFixed(2)}`);
 // pausing (replay controls, if switched on) holds the guest too
 const rpc=await h.evaluate(()=>feat('rpc')&&!!G.rp&&(rpAct('pp'),true));
 if(rpc){await h.waitForTimeout(500);const [a2,b2]=await ph();await h.waitForTimeout(400);const [a3,b3]=await ph();
  check(a2!=null&&a3!=null&&b2!=null&&b3!=null&&Math.abs(a3-a2)<.01&&Math.abs(b3-b2)<.01&&Math.abs(a3-b3)<.05,'host pauses the replay: the guest holds the same frame',`host ${a3&&a3.toFixed(2)}, guest ${b3&&b3.toFixed(2)}`);
  await h.evaluate(()=>rpAct('pp'))}
 // the host's replay ends (or is skipped): the guest goes back to the field
 await h.waitForFunction(()=>G.phase!='replay',null,{timeout:20000}).catch(()=>h.evaluate(()=>rpEnd()));
 await g.waitForTimeout(600);
 const back=await g.evaluate(()=>({ph:G.phase,rp:!!G.rp}));const hph=await h.evaluate(()=>G.phase);
 check(back.ph==hph&&!back.rp,'replay over on the host: over on the guest',back.ph);
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
