'use strict';
// The street cage for Pitch Lab's pickup game (soccer/street.html only; s-street.js turns it on with G.cage). A small
// walled pitch in the middle of the big one: 2 v 2, no keepers, small goals set into the end walls, and the ball plays
// off the walls and the goal frames instead of going out, so there are no throw-ins, corners, goal kicks or offside.
// Everyone stays inside the cage; formation spots from the full pitch are squeezed down to its size; shots are aimed at
// the small goal (a shot meant for a corner of a full-size goal goes for the same corner of the small one) and the ball
// itself decides: it is a goal only if it crosses the line between the posts and under the bar. Drawn in both camera
// views: tarmac around the cage, an artificial-turf floor with its own lines, kickboards, mesh fence and posts.
// This file wraps existing functions and leaves the originals alone. Load it LAST on street.html.
const CAGE={x0:34.5,x1:70.5,y0:24,y1:44,gw:3,gh:1.1,dep:.9,fence:3.6,board:.8};
const cageOn=()=>!!(G&&G.cage);
(function(){
if(!/street\.html/.test(location.pathname))return;
const C=()=>G.cage,R_=.11,M=.7;
// ---------- the ball against the walls and into the small goals ----------
function cageBall(dt){const c=C(),b=G.b;if(b.own)return false;
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt,nz=Math.max(0,b.z+b.vz*dt);
 const endWall=nx<c.x0+R_||nx>c.x1-R_;
 if(endWall){const right=nx>c.x1-R_,mouth=Math.abs(ny-34)<c.gw/2-R_&&nz<c.gh-R_;
  if(mouth){if(right?nx>c.x1+.15:nx<c.x0-.15){// over the line: a goal for the team attacking that end
    const k=(G.dir[0]>0)===right?0:1,e=b.shot?b.shot.e:b.lt;b.shot=null;b.kind=null;b.x=right?c.x1+.4:c.x0-.4;b.vx*=.1;b.vy*=.1;b.vz=0;
    scored(k,e);return true}
   return false}
  // the wall, a post or the bar
  const hit=Math.abs(Math.abs(ny-34)-c.gw/2)<.25&&nz<c.gh?'post':'wall';
  b.vx=-b.vx*(hit=='post'?.7:.55);b.vy*=.85;b.x=clamp(b.x,c.x0+R_,c.x1-R_);
  if(b.shot){b.shot=null;b.kind='loose';say(hit=='post'?'Off the post!':'Off the wall',.8)}G.ev.push('touch')}
 if(ny<c.y0+R_||ny>c.y1-R_){b.vy=-b.vy*.55;b.vx*=.9;b.y=clamp(b.y,c.y0+R_,c.y1-R_);if(b.shot){b.shot=null;b.kind='loose'}}
 if(b.x<c.x0-1||b.x>c.x1+1||b.y<c.y0||b.y>c.y1){b.x=clamp(b.x,c.x0+.3,c.x1-.3);b.y=clamp(b.y,c.y0+.3,c.y1-.3)}
 return false}
{const _bs=ballStep;ballStep=function(dt){if(!cageOn())return _bs(dt);try{const b=G.b;b.offside=null;if(G.phase=='live'&&cageBall(dt))return}catch(err){console.error(err)}return _bs(dt)}}
// ---------- no corners, throw-ins or goal kicks: whatever would have gone out stays live inside the cage ----------
{const _rs=restart;restart=function(kind,k,x,y,...a){if(!cageOn())return _rs.call(this,kind,k,x,y,...a);const c=C();
  x=clamp(x,c.x0+1.2,c.x1-1.2);y=clamp(y,c.y0+1.2,c.y1-1.2);
  if(kind=='corner'||kind=='throw'||kind=='gk'){const b=G.b;Object.assign(b,{own:null,x,y,z:0,vx:0,vy:0,vz:0,kind:'loose',shot:null});G.phase='live';return}
  return _rs.call(this,kind,k,x,y,...a)}}
// ---------- players stay in the cage ----------
{const _mv=moveAll;moveAll=function(dt,slow){const r=_mv(dt,slow);if(!cageOn())return r;try{const c=C();G.ent.forEach(e=>{if(e.off)return;
  const x=clamp(e.x,c.x0+M,c.x1-M),y=clamp(e.y,c.y0+M,c.y1-M);if(x!==e.x){e.x=x;e.vx=0}if(y!==e.y){e.y=y;e.vy=0}})}catch(err){console.error(err)}return r}}
// ---------- the full-pitch shape squeezed into the cage ----------
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);if(!cageOn()||!r)return r;const c=C(),s=G.dir[e.t],own=goalX(-s),L=c.x1-c.x0,f=clamp((r[0]-own)*s/105,.06,.94);
  return[own+s*f*L,clamp(34+(r[1]-34)*(c.y1-c.y0)/68,c.y0+1,c.y1-1)]}}
// ---------- kick-off: everyone in his own half ----------
{const _ko=kickoff;kickoff=function(k){const r=_ko(k);if(!cageOn())return r;try{G.ent.forEach(e=>{if(e.off||Math.hypot(e.x-52.5,e.y-34)<1.6)return;const s=G.dir[e.t];
  if((e.x-52.5)*s>-1)e.x=52.5-s*(3+e.i*4)})}catch(err){console.error(err)}return r}}
// ---------- shots aimed at the small goal ----------
{const _sh=shoot;shoot=function(e,...a){const r=_sh(e,...a);if(!cageOn())return r;try{const b=G.b,S=b.shot,c=C();if(b.kind!='shot'||!S||S.pen)return r;
  const T=S.T||.5,ty=e.y+b.vy*T,tz=Math.max(.05,b.vz*T/.98-4.9*T*T),ty2=34+(ty-34)*c.gw/GW,tz2=clamp(tz*c.gh/GH,.05,6);
  b.vy=(ty2-e.y)/T;b.vz=(tz2+4.9*T*T)/T*.98}catch(err){console.error(err)}return r}}
