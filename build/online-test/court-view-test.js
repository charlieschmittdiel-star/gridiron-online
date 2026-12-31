// Hardwood Lab and Pitch Lab online: do both players get the game's own normal screen? (online/cview.js)
//   node court-view-test.js hoops      node court-view-test.js soccer      (add --shots <folder> for pictures)
// Two real browsers: the host plays, the guest takes the seat. Checks what each of them sees (own team as "you", yellow
// ring, name tags, tips, Menu, no couch-mode text), that the guest's keys, clicks, meter and menus do what they do
// offline, and that turning the game around for Player 2 never leaves anything turned.
const {setup,arg}=require('./lib.js'),path=require('path');
const GAME=process.argv[2]=='soccer'?'soccer':'hoops',SHOTS=arg('--shots',null),HOOPS=GAME=='hoops';
(async()=>{
 const T=await setup(),{check}=T;T.PAGE=T.PAGE.replace('football.html',GAME+'.html');
 const [h,g]=await Promise.all([T.open('host',{goName:'Hosty'}),T.open('guest',{goName:'Guesty'})]);
 const shot=(p,n)=>SHOTS?p.screenshot({path:path.join(SHOTS,`${GAME}-${n}.png`)}):null;
 // wait until f is true on page p (false after ms)
 const until=(p,f,a,ms=5000)=>p.waitForFunction(f,a,{timeout:ms,polling:50}).then(()=>true,()=>false);
 // the words drawn on the canvas, for a moment
 const words=p=>p.evaluate(()=>new Promise(ok=>{const S=new Set(),f=CX.fillText;CX.fillText=function(t,...a){S.add(String(t));return f.call(this,t,...a)};setTimeout(()=>{CX.fillText=f;ok([...S])},500)}));
 const strokes=p=>p.evaluate(()=>new Promise(ok=>{const S=new Set(),f=CX.stroke;CX.stroke=function(...a){if(typeof CX.strokeStyle=='string')S.add(CX.strokeStyle);return f.apply(this,a)};setTimeout(()=>{CX.stroke=f;ok([...S])},500)}));
 await h.evaluate(()=>{if(!R){startUI();newLeagueGo()}playGame();closeModal();G.paused=false});
 const solo=await words(h);
 await T.connect(h,g);await g.evaluate(()=>{GOL.mini=0;golUI()});await g.click('#gp2j');
 check(await until(g,()=>GP2.act&&GP2.me&&G&&G.ctl&&G.ent.length>=10&&!G.ctl2),'the guest takes the seat and steers a player');
 await g.evaluate(()=>{GOL.mini=1;golUI()});await h.waitForTimeout(400);

 // ---------- what each sees ----------
 const H=await h.evaluate(()=>({tm:G.tm.slice(),name:R.t[G.tm[1]].n,ctl2:G.ctl2&&G.ctl2.p.id,sc:G.sc.slice()}));
 const V=await g.evaluate(()=>({tm:G.tm.slice(),name:R.t[0].n,t:G.ctl.t,ctl:G.ctl.p.id,ctl2:!!G.ctl2,help:HIDEHELP,menu:getComputedStyle($('gtop')).display!='none',n:G.ent.filter(e=>e.t===0).length,mine:G.ent.filter(e=>e.t===0).every(e=>e.p.tid===0),
  bar:getComputedStyle($('gp2bar')).display}));
 check(V.tm[0]===0&&V.name===H.name&&V.mine,'on the guest\'s page their team is "you"',V.name);
 check(V.t===0&&V.ctl===H.ctl2&&!V.ctl2,'their player is the one with the ring');
 check(V.menu&&V.help===await h.evaluate(()=>HIDEHELP)&&V.bar=='none','Menu button and help line as on the host\'s page, no extra bar');
 const [wh,wg,sg]=await Promise.all([words(h),words(g),strokes(g)]);
 check(!wh.concat(wg).some(t=>/Player 2|online|Hosty|Guesty|blue ring/i.test(t)),'no couch-mode or online text on either court',wh.concat(wg).filter(t=>/Player 2|online|Hosty|Guesty|blue ring/i.test(t)).join('|'));
 const kinds=[['playbook or tactics line',HOOPS?/^Offense: .*\(C\)/:/./],['your stamina bar',/ · \d\d?$|^\w+ .*\d\d?$/]];
 kinds.forEach(([n,re])=>check(solo.some(t=>re.test(t))===wg.some(t=>re.test(t))&&wh.some(t=>re.test(t))===wg.some(t=>re.test(t)),n+' as offline'));
 await Promise.all([shot(h,'host'),shot(g,'guest')]);
 // turning around: twice is the same, and nothing is left turned
 const same=await h.evaluate(()=>{const f=()=>JSON.stringify([...golState().m].map(([k,v])=>[k,v[0]]))+JSON.stringify(KEYS)+JSON.stringify(OPT);const a=f();cvIn(1,()=>{});const b=f();cvState();return a===b&&f()===a&&!CVW.f&&!CVW.hid});
 check(same,'turning the game around twice gives the same game');

 // ---------- the guest's stick: right is right on their own screen ----------
 const live=()=>until(h,()=>G.phase=='live'&&!G.paused,null,8000);
 await live();
 const who=await h.evaluate(()=>{const e=G.ctl2;window.hold=setInterval(()=>{if(G.ent.includes(e))G.ctl2=e},5);return e.p.id});   // (no switching to another player meanwhile)
 const place=()=>Promise.all([h,g].map(p=>p.evaluate(id=>{const e=G.ent.find(e=>e.p.id===id);return[e.x,e.y]},who)));
 // (soccer: nobody moves until the kick-off is passed, so the host passes it; then the ball goes far away, out of play)
 if(!HOOPS){await h.keyboard.press('Space');check(await until(h,()=>!G.koHold&&(!CVW.v||!CVW.v.p.koHold)),'Space takes the kick-off');
  await h.evaluate(()=>{window.freeze=()=>{const b=G.b;Object.assign(b,{own:null,to:null,kind:'loose',shot:null,x:8,y:60,z:0,vx:0,vy:0,vz:0})};window.fz=setInterval(freeze,30);const e=G.ctl2;e.x=60;e.y=20;e.vx=e.vy=0})}
 // (basketball goes on meanwhile: a pass to him, a loose ball or a body in his way may take him elsewhere, so up to 4 tries)
 let a0,b0,a1,b1;for(let n=0;n<(HOOPS?4:1);n++){await live();
  if(HOOPS)await h.evaluate(()=>{const e=G.ctl2;e.x=47;e.y=25;e.vx=e.vy=0});await g.waitForTimeout(600);
  [a0,b0]=await place();await g.keyboard.down('KeyD');await g.waitForTimeout(500);[a1,b1]=await place();await g.keyboard.up('KeyD');
  if(b1[0]-b0[0]>1.5&&a1[0]-a0[0]<-1)break}
 check(b1[0]-b0[0]>1.5,'D moves their player right on their screen',(b1[0]-b0[0]).toFixed(1));
 check(a1[0]-a0[0]<-1,'(which is the other way on the host\'s)',(a1[0]-a0[0]).toFixed(1));await h.evaluate(()=>{clearInterval(hold);if(window.fz)clearInterval(fz)});

 // ---------- the guest's own menu ----------
 await g.keyboard.press('Escape');
 check(await until(g,()=>!$('modal').hidden&&/Paused/.test($('modal').textContent)),'Esc opens the game\'s own menu for them');
 check(await until(h,()=>G.paused&&CVW.pz),'... and the host\'s game waits');
 const mb=await g.evaluate(()=>[...$('modal').querySelectorAll('button')].map(b=>b.textContent.trim()));console.log('       guest menu: '+mb.join(' | '));
 check(!mb.some(t=>/sim|quit|exit/i.test(t))&&mb.some(t=>/leave the room/i.test(t)),'only what makes sense online in it');
 check(await until(h,()=>$('golov').textContent.includes('Guesty is in the menu')),'the host sees why');await shot(g,'guest-menu');
 await g.keyboard.press('Escape');check(await until(h,()=>!G.paused&&!CVW.pz),'closing it goes on');
 await h.keyboard.press('Escape');check(await until(g,()=>/Hosty is in the menus/.test($('golov').textContent)),'the host\'s menu: the guest sees why');
 const hm=await h.evaluate(()=>[...$('modal').querySelectorAll('button')].map(b=>b.textContent.trim()));console.log('       host menu:  '+hm.join(' | '));
 await h.keyboard.press('Escape');await until(h,()=>!G.paused);await until(g,()=>!G.paused);
 // P pauses and goes on; the host can go on without them
 await g.keyboard.press('KeyP');check(await until(h,()=>G.paused&&CVW.pz),'P pauses');await h.keyboard.press('KeyP');check(await until(h,()=>!G.paused&&!CVW.pz)&&await until(g,()=>!G.paused&&!CVW.pk),'the host presses P to play on');

 // ---------- substitutions ----------
 await g.keyboard.press('Escape');await g.waitForTimeout(200);await g.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>/substitutions/i.test(b.textContent)).click());await shot(g,'guest-subs');
 const sb=await g.evaluate(GAME=>{const k=GAME=='hoops',on=k?onT(0).slice().sort((a,b)=>a.i-b.i):onT(0).filter(e=>e.pos!='GK'),o=on[k?4:3].p.id,i=k?subCands(on[4])[0].id:G.bench[0].map(x=>x&&x.id!=null?x.id:x).find(x=>{const p=R.pl.find(q=>q.id===x);return p&&p.pos!='GK'});return{o,i}},GAME);
 if(HOOPS)await g.evaluate(s=>{subPick(s.o);subPick(s.i)},sb);else await g.evaluate(s=>{SUBP=s.i;subDo(s.o)},sb);
 check(await until(h,s=>G.ent.some(e=>e.t===1&&e.p.id===s.i)&&!G.ent.some(e=>e.p.id===s.o),sb),'a substitution from their own screen');
 check(await until(g,s=>G.ent.some(e=>e.t===0&&e.p.id===s.i),sb),'... shows on it');
 await g.evaluate(()=>{closeModal();if(typeof subClose=='function')subClose();G.paused=false});await until(h,()=>!G.paused);

 if(HOOPS){
  // ---------- the playbook, a timeout ----------
  await g.keyboard.press('Escape');await g.waitForTimeout(150);await g.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>b.textContent=='Playbook').click());
  await g.evaluate(()=>{const r=[...$('modal').querySelectorAll('input[name=po]')].find(x=>/'post'/.test(x.getAttribute('onchange')));r.click()});
  check(await until(h,()=>G.calls[1].o=='post'),'their playbook choice reaches the game',await h.evaluate(()=>G.calls[0].o+' / '+G.calls[1].o));check(await g.evaluate(()=>getComputedStyle($('golp')).visibility=='hidden'),'(the online pill steps aside for a menu)');await g.keyboard.press('Escape');await until(h,()=>!G.paused);
  const ball=k=>h.evaluate(k=>{giveBall(k,'top');G.phase='live';G.dead=null;G.shot=24},k);
  await ball(1);await g.waitForTimeout(300);await g.keyboard.press('Escape');await g.waitForTimeout(200);
  const to0=await h.evaluate(()=>G.to.slice());await g.evaluate(()=>{const b=[...$('modal').querySelectorAll('button')].find(b=>/^Timeout/.test(b.textContent));if(b)b.click()});
  check(await until(h,t=>G.to[1]===t[1]-1&&G.to[0]===t[0],to0),'their timeout');check(await until(g,()=>/Timeout/.test($('modal').textContent)&&/Playbook/.test($('modal').textContent)),'... with the game\'s timeout screen');
  check(await h.evaluate(()=>$('modal').hidden),'... on their page only');await shot(g,'guest-timeout');await g.keyboard.press('Escape');await until(h,()=>!G.paused);await live();
  // ---------- the shot meter: what they see counts ----------
  let good=0,n=0,seen=0;for(let i=0;i<4;i++){
   await h.evaluate(()=>{giveBall(1,'top');G.phase='live';G.dead=null;G.shot=24;G.ent.forEach(e=>{if(e.t===0){e.x=5;e.y=5}});const e=G.ctl2=G.b.h,s=G.dir[1],hx=hoopX(s);e.x=hx-s*16;e.y=25;e.vx=e.vy=0;e.mv=e.act=null});
   await g.waitForTimeout(260);await g.keyboard.down('Space');
   const up=await g.evaluate(()=>new Promise(ok=>{const t0=performance.now();let m=0;const f=()=>{const v=G.meter?G.meter.t/MT:0;if(v)m=1;if(v>=.915){dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' '}));return ok({v,m})}if(performance.now()-t0>2500){dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' '}));return ok({v,m})}requestAnimationFrame(f)};f()}));await g.keyboard.up('Space');
   if(up.m)seen++;await g.waitForTimeout(150);const q=await h.evaluate(()=>({l:CVW.v.p.lastMeter&&CVW.v.p.lastMeter.v,msg:G.msg,p:CVW.v.p.msg,mine:G.lastMeter&&G.lastMeter.t>0,fx:CVW.v.p.relFx&&CVW.v.p.relFx.txt}));n++;if(q.l!=null&&Math.abs(q.l-up.v)<.005)good++;console.log('       let go at',up.v.toFixed(3),'counted',q.l&&q.l.toFixed(3),q.fx)}
  check(seen==4,'their meter shows on their screen',seen+' of 4');check(good>=3,'and is judged by what they saw',good+' of '+n);
  // ---------- halftime: each their own plan ----------
  await live();await h.evaluate(()=>{G.q=2;G.clk=.05;G.b={st:'held',h:G.ctl||onT(0)[0],x:47,y:25,z:3}});
  check(await until(h,()=>/Halftime/.test($('modal').textContent),null,9000)&&await until(g,()=>/Halftime/.test($('modal').textContent)),'halftime: the game\'s own screen on both');
  const half=await g.evaluate(()=>$('modal').querySelector('h2').textContent);console.log('       '+half);await shot(g,'guest-half');
  await h.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>/plan\[0\]='pace'/.test(b.getAttribute('onclick'))).click());check(await until(h,()=>G.paused,null,1500),'the host is ready: the game waits for the guest');
  await g.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>/plan\[0\]='paint'/.test(b.getAttribute('onclick'))).click());
  check(await until(h,()=>G.plan[0]=='pace'&&G.plan[1]=='paint'&&!G.paused),'both plans count, the game goes on',JSON.stringify(await h.evaluate(()=>G.plan)))}

 if(!HOOPS){
  // ---------- the tactics screen ----------
  const pick=(sel,v)=>g.evaluate(([sel,v])=>{const x=[...$('modal').querySelectorAll('select')].find(s=>s.getAttribute('onchange').includes(sel));if(!x)return false;x.value=v;x.dispatchEvent(new Event('change'));return true},[sel,v]);
  await live();const t0=await h.evaluate(()=>JSON.stringify([G.tac[0],R.t[0].form,R.coach||{}]));
  await g.keyboard.press('Escape');await g.waitForTimeout(150);await g.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>b.textContent=='Tactics').click());
  await pick('ccForm','3-5-2');check(await until(h,()=>onT(1).filter(e=>e.pos=='CB').length==3),'their formation reaches the game');
  await pick('CC().line','high');await pick('CC().tempo','fast');await g.waitForTimeout(200);
  check(await until(h,()=>CVW.v.x.coach&&CVW.v.x.coach.line=='high'),'... and their instructions',await h.evaluate(()=>JSON.stringify(CVW.v.x.coach)));await shot(g,'guest-tactics');
  check(await h.evaluate(t=>JSON.stringify([G.tac[0],R.t[0].form,R.coach||{}])===t,t0),'the host\'s own tactics stay as they were');
  await g.keyboard.press('Escape');await until(h,()=>!G.paused);await g.keyboard.press('KeyC');check(await until(h,()=>G.tac[1].m!='bal'),'C changes their mentality',await h.evaluate(()=>G.tac[0].m+' / '+G.tac[1].m));
  // ---------- a corner: theirs to take, then theirs to defend ----------
  const corner=k=>h.evaluate(k=>{const s=G.dir[k];restart('corner',k,s>0?104.5:.5,.5)},k);
  await corner(1);check(await until(g,()=>G.sp&&G.sp.kind=='corner'&&G.sp.k===0&&G.sp.user&&G.sp.placed),'their corner: they take it');check(await g.evaluate(()=>G.sp.x>90),'(at the right end on their screen)');await g.waitForTimeout(900);
  const [c1,c2]=await Promise.all([words(g),words(h)]);await Promise.all([shot(g,'guest-corner'),shot(h,'host-corner')]);console.log('       guest: '+c1.filter(t=>t.length>4&&!/ · \d+$/.test(t)).join(' | ').slice(0,260));console.log('       host:  '+c2.filter(t=>/aim|cross|Space|short|Corner|move/i.test(t)).join(' | ').slice(0,160));
  await g.keyboard.down('Space');await g.waitForTimeout(350);await g.keyboard.up('Space');check(await until(h,()=>G.phase=='live'&&!G.sp),'Space kicks it');
  await corner(0);await until(g,()=>G.sp&&G.sp.k===1&&G.sp.placed);await g.waitForTimeout(500);check(await g.evaluate(()=>!G.sp.user||G.sp.user!=='take'&&G.sp.k===1),'the host\'s corner');
  const d0=await h.evaluate(()=>[G.ctl2.x,G.ctl2.y]);await g.keyboard.down('KeyW');await g.waitForTimeout(450);await g.keyboard.up('KeyW');const d1=await h.evaluate(()=>[G.ctl2.x,G.ctl2.y,!!G.sp]);
  check(!d1[2]||d1[1]-d0[1]>.4,'they move their defender meanwhile',(d1[1]-d0[1]).toFixed(1));await h.keyboard.down('Space');await h.waitForTimeout(300);await h.keyboard.up('Space');await until(h,()=>!G.sp);
  // ---------- penalties (Right Shift shoots, as in the game's own hints) ----------
  const pen=k=>h.evaluate(k=>{const e=onT(k).find(e=>e.pos=='ST')||onT(k)[9];penStart(e)},k);
  await pen(1);check(await until(g,()=>G.phase=='pen'&&G.pen&&G.pen.user=='shoot'&&G.pen.wait<=0),'their penalty: they shoot');
  const [p1,p2]=await Promise.all([words(g),words(h)]);console.log('       guest: '+p1.filter(t=>t.length>2).join(' | ').slice(0,260));console.log('       host:  '+p2.filter(t=>/A or D|A\/D|W or S|dive|save/i.test(t)).join(' | ').slice(0,160));
  await Promise.all([shot(g,'guest-pen'),shot(h,'host-pen')]);
  const ay0=await g.evaluate(()=>G.pen.ay);await g.keyboard.down('KeyD');await g.waitForTimeout(330);await g.keyboard.up('KeyD');await g.waitForTimeout(200);const ay1=await g.evaluate(()=>[G.pen.ay,c4PenDir()]);
  check((ay1[0]-ay0)*ay1[1]>.7,'D aims right in the penalty view',(ay1[0]-ay0).toFixed(1));
  await g.keyboard.down('ShiftRight');const pw=await g.evaluate(()=>new Promise(ok=>{const t0=performance.now();const f=()=>{const o=G.pen&&G.pen.hold;if(o&&o.t>.45||performance.now()-t0>2000){const v=o?o.t:-1;dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftRight',key:'Shift'}));return ok(v)}requestAnimationFrame(f)};f()}));await g.keyboard.up('ShiftRight');
  check(pw>.4,'their power bar shows',pw.toFixed(2));check(await until(h,()=>G.b.shot&&G.b.shot.pen&&G.b.shot.e.t===1||G.phase!='pen'),'letting go shoots');await until(h,()=>!(G.b.shot&&G.b.shot.pen),null,6000);
  await until(h,()=>G.phase!='pen',null,4000);await pen(0);check(await until(g,()=>G.phase=='pen'&&G.pen&&G.pen.e.t===1&&G.ctl===G.pen.gk),'the host\'s penalty: they are the keeper');await g.waitForTimeout(400);
  const kw=await words(g);await Promise.all([shot(g,'guest-keep')]);console.log('       guest: '+kw.filter(t=>/A or D|A\/D|W or S|dive|save|middle/i.test(t)).join(' | ').slice(0,160));
  await g.keyboard.press('KeyD');await g.waitForTimeout(200);const dv=await g.evaluate(()=>[G.pen.dv,c4PenDir()]);check(dv[0]*dv[1]===1,'D picks a dive to the right',dv.join());
  await until(h,()=>G.pen.wait<=0);await h.keyboard.down('ShiftRight');await h.waitForTimeout(300);await h.keyboard.up('ShiftRight');check(await until(h,()=>G.pen.done&&G.pen.gk.dive),'the keeper dives',await h.evaluate(()=>(G.pen.goal?'goal':'no goal')+' dive to '+(G.pen.gk.dive&&G.pen.gk.dive.ty.toFixed(1))));
  await until(h,()=>G.phase!='pen'&&!(G.b.shot&&G.b.shot.pen),null,6000);
  // ---------- half time: each their own talk ----------
  await live();await h.evaluate(()=>{G.half=1;G.clk=9e9;G.stop=[0,0]});
  check(await until(h,()=>/Half time/.test($('modal').textContent)&&!$('modal').hidden,null,9000)&&await until(g,()=>/Half time/.test($('modal').textContent)&&!$('modal').hidden),'half time: the team talk on both');await shot(g,'guest-half');console.log('       '+await g.evaluate(()=>$('modal').querySelector('h2').textContent));
  const talk=(p,t)=>p.evaluate(t=>{const b=[...$('modal').querySelectorAll('button')].find(b=>(b.getAttribute('onclick')||'').includes("'"+t+"'"));if(b)b.click();return!!b},t);
  check(await talk(h,'calm')&&await until(h,()=>G.paused,null,1500),'the host is ready: the game waits for the guest');check(await talk(g,'praise')&&await until(h,()=>G.talk[0]=='calm'&&G.talk[1]=='praise'),'both talks count',JSON.stringify(await h.evaluate(()=>G.talk)));
  await g.evaluate(()=>{if(!$('modal').hidden){closeModal();G.paused=false}});await h.evaluate(()=>{if(!$('modal').hidden){closeModal();G.paused=false}});check(await until(h,()=>!G.paused),'the second half starts')}

 // ---------- the end: their own result screen ----------
 await h.evaluate(HOOPS=>{if(HOOPS){G.q=4;G.sc=[50,61];G.clk=.05;G.phase='live';G.dead=null}else{G.half=2;G.sc=[1,1];G.cupTie=1;G.clk=9e9;G.stop=[0,0]}},HOOPS);
 if(!HOOPS){   // a level cup tie: the shootout, their kick wins it
  check(await until(h,()=>!!G.so,null,9000),'a level cup tie: the shootout');await h.evaluate(()=>{G.so.turn=1;G.so.n=[5,4];G.so.g=[0,3];G.so.log=[[0,0,0,0,0],[1,1,1,0]]});
  check(await until(g,()=>G.so&&G.pen&&G.pen.user=='shoot'&&G.pen.wait<=0&&G.ctl===G.pen.e,null,8000),'their kick: they shoot');await Promise.all([shot(g,'guest-shootout'),shot(h,'host-shootout')]);
  const ay0=await g.evaluate(()=>[G.pen.ay,c4PenDir()]);await g.keyboard.down('KeyD');await g.waitForTimeout(330);await g.keyboard.up('KeyD');await g.waitForTimeout(200);const ay1=await g.evaluate(()=>G.pen.ay);
  check((ay1-ay0[0])*ay0[1]>.7,'D aims right',(ay1-ay0[0]).toFixed(1));await g.keyboard.down('ShiftRight');await g.waitForTimeout(400);await g.keyboard.up('ShiftRight');check(await until(h,()=>G.so.done&&G.so.w===1,null,8000),'it is taken, and settles it')}
 check(await until(g,()=>G&&G.phase=='over'&&!$('modal').hidden,null,15000),'the end: a result screen for the guest');
 const e=await g.evaluate(()=>({t:$('modal').textContent.replace(/\s+/g,' ').slice(0,90),b:[...$('modal').querySelectorAll('button')].map(b=>b.textContent.trim())}));console.log('       '+e.t+' ['+e.b.join(' | ')+']');
 check(/win|you go through/i.test(e.t.slice(0,60)),'it is their win');await shot(g,'guest-end');
 await g.evaluate(()=>[...$('modal').querySelectorAll('button')].find(b=>b.textContent=='Close').click());check(await g.evaluate(()=>$('modal').hidden&&document.body.classList.contains('golw')),'closing it leaves them in the room');
 await until(h,()=>!$('modal').hidden);const he=await h.evaluate(()=>$('modal').textContent.replace(/\s+/g,' ').slice(0,60));check(/loss|lose|lost|defeat|you go out|you are out/i.test(he),'the host\'s own screen says loss',he);
 await h.waitForTimeout(1500);await T.done()})().catch(e=>{console.error(e);process.exit(1)});
