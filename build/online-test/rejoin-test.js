// Online test for Gridiron Lab (football): getting back in after the connection drops. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/rejoin-test.js     (from the repo root)
//
// Checks: when Player 2's connection drops, the host keeps the seat (the CPU takes the team, the game waits at the next
// snap and the host's Snap does nothing), the guest's page joins the room again by itself and is Player 2 again, and the
// game goes on; a watching friend gets back in the same way; when time runs out (or the host presses "Go on without
// them") the CPU keeps the team; a friend who leaves on purpose, and a room the host closes, don't start any waiting
// or retrying. A dropped connection is made by closing the guest's WebRTC connection under it.
const {setup}=require('./lib.js');
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 const code=await T.connect(h,g);
 await g.click('#gp2j');await h.waitForFunction(()=>gp2Live(),null,{timeout:5000}).catch(()=>{});
 const tok=await g.evaluate(()=>GOL.tok);
 check(await h.evaluate(t=>gp2Live()&&GP2.tok===t,tok),'guest is Player 2 (room '+code+'), the host knows their token');
 const drop=p=>p.evaluate(()=>{const c=NET.host;if(c&&c.peerConnection)c.peerConnection.close()});
 const back=async(p,ms)=>p.waitForFunction(()=>typeof GOL!='undefined'&&GOL.role=='guest'&&GOL.got,null,{timeout:ms||40000}).then(()=>true,()=>false);

 // drop Player 2
 await drop(g);
 await h.waitForFunction(()=>!!GP2.hold,null,{timeout:12000}).catch(()=>{});
 const hold=await h.evaluate(()=>({hold:!!GP2.hold,id:GP2.id,live:gp2Live(),p2:OPT.p2}));
 check(hold.hold&&!hold.id&&!hold.live,'the host keeps the seat; the CPU plays the team meanwhile',JSON.stringify(hold));
 // the game waits at the next snap (the guest's page may already be back: then it is going on, and that's fine too)
 const w=await h.evaluate(async()=>{const t0=performance.now();while(performance.now()-t0<15000&&GP2.hold&&!(G.phase=='pre'&&!G.ch&&$('modal').hidden))await new Promise(r=>setTimeout(r,100));
  if(!GP2.hold)return{back:1};const ph=G.phase;snap();const clk=G.clk;await new Promise(r=>setTimeout(r,600));return{ph,after:G.phase,msg:G.msg,still:G.clk===clk}});
 check(w.back||(w.after=='pre'&&/Waiting for Guesty to reconnect/.test(w.msg)&&w.still),'the game waits at the snap (and nobody can snap)',JSON.stringify(w));
 const ok=await back(g);
 check(ok,"the guest's page gets back into the room by itself");
 await h.waitForFunction(()=>gp2Live(),null,{timeout:8000}).catch(()=>{});
 const re=await h.evaluate(()=>({hold:!!GP2.hold,id:GP2.id,live:gp2Live()}));
 const gme=await g.waitForFunction(()=>GP2.me,null,{timeout:5000}).then(()=>true,()=>false);
 check(!re.hold&&re.live&&gme,'... and is Player 2 again',JSON.stringify(re));
 check(await g.evaluate(()=>!/rjd=/.test(location.search)&&/rj=/.test(location.search)),'the address no longer retries, but keeps the token');
 // the game goes on: something moves within a few seconds (the host's own popups, like the pre-game screen, closed)
 const sig=()=>h.evaluate(()=>JSON.stringify([G.phase,G.clk,G.down,G.los,G.poss]));let s0=await sig(),moved=false;
 for(let i=0;i<60&&!moved;i++){if(await T.popup(h)){await h.waitForTimeout(200);s0=await sig();continue}
  await h.evaluate(()=>{if(G.phase=='pre'&&G.poss=='U'&&!G.ch)snap();else if(G.phase=='pre'&&G.poss=='C'&&!G.ch)golP2HostMsg({t:'snap'},GP2.id)});
  await h.waitForTimeout(250);moved=(await sig())!==s0}
 check(moved,'the game goes on');
 // a watching friend gets back in too
 const g2=await T.open('watcher',{goName:'Watchy'});await g2.click('#golo');await g2.fill('#golc',code);await g2.click('#golj');
 await g2.waitForFunction(()=>GOL.got,null,{timeout:15000}).catch(()=>{});
 await drop(g2);
 check(await back(g2),'a watching friend gets back in by themselves');
 check(await h.evaluate(()=>gp2Live()&&!GP2.hold),"(Player 2's seat wasn't touched)");

 // the waiting itself (a friend who is slow to come back), checked directly: before the snap, nothing moves
 for(let i=0;i<80;i++){if(await T.popup(h)){await h.waitForTimeout(200);continue}if(await h.evaluate(()=>G.phase=='pre'&&!G.ch))break;await h.waitForTimeout(250)}
 const wt=await h.evaluate(async()=>{GP2.hold={tok:'zzzzzzzz',name:'Ghosty',until:Date.now()+4000};const clk=G.clk,pc=P.pcl;snap();golP2HostMsg({t:'snap'},GP2.id);
  await new Promise(r=>setTimeout(r,1200));const r={ph:G.phase,msg:G.msg,clk:G.clk===clk,pc:P.pcl===pc,pill:golP2Pill()};GP2.hold=null;G.msg='';return r});
 check(wt.ph=='pre'&&/Waiting for Ghosty to reconnect/.test(wt.msg)&&wt.clk&&wt.pc&&/waiting for Ghosty/.test(wt.pill),'while waiting the game stands still at the snap (clocks too), and the panel says so',JSON.stringify(wt));
 // time runs out: the CPU keeps the team
 await drop(g);await h.waitForFunction(()=>!!GP2.hold,null,{timeout:12000}).catch(()=>{});
 await h.evaluate(()=>{if(GP2.hold)GP2.hold.until=Date.now()-1});await h.waitForTimeout(400);
 check(await h.evaluate(()=>!GP2.hold&&!gp2Live()),'time runs out: the CPU keeps the team');
 // the guest is back in, but as a watcher now (they can press "Play as Player 2" again)
 await back(g);await h.waitForTimeout(800);
 check(await g.evaluate(()=>!GP2.me&&GOL.role=='guest'),'... and the friend is back as a watcher');
 // "Go on without them"
 await g.evaluate(()=>netSend({t:'p2',on:1}));await h.waitForFunction(()=>gp2Live(),null,{timeout:5000}).catch(()=>{});
 await drop(g);await h.waitForFunction(()=>!!GP2.hold,null,{timeout:12000}).catch(()=>{});
 await h.evaluate(()=>{GOL.mini=0;golUI()});
 const btn=await h.evaluate(()=>{const b=$('golrjx');if(b)b.click();return!!b});await h.waitForTimeout(300);   // (clicked in the page: the panel redraws every second while it counts down)
 check(btn&&await h.evaluate(()=>!GP2.hold),'"Go on without them" stops the waiting');
 await back(g);

 // leaving on purpose: no waiting
 await g.evaluate(()=>netSend({t:'p2',on:1}));await h.waitForFunction(()=>gp2Live(),null,{timeout:5000}).catch(()=>{});
 await g.evaluate(()=>{GOL.mini=0;golUI();$('golx').click()});await h.waitForTimeout(1500);
 check(await h.evaluate(()=>!GP2.hold&&!GP2.id),'a friend who leaves on purpose: no waiting');
 await g.waitForFunction(()=>/bye=left/.test(location.search)&&typeof GOL!='undefined'&&document.readyState=='complete',null,{timeout:8000}).catch(()=>{});   // (it is loading again)
 check(await g.evaluate(()=>/bye=left/.test(location.search)&&!GOL.rj&&!GOL.role),'... and their page does not retry');
 // the host closes the room: the watcher's page does not retry
 await h.evaluate(()=>{GOL.mini=0;golUI();$('golx').click()});
 await g2.waitForFunction(()=>/bye=closed/.test(location.search),null,{timeout:8000}).catch(()=>{});
 await g2.waitForFunction(()=>typeof GOL!='undefined'&&document.readyState=='complete',null,{timeout:8000}).catch(()=>{});   // (it is loading again)
 const cl=await g2.evaluate(()=>({url:location.search,rj:!!GOL.rj,role:GOL.role,st:GOL.status&&GOL.status[0]}));
 check(/bye=closed/.test(cl.url)&&!cl.rj&&!cl.role&&/closed the room/.test(cl.st),'the host closes the room: friends are told, nobody retries',JSON.stringify(cl));
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
