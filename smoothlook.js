'use strict';
// Smoother looking (football), one switch on the Game features page.
//  - Player cameras (first and third person): the way the camera turns gets a second, springy smoothing stage on top
//    of the old one, so turns ease in and ease out instead of starting with a jolt. This covers the first-person view
//    turning with your player, the third-person camera swinging with your run, and the quarterback's head turn.
//  - The quarterback's head and vision cone are drawn sweeping smoothly instead of at a fixed turning speed with
//    sudden stops. This is only how it looks: what the QB can actually see (and so every throw and every CPU read)
//    still uses the real angle, so nothing about gameplay changes.
// Wraps pcUpdate() and draw(); the original code stays as it was.
{const add=[['Presentation','lookease','Smoother looking','On by default. The first-person view, the third-person camera and the quarterback\'s head and vision cone turn with a smooth ease in and ease out instead of jerking. Only how it looks changes: what the quarterback can see, and every throw, works exactly as before.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=FCATS.find(c=>c[0]=='cam');if(c&&!c[2].split(' ').includes('lookease'))c[2]=c[2].replace('pctilt','pctilt lookease')}catch(e){}}
const LE={c:null,base:0,h:0,v:0,t:0,q:null,qa:null,qv:0,qt:0};
const leWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// one step of a critically damped spring on an angle (no overshoot, eases in and out)
function leSpring(x,v,tgt,w,dt){const d=leWrap(tgt-x);v+=(w*w*d-2*w*v)*dt;return[x+v*dt,v]}
// ---------- player cameras: a spring on the camera's heading ----------
{const _pu=pcUpdate;pcUpdate=function(...a){if(PC.c&&PC.c===LE.c)PC.c.h=LE.base;
 const r=_pu.apply(this,a);
 try{const now=performance.now()/1000,dt=Math.min(.05,LE.t?now-LE.t:1/60);LE.t=now;const c=PC.c;if(!c){LE.c=null;return r}
  LE.base=c.h;
  if(!feat('lookease')||LE.c!==c){LE.h=c.h;LE.v=0;LE.c=feat('lookease')?c:null;return r}
  const w=pcView()=='1'?8:7;[LE.h,LE.v]=leSpring(LE.h,LE.v,c.h,w,dt);
  if(Math.abs(leWrap(c.h-LE.h))>1.2){LE.h=c.h-Math.sign(leWrap(c.h-LE.h))*1.2}   // never trails far behind on a big swing
  c.h=LE.h}catch(e){LE.c=null}
 return r}}
// ---------- the quarterback's head and vision cone, as drawn ----------
function leQB(){try{if(!feat('lookease')||!G||!P||!P.b||G.rp||G.drill)return null;const q=P.off&&P.off[0],b=P.b,ph=G.phase;
 if(!q||P.run||!(b.st=='qb'||b.st=='pre')||!(ph=='play'||ph=='pre'||ph=='motion'))return null;return q}catch(e){return null}}
{const _dr=draw;draw=function(...a){const q=leQB(),now=performance.now()/1000,dt=Math.min(.05,LE.qt?now-LE.qt:1/60);LE.qt=now;
 if(!q){LE.q=null;LE.qa=null;return _dr.apply(this,a)}
 const real=qLook(q);if(LE.q!==q||LE.qa==null||!isFinite(LE.qa)){LE.q=q;LE.qa=real;LE.qv=0}
 [LE.qa,LE.qv]=leSpring(LE.qa,LE.qv,real,14,dt);if(Math.abs(leWrap(real-LE.qa))>1)LE.qa=real-Math.sign(leWrap(real-LE.qa))*1;
 const fa=q.fa,ha=q.ha,head=typeof FT=='function'&&FT('qbhead');
 if(head)q.ha=LE.qa;else q.fa=LE.qa;
 const mine=LE.qa;try{return _dr.apply(this,a)}finally{if(head){if(q.ha===mine)q.ha=ha}else if(q.fa===mine)q.fa=fa}}}   // put the real angle back (unless something else changed it meanwhile)
