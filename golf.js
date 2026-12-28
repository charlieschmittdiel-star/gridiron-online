'use strict';
// Golf in the Neighborhood, part 1 of 4: the course, the clubs and how the ball flies.
//   golf.js    the 18 holes (built fresh for every city), the clubs, the ball's flight, bounce and roll
//   golf3d.js  drawing it: the ground, grass, trees, water, the golfer, the cart, the cameras
//   golfui.js  the swing pad (throw your mouse in a shape), the map, the club picker, the scorecard, the clubhouse
//   golfgo.js  the round itself: walking, driving the cart, scoring, tournaments, and the front door in town
// The course is its own place, like the inside of a house: you go in through the Golf Club door, and the town waits
// outside. Here everything is in metres: x is east, y is south, and height is up. The 3D side uses 14 units a metre, the
// same as the rest of the town (GLU). Load these after every other Neighborhood file.
{const add=[['Career','golf','Golf','A golf club in the Neighborhood of every city: 18 holes, carts, a full bag of clubs, and a swing you make by throwing your mouse in a shape.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const GLU=14,GLW=1300,GLH=1100,GLN=GLW+1,GLM=GLH+1,GL_YD=1.09361;
// ---------- the holes, drawn by hand ----------
// p: the line from the tee to the green. w: half the fairway's width. t: how high the tee sits. g: the green's size.
// fb: fairway bunkers [how far along (0-1), metres to the right, size]. gb: green bunkers [angle round the green (0 = behind,
// 180 = front), size]. si: how hard it is compared to the others (1 = hardest).
const GL_HOLES=[
 {n:'First Handshake',par:4,si:11,w:19,t:1.6,g:15,p:[[540,955],[522,780],[505,598]],fb:[[.62,25,7]],gb:[[118,6],[238,5]],d:'A wide, friendly start. Anything on the grass is a good drive.'},
 {n:'Elbow',par:4,si:5,w:17,t:1.2,g:14,p:[[500,540],[497,330],[395,205]],fb:[[.6,-24,7],[.66,-30,6],[.5,24,6]],gb:[[95,6],[200,5]],d:'Turns hard left. A draw follows the bend; cut the corner if you dare.'},
 {n:'The Drop',par:3,si:15,w:12,t:6.5,g:14,p:[[345,165],[188,120]],fb:[],gb:[[180,7],[262,6],[84,6]],d:'Downhill, with sand on three sides. Take one club less.'},
 {n:'Long Walk',par:5,si:3,w:18,t:2,g:15,p:[[130,75],[66,250],[88,430],[60,585]],fb:[[.42,24,7],[.45,-24,6],[.78,20,6]],gb:[[150,6],[40,6]],d:'Three good shots, with a creek waiting for the second one.'},
 {n:'Left Turn at the Oak',par:4,si:9,w:17,t:1.5,g:14,p:[[62,645],[70,845],[158,968]],fb:[[.58,25,7],[.5,-25,6]],gb:[[210,6],[330,5]],d:'Aim at the bunker straight ahead and draw it, or play short and safe.'},
 {n:'Skipping Stones',par:3,si:17,w:12,t:2.4,g:13,p:[[208,1012],[348,985]],fb:[],gb:[[20,6],[300,5]],d:'All carry, over the pond. The ducks have seen worse.'},
 {n:'Waterline',par:4,si:7,w:16,t:1.5,g:14,p:[[283,922],[292,725],[213,560]],fb:[[.55,-25,7]],gb:[[190,6],[80,5]],d:'Water to the right of the landing area. A draw stays dry.'},
 {n:'Go For It',par:4,si:13,w:17,t:3.2,g:14,p:[[188,502],[202,335],[288,245]],fb:[[.55,22,8],[.63,27,7],[.72,-20,6]],gb:[[178,7],[250,5]],d:'Short enough to reach with a big drive over the corner. Short enough to regret it.'},
 {n:'Homeward',par:5,si:1,w:17,t:2.2,g:15,p:[[340,328],[396,500],[376,680],[432,832]],fb:[[.4,24,7],[.7,-20,6]],gb:[[130,6],[235,6],[10,5]],d:'Long, bending both ways, with the pond on your right around the second bend.'},
 {n:'Range Ball',par:4,si:10,w:17,t:4.5,g:14,p:[[752,948],[772,780],[768,598]],fb:[[.58,24,7],[.64,-24,6]],gb:[[140,6],[262,5]],d:'From a high tee beside the driving range. Straight is good.'},
 {n:'The Question Mark',par:5,si:2,w:18,t:1.6,g:15,p:[[775,538],[802,345],[762,185],[868,88]],fb:[[.4,25,7],[.5,-24,7],[.76,-20,7]],gb:[[205,6],[85,6]],d:'Reachable in two if both of them are perfect. Curls right at the end.'},
 {n:'Over the Mirror',par:3,si:16,w:12,t:5,g:14,p:[[918,78],[1076,112]],fb:[],gb:[[40,6],[320,6]],d:'A high tee, a still pond, and nowhere to hide.'},
 {n:'Corner Pocket',par:4,si:8,w:17,t:1.4,g:14,p:[[1132,92],[1214,262],[1198,442]],fb:[[.5,-24,7],[.56,25,6]],gb:[[150,6],[280,6]],d:'Bends right. A little fade off the tee and you are looking at the flag.'},
 {n:'Big Shoulders',par:5,si:4,w:19,t:2,g:15,p:[[1232,500],[1226,720],[1192,900],[1158,985]],fb:[[.42,-26,7],[.47,25,7],[.75,22,6]],gb:[[185,7],[90,5]],d:'Wide and long. Let the driver eat.'},
 {n:'Short Story',par:3,si:18,w:12,t:2.6,g:12,p:[[1118,1030],[968,1010]],fb:[],gb:[[180,7],[110,6],[250,6]],d:'A short iron to a small green. The bunkers know your name.'},
 {n:'The Hinge',par:4,si:6,w:16,t:1.5,g:14,p:[[950,955],[986,762],[1096,592]],fb:[[.56,24,7],[.62,29,6]],gb:[[225,6],[60,5]],d:'Water left off the tee, then uphill to the right. Fade it.'},
 {n:'The Island',par:3,si:14,w:0,t:3,g:14,p:[[1092,522],[1020,402]],fb:[],gb:[],is:1,d:'You know the one. Middle of the green, thank you very much.'},
 {n:'Last Call',par:5,si:12,w:18,t:3,g:16,p:[[948,362],[902,540],[916,712],[842,872]],fb:[[.38,24,7],[.42,-25,6],[.72,-22,7]],gb:[[95,7],[215,6]],d:'Finish with the lake on your left and the clubhouse watching.'}];
// lakes: middle, size each way, how wobbly. A creek is a line with a width.
const GL_LAKES=[{c:[322,640],r:[27,46]},{c:[282,1002],r:[34,27]},{c:[998,96],r:[42,34]},{c:[1020,404],r:[56,46],is:16},{c:[925,832],r:[27,50]},{ln:[[-20,352],[58,330],[112,348],[142,392]],w:2.6}];
const GL_RANGE={x:650,y:884,a:-Math.PI/2,w:46,l:300,g:[[628,800],[668,742],[634,676],[662,604]]},GL_CLUB={x:650,y:985};
// ---------- small tools ----------
const glfRnd=s=>{let v=(s>>>0)%2147483647||1;return()=>(v=(v*16807)%2147483647)/2147483647};
const glfSm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const glfAng=a=>Math.atan2(Math.sin(a),Math.cos(a));
const glfYd=m=>Math.round(m*GL_YD);
const glfHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
// soft hills: random numbers on a grid, joined smoothly
function glfNoise(seed){const r=glfRnd(seed),P=[];for(let i=0;i<4096;i++)P.push(r());return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10),q=(a,b)=>P[((a&63)+(b&63)*64)];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v-.5}}
// a line of points, with its corners rounded off, a point every few metres: [x, y, metres so far]
function glfLine(p,step,rad){rad=rad||70;const o=[];for(let i=0;i<p.length;i++){if(!i||i==p.length-1){o.push(p[i]);continue}const a=p[i-1],b=p[i],c=p[i+1],l0=Math.hypot(a[0]-b[0],a[1]-b[1]),l1=Math.hypot(c[0]-b[0],c[1]-b[1]),k0=Math.min(rad,l0*.48)/l0,k1=Math.min(rad,l1*.48)/l1,A=[b[0]+(a[0]-b[0])*k0,b[1]+(a[1]-b[1])*k0],C=[b[0]+(c[0]-b[0])*k1,b[1]+(c[1]-b[1])*k1];for(let j=0;j<=10;j++){const t=j/10,u=1-t;o.push([u*u*A[0]+2*u*t*b[0]+t*t*C[0],u*u*A[1]+2*u*t*b[1]+t*t*C[1]])}}
 const L=[0];for(let i=1;i<o.length;i++)L.push(L[i-1]+Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]));const T=L[L.length-1],n=Math.max(1,Math.round(T/step)),R=[];let k=0;for(let i=0;i<=n;i++){const s=T*i/n;while(k<L.length-2&&L[k+1]<s)k++;const t=(s-L[k])/((L[k+1]-L[k])||1);R.push([o[k][0]+(o[k+1][0]-o[k][0])*t,o[k][1]+(o[k+1][1]-o[k][1])*t,s])}return R}
