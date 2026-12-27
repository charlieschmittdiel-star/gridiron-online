'use strict';
// The Lakeside Speedway, bigger: the oval inside the stadium on the town map was small and narrow (it has to fit in a
// building boxed in by roads), so the races now run on a much bigger and wider speedway of its own, just past the
// east edge of town. The gate on Main Avenue, the events, fees, prizes and drivers are unchanged: you still walk or
// drive up to the gate and press E; when the race starts you're on the grid of the big track, and when it ends (or you
// retire, or leave the Neighborhood) you're back outside the gate.
//  - the track: straights about 4 times as long (2000 instead of 520), corners more than twice as wide (radius 620
//    instead of 255) and the racing surface well over twice as wide (340 instead of 150); a lap is about 3 times
//    longer. Same look as before (stands full of people, kerbs, the start/finish line and grid boxes), drawn bigger.
//  - you can't get stuck in the walls any more: if your car ends up overlapping a wall or the inside barrier (turning
//    against it, being shoved into it by another car), it is eased back onto the track, turned to face along it, and
//    kept moving; a car that sits pinned against a wall with the gas down for a moment is freed the same way.
// This file wraps functions from race.js, hood.js and cars.js and leaves the originals alone. Load it after race.js.
// race4.js (more tracks) reaches the big track's numbers and picture through this
const RC2={big:null,reset:null,draw:null,unstick:null};
(function(){
if(typeof SPW!='object'||typeof rcGo!='function')return;
const MAP={};['x','y','w','h','cx','cy','Ls','Ro','Ri','Rm','L','s0'].forEach(k=>MAP[k]=SPW[k]);
const BIG={x:4700,y:350,w:4100,h:2100,cx:6750,cy:1400,Ls:1000,Ro:790,Ri:450};BIG.Rm=(BIG.Ro+BIG.Ri)/2;BIG.L=4*BIG.Ls+2*Math.PI*BIG.Rm;BIG.s0=BIG.Ls;
let big=false,pic=null;RC2.big=BIG;RC2.reset=()=>{pic=null};
const bigIn=o=>o.x>BIG.x&&o.x<BIG.x+BIG.w&&o.y>BIG.y&&o.y<BIG.y+BIG.h;
function bigOn(){if(big)return;big=true;Object.assign(SPW,BIG)}
function bigOff(still){if(!big)return;big=false;Object.assign(SPW,MAP);if(still)return;
 // anyone still out at the big track goes back outside the gate
 try{const C=HD&&HD.car;if(C&&bigIn(C)){C.x=MAP.cx+80;C.y=MAP.y-38;C.a=0;C.v=0;C.slip=0;if(HD.drive){HD.me.x=C.x;HD.me.y=C.y}if(typeof hdCarSave=='function')hdCarSave()}
  if(HD&&HD.me&&bigIn(HD.me)){HD.me.x=MAP.cx;HD.me.y=MAP.y-40}}catch(e){console.error(e)}}
// the big track's picture, drawn once (at half size, to keep it light) with race.js's own drawing
function bigPic(){if(pic)return pic;const was=big;bigOn();try{const c=document.createElement('canvas'),K=.5;c.width=Math.ceil(BIG.w*K);c.height=Math.ceil(BIG.h*K);const g=c.getContext('2d');if(!g||!g.fillRect)return null;
  g.scale(K,K);g.translate(-BIG.x,-BIG.y);if(RC2.draw){RC2.draw(g);pic=c;return c}rcDraw(g);
  // a bigger stadium needs a bigger crowd: more people in the stands
  const sd={v:11},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,cols=['#ef4444','#f59e0b','#22c55e','#3b82f6','#a855f7','#f8fafc','#111827','#ec4899','#14b8a6','#facc15'],sk=['#f1c27d','#e0ac69','#c68642','#8d5524','#5c3a1e','#ffdbac'];
  for(let i=0;i<26000;i++){const px=BIG.x+10+r()*(BIG.w-20),py=BIG.y+10+r()*(BIG.h-20);if(rcD(px,py)<BIG.Ro+50)continue;if(py<BIG.y+80&&Math.abs(px-BIG.cx)<80)continue;
   g.fillStyle=cols[(r()*cols.length)|0];g.fillRect(px-3,py-2,6,5);g.fillStyle=sk[(r()*sk.length)|0];g.fillRect(px-1.5,py-4.5,3,3)}
  pic=c;return c}catch(e){console.error(e);return null}finally{if(!was)bigOff(1)}}
// ---------- the race runs on the big track ----------
{const _go=rcGo;rcGo=function(...a){bigOn();let r;try{r=_go.apply(this,a)}finally{if(!(HD&&HD.rc))bigOff()}return r}}
{const _fin=rcFinish;rcFinish=function(...a){const live=HD&&HD.rc;if(live)bigOff();return _fin.apply(this,a)}}
{const _hc=hoodClose;hoodClose=function(...a){try{if(big)bigOff()}catch(e){}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{if(big)bigOff()}catch(e){}return _hh.apply(this,a)}}
// drawn under everything else; the camera follows you past the edge of the town map
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(big&&HD&&HD.rc){const c=bigPic();if(c)all.push([-1e9,()=>g.drawImage(c,BIG.x,BIG.y,BIG.w,BIG.h)])}}catch(e){console.error(e)}}}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(big&&!(HD&&HD.rc))bigOff();
  if(big&&HD&&HD.me){const Z=HD.Z,vw=innerWidth/Z,vh=innerHeight/Z;HD.cam=[HD.me.x-vw/2,HD.me.y-vh/2]}}catch(e){console.error(e)}return r}}
