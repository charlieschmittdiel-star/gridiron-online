// Online test for Gridiron Lab (football), milestone 1: one browser hosts and plays, a second one watches.
// Runs a local matchmaking (PeerJS) server (lib.js), so it needs no internet. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/watch-test.js [--secs 30] [--shots DIR]     (from the repo root)
//
// Checks: the guest joins through the panel; while watching, nothing can be saved on the guest's page; after the host
// plays for a while (moving, throwing, snapping) and the game is paused, the guest shows the same score, quarter, down,
// distance, ball and message; the "in the menus" sign appears while the host has a menu open; when the host closes the
// room the guest's page starts fresh with its own career exactly as it was; no errors on either page.
// Prints the bandwidth the host used. --shots saves host and guest screenshots taken at the same moment, mid-play.
const fs=require('fs'),path=require('path'),{setup,arg}=require('./lib.js');
const SECS=+arg('--secs',30),SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T,open=T.open,career=T.career;
 const h=await open('host',{goName:'Hosty'}),g=await open('guest',{goName:'Guesty'});
 await g.evaluate(()=>playNext());await g.waitForTimeout(1200);const mine=await career(g);   // the guest's own game and career
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 const code=await T.connect(h,g);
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
  if(st.modal){await T.popup(h);continue}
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
 // (the ball within a few hundredths: positions are sent to 2 decimals; the guest's texts have ’ for ': golTxt)
 const pick=()=>({ph:G.phase,sc:G.sc.join('-'),q:G.q,clk:Math.round(G.clk),down:G.down,ytg:G.ytg,poss:G.poss,msg:String(G.msg||'').replace(/’/g,"'"),ball:P&&P.b?P.b.st:'',bx:P&&P.b?P.b.x:0,by:P&&P.b?P.b.y:0});
 const hv=await h.evaluate(pick),gv=await g.evaluate(pick),near=Math.abs(hv.bx-gv.bx)<.05&&Math.abs(hv.by-gv.by)<.05;
 const r1=v=>Math.round(v*10)/10;for(const v of [hv,gv]){v.ball+=' '+r1(v.bx)+' '+r1(v.by);delete v.bx;delete v.by}
 const hs=JSON.stringify(hv),gs=JSON.stringify(gv),same=JSON.stringify({...hv,ball:0})==JSON.stringify({...gv,ball:0})&&hv.ball.split(' ')[0]==gv.ball.split(' ')[0]&&near;
 check(same,`after ${plays} plays the guest shows the same game`,same?hs.slice(0,90)+'...':'host '+hs+' guest '+gs);
 await h.evaluate(()=>{gameTick=window._olGt});
 console.log(`  ..   host sent ${kbs.toFixed(1)} KB/s; the guest held up to ${maxQ} updates (normal: 2-4)`);
 // the host opens a menu
 await h.evaluate(()=>{$('modal').hidden=false;$('modal').innerHTML='<div><h2>Pretend menu</h2></div>'});await h.waitForTimeout(500);
 const sign=await g.evaluate(()=>$('golov').style.display!='none'?$('golov').textContent:'');
 await h.evaluate(()=>{$('modal').hidden=true});await h.waitForTimeout(500);
 const gone=await g.evaluate(()=>$('golov').style.display=='none');
 check(sign=='Hosty is in the menus...'&&gone,'"in the menus" sign while the host has a menu open, gone after',sign);
 // the host closes the room
 await h.evaluate(()=>{GOL.mini=0;golUI()});await h.click('#golx');let after={q:'',note:''};
 // (the page loads again: that takes a few seconds on a busy computer)
 for(const t0=Date.now();Date.now()-t0<15000&&!/closed the room/.test(after.note);await g.waitForTimeout(100))after=await g.evaluate(()=>({q:location.search,note:(document.querySelector('#golp .gols')||{}).textContent||'',w:document.body.classList.contains('golw')})).catch(()=>after);
 // (closing the room on purpose says goodbye first, so the guest is told so and doesn't try to reconnect: rejoin.js)
 check(after.q.includes('bye=closed')&&!after.w&&/closed the room/.test(after.note),'guest page starts fresh when the host closes the room',after.note);
 const back=await career(g);check(back==mine,"guest's own career is untouched",back);
 check(await h.evaluate(()=>!GOL.role&&!!G),'host plays on after closing the room');
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