// where you are along a hole's line: metres from the tee, metres to the right, and which way it points there
function glfAlong(H,x,y){let b=1e9,s=0,o=0,a=0;const L=H.ln;for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,t=clamp(((x-p[0])*dx+(y-p[1])*dy)/(l*l),0,1),ex=x-p[0]-dx*t,ey=y-p[1]-dy*t,d=Math.hypot(ex,ey);if(d<b){b=d;s=p[2]+l*t;o=(-ex*dy+ey*dx)/l;a=Math.atan2(dy,dx)}}return{s,o,d:b,a}}
function glfAt(H,s,o){const L=H.ln;s=clamp(s,0,H.len);let i=Math.min(L.length-2,Math.floor(s/H.len*(L.length-1)));while(i>0&&L[i][2]>s)i--;while(i<L.length-2&&L[i+1][2]<s)i++;const p=L[i],q=L[i+1],l=q[2]-p[2]||1,t=(s-p[2])/l,a=Math.atan2(q[1]-p[1],q[0]-p[0]);return[p[0]+(q[0]-p[0])*t-Math.sin(a)*(o||0),p[1]+(q[1]-p[1])*t+Math.cos(a)*(o||0),a]}
// ---------- building a course ----------
// Every city has the same 18 holes laid out its own way: some are mirrored, and the hills, trees, greens and bunkers differ.
// Surfaces are kept as "how far to the edge" maps (one number a square metre, inside is negative), so edges stay smooth.
const GL_CL={green:{n:'parkland',fw:['#4f9a3a','#5aa744'],ro:'#3f7f33',dr:'#356b2d',gr:['#5cb04a','#66ba53'],sa:'#ecdcb0',tr:['oak','oak','pine'],den:1,hill:1,wa:'#2f7fa8'},
 pine:{n:'forest',fw:['#47913b','#529c45'],ro:'#386f30',dr:'#2e5b2a',gr:['#57aa4a','#61b453'],sa:'#e6dabb',tr:['pine','pine','oak'],den:1.35,hill:1.35,wa:'#2b6f8f'},
 gold:{n:'coast',fw:['#66a03c','#71ab46'],ro:'#8c9440',dr:'#a39a4a',gr:['#62b04a','#6dba54'],sa:'#f0dfb4',tr:['oak','pine','palm'],den:.7,hill:1.2,wa:'#2a86b4'},
 dry:{n:'prairie',fw:['#5f9a3c','#69a445'],ro:'#7d8a3e',dr:'#978f49',gr:['#5cab48','#66b451'],sa:'#ecd9a8',tr:['oak','oak','street'],den:.55,hill:.7,wa:'#33809f'},
 desert:{n:'desert',fw:['#4f9c3e','#5aa748'],ro:'#6f8a3f',dr:'#c9a26a',gr:['#58ad49','#63b753'],sa:'#f3e6c6',tr:['cactus','cactus','palm'],den:.5,hill:1.1,wa:'#2b8fae',waste:1},
 snow:{n:'mountain',fw:['#4b933d','#569e47'],ro:'#5d8a4c',dr:'#d5dfe4',gr:['#57a94a','#61b353'],sa:'#e9e0c8',tr:['snow','snow','pine'],den:1.2,hill:1.5,wa:'#3f7f9f'},
 tropic:{n:'island',fw:['#42a03c','#4dab46'],ro:'#3a8a36',dr:'#327a32',gr:['#4fb24a','#59bc53'],sa:'#faefcf',tr:['palm','palm','oak'],den:.8,hill:.7,wa:'#1ba3b8'}};
