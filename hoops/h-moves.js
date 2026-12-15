'use strict';
// B12 + B7 + B13: dribble moves, finishing moves, a new button layout, and defense that can counter.
// B12  The arrow toward the basket was an "explosive drive" that froze your man up to 60% of the time ("Blew right
//      by him!") with no setup. That move is gone. In its place: BURST. It only explodes if you just beat your man
//      with a dribble move (crossover, spin, hesitation, behind the back). Without that it's a plain jab step that
//      fools nobody, and a defender who read your move is still right there.
// B7   Offense: R crossover, J spin, K hesitation, L behind the back, B (or arrow toward the hoop) burst,
//      Z fadeaway (hold/let go like Space) or Euro step near the rim, I dunk (hold/let go near the rim),
//      plus the old Space shoot, E pass, Q lob, G pump fake, F screen, Shift sprint. Layups pick finger roll or
//      reverse by themselves when they fit. A legend in the corner shows the keys for what you're doing (H hides it).
//      Touch: a new button pad with the moves, labels that switch on defense.
// B13  Every dribble move has a short window (shown over the ball handler as a little timing bar). On defense:
//      E = steal (beats crossovers and behind-the-backs), R = strip (beats spins and hesitations).
//      Right button in the window = you take it (a perfect read always works). Early, late or the wrong button =
//      you lose a step. Steal and strip have cooldowns (shown as a ring at your feet), so mashing doesn't work.
//      CPU ball handlers use the same moves on you, and CPU defenders try the same counters on yours.
{const add=[['On the court','moves2','Dribble moves and counters','Crossover, spin, hesitation and behind the back (R J K L), a burst after a move that beats your man, fadeaways and Euro steps (Z), dunks (I). On defense, E steals crossovers and R strips spins and hesitations if you time it.'],
 ['Help','legend','Controls legend','A small box in the corner with the keys for what you can do right now (H hides it).']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const mv2=()=>feat('moves2');
// k: name, T: how long the move takes, w: the window a defender can counter it in, ctr: the button that counters it,
// beat: base chance it beats your man, msg: what the screen says when it works
const MV={cross:{n:'Crossover',T:.42,w:[.10,.27],ctr:'steal',beat:.30,msg:'Crossed him up!'},
 btb:{n:'Behind the back',T:.46,w:[.14,.30],ctr:'steal',beat:.27,msg:'Behind the back, too smooth'},
 spin:{n:'Spin',T:.5,w:[.16,.33],ctr:'strip',beat:.33,msg:'Spun right past him!'},
 hesi:{n:'Hesitation',T:.55,w:[.20,.38],ctr:'strip',beat:.28,msg:'Froze him!'}};
const MVC={ctrCD:1.1,stealCD:1.1,burstW:.9,burstK:1.35,perfect:.045,cpuTry:.07};
const CTRN={steal:'Steal',strip:'Strip'};
// ---------- helpers ----------
const mvHas=e=>G&&G.phase=='live'&&G.b.st=='held'&&G.b.h===e;
function mvDir(e){const hx=hoopX(G.dir[e.t]),dx=hx-e.x,dy=25-e.y,l=Math.hypot(dx,dy)||1;return[dx/l,dy/l,l]}
function mvGuard(e){const D=onT(opp(e.t)).filter(d=>dist(d,e)<5.5).sort((a,b)=>dist(a,e)-dist(b,e));return e.man&&dist(e.man,e)<5.5?e.man:D[0]||null}
function mvFx(e,txt,col,t){G.mvFx=G.mvFx||[];G.mvFx.push({e,txt,col,t:t||1})}
// ---------- starting a move ----------
function startMove(e,k){if(!mv2()||!mvHas(e)||e.mv||(e.cd.mv||0)>0||e.stun>0||(G.meter&&G.meter.e===e))return false;const M=MV[k];if(!M)return false;
 const [ux,uy]=mvDir(e);let side;const mvv=e===G.ctl&&!G.auto?moveVec():null;
 if(mvv){side=(mvv[0]*-uy+mvv[1]*ux)>=0?1:-1}else{const lat=(e.vx||0)*-uy+(e.vy||0)*ux;side=k=='cross'||k=='btb'?(lat>0?-1:1):(rnd()<.5?1:-1)}
 e.mv={k,t:0,d:mvGuard(e),side,res:0,bonus:0};e.mv.d0=e.mv.d?dist(e.mv.d,e):99;e.cd.mv=M.T+.3;e.act={k:k=='spin'?'spin':k=='hesi'?'hesi':'cross',t:0};G.ev.push('bounce');
 // shaky handles can cough it up
 if(rnd()<Math.max(0,62-e.p.sk.han)*.0025){e.mv=null;bx(e,'tov');say('Lost the handle!',1);G.ev.push('steal');G.b={st:'loose',x:e.x,y:e.y,z:1,vx:(rnd()-.5)*10,vy:(rnd()-.5)*10,vz:2,t:0};return true}
 // a CPU defender may try to read it
 const d=e.mv.d;if(d&&!(d===G.ctl&&!G.auto&&d.t===0)&&!(G.ctl2&&d===G.ctl2)){const iq=IQ(d.t),pa=clamp(MVC.cpuTry+(d.p.sk.stl-60)/140+(iq-.7)*.25,.04,.34);
  if(rnd()<pa){const right=rnd()<.7+iq*.2;e.mv.cpu={at:M.w[0]+(M.w[1]-M.w[0])*(rnd()*1.5-.25),btn:right?M.ctr:(M.ctr=='steal'?'strip':'steal')}}}
 return true}
// the velocity a move gives the ball handler
function mvVel(e){const m=e.mv,M=MV[m.k],[ux,uy]=mvDir(e),px=-uy*m.side,py=ux*m.side,v=topSpd(e),f=m.t/M.T;
 if(m.k=='cross'||m.k=='btb')return f<.6?[px*v*1.05+ux*v*.25,py*v*1.05+uy*v*.25]:[ux*v*.85+px*v*.2,uy*v*.85+py*v*.2];
 if(m.k=='spin'){const a=f*Math.PI;return[(px*Math.cos(a*.5)+ux*Math.sin(a*.5))*v*.85,(py*Math.cos(a*.5)+uy*Math.sin(a*.5))*v*.85]}
 /* hesi */return f<.55?[ux*v*.2,uy*v*.2]:[ux*v*1.2,uy*v*1.2]}
// the end of the window: did it beat him?
function mvResolve(e){const m=e.mv,M=MV[m.k],d=m.d;m.res=1;if(!d||d.stun>0)return;
 // the move already opened up a gap: that's a win too (no freeze, but the burst is on)
 if(dist(d,e)>6){e.burstW=MVC.burstW;mvFx(e,'GO!','#4ade80',.8);if(!(e===G.ctl&&!G.auto))e.drv=Math.max(e.drv||0,1.3);return}
 const s=e.p.sk;let p=M.beat+((s.han*.7+s.spd*.3)-d.p.sk.pd)/80+m.bonus;
 if(m.k=='hesi'&&Math.hypot(d.vx||0,d.vy||0)>7)p+=.15;                                  // hesitation works on a man who's flying at you
 if(typeof CAREER=='function'&&CAREER()&&typeof hasXF=='function'&&e===G.ctl&&hasXF('ankle'))p+=.1;
 if(rnd()<clamp(p,.06,.72)){d.bite=.45;d.stun=.5;e.burstW=MVC.burstW;say(M.msg,.9);mvFx(e,'GO!','#4ade80',.9);G.ev.push('cross');
  if(!(e===G.ctl&&!G.auto))e.drv=Math.max(e.drv||0,1.3)}}                                // a CPU handler attacks the gap
// ---------- counters (B13) ----------
function counter(d,btn){if(!d||G.phase!='live')return;const b=G.b;if(b.st!='held'||b.h.t===d.t)return;const e=b.h,m=e.mv;
 if(m&&m.d0<5&&dist(d,e)<6.5){const M=MV[m.k],t=m.t,W=M.w,inW=t>=W[0]&&t<=W[1],right=btn===M.ctr,perfect=Math.abs(t-(W[0]+W[1])/2)<MVC.perfect;
  if(inW&&right){const ch=perfect?1:clamp(.55+(d.p.sk.stl-e.p.sk.han)/100,.3,.85);
   if(rnd()<ch){e.mv=null;bx(d,'stl');bx(e,'tov');say(btn=='steal'?`Picked his pocket! ${d.p.ln}`:`Stripped! ${d.p.ln} takes it`,1.4);mvFx(d,perfect?'PERFECT READ':'GOT IT','#4ade80',1.1);G.ev.push('steal');
    G.b={st:'held',h:d,x:d.x,y:d.y,z:3};G.lastTouch=d.t;changePoss(d.t);setCtl();return true}
   mvFx(d,'ALMOST','#fbbf24',.9);return false}
  // early, late or the wrong button: he loses a step and the move gets easier
  d.stun=Math.max(d.stun||0,.38);d.bite=Math.max(d.bite||0,.3);m.bonus+=.25;mvFx(d,!right&&inW?'WRONG READ':t<W[0]?'TOO EARLY':'TOO LATE','#f87171',.9);return false}
 // no move to read: a plain steal try (strip without a move just bodies up)
 if(btn=='steal'){stealTry(d);return}mvFx(d,'BODY UP','#94a3b8',.6)}
function defPress(btn){const d=G.ctl;if(!d||G.poss===d.t)return;const key=btn=='steal'?'st2':'ctr';if((d.cd[key]||0)>0){mvFx(d,'COOLDOWN','#64748b',.5);return}
 d.cd[key]=btn=='steal'?MVC.stealCD:MVC.ctrCD;d.cd.st=0;d.act={k:'reach',t:0};counter(d,btn)}
// ---------- burst (replaces the old explosive drive) ----------
function burst(e){if(!mvHas(e)||(e.cd.am||0)>0)return;const [ux,uy]=mvDir(e),v=topSpd(e);
 if(e.burstW>0){e.burstW=0;e.dash={x:ux*v*MVC.burstK,y:uy*v*MVC.burstK,t:.5};e.cd.am=1.1;mvFx(e,'BURST','#38bdf8',.8)}
 else{e.dash={x:ux*v*.9,y:uy*v*.9,t:.16};e.cd.am=.9;mvFx(e,'JAB','#94a3b8',.6)}}                // a jab step: nobody bites
if(typeof arrowMove=='function'){const _am=arrowMove;arrowMove=function(code){const e=G.ctl,d=ARK[code],b=G.b;
  if(e&&d&&G.phase=='live'&&G.poss===0&&b.st=='held'&&b.h===e){if(d[0]){const toward=Math.sign(hoopX(G.dir[0])-e.x)||G.dir[0];if(d[0]===toward)return burst(e)}else if(mv2()&&!((e.cd.am||0)>0)){e.cd.am=.6;return crossover()}}
  return _am(code)}}
// a crossover is now a move with a window (or, with the switch off, the old one, and a burst can follow it)
{const _cr=crossover;crossover=function(){const e=G&&G.ctl;if(mv2()){if(e&&mvHas(e)&&!((e.cd.cr||0)>0)&&startMove(e,'cross')){e.cd.cr=.9;const mvv=moveVec();if(mvv){e.vx+=mvv[0]*4;e.vy+=mvv[1]*4}}return}
  const d=e&&e.man,was=d&&d.stun>0;_cr();if(d&&!was&&d.stun>0&&e)e.burstW=MVC.burstW}}
// ---------- moves drive the ball handler ----------
{const _uc=userControls;userControls=function(e,dt){if(mv2()&&G&&!G.auto){
   if(e.mv&&mvHas(e)){const [vx,vy]=mvVel(e);e.tx=vx;e.ty=vy;return true}
   if(e.euro&&mvHas(e)){const [ux,uy]=mvDir(e),v=topSpd(e);e.tx=(-uy*e.euro.side*.9+ux*.55)*v;e.ty=(ux*e.euro.side*.9+uy*.55)*v;return true}
   if(e.dkGo&&mvHas(e)){const [ux,uy]=mvDir(e),v=topSpd(e);e.tx=ux*v*1.1;e.ty=uy*v*1.1;return true}
   // fading away while the meter fills
   if(G.meter&&G.meter.e===e&&e.fadeReq){const [ux,uy]=mvDir(e);e.tx=-ux*5.5;e.ty=-uy*5.5;return true}}
  return _uc(e,dt)}}
{const _h=handlerAI;handlerAI=function(e,dt){if(mv2()&&e.mv&&mvHas(e)){const [vx,vy]=mvVel(e);e.tx=vx;e.ty=vy;return}
  // CPU ball handlers use the moves too (so you have something to read on defense)
  if(mv2()&&mvHas(e)&&!(e===G.ctl&&!G.auto)&&!(G.ctl2&&e===G.ctl2)&&!(e.drv>0)){const d=mvGuard(e),iq=IQ(e.t),[, ,l]=mvDir(e);
   if(d&&dist(d,e)<4.2&&l>8&&l<30&&!((e.cd.mv||0)>0)&&rnd()<dt*.55*(.5+iq*.5)*(e.p.sk.han/70)){const s=e.p.sk,ks=['cross','cross','btb','hesi'];if(s.han>=66)ks.push('btb','spin');if(s.str>=65||e.p.pos=='SF'||e.p.pos=='PF')ks.push('spin');if(startMove(e,pick(ks)))return}}
  return _h(e,dt)}}
// ---------- the clock of each move, Euro steps and dunk gathers ----------
{const _st=hStep;hStep=function(dt){_st(dt);if(!G||!G.ent)return;
  G.ent.forEach(e=>{const c=e.cd;if(c){['mv','st2','ctr'].forEach(k=>{if(c[k]>0)c[k]-=dt})}if(e.burstW>0)e.burstW-=dt;
   const m=e.mv;if(m){if(!mvHas(e)||G.phase!='live'){e.mv=null;return}m.t+=dt;const M=MV[m.k];
    if(m.cpu&&!m.cpu.done&&m.t>=m.cpu.at){m.cpu.done=1;if(counter(m.d,m.cpu.btn))return}
    if(e.mv&&!m.res&&m.t>=M.w[1])mvResolve(e);if(e.mv&&m.t>=M.T)e.mv=null}
   if(e.euro){e.euro.t+=dt;if(!mvHas(e)){e.euro=null}else if(e.euro.t>=.26){e.euro=null;e.layK='euro';e.act={k:'lay',t:0};if(typeof ctStart=='function'&&sh2())ctStart(e);shoot(e,.01+(e.p.sk.lay-65)*.002)}}
   if(e.dkGo){e.dkGo.t+=dt;if(!mvHas(e)){e.dkGo=null}else if(e.dkGo.t>=.2||Math.hypot(e.x-hoopX(G.dir[e.t]),e.y-25)<4.2){const r=e.dkGo.rel;e.dkGo=null;dunkGo(e,r)}}});
  if(G.mvFx){G.mvFx.forEach(f=>f.t-=dt);G.mvFx=G.mvFx.filter(f=>f.t>0)}}}
// layups pick their own style: reverse from under the rim or the baseline, finger roll for smooth finishers at speed
{const _s=shoot;shoot=function(e,q){if(mv2()&&e&&!e.layK&&G.b.st=='held'&&G.b.h===e){const hx=hoopX(G.dir[e.t]),d=Math.hypot(e.x-hx,e.y-25),s=G.dir[e.t];
   if(d<4.6&&!(e.act&&e.act.k=='dunk')){if((e.x-hx)*s>-.4&&Math.abs(e.y-25)>1.2)e.layK='reverse';else if(e.p.sk.lay>=70&&Math.hypot(e.vx||0,e.vy||0)>8)e.layK='finger'}}
  return _s(e,q)}}
// ---------- fadeaway, Euro step, dunk ----------
const canDunk=e=>e.p.sk.dnk>=55&&(e.p.sk.vert>=48||ftOf(e.p)>=6.7);
function fancyDown(){const e=G.ctl;if(!mvHas(e)||G.meter)return;const [ux,uy,l]=mvDir(e),toward=((e.vx||0)*ux+(e.vy||0)*uy);
 if(l<9.5&&(toward>3||l<5)){e.euro={t:0,side:((e.vx||0)*-uy+(e.vy||0)*ux)>0?-1:1};mvFx(e,'EURO STEP','#38bdf8',.7);return}
 if(l<6.5)return startShot();e.fadeReq=1;startShot();if(!(G.meter&&G.meter.e===e))e.fadeReq=0}
function fancyUp(){const e=G.ctl;if(G.meter&&G.meter.e===e)releaseShot()}
function dunkDown(){const e=G.ctl;if(!mvHas(e)||G.meter)return;const [, ,l]=mvDir(e);
 if(l>7.5){mvFx(e,'TOO FAR TO DUNK','#94a3b8',.8);return}
 if(!canDunk(e)){mvFx(e,'NOT A DUNKER 😅','#fbbf24',1);return startShot()}
 if(l>4.4){e.dkGo={t:0,rel:0};return}dunkGo(e,0)}
function dunkGo(e,rel){if(!mvHas(e))return;if(typeof ctStart=='function'&&sh2())ctStart(e);
 if(feat('laymt')&&feat('meter')&&!G.auto){G.meter={e,t:0,k:'dnk',close:1,dk:1};e.act={k:'gather',t:0};if(rel)setTimeout(()=>{if(G&&G.meter&&G.meter.e===e)releaseShot()},250);return}
 e.act={k:'dunk',t:0};shoot(e,.02)}
function dunkUp(){const e=G.ctl;if(e&&e.dkGo){e.dkGo.rel=1;return}if(G.meter&&G.meter.e===G.ctl&&G.meter.dk)releaseShot()}
// ---------- keys ----------
let LEGEND=true;try{LEGEND=OPT.legH?false:true}catch(e){}
{const _k=hKey;hKey=function(code,down){if(!G||!G.live||!mv2()||G.paused||G.phase!='live')return _k(code,down);const off=G.poss===0,e=G.ctl;
  if(code=='KeyH'){if(down){LEGEND=!LEGEND;OPT.legH=LEGEND?0:1;optSave()}return}
  if(off&&e&&G.b.st=='held'&&G.b.h===e){
   if(code=='KeyZ'){down?fancyDown():fancyUp();return}
   if(code=='KeyI'){down?dunkDown():dunkUp();return}
   if(!down&&['KeyJ','KeyK','KeyL','KeyB'].includes(code))return;
   if(code=='KeyJ'){startMove(e,'spin');return}if(code=='KeyK'){startMove(e,'hesi');return}if(code=='KeyL'){startMove(e,'btb');return}if(code=='KeyB'){burst(e);return}}
  if(!off&&down&&e){if(code=='KeyE'){defPress('steal');return}if(code=='KeyR'){defPress('strip');return}}
  if(code=='KeyZ'||code=='KeyI'){if(!down)fancyUp();return}
  return _k(code,down)}}
// ---------- what the screen shows ----------
// a timing bar over a ball handler in the middle of a move (the green part is when a counter works)
function mvBar(e){const m=e.mv,M=MV[m.k];let gx,gy;[gx,gy]=P(e.x,e.y,0);if(!isFinite(gx))return;const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.1:1),w=46,y=gy-h-S*2.6,x=gx-w/2;
 CX.fillStyle='rgba(15,23,42,.85)';CX.fillRect(x-3,y-14,w+6,22);CX.fillStyle='#e2e8f0';CX.font='800 10px system-ui,sans-serif';CX.textAlign='center';CX.textBaseline='middle';CX.fillText(M.n.toUpperCase()+' · '+(M.ctr=='steal'?'E':'R'),gx,y-7);
 const X=t=>x+w*Math.min(1,t/M.T);CX.fillStyle='#334155';CX.fillRect(x,y,w,4);CX.fillStyle=M.ctr=='steal'?'#22c55e':'#38bdf8';CX.fillRect(X(M.w[0]),y,X(M.w[1])-X(M.w[0]),4);CX.fillStyle='#fff';CX.fillRect(X(m.t)-1,y-2,2,8)}
function mvFxDraw(){(G.mvFx||[]).forEach(f=>{const e=f.e;if(!e||!e.p)return;let gx,gy;[gx,gy]=P(e.x,e.y,0);if(!isFinite(gx))return;const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.1:1),y=gy-h-S*3.6-(1-Math.min(1,f.t))*S;
 CX.globalAlpha=Math.min(1,f.t*2.5);CX.font='900 13px system-ui,sans-serif';CX.textAlign='center';CX.textBaseline='middle';const w=CX.measureText(f.txt).width+14;CX.fillStyle='rgba(15,23,42,.85)';CX.fillRect(gx-w/2,y-10,w,20);CX.fillStyle=f.col;CX.fillText(f.txt,gx,y);CX.globalAlpha=1})}
