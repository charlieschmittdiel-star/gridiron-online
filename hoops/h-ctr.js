'use strict';
// Arrow-key counters on defense.
// When the man you're guarding starts a move, press the arrow key that matches the way the move takes him, inside the
// timing window (the bar over him now shows the arrow): ↑ beats a move going up the screen, → one going right, etc.
//  Crossover / behind the back (he goes to the side, usually ↑ or ↓): a well-timed read is a steal.
//  Jab step / step-back (toward or away from the hoop, usually ← or →): you stay attached, the move doesn't get him
//    anything, and his shot over the next second and a half is well contested.
//  Spin / hesitation (toward the hoop): a strip, like before.
//  Wrong arrow, too early or too late: you lose a step (as before). A PERFECT read in the middle of the window always works.
// CPU ball handlers now also use jab steps and step-backs on you (a step-back is followed by a jump shot).
// E on defense is now a plain reach-in steal, and R no longer counters (the arrows do). With no move to read, the
// arrows are still quick defensive slides. On a touch screen the Spin / Hesi / Behind / Burst buttons become ↑ ↓ ← →
// on defense. Also a "Move timing windows" slider in Settings makes the windows bigger or smaller.
// Wraps mvVel, mvResolve, handlerAI, hKey, hStep, makeProb, mvBar, legend, keysHTML. Load before h-hand.js.
{const add=[['On the court','arrowctr','Arrow-key counters','On defense, press the arrow the ball handler\'s move is taking him (the bar over him shows it) inside the window: a steal on crossovers, a lockdown on jabs and step-backs, a strip on spins and hesitations.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='def');if(c)c[2]+=' arrowctr'}catch(e){}
const ac=()=>feat('arrowctr')&&feat('moves2');
const ACT={lockT:1.6,lockK:.07,cpuRate:.32,snap:2.2,sym:{ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}};
// the two new CPU moves (ctr 'lock': read them right and you stay attached)
MV.jab={n:'Jab step',T:.45,w:[.12,.28],ctr:'lock',beat:.24,msg:'Jab step, froze him!'};
MV.sbk={n:'Step-back',T:.5,w:[.14,.31],ctr:'lock',beat:.3,msg:'Step-back, made space!'};
// the timing windows slider: every window grows or shrinks around its middle
Object.keys(MV).forEach(k=>{const M=MV[k],w0=M.w.slice();Object.defineProperty(M,'w',{get:()=>{const f=clamp(ltNum('hCtrW',1),.4,2.5),c=(w0[0]+w0[1])/2,h=(w0[1]-w0[0])/2*f;return[Math.max(0,c-h),Math.min(M.T,c+h)]},configurable:true})});
{const _mv=mvVel;mvVel=function(e){const m=e.mv;if(!m||(m.k!='jab'&&m.k!='sbk'))return _mv(e);const [ux,uy]=mvDir(e),v=topSpd(e),f=m.t/MV[m.k].T;
  if(m.read)return[0,0];
  if(m.k=='jab')return f<.3?[ux*v*.7,uy*v*.7]:f<.6?[-ux*v*.25,-uy*v*.25]:[ux*v*.95,uy*v*.95];
  return f<.6?[-ux*v*1.05,-uy*v*1.05]:[0,0]}}
{const _mr=mvResolve;mvResolve=function(e){if(e.mv&&e.mv.read){e.mv.res=1;return}return _mr(e)}}
// which arrow a move is: the way it takes him on the screen (x is left-right, y is up-down the screen)
function ctrArrow(e){const m=e.mv;if(!m)return null;const [ux,uy]=mvDir(e);let vx,vy;
 if(m.k=='cross'||m.k=='btb'){vx=-uy*m.side;vy=ux*m.side}else if(m.k=='sbk'){vx=-ux;vy=-uy}else{vx=ux;vy=uy}
 return Math.abs(vx)>=Math.abs(vy)?(vx>0?'ArrowRight':'ArrowLeft'):(vy>0?'ArrowDown':'ArrowUp')}
// your press: true if there was a move to read (so the arrow doesn't also slide you)
function arrowCounter(d,code){const b=G.b;if(!d||b.st!='held'||b.h.t===d.t)return false;const e=b.h,m=e.mv;if(!m||m.d0>=5||dist(d,e)>=6.5)return false;
 if((d.cd.ctr||0)>0){mvFx(d,'COOLDOWN','#64748b',.5);return true}d.cd.ctr=MVC.ctrCD;d.cd.st=0;d.act={k:'reach',t:0};
 const M=MV[m.k],want=ctrArrow(e),right=code===want,W=M.w,t=m.t,inW=t>=W[0]&&t<=W[1],perfect=Math.abs(t-(W[0]+W[1])/2)<MVC.perfect;
 if(!right){counter(d,M.ctr=='steal'?'strip':'steal');mvFx(e,'IT WAS '+ACT.sym[want],'#fbbf24',.8);return true}
 if(!inW||M.ctr!='lock'){counter(d,M.ctr);return true}
 // a jab or step-back read right: he gets nothing out of it and you're on him
 m.read=1;m.res=1;e.lockT=ACT.lockT;e.lockD=d;const [ux,uy]=mvDir(e);d.x=e.x+ux*ACT.snap;d.y=e.y+uy*ACT.snap;d.vx=e.vx;d.vy=e.vy;d.hu=.8;
 mvFx(d,perfect?'PERFECT READ':'LOCKED IN','#4ade80',1.1);G.ev.push('screen');return true}
// his shot while you're locked in is well contested
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(e&&e.lockT>0&&e.lockD&&dist(e.lockD,e)<5)r.p=clamp(r.p-ACT.lockK,.02,.97);return r}}
// CPU handlers jab and step back on you
{const _h=handlerAI;handlerAI=function(e,dt){try{if(ac()&&G&&!G.auto&&G.phase=='live'&&G.b.st=='held'&&G.b.h===e&&e.t===1&&!(e.drv>0)&&!e.mv&&!((e.cd.mv||0)>0)&&!(e.stun>0)){const d=G.ctl;
    if(d&&d.t===0&&e.man===d&&dist(d,e)<4.5){const [, ,l]=mvDir(e);if(l>9&&l<28&&rnd()<dt*ACT.cpuRate*(.5+IQ(e.t)*.5)){const k=l>13&&l<25&&e.p.sk.mid+e.p.sk.thr>120&&rnd()<.55?'sbk':'jab';if(startMove(e,k))return}}}}catch(err){}
  return _h(e,dt)}}
// after a step-back, a CPU shooter lets it fly
{const _st=hStep;hStep=function(dt){const was=G&&G.ent?G.ent.filter(e=>e.mv&&e.mv.k=='sbk'):[];_st(dt);if(!G||!G.ent)return;
  G.ent.forEach(e=>{if(e.lockT>0)e.lockT-=dt});
  was.forEach(e=>{if(e.mv||G.phase!='live'||G.b.st!='held'||G.b.h!==e||(typeof userE=='function'&&userE(e)))return;const info=shotInfo(e,e.x,e.y);if(info.d<26){e.drv=0;e.sbk=1.1;shoot(e,gauss()*.04)}})}}
// keys on defense
const ACT_TOUCH={KeyJ:'ArrowUp',KeyK:'ArrowDown',KeyL:'ArrowLeft',KeyB:'ArrowRight'};
{const _k=hKey;hKey=function(code,down){if(!ac()||!G||!G.live||G.paused||G.phase!='live'||G.poss!==1||G.auto)return _k(code,down);const d=G.ctl;
  const arrow=ACT.sym[code]?code:ACT_TOUCH[code];
  if(arrow){if(!down)return ACT.sym[code]?_k(code,down):undefined;if(arrowCounter(d,arrow))return;return ACT.sym[code]?_k(code,down):undefined}
  if(code=='KeyE'&&down&&d){if((d.cd.st2||0)>0){mvFx(d,'COOLDOWN','#64748b',.5);return}d.cd.st2=MVC.stealCD;d.cd.st=0;d.act={k:'reach',t:0};stealTry(d);return}
  if(code=='KeyR'&&down){if(d)mvFx(d,'COUNTER WITH THE ARROWS','#94a3b8',.8);return}
  return _k(code,down)}}
try{TCH2.forEach(t=>{const a={KeyJ:'↑',KeyK:'↓',KeyL:'←',KeyB:'→'}[t[0]];if(a)t[2]=a;if(t[0]=='KeyR')t[2]=''})}catch(e){}
// the bar over the ball handler shows the arrow to press (and the window, which the slider can change)
if(typeof mvBar=='function')mvBar=function(e){const m=e.mv,M=MV[m.k];let gx,gy;[gx,gy]=P(e.x,e.y,0);if(!isFinite(gx))return;const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.1:1),w=46,y=gy-h-S*2.6,x=gx-w/2;
 const vsMe=ac()&&G.poss===1&&e.t===1,key=vsMe?ACT.sym[ctrArrow(e)]:(M.ctr=='steal'?'E':M.ctr=='strip'?'R':'');
 CX.fillStyle='rgba(15,23,42,.85)';CX.fillRect(x-3,y-14,w+6,22);CX.fillStyle='#e2e8f0';CX.font='800 10px system-ui,sans-serif';CX.textAlign='center';CX.textBaseline='middle';CX.fillText(M.n.toUpperCase()+(key?' · '+key:''),gx,y-7);
 const X=t=>x+w*Math.min(1,t/M.T),W=M.w,col=M.ctr=='steal'?'#22c55e':M.ctr=='lock'?'#facc15':'#38bdf8';CX.fillStyle='#334155';CX.fillRect(x,y,w,4);CX.fillStyle=col;CX.fillRect(X(W[0]),y,X(W[1])-X(W[0]),4);CX.fillStyle='#fff';CX.fillRect(X(m.t)-1,y-2,2,8)};
