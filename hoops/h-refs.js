'use strict';
// Referees that move like people and keep the same look all game.
// Before: every drawn frame each ref slid a fixed share of the way to his spot (h-fx.js), so a long pass sent him
// zooming across the floor (faster still on a high refresh rate screen), his legs never moved, and his skin, hair
// and beard were picked from where he was standing (h-look.js), so they changed many times a second as he moved.
// Now each ref has a real top speed (walk, jog, run when the play is far away), speeds up and slows down smoothly,
// runs with his legs moving at a real pace, faces the play, and keeps one look for the whole game.
// Wraps hDraw (outermost, to move the refs before h-fx.js draws them), drawFig (the ref figure) and newGame.
const REFC={walk:4,jog:9,run:14,acc:16};   // feet per second (an NBA guard's top speed is about 25); acc in ft/s per second
const REFM={last:0,v:[0,0,0],ph:[0,0,0]};
// the same spots h-fx.js aims for: trail ref, lead ref, slot ref
function refTargets(){const b=G.b,bx0=b.st=='held'&&b.h?b.h.x:(b.x||47);
 return[[bx0-10,-1.8],[bx0+6,51.8],[clamp(bx0+(G.dir[G.poss]>0?25:-25),4,90),51.8]].map(t=>[clamp(t[0],2,92),t[1]])}
function refMove(){const now=performance.now(),dt=Math.min(.05,(now-(REFM.last||now))/1000);REFM.last=now;
 if(!REFS)REFS=[{x:40,y:-1.8},{x:60,y:51.8},{x:80,y:51.8}];
 const T=refTargets(),live=dt>0&&!G.paused&&!G.rp&&!G.viewer&&G.phase!='over';
 const ts=(typeof SM!='undefined'&&!G.auto?SM.ts:1)*(typeof paceK=='function'?paceK():1);
 REFS.forEach((r,i)=>{const tx=T[i][0];let v=REFM.v[i]||0;
  if(live){const d=tx-r.x,ad=Math.abs(d),top=ad>26?REFC.run:ad>9?REFC.jog:REFC.walk,want=ad<.6?0:Math.sign(d)*Math.min(top,ad*1.6),
    step=REFC.acc*dt*ts;v+=clamp(want-v,-step,step);r.x+=v*dt*ts;if(Math.abs(v)<.05&&ad<.6)v=0;
    REFM.ph[i]=(REFM.ph[i]||0)+(Math.abs(v)>.8?Math.PI*(1.3+Math.abs(v)*.1)*dt*ts:0)}
  r.y=T[i][1];REFM.v[i]=v;
  // h-fx.js still nudges each ref .04 of the way to his spot when it draws; start him where that lands on our spot
  r.x=(r.x-.04*tx)/.96})}
// the ref figure: running legs and arms, facing the play, one look all game
function refFig(x,y,arms,i){const [gx,gy]=P(x,y,0),H=6.1*S*HZ,v=REFM.v[i]||0,sp=Math.abs(v),b=G.b,bx0=b.st=='held'&&b.h?b.h.x:(b.x||47);
 const face=sp>REFC.walk+1?Math.sign(v):(bx0>=x?1:-1),seed=(G.refSeed||900)+i*137,L=benchLook(seed,0);
 const o=Object.assign({},L,{gx,y0:gy,H,face,jer:'#f8fafc',trim:'#f8fafc',shorts:'#111',sock:'#111',shoe:SHOES[1],num:null,kit:'ref',cel:0,wf:1});
 const hw=.07*H,sw=.1*H,shY=gy-.8*H,amp=clamp(sp/14,0,1),ph=REFM.ph[i]||0,LD=face>0?'R':'L',sd=s=>s=='R'?1:-1;
 const P0={c:0,lean:face*amp*.03*H,sx:1,hand:{},foot:{},eb:{L:1,R:-1},kb:-face,flick:null,dy:amp>.05?-Math.abs(Math.sin(ph))*amp*.012*H:0};
 ['L','R'].forEach(s=>{const q=ph+(s===LD?0:Math.PI);P0.foot[s]=[gx+sd(s)*hw*1.1+face*Math.sin(q)*amp*.17*H,gy-Math.max(0,Math.cos(q))*amp*.06*H];
  const qa=ph+(s===LD?Math.PI:0);P0.hand[s]=[gx+sd(s)*(sw+.02*H)+P0.lean+face*Math.sin(qa)*amp*.08*H,shY+(.3-amp*.05)*H]});
 if(arms){P0.hand.L=[gx-sw-.06*H,shY-.3*H];P0.hand.R=[gx+sw+.06*H,shY-.3*H];P0.eb.L=-1;P0.eb.R=1}
 CX.fillStyle='rgba(0,0,0,.25)';CX.beginPath();CX.ellipse(gx,gy,.13*H,.045*H,0,0,7);CX.fill();fig3(o,P0)}
{const _hd=hDraw;hDraw=function(){if(G&&CX&&G.ent&&feat('side2'))try{refMove()}catch(e){}return _hd()}}
if(typeof drawFig=='function'){const _df=drawFig;drawFig=function(x,y,col,trim,seated,arms,ref){
  if(!ref||!G||!REFS||typeof fig3!='function'||typeof m3On!='function'||!m3On())return _df(x,y,col,trim,seated,arms,ref);
  const i=REFS.findIndex(r=>Math.abs(r.y-y)<.01&&Math.abs(r.x-x)<.01);if(i<0)return _df(x,y,col,trim,seated,arms,ref);
  try{if(typeof pvProj=='function'&&PROJ===pvProj&&typeof pvLocal=='function')return pvLocal(x,y,pvF(y)*HV.BIG,()=>refFig(x,y,arms,i));return refFig(x,y,arms,i)}
  catch(err){return _df(x,y,col,trim,seated,arms,ref)}}}
// a new crew of refs each game (the same three all game long)
{const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{g.refSeed=900+Math.floor(rnd()*5000);REFS=null;REFM.v=[0,0,0];REFM.last=0}catch(e){}return g}}
