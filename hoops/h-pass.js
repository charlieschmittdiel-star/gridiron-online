'use strict';
// Passes that lead the receiver, bounce passes, and lobs thrown to where the cutter is going.
//  Leading: the pass used to aim a third of a second ahead of the receiver, whatever the distance, so a man running
//    to the rim got it behind him and had to stop or come back. Now the pass is aimed at where he will be when the
//    ball gets there (worked out from his speed and the pass speed), so he catches it in stride. A cutter or a big
//    rolling to the rim gets it out in front of him, toward the basket.
//  Bounce passes: when a defender is close to the passer or sitting in the lane, a short pass goes off the floor
//    (a bit slower, but defenders with their hands up have a harder time getting a hand on it). N throws one on
//    purpose. The CPU uses them too.
//  Lobs lead the same way and are aimed above the cutter's hands near the rim.
// Wraps passTo, ballStep, hKey, keysHTML.
{const add=[['On the court','pass2','Leading and bounce passes','Passes are thrown to where the receiver is going, so cutters catch it in stride. Short passes past a defender go off the floor (bounce pass); N throws one on purpose.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const m=FCATS.find(c=>c[0]=='move');if(m)m[2]+=' pass2'}catch(e){}
const PSS={maxLead:1.1,cutLead:1.25,bnc:.82,bncMax:24,bncAuto:.22,bncDodge:.4};
const ps2=()=>feat('pass2');
// where the receiver will be when the ball gets there; a cutter is led toward the rim
function passLead(e,r,sp,maxT){const s=G.dir[r.t],hx=hoopX(s);let vx=r.vx||0,vy=r.vy||0;
 if(r.cut>0||r.roll>0){const dx=hx-s*3-r.x,dy=25-r.y,d=Math.hypot(dx,dy)||1,v=Math.max(Math.hypot(vx,vy),topSpd(r)*.85);if(d>3){vx=dx/d*v;vy=dy/d*v}}
 let T=Math.hypot(r.x-e.x,r.y-e.y)/sp,tx=r.x,ty=r.y;
 for(let i=0;i<4;i++){const t=Math.min(T,maxT);tx=r.x+vx*t;ty=r.y+vy*t;T=Math.hypot(tx-e.x,ty-e.y)/sp}
 // don't lead him out of bounds or under the basket
 tx=clamp(tx,2,CW-2);ty=clamp(ty,2,CH-2);const dh=Math.hypot(tx-hx,ty-25);if(dh<2.5){tx=hx-s*2.5;ty=25+(ty-25)}
 return[tx,ty,Math.max(.18,T)]}
// should this pass go off the floor?
function wantBounce(e,r){const d=dist(e,r);if(d>PSS.bncMax||d<6)return false;
 const D=onT(opp(e.t)),near=D.some(x=>dist(x,e)<4&&((x.x-e.x)*(r.x-e.x)+(x.y-e.y)*(r.y-e.y))>0);
 return(near||passRisk(e,r)>.2)&&rnd()<PSS.bncAuto}
{const _p=passTo;passTo=function(e,r,lob,bnc){const was=G&&G.b&&G.b.st;_p(e,r,lob);const b=G.b;
  if(!ps2()||was!='held'||b.st!='pass'||b.fr!==e||b.to!==r)return;
  if(!lob&&(bnc||wantBounce(e,r)))b.bnc=1;
  const sp=(lob?34:46+(e.p.sk.pas-60)*.2)*(b.bnc?PSS.bnc:1),[tx,ty,T]=passLead(e,r,sp,lob||r.cut>0||r.roll>0?PSS.cutLead:PSS.maxLead);
  b.tx=tx;b.ty=ty;b.T=T}}
// the bounce: down to the floor about 55% of the way, then up into his hands; hands up in the lane don't get to it
{const _bs=ballStep;ballStep=function(dt){const b=G&&G.b;
  if(b&&b.st=='pass'&&b.bnc&&b.fr){b.lk=b.lk||new Set();b.bk=b.bk||new Set();onT(opp(b.fr.t)).forEach(d=>{if(b.bk.has(d)||Math.hypot(d.x-b.x,d.y-b.y)>2.2)return;b.bk.add(d);if(rnd()<PSS.bncDodge){b.lk.add(d);d.cd.ic=Math.max(d.cd.ic||0,b.T-b.t+.15)}})}
  const r=_bs(dt);
  if(b&&G.b===b&&b.st=='pass'&&b.bnc){const k=Math.min(1,b.t/b.T),kb=.55;b.z=k<kb?3.1*(1-k/kb)*(1-k/kb*.35):2.9*Math.sin((k-kb)/(1-kb)*Math.PI*.5)+.25*Math.sin((k-kb)/(1-kb)*Math.PI);
   if(k>=kb&&!b.bounced){b.bounced=1;G.ev.push('bounce')}}
  return r}}
// N: a bounce pass to the best open man (the same pick as E)
function bouncePass(){const e=G.ctl,b=G.b;if(!e||b.st!='held'||b.h!==e)return;const was=wantBounce;wantBounce=()=>true;try{smartPass(false)}finally{wantBounce=was}}
{const _k=hKey;hKey=function(code,down){if(code=='KeyN'&&ps2()&&G&&G.live&&!G.paused&&G.phase=='live'&&G.poss===0){if(down)bouncePass();return}return _k(code,down)}}
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!ps2())return h;return h+`<table class="t"><tr><th colspan="2">Passing</th></tr><tr><td>Bounce pass</td><td><kbd>N</kbd></td></tr><tr><td>Passes lead a cutter toward the rim</td><td></td></tr></table>`}}