// the corner legend on defense
if(typeof legend=='function'){const _lg=legend;legend=function(){if(!ac()||!G||G.poss!==1||G.phase=='ft')return _lg();
  if(!feat('legend')||!LEGEND||G.auto||(feat('touch')&&('ontouchstart' in window||navigator.maxTouchPoints>0)))return;const e=G.ctl;if(!e)return;
  const rows=[['↑ ↓ ← →','counter his move (match it)'],['E','reach for a steal'],['Space','jump / contest'],['Tab','switch'],['P · H','pause · hide this']];
  const w=212,h=rows.length*16+10,x=VW-w-10,y=VH-h-48;CX.fillStyle='rgba(15,23,42,.72)';CX.fillRect(x,y,w,h);CX.textBaseline='middle';
  rows.forEach(([k,t],i)=>{const yy=y+13+i*16;CX.font='800 11px system-ui,sans-serif';CX.textAlign='right';CX.fillStyle='#fde047';CX.fillText(k,x+66,yy);CX.textAlign='left';CX.fillStyle='#e2e8f0';CX.font='600 11px system-ui,sans-serif';CX.fillText(t,x+74,yy)})}}
{const _kh=keysHTML;keysHTML=function(){let h=_kh();if(!ac())return h;h=h.replace(/<table class="t"><tr><th colspan="2">Defense counters<\/th><\/tr>[\s\S]*?<\/table>/,'');
  const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;return h+`<table class="t"><tr><th colspan="2">Defense counters</th></tr>${r('Press the arrow his move is taking him (shown over him) inside the window','↑ ↓ ← →')}${r('Crossover / behind the back read right: steal','')}${r('Jab / step-back read right: you lock him up','')}${r('Spin / hesitation read right: strip','')}${r('Plain steal','E')}</table>`}}
