'use strict';
// Ball flight guides (Pitch Lab), two switches in "Graphics & screen":
//  - Landing spot (S1): while the ball is up in the air, a ring on the grass shows where it will come down. It
//    shrinks and gets brighter as the ball drops, so you can see when it is about to land.
//  - Ball path (S2): a faint line along the ball's flight from where it is now to where it lands (lofted balls,
//    crosses, throw-ins and clearances), or along the grass to about where it stops (ground passes). Shots are left
//    out (they keep their fading dot trail), so the line never gives away where a shot is going.
// Both work out the flight from the ball's speed and gravity (including the extra dip of a dipping free kick), and
// the path starts from where the ball is drawn, so a curling cross bends back onto it. Drawing only: the match plays
// the same. Wraps drawPitch (so the guides sit on the grass, under the players). Load it after sc-gk4.js.
{const add=[['Presentation','land','Landing spot','A ring on the grass shows where a ball in the air will come down. It shrinks as the ball drops.'],
 ['Presentation','bpath','Ball path','A faint line along the ball\'s flight to where it lands (or along the grass to where it stops). Not for shots.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c)['land','bpath'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
// where and when a loose ball first comes down: null if it is not really in the air
function flLand(b){if(!b||b.own)return null;const z=b.z||0,vz=b.vz||0;if(z<.25&&vz<=.5)return null;
 const g=b.g&&b.g>9.8?b.g:9.8,T=(vz+Math.sqrt(Math.max(0,vz*vz+2*g*Math.max(0,z))))/g;if(!(T>.05)||T>6)return null;
 const peak=vz>0?z+vz*vz/(2*g):z;return{x:b.x+b.vx*T,y:b.y+b.vy*T,T,g,peak}}
// about where a rolling ball stops (same slowing as ballStep), capped so a hard pass does not draw across the pitch
function flStop(b){const sp=Math.hypot(b.vx,b.vy);if(sp<2.5)return null;const d=Math.min(30,sp*sp/(2*(typeof DEC=='number'?DEC:1.4)*4)+sp*.15);return{x:b.x+b.vx/sp*d,y:b.y+b.vy/sp*d,d}}
const flOn=()=>!!(G&&G.b&&!G.rp&&!G.viewer&&G.phase!='over'&&!(G.intro>0));
const flShot=b=>b.kind=='shot'&&!!b.shot;
function flDraw(){if(!flOn())return;const b=G.b;if(b.own||flShot(b)||G.phase=='pen'||G.so)return;
 const o=G._p3o&&typeof T3=='function'&&T3()?G._p3o:null,ox=o?o.x||0:0,oy=o?o.y||0:0,oz=o?o.z||0:0;
 const L=flLand(b);CX.save();
 try{
  if(L){// the path: an arc through the air, starting where the ball is drawn and bending back onto the real flight
   if(feat('bpath')){const n=Math.max(8,Math.min(28,Math.round(L.T*14)));CX.setLineDash([5,6]);CX.lineWidth=Math.max(1.2,S*.06);CX.lineCap='round';
    for(let i=0;i<n;i++){const t0=L.T*i/n,t1=L.T*(i+1)/n,pt=t=>{const f=1-t/L.T;return P(b.x+b.vx*t+ox*f,b.y+b.vy*t+oy*f,Math.max(0,(b.z||0)+(b.vz||0)*t-L.g/2*t*t)+.11+oz*f)};
     const a=pt(t0),c=pt(t1);CX.strokeStyle=`rgba(255,255,255,${.3*(1-i/n*.55)})`;CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(c[0],c[1]);CX.stroke()}
    // its shadow on the grass, fainter still
    const g0=P(b.x+ox,b.y+oy,0),g1=P(L.x,L.y,0);CX.strokeStyle='rgba(0,0,0,.16)';CX.beginPath();CX.moveTo(g0[0],g0[1]);CX.lineTo(g1[0],g1[1]);CX.stroke();CX.setLineDash([])}
   // the landing ring: only for a ball that is properly up (not a little bobble)
   if(feat('land')&&L.peak>.9&&L.T>.12&&L.x>-2&&L.x<PL+2&&L.y>-2&&L.y<PW+2){const near=clamp(1-L.T/1.6,0,1),R0=.65+(1-near)*.9,t=performance.now()/1000;
    const q=P(L.x,L.y,0),q2=P(L.x+R0,L.y,0),rx=Math.max(6,Math.abs(q2[0]-q[0])),ry=rx*(PROJ?.5:Math.max(.3,typeof KY=='number'?KY*.55:.45));
    CX.fillStyle=`rgba(250,204,21,${.08+.12*near})`;CX.beginPath();CX.ellipse(q[0],q[1],rx,ry,0,0,7);CX.fill();
    CX.strokeStyle=`rgba(253,224,71,${.55+.4*near})`;CX.lineWidth=Math.max(1.5,S*.07)*(1+.15*Math.sin(t*9));CX.beginPath();CX.ellipse(q[0],q[1],rx,ry,0,0,7);CX.stroke();
    CX.fillStyle=`rgba(253,224,71,${.6+.4*near})`;CX.beginPath();CX.ellipse(q[0],q[1],Math.max(2,rx*.16),Math.max(1.2,ry*.16),0,0,7);CX.fill()}}
  else if(feat('bpath')&&(b.z||0)<.25){// a ground ball: a short faint line ahead of it
   const st=flStop(b);if(st){const a=P(b.x+ox,b.y+oy,.05),c=P(st.x,st.y,.05),gr=CX.createLinearGradient(a[0],a[1],c[0],c[1]);gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');
    CX.strokeStyle=gr;CX.lineWidth=Math.max(1.2,S*.06);CX.setLineDash([5,6]);CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(c[0],c[1]);CX.stroke();CX.setLineDash([])}}}
 catch(err){}finally{CX.restore()}}
{const _dp=drawPitch;drawPitch=function(){_dp();try{flDraw()}catch(err){}}}
// the ball meets the grass where the ring said it would: ballStep checked the height after moving the ball, so a ball
// that dropped below the grass in one step skipped its bounce and carried on sinking. Now it lands and bounces the way
// ballStep meant it to (always on; a fix).
{const _bs=ballStep;ballStep=function(dt){const r=_bs(dt);try{const b=G&&G.b;if(b&&!b.own&&b.z<0){b.z=0;if(b.vz<0){b.vz=Math.abs(b.vz)>2.5?-b.vz*.45:0;if(!(b.kind=='shot'&&b.shot)){b.vx*=.75;b.vy*=.75}}}}catch(err){}return r}}