const glfCity=()=>{const c=typeof GC_CT!='undefined'&&GC_CT&&typeof CT!='undefined',n=c?CT.n:'Gridiron City',cl=c&&CT.P&&GL_CL[CT.P.cl]?CT.P.cl:'green';return{n,cl,seed:glfHash('golf '+n)%2147483000+1,key:n}};
let GLC=null;
// how far to the edge of a round, wobbly shape
const glfBlob=(x,y,B)=>{const c=Math.cos(B.a),s=Math.sin(B.a),u=((x-B.x)*c+(y-B.y)*s)/B.rx,v=(-(x-B.x)*s+(y-B.y)*c)/B.ry,q=Math.hypot(u,v),t=Math.atan2(v,u),R=1+B.w2*Math.cos(2*t+B.f2)+B.w3*Math.cos(3*t+B.f3),L=Math.hypot(u*B.rx,v*B.ry)/(q||1);return q<1e-6?-Math.min(B.rx,B.ry):(q-R)*L};
function glfBuild(city){city=city||glfCity();const K=GL_CL[city.cl],r=glfRnd(city.seed),mir=r()<.5?1:0,mx=x=>mir?GLW-x:x,sd=mir?-1:1,C={city,K,cl:city.cl,n:`${city.n} Golf Club`,mir,H:[],lakes:[],bk:[],tee:[],trees:[],path:[]};
 const N=GLN*GLM,h=C.h=new Float32Array(N),F=C.F=new Uint8Array(N).fill(255),G=C.G=new Uint8Array(N).fill(255),S=C.S=new Uint8Array(N).fill(255),W=C.W=new Uint8Array(N).fill(255),P=C.P=new Uint8Array(N).fill(255),T=C.T=new Uint8Array(N).fill(255);C.M=new Uint8Array(N).fill(128);
 const enc=d=>d<=-15.9?0:d>=15.9?255:(128.5+d*8)|0;
 const put=(M,x0,y0,x1,y1,f)=>{x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(GLW,Math.ceil(x1));y1=Math.min(GLH,Math.ceil(y1));for(let y=y0;y<=y1;y++)for(let x=x0,i=y*GLN+x0;x<=x1;x++,i++){const v=enc(f(x,y));if(v<M[i])M[i]=v}};
 const seg=(M,a,b,w0,w1,sp)=>{const m=Math.max(w0,w1)+16,m2=m*m,ax=a[0],ay=a[1],dx=b[0]-ax,dy=b[1]-ay,l2=dx*dx+dy*dy||1,ln=Math.sqrt(l2),dw=w1-w0,x0=Math.max(0,Math.floor(Math.min(ax,b[0])-m)),x1=Math.min(GLW,Math.ceil(Math.max(ax,b[0])+m)),y0=Math.max(0,Math.floor(Math.min(ay,b[1])-m)),y1=Math.min(GLH,Math.ceil(Math.max(ay,b[1])+m));
  for(let y=y0;y<=y1;y++)for(let x=x0,i=y*GLN+x0;x<=x1;x++,i++){let t=((x-ax)*dx+(y-ay)*dy)/l2;t=t<0?0:t>1?1:t;const ex=x-ax-dx*t,ey=y-ay-dy*t,q=ex*ex+ey*ey;if(q>m2)continue;const d=Math.sqrt(q)-w0-dw*t;if(d>=15.9)continue;const v=d<=-15.9?0:(128.5+d*8)|0;if(v<M[i]){M[i]=v;if(sp)sp[i]=128+Math.sin((ey*dx-ex*dy)/ln*.7)*110}}};
 // the holes
 GL_HOLES.forEach((D,i)=>{const p=D.p.map(q=>[mx(q[0])+(r()-.5)*5,q[1]+(r()-.5)*5]),ln=glfLine(p,4),len=ln[ln.length-1][2],H={i,n:D.n,par:D.par,si:D.si,d:mir?D.d.replace(/\b(left|right|draw|fade)\b/gi,w=>({left:'right',right:'left',draw:'fade',fade:'draw',Left:'Right',Right:'Left'})[w]||w):D.d,nm:0,ln,len,D};if(mir&&D.n=='Left Turn at the Oak')H.n='Right Turn at the Oak';
  const a0=Math.atan2(ln[3][1]-ln[0][1],ln[3][0]-ln[0][0]),e=ln[ln.length-1],a1=Math.atan2(e[1]-ln[ln.length-4][1],e[0]-ln[ln.length-4][0]);H.a0=a0;H.a1=a1;
  H.tees=[0,D.par==3?15:18,D.par==3?30:40].map(b=>{const c=Math.cos(a0),s=Math.sin(a0);return{x:ln[0][0]+c*b,y:ln[0][1]+s*b,a:a0}});
  const R=D.g*(.96+r()*.12);H.gr={x:e[0],y:e[1],a:a1+(r()-.5)*.8,rx:R*(D.is?1:1.02+r()*.24),ry:R*(D.is?1:.86+r()*.12),w2:.03+r()*.05,w3:.02+r()*.05,f2:r()*6.28,f3:r()*6.28};H.g=[e[0],e[1]];C.H.push(H)});
 // water first: it decides how low the ground is
 const n1=glfNoise(city.seed+11),n2=glfNoise(city.seed+29),n3=glfNoise(city.seed+47),hill=K.hill,base=(x,y)=>(n1(x/250,y/250)*11+n2(x/105+9,y/105)*4)*hill+n3(x/38,y/38)*.8+12;
 GL_LAKES.forEach(D=>{const B={is:D.is};if(D.ln){B.ln=glfLine(D.ln.map(q=>[mx(q[0]),q[1]]),6,30);B.w=D.w;const m=B.ln[(B.ln.length/2)|0];B.x=m[0];B.y=m[1];let lo=1e9;B.ln.forEach(q=>lo=Math.min(lo,base(q[0],q[1])));B.lv=lo-.5;B.f=(x,y)=>{let b=1e9;const L=B.ln;for(let i=0;i<L.length-1;i++){const p=L[i],q=L[i+1],dx=q[0]-p[0],dy=q[1]-p[1],t=clamp(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1),0,1);b=Math.min(b,Math.hypot(x-p[0]-dx*t,y-p[1]-dy*t))}return b-B.w*(1+.25*Math.sin(x*.11+y*.07))};const xs=B.ln.map(q=>q[0]),ys=B.ln.map(q=>q[1]);B.bb=[Math.min(...xs)-46,Math.min(...ys)-46,Math.max(...xs)+46,Math.max(...ys)+46]}
  else{Object.assign(B,{x:mx(D.c[0]),y:D.c[1],a:0,rx:D.r[0],ry:D.r[1],w2:.04+r()*.05,w3:.04+r()*.05,f2:r()*6.28,f3:r()*6.28});let s=0;for(let i=0;i<12;i++)s+=base(B.x+Math.cos(i)*B.rx,B.y+Math.sin(i)*B.ry);B.lv=s/12-1.4;
   if(D.is){const g=C.H[16].gr,to=C.H[17].tees[0],a=Math.atan2(to.y-g.y,to.x-g.x),A=[g.x,g.y],Z=[g.x+Math.cos(a)*90,g.y+Math.sin(a)*90];B.isl=[A,Z];B.f=(x,y)=>{const u=clamp(((x-A[0])*(Z[0]-A[0])+(y-A[1])*(Z[1]-A[1]))/8100,0,1),br=Math.hypot(x-A[0]-(Z[0]-A[0])*u,y-A[1]-(Z[1]-A[1])*u)-2.4;return Math.max(glfBlob(x,y,B),-Math.min(Math.hypot(x-g.x,y-g.y)-g.rx-4.2+.7*Math.sin(Math.atan2(y-g.y,x-g.x)*5),br))}}else B.f=(x,y)=>glfBlob(x,y,B);
   const m=Math.max(B.rx,B.ry)*1.2+46;B.bb=[B.x-m,B.y-m,B.x+m,B.y+m]}
  C.lakes.push(B)});
 // (worked out every 5 metres, and drawn smoothly in between)
 {const Q=5,nx=GLW/Q+4,ny=GLH/Q+4,g=new Float32Array(nx*ny),R=new Float32Array(GLN*ny),w=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[j*nx+i]=base((i-1)*Q,(j-1)*Q);for(let k=0;k<Q;k++){const t=k/Q,u=t*t,v=u*t;w.push([(-t+2*u-v)/2,(2-5*u+3*v)/2,(t+4*u-3*v)/2,(v-u)/2])}
  for(let j=0;j<ny;j++)for(let x=0;x<GLN;x++){const i=(x/Q|0)+j*nx,c=w[x%Q];R[j*GLN+x]=g[i]*c[0]+g[i+1]*c[1]+g[i+2]*c[2]+g[i+3]*c[3]}
  for(let y=0,i=0;y<GLM;y++){const k=(y/Q|0)*GLN,c=w[y%Q];for(let x=0;x<GLN;x++,i++)h[i]=R[k+x]*c[0]+R[k+GLN+x]*c[1]+R[k+2*GLN+x]*c[2]+R[k+3*GLN+x]*c[3]}}
 const near=(b,f)=>{for(let y=Math.max(0,b[1]|0);y<=Math.min(GLH,b[3]);y++)for(let x=Math.max(0,b[0]|0);x<=Math.min(GLW,b[2]);x++)f(x,y,y*GLN+x)};
 C.lakes.forEach((B,k)=>near(B.bb,(x,y,i)=>{const d=B.f(x,y),v=enc(d);if(v<W[i])W[i]=v;const L=B.lv;if(d<0)h[i]=L-Math.min(2.4,.2-d*.45);else{const R=B.ln?22:32,t=glfSm(d/R);if(d<R)h[i]=(L+.25+d*.07)*(1-t)+h[i]*t}}));
 const H0=(x,y)=>glfHt(C,x,y);
 // tees, then greens: flat places with soft shoulders
 const pad=(cx,cy,R,fall,fn)=>near([cx-R-fall,cy-R-fall,cx+R+fall,cy+R+fall],(x,y,i)=>{const d=fn.d(x,y);if(d>fall)return;const k=1-glfSm(d/fall);h[i]=h[i]*(1-k)+fn.h(x,y)*k});
 C.H.forEach(H=>{const D=H.D,t=H.tees[0],c=Math.cos(t.a),s=Math.sin(t.a),top=H0(t.x,t.y)+D.t,B=D.par==3?[0,15,30]:[0,18,40],L=B[2],b=[top,top-Math.min(.7,D.t*.3),top-Math.min(1.6,D.t*.55)],u=(x,y)=>(x-t.x)*c+(y-t.y)*s,v=(x,y)=>-(x-t.x)*s+(y-t.y)*c;
  pad(t.x+c*L/2,t.y+s*L/2,L/2+8,26,{d:(x,y)=>Math.max(0,Math.hypot(Math.max(0,Math.abs(u(x,y)-L/2)-L/2-7),Math.max(0,Math.abs(v(x,y))-6))),h:(x,y)=>{const q=u(x,y);return b[0]+(b[1]-b[0])*glfSm((q-6)/(B[1]-11))+(b[2]-b[1])*glfSm((q-B[1]-5)/(B[2]-B[1]-10))}});
  H.tees.forEach((q,j)=>{const hx=j?4:5,hy=4,cc=Math.cos(q.a),ss=Math.sin(q.a);put(T,q.x-24,q.y-24,q.x+24,q.y+24,(x,y)=>{const a=Math.abs((x-q.x)*cc+(y-q.y)*ss)-hx+1.2,b=Math.abs(-(x-q.x)*ss+(y-q.y)*cc)-hy+1.2;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-1.2})})});
 C.H.forEach(H=>{const g=H.gr,D=H.D,lk=D.is&&C.lakes.find(l=>l.is),z=lk?lk.lv+1.5:H0(g.x,g.y)+.7+r()*.8,ti=.008+r()*.009,ta=H.a1+(r()-.5)*1.5,bx=[0,1,2].map(()=>{const a=r()*6.28,q=g.ry*(.25+.45*r());return[g.x+Math.cos(a)*q,g.y+Math.sin(a)*q,(r()<.5?-1:1)*(.055+.07*r()),4.5+3*r()]});H.z=z;
  pad(g.x,g.y,Math.max(g.rx,g.ry)+4,D.is?3:17,{d:(x,y)=>Math.max(0,glfBlob(x,y,g)-(D.is?2.2:3)),h:(x,y)=>{let q=z+((x-g.x)*Math.cos(ta)+(y-g.y)*Math.sin(ta))*ti;bx.forEach(b=>{const d2=((x-b[0])**2+(y-b[1])**2)/(b[3]*b[3]);q+=b[2]*Math.exp(-d2)});return q}});
  put(G,g.x-46,g.y-46,g.x+46,g.y+46,(x,y)=>glfBlob(x,y,g));if(!D.is)put(F,g.x-52,g.y-52,g.x+52,g.y+52,(x,y)=>glfBlob(x,y,g)-3.2);else put(F,g.x-52,g.y-52,g.x+52,g.y+52,(x,y)=>glfBlob(x,y,g)-1.6)});
 // fairways
 C.H.forEach(H=>{const D=H.D,L=H.ln,f0=D.par==3?H.len-H.gr.rx-26:Math.min(70,H.len*.2),f1=H.len-4,q=r()*6,w=s=>D.w*(1+.13*Math.sin(s*.021+q)+.09*Math.sin(s*.043+q*2))*(D.par==3?.75:1)*clamp((s-f0)/26+.5,.4,1)*(s>H.len-60?1-.25*clamp((s-H.len+60)/40,0,1):1);H.f0=f0;if(D.is)return;for(let i=0;i<L.length-2;i+=2){if(L[i][2]<f0||L[i][2]>f1)continue;seg(F,L[i],L[i+2],w(L[i][2]),w(L[i+2][2]),C.M)}});
 // bunkers: two or three circles run together
 const bun=(x,y,z,a)=>{const c=[[0,0,z*.72],[.62*z,(r()-.5)*z*.4,z*(.46+r()*.16)],[-.62*z,(r()-.5)*z*.4,z*(.44+r()*.16)]].map(q=>[x+Math.cos(a)*q[0]-Math.sin(a)*q[1],y+Math.sin(a)*q[0]+Math.cos(a)*q[1],q[2]]);const f=(X,Y)=>{let s=0;c.forEach(q=>s+=Math.exp(-(Math.hypot(X-q[0],Y-q[1])-q[2])*1.1));return-Math.log(s)/1.1};
  // none in the water, on a green, or on a tee
  for(const q of c)for(const o of[[0,0],[q[2],0],[-q[2],0],[0,q[2]],[0,-q[2]]]){const X=q[0]+o[0],Y=q[1]+o[1];if(glfD(C,W,X,Y)<4||glfD(C,G,X,Y)<1.2||glfD(C,T,X,Y)<5||X<24||Y<24||X>GLW-24||Y>GLH-24)return 0}
  const o=H0(x,y);near([x-z*1.6-5,y-z*1.6-5,x+z*1.6+5,y+z*1.6+5],(X,Y,i)=>{const d=f(X,Y);if(d<0)h[i]-=Math.min(1.05,-d*.42)*(z<6?.85:1);else if(d<4)h[i]+=.24*(1-d/4)*(1-d/4)});put(S,x-z*1.6-17,y-z*1.6-17,x+z*1.6+17,y+z*1.6+17,f);C.bk.push([x,y,z]);return 1};
 C.H.forEach(H=>{const D=H.D;D.fb.forEach(b=>{const s=H.len*b[0],q=glfAt(H,s,b[1]*sd*(1+(r()-.5)*.1));bun(q[0],q[1],b[2]*(.92+r()*.2),q[2]+(r()-.5)*.6)});D.gb.forEach(b=>{for(let t=0;t<8;t++){const a=H.a1+b[0]*sd*Math.PI/180+(r()-.5)*.15,q=Math.max(H.gr.rx,H.gr.ry)+b[1]*1.02+t*1.1;if(bun(H.g[0]+Math.cos(a)*q,H.g[1]+Math.sin(a)*q,b[1]*(.95+r()*.16),a+Math.PI/2))break}})});
 // cart paths: up one side of every hole, then across to the next tee
 const PA=C.pa=[],side=H=>{let b=-1e9,k=1;[1,-1].forEach(q=>{let v=0;for(let s=20;s<H.len;s+=16){const p=glfAt(H,s,q*31);v+=Math.min(12,glfD(C,W,p[0],p[1]))+Math.min(6,glfD(C,S,p[0],p[1]));if(p[0]<14||p[0]>GLW-14||p[1]<14||p[1]>GLH-14)v-=60}if(v>b){b=v;k=q}});return k};
 const club=[mx(GL_CLUB.x),GL_CLUB.y-22];C.club={x:mx(GL_CLUB.x),y:GL_CLUB.y};C.range={x:mx(GL_RANGE.x),y:GL_RANGE.y,a:GL_RANGE.a,w:GL_RANGE.w,l:GL_RANGE.l,g:GL_RANGE.g.map(q=>[mx(q[0]),q[1]])};
 C.H.forEach((H,i)=>{const k=H.side=side(H),A=[],o=26+(H.D.w>17?3:0);for(let s=-4;s<H.len-14;s+=22){let q=s<0?[H.tees[0].x-Math.sin(H.a0)*k*11-Math.cos(H.a0)*4,H.tees[0].y+Math.cos(H.a0)*k*11-Math.sin(H.a0)*4]:glfAt(H,s,k*(s<44?11+(o-11)*glfSm(s/44):o));
   // step round the sand and the water
   if(s>0)for(let t=0;t<14&&(glfD(C,S,q[0],q[1])<4||glfD(C,W,q[0],q[1])<4);t++)q=glfAt(H,s,k*(o+t*2.2));A.push([clamp(q[0],8,GLW-8),clamp(q[1],8,GLH-8)])}
  const g=glfAt(H,H.len,k*(Math.max(H.gr.rx,H.gr.ry)+13));if(!H.D.is)A.push([g[0],g[1]]);H.pe=A[A.length-1];H.ps=A[0];H.pa=glfLine(A,5,14);PA.push(H.pa)});
 const link=(a,b)=>PA.push(glfLine([a,b],5,14));C.H.forEach((H,i)=>{const nx=C.H[i+1];if(i==8||i==17)link(H.pe,club);else if(H.D.is){const g=H.gr,t=nx.ps;PA.push(glfLine([[g.x+Math.cos(Math.atan2(t[1]-g.y,t[0]-g.x))*(g.rx+3.4),g.y+Math.sin(Math.atan2(t[1]-g.y,t[0]-g.x))*(g.rx+3.4)],t],5,14));H.pe=t;link(H.pa[H.pa.length-1],t)}else if(nx)link(H.pe,nx.ps)});link(club,C.H[0].ps);link(club,C.H[9].ps);link(club,[C.range.x+(mir?1:-1)*20,C.range.y+9]);
 PA.forEach(L=>{for(let i=0;i<L.length-1;i++)seg(P,L[i],L[i+1],1.45,1.45)});
 // the yard round the clubhouse, and the range's hitting mats
 put(P,C.club.x-44,C.club.y-34,C.club.x+44,C.club.y+34,(x,y)=>{const a=Math.abs(x-C.club.x)-24,b=Math.abs(y-C.club.y+8)-15;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-3});
 pad(C.club.x,C.club.y,34,20,{d:(x,y)=>Math.max(0,Math.hypot(Math.max(0,Math.abs(x-C.club.x)-28),Math.max(0,Math.abs(y-C.club.y)-22))),h:()=>C.club.z=C.club.z||H0(C.club.x,C.club.y)+.4});
 {const R=C.range;R.z=H0(R.x,R.y)+1;pad(R.x,R.y,24,14,{d:(x,y)=>Math.max(0,Math.hypot(Math.max(0,Math.abs(x-R.x)-22),Math.max(0,Math.abs(y-R.y)-4))),h:()=>R.z});put(T,R.x-38,R.y-20,R.x+38,R.y+20,(x,y)=>{const a=Math.abs(x-R.x)-21,b=Math.abs(y-R.y)-3;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-.6});
  put(F,R.x-66,R.y-R.l-20,R.x+66,R.y,(x,y)=>{const a=Math.abs(x-R.x)-R.w+10,b=Math.abs(y-(R.y-R.l/2-8))-R.l/2+10;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-10});R.gr=R.g.map((q,i)=>({x:q[0],y:q[1],a:0,rx:9+i*1.4,ry:8+i,w2:.04,w3:.03,f2:i,f3:i*2}));R.gr.forEach(g=>put(G,g.x-32,g.y-32,g.x+32,g.y+32,(x,y)=>glfBlob(x,y,g)))}
 // paths bridge the water; then the last word on what is wet and what is dry
 for(let i=0;i<N;i++){if(P[i]<148&&W[i]<172)W[i]=Math.max(W[i],Math.min(255,128+(148-P[i])));if(G[i]<140)S[i]=Math.max(S[i],136);if(S[i]<128&&P[i]<132)P[i]=132}
 C.lakes.forEach(B=>near(B.bb,(x,y,i)=>{if(W[i]<255&&B.f(x,y)<30){if(W[i]<124)h[i]=Math.min(h[i],B.lv-.2);else if(B.f(x,y)<6)h[i]=Math.max(h[i],B.lv+(W[i]>=128?.22:-.02))}}));
 // smooth the ground once, so nothing has a hard crease (greens and bunker lips keep their shape)
 {const o=h.slice();for(let y=1;y<GLH;y++)for(let x=1;x<GLW;x++){const i=y*GLN+x;if(W[i]<150)continue;h[i]=o[i]*.5+(o[i-1]+o[i+1]+o[i-GLN]+o[i+GLN])*.125}}
 // which way every square metre slopes
 const gx=C.gx=new Float32Array(N),gy=C.gy=new Float32Array(N);for(let y=0,i=0;y<GLM;y++)for(let x=0;x<GLN;x++,i++){gx[i]=(h[y*GLN+Math.min(GLW,x+1)]-h[y*GLN+Math.max(0,x-1)])/2;gy[i]=(h[Math.min(GLH,y+1)*GLN+x]-h[Math.max(0,y-1)*GLN+x])/2}
 glfPlant(C,r);
 // four places for the flag on every green
 C.H.forEach(H=>{H.pins=[];for(let t=0;t<400&&H.pins.length<4;t++){const a=r()*6.28,q=Math.sqrt(r())*H.gr.ry*.72,x=H.g[0]+Math.cos(a)*q,y=H.g[1]+Math.sin(a)*q;if(glfD(C,G,x,y)>-(t<200?4:3))continue;let m=0;for(let j=0;j<8;j++)m=Math.max(m,Math.hypot(...glfGr(C,x+Math.cos(j)*1.6,y+Math.sin(j)*1.6)));if(m>(t<200?.03:.045)||H.pins.some(p=>Math.hypot(p[0]-x,p[1]-y)<(t<200?6:3)))continue;H.pins.push([x,y])}if(!H.pins.length)H.pins.push([H.g[0],H.g[1]]);H.pin=H.pins[0];H.yd=glfYd(H.len)});
 C.par=C.H.reduce((a,H)=>a+H.par,0);C.yd=C.H.reduce((a,H)=>a+H.yd,0);C.OB=[14,14,GLW-14,GLH-14];return C}
