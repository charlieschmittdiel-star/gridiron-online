// Online test for all three games: same-keyboard "2-player couch mode", switched on offline, stays out of online play.
// Not part of the game download.
//
//   node build/online-test/couch-test.js [--game football|hoops|soccer] [--shots DIR]
//                                        (from the repo root, after npm install here; about 15 seconds a game)
//
// Online, a game against the computer has one player: no Player 2 buttons, ring or keys, and the computer runs its own
// team. In a game with a friend the seat still works, and when they stop the computer gets its team back. The couch
// switch isn't on the Game features page there, the setting itself is not changed, and offline couch mode still works.
const {setup,arg}=require('./lib.js'),path=require('path'),SHOTS=arg('--shots',null),GAME=arg('--game','football');
const offline=async(T,o)=>{const c=await T.browser.newContext({viewport:{width:1100,height:700}}),p=await c.newPage();p.on('pageerror',e=>T.errs.push('offline: '+e.message));
 await p.addInitScript(o=>{for(const k in o)localStorage.setItem(k,o[k])},{...o,gddev:'TEST-ABCD'});
 await p.goto(T.PAGE.replace(/online\/.*/,(GAME=='football'?'':GAME+'/')+'index.html'));await p.waitForTimeout(1500);
 await p.evaluate(()=>[...document.body.children].forEach(e=>{if(+getComputedStyle(e).zIndex>=100)e.remove()}));return p};   // (the access-code screen would get the keys)

