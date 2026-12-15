'use strict';
// Camera fixes for career mode (Hardwood Lab), on top of the smooth camera (h-cam.js):
//  B8  You're always on screen. While your player is on the court, the camera keeps him inside the frame: it still
//      follows the ball, but never so far that you drop out of view (it leaves you a margin at the edge, so you can
//      see who is around you). Works in the normal and the Hoop Land view.
//  B19 On the bench, the camera stays on the ball. The game runs 4x (8x with fast forward) while you sit, but the
//      camera's speed cap, catch-up time and dead zone were made for normal speed, so it fell behind and then
//      jerked across. Now they scale with the game speed: it follows the ball itself (no lean toward the basket),
//      with a short, smooth catch-up so it still glides instead of snapping.
// Both need "Smooth camera" on. Wraps cmFocus and cmStep. Load it after h-cam.js and h-car.js.
const CM2={margin:9,marginY:6};
function cm2Me(){try{if(!CAREER()||!G||G.auto||G.viewer||G.rp||G.phase=='over')return null;const e=myEnt();return e&&!e.off?e:null}catch(e){return null}}
// how fast the game is running while you're on the bench (h-car.js steps it 3 or 7 extra times a frame)
function cm2Bench(){try{if(!CAREER()||!G||G.auto||G.viewer||G.rp||G.intro>0||G.phase=='over')return 0;return myEnt()?0:(G.ffw?8:4)}catch(e){return 0}}
// half the visible court, in feet, around the camera
function cm2Half(){const hl=typeof HLV=='function'&&HLV(),ky=hl&&typeof HV!='undefined'?HV.KY:KY,s=S||10;return[VW/(2*s),VH/(2*s*ky)]}
{const _cf=cmFocus;cmFocus=function(dt){const f=cm2Bench();
  if(f){const b=G.b;let fx=47,fy=25;if(b){const h=b.st=='held'&&b.h?b.h:null;fx=h?h.x:(b.x!=null?b.x:47);fy=h?h.y:(b.y!=null?b.y:25)}CM.lead*=Math.exp(-dt*6);return[isFinite(fx)?fx:47,isFinite(fy)?fy:25]}
  let [fx,fy]=_cf(dt);const me=cm2Me();
  if(me){const [hw,hh]=cm2Half(),mx=Math.max(3,hw-CM2.margin),my=Math.max(3,hh-CM2.marginY);fx=clamp(fx,me.x-mx,me.x+mx);fy=clamp(fy,me.y-my,me.y+my)}
  return[fx,fy]}}
{const _cs=cmStep;cmStep=function(zWant){const f=cm2Bench(),H=HCAM,keep={smooth:H.smooth,dead:H.dead,deadY:H.deadY,maxSpd:H.maxSpd};
  if(f){H.smooth=Math.max(.06,H.smooth/f*1.4);H.dead=.8;H.deadY=.6;H.maxSpd=H.maxSpd*f}
  let dt;try{dt=_cs(zWant)}finally{Object.assign(H,keep)}
  // the hard limit: even mid-glide the camera never leaves you behind
  try{const me=cm2Me();if(me&&CM.on){const [hw,hh]=cm2Half(),mx=Math.max(2,hw-3),my=Math.max(2,hh-2);
    const nx=clamp(CM.x,me.x-mx,me.x+mx),ny=clamp(CM.y,me.y-my,me.y+my);if(nx!==CM.x){CM.x=nx;CM.vx=me.vx||0}if(ny!==CM.y){CM.y=ny;CM.vy=me.vy||0}}}catch(err){}
  return dt}}
// the check on screen: in the Hoop Land view the near side of the court is magnified, so after the frame is set up,
// if you're closer than a margin to an edge the camera slides over by exactly that much (and sets up the frame again)
{const _cf=camFrame;camFrame=function(close){const r=_cf(close);try{const me=cm2Me();if(!me||!cmOn()||!CM.on)return r;const m=Math.min(110,VW*.1),mt=70,mb=60;
  const q=P(me.x,me.y,0),qx=P(me.x+1,me.y,0),qy=P(me.x,me.y+1,0),kx=Math.abs(qx[0]-q[0])||S,ky=Math.abs(qy[1]-q[1])||S*.5;let dx=0,dy=0;
  if(q[0]<m)dx=-(m-q[0])/kx;else if(q[0]>VW-m)dx=(q[0]-(VW-m))/kx;if(q[1]<mt)dy=-(mt-q[1])/ky;else if(q[1]>VH-mb)dy=(q[1]-(VH-mb))/ky;
  if(dx||dy){CM.x+=dx;CM.y+=dy;const sp=HCAM.maxSpd;HCAM.maxSpd=1e-4;try{_cf(close)}finally{HCAM.maxSpd=sp}}}catch(err){}return r}}