// trees: thick between the holes, none where you're meant to hit. [x, y, size, kind, height to the leaves, trunk]
function glfPlant(C,r){const K=C.K,n=glfNoise(C.city.seed+77),T=C.trees,G=C.tg=new Map(),st=10.5,rg=C.range;C.H.forEach(H=>{const X=H.ln.map(q=>q[0]),Y=H.ln.map(q=>q[1]);H.bb=[Math.min(...X)-60,Math.min(...Y)-60,Math.max(...X)+60,Math.max(...Y)+60]});for(let y=6;y<GLH-4;y+=st)for(let x=6;x<GLW-4;x+=st){const X=x+(r()-.5)*st*.95,Y=y+(r()-.5)*st*.95;let d=1e9,edge=Math.min(X,Y,GLW-X,GLH-Y);
   for(const H of C.H){const q=H.gr,bb=H.bb;if(X<bb[0]||Y<bb[1]||X>bb[2]||Y>bb[3])continue;if(Math.abs(X-H.g[0])<60&&Math.abs(Y-H.g[1])<60)d=Math.min(d,glfBlob(X,Y,q)+8);const L=H.ln;for(let i=0;i<L.length-1;i+=4){const e=Math.hypot(X-L[i][0],Y-L[i][1]);if(e<90)d=Math.min(d,e-Math.max(H.D.w,L[i][2]<90?9:14)+(e<40?0:0))}}
   const de=n(X/60,Y/60)+.5,room=11+de*9;if(d<room)continue;if(Math.abs(X-rg.x)<rg.w+9&&Y>rg.y-rg.l-24&&Y<rg.y+20)continue;if(Math.hypot(X-C.club.x,(Y-C.club.y)*1.2)<58)continue;if(glfD(C,C.W,X,Y)<4||glfD(C,C.P,X,Y)<3.4||glfD(C,C.S,X,Y)<4||glfD(C,C.T,X,Y)<9)continue;
   const p=(edge<26?.8:.18+.62*glfSm((de-.3)*2.2)*glfSm((d-room)/16+.35))*K.den;if(r()>p)continue;
   let k=K.tr[(r()*3)|0];if(k=='palm'&&C.cl=='desert'&&glfD(C,C.W,X,Y)>15)k='cactus';const s=k=='pine'||k=='snow'?3.1+r()*1.9:k=='palm'?2+r()*.7:k=='cactus'?1.1+r()*.8:2.5+r()*1.7,z=glfHt(C,X,Y);T.push([X,Y,s,k,z])}
 T.forEach((t,i)=>{const k=((t[0]/16)|0)+((t[1]/16)|0)*100;(G.get(k)||G.set(k,[]).get(k)).push(i)})}
