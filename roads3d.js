'use strict';
// The streets of the Neighborhood in 3D: what stands beside and above them. The asphalt, lines and crosswalks are the flat
// map's own painting (rdPaint in roads.js, recorded by hood3dw.js); this file puts up the rest, all from the same lists
// the map uses, so a new crossing in roads.js gets its lights and signs here by itself:
//  - a mast with traffic lights on the far side of every crossing with lights, one for each way you can come from, and the
//    name of the street you're about to cross on its arm. The lamps change, so hood3dc.js draws them live (H3.lights)
//  - stop, yield, speed limit, crosswalk and warning signs; street names on the corners
//  - street lamps, curbs you can see (cars roll over them), and the roundabout's island
// h3Town in hood3dw.js calls r3Build. Load it after hood3dw.js.
const R3={post:30,sign:9};                            // how high the signs hang, half their size
// a sign from roads.js on a post; its face looks the way S.a points
function r3Sign(b,S){const back=k=>h3Cell('rdback'+(/stop|yield|speed/.test(k)?k:'dia'),64,64,(g,w)=>{g.translate(w/2,w/2);g.scale(w/2-1,w/2-1);rdFace(g,{k:/stop|yield|speed/.test(k)?k:'ped',t:''});g.globalCompositeOperation='source-in';g.fillStyle='#8d949c';g.fillRect(-2,-2,4,4)}),
 c=h3Cell('rd'+S.k+(S.t||'')+(S.k=='curve'?S.r?1:0:''),112,112,(g,w)=>{g.translate(w/2,w/2);g.scale(w/2-1,w/2-1);rdFace(g,S)}),y=R3.post,r=S.k=='stop'?9.4:S.k=='speed'?9.6:R3.sign;b.at(S.x,0,S.y,S.a);b.c('#9ca3af',{g:120}).cyl(0,0,0,.95,.95,y+r*1.7,7);
 b.c('#ffffff',{l:c.l,e:14}).quad([1.3,y,r],[1.3,y,-r],[1.3,y+r*2,-r],[1.3,y+r*2,r],c.uv);const q=back(S.k);b.c('#ffffff',{l:q.l}).quad([1.05,y,-r],[1.05,y,r],[1.05,y+r*2,r],[1.05,y+r*2,-r],q.uv);
 if(S.k=='stop'&&S.all){const p=h3Cell('rdall',96,34,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.fillStyle='#c81e1e';g.fillRect(3,3,w-6,h-6);g.fillStyle='#ffffff';g.font='bold 20px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ALL WAY',w/2,h/2+1)});b.c('#ffffff',{l:p.l}).quad([1.3,y-5.6,7.4],[1.3,y-5.6,-7.4],[1.3,y-.6,-7.4],[1.3,y-.6,7.4],p.uv);b.c('#8d949c').quad([1.05,y-5.6,-7.4],[1.05,y-5.6,7.4],[1.05,y-.6,7.4],[1.05,y-.6,-7.4])}b.pop()}
// two green blades on a corner post, each along its own street
function r3Name(b,S){b.at(S.x,0,S.y);b.c('#6b7280',{g:100}).cyl(0,0,0,1.1,1,55,7);b.c('#9ca3af',{g:120}).ball(0,55.4,0,1.7,1.7,1.7,7,5);const o={two:1,fg:'#ffffff',ed:'#e7f5ec',e:40};h3Board(b,S.ew,'#15683a',0,47,0,7,150,o);b.push(h3Ry(Math.PI/2));h3Board(b,S.ns,'#15683a',0,39,0,7,150,o);b.pop();b.pop()}
// the lights for the cars that come from one side of a crossing
function r3Mast(W,I,A){const[dx,dy]=RD_DIR[A.d],u=[-dx,-dy],r=[-u[1],u[0]],a=Math.atan2(u[1],u[0]),opp=I.arm[TLW_OPP[A.d]],F=A.c+(opp?26:RD_SW-4),out=A.hw+RD_SW-7,L=out-A.hw/2+5,px=I.x+u[0]*F+r[0]*out,pz=I.y+u[1]*F+r[1]*out,b=W.at(px,pz);
 b.at(px,0,pz,Math.atan2(-r[1],-r[0]));b.c('#3b424b',{g:80}).cyl(0,0,0,3.4,2.6,4,10).cyl(0,4,0,1.9,1.4,66,9).ball(0,70,0,1.9,1.6,1.9,8,5);b.tube([0,66,0],[L+3,71,0],1.35,.9,8);b.tube([0,56,0],[14,67.4,0],.7,.7,6);b.c('#5a636e',{g:60}).cb(-2.4,20,0,2,9,5,'');b.pop();
 // the street you are about to cross
 const X=Object.values(I.arm).find(q=>q.R!==A.R&&(RD_DIR[q.d][0]*u[0]+RD_DIR[q.d][1]*u[1])==0);if(X){const m=L*.5;b.at(px-r[0]*m,0,pz-r[1]*m,Math.atan2(u[0],-u[1]));h3Board(b,X.R.n,'#15683a',0,72,0,7.4,64,{fg:'#ffffff',ed:'#e7f5ec',e:50,two:1});b.pop()}
 H3.lights.push({I,ax:A.d,x:px-r[0]*L,z:pz-r[1]*L,a,px,pz},{I,ax:A.d,x:px-u[0]*2.6,z:pz-u[1]*2.6,a,px,pz,y:52})}
