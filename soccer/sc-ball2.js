'use strict';
// A better-looking match ball (Pitch Lab). The ball is now a shaded 3D sphere with the classic black-and-white panels
// (12 black pentagons and the white panels' seams) that really roll: the pattern turns in the direction the ball travels,
// fast when it is hit hard, slower as it rolls out, and keeps spinning in the air. It has a light shine on top, a soft
// edge, and a shadow that shrinks and fades as the ball goes up. Slightly bigger than before so you can see it better.
// Switch: "New match ball" (Graphics & screen). Off: the old ball.
// Needs the one-line ballSkin hook in drawBall (s-draw.js). Only drawing changes: the match plays the same.
{const add=[['Presentation','ball2','New match ball','A shaded 3D ball with real panels that roll the way it travels and spin in the air, a shine on top and a shadow that shrinks as it rises.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\bball2\b/.test(c[2]))c[2]+=' ball2'}catch(e){}
// ---------- the panel layout: a truncated icosahedron (the classic football) ----------
const BL2=(()=>{const f=(1+Math.sqrt(5))/2,raw=[[0,1,f],[0,-1,f],[0,1,-f],[0,-1,-f],[1,f,0],[-1,f,0],[1,-f,0],[-1,-f,0],[f,0,1],[-f,0,1],[f,0,-1],[-f,0,-1]];
 const nz=v=>{const l=Math.hypot(v[0],v[1],v[2]);return[v[0]/l,v[1]/l,v[2]/l]},C=raw.map(nz),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],ang=.3504;
 const pents=C.map(c=>{// the five corners point toward the five neighbouring pentagons
  const nb=C.filter(o=>o!==c&&dot(o,c)>.4);return nb.map(o=>{const d=dot(o,c),t=nz([o[0]-c[0]*d,o[1]-c[1]*d,o[2]-c[2]*d]);return nz([c[0]*Math.cos(ang)+t[0]*Math.sin(ang),c[1]*Math.cos(ang)+t[1]*Math.sin(ang),c[2]*Math.cos(ang)+t[2]*Math.sin(ang)])})
   .sort((a,b)=>{const u=nz([a[0]-c[0]*dot(a,c),a[1]-c[1]*dot(a,c),a[2]-c[2]*dot(a,c)]),w=[c[1]*u[2]-c[2]*u[1],c[2]*u[0]-c[0]*u[2],c[0]*u[1]-c[1]*u[0]];
     const ang2=v=>{const p=[v[0]-c[0]*dot(v,c),v[1]-c[1]*dot(v,c),v[2]-c[2]*dot(v,c)];return Math.atan2(dot(p,w),dot(p,u))};return ang2(a)-ang2(b)})});
 // the seams between two white panels: each pentagon corner joins the facing corner of the next pentagon
 const seams=[];pents.forEach((P,i)=>P.forEach(v=>{let best=null,bd=-2;pents.forEach((Q,j)=>{if(j<=i)return;Q.forEach(w=>{const d=dot(v,w);if(d>bd){bd=d;best=w}})});if(best&&bd>.85)seams.push([v,best])}));
 return{C,pents,seams}})();
// the ball's orientation (a 3x3 rotation), turned by how far it moves; drawing only
function bl2Rot(M,ax,ay,az,a){const c=Math.cos(a),s=Math.sin(a),t=1-c,
  R0=[t*ax*ax+c,t*ax*ay-s*az,t*ax*az+s*ay,t*ax*ay+s*az,t*ay*ay+c,t*ay*az-s*ax,t*ax*az-s*ay,t*ay*az+s*ax,t*az*az+c],o=new Array(9);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=R0[i*3]*M[j]+R0[i*3+1]*M[3+j]+R0[i*3+2]*M[6+j];return o}
function bl2Spin(b){const st=b._bl||(b._bl={M:[1,0,0,0,1,0,0,0,1],x:b.x,y:b.y,z:b.z,w:[0,0,0],t:G&&G._ac||0});
 const now=G&&G._ac||0,dt=Math.max(0,now-st.t);st.t=now;const dx=b.x-st.x,dy=b.y-st.y,dz=b.z-st.z;st.x=b.x;st.y=b.y;st.z=b.z;
 if(Math.hypot(dx,dy,dz)>4||dt<=0)return st;               // a restart moved it: no spin for that
 const held=b.own&&b.own.pos=='GK';if(held){st.w=[0,0,0];return st}
 const d=Math.hypot(dx,dy);
 if(b.z<.05&&d>1e-4){// rolling: turn about the axis across the direction of travel
  const ax=-dy/d,ay=dx/d,a=Math.min(.55,d/.2);st.w=[ax,ay,a/dt];st.M=bl2Rot(st.M,ax,ay,0,a)}
 else if(st.w[2]>0){// in the air: keep spinning, slowly losing it
  const a=Math.min(.55,st.w[2]*dt);st.M=bl2Rot(st.M,st.w[0],st.w[1],0,a);st.w[2]*=Math.pow(.6,dt)}
 return st}
// the view: the camera looks down at the pitch (the same tilt the pitch is drawn with)
const BL2V=(()=>{const sa=typeof KY=='number'?KY:.62,ca=Math.sqrt(1-sa*sa);return{sa,ca}})();
function ballSkin(b,sx,sy,bx,by,r){if(!feat('ball2'))return false;
 try{const R=Math.max(3.6,r*1.12),st=bl2Spin(b),M=st.M,{sa,ca}=BL2V;
  // shadow: smaller and lighter the higher the ball is
  const k=1/(1+Math.max(0,b.z)*.45),sh=CX.createRadialGradient(sx,sy,0,sx,sy,R*1.3*(.7+.3*k));sh.addColorStop(0,`rgba(0,0,0,${.42*k})`);sh.addColorStop(1,'rgba(0,0,0,0)');
  CX.fillStyle=sh;CX.beginPath();CX.ellipse(sx,sy,R*1.3*(.7+.3*k),R*.55*(.7+.3*k),0,0,7);CX.fill();
  // a point on the ball (body coordinates) to the screen, and how much it faces the camera
  const pr=v=>{const x=M[0]*v[0]+M[1]*v[1]+M[2]*v[2],y=M[3]*v[0]+M[4]*v[1]+M[5]*v[2],z=M[6]*v[0]+M[7]*v[1]+M[8]*v[2];
   let px=x,py=y*sa-z*ca;const dp=y*ca+z*sa;if(dp<0){const l=Math.hypot(px,py)||1;px/=l;py/=l}return[bx+px*R,by+py*R,dp]};
  // the ball: white with soft shading
  const g=CX.createRadialGradient(bx-R*.38,by-R*.42,R*.1,bx,by,R*1.05);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#eef2f7');g.addColorStop(1,'#a7b1bf');
  CX.save();CX.fillStyle=g;CX.beginPath();CX.arc(bx,by,R,0,7);CX.fill();CX.clip();
  // panels
  BL2.pents.forEach((pt,i)=>{const c=pr(BL2.C[i]);if(c[2]<-.4)return;const Q=pt.map(pr);CX.beginPath();Q.forEach((q,j)=>j?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1]));CX.closePath();
   CX.fillStyle=c[2]>0?'#151b26':'rgba(21,27,38,.75)';CX.fill();
   if(R>=5){CX.strokeStyle='rgba(60,70,85,.55)';CX.lineWidth=Math.max(.5,R*.05);CX.stroke()}});
  if(R>=5.5){CX.strokeStyle='rgba(80,90,105,.5)';CX.lineWidth=Math.max(.5,R*.045);CX.beginPath();
   BL2.seams.forEach(([a,c])=>{const p=pr(a),q=pr(c);if(p[2]<0&&q[2]<0)return;CX.moveTo(p[0],p[1]);CX.lineTo(q[0],q[1])});CX.stroke()}
  // shading over the panels too (round, not flat), then a shine
  const s2=CX.createRadialGradient(bx-R*.3,by-R*.35,R*.2,bx,by,R);s2.addColorStop(0,'rgba(255,255,255,0)');s2.addColorStop(.7,'rgba(20,30,50,.08)');s2.addColorStop(1,'rgba(10,15,30,.38)');
  CX.fillStyle=s2;CX.fillRect(bx-R,by-R,R*2,R*2);CX.restore();
  CX.fillStyle='rgba(255,255,255,.85)';CX.beginPath();CX.ellipse(bx-R*.36,by-R*.42,R*.28,R*.17,-.6,0,7);CX.fill();
  CX.strokeStyle='rgba(15,23,42,.45)';CX.lineWidth=Math.max(.6,R*.08);CX.beginPath();CX.arc(bx,by,R,0,7);CX.stroke();
  return true}catch(err){console.error(err);return false}}
