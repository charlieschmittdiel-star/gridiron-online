'use strict';
// Dribble-move flow. Loaded after h-trace.js (wraps startMove, crossover, arrowMove, mvVel, mvBar).
//  1. No delay between dribble moves: your next crossover / spin / hesitation / behind the back / arrow crossover
//     starts the instant you press it, even in the middle of the last one (it replaces it). Before, a move blocked the
//     next one for its whole length plus 0.3 s, a crossover for 0.9 s, and an arrow crossover for 0.6 s.
//     A move you cut off before its window ends doesn't get its "did it beat him" roll, so mashing can't farm rolls.
//     (Burst keeps its own short cooldown; CPU players are unchanged.)
//  2. The up and down arrows on offense swing you much farther to their side: a hard sideways kick when the move
//     starts and a stronger sideways push while it runs. Standing still, up goes up the screen and down goes down.
//  3. On defense the bar over the ball handler no longer names his move. It shows the arrow you need to press
//     (it turns green while pressing it works), with the timing bar under it.
const FLW={kick:1.7,keep:.35,lat:.55,tail:.3};
const flUser=e=>!!(e&&G&&!G.auto&&(e===G.ctl||(G.ctl2&&e===G.ctl2)));
const flOn=e=>flUser(e)&&mv2()&&mvHas(e)&&!(e.stun>0)&&!(G.meter&&G.meter.e===e);
// ---------- 1. no delay ----------
function flFree(e){if(e.mv)e.mv=null;if(e.cd){e.cd.mv=0;e.cd.cr=0}}
{const _sm=startMove;startMove=function(e,k){const on=flOn(e);if(on)flFree(e);const r=_sm(e,k);if(on&&e.cd)e.cd.mv=0;return r}}
{const _cr=crossover;crossover=function(){const e=G&&G.ctl,on=flOn(e);if(on)flFree(e);const r=_cr();if(on&&e.cd){e.cd.cr=0;e.cd.mv=0}return r}}
// ---------- 2. up / down swing wide (and no delay on the arrow crossover) ----------
{const _am=arrowMove;arrowMove=function(code){const e=G&&G.ctl,d=typeof ARK!='undefined'?ARK[code]:null;
  if(!d||!d[1]||!e||G.phase!='live'||G.poss!==0||!flOn(e))return _am(code);
  flFree(e);e.cd.am=0;const mv0=e.mv;_am(code);const m=e.mv;e.cd.am=0;e.cd.cr=0;e.cd.mv=0;
  if(!m||m===mv0||m.k!='cross')return;
  const [ux,uy]=mvDir(e);
  if(!m.fr)m.side=d[1]*(Math.sign(ux)||1);                                   // standing still: up goes up the screen, down goes down
  const [fx,fy]=m.fr||[ux,uy],px=-fy*m.side,py=fx*m.side,v=topSpd(e);
  m.wide=1;e.vx=(e.vx||0)*FLW.keep+px*v*FLW.kick;e.vy=(e.vy||0)*FLW.keep+py*v*FLW.kick}}   // a hard kick to the side right away
{const _mv=mvVel;mvVel=function(e){const r=_mv(e),m=e&&e.mv;if(!m||!m.wide||m.k!='cross')return r;
  const [ux,uy]=m.fr||mvDir(e),v=topSpd(e),px=-uy*m.side,py=ux*m.side,f=m.t/MV[m.k].T,k=f<.6?FLW.lat:FLW.tail;
  return[r[0]+px*v*k,r[1]+py*v*k]}}
// ---------- 3. the steal prompt is just the arrow ----------
function flArrowShape(cx,cy,s,dir,col){const ang={ArrowRight:0,ArrowDown:Math.PI/2,ArrowLeft:Math.PI,ArrowUp:-Math.PI/2}[dir];
 CX.save();CX.translate(cx,cy);CX.rotate(ang);CX.fillStyle=col;CX.beginPath();
 CX.moveTo(-s,-s*.3);CX.lineTo(s*.05,-s*.3);CX.lineTo(s*.05,-s*.8);CX.lineTo(s,0);CX.lineTo(s*.05,s*.8);CX.lineTo(s*.05,s*.3);CX.lineTo(-s,s*.3);CX.closePath();CX.fill();CX.restore()}
{const _mb=mvBar;mvBar=function(e){
  if(!(feat('arrowctr')&&feat('moves2')&&G&&G.poss===1&&e.t===1&&!G.auto))return _mb(e);          // only the one you defend
  const m=e.mv,M=m&&MV[m.k],key=m&&ctrArrow(e);if(!M||!key)return _mb(e);
  let gx,gy;[gx,gy]=P(e.x,e.y,0);if(!isFinite(gx))return;
  const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.1:1),w=46,y=gy-h-S*2.6,x=gx-w/2,W=M.w,inW=m.t>=W[0]&&m.t<=W[1],bs=34,cy=y-8-bs/2;
  CX.fillStyle='rgba(15,23,42,.88)';CX.fillRect(gx-bs/2,cy-bs/2,bs,bs);CX.strokeStyle=inW?'#4ade80':'#475569';CX.lineWidth=2;CX.strokeRect(gx-bs/2+1,cy-bs/2+1,bs-2,bs-2);
  flArrowShape(gx,cy,bs*.34,key,inW?'#4ade80':'#f8fafc');
  const X=t=>x+w*Math.min(1,t/M.T);CX.fillStyle='rgba(15,23,42,.85)';CX.fillRect(x-3,y-3,w+6,10);CX.fillStyle='#334155';CX.fillRect(x,y,w,4);
  CX.fillStyle=M.ctr=='steal'?'#22c55e':M.ctr=='lock'?'#facc15':'#38bdf8';CX.fillRect(X(W[0]),y,X(W[1])-X(W[0]),4);CX.fillStyle='#fff';CX.fillRect(X(m.t)-1,y-2,2,8)}}