// ---------- curbs ----------
// a low stone edge along a list of points; n: +1 when the street is on the left of the line, -1 on the right
function r3Edge(W,P,n,skip){const w=3,h=1.7;for(let i=1;i<P.length;i++){const a=P[i-1],c=P[i],m=[(a[0]+c[0])/2,(a[1]+c[1])/2],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.5||m[0]<0||m[0]>4185||m[1]<0||skip(m[0],m[1],l/2))continue;const N=p=>{const q=P[p-1]||P[p],r=P[p+1]||P[p],x=r[0]-q[0],y=r[1]-q[1],k=Math.hypot(x,y)||1;return[-y/k*n*w,x/k*n*w]},na=N(i-1),nc=N(i),b=W.at(m[0],m[1]),A=[a[0],a[1]],C=[c[0],c[1]],A2=[a[0]+na[0],a[1]+na[1]],C2=[c[0]+nc[0],c[1]+nc[1]],v=(p,y)=>[p[0],y,p[1]];b.at(0,0,0);
  // top, the side at the street, the side at the walk
  const Q=(p,q,r,s)=>n>0?b.quad(p,q,r,s):b.quad(q,p,s,r);b.c('#d9d5ca',{l:H3L.stone,ts:44});Q(v(C2,h),v(A2,h),v(A,h),v(C,h));b.c('#bdb8ac');Q(v(A,0),v(C,0),v(C,h),v(A,h));b.c('#c9c4b8');Q(v(C2,h*.4),v(A2,h*.4),v(A2,h),v(C2,h));b.pop()}}
function r3Curbs(W){const walk=[];RD_X.forEach(I=>Object.values(I.arm).forEach(A=>{if(A.walk)[1,-1].forEach(s=>walk.push(rdAt(A.R,A.s+A.g*(A.cw+11),s*A.hw)))}));RD_MID.forEach(m=>[1,-1].forEach(s=>walk.push(rdAt(m.R,m.s,s*m.R.hw))));
 // lowered at crosswalks and driveways
 const skip=(x,y,l)=>walk.some(p=>Math.hypot(p[0]-x,p[1]-y)<12+l)||RD_LOT.some(q=>x>q[0]-l-7&&x<q[2]+l+7&&y>q[1]-16&&y<q[3]+16);
 RD.forEach(R=>[1,-1].forEach(sd=>{const cut=[];R.x.forEach(q=>{const h=rdAt(R,q.s)[2],v=[-Math.sin(h)*sd,Math.cos(h)*sd],on=q.I.k=='round'||Object.keys(q.I.arm).some(d=>RD_DIR[d][0]*v[0]+RD_DIR[d][1]*v[1]>.7);if(on){const e=q.I.k=='round'?Math.sqrt((RD_RB.r+40)**2-(R.hw+40)**2):(q.I.arm[Object.keys(q.I.arm).find(d=>RD_DIR[d][0]*v[0]+RD_DIR[d][1]*v[1]>.7)].hw+RD_CR);cut.push([q.s-e,q.s+e])}});
  let s=0;cut.concat([[R.len,R.len]]).forEach(([a,c])=>{if(a-s>12){const n=Math.max(1,Math.ceil((a-s)/22)),P=[];for(let i=0;i<=n;i++)P.push(rdAt(R,s+(a-s)*i/n,sd*R.hw));r3Edge(W,P,sd,skip)}s=c})}));
 RD_X.forEach(I=>{if(I.k=='round'){const h0=RD_RB.r+40;Object.values(I.arm).forEach(A=>{const[dx,dy]=RD_DIR[A.d],h=A.hw,cy=h+40,cx=Math.sqrt(h0*h0-cy*cy),t=Math.atan2(cy,cx);[1,-1].forEach(sd=>{const P=[];for(let i=0;i<=8;i++){const a=-Math.PI/2-(Math.PI/2-t)*i/8,u=cx+Math.cos(a)*40,v=cy+Math.sin(a)*40;P.push([I.x+dx*u-dy*v*sd,I.y+dy*u+dx*v*sd])}
    // on round the circle, half way to the next street
    const e=P[P.length-1],a0=Math.atan2(e[1]-I.y,e[0]-I.x),a1=Math.atan2(dy,dx)+sd*Math.PI/4;let d=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0));for(let i=1;i<=3;i++)P.push([I.x+Math.cos(a0+d*i/3)*RD_RB.r,I.y+Math.sin(a0+d*i/3)*RD_RB.r]);r3Edge(W,P,-sd,skip)})});return}
  Object.keys(RD_COR).forEach(c=>{if(!rdCor(I,c))return;const[sx,sy]=RD_COR[c],x=I.x+sx*(I.arm[c[0]].hw+RD_CR),y=I.y+sy*(I.arm[c[1]].hw+RD_CR),P=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;P.push([x-sx*Math.cos(a)*RD_CR,y-sy*Math.sin(a)*RD_CR])}r3Edge(W,P,-sx*sy,skip)})})}
