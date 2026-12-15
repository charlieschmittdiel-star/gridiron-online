'use strict';
// Cameras (Pitch Lab), Dec 10 list.
//  - Career: your player is always on screen. The camera pans, and zooms out when it has to, so that he and the ball
//    both fit.
//  - Overhead camera: a second angle looking almost straight down, so the whole goal mouth is easy to read, with an aim
//    line that shows where your shot is going. Press B in a match (or the Camera button) to switch.
//  - Penalty camera: for penalties and shootouts the camera sits behind the ball facing the goal. A / D aim (or dive)
//    left and right there; W / S still work.
// Wraps camera, hDraw, drawPitch, drawHUD, hKey, penKey, moveVec, spBanner, s3Banner, k3Items and keysHTML.
// Load it last.
{const add=[['Presentation','pencam','Penalty camera','Penalties and shootouts are seen from behind the ball, facing the goal. A / D (or W / S) aim or dive.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='cam');if(c&&!c[2].split(' ').includes('pencam'))c[2]+=' pencam'}catch(e){}

const C4={r:1,last:0,TOPK:.94,TOPH:.5,pen:null,penT:0};
const c4Career=()=>typeof CAREER=='function'&&CAREER()&&G&&!G.auto&&!G.drill&&!G.rp&&typeof myEnt=='function'?myEnt():null;
const c4Top=()=>!!G&&OPT.view4===1;
function c4TopProj(x,y,z){return[OX+x*S,OY+y*S*C4.TOPK-(z||0)*S*C4.TOPH]}
// screen margins that keep a figure clear of the scoreboard, the radar and the bottom bars
function c4Margins(){const radar=feat('radar')?Math.min(220,VW*.22)*PW/PL+22:50;return{side:Math.min(70,VW*.08),top:Math.min(100,VH*.16),bot:Math.min(radar,VH*.3)}}
// pts: {x, f (size at that depth), uy (screen height per unit of scale)}. Returns the largest scale (up to S0) that
// fits them all, and the camera position nearest to the one we already had.
function c4Fit(pts,S0,cx0,oy0){const M=c4Margins(),hw=VW/2-M.side,h=VH-M.top-M.bot;let S1=S0;
 for(const a of pts)for(const b of pts){if(b.x>a.x)S1=Math.min(S1,hw*(1/a.f+1/b.f)/(b.x-a.x));if(b.uy>a.uy)S1=Math.min(S1,h/(b.uy-a.uy))}
 return{S:S1,place(S){let lo=-1e9,hi=1e9,y0=-1e9,y1=1e9;for(const p of pts){const w=hw/(S*p.f);lo=Math.max(lo,p.x-w);hi=Math.min(hi,p.x+w);y0=Math.max(y0,M.top-S*p.uy);y1=Math.min(y1,VH-M.bot-S*p.uy)}
   return{cx:clamp(cx0,lo,Math.max(lo,hi)),oy:clamp(oy0,y0,Math.max(y0,y1))}}}}
// the points of one thing on the pitch (feet and head) for whichever view is on
function c4Pts(o,z){const tv=PROJ&&typeof tvProj=='function'&&PROJ===tvProj;return[0,z].map(h=>{if(tv){const f=tvF(o.y);return{x:o.x,f,uy:tvU(o.y)*f*TV.K-h*HZ*f}}
  const top=PROJ===c4TopProj;return{x:o.x,f:1,uy:o.y*(top?C4.TOPK:KY)-h*(top?C4.TOPH:HZ)}})}
function c4Apply(pts,dt){const tv=typeof tvProj=='function'&&PROJ===tvProj,S0=tv?TV.S:S,cx0=tv?TV.cx:(VW/2-OX)/S,oy0=tv?TV.oy:OY;
 const F=c4Fit(pts,S0,cx0,oy0),want=F.S/S0;
 // zoom out straight away when it is needed, ease back in when it isn't
 if(want<C4.r)C4.r=want;else C4.r+=(want-C4.r)*(1-Math.exp(-dt*1.4));
 const S1=S0*C4.r,q=F.place(S1);S=S1;
 if(tv){TV.S=S1;TV.cx=q.cx;TV.oy=q.oy;OX=VW/2-q.cx*S1;OY=q.oy-34*S1*KY}else{OX=VW/2-q.cx*S1;OY=q.oy}}
// ---------- the camera ----------
{const _cam=camera;camera=function(){const now=performance.now(),dt=Math.min(.1,Math.max(.001,(now-(C4.last||now))/1000));C4.last=now;
  if(c4Top()){const z=OPT.zoom||1,b=G.b;S=Math.min(VW/46,VH/42)*z;
   let tx=b.x,ty=b.y;if(G.ctl&&b.own!==G.ctl&&!G.auto){tx=b.x*.75+G.ctl.x*.25;ty=b.y*.75+G.ctl.y*.25}
   C4.tx=C4.tx==null||!isFinite(C4.tx)?tx:C4.tx+(tx-C4.tx)*(1-Math.exp(-dt*4));C4.ty=C4.ty==null||!isFinite(C4.ty)?ty:C4.ty+(ty-C4.ty)*(1-Math.exp(-dt*4));
   OX=VW/2-C4.tx*S;OY=VH/2-C4.ty*S*C4.TOPK;PROJ=c4TopProj}
  else{if(PROJ===c4TopProj)PROJ=null;_cam()}
  try{if(!G||G.rp)return;const me=c4Career(),b=G.b,pts=[];
   if(me)pts.push(...c4Pts(me,2.4),...c4Pts(b,Math.min(6,b.z||0)+.3));
   // overhead: when you are in range, keep the whole goal mouth in the picture
   if(c4Top()&&!G.auto&&b.own&&b.own===G.ctl){const gx=goalX(G.dir[b.own.t]);if(Math.abs(gx-b.own.x)<36)pts.push(...c4Pts({x:gx,y:GY0-1},2.6),...c4Pts({x:gx,y:GY1+1},2.6),...c4Pts(b.own,2.4))}
   if(pts.length)c4Apply(pts,dt);else C4.r=1}catch(err){console.error(err)}}}
// clicks in the overhead view go through its own projection
addEventListener('mousedown',e=>{try{if(e.target&&e.target.id=='cv'&&PROJ===c4TopProj){const r=e.target.getBoundingClientRect();e.stopImmediatePropagation();hClick((e.clientX-r.left-OX)/S,(e.clientY-r.top-OY)/(S*C4.TOPK))}}catch(err){}},true);
// ---------- the aim line (overhead view) ----------
function c4AimY(){const mv=moveVec(),ay=mv&&Math.abs(mv[1])>.2?mv[1]:0;return 34+ay*(GW/2-.45)}
{const _dp=drawPitch;drawPitch=function(){_dp();try{if(PROJ!==c4TopProj||!G||G.auto||G.rp||G.phase!='live'||G.sp)return;const e=G.ctl;if(!e||G.b.own!==e)return;
   const s=G.dir[e.t],gx=goalX(s),d=Math.abs(gx-e.x);if(d>45&&!G.meter)return;const ty=c4AimY(),hot=!!G.meter;
   CX.save();CX.setLineDash([8,7]);CX.globalAlpha=hot?.95:.5;line([[e.x,e.y],[gx,ty]],'#facc15',hot?3:2);CX.setLineDash([]);
   const q=P(gx,ty,0),r=Math.max(6,S*.45);CX.strokeStyle='#facc15';CX.lineWidth=3;CX.beginPath();CX.arc(q[0],q[1],r,0,7);CX.stroke();CX.beginPath();CX.moveTo(q[0]-r*1.5,q[1]);CX.lineTo(q[0]+r*1.5,q[1]);CX.moveTo(q[0],q[1]-r*1.5);CX.lineTo(q[0],q[1]+r*1.5);CX.stroke();CX.restore()}catch(err){}}}
// ---------- switching views ----------
function c4Toggle(){OPT.view4=OPT.view4===1?0:1;optSave();C4.r=1;C4.tx=C4.ty=null;if(typeof TV!='undefined')TV.on=0;PROJ=null;if(G)say(OPT.view4?'Overhead camera':'Match camera',1)}
function c4Button(){const t=$('gtop');if(!t||$('c4btn'))return;const b=document.createElement('button');b.id='c4btn';b.type='button';b.textContent='Camera (B)';
 b.onmousedown=ev=>{ev.preventDefault();ev.stopPropagation()};b.onclick=ev=>{ev.preventDefault();b.blur();c4Toggle()};t.appendChild(b)}
{const _hk=hKey;hKey=function(code,down){if(code=='KeyB'&&G&&G.live&&!G.paused&&!G.rp){if(down)c4Toggle();return}return _hk(code,down)}}
// ---------- the penalty camera ----------
// the direction of the goal being shot at while the penalty view is up, or 0
function c4PenDir(){if(!G||G.rp||!feat('pencam'))return 0;if(G.so||G.phase=='pen'&&G.pen)return G.pen&&G.pen.e?G.dir[G.pen.e.t]:1;
 const S0=G.b&&G.b.shot;if(S0&&S0.pen&&S0.e)return G.dir[S0.e.t];return C4.penT>performance.now()&&C4.pen?C4.pen.s:0}
function c4View(s){const spot=goalX(s)-s*11,camX=spot-s*10,H=3.2,F=Math.min(1.55*VW,1.7*VH),hy=VH*.34-F*(H-GH)/21;
 const depth=x=>(x-camX)*s;
 return{s,spot,camX,F,hy,depth,proj:(x,y,z)=>{const d=Math.max(1,depth(x));return[VW/2+F*(y-34)*s/d,hy+F*(H-(z||0))/d]}}}
let C4CROWD=null;
function c4Backdrop(V){const s=V.s,gx=goalX(s),T=R.t[G.home],back=gx+s*9;PROJ=V.proj;
 const sky=CX.createLinearGradient(0,0,0,VH*.5);sky.addColorStop(0,'#0b1220');sky.addColorStop(1,'#273448');CX.fillStyle=sky;CX.fillRect(0,0,VW,VH);
 // the stand behind the goal
 poly([[back,-30,0],[back,98,0],[back+s*14,98,10],[back+s*14,-30,10]],'#1e293b');
 if(feat('crowd')){if(!C4CROWD||C4CROWD.key!==G.home){const cols=[T.col[0],T.col[1],'#e2e8f0','#94a3b8','#1f2937','#475569'];C4CROWD={key:G.home,p:[]};for(let i=0;i<1100;i++){const t=rnd();C4CROWD.p.push({t,y:-24+rnd()*116,c:pick(cols),ph:rnd()*6})}}
  const now=performance.now()/1000,hype=G.hype>0?Math.min(1.5,G.hype):0;for(const p of C4CROWD.p){const x=back+s*14*p.t,q=V.proj(x,p.y,10*p.t+.2),w=Math.max(2,V.F*.38/V.depth(x));
   if(q[0]<-10||q[0]>VW+10)continue;CX.fillStyle=p.c;CX.fillRect(q[0]-w/2,q[1]-w*1.3-(hype?Math.abs(Math.sin(now*9+p.ph))*hype*w*.5:0),w,w*1.3)}}
 // grass, in stripes toward the camera
 for(let i=0,d=1.5;d<30;i++,d+=4){const x0=V.camX+s*d,x1=V.camX+s*Math.min(30,d+4);poly([[x0,-30],[x0,98],[x1,98],[x1,-30]],i%2?'#2f8f3a':'#2a8034')}
 poly([[back-s*4,-30,0],[back-s*4,98,0],[back-s*4,98,1],[back-s*4,-30,1]],T.col[0]);
 const W='rgba(255,255,255,.92)',near=V.camX+s*1.5,far=x=>s>0?Math.max(x,near):Math.min(x,near);
 line([[gx,-30],[gx,98]],W,3);
 [[13.85,54.15,16.5],[24.85,43.15,5.5]].forEach(([y0,y1,d])=>line([[gx,y0],[far(gx-s*d),y0],[far(gx-s*d),y1],[gx,y1]],W,2.5));
 const a=Math.acos(5.5/9.15);line(arcPts(gx-s*11,34,9.15,s>0?Math.PI-a:-a,s>0?Math.PI+a:a,28).filter(([x])=>V.depth(x)>1.5),W,2);
 const sp=V.proj(V.spot,34,0);CX.fillStyle=W;CX.beginPath();CX.ellipse(sp[0],sp[1],V.F*.14/10,V.F*.06/10,0,0,7);CX.fill()}
// one player, drawn at the size his distance calls for and turned to face the way this camera sees him
function c4Player(V,e){const s=V.s,sv={y:e.y,fa:e.fa,vx:e.vx,vy:e.vy,ty:e.dive?e.dive.ty:null},taker=G.pen&&e===G.pen.e&&(G.b.x-e.x)*s>-.4;
 try{if(taker)e.y-=s*1.25;
  const turn=(x,y)=>[y*s,-x*s],f=turn(Math.cos(sv.fa||0),Math.sin(sv.fa||0)),v=turn(sv.vx||0,sv.vy||0);e.fa=Math.atan2(f[1],f[0]);e.vx=v[0];e.vy=v[1];
  if(e.dive&&s<0)e.dive.ty=2*e.y-sv.ty;
  const d=V.depth(e.x),q=V.proj(e.x,e.y,0),S1=V.F/d;S=S1;PROJ=(x,y,z)=>[q[0]+(y-e.y)*S1,q[1]+(x-e.x)*S1*.3-(z||0)*S1*HZ];
  // up close, the name tag and the marker would be huge and cover the goal, so they are left off
  if(d<15){const au=G.auto,ct=G.ctl;G.auto=true;G.ctl=null;try{drawPlayer(e)}finally{G.auto=au;G.ctl=ct}}else drawPlayer(e)}
 finally{e.y=sv.y;e.fa=sv.fa;e.vx=sv.vx;e.vy=sv.vy;if(e.dive&&sv.ty!=null)e.dive.ty=sv.ty}}
function c4DrawPen(s){const V=c4View(s),gS=V.F/21;S=gS;c4Backdrop(V);
 PROJ=V.proj;S=gS;drawGoal(s>0?1:0);
 const items=G.ent.filter(e=>!e.off&&V.depth(e.x)>6).map(e=>[V.depth(e.x),()=>c4Player(V,e)]);
 const bd=V.depth(G.b.x);if(bd>2)items.push([bd,()=>{PROJ=V.proj;S=V.F/Math.max(4,bd);drawBall()}]);
 items.sort((a,b)=>b[0]-a[0]).forEach(i=>i[1]());
 PROJ=V.proj;S=V.F/12;
 // the HUD: the power bar sits under the ball, not under the taker's feet at the bottom edge
 const pn=G.pen,e=pn&&pn.e,sv=e?[e.x,e.y]:null;try{if(e&&pn.st=='wait'){e.x=V.spot;e.y=34-s*1.25}drawHUD()}finally{if(sv){e.x=sv[0];e.y=sv[1]}}}
{const _hd=hDraw;hDraw=function(){c4Button();const s=CX&&G?c4PenDir():0;
  if(!s){if(C4.pen){C4.pen=null;if(typeof TV!='undefined')TV.on=0}return _hd()}
  if(G.phase=='pen'||G.b.shot&&G.b.shot.pen){C4.pen={s};C4.penT=performance.now()+900}
  const s0=S;try{c4DrawPen(s)}catch(err){console.error(err);PROJ=null;return _hd()}finally{S=s0;PROJ=null}}}
// ---------- aiming left and right in that view ----------
{const _mv=moveVec;moveVec=function(){const v=_mv();try{const s=v&&G&&(G.so||G.phase=='pen')?c4PenDir():0;if(!s)return v;const y=clamp(v[1]+v[0]*s,-1,1);return Math.abs(y)>.05?[0,y]:null}catch(err){return v}}}
{const _pk=penKey;penKey=function(code,down){const s=c4PenDir();if(s){if(code=='KeyA'||code=='ArrowLeft')code=s>0?'KeyW':'KeyS';else if(code=='KeyD'||code=='ArrowRight')code=s>0?'KeyS':'KeyW'}return _pk(code,down)}}
const c4Words=t=>{const s=G&&(G.so||G.phase=='pen')?c4PenDir():0;if(!s||typeof t!='string')return t;
 return t.replace(/W\/S/g,'A/D').replace(/W or S/g,'A or D').replace(/You dive up/,`You dive ${s>0?'left':'right'}`).replace(/You dive down/,`You dive ${s>0?'right':'left'}`).replace(/You stay up/,'You stay in the middle').replace(/Space stays up/,'Space stays in the middle')};
{const _sb=spBanner;spBanner=function(t,y){return _sb(c4Words(t),y)}}
if(typeof s3Banner=='function'){const _b=s3Banner;s3Banner=function(l,y){return _b(l.map(c4Words),y)}}
if(typeof k3Items=='function'){const _ki=k3Items;k3Items=function(){const r=_ki();return r&&r.map(([k,l])=>[c4Words(k),l])}}
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;
  return _kh()+`<table class="t"><tr><th colspan="2">Cameras</th></tr>${r('Switch between the match camera and the overhead camera','B')}${feat('pencam')?r('Penalty camera: aim or dive left / right','A / D'):''}</table>`}}