// what each kind of tree is made of, for the ball: trunk width, where the leaves start and stop, how wide (all times its size)
const GL_TREE={oak:[.14,1.35,3.4,1.12],street:[.14,1.35,3.4,1.12],pine:[.13,.35,3.7,.82],snow:[.13,.35,3.7,.82],palm:[.15,3.7,4.7,1.5],cactus:[.34,0,0,0]};
// ---------- asking the course things ----------
const glfD=(C,M,x,y)=>{if(x<0||y<0||x>=GLW||y>=GLH)return 16;const i=x|0,j=y|0,f=x-i,g=y-j,k=j*GLN+i;return((M[k]*(1-f)+M[k+1]*f)*(1-g)+(M[k+GLN]*(1-f)+M[k+GLN+1]*f)*g-128)/8};
const glfHt=(C,x,y)=>{x=x<0?0:x>GLW-.001?GLW-.001:x;y=y<0?0:y>GLH-.001?GLH-.001:y;const h=C.h,i=x|0,j=y|0,f=x-i,g=y-j,k=j*GLN+i;return(h[k]*(1-f)+h[k+1]*f)*(1-g)+(h[k+GLN]*(1-f)+h[k+GLN+1]*f)*g};
const glfGr=(C,x,y)=>{x=x<0?0:x>GLW-.001?GLW-.001:x;y=y<0?0:y>GLH-.001?GLH-.001:y;const i=x|0,j=y|0,f=x-i,g=y-j,k=j*GLN+i,L=M=>(M[k]*(1-f)+M[k+1]*f)*(1-g)+(M[k+GLN]*(1-f)+M[k+GLN+1]*f)*g;return[L(C.gx),L(C.gy)]};
const glfLvl=(C,x,y)=>{let b=null,d=1e9;for(const l of C.lakes){if(x<l.bb[0]||y<l.bb[1]||x>l.bb[2]||y>l.bb[3])continue;const q=l.f(x,y);if(q<d){d=q;b=l}}return b?b.lv:-1e9};
const glfOut=(C,x,y)=>x<C.OB[0]||y<C.OB[1]||x>C.OB[2]||y>C.OB[3];
// what is under this spot: green, sand, water, tee, path, fairway, rough (the first cut), deep or out
function glfSurf(C,x,y){if(glfOut(C,x,y))return'out';if(glfD(C,C.W,x,y)<0)return'water';if(glfD(C,C.G,x,y)<0)return'green';if(glfD(C,C.S,x,y)<0)return'sand';if(glfD(C,C.T,x,y)<0)return'tee';if(glfD(C,C.P,x,y)<0)return'path';const f=glfD(C,C.F,x,y);return f<0?'fairway':f<9?'rough':'deep'}
const GL_SURF={green:'Green',sand:'Bunker',water:'Water',tee:'Tee',path:'Cart path',fairway:'Fairway',rough:'Rough',deep:'Deep rough',out:'Out of bounds'};
// trees near a spot
function glfTrees(C,x,y,rad,f){const a=((x-rad)/16)|0,b=((x+rad)/16)|0,c=((y-rad)/16)|0,d=((y+rad)/16)|0;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const L=C.tg.get(i+j*100);if(L)for(const t of L)if(f(C.trees[t],t))return true}return false}
// ---------- the bag ----------
// key, name, what's stamped on it, kind, how far it carries (yards), launch angle, backspin (turns a minute), length (metres)
const GL_CLUBS=[['dr','Driver','D','wood',262,12.5,2550,1.14],['w3','3 wood','3W','wood',238,12.5,3350,1.08],['w5','5 wood','5W','wood',221,14,3950,1.05],['h4','4 hybrid','4H','wood',206,15,4350,1.01],['i5','5 iron','5i','iron',190,15.5,5000,.97],['i6','6 iron','6i','iron',178,17,5700,.955],['i7','7 iron','7i','iron',165,19,6500,.94],['i8','8 iron','8i','iron',152,21.5,7300,.93],['i9','9 iron','9i','iron',139,24.5,8000,.915],['pw','Pitching wedge','PW','wedge',126,27.5,8700,.905],['gw','Gap wedge','GW','wedge',111,30,9200,.9],['sw','Sand wedge','SW','wedge',95,33,9600,.895],['lw','Lob wedge','LW','wedge',78,37,9800,.89],['pt','Putter','P','putter',0,2,0,.87]]
 .map((c,i)=>({i,k:c[0],n:c[1],s:c[2],t:c[3],yd:c[4],la:c[5],sp:c[6],len:c[7]}));