// cooldown ring at your defender's feet
function cdRing(){const d=G.ctl;if(!d||G.poss===d.t||G.auto)return;let gx,gy;[gx,gy]=P(d.x,d.y,0);if(!isFinite(gx))return;const r=S*1.55;
 [['st2',MVC.stealCD,'#22c55e',-1],['ctr',MVC.ctrCD,'#38bdf8',1]].forEach(([k,T,col,sd])=>{const c=Math.max(0,d.cd[k]||0);CX.strokeStyle=c>0?'rgba(100,116,139,.8)':col;CX.lineWidth=3;CX.beginPath();
  const a0=sd<0?Math.PI*.55:Math.PI*1.55,span=Math.PI*.9*(c>0?1-c/T:1);CX.ellipse(gx,gy,r,r*.4,0,a0,a0+span);CX.stroke()})}
// the controls legend (desktop); on touch screens the buttons are labeled instead
function legend(){if(!feat('legend')||!LEGEND||G.auto||(feat('touch')&&('ontouchstart' in window||navigator.maxTouchPoints>0)))return;const e=G.ctl;if(!e)return;const off=G.poss===0,has=off&&G.b.st=='held'&&G.b.h===e;
 let rows;if(G.phase=='ft')rows=[['Space','hold, let go in the green']];
 else if(has){const [, ,l]=mvDir(e);rows=l<9.5?[['Space','layup / dunk'],['I','dunk'],['Z','Euro step'],['E · Q','pass · lob'],['R J K L','cross · spin · hesi · behind']]:
  [['Space','shoot'],['Z','fadeaway'],['E · Q · 1-5','pass · lob · to'],['R J K L','cross · spin · hesi · behind'],['B or →','burst (after a move)'],['G · F','pump fake · screen']]}
 else if(off)rows=[['WASD','get open'],['Shift','sprint'],['F','call a screen']];
 else rows=[['E','steal (vs cross, behind)'],['R','strip (vs spin, hesi)'],['Space','jump / contest'],['Tab','switch']];
 rows.push(['P · H','pause · hide this']);
 const lw=12,w=212,h=rows.length*16+10,x=VW-w-10,y=VH-h-48;CX.fillStyle='rgba(15,23,42,.72)';CX.fillRect(x,y,w,h);CX.textBaseline='middle';CX.font='800 11px system-ui,sans-serif';
 rows.forEach(([k,t],i)=>{const yy=y+13+i*16;CX.textAlign='right';CX.fillStyle='#fde047';CX.fillText(k,x+66,yy);CX.textAlign='left';CX.fillStyle='#e2e8f0';CX.font='600 11px system-ui,sans-serif';CX.fillText(t,x+74,yy);CX.font='800 11px system-ui,sans-serif'})}
{const _dh=drawHUD;drawHUD=function(){const hh=HIDEHELP;if(mv2()&&feat('legend'))HIDEHELP=true;try{_dh()}finally{HIDEHELP=hh}if(!G||!mv2()||G.rp)return;
  try{G.ent.forEach(e=>{if(e.mv)mvBar(e)});mvFxDraw();cdRing();legend();tchLabels()}catch(x){}}}
