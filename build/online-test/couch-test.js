// Online test for Gridiron Lab (football): same-keyboard "2-player couch mode", switched on offline, stays out of online
// play. Not part of the game download.
//
//   node build/online-test/couch-test.js [--shots DIR]     (from the repo root, after npm install here; about 15 seconds)
//
// In an Online franchise a game against the computer has one player: no Player 2 play buttons over the field, and the
// computer calls its own plays. In a game with a friend the seat still works. The setting itself is not changed.
const {setup,arg}=require('./lib.js'),path=require('path'),SHOTS=arg('--shots',null);
(async()=>{const T=await setup(),{check}=T,solo=T.PAGE,opt={gdopt:JSON.stringify({p2:1})};
 const pre=(p,poss)=>p.evaluate(poss=>{const d=poss=='U'?1:-1;$('modal').hidden=true;Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:1,clk:120,poss,dir:d,los:60-d*15,nl:60-d*5,down:1,ytg:10,run:false});setup();
   if($('tip'))$('tip').style.display='none';G.pbOpen=true;ui();return{on:!!p2on(),n:document.querySelectorAll('#plays [data-p2],#plays .p2l,#plays .pb6p2').length,cards:document.querySelectorAll('#pb .card').length}},poss);
 // a league game against the computer
 T.PAGE=solo.replace('football.html?solo=1&','franchise.html?');const f=await T.open('league',{goName:'Hosty',...opt});
 await f.click('text=Create a league');await f.waitForSelector('.onfg');await f.locator('.onfg button').nth(3).click();await f.click('text=Go to my team');
 await f.evaluate(()=>startGame());await f.waitForFunction(()=>G&&G.live&&P);
 for(const s of['C','U']){const r=await pre(f,s);check(!r.on&&!r.n&&r.cards>9,`league game, ${s=='C'?'defense':'offense'}: your playbook, and nothing for a second player`,JSON.stringify(r));
  if(SHOTS){await f.waitForTimeout(400);await f.screenshot({path:path.join(SHOTS,`couch-${s}.png`)})}}
 check(await f.evaluate(()=>OPT.p2==1&&JSON.parse(localStorage.getItem('gdopt')).p2==1),'the offline setting is left as it was');
 // a game with a friend
 T.PAGE=solo;const h=await T.open('host',{goName:'Hosty',...opt}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(500);check(!await h.evaluate(()=>p2on()),'a room with nobody in the Player 2 seat: off');await T.connect(h,g);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000});
 for(let i=0;i<6&&await T.popup(h);i++)await h.waitForTimeout(200);
 for(const s of['C','U']){const r=await pre(h,s);check(r.on&&!r.n,`a friend is Player 2, ${s=='C'?'their':"the host's"} ball: two players, no buttons for them on the host's screen`,JSON.stringify(r))}
 await h.evaluate(()=>gp2Set(null));check(!await h.evaluate(()=>p2on()),'the friend goes back to watching: off again');
 await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