const court=async()=>{const T=await setup(),{check}=T,base=T.PAGE,key=GAME+'_opt',opt={[key]:JSON.stringify({p2:1})};console.log(GAME+':');
 // start a game and look at it: is there a second player, is couch mode's line on the screen, is its switch on the features page
 const play=p=>p.evaluate(()=>{if(!R){startUI();newLeagueGo()}playGame();closeModal();G.paused=false;G.intro=0});
 const see=async p=>{await p.waitForTimeout(400);return p.evaluate(()=>{const f=CX.fillText,t=[];CX.fillText=function(s,...a){t.push(String(s));return f.call(this,s,...a)};try{hDraw()}finally{delete CX.fillText}
   return{ctl2:!!G.ctl2,sign:t.some(s=>/^Player 2: arrows/.test(s)),live:!!G.live}})};
 const sw=p=>p.evaluate(()=>{if(!R){startUI();newLeagueGo()}const u=$('ui'),h=u.hidden;featUI();const r=/2-player couch/.test(u.textContent);u.hidden=h;return r});
 const o=await offline(T,opt);check(await sw(o),'offline: the couch switch is on the Game features page');await play(o);let r=await see(o);check(r.ctl2&&r.sign,'offline: couch mode works',JSON.stringify(r));
 const before=await o.evaluate(()=>{const e=G.ctl2;return e.t});check(before===1,'offline: Player 2 has the other team');
 // soccer's cup matches start in their own way (cupPlay): draw a round with your club in it, and press Play
 const cup=p=>p.evaluate(()=>{const C=R.cup;G=null;R.day=C.days[C.rd];do cupDraw();while(!cupMine());homeUI();const b=[...document.querySelectorAll('#ui button')].find(b=>b.textContent=='Play the cup match');if(b)b.click();closeModal();G.paused=false;G.intro=0;return!!b&&!!G.cupTie});
 if(GAME=='soccer'){check(await cup(o),'offline: a cup match starts');r=await see(o);check(r.ctl2&&r.sign,'offline: couch mode works in the cup',JSON.stringify(r));
  // arrows move Player 2's man, and not yours
  const mv=await o.evaluate(()=>{G.phase='live';G.dead=null;G.sp=null;G.koHold=null;const e=G.ctl2;e.x=40;e.y=34;e.vx=e.vy=0;give(e);return{x:e.x,y:e.y}});await o.keyboard.down('ArrowUp');await o.waitForTimeout(500);
  const at=await o.evaluate(()=>{const e=G.ctl2;return{x:e.x,y:e.y,t:e.t,up:G.ctl?G.ctl.ty:0}});await o.keyboard.up('ArrowUp');check(at.t===1&&at.y<mv.y-1.5&&Math.abs(at.x-mv.x)<1.5,"the arrows steer Player 2's man",`${(mv.y-at.y).toFixed(1)} m up`);
  // a draw: the shootout is played to its end, and the cup goes on
  const so=await o.evaluate(()=>{const rd=R.cup.rd;G.phase='live';G.dead=null;G.sp=null;G.half=2;G.sc=[1,1];endHalf();if(!G.so)return{so:0};
   for(let i=0;i<60*400&&!G.so.done;i++){const q=G.pen;if(q&&q.user=='shoot'&&q.st=='wait'&&!(q.wait>0)){if(!q.hold)hKey('Space',true);else if(q.hold.t>.4)hKey('Space',false)}hStep(1/60)}return{so:1,done:G.so.done,pens:G.pens,rd}});
  check(so.so&&so.done&&so.pens[0]!==so.pens[1],'a drawn cup match: the shootout is played to its end',JSON.stringify(so.pens));
  await o.waitForFunction(()=>/Penalties/.test($('modal').textContent)&&!$('modal').hidden,null,{timeout:9000}).catch(()=>{});
  check(await o.evaluate(rd=>{const t=/Penalties/.test($('modal').textContent);doneGame();return t&&R.cup.res.some(r=>r.rd===rd&&(r.a===0||r.b===0)&&r.pens)},so.rd),'... and the result counts in the cup')}

 T.PAGE=base.replace('football.html',GAME+'.html');const h=await T.open('host',{goName:'Hosty',...opt}),g=await T.open('guest',{goName:'Guesty',...opt});
 check(!await sw(h),'online: no couch switch on the Game features page');await play(h);r=await see(h);
 check(r.live&&!r.ctl2&&!r.sign,'online, nobody in the Player 2 seat: one player',JSON.stringify(r));if(SHOTS)await h.screenshot({path:path.join(SHOTS,`couch-${GAME}.png`)});
 await T.connect(h,g);await g.evaluate(()=>netSend({t:'p2',on:1}));await h.waitForFunction(()=>gp2Live()&&G.ctl2,null,{timeout:5000}).catch(()=>{});r=await see(h);
 check(r.ctl2&&!r.sign,"a friend is Player 2: two players, and no second keyboard on the host's screen",JSON.stringify(r));
 r=await see(g);check(!r.sign,"... or on the friend's");
 await g.evaluate(()=>netSend({t:'p2',on:0}));await h.waitForFunction(()=>!GP2.id,null,{timeout:5000});r=await see(h);
 check(r.live&&!r.ctl2&&!r.sign,'the friend goes back to watching: the computer has its team again',JSON.stringify(r));
 check(await h.evaluate(()=>{const a=G.ctl2;p2Key('Comma',true);return !a&&!G.ctl2}),"couch mode's keys do nothing");
 if(GAME=='soccer'){await cup(h);r=await see(h);check(r.live&&!r.ctl2&&!r.sign,'online cup match: one player',JSON.stringify(r))}
 check(await h.evaluate(k=>{featAll(1);return JSON.parse(localStorage.getItem(k)).p2===1},key),'the offline setting is left as it was, also by "All on"');
 // the league page
 T.PAGE=base.replace('football.html',GAME+'-league.html');const l=await T.open('league',{goName:'Hosty',...opt});l.setDefaultTimeout(9000);
 await l.waitForSelector('#crn');await l.click('#crov .go:text("New league")');await l.click('#crov .go:text("Next")');await l.click('.crg button >> nth=2');await l.waitForFunction(()=>CRT.on&&NET.code);await l.evaluate(()=>crOv(''));
 check(!await sw(l),'league: no couch switch either');await play(l);r=await see(l);check(r.live&&!r.ctl2&&!r.sign,'league game against the computer: one player',JSON.stringify(r));
 await T.done()};