// ---------- drawing ----------
const TAR='#3a3d42',TAR2='#34373b',T1='#2f8a3e',T2='#2a7d37',LN='rgba(255,255,255,.85)';
function fence(x0,y0,x1,y1,c,front){// one wall from (x0,y0) to (x1,y1)
 const H=c.fence,B=c.board,L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/3));
 poly([[x0,y0,0],[x1,y1,0],[x1,y1,B],[x0,y0,B]],front?'rgba(30,41,59,.55)':'#1e293b');
 poly([[x0,y0,B],[x1,y1,B],[x1,y1,H],[x0,y0,H]],'rgba(203,213,225,'+(front?.07:.12)+')');
 CX.globalAlpha=front?.18:.3;const m=Math.max(2,Math.round(L/.6));for(let i=0;i<=m;i++){const t=i/m,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;line([[x,y,B],[x,y,H]],'#cbd5e1',1)}
 for(let h=B;h<=H+.01;h+=.6)line([[x0,y0,h],[x1,y1,h]],'#cbd5e1',1);CX.globalAlpha=1;
 line([[x0,y0,H],[x1,y1,H]],'#64748b',3);line([[x0,y0,B],[x1,y1,B]],'#475569',2);
 for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;line([[x,y,0],[x,y,H+.15]],'#475569',3)}}
function endWall(c,right,front){const x=right?c.x1:c.x0,g0=34-c.gw/2,g1=34+c.gw/2;
 if(!front){fence(x,c.y0,x,g0,c);fence(x,g1,x,c.y1,c);// above the goal: mesh only
  poly([[x,g0,c.gh],[x,g1,c.gh],[x,g1,c.fence],[x,g0,c.fence]],'rgba(203,213,225,.1)');line([[x,g0,c.fence],[x,g1,c.fence]],'#64748b',3)}}
function smallGoal(c,right){const x=right?c.x1:c.x0,d=right?1:-1,g0=34-c.gw/2,g1=34+c.gw/2,h=c.gh,dp=c.dep;
 CX.globalAlpha=.4;for(let i=0;i<=6;i++){const y=g0+i*c.gw/6;line([[x,y,h],[x+d*dp,y,h*.85],[x+d*dp,y,0]],'#e2e8f0',1)}
 for(let i=0;i<=3;i++){const z=i*h/3;line([[x+d*dp,g0,z*.85],[x+d*dp,g1,z*.85]],'#e2e8f0',1)}CX.globalAlpha=1;
 line([[x,g0,0],[x+d*dp,g0,0],[x+d*dp,g0,h*.85],[x,g0,h]],'#cbd5e1',2);line([[x,g1,0],[x+d*dp,g1,0],[x+d*dp,g1,h*.85],[x,g1,h]],'#cbd5e1',2);
 line([[x,g0,0],[x,g0,h],[x,g1,h],[x,g1,0]],'#f8fafc',4)}
{const _dp=drawPitch;drawPitch=function(){_dp();if(!cageOn())return;try{const c=C(),X0=-12,X1=PL+12,Y0=-8,Y1=PW+10;
  // tarmac around the cage (covers the big pitch)
  poly([[X0,Y0],[X1,Y0],[X1,c.y0],[X0,c.y0]],TAR);poly([[X0,c.y1],[X1,c.y1],[X1,Y1],[X0,Y1]],TAR);
  poly([[X0,c.y0],[c.x0,c.y0],[c.x0,c.y1],[X0,c.y1]],TAR2);poly([[c.x1,c.y0],[X1,c.y0],[X1,c.y1],[c.x1,c.y1]],TAR2);
  // turf floor and its lines
  const n=8,w=(c.x1-c.x0)/n;for(let i=0;i<n;i++){const x=c.x0+i*w;poly([[x,c.y0],[x+w,c.y0],[x+w,c.y1],[x,c.y1]],i%2?T1:T2)}
  line([[c.x0+.3,c.y0+.3],[c.x1-.3,c.y0+.3],[c.x1-.3,c.y1-.3],[c.x0+.3,c.y1-.3],[c.x0+.3,c.y0+.3]],LN);line([[52.5,c.y0+.3],[52.5,c.y1-.3]],LN);
  line(arcPts(52.5,34,3,0,Math.PI*2,36),LN);[0,1].forEach(sd=>{const x=sd?c.x1-.3:c.x0+.3,d=sd?-1:1;line(arcPts(x,34,4,d>0?-Math.PI/2:Math.PI/2,d>0?Math.PI/2:Math.PI*1.5,20),LN)});
  const q=P(52.5,34,0);CX.fillStyle=LN;CX.beginPath();CX.ellipse(q[0],q[1],2.5,1.8,0,0,7);CX.fill();
  // the back and end walls (the near wall is drawn over the players)
  fence(c.x0,c.y0,c.x1,c.y0,c);endWall(c,false);endWall(c,true)}catch(err){console.error(err)}}}
{const _dg=drawGoal;drawGoal=function(sd){if(!cageOn())return _dg(sd);try{smallGoal(C(),!!sd)}catch(err){console.error(err)}}}
{const _dr=drawRadar;drawRadar=function(...a){if(cageOn())try{const c=C();fence(c.x0,c.y1,c.x1,c.y1,c,true)}catch(err){console.error(err)}return _dr.apply(this,a)}}
})();