const glfClub=k=>GL_CLUBS.find(c=>c.k==k)||GL_CLUBS[0];
// ---------- kinds of shot: each is a shape you throw with the mouse (golfui.js draws and reads them) ----------
// v: ball speed, la: launch angle (added, or lx: times), sp: backspin, ax: which way it curves (degrees; plus is left),
// tol: how strict the swing is, on: which clubs or places
const GL_SHOT={
 straight:{n:'Straight',v:1,la:0,sp:1,ax:0,d:'Straight down, straight up. Boring golf wins money.'},
 draw:{n:'Draw',v:1.01,la:-.5,sp:.94,ax:11,d:'Curves left, and rolls a little more.'},
 fade:{n:'Fade',v:.99,la:.8,sp:1.06,ax:-11,d:'Curves right, and lands softer.'},
 high:{n:'High',v:.955,la:7,sp:1.16,ax:0,d:'Way up, over the trees, and stops where it lands.'},
 punch:{n:'Punch',v:.93,lx:.58,la:0,sp:.6,ax:0,d:'Low, under the branches and the wind. Runs a long way.'},
 spin:{n:'Backspin',v:.995,la:.5,sp:1.9,ax:0,d:'Bites, then zips back.',no:'wood'},
 power:{n:'Power',v:1.05,la:.5,sp:.97,ax:0,tol:.8,d:'About 8 yards a zig. Hard to hit clean.'},
 chip:{n:'Chip',v:.5,lx:.62,la:0,sp:.45,ax:0,d:'Lands early and rolls like a putt.',only:'short',mx:32},
 flop:{n:'Flop',v:.62,la:57,abs:1,sp:.8,ax:0,tol:.85,d:'Straight up, straight down. For showing off, or for getting over sand.',only:'wedge',mx:42},
 blast:{n:'Sand blast',v:.6,la:47,abs:1,sp:.75,ax:0,d:'Hit the sand, not the ball. The only sensible way out of a deep bunker.',only:'sand',mx:45},
 putt:{n:'Putt',v:0,la:1,sp:0,ax:0,d:'Back a little, through a little. The line shows how hard.'}};
// ---------- flight ----------
const GL_R=.02135,GL_G=9.81,GL_AK=.5*1.2*Math.PI*GL_R*GL_R/.0459;
// one step through the air. b: x h y, vx vh vy, wx wh wy (spin, a vector)
function glfAir(b,dt,wx,wy,gnd){const k=.45+.55*Math.min(1,Math.max(0,b.h-gnd)/22),ux=b.vx-wx*k,uh=b.vh,uy=b.vy-wy*k,v=Math.sqrt(ux*ux+uh*uh+uy*uy)||1e-6,w=Math.sqrt(b.wx*b.wx+b.wh*b.wh+b.wy*b.wy),S=GL_R*w/v,cd=.222+.17*Math.min(S,.7),cl=S<.001?0:Math.min(.36,Math.sqrt(.0025+.36*S)-.05),a=GL_AK*v*v;let ax=-a*cd*ux/v,ah=-GL_G-a*cd*uh/v,ay=-a*cd*uy/v;
 if(w>1){const L=a*cl/(w*v);ax+=L*(b.wh*uy-b.wy*uh);ah+=L*(b.wy*ux-b.wx*uy);ay+=L*(b.wx*uh-b.wh*ux)}
 b.x+=b.vx*dt+ax*dt*dt/2;b.h+=b.vh*dt+ah*dt*dt/2;b.y+=b.vy*dt+ay*dt*dt/2;b.vx+=ax*dt;b.vh+=ah*dt;b.vy+=ay*dt;const q=1-dt*.045;b.wx*=q;b.wh*=q;b.wy*=q}