// ---------- touch buttons ----------
const TCH2=[['KeyR','Cross','Strip'],['KeyJ','Spin',''],['KeyK','Hesi',''],['KeyL','Behind',''],
 ['KeyB','Burst',''],['KeyZ','Fade<br><small>Euro</small>',''],['KeyI','Dunk',''],['KeyQ','Lob','Switch'],
 ['ShiftLeft','Sprint','Sprint'],['KeyC','Play','Play'],['KeyE','Pass','Steal'],['Space','Shoot','Jump']];
function tch2(){const box=$('tbtn');if(!box||box.dataset.v2)return;box.dataset.v2=1;box.className='tb2';
 box.innerHTML=TCH2.map(([c,a])=>`<button data-c="${c}" class="${c=='Space'?'tb-big':c=='KeyE'?'tb-pass':/Key[RJKL]/.test(c)?'tb-mv':''}">${a}</button>`).join('');
 if(!$('tb2css')){const s=document.createElement('style');s.id='tb2css';s.textContent=`#tbtn.tb2{grid-template-columns:repeat(4,60px);gap:6px}#tbtn.tb2 button{height:50px;width:100%;min-width:0;padding:0;margin:0;font-size:12px;font-weight:800;border-color:#475569;box-sizing:border-box}
  #tbtn.tb2 button.tb-mv{border-color:#a78bfa}#tbtn.tb2 button.tb-big{border-color:#f97316;border-width:3px;font-size:14px}#tbtn.tb2 button.tb-pass{border-color:#22c55e}#tbtn.tb2 button.tb-off{opacity:.25}
  @media (max-width:700px),(max-height:430px){#tbtn.tb2{grid-template-columns:repeat(4,54px);gap:5px}#tbtn.tb2 button{height:46px;font-size:11px}}`;document.head.appendChild(s)}
 box.querySelectorAll('button').forEach(b=>{const c=b.dataset.c;const code=()=>G&&G.poss===1&&c=='KeyQ'?'Tab':c;
  b.addEventListener('touchstart',ev=>{ev.preventDefault();const k=code();KEYS[k]=1;hKey(k,true)},{passive:false});b.addEventListener('touchend',ev=>{ev.preventDefault();const k=code();KEYS[k]=0;hKey(k,false)},{passive:false});b.addEventListener('touchcancel',()=>{const k=code();KEYS[k]=0;hKey(k,false)})})}