const football=async()=>{const T=await setup(),{check}=T,solo=T.PAGE,opt={gdopt:JSON.stringify({p2:1})};console.log('football:');
 const sw=p=>p.evaluate(()=>{const m=$('modal'),h=m.hidden;featUI();const r=/2-player couch/.test(m.textContent);m.hidden=h;return r});
 const pre=(p,poss)=>p.evaluate(poss=>{const d=poss=='U'?1:-1;$('modal').hidden=true;Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:1,clk:120,poss,dir:d,los:60-d*15,nl:60-d*5,down:1,ytg:10,run:false});setup();
   if($('tip'))$('tip').style.display='none';G.pbOpen=true;ui();return{on:!!p2on(),n:document.querySelectorAll('#plays [data-p2],#plays .p2l,#plays .pb6p2').length,cards:document.querySelectorAll('#pb .card').length}},poss);
 // offline it still works
 const o=await offline(T,opt);check(await sw(o),'offline: the couch switch is on the Game features page');await o.evaluate(()=>playNext());await o.waitForFunction(()=>G&&G.live&&P);
 {const r=await pre(o,'U');check(r.on&&r.n>0,'offline: couch mode works',JSON.stringify(r))}
 // a league game against the computer
 T.PAGE=solo.replace('football.html?solo=1&','franchise.html?');const f=await T.open('league',{goName:'Hosty',...opt});
 await f.click('text=Create a league');await f.waitForSelector('.onfg');await f.locator('.onfg button').nth(3).click();await f.click('text=Go to my team');
 await f.evaluate(()=>startGame());await f.waitForFunction(()=>G&&G.live&&P);
 for(const s of['C','U']){const r=await pre(f,s);check(!r.on&&!r.n&&r.cards>9,`league game, ${s=='C'?'defense':'offense'}: your playbook, and nothing for a second player`,JSON.stringify(r));
  if(SHOTS){await f.waitForTimeout(400);await f.screenshot({path:path.join(SHOTS,`couch-${s}.png`)})}}
 check(!await sw(f),'online: no couch switch on the Game features page');
 // (the computer's game plan: as often as with couch mode off. It never had one)
 const plan=await f.evaluate(()=>{const s=G.adj,c=G.adjC,pl=R.plan,S=RND_S,run=v=>{OPT.p2=v;rndSeed(7);let n=0;for(let i=0;i<80;i++){G.adj=G.adjC=null;xNewGame();if(G.adjC)n++}return n};delete R.plan;
   const a=run(1),b=run(0);OPT.p2=1;R.plan=pl;G.adj=s;G.adjC=c;rndSeed(S);return[a,b]});
 check(plan[0]===plan[1]&&plan[0]>0,"the computer makes its own game plan, as with couch mode off",plan.join(' and ')+' of 80 games');
 check(await f.evaluate(()=>OPT.p2==1&&JSON.parse(localStorage.getItem('gdopt')).p2==1),'the offline setting is left as it was');
 // a game with a friend
 T.PAGE=solo;const h=await T.open('host',{goName:'Hosty',...opt}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(500);check(!await h.evaluate(()=>p2on()),'a room with nobody in the Player 2 seat: off');await T.connect(h,g);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000});
 for(let i=0;i<6&&await T.popup(h);i++)await h.waitForTimeout(200);
 for(const s of['C','U']){const r=await pre(h,s);check(r.on&&!r.n,`a friend is Player 2, ${s=='C'?'their':"the host's"} ball: two players, no buttons for them on the host's screen`,JSON.stringify(r))}
 await h.evaluate(()=>gp2Set(null));check(!await h.evaluate(()=>p2on()),'the friend goes back to watching: off again');
 await T.done()};
(GAME=='football'?football:court)().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