// ---------- the roundabout ----------
function r3Round(W){const Q=RD_RB,b=W.at(Q.x,Q.y);b.at(Q.x,0,Q.y);b.c('#a8644c',{l:H3L.brick,ts:34}).cyl(0,0,0,Q.isl+8,Q.isl+7,1.6,44);b.c('#d9d5ca',{l:H3L.stone,ts:44}).lathe(0,0,[[Q.isl,1.4],[Q.isl,5],[Q.isl-4,5.2],[Q.isl-4.4,4]],44);b.c('#5aa04c',{l:H3L.grass||0,ts:40}).cyl(0,0,0,Q.isl-4,Q.isl-4,4.6,40);
 const F=['#f43f5e','#facc15','#f8fafc','#a855f7','#fb923c'];for(let i=0;i<34;i++){const a=i/34*Math.PI*2,r=Q.isl-10-(i%2)*4;b.c('#4c8b3f',{l:H3L.leaf,f:9}).ball(Math.cos(a)*r,5.4,Math.sin(a)*r,2.6,2.2,2.6,6,4);b.c(F[i%5],{f:12}).ball(Math.cos(a)*r,8,Math.sin(a)*r,2.1,1.8,2.1,6,4)}
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.3;h3Bush(b,Math.cos(a)*25,Math.sin(a)*25,8.5,i%2?'#3f7f36':'#4a8f3e')}
 // a stone column with a golden ball on top
 b.c('#cfc8ba',{l:H3L.stone,ts:40}).cb(0,3,0,22,5,22,'b').cb(0,8,0,17,3,17,'b').lathe(0,0,[[6.6,11],[5.6,14],[5,40],[6.6,43],[7.6,45],[0,45.6]],20);b.c('#e8b62c',{g:230,e:24}).ball(0,52,0,7,7,7,18,12);b.pop();
 // arrows on the island: this way round
 const c=h3Cell('rdround',128,48,(g,w,h)=>{g.fillStyle='#111827';g.fillRect(0,0,w,h);g.fillStyle='#ffffff';[16,52,88].forEach(x=>{g.beginPath();g.moveTo(x,8);g.lineTo(x+12,8);g.lineTo(x+26,24);g.lineTo(x+12,40);g.lineTo(x,40);g.lineTo(x+14,24);g.closePath();g.fill()})});
 Object.values(RD_X.find(I=>I.k=='round').arm).forEach(A=>{const[dx,dy]=RD_DIR[A.d];b.at(Q.x+dx*(Q.isl-5),0,Q.y+dy*(Q.isl-5),Math.atan2(dy,dx));b.c('#6b7280').cb(0,4,-9,1.4,9,1.4).cb(0,4,9,1.4,9,1.4);b.c('#ffffff',{l:c.l,e:20}).quad([1,9,13],[1,9,-13],[1,18.6,-13],[1,18.6,13],c.uv);b.c('#4b5563').quad([.6,9,-13],[.6,9,13],[.6,18.6,13],[.6,18.6,-13]);b.pop();
  // the little island that splits the street
  const q=rdAt(A.R,A.s+A.g*Q.r),z=A.g>0?q[2]:q[2]+Math.PI,s=W.at(q[0],q[1]);s.at(q[0],0,q[1],z);s.c('#d9d5ca',{l:H3L.stone,ts:44}).prism([[4,-6],[28,-2.5],[28,2.5],[4,6]],0,2.2);s.c('#facc15',{e:20}).cyl(25,2,0,1.2,1.2,11,7);s.pop()})}
// ---------- all of it ----------
function r3Build(W){H3.lights=[];const part=(n,f)=>{try{f()}catch(e){console.error('3D streets: '+n,e)}};
 part('lamps',()=>RD_LAMPS.forEach(l=>h3Lamp(W.at(l.x,l.y),l.x,l.y,l.a)));
 part('signs',()=>RD_SIGNS.forEach(S=>{const b=W.at(S.x,S.y);S.k=='name'?r3Name(b,S):r3Sign(b,S)}));
 part('lights',()=>{if(tlwOn())RD_X.forEach(I=>{if(I.k=='light')Object.values(I.arm).forEach(A=>r3Mast(W,I,A))})});
 part('curbs',()=>r3Curbs(W));part('roundabout',()=>r3Round(W));
 // the speed limit on the highways
 part('highway',()=>{if(typeof HWY!='undefined')HWY.forEach(H=>[[620,1],[H.L/2,1],[H.L-620,-1],[H.L/2+200,-1]].forEach(([s,d])=>{const p=hwAt(H,s,d*(HW_FULL+12));r3Sign(W.at(p[0],p[1]),{k:'speed',t:65,x:p[0],y:p[1],a:d>0?p[2]+Math.PI:p[2]})}))})}