let TCHP=null;
function tchLabels(){const box=$('tbtn');if(!box||!box.dataset.v2)return;const p=G.poss===0?0:1;if(TCHP===p)return;TCHP=p;
 box.querySelectorAll('button').forEach(b=>{const t=TCH2.find(x=>x[0]==b.dataset.c);if(!t)return;const lab=p?t[2]:t[1];b.innerHTML=lab||t[1];b.classList.toggle('tb-off',p===1&&!t[2])})}
if(typeof touchSetup=='function'){const _ts=touchSetup;touchSetup=function(){_ts();try{if(mv2())tch2()}catch(e){}}}
{const _pg=playGame;playGame=function(...a){TCHP=null;const r=_pg.apply(this,a);try{if(mv2()&&$('tbtn'))tch2()}catch(e){}return r}}
// ---------- the words around the game ----------
{const f=HFEATS.find(x=>x[1]=='arrows');if(f)f[3]='WASD moves. Arrow keys: toward the basket = burst (only explodes right after a move that beats your man), away = step-back, up/down = crossover. On defense they are quick slides.'}
try{if(typeof TUT!='undefined'&&TUT[0])TUT[0][0]='Move your player with W A S D. The arrow keys are moves: burst (after a move that beats your man), step-back and crossover.'}catch(e){}
try{if(typeof HINTS!='undefined'){HINTS.def='E steal (vs crossovers) · R strip (vs spins) · Space contest · Tab switch'}}catch(e){}
{const _kh=keysHTML;keysHTML=function(){let h=_kh();h=h.replace('Explosive drive','Burst (only right after a move that beats your man)');if(!mv2())return h;
  const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;
  return h+`<div class="cols"><table class="t"><tr><th colspan="2">Moves</th></tr>${r('Crossover','R')}${r('Spin','J')}${r('Hesitation','K')}${r('Behind the back','L')}${r('Burst (right after a move that beats him)','B or arrow toward the hoop')}${r('Fadeaway (hold, let go like Space)','Z')}${r('Euro step (near the rim)','Z')}${r('Dunk (hold, let go; near the rim)','I')}${r('Hide / show the corner legend','H')}</table>
  <table class="t"><tr><th colspan="2">Defense counters</th></tr>${r('Steal: beats crossovers and behind-the-backs in their window','E')}${r('Strip: beats spins and hesitations in their window','R')}${r('Early, late or wrong button: you lose a step','')}${r('Steal and strip have cooldowns (the ring at your feet)','')}</table></div>`}}
