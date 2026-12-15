'use strict';
// The referee and linesmen move like people.
// Before: every drawn frame the referee slid a fixed share (2%) of the way to his spot (sc-fx.js), so after a long
// ball he covered 30 m in about a second (faster on a high refresh rate screen), his legs ran at full pace even when
// he was standing still, and his hair was picked from where he stood (sc-look.js), so it flickered as he moved.
// The linesmen jumped straight to the last defender's line and slid there without moving their legs.
// Now they have real top speeds (walk, jog, sprint), speed up and slow down smoothly, their legs move at the pace
// they're actually running, they stand still when they've arrived, and they keep one look all match.
// Wraps sideItems (the list of extra figures to draw), lkFig (the detailed figure) and newGame.
const SREF={walk:1.6,jog:4.2,run:6.8,acc:4.5,line:7.2,lineAcc:6};    // metres per second (and per second squared)
const SRM={last:0};
// move a figure along x and y toward a spot with a top speed and smooth speeding up and slowing down
function srMove(m,tx,ty,dt,top,acc){const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy),want=d<.4?0:Math.min(top(d),d*1.4),
 wx=d?dx/d*want:0,wy=d?dy/d*want:0,ax=wx-m.vx,ay=wy-m.vy,a=Math.hypot(ax,ay),k=a>acc*dt?acc*dt/a:1;
 m.vx+=ax*k;m.vy+=ay*k;m.x+=m.vx*dt;m.y+=m.vy*dt;const sp=Math.hypot(m.vx,m.vy);if(sp<.05&&d<.4){m.vx=m.vy=0}
 m.ph=(m.ph||0)+(sp>.5?Math.PI*(1.2+sp*.3)*dt:0);return sp}
{const _si=sideItems;sideItems=function(){if(!feat('side2')||!G||!G.b)return _si();
  const had=G.ref?{x:G.ref.x,y:G.ref.y}:null,out=_si();if(!out.length||!G.ref)return out;
  try{const now=performance.now(),dt=G.paused||G.rp?0:Math.min(.05,(now-(SRM.last||now))/1000);SRM.last=now;
   const b=G.b,r=G.ref;if(had){r.x=had.x;r.y=had.y}r.vx=r.vx||0;r.vy=r.vy||0;
   // the spot sc-fx.js picks: off the ball, a few metres toward the middle
   const s=b.x>52.5?1:-1,tx=clamp(b.x-s*9,8,PL-8),ty=clamp(b.y-7,6,PW-6);
   const sp=dt>0?srMove(r,tx,ty,dt,d=>d>22?SREF.run:d>7?SREF.jog:SREF.walk,SREF.acc):Math.hypot(r.vx,r.vy);
   r.x=clamp(r.x,8,PL-8);r.y=clamp(r.y,6,PW-6);
   const rIt=out.findIndex(o=>o[0]!==-.9&&o[0]!==PW+.9&&o[0]!==-2.6&&o[0]!==-1.4);
   if(rIt>=0)out[rIt]=[r.y,()=>drawFig(r.x,r.y,'#111827','#111827',{run:sp>.5?1:0,skin:'#c68642',refSp:sp,refPh:r.ph||0,refDir:Math.atan2(r.vy,r.vx),seed:3})];
   // linesmen keep level with the last defender on their half, running along the touchline
   const lx=k=>{const def=onT(k).filter(e=>e.pos!='GK').map(e=>e.x);if(!def.length)return 52.5;return G.dir[k]>0?Math.min(52.5,Math.min(...def)):Math.max(52.5,Math.max(...def))};
   const a=lx(0),c=lx(1),t1=clamp(a<52.5?a:c,2,52),t2=clamp(a>=52.5?a:c,53,PL-2);
   if(!G.lines)G.lines=[{x:t1,y:-.9,vx:0,vy:0},{x:t2,y:PW+.9,vx:0,vy:0}];
   const Ls=G.lines.map((m,i)=>{m.y=i?PW+.9:-.9;m.vy=0;return dt>0?srMove(m,i?t2:t1,m.y,dt,d=>d>6?SREF.line:SREF.jog,SREF.lineAcc):Math.hypot(m.vx,m.vy)});
   [[-.9,0],[PW+.9,1]].forEach(([key,i])=>{const j=out.findIndex(o=>o[0]===key);if(j<0)return;const m=G.lines[i];
    out[j]=[key,()=>drawFig(m.x,m.y,'#111827','#111827',{flag:1,up:G.offFlag>0,run:Ls[i]>.5?1:0,refSp:Ls[i],refPh:m.ph||0,refDir:Math.atan2(m.vy,m.vx),seed:i+1})]})}catch(err){console.error(err)}
  return out}}
// the detailed figure for the officials: legs at the pace they're running, one look all match
if(typeof lkFig=='function'){const _lf=lkFig;lkFig=function(x,y,shirt,shorts,opt){if(!opt||opt.refSp==null)return _lf(x,y,shirt,shorts,opt);
  const[gx,gy]=P(x,y,0),b=G&&G.b,sp=opt.refSp;
  const fa=sp>2.5&&isFinite(opt.refDir)?opt.refDir:b?Math.atan2(b.y-y,b.x-x):Math.PI/2;
  const kit={shirt,p2:shirt,pat:'plain',trim:shirt=='#111827'?'#facc15':lkMix(shirt,'#fff',.4),shorts,socks:shorts=='#111827'?'#111827':shirt,sockT:shorts,num:'#fff'};
  let pose=sp>.5?lkRun(sp,opt.refPh||0):lkStand();if(opt.flag)pose.arms[0]=opt.up?[2.9,.05,.15]:[.25,.1,.15];
  const seed=(G&&G.refLook||0)+(opt.seed||0)*3;
  const o={fa,sc:1,dz:lkDz({x,y}),kit,skin:opt.skin||['#c68642','#e0ac69','#8d5524','#f1c27d'][seed%4],look:{hair:seed%5+1,hc:'#1f160f',boot:'#111827'},pose,num:null};
  const out=lkFigure(gx,gy,o);
  if(opt.flag){const up=opt.up,q=out.top,fx=gx+S*.35,fy=up?q[1]-S*.4:gy-S*.9;CX.strokeStyle='#e2e8f0';CX.lineWidth=1.5;CX.beginPath();CX.moveTo(fx,fy);CX.lineTo(fx,fy-S*.6);CX.stroke();CX.fillStyle=up?'#facc15':'#ef4444';CX.fillRect(fx,fy-S*.6,S*.35,S*.25)}
  return out}}
// a new match: a new crew, starting in place
{const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{g.lines=null;g.refLook=Math.floor(Math.random()*20);SRM.last=0}catch(e){}return g}}
