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

// soccer's penalties with two at the keyboard: each shoots and dives for their own team, with their own keys only
const pens=async(T,o)=>{const {check}=T;
 // a penalty for team k, ready to be taken (the game stands still: steps are made by hand)
 const pen=(k,x={})=>o.evaluate(([k,x])=>{Object.assign(OPT,{pen2:1,pen3:1,pencam:1,shiftsh:1},x);if(!window._st){window._st=hStep;hStep=()=>{}}
   G.so=null;G.sp=null;G.dead=null;G.cel=null;G.koHold=null;G.half=1;G.phase='live';penStart(onT(k).find(e=>e.pos!='GK'));for(let i=0;i<90;i++)_st(1/60);const q=G.pen;return{t:q.e.t,u:q.user,kp:q.kp,st:q.st}},[k,x]);
 const st=()=>o.evaluate(()=>{const q=G.pen;return{s:q.s3i,dv:q.dv==null?null:q.dv,hold:!!q.hold,st:q.st,d:G.dir[q.e.t],cam:c4PenDir()}});
 const words=()=>o.evaluate(()=>{const f=CX.fillText,t=[];CX.fillText=function(s,...a){t.push(String(s));return f.call(this,s,...a)};try{hDraw()}finally{delete CX.fillText}return t});
 const press=async(...c)=>{for(const k of c)await o.keyboard.press(k)},K=[['KeyA','KeyD','Space','KeyW','KeyS'],['ArrowLeft','ArrowRight','Slash','ArrowUp','ArrowDown']];
 for(const k of[0,1]){const A=K[k],B=K[1-k],n=`Player ${k+1}`;
  for(const x of[{},{pencam:0},{pen3:0},{pen2:0}]){const r=await pen(k,x),w=Object.keys(x)[0]||'all on';
   await press(A[x.pencam===0?3:0]);const a=await st(),want=a.cam?2-a.d:1;   // (the camera looks at the goal: left is up or down the goal line)
   await press(B[x.pencam===0?4:1]);const b=await st();await press(B[x.pencam===0?3:0]);const b2=await st(),dv=a.cam?a.d:1;
   await o.keyboard.down(A[2]);const h=await st();await o.evaluate(()=>{for(let i=0;i<24;i++)_st(1/60)});await o.keyboard.up(A[2]);const e=await o.evaluate(()=>({st:G.pen.st,ph:G.phase,by:G.b.lt===G.pen.e,dive:G.pen.gk.dive?Math.sign(G.pen.gk.dive.ty-34):0,on:G.pen.on}));
   check(r.t===k&&r.u=='shoot'&&r.kp===1-k&&a.s===want&&a.dv===null&&b.s===want&&b.dv===dv&&b2.dv===dv&&h.hold&&e.st!='wait'&&e.by&&e.dive===dv,`${n} shoots and Player ${2-k} dives, each with their own keys (${w}${x.pen3===0||x.pen2===0||x.pencam===0?' off':''})`,JSON.stringify({r,a,b,h,e}))}
  // Player's own screen words: both people's keys, and nobody's choice
  await pen(k);const t0=(await words()).filter(t=>/^Player \d/.test(t));await press(A[0],B[1]);const t1=(await words()).filter(t=>/^Player \d/.test(t));
  check(t0.length===2&&t0[0].startsWith(n+' shoots')&&t0.some(t=>/the \/ key (for|to stay)/.test(t))&&t0.some(t=>/hold Space|, Space to/.test(t))&&t1.some(t=>/ready/.test(t)),`${n}'s penalty: both see their keys, and no choice is shown`,JSON.stringify([t0,t1]));
  if(SHOTS){await o.evaluate(()=>hDraw());await o.screenshot({path:path.join(SHOTS,`pen-${k+1}.png`)})}}
 // no key from the keeper: held direction, else the middle; and a save is possible, as is a goal
 const odds=await o.evaluate(()=>{const R0={};for(const k of[0,1])for(const c of[1,0])for(const d of[-1,0,1]){let g=0,n=250;for(let i=0;i<n;i++){G.so=null;G.phase='live';penStart(onT(k).find(e=>e.pos!='GK'));const q=G.pen;q.wait=0;q.s3i=c;q.ay=PEN3Y[c];q.hold={t:PEN_PT*.6};q.dv=d;penGo();if(q.goal)g++}R0[k+(c?':':':corner ')+d]=g/n}return R0});
 check([0,1].every(k=>odds[k+':corner -1']>.2&&odds[k+':corner -1']<odds[k+':corner 1']&&odds[k+':-1']<.75&&odds[k+':1']>.75&&odds[k+':1']>odds[k+':-1']+.2),'the right dive saves, the wrong one does not, for both',JSON.stringify(odds));
 // couch mode off: the computer shoots and keeps, as before
 const off=await o.evaluate(()=>{const c=G.ctl2;G.ctl2=null;const u=[];for(const k of[0,1]){G.phase='live';penStart(onT(k).find(e=>e.pos!='GK'));u.push([G.pen.user,G.pen.c2||0]);G.pen=null}G.ctl2=c;G.phase='live';return u});
 check(JSON.stringify(off)=='[["shoot",0],["keep",0]]','one player: penalties as before',JSON.stringify(off));
 await o.evaluate(()=>{hStep=_st;delete window._st;G.pen=null;G.phase='live'})};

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
  await pens(T,o);
  // a draw: the shootout is played to its end by both, and the cup goes on
  const so=await o.evaluate(()=>{const rd=R.cup.rd;G.phase='live';G.dead=null;G.sp=null;G.half=2;G.sc=[1,1];endHalf();if(!G.so)return{so:0};
   const by=[0,0];let cpu=0,last=null;for(let i=0;i<60*400&&!G.so.done;i++){const q=G.pen;if(q&&q!==last){last=q;if(q.user!='shoot'||q.kp!==1-q.e.t)cpu++}
    if(q&&q.st=='wait'&&!(q.wait>0)){const c=q.e.t?'Slash':'Space';if(!q.hold){const K=[['KeyW','KeyS','Space'],['ArrowUp','ArrowDown','Slash']],d=i%3;if(d<2)for(let j=0;j<=i%2;j++)hKey(K[q.e.t][d],true);hKey(K[1-q.e.t][(i>>1)%3],true);hKey(c,true)}else if(q.hold.t>.4){hKey(c,false);by[q.e.t]++}}hStep(1/60)}return{so:1,done:G.so.done,pens:G.pens,rd,by,cpu}});
  check(so.so&&so.done&&so.pens[0]!==so.pens[1]&&so.by[0]>2&&so.by[1]>2&&so.pens[0]+so.pens[1]>1&&!so.cpu,'a drawn cup match: both take their own penalties in the shootout, to its end',JSON.stringify(so));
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
