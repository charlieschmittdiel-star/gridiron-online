// Online test for Gridiron Lab (football): quick chat, who came and went, "even out lag". Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/social-test.js [--shots DIR]     (from the repo root)
//
// Checks: a guest's quick-chat line shows on the host and on every guest; too many in a row, and lines that don't
// exist, are dropped; the host's lines reach the guests; everyone is told when a friend joins and leaves, and the
// guest's panel says how many are in the room; with "even out lag" on, the host's keys arrive in the game about half
// Player 2's ping late, in order, and Player 2's panel says so; with it off they arrive at once.
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);
 const code=await T.connect(h,g);
 const g2=await T.open('guest2',{goName:'Third'});await g2.click('#golo');await g2.fill('#golc',code);await g2.click('#golj');
 await g2.waitForFunction(()=>GOL.got,null,{timeout:15000}).catch(()=>{});
 await g.waitForTimeout(800);
 const toasts=p=>p.evaluate(()=>[...document.querySelectorAll('#golchat .golt')].map(e=>e.textContent));
 check((await toasts(g)).some(t=>t=='Third joined'),'everyone is told when a friend joins',JSON.stringify(await toasts(g)));
 await g.evaluate(()=>{GOL.mini=0;golUI()});
 check(await g.evaluate(()=>/3 in the room/.test($('golp').textContent)),"the guest's panel says how many are in the room");
 // a chat line from the panel
 await g.click('#golcb');await g.waitForSelector('.golcl button');
 await g.evaluate(()=>{const b=[...document.querySelectorAll('.golcl button')].find(b=>b.textContent=='Nice catch!');b.click()});
 await h.waitForTimeout(600);
 const want='Guesty: Nice catch!';
 check((await toasts(h)).includes(want)&&(await toasts(g)).includes(want)&&(await toasts(g2)).includes(want),'a chat line shows on the host and on every guest');
 if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await g.screenshot({path:path.join(SHOTS,'social-guest.png')})}
 // too many in a row, and made-up lines
 const n0=(await toasts(h)).length;
 await h.evaluate(()=>{const id=[...GOL.guests.keys()][0];golSocHostMsg({t:'chat',i:2},id);golSocHostMsg({t:'chat',i:3},id);golSocHostMsg({t:'chat',i:99},id);golSocHostMsg({t:'chat',i:'1'},id);golSocHostMsg({t:'chat',i:-1},id)});
 await h.waitForTimeout(1300);
 await h.evaluate(()=>{const id=[...GOL.guests.keys()][0];golSocHostMsg({t:'chat',i:99},id)});
 const n1=(await toasts(h)).length;
 check(n1-n0<=1,'too many lines in a row, and lines that do not exist, are dropped',`${n1-n0} new`);
 // the host's line
 await h.evaluate(()=>golChatSend(5));await g.waitForTimeout(600);
 check((await toasts(g)).includes('Hosty: Wow'),"the host's lines reach the guests");
 // a friend leaves
 await g2.evaluate(()=>{GOL.mini=0;golUI();$('golx').click()});await g.waitForTimeout(1500);
 check((await toasts(g)).some(t=>t=='Third left'),'everyone is told when a friend leaves');

 // even out lag
 await g.click('#gp2j').catch(()=>g.evaluate(()=>netSend({t:'p2',on:1})));await h.waitForFunction(()=>gp2Live(),null,{timeout:5000}).catch(()=>{});
 await h.evaluate(()=>{NET.lag=40});await g.evaluate(()=>{NET.lag=40});await h.waitForTimeout(3000);
 // a key made in the page, timed from when it is pressed to when the game's own key handler sees it
 const timeKey=()=>h.evaluate(async()=>{const seen=[];const f=e=>{if(e.key=='m'||e.key=='n')seen.push([e.type+e.key,performance.now()])};addEventListener('keydown',f);addEventListener('keyup',f);
  const rtt=Math.round(netRtt(GP2.id)),t0=performance.now();for(const[t,k] of[['keydown','m'],['keyup','m'],['keydown','n']])document.body.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true}));
  document.body.dispatchEvent(new KeyboardEvent('keyup',{key:'n',bubbles:true}));
  await new Promise(r=>setTimeout(r,400));removeEventListener('keydown',f);removeEventListener('keyup',f);
  return{order:seen.map(s=>s[0]).join(','),ms:seen.length?Math.round(seen[0][1]-t0):null,rtt}});
 // (a busy browser hands a key over late, never early: the best of a few presses, all of them in order)
 const best=async()=>{let b=null,ok=1;for(let i=0;i<5;i++){const r=await timeKey();ok&=r.order=='keydownm,keyupm,keydownn,keyupn';if(r.ms!=null&&(!b||r.ms-r.rtt/2<b.ms-b.rtt/2))b=r}return{...b,ok:!!ok}};
 const on=await best();
 check(on.ms!=null&&Math.abs(on.ms-Math.min(150,on.rtt/2))<Math.max(25,on.rtt*.2)&&on.ok,'"even out lag" is on from the start: the host\'s keys arrive half a ping late, in order',JSON.stringify(on));
 await g.waitForTimeout(800);await g.evaluate(()=>{GOL.mini=1;golUI()});
 check(await g.evaluate(()=>/lag evened/.test($('golp').textContent)),"Player 2's panel says the host evens out lag");
 await h.evaluate(()=>{GOL.mini=0;golUI()});await h.click('#golev');
 const off=await best();
 check(off.ms!=null&&off.ms<5,'with it off, the host\'s keys count at once',JSON.stringify(off));
 if(SHOTS){await h.evaluate(()=>{GOL.mini=0;golUI()});await h.screenshot({path:path.join(SHOTS,'social-host.png')})}
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