// a ball on its way: heading a, launch angle la (degrees), speed v, backspin sp (turns a minute), curve ax (degrees, plus is left)
function glfBall(x,y,h,a,la,v,sp,ax){const l=la*Math.PI/180,t=(ax||0)*Math.PI/180,w=sp*Math.PI/30,c=Math.cos(a),s=Math.sin(a);return{x,y,h,vx:v*Math.cos(l)*c,vh:v*Math.sin(l),vy:v*Math.cos(l)*s,wx:-s*w*Math.cos(t),wh:w*Math.sin(t),wy:c*w*Math.cos(t)}}
// carry over flat ground with no wind: [how far, how far to the right]
function glfFlat(v,la,sp,ax){const b=glfBall(0,0,0,0,la,v,sp,ax),dt=1/60;let n=0;do{glfAir(b,dt,0,0,0)}while(b.h>0&&n++<1200);return[b.x,b.y+b.vy/(b.vx||1)*b.x*.07]}
// how fast each club must send the ball to carry its number, worked out once
let GL_V=null;const GL_TAB=new Map();
function glfSpeed(c){if(!GL_V){GL_V={};GL_CLUBS.forEach(q=>{if(!q.yd)return;let lo=10,hi=95;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(glfFlat(m,q.la,q.sp,0)[0]*GL_YD<q.yd)lo=m;else hi=m}GL_V[q.k]=(lo+hi)/2})}return GL_V[c.k]}
// a club and a kind of shot at every strength: [strength, carry (metres), launch, spin, side]. pw: how strong you and your clubs are
function glfTab(c,k,pw){const key=c.k+k+Math.round((pw||1)*1000);let T=GL_TAB.get(key);if(T)return T;const S=GL_SHOT[k],v0=glfSpeed(c)*(pw||1)*S.v,la=S.abs?S.la:c.la*(S.lx||1)+S.la,sp=Math.min(16500,c.sp*S.sp);T=[];for(let i=0;i<=14;i++){const f=.1+.9*i/14,l=la+(S.abs?0:(1-f)*4*(S.lx||1)),s=sp*Math.pow(f,.75),r=glfFlat(v0*f,l,s,S.ax);T.push({f,v:v0*f,la:l,sp:s,d:r[0],o:r[1]})}T.full=T[14].d;if(S.mx)T.full=Math.min(T.full,S.mx);T.min=T[0].d;GL_TAB.set(key,T);return T}
function glfFor(c,k,d,pw){const T=glfTab(c,k,pw);d=clamp(d,T.min,T.full);let i=0;while(i<13&&T[i+1].d<d)i++;const a=T[i],b=T[i+1],t=clamp((d-a.d)/((b.d-a.d)||1),0,1),L=q=>a[q]+(b[q]-a[q])*t,o=L('o');return{v:L('v'),la:L('la'),sp:L('sp'),ax:GL_SHOT[k].ax,d,da:-Math.atan2(o,d)}}
// what the ground does to the ball at the moment you hit it: [speed, spin, how much it magnifies a bad swing]
function glfLie(c,s,k){const t=c.t;if(s=='tee')return[1,1,1];if(s=='green')return[1,1,1];if(s=='fairway')return c.k=='dr'?[.95,1.1,1.25]:[1,1,1];if(s=='path')return[.97,.85,1.2];
 if(s=='rough')return t=='wood'?(c.k=='dr'?[.84,.8,1.5]:[.92,.78,1.25]):t=='iron'?[.95,.72,1.2]:[.97,.7,1.12];
 if(s=='deep')return t=='wood'?(c.k=='dr'?[.62,.6,1.9]:[.76,.6,1.6]):t=='iron'?[.85,.5,1.45]:[.9,.5,1.3];
 if(s=='sand')return k=='blast'?[1,1,1.1]:k=='chip'?[.6,.5,1.6]:t=='wood'?[.68,.8,1.7]:t=='iron'?[.88,.85,1.4]:[.88,.9,1.35];return[1,1,1]}
