'use strict';
// Tipped balls go every which way (football). Before, a tipped pass always popped almost straight up and came down
// where it was tipped. Now it picks a direction: straight up, on forward (the way the throw was going), back toward
// the quarterback, off to either side, or batted straight down. Wraps tip() (after pass3.js's "High tipped balls");
// it only runs while that switch is on, and what happens when the ball comes down (tipEnd) is unchanged.
{const _tp=tip;tip=function(l){let sx=null,sy=null,tx=null,ty=null;try{const b=P.b;if(b&&b.st=='air'){sx=b.sx;sy=b.sy;tx=b.tx;ty=b.ty}}catch(e){}
 _tp(l);
 try{if(!feat('tip2'))return;const b=P.b;if(!b||b.st!='tip')return;
  let fx=G&&G.dir>0?1:-1,fy=0;if(sx!=null&&tx!=null){const m=Math.hypot(tx-sx,ty-sy);if(m>1){fx=(tx-sx)/m;fy=(ty-sy)/m}}
  const side=rnd()<.5?-1:1,w=rnd();let dx=0,dy=0,H=6.5,T=1.15,k;
  if(w<.2){k='up';const a=rnd()*Math.PI*2,r=.4+rnd()*1.1;dx=Math.cos(a)*r;dy=Math.sin(a)*r;H=7.5;T=1.25}
  else if(w<.4){k='fwd';const r=3+rnd()*4;dx=fx*r;dy=fy*r;H=5.5;T=1.1}
  else if(w<.58){k='back';const r=2.5+rnd()*4;dx=-fx*r;dy=-fy*r;H=5;T=1.05}
  else if(w<.8){k='side';const r=2.5+rnd()*4;dx=-fy*side*r;dy=fx*side*r;H=5.5;T=1.1}
  else if(w<.92){k='diag';const r=3+rnd()*3.5,a=(rnd()<.5?1:-1)*(.6+rnd()*.5)+(rnd()<.5?0:Math.PI);const c=Math.cos(a),s=Math.sin(a);dx=(fx*c-fy*s)*r;dy=(fx*s+fy*c)*r;H=5.5;T=1.1}
  else{k='down';const r=.6+rnd()*1.6,a=rnd()*Math.PI*2;dx=Math.cos(a)*r;dy=Math.sin(a)*r;H=.9;T=.5}
  Object.assign(b,{T2:T,tipH:H,sx:l.x,sy:l.y,tx:clamp(l.x+dx,1,119),ty:clamp(l.y+dy,1,52),tipK:k});
  G.msg=k=='down'?'Tipped! Batted down toward the turf!':k=='up'?'Tipped! The ball pops up!':'Tipped! The ball flies off '+(k=='fwd'?'downfield':k=='back'?'backward':'sideways')+'!'}catch(e){}}}
