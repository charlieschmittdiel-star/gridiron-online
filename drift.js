'use strict';
// Drifting. At speed, hold Space (handbrake) and steer: the back end steps out and the car slides sideways, nose
// pointing into the turn. Keep the gas on (W) and keep steering to hold the slide; let go of the handbrake and the
// tires grip again. A drift leaves skid marks and tire smoke and scores points (shown over the car); a long one is
// worth a little fame once a week. Crashing mid-drift loses the points. Drifting is the quickest way round the
// Speedway's corners in a fast car.
// This file wraps hdCarStep, hdCarDraw, hdCarUI, hdCrash and hdKeysTxt and leaves the originals alone. Load it after
// traffic.js.
{const add=[['Career','drift','Drifting','Hold Space and steer at speed to slide your car sideways around corners. Drifts leave skid marks and score points.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const DRF={min:190,      // speed needed to start a drift (about 32 mph)
 over:1.9,               // the nose turns this much faster than normal while sliding
 hand:1.3,               // extra swing from the handbrake
 grip:.5,                // how much the direction you're going follows the steering while sliding
 pull:2.4,               // ...and how fast it swings round to where the nose points (so a drift turns you tighter)
 back:5,                 // how fast the tires grip again after a drift
 max:1.05,               // the most the car can be sideways (radians, about 60 degrees)
 drag:.6,                // sliding scrubs off speed
 fame:3000};             // points for a drift that's worth +1 fame (once a week)
const drOn=()=>typeof feat=='function'&&feat('drift')&&feat('cars');
const drWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car;if(!C||!drOn()||!HD.drive)return _cs.call(this,dt,...a);
  const H=C.a,S=C.slip||0,T=H+S,st=HD.pan?0:(HDK.d?1:0)-(HDK.a?1:0),hb=!!HDK[' ']&&!HD.pan,sp=Math.abs(C.v),fwd=C.v>0,sliding=Math.abs(S)>.12;
  const want=fwd&&((sp>DRF.min&&hb&&st)||(sliding&&st&&HDK.w&&sp>120));
  const sv=HDK[' '];if(want||(sliding&&hb))HDK[' ']=0;      // the handbrake slides the car instead of stopping it
  C.a=T;let r;try{r=_cs.call(this,dt,...a)}finally{HDK[' ']=sv}
  if(HD.car!==C)return r;
  const d=drWrap(C.a-T);let H2,T2;
  if(want){H2=H+d*DRF.over+st*dt*(hb?DRF.hand:.35);T2=T+d*DRF.grip;T2+=drWrap(H2-T2)*Math.min(1,dt*DRF.pull)}
  else{H2=H+d;T2=T+d;T2+=drWrap(H2-T2)*Math.min(1,dt*(hb?1.2:DRF.back))}
  let S2=drWrap(T2-H2);if(Math.abs(S2)>DRF.max)S2=Math.sign(S2)*DRF.max;if(sp<20)S2=0;
  C.a=H2;C.slip=S2;if(Math.abs(S2)>.05)C.v*=Math.max(0,1-dt*DRF.drag*Math.abs(Math.sin(S2)));
  HD.me.a=C.a;drTrack(C,dt);return r}}
// skid marks, smoke and the score
function drTrack(C,dt){const S=Math.abs(C.slip||0),sp=Math.abs(C.v),c=Math.cos(C.a),s=Math.sin(C.a),rw=[-1,1].map(k=>[C.x-c*20-s*12*k,C.y-s*20+c*12*k]);
 HD.skid=HD.skid||[];const D=HD.dr||(HD.dr={pts:0,off:0,t:0});
 if(S>.22&&sp>110){if(C.rw)rw.forEach((p,i)=>{const q=C.rw[i];if(Math.hypot(p[0]-q[0],p[1]-q[1])<40)HD.skid.push({a:q,b:p,t:0})});if(HD.skid.length>700)HD.skid.splice(0,HD.skid.length-700);
  if(typeof hdFx=='function'&&rnd()<dt*22)rw.forEach(p=>hdFx(p[0],p[1],(rnd()-.5)*30,(rnd()-.5)*30,.7+rnd()*.5,4,'#e5e7eb',14));
  D.pts+=sp*Math.abs(Math.sin(C.slip))*dt*.9;D.off=0;D.t+=dt}
 else if(D.pts>0){D.off+=dt;if(D.off>.6)drBank()}
 C.rw=rw;HD.skid.forEach(k=>k.t+=dt);if(HD.skid.length&&HD.skid[0].t>9)HD.skid=HD.skid.filter(k=>k.t<9)}
function drBank(){const D=HD.dr,p=Math.round(D.pts);D.pts=0;D.off=0;D.t=0;if(p<400)return;const h=HDS();h.drift=h.drift||{best:0};let m=`Drift: ${p.toLocaleString()} points`;
 if(p>h.drift.best){h.drift.best=p;m+=' · new best!'}if(p>=DRF.fame&&h.drift.fw!==h.wk){h.drift.fw=h.wk;fameAdd(1);m+=' · +1 fame'}hdToast(m);D.show={p,t:1.6}}
{const _cr=typeof hdCrash=='function'?hdCrash:null;if(_cr)hdCrash=function(C,imp,...a){try{if(HD&&HD.dr&&HD.dr.pts>200&&imp>160){HD.dr.pts=0;HD.dr.off=0;hdToast('Drift lost: you hit something.')}if(C)C.slip=0}catch(e){}return _cr.call(this,C,imp,...a)}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){try{if(HD&&HD.skid&&HD.skid.length)all.push([-1e9,()=>{g.lineCap='round';g.lineWidth=5;HD.skid.forEach(k=>{g.strokeStyle=`rgba(20,20,22,${.42*Math.max(0,1-k.t/9)})`;g.beginPath();g.moveTo(k.a[0],k.a[1]);g.lineTo(k.b[0],k.b[1]);g.stroke()});g.lineCap='butt'}])}catch(e){}
  return _cd.call(this,g,all,...a)}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const C=HD&&HD.car,D=HD&&HD.dr;if(C&&D&&HD.drive&&!HD.pan){if(D.pts>=150)hdBubble(g,C.x,C.y-48,`DRIFT ${Math.round(D.pts).toLocaleString()}`);
  else if(D.show&&D.show.t>0){D.show.t-=1/60;hdBubble(g,C.x,C.y-48,`+${D.show.p.toLocaleString()}`,1)}}}catch(e){}return r}}
{const _kt=hdKeysTxt;hdKeysTxt=function(...a){const r=_kt.apply(this,a);try{const el=$('hdkeys');if(el&&HD&&HD.drive&&drOn())el.textContent=el.textContent.replace('Space handbrake','Space handbrake (steer to drift)')}catch(e){}return r}}