// ---------- the ground: how it bounces and how it rolls ----------
// e: bounciness, mu: grip, k: speed and spin kept, dig: speed lost in the dent of a hard landing, rr: how fast it slows a rolling ball
const GL_GND={green:{e:.9,mu:.27,k:1,dig:.52,rr:.056},tee:{e:.9,mu:.33,k:.96,dig:.4,rr:.2},fairway:{e:1,mu:.33,k:.97,dig:.36,rr:.19},rough:{e:.6,mu:.5,k:.7,dig:.4,rr:.5},deep:{e:.35,mu:.7,k:.45,dig:.4,rr:.95},sand:{e:.12,mu:.9,k:.25,dig:.5,rr:1.5},path:{e:1.9,mu:.25,k:.98,dig:0,rr:.05},out:{e:.4,mu:.6,k:.6,dig:.3,rr:.7},water:{e:0,mu:1,k:0,dig:0,rr:2}};
const GL_CUP=.064;
// Follow a ball until it stops. Returns the whole trip: p (x, h, y, sixty times a second), ev (what happened when), and
// where it ended. o: {wind:[x,y], pin:[x,y], pre: just a preview (no luck in the trees), seed, flag}
function glfFollow(C,b,o){o=o||{};const dt=1/120,P=[],ev=[],r=glfRnd((o.seed||1)*7919+13),wd=o.wind||[0,0],pin=o.pin,R={p:P,ev,carry:null,top:b.h,wet:0,ob:0,holed:0};let t=0,roll=!!o.putt,n=0,still=0,lipT=-9,pinT=-9,dry=[b.x,b.y],blk=0,trT=-9,gh=0,skips=0;const h0=b.h;gh=pin?glfHt(C,pin[0],pin[1]):0;
 if(roll){b.h=glfHt(C,b.x,b.y);b.wx=b.vy/GL_R;b.wh=0;b.wy=-b.vx/GL_R}
 const max=(o.max||45)*120;P.push(b.x,b.h,b.y);
 for(;n<max;n++){t+=dt;
  if(!roll){const gnd=glfHt(C,b.x,b.y),x0=b.x,y0=b.y;glfAir(b,dt,wd[0],wd[1],gnd);if(b.h>R.top)R.top=b.h;
   const g1=glfHt(C,b.x,b.y),up=b.h-g1;
   // leaves and trunks
   if(up<24&&up>.05){const sp=Math.sqrt(b.vx*b.vx+b.vh*b.vh+b.vy*b.vy);if(sp>1.5)glfTrees(C,b.x,b.y,7.5,(T,i)=>{const s=T[2],m=GL_TREE[T[3]]||GL_TREE.oak,dx=b.x-T[0],dy=b.y-T[1],d=Math.hypot(dx,dy),z=b.h-T[4];if(d>s*1.6)return;
     const tr=m[0]*s*.8,th=T[3]=='cactus'?2.9*s:(m[1]+.6)*s;if(d<tr+GL_R&&z<th&&z>0){if(o.pre){blk+=9;return}const nx=dx/(d||1),ny=dy/(d||1),vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.5*vn*nx;b.vy-=1.5*vn*ny;b.vx*=.6;b.vy*=.6;b.vh*=.6;b.wx*=.3;b.wh*=.3;b.wy*=.3;b.x=T[0]+nx*(tr+.05);b.y=T[1]+ny*(tr+.05);ev.push([t,'trunk',b.x,b.y,b.h])}return}
     if(!m[3])return;const cz=(m[1]+m[2])/2*s,ch=(m[2]-m[1])/2*s,cw=m[3]*s*(T[3]=='pine'||T[3]=='snow'?clamp(1.15-(z/s-m[1])/(m[2]-m[1]),.05,1):1),q=(d/cw)**2+((z-cz)/ch)**2;if(q<1){if(o.pre){blk+=sp*dt;return}if(t-trT>.12&&r()<1-Math.exp(-sp*dt*.3)){trT=t;const k=.12+.5*r();b.vx=b.vx*k+(r()-.5)*sp*.22;b.vy=b.vy*k+(r()-.5)*sp*.22;b.vh=b.vh*k+(r()-.6)*sp*.12;b.wx*=.3;b.wh*=.3;b.wy*=.3;ev.push([t,'leaf',b.x,b.y,b.h,i])}}})}
   // the flagstick
   if(pin&&!o.noflag&&up<2.2&&up>0&&t-pinT>.3){const dx=b.x-pin[0],dy=b.y-pin[1];if(dx*dx+dy*dy<.0055){pinT=t;const v=Math.hypot(b.vx,b.vy);if(v<5.5||Math.abs(b.vh)>v*1.6&&v<12){R.holed=1;ev.push([t,'pin',pin[0],pin[1],b.h],[t+.25,'cup',pin[0],pin[1],gh]);b.x=pin[0];b.y=pin[1];b.h=gh;P.push(b.x,b.h+.02,b.y);break}ev.push([t,'pin',b.x,b.y,b.h]);const s=(r()-.5)*.6;const c=Math.cos(Math.PI+s),q=Math.sin(Math.PI+s),vx=b.vx;b.vx=(vx*c-b.vy*q)*.22;b.vy=(vx*q+b.vy*c)*.22;b.vh*=.3}}
   if(glfD(C,C.W,b.x,b.y)<0){const L=glfLvl(C,b.x,b.y);if(b.h<=L){const v=Math.hypot(b.vx,b.vy);if(v>19&&-b.vh<v*.24&&skips<4){skips++;b.h=L+.01;b.vh=-b.vh*.62;b.vx*=.72;b.vy*=.72;ev.push([t,'skip',b.x,b.y,L]);if(!R.carry)R.carry=[b.x,b.y];continue}R.wet=1;R.dry=dry;b.h=L;ev.push([t,'splash',b.x,b.y,L]);if(!R.carry)R.carry=[b.x,b.y];P.push(b.x,b.h,b.y);break}}else if(!glfOut(C,b.x,b.y))dry=[b.x,b.y];
   if(b.h<=g1){const s=glfSurf(C,b.x,b.y);if(!R.carry){R.carry=[b.x,b.y];R.ct=t}b.h=g1;const G=GL_GND[s],q=glfGr(C,b.x,b.y),l=1/Math.sqrt(1+q[0]*q[0]+q[1]*q[1]);let nx=-q[0]*l,nh=l,ny=-q[1]*l;
    // straight down the hole
    if(pin&&s=='green'&&Math.hypot(b.x-pin[0],b.y-pin[1])<GL_CUP+.02&&Math.hypot(b.vx,b.vy)<9){R.holed=1;ev.push([t,'cup',pin[0],pin[1],gh]);b.x=pin[0];b.y=pin[1];P.push(b.x,b.h,b.y);break}
    const v=Math.hypot(b.vx,b.vh,b.vy),hv=Math.hypot(b.vx,b.vy);
    // a steep, fast ball digs in, which tips the ground back against it
    if(hv>.5&&s!='path'){const th=Math.min(.24,.27*(v/18.6)*Math.max(0,Math.atan2(-b.vh,hv))/.77*(s=='green'?1:.75)),c=Math.cos(th),z=Math.sin(th),dx=b.vx/hv,dy=b.vy/hv;const a=nx*dx+ny*dy,m=nx-a*dx,m2=ny-a*dy,a2=a*c-nh*z,h2=a*z+nh*c;nx=m+a2*dx;ny=m2+a2*dy;nh=h2}
    const vn=b.vx*nx+b.vh*nh+b.vy*ny;if(vn<0){const V=-vn,e=(V<20?.51-.0375*V+.000903*V*V:.12)*G.e;
     // what the bottom of the ball is doing: that's what grips
     let cx=b.vx-vn*nx-GL_R*(b.wh*ny-b.wy*nh),ch=b.vh-vn*nh-GL_R*(b.wy*nx-b.wx*ny),cy=b.vy-vn*ny-GL_R*(b.wx*nh-b.wh*nx);const u=Math.hypot(cx,ch,cy)||1e-6;cx/=u;ch/=u;cy/=u;const J=Math.min(G.mu*(1+e)*V,u*2/7),K=2.5*J/GL_R;
     b.vx+=-vn*(1+e)*nx-J*cx;b.vh+=-vn*(1+e)*nh-J*ch;b.vy+=-vn*(1+e)*ny-J*cy;b.wx+=K*(nh*cy-ny*ch);b.wh+=K*(ny*cx-nx*cy);b.wy+=K*(nx*ch-nh*cx);
     {const w=1-G.dig*Math.min(1,V/15);b.vx*=w;b.vy*=w}
     if(G.k<1){const m=b.vx*nx+b.vh*nh+b.vy*ny;b.vx=m*nx+(b.vx-m*nx)*G.k;b.vh=m*nh+(b.vh-m*nh)*G.k;b.vy=m*ny+(b.vy-m*ny)*G.k;b.wx*=G.k;b.wh*=G.k;b.wy*=G.k}
     if(V>.5)ev.push([t,'land',b.x,b.y,b.h,s,V]);const w=b.vh-b.vx*q[0]-b.vy*q[1];if(w<(s=='green'||s=='path'?.45:.8)||s=='sand'){roll=1;b.vh=b.vx*q[0]+b.vy*q[1]}}
    }}
  else{const s=glfSurf(C,b.x,b.y),G=GL_GND[s]||GL_GND.rough,q=glfGr(C,b.x,b.y),m=1/(1+q[0]*q[0]+q[1]*q[1]);
   if(s=='water'){R.wet=1;R.dry=dry;ev.push([t,'splash',b.x,b.y,b.h]);if(!R.carry)R.carry=[b.x,b.y];break}if(s!='out')dry=[b.x,b.y];
   // skidding turns into rolling
   let sx=b.vx+GL_R*b.wy,sy=b.vy-GL_R*b.wx;const u=Math.hypot(sx,sy);if(u>.03){sx/=u;sy/=u;const J=Math.min(G.mu*GL_G*dt*.8,u*2/7),K=2.5*J/GL_R;b.vx-=J*sx;b.vy-=J*sy;b.wx+=K*sy;b.wy-=K*sx}else{b.wx=b.vy/GL_R;b.wy=-b.vx/GL_R}
   const v=Math.hypot(b.vx,b.vy),ax=-GL_G*q[0]*m*5/7,ay=-GL_G*q[1]*m*5/7,rr=G.rr*GL_G*(o.fast&&s=='green'?o.fast:1);
   if(v<.035&&Math.hypot(ax,ay)<rr*1.08&&u<.2){if(++still>6)break}else still=0;
   const dv=Math.min(v,rr*dt);b.vx+=ax*dt-(v>1e-5?b.vx/v*dv:0);b.vy+=ay*dt-(v>1e-5?b.vy/v*dv:0);b.wh*=.98;b.x+=b.vx*dt;b.y+=b.vy*dt;b.h=glfHt(C,b.x,b.y);
   if(b.x<1||b.y<1||b.x>GLW-1||b.y>GLH-1)break;
   // trunks stop a rolling ball too
   if(v>.4&&s!='green')glfTrees(C,b.x,b.y,2,T=>{const m=GL_TREE[T[3]]||GL_TREE.oak,w=m[0]*T[2]*.8,dx=b.x-T[0],dy=b.y-T[1],d=Math.hypot(dx,dy);if(d<w){const nx=dx/(d||1),ny=dy/(d||1),vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.4*vn*nx;b.vy-=1.4*vn*ny;b.x=T[0]+nx*w;b.y=T[1]+ny*w;b.wx=b.vy/GL_R;b.wy=-b.vx/GL_R;ev.push([t,'trunk',b.x,b.y,b.h])}}});
   // the cup
   if(pin&&s=='green'){const dx=pin[0]-b.x,dy=pin[1]-b.y,d=Math.hypot(dx,dy);if(d<GL_CUP&&v>1e-4){const off=Math.abs(dx*b.vy-dy*b.vx)/v,c=(o.easy?1.35:1)*(1.7*Math.sqrt(Math.max(0,1-(off/GL_CUP)**2))+.22)+(o.noflag?0:.45);if(v<c){R.holed=1;ev.push([t,'cup',pin[0],pin[1],b.h]);b.x=pin[0];b.y=pin[1];P.push(b.x,b.h,b.y);break}
     if(t-lipT>.4&&off>GL_CUP*.3){lipT=t;const sd=Math.sign(dx*b.vy-dy*b.vx),a=sd*(-.5-.5*(off/GL_CUP)),k=Math.cos(a),z=Math.sin(a),vx=b.vx;b.vx=(vx*k-b.vy*z)*.72;b.vy=(vx*z+b.vy*k)*.72;b.wx=b.vy/GL_R;b.wy=-b.vx/GL_R;ev.push([t,'lip',b.x,b.y,b.h])}else if(t-lipT>.4){lipT=t;b.vx*=.8;b.vy*=.8;ev.push([t,'lip',b.x,b.y,b.h])}}
     if(d<(R.near==null?9:R.near)){R.near=d;R.nt=t}}}
  if(n&1)P.push(b.x,b.h,b.y)}
 P.push(b.x,b.h,b.y);R.x=b.x;R.y=b.y;R.h=b.h;R.t=t;if(!R.carry)R.carry=[b.x,b.y];R.s=R.holed?'cup':glfSurf(C,b.x,b.y);if(R.s=='out')R.ob=1;R.blk=blk;return R}
// a putt that would stop d metres away, h metres higher or lower
const glfPuttV=(d,h,fast)=>Math.sqrt(Math.max(.02,2*GL_G*(GL_GND.green.rr*(fast||1)*d+5/7*(h||0))));