// ---------- never stuck in the walls ----------
// back onto the track: toward the middle of the racing surface, then turned to face along it (whichever way is closer)
function unstick(C){if(RC2.unstick&&RC2.unstick(C))return;const px=clamp(C.x,SPW.cx-SPW.Ls,SPW.cx+SPW.Ls);let dx=C.x-px,dy=C.y-SPW.cy,d=Math.hypot(dx,dy);if(d<1){dx=0;dy=C.y<SPW.cy?-1:1;d=1}const ux=dx/d,uy=dy/d,sgn=d>SPW.Rm?-1:1;
 for(let i=0;i<90&&!hdCarFree(C.x,C.y,C.a);i++){C.x+=ux*sgn*4;C.y+=uy*sgn*4;const nd=rcD(C.x,C.y);if((sgn<0&&nd<=SPW.Rm)||(sgn>0&&nd>=SPW.Rm))break}
 {const t=rcPt(rcS(C.x,C.y),0)[2],da=Math.atan2(Math.sin(C.a-t),Math.cos(C.a-t));C.a=Math.abs(da)>Math.PI*.7?t+Math.PI:t}   // facing along the track (the race direction unless he was clearly facing the other way)
 for(let i=0;i<90&&!hdCarFree(C.x,C.y,C.a);i++){const p=rcPt(rcS(C.x,C.y),0);C.x+=(p[0]-C.x)*.15;C.y+=(p[1]-C.y)*.15}
 C.slip=0;if(HD.drive){HD.me.x=C.x;HD.me.y=C.y;HD.me.a=C.a}}
const inRace=()=>HD&&HD.rc&&HD.car&&HD.rc.ph!='count';
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car,x0=C&&C.x,y0=C&&C.y;const r=_cs.call(this,dt,...a);try{if(!inRace()||!C)return r;
  if(!hdCarFree(C.x,C.y,C.a)){unstick(C);C.v*=.6;HD.rcPin=0;return r}
  // pinned: gas down, barely moving, for half a second
  const moved=Math.hypot(C.x-x0,C.y-y0),gas=typeof HDK=='object'&&(HDK.w||HDK.s),dead=(typeof hdCarMul=='function'&&hdCarMul(C)<=0)||(typeof hdGas=='function'&&hdGas(C.id)<=0);if(gas&&!dead&&moved<dt*25){HD.rcPin=(HD.rcPin||0)+dt;if(HD.rcPin>.5){HD.rcPin=0;const t=rcPt(rcS(C.x,C.y),0);C.x+=(t[0]-C.x)*.35;C.y+=(t[1]-C.y)*.35;unstick(C);C.v=HDK.w?120:-60}}else HD.rcPin=0}catch(e){console.error(e)}return r}}
})();
