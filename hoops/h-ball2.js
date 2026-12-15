'use strict';
// Four fixes on the court:
//  1. The loose ball on the floor. Before, the ball lost most of its speed every frame it touched the floor, so a
//     loose ball stopped dead the moment it landed, and after a basket it hit the floor and froze. Now it bounces like
//     a basketball (each bounce a bit lower, about three quarters of the last one), then rolls and slows down
//     gradually, and you can hear the bounces.
//  2. Getting to a pass. While a pass is coming to the player you control, pushing anywhere toward the ball takes him
//     straight to where it's going, he can reach a bit farther to catch it, and a pass that he just misses still ends
//     up in his hands if he's right there. With a loose ball nearby, pushing toward it steers you right to it, and
//     (outside career mode) control jumps to your player closest to a loose ball.
//  3. Steals. "Stolen by ..." popped the ball loose right at the ball handler's feet, so he usually just picked it back
//     up. Now the ball goes to the player who stole it (it pops into his hands a moment later).
//  4. Swishes. The ball was drawn over the whole hoop, so a ball dropping through the net showed in front of the front
//     of the rim and the net. Now the front of the rim and the net are drawn over it.
// This file wraps ballStep, netStep, stealTry, userControls and drawBall and leaves the originals alone. Load it last.
{const add=[['On the court','ball2','Ball physics, steals and catching','Loose balls bounce and roll like a real ball, steals give the ball to the stealer, passes are easier to go and get, and a swish drops behind the front of the rim.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const m=FCATS.find(c=>c[0]=='move');if(m&&!m[2].split(' ').includes('ball2'))m[2]+=' ball2'}catch(e){}
const BPH={e:.76,        // bounce: how much of its falling speed the ball keeps (a real basketball on hardwood is about .75)
 grip:.94,               // sideways speed kept on each bounce
 roll:3.2,               // rolling: slows by this many feet a second, every second
 drag:.22,               // plus this share of its speed (scuffs and spin)
 rest:1.6,               // falling slower than this when it lands: it stops bouncing and rolls
 catchR:6.2,             // how far your player can reach for a pass thrown to him (was 4 ft for everyone)
 pull:14,                // a loose ball this close: pushing toward it takes you straight to it
 scoop:.22};             // seconds for a stolen ball to pop into the stealer's hands
const bphOn=()=>feat('ball2')&&G&&!G.viewer;
const bphMine=e=>!!e&&!G.auto&&(e===G.ctl||(G.ctl2&&e===G.ctl2));
// ---------- 1. a loose ball: bounce, then roll ----------
function bphLoose(b,dt){b.t+=dt;const n=dt>.02?3:2,h=dt/n;
 for(let i=0;i<n;i++){b.vz-=32*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
  if(b.z<=0){b.z=0;
   if(b.vz<-BPH.rest){const imp=-b.vz;b.vz=imp*BPH.e;b.vx*=BPH.grip;b.vy*=BPH.grip;if(imp>4)G.ev.push('bounce')}
   else{b.vz=0;const sp=Math.hypot(b.vx,b.vy);if(sp>0){const ns=Math.max(0,sp-(BPH.roll+BPH.drag*sp)*h);b.vx*=ns/sp;b.vy*=ns/sp}}}
  else{b.vx*=1-.04*h;b.vy*=1-.04*h}}
 b.roll=(b.roll||0)+Math.hypot(b.vx,b.vy)*dt/.39;
 // players jump for a rebound coming down (the game did this too, timed by the same step)
 if(b.reb!=null&&b.z>6&&b.vz<0)G.ent.forEach(e=>{if(e.z<=0&&Math.hypot(e.x-b.x,e.y-b.y)<3.5&&rnd()<dt*6&&e!==G.ctl){e.vz=7+e.p.sk.vert*.05;e.z=.01}})}
// ---------- 3. a steal: the ball pops into the stealer's hands ----------
function bphScoop(b,dt){const s=b.scoop,d=s.d;s.t+=dt;b.t+=dt;
 if(!d||!G.ent.includes(d)){b.scoop=null;return}
 const tx=d.x+Math.cos(d.fa||0)*.8,ty=d.y+Math.sin(d.fa||0)*.5,k=Math.min(1,dt*16);b.x+=(tx-b.x)*k;b.y+=(ty-b.y)*k;
 const u=Math.min(1,s.t/BPH.scoop);b.z=2+Math.sin(u*Math.PI)*1.4;b.vx=b.vy=b.vz=0;
 if(s.t>=BPH.scoop){G.b={st:'held',h:d,x:d.x,y:d.y,z:3};G.lastTouch=d.t;if(G.poss!==d.t)changePoss(d.t);G.scrUsed=0;setCtl();
  if(typeof hlMark=='function')try{hlMark(`Steal by ${d.p.n}`,1.1)}catch(e){}}}
function bphMark(d){const b=G&&G.b;if(b&&b.st=='loose'&&b.stl===d&&!b.scoop){b.scoop={d,t:0};b.x=d.x+(b.x-d.x)*.5;b.y=d.y+(b.y-d.y)*.5}}
{const _st=stealTry;stealTry=function(d,...a){const r=_st.call(this,d,...a);try{if(bphOn()&&r)bphMark(d)}catch(e){console.error(e)}return r}}
// stripped in traffic (h-real.js) works the same way
{const _uc=userControls;userControls=function(e,dt){const b0=G&&G.b;const r=_uc(e,dt);
  try{if(bphOn()&&G.b!==b0&&G.b&&G.b.st=='loose'&&G.b.stl&&/^Stripped/.test(G.msg||''))bphMark(G.b.stl);if(bphOn()&&r)bphAssist(e,dt)}catch(x){console.error(x)}return r}}
// ---------- the ball step ----------
{const _bs=ballStep;ballStep=function(dt){const b=G&&G.b;if(!b||!bphOn())return _bs(dt);
  if(b.st=='loose'&&b.scoop){bphScoop(b,dt);return}
  // 2. a pass to your player that he can almost reach: he gets it
  if(b.st=='pass'&&bphMine(b.to)){const r=b.to;_bs(dt);const n=G.b;
   if(n!==b&&n&&n.st=='loose'&&!n.stl&&r.z<4.5&&Math.hypot(r.x-n.x,r.y-n.y)<BPH.catchR&&G.phase=='live'){r.fa=Math.atan2(n.y-r.y,n.x-r.x);catchBall(r)}return}
  if(b.st=='loose'&&dt>0){bphLoose(b,dt);const z=b.z;if(b.z<=0)b.z=1e-4;   // the game's own floor bounce stays out of it (it stopped the ball dead)
   _bs(0);if(G.b===b&&b.st=='loose'&&z<=0)b.z=0;return}
  return _bs(dt)}}
// after a basket: the ball drops out of the net, bounces a few times and rolls
if(typeof netStep=='function'){const _ns=netStep;netStep=function(b,dt){if(!bphOn()||!b.drop||b.t<.2)return _ns(b,dt);
 b.t+=dt;const d=b.drop;d.vz-=32*dt;b.z+=d.vz*dt;b.x+=d.vx*dt;b.y+=d.vy*dt;
 if(b.z<=0){b.z=0;if(d.vz<-BPH.rest){const imp=-d.vz;d.vz=imp*BPH.e;d.vx*=BPH.grip;d.vy*=BPH.grip;if(imp>4&&d.n++<6)G.ev.push('bounce')}
  else{d.vz=0;const sp=Math.hypot(d.vx,d.vy);if(sp>0){const ns=Math.max(0,sp-(BPH.roll+BPH.drag*sp)*dt);d.vx*=ns/sp;d.vy*=ns/sp}}}}}
// ---------- 2. going to the ball ----------
function bphAssist(e,dt){const b=G.b,mv=typeof moveVec=='function'?moveVec():null;if(!mv)return;const v=topSpd(e)*(e.spr?1.15:1);
 // a pass coming to you: anywhere toward the ball means "go get it"
 if(b.st=='pass'&&b.to===e){const dx=b.tx-e.x,dy=b.ty-e.y,d=Math.hypot(dx,dy);if(d<.6){e.tx=e.ty=0;return}
  const ux=dx/d,uy=dy/d;if(mv[0]*ux+mv[1]*uy>-.25){const left=Math.max(.05,b.T-b.t),need=Math.min(v,d/left*1.1+2);e.tx=ux*Math.max(need,v*.55);e.ty=uy*Math.max(need,v*.55)}return}
 // a loose ball nearby: steer right to it (lead it a little if it's rolling)
 if(b.st=='loose'&&!b.scoop){const lx=b.x+b.vx*.25,ly=b.y+b.vy*.25,dx=lx-e.x,dy=ly-e.y,d=Math.hypot(dx,dy);if(d<BPH.pull&&d>.3&&mv[0]*dx/d+mv[1]*dy/d>.35){e.tx=dx/d*v;e.ty=dy/d*v}}}
// control goes to your player closest to a loose ball (not in career mode, where you are always your own player)
{const _st=hStep;hStep=function(dt){_st(dt);try{if(!bphOn()||!G||G.auto||G.phase!='live'||(typeof CAREER=='function'&&CAREER())||G.ctl2)return;const b=G.b;
  if(b.st=='loose'&&!b.scoop&&b.t>.15){const c=G.ctl,my=onT(0).filter(x=>!x.fouledOut).sort((a,q)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];
   if(my&&c!==my&&(!c||Math.hypot(c.x-b.x,c.y-b.y)>Math.hypot(my.x-b.x,my.y-b.y)+2.5)){G.ctl=my;G.bphSw=(G.bphSw||0)+1}}}catch(e){console.error(e)}}}
// ---------- 4. the ball through the hoop: the front of the rim and the net go over it ----------
function bphInHoop(){const b=G&&G.b;if(!b)return null;let x,y,z;
 if(G.ftDrop&&G.b.st=='held'){const d=G.ftDrop;x=d.x;y=d.y;z=d.z}else if(b.st=='shot'||b.st=='net'||b.st=='ftb'||b.st=='loose'){x=b.x;y=b.y;z=b.z}else return null;
 if(!isFinite(x)||!isFinite(z))return null;const sd=Math.abs(x-HX[0])<Math.abs(x-HX[1])?0:1,hx=HX[sd];
 if(Math.hypot(x-hx,y-25)>1.05||z>RIM+.55||z<RIM-2.6)return null;return sd}
function bphFront(sd){const hx=HX[sd],T=performance.now(),gfx=typeof GFX=='function'&&GFX()&&R&&G&&R.t&&R.t[G.home],
 sk=feat('ballfx')&&G.rimShake>0?Math.sin(T/25)*G.rimShake*(gfx?.25*S:4):0,front=a=>Math.sin(a)>-.08,Q=(x,y,z)=>{const q=P(x,y,z);return[q[0]+sk,q[1]]};
 CX.save();CX.lineCap='round';
 if(gfx){const sw=G.netT>0?G.netT:0,rows=[[RIM,.75],[RIM-.7,.6],[RIM-1.35,.48],[RIM-1.85-sw*.8,.4]],n=12,ang=i=>i/n*Math.PI*2+(sw?Math.sin(T/60+i)*.12*sw:0);
  const pts=rows.map(([z,r])=>[...Array(n).keys()].map(i=>Q(hx+Math.cos(ang(i))*r,25+Math.sin(ang(i))*r,z)));
  CX.strokeStyle='rgba(255,255,255,.8)';CX.lineWidth=Math.max(.8,S*.06);CX.beginPath();
  for(let k=0;k<rows.length-1;k++)for(let i=0;i<n;i++){if(!front(ang(i)))continue;const a=pts[k][i],b=pts[k+1][(i+1)%n],c=pts[k+1][(i+n-1)%n];CX.moveTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.moveTo(a[0],a[1]);CX.lineTo(c[0],c[1])}CX.stroke();
  const rim=arcPts(hx,25,.75,-.08,Math.PI+.08,14).map(([x,y])=>Q(x,y,RIM));CX.beginPath();rim.forEach((q,i)=>i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1]));
  CX.strokeStyle='#c2410c';CX.lineWidth=Math.max(2.5,S*.26);CX.stroke();CX.strokeStyle='#fb923c';CX.lineWidth=Math.max(1,S*.1);CX.stroke()}
 else{const sw=G.netT>0?G.netT:0;CX.strokeStyle='rgba(255,255,255,.75)';CX.lineWidth=1;CX.beginPath();
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;if(!front(a))continue;const x=hx+Math.cos(a)*.75,y=25+Math.sin(a)*.75,p0=Q(x,y,RIM),p1=Q(hx+(x-hx)*.45,25+(y-25)*.45,RIM-1.6-sw*1.2);CX.moveTo(p0[0],p0[1]);CX.lineTo(p1[0],p1[1])}CX.stroke();
  const rim=arcPts(hx,25,.75,-.08,Math.PI+.08,10).map(([x,y])=>Q(x,y,RIM));CX.beginPath();rim.forEach((q,i)=>i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1]));CX.strokeStyle='#f97316';CX.lineWidth=2.5;CX.stroke()}
 CX.restore()}
{const _db=drawBall;drawBall=function(...a){const r=_db.apply(this,a);try{if(bphOn()&&CX){const sd=bphInHoop();if(sd!=null)bphFront(sd)}}catch(e){console.error(e)}return r}}
