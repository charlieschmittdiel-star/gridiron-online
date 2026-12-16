// Online test for Gridiron Lab (football): the lobby and the online friendly. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/lobby-test.js [--shots DIR]     (from the repo root)
//
// Checks: between games Player 2's bar is the lobby; Player 2 picks a team and presses Ready, and the host's panel
// shows the pick and lets the host start; made-up picks (a team that doesn't exist, from someone who isn't Player 2)
// change nothing; the friendly is against Player 2's team with Player 2 running it; at the end the final score shows
// with a rematch button and the host's season is untouched; the pause menu has "Quit the friendly".
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 const code=await T.connect(h,g);
 await g.click('#gp2j');await h.waitForFunction(()=>GP2.id,null,{timeout:5000}).catch(()=>{});
 check(await h.evaluate(()=>!!GP2.id&&!G.live),'guest is Player 2 (room '+code+'), the host is between games');
 await g.waitForSelector('#glbtm',{timeout:6000}).catch(()=>{});
 check(!!await g.$('#glbtm'),"Player 2's bar shows the lobby");
 const before=await h.evaluate(()=>({lg:JSON.stringify(R.lg),pts:R.pts}));
 // made-up picks change nothing
 const bad=await h.evaluate(()=>{golLobbyHostMsg({t:'lob',tm:999,r:1},GP2.id);golLobbyHostMsg({t:'lob',tm:'3',r:1},GP2.id);golLobbyHostMsg({t:'lob',tm:4,r:1},'g99');return{tm:GLB.tm,r:GLB.r}});
 check(bad.tm==-1&&bad.r==0,"made-up picks change nothing",JSON.stringify(bad));
 // pick team 5, ready
 const tn=await g.evaluate(()=>R.lg.t[5].n);
 await g.selectOption('#glbtm','5');await g.waitForTimeout(400);
 await g.waitForFunction(()=>$('glbr'),null,{timeout:3000}).catch(()=>{});await g.click('#glbr');
 await h.waitForFunction(()=>GLB.r,null,{timeout:5000}).catch(()=>{});
 await h.evaluate(()=>{GOL.mini=0;golUI()});
 const hp=await h.evaluate(()=>({tm:GLB.tm,r:GLB.r,btn:$('glbgo')&&!$('glbgo').disabled,txt:$('golp').textContent}));
 check(hp.tm==5&&hp.r==1&&hp.btn&&hp.txt.includes(tn),"the host's panel shows Player 2's pick and ready, and Start is on",JSON.stringify({...hp,txt:undefined}));
 await g.waitForFunction(()=>GLB.lb&&GLB.lb.r,null,{timeout:4000}).catch(()=>{});await g.waitForTimeout(300);
 check(await g.evaluate(()=>/Ready ✓/.test($('gp2bar').textContent)),"Player 2's bar shows they are ready");
 if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await g.screenshot({path:path.join(SHOTS,'lobby-guest.png')});await h.screenshot({path:path.join(SHOTS,'lobby-host.png')})}
 // start
 await h.click('#glbgo');await h.waitForTimeout(800);
 const st=await h.evaluate(()=>({live:G.live,olf:G.olf,opp:G.opp.i,on:gp2Live()}));
 check(st.live&&st.olf&&st.opp==5&&st.on,'the friendly starts against Player 2\'s team, with Player 2 running it',JSON.stringify(st));
 await g.waitForFunction(()=>GP2.act,null,{timeout:6000}).catch(()=>{});
 check(await g.evaluate(()=>GP2.act&&!$('glbtm')),"Player 2's bar is the game bar now");
 // the pause menu has a way out
 await h.evaluate(()=>gameLobby());
 check(await h.evaluate(()=>/Quit the friendly/.test($('modal').textContent)),'the pause menu has "Quit the friendly"');
 await h.evaluate(()=>closeLobby());
 // the end: final score, rematch, the season untouched
 await h.evaluate(()=>{G.sc=[10,3];finish()});
 const end=await h.evaluate(()=>({t:$('modal').textContent,live:G.live,olf:G.olf}));
 check(/Online friendly: You win!/.test(end.t)&&/10 - 3/.test(end.t)&&/Rematch/.test(end.t)&&!end.live&&!end.olf,'the end: the final score and a rematch button',end.t.slice(0,120));
 const after=await h.evaluate(()=>JSON.stringify(R.lg));
 check(after===before.lg,"the host's season is untouched");
 await h.evaluate(()=>{const b=[...document.querySelectorAll('#modal button')].find(b=>/Rematch/.test(b.textContent));if(b)b.click()});await h.waitForTimeout(500);
 check(await h.evaluate(()=>G.live&&G.olf&&G.opp.i==5),'Rematch starts another friendly');
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
