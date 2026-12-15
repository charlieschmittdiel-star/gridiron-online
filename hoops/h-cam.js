'use strict';
// B9: a calmer camera. The old camera chased the ball with a fast lerp, jumped 16 feet sideways every time the
// ball changed hands (it leans toward the basket being attacked) and followed the ball's speed, so it whipped
// around on every pass and steal. This one:
//  - follows a smoothed focus point with a critically damped spring (no overshoot, no wobble)
//  - ignores small movements inside a dead zone, so dribbling in place doesn't rock the screen
//  - never moves faster than a max speed, so long passes and steals glide instead of snapping
//  - eases the "lean toward the basket" over about a second when the ball changes hands
//  - eases zoom changes (window resize, follow camera on/off, replays)
// Wraps camFrame (h-gfx.js and the Hoop Land view in h-view.js). Turn it off with "Smooth camera" to get the old one.
{const add=[['Presentation','cam3','Smooth camera','A calmer camera: it glides after the play, ignores tiny moves and never whips around on passes and steals. Off: the old, snappier camera.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
// ===== tweak the feel here =====
// smooth: seconds the camera takes to catch up (bigger = floatier and calmer, smaller = tighter). 0.55 is calm.
// dead / deadY: feet the focus can move before the camera reacts. maxSpd: top camera speed in feet per second.
// lead: feet the camera looks ahead toward the basket being attacked; leadT: seconds to swing that lean around.
// zoomT: seconds a zoom change takes.
const HCAM={smooth:.55,dead:2.5,deadY:1.8,maxSpd:34,lead:7,leadT:1.1,zoomT:.6};
const CM={on:0,x:47,y:25,vx:0,vy:0,fx:47,fy:25,lead:0,z:0,last:0,rp:0};
// critically damped spring toward a target (Unity-style SmoothDamp), with a speed cap
function cmDamp(cur,tgt,vel,T,dt,max){T=Math.max(.0001,T);const o=2/T,x=o*dt,ex=1/(1+x+.48*x*x+.235*x*x*x);let ch=cur-tgt;const mc=max*T;ch=clamp(ch,-mc,mc);const t2=cur-ch;
 const tmp=(vel+o*ch)*dt;let v=(vel-o*tmp)*ex,out=t2+(ch+tmp)*ex;if((tgt-cur>0)===(out>tgt)){out=tgt;v=(out-tgt)/dt}return[out,v]}
// the spot the camera wants to look at, in court feet (before the dead zone and smoothing)
function cmFocus(dt){const b=G.b;let fx=47,fy=25;
 if(b){const h=b.st=='held'&&b.h?b.h:null;
  if(h){fx=h.x+clamp(h.vx||0,-20,20)*.18;fy=h.y}
  else if(b.st=='shot'||b.st=='ftb'){// a shot: frame the shooter-to-rim line, not the ball itself
   const hx=b.hx!=null?b.hx:47;fx=hx+((b.sx!=null?b.sx:b.x)-hx)*.55;fy=25+((b.sy!=null?b.sy:b.y)-25)*.5}
  else if(b.st=='pass'&&b.to){fx=b.to.x*.6+(b.x||47)*.4;fy=b.to.y*.6+(b.y||25)*.4}
  else{fx=b.x!=null?b.x:47;fy=b.y!=null?b.y:25}}
 // ease the lean toward the basket being attacked, instead of jumping it on every change of possession
 let want=0;if(!G.rp&&G.phase=='live'&&b&&(b.st=='held'||b.st=='pass')&&G.poss!=null){const s=G.dir[G.poss];if(s)want=s*HCAM.lead}
 CM.lead+=(want-CM.lead)*(1-Math.exp(-dt*3/HCAM.leadT));fx+=CM.lead;
 if(!isFinite(fx))fx=47;if(!isFinite(fy))fy=25;return[fx,fy]}
// dead zone: the camera only moves for the part of the change that is outside it
const cmDZ=(cur,tgt,dz)=>{const d=tgt-cur;return Math.abs(d)<=dz?cur:tgt-Math.sign(d)*dz};
function cmStep(zWant){const now=performance.now(),dt=Math.min(.1,(now-(CM.last||now))/1000)||.016;CM.last=now;
 const rp=!!G.rp;if(rp!==CM.rp){CM.rp=rp;CM.on=0}           // a replay starts somewhere else: cut, then follow
 const [fx,fy]=cmFocus(dt);
 if(!CM.on||!isFinite(CM.x)||!isFinite(CM.y)){CM.x=fx;CM.y=fy;CM.vx=CM.vy=0;CM.z=CM.zc=zWant;CM.on=1;return dt}
 const tx=cmDZ(CM.x,fx,HCAM.dead),ty=cmDZ(CM.y,fy,HCAM.deadY);
 [CM.x,CM.vx]=cmDamp(CM.x,tx,CM.vx,HCAM.smooth,dt,HCAM.maxSpd);[CM.y,CM.vy]=cmDamp(CM.y,ty,CM.vy,HCAM.smooth*1.3,dt,HCAM.maxSpd*.6);
 // zoom: ease, in small steps so the floor and crowd textures (cached per zoom level) are not redrawn every frame
 if(!CM.zc)CM.zc=zWant;CM.zc+=(zWant-CM.zc)*(1-Math.exp(-dt*3/HCAM.zoomT));if(Math.abs(CM.zc-zWant)<.01)CM.zc=zWant;
 CM.z=CM.zc===zWant?zWant:(Math.round(CM.zc/.04)*.04||zWant);return dt}
const cmOn=()=>feat('cam3')&&!!G;
{const _cf=camFrame;camFrame=function(close){if(!cmOn())return _cf(close);
  const hl=typeof HLV=='function'&&HLV();
  if(hl){const base=Math.min((VW-24)/100,(VH-182)/(CH*KY+8)),zw=close?2.05:VW<800?1.35:1.75;cmStep(zw);S=base*CM.z;
   // the same framing limits as the Hoop Land view, applied to the smoothed camera
   const L=pvLimits(),cx=clamp(CM.x,L.cx0,L.cx1),g=clamp(pvG(25+(clamp(CM.y,0,CH)-25)*.55),L.g0,L.g1);
   VC.x=cx;VC.g=g;VC.on=1;VC.last=CM.last;OX=VW/2-cx*S;OY=VH/2+VOFF()-g*S*HV.KY;PROJ=pvProj;return}
  if(typeof PROJ!='undefined')PROJ=null;
  const base=Math.min((VW-24)/100,(VH-182)/(CH*KY+8)),zw=close?1.75:VW<800?1.2:1.42;cmStep(zw);S=base*CM.z;
  const hw=VW/(2*S),hh=VH/(2*S*KY);const cx=hw*2>=CW+28?47:clamp(CM.x,hw-14,CW+14-hw),cy=hh*2>=CH+30?25:clamp(25+(CM.y-25)*.45,hh-16,CH+12-hh);
  CAM.x=cx;CAM.y=cy;CAM.on=1;CAM.last=CM.last;OX=VW/2-cx*S;OY=VH/2+16-cy*S*KY}}
// a new game (or a new arena) starts with the camera already in place
{const _ng=newGame;newGame=function(...a){CM.on=0;CM.lead=0;return _ng.apply(this,a)}}
