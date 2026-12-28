'use strict';
// The Neighborhood in 3D, part 1 of 5: the engine. The town used to be a flat picture seen from above; now it is a real 3D
// world you walk and drive through with a camera behind you. The town's rules are untouched: the map, what is solid,
// traffic, people, police, races, events and shops still run in hood.js and the other Neighborhood files, on the same
// flat map. These files only change how it is drawn, and which way "forward" is on foot.
//   hood3d.js   the engine: WebGL, meshes, textures, shadows, and the recorder that listens to the old drawing code
//   hood3dm.js  models: people, cars, vans, trucks, the dog, birds
//   hood3dw.js  the world: ground, houses, shops, trees, the highway, the mountain, the areas, the speedway
//   hood3di.js  inside the houses: rooms, furniture, design mode
//   hood3dc.js  the camera, the controls, and drawing each frame
// Map x is 3D x, map y is 3D z, and up is y. About 14 units are one metre. Inside a house everything is bigger (a square
// of the floor plan is 44 units, about 70 cm), so people are drawn bigger in there too.
// No library and no downloads: it works offline like the rest of the game. A device without WebGL 2 (or with the switch
// "3D Neighborhood" off) gets the old map from above.
{const add=[['Career','hood3d','3D Neighborhood','The Neighborhood is a real 3D world with a camera behind you: houses, cars, people, trees, the highway and the inside of your home. Drag to look around, V changes the camera. Off: the old map from above.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const H3={gl:null,cv:null,bad:0,lost:0,t:0,P:{},town:null,race:null,q:3,vp:null,eye:[0,60,0],tris:0,draws:0};
const h3On=()=>!H3.bad&&!H3.lost&&(typeof feat!='function'||feat('hood3d'));
// ---------- small math ----------
const h3Rgb=(()=>{const M=new Map();return c=>{let r=M.get(c);if(r)return r;let a=[255,0,255];if(c[0]=='#'){let h=c.slice(1);if(h.length<6)h=[...h].map(q=>q+q).join('');const n=parseInt(h.slice(0,6),16);a=[n>>16&255,n>>8&255,n&255]}
 else{const m=c.match(/[\d.]+/g);if(m&&c.startsWith('rgb'))a=[+m[0],+m[1],+m[2]];else if(m&&c.startsWith('hsl')){const h=+m[0]/60,s=m[1]/100,l=m[2]/100,q=(1-Math.abs(2*l-1))*s,x=q*(1-Math.abs(h%2-1)),b=l-q/2,k=h<1?[q,x,0]:h<2?[x,q,0]:h<3?[0,q,x]:h<4?[0,x,q]:h<5?[x,0,q]:[q,0,x];a=k.map(v=>Math.round((v+b)*255))}}
 if(M.size<4000)M.set(c,a);return a}})();
const h3Hex=(r,g,b)=>'#'+((1<<24)+(clamp(Math.round(r),0,255)<<16)+(clamp(Math.round(g),0,255)<<8)+clamp(Math.round(b),0,255)).toString(16).slice(1);
const h3Mix=(a,b,k)=>{const p=h3Rgb(a),q=h3Rgb(b);return h3Hex(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k)};
const h3Dk=(c,k)=>{const p=h3Rgb(c);return h3Hex(p[0]*k,p[1]*k,p[2]*k)};
const h3Lin=v=>Math.pow(v/255,2.2);
const h3Ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
const h3Rnd=v=>{const s={v:v%2147483647||1};return()=>(s.v=(s.v*16807)%2147483647)/2147483647};
const h3Mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const h3Persp=(fy,as,n,f)=>{const t=1/Math.tan(fy/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o};
const h3Ortho=(w,h,n,f)=>{const o=new Float32Array(16);o[0]=1/w;o[5]=1/h;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);o[15]=1;return o};
function h3Look(e,c,up){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;const u=up||[0,1,0];let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
 const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])}
function h3Inv(m){const a=m,o=new Float32Array(16),b=[];const[a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,aa,ab,ac,ad,ae,af]=a;
 b[0]=a0*a5-a1*a4;b[1]=a0*a6-a2*a4;b[2]=a0*a7-a3*a4;b[3]=a1*a6-a2*a5;b[4]=a1*a7-a3*a5;b[5]=a2*a7-a3*a6;b[6]=a8*ad-a9*ac;b[7]=a8*ae-aa*ac;b[8]=a8*af-ab*ac;b[9]=a9*ae-aa*ad;b[10]=a9*af-ab*ad;b[11]=aa*af-ab*ae;
 let d=b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6];d=d?1/d:0;
 o[0]=(a5*b[11]-a6*b[10]+a7*b[9])*d;o[1]=(a2*b[10]-a1*b[11]-a3*b[9])*d;o[2]=(ad*b[5]-ae*b[4]+af*b[3])*d;o[3]=(aa*b[4]-a9*b[5]-ab*b[3])*d;
 o[4]=(a6*b[8]-a4*b[11]-a7*b[7])*d;o[5]=(a0*b[11]-a2*b[8]+a3*b[7])*d;o[6]=(ae*b[2]-ac*b[5]-af*b[1])*d;o[7]=(a8*b[5]-aa*b[2]+ab*b[1])*d;
 o[8]=(a4*b[10]-a5*b[8]+a7*b[6])*d;o[9]=(a1*b[8]-a0*b[10]-a3*b[6])*d;o[10]=(ac*b[4]-ad*b[2]+af*b[0])*d;o[11]=(a9*b[2]-a8*b[4]-ab*b[0])*d;
 o[12]=(a5*b[7]-a4*b[9]-a6*b[6])*d;o[13]=(a0*b[9]-a1*b[7]+a2*b[6])*d;o[14]=(ad*b[1]-ac*b[3]-ae*b[0])*d;o[15]=(a8*b[3]-a9*b[1]+aa*b[0])*d;return o}
// 3x4 matrices (rows), for the joints of people and the wheels of cars
const H3I=[1,0,0,0,0,1,0,0,0,0,1,0],H30=[0,0,0,0,0,0,0,0,0,0,0,0];
const h3M=(a,b)=>[a[0]*b[0]+a[1]*b[4]+a[2]*b[8],a[0]*b[1]+a[1]*b[5]+a[2]*b[9],a[0]*b[2]+a[1]*b[6]+a[2]*b[10],a[0]*b[3]+a[1]*b[7]+a[2]*b[11]+a[3],
 a[4]*b[0]+a[5]*b[4]+a[6]*b[8],a[4]*b[1]+a[5]*b[5]+a[6]*b[9],a[4]*b[2]+a[5]*b[6]+a[6]*b[10],a[4]*b[3]+a[5]*b[7]+a[6]*b[11]+a[7],
 a[8]*b[0]+a[9]*b[4]+a[10]*b[8],a[8]*b[1]+a[9]*b[5]+a[10]*b[9],a[8]*b[2]+a[9]*b[6]+a[10]*b[10],a[8]*b[3]+a[9]*b[7]+a[10]*b[11]+a[11]];
const h3T=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
const h3Rz=(t,x,y,z)=>{const c=Math.cos(t),s=Math.sin(t);return[c,-s,0,x||0,s,c,0,y||0,0,0,1,z||0]};            // swings forward and back
const h3Rx=(t,x,y,z)=>{const c=Math.cos(t),s=Math.sin(t);return[1,0,0,x||0,0,c,-s,y||0,0,s,c,z||0]};            // leans sideways
const h3Ry=(a,x,y,z,k)=>{k=k||1;const c=Math.cos(a)*k,s=Math.sin(a)*k;return[c,0,-s,x||0,0,k,0,y||0,s,0,c,z||0]};  // turns by a map angle, scales by k
const h3S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0];
// ---------- the mesh builder ----------
// A vertex is 32 bytes: place (3 floats), normal and joint, color and palette slot, texture spot (2 floats), then
// texture layer, shine, glow and a flag. Flags: 1-99 sways in the wind, 200 water, 202 interior wall, 203 the mountain.
class H3B{
 constructor(n){this.n=0;this.k=0;this.cap=n||512;this.buf=new ArrayBuffer(this.cap*32);this.F=new Float32Array(this.buf);this.B=new Uint8Array(this.buf);this.S=new Int8Array(this.buf);this.I=new Uint32Array(this.cap*2);
  this.m=H3I;this.st=[];this.lo=[1e9,1e9,1e9];this.hi=[-1e9,-1e9,-1e9];this.bone=0;this.c('#ffffff')}
 grow(v,i){if(this.n+v>this.cap){while(this.n+v>this.cap)this.cap*=2;const b=new ArrayBuffer(this.cap*32);new Uint8Array(b).set(this.B);this.buf=b;this.F=new Float32Array(b);this.B=new Uint8Array(b);this.S=new Int8Array(b)}
  if(this.k+i>this.I.length){const a=new Uint32Array(Math.max(this.I.length*2,this.k+i));a.set(this.I);this.I=a}}
 // the paint for what comes next: color, then {l: texture, g: shine, e: glow, f: flag, p: palette slot}
 c(col,o){const q=typeof col=='string'?h3Rgb(col):col;this.r=q[0];this.gg=q[1];this.b=q[2];o=o||{};this.l=o.l||0;this.g=o.g||0;this.e=o.e||0;this.f=o.f||0;this.p=o.p||0;this.ts=o.ts||0;return this}
 push(m){this.st.push(this.m);this.m=h3M(this.m,m);return this}
 pop(){this.m=this.st.pop();return this}
 at(x,y,z,a,k){return this.push(h3Ry(a||0,x,y,z,k))}
 v(x,y,z,a,b,c,u,w){const m=this.m,i=this.n*8,j=this.n*32,X=m[0]*x+m[1]*y+m[2]*z+m[3],Y=m[4]*x+m[5]*y+m[6]*z+m[7],Z=m[8]*x+m[9]*y+m[10]*z+m[11];
  let p=m[0]*a+m[1]*b+m[2]*c,q=m[4]*a+m[5]*b+m[6]*c,r=m[8]*a+m[9]*b+m[10]*c;const l=127/(Math.hypot(p,q,r)||1);
  const F=this.F,S=this.S,B=this.B,lo=this.lo,hi=this.hi;F[i]=X;F[i+1]=Y;F[i+2]=Z;S[j+12]=p*l;S[j+13]=q*l;S[j+14]=r*l;B[j+15]=this.bone;B[j+16]=this.r;B[j+17]=this.gg;B[j+18]=this.b;B[j+19]=this.p;F[i+5]=u||0;F[i+6]=w||0;B[j+28]=this.l;B[j+29]=this.g;B[j+30]=this.e;B[j+31]=this.ff||this.f;
  if(X<lo[0])lo[0]=X;if(Y<lo[1])lo[1]=Y;if(Z<lo[2])lo[2]=Z;if(X>hi[0])hi[0]=X;if(Y>hi[1])hi[1]=Y;if(Z>hi[2])hi[2]=Z;return this.n++}
 t3(a,b,c){const I=this.I;I[this.k++]=a;I[this.k++]=b;I[this.k++]=c}
 // four corners, counter-clockwise seen from the front. uv: [u0,v0,u1,v1] (corner 0 is bottom left), or a size for tiled textures
 quad(a,b,c,d,uv){this.grow(4,6);let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz);if(lu<1e-6||lv<1e-6){vx=c[0]-a[0];vy=c[1]-a[1];vz=c[2]-a[2];if(lu<1e-6){ux=c[0]-d[0];uy=c[1]-d[1];uz=c[2]-d[2];lu=Math.hypot(ux,uy,uz)}lv=Math.hypot(vx,vy,vz)}
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;let u0=0,v0=0,u1=0,v1=0;if(uv){[u0,v0,u1,v1]=uv}else if(this.ts){u1=lu/this.ts;v0=lv/this.ts}
  if(this.up)nx=nz=0,ny=1;
  const p=this.v(a[0],a[1],a[2],nx,ny,nz,u0,v0);this.v(b[0],b[1],b[2],nx,ny,nz,u1,v0);this.v(c[0],c[1],c[2],nx,ny,nz,u1,v1);this.v(d[0],d[1],d[2],nx,ny,nz,u0,v1);this.t3(p,p+1,p+2);this.t3(p,p+2,p+3);return this}
 tri(a,b,c){this.grow(3,3);const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,s=this.ts?1/this.ts:0,l=Math.hypot(ux,uy,uz)||1,pu=(vx*ux+vy*uy+vz*uz)/l,pv=Math.hypot(nx,ny,nz)/l;
  const p=this.v(a[0],a[1],a[2],nx,ny,nz,0,pv*s);this.v(b[0],b[1],b[2],nx,ny,nz,l*s,pv*s);this.v(c[0],c[1],c[2],nx,ny,nz,pu*s,0);this.t3(p,p+1,p+2);return this}
 // a box from corner to corner. skip: letters of faces left out (n s e w t b)
 box(x0,y0,z0,x1,y1,z1,skip){const k=skip||'b',h=f=>k.indexOf(f)<0;
  if(h('s'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);if(h('n'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
  if(h('e'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);if(h('w'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  if(h('t'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);if(h('b'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);return this}
 // centred box: middle of the bottom, size
 cb(x,y,z,w,h,d,skip){return this.box(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,skip)}
 // a box with rounded edges (furniture, car parts)
 rb(x,y,z,w,h,d,r){r=Math.min(r,w/2,h/2,d/2);const X=[-w/2,-w/2+r,w/2-r,w/2],Z=[-d/2,-d/2+r,d/2-r,d/2],pts=[],q=r*.3,ring=(iy,o)=>{const a=w/2-o,b=d/2-o,p=[[a-r+o*.7,b],[a,b-r+o*.7],[a,-b+r-o*.7],[a-r+o*.7,-b],[-a+r-o*.7,-b],[-a,-b+r-o*.7],[-a,b-r+o*.7],[-a+r-o*.7,b]];return p.map(v=>[x+v[0],iy,z+v[1]])};
  const R=[ring(y,q*1.2),ring(y+r*.8,0),ring(y+h-r,0),ring(y+h-q,q),ring(y+h,r)];
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){const k=(j+1)%8;this.quad(R[i][j],R[i][k],R[i+1][k],R[i+1][j])}
  this.fan(R[4],[0,1,0]);return this}
 fan(p,n){this.grow(p.length,p.length*3);const s=this.ts?1/this.ts:0,b=this.n;p.forEach(q=>this.v(q[0],q[1],q[2],n[0],n[1],n[2],q[0]*s,q[2]*s));for(let i=1;i<p.length-1;i++)this.t3(b,b+i,b+i+1);return this}
 // a round post, cone or drum standing up: bottom radius, top radius
 cyl(x,y,z,r0,r1,h,n,o){n=n||10;o=o||'';this.grow(n*2+2,n*6);const sl=(r0-r1)/(h||1),b=this.n,s=this.ts?1/this.ts:0;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),d=Math.sin(a),u=s?a*r0*s:0;this.v(x+c*r0,y,z+d*r0,c,sl,d,u,h*s);this.v(x+c*r1,y+h,z+d*r1,c,sl,d,u,0)}
  for(let i=0;i<n;i++){const k=b+i*2;this.t3(k,k+1,k+3);this.t3(k,k+3,k+2)}
  if(r1>.01&&o.indexOf('t')<0){const p=[];for(let i=0;i<n;i++){const a=-i/n*Math.PI*2;p.push([x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1])}this.fan(p,[0,1,0])}
  if(o.indexOf('b')>=0){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([x+Math.cos(a)*r0,y,z+Math.sin(a)*r0])}this.fan(p,[0,-1,0])}return this}
 // a tube between two points
 tube(a,b,r0,r1,n){n=n||7;const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,y=[dx/l,dy/l,dz/l],q=Math.abs(y[1])>.9?[1,0,0]:[0,1,0];let x=[y[1]*q[2]-y[2]*q[1],y[2]*q[0]-y[0]*q[2],y[0]*q[1]-y[1]*q[0]];const lx=Math.hypot(x[0],x[1],x[2]);x=x.map(v=>v/lx);const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  this.push([x[0],y[0],z[0],a[0],x[1],y[1],z[1],a[1],x[2],y[2],z[2],a[2]]);this.cyl(0,0,0,r0,r1==null?r0:r1,l,n,'b');return this.pop()}
 // a ball (or an egg). f(x,y,z) can push each point in or out
 ball(x,y,z,rx,ry,rz,n,m,f){n=n||10;m=m||7;ry=ry==null?rx:ry;rz=rz==null?rx:rz;this.grow((n+1)*(m+1),n*m*6);const b=this.n,s=this.ts?1/this.ts:0;for(let j=0;j<=m;j++){const p=j/m*Math.PI,sy=Math.cos(p),sr=Math.sin(p);for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a)*sr,d=Math.sin(a)*sr,k=f?f(c,sy,d):1;
   this.v(x+c*rx*k,y+sy*ry*k,z+d*rz*k,c/rx,sy/ry,d/rz,a*rx*s,p*ry*s)}}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=b+j*(n+1)+i,w=k+n+1;if(j)this.t3(k,k+1,w);if(j<m-1)this.t3(k+1,w+1,w)}return this}
 // a shape turned around a post: list of [radius, height]
 lathe(x,z,p,n){n=n||14;for(let j=0;j<p.length-1;j++){const[r0,y0]=p[j],[r1,y1]=p[j+1],h=y1-y0,dr=r0-r1;this.grow(n*2+2,n*6);const b=this.n;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),d=Math.sin(a);this.v(x+c*r0,y0,z+d*r0,c*h,dr,d*h);this.v(x+c*r1,y1,z+d*r1,c*h,dr,d*h)}
   for(let i=0;i<n;i++){const k=b+i*2;this.t3(k,k+1,k+3);this.t3(k,k+3,k+2)}}return this}
 // a flat shape (map points) given height: walls, and a top. o.top false: no top; o.r: rounded walls (smooth normals)
 prism(p,y0,y1,o){o=o||{};const A=h3Area(p),q=A>0?p:p.slice().reverse(),n=q.length;for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n];if(o.edge&&!o.edge(a,b))continue;this.quad([b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]])}
  if(o.top!==false)this.flat(q,y1);return this}
 // a flat shape facing up at height y (cut into triangles, so it can be any outline)
 flat(p,y,up){const q=h3Area(p)>0?p:p.slice().reverse(),T=h3Ears(q),b=this.n,s=this.ts?1/this.ts:0,d=up===-1?-1:1;this.grow(q.length,T.length*3);q.forEach(v=>this.v(v[0],y,v[1],0,d,0,v[0]*s,v[1]*s));T.forEach(t=>d>0?this.t3(b+t[0],b+t[2],b+t[1]):this.t3(b+t[0],b+t[1],b+t[2]));return this}
 // a skin over a chain of rings (each a list of points, same length, going round); smooth. closed: the ring joins up
 skin(R,o){o=o||{};const n=R[0].length,m=R.length,w=o.open?n:n+1;this.grow(w*m,w*m*6);const N=[];for(let j=0;j<m;j++)for(let i=0;i<w;i++){const k=i%n,g=(jj,ii)=>R[clamp(jj,0,m-1)][o.open?clamp(ii,0,n-1):((ii%n)+n)%n],a=g(j-1,k),b=g(j+1,k),c=g(j,k-1),d=g(j,k+1),ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];N.push([uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx])}
  const fl=o.flip?-1:1,b=this.n;for(let j=0;j<m;j++)for(let i=0;i<w;i++){const p=R[j][i%n],q=N[j*w+i],uv=o.uv?o.uv(p,i,j):null;this.v(p[0],p[1],p[2],q[0]*fl,q[1]*fl,q[2]*fl,uv?uv[0]:0,uv?uv[1]:0)}
  for(let j=0;j<m-1;j++)for(let i=0;i<w-1;i++){const k=b+j*w+i,l=k+w;if(fl>0){this.t3(k,l,l+1);this.t3(k,l+1,k+1)}else{this.t3(k,l+1,l);this.t3(k,k+1,l+1)}}return this}
 done(){return h3Mesh(this)}
}
const h3Area=p=>{let a=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];a+=u[0]*v[1]-v[0]*u[1]}return a};
// cut an outline into triangles by snipping off its corners one at a time
function h3Ears(p){const V=p.map((q,i)=>i),T=[],cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=0;while(V.length>3&&guard++<2000){let hit=0;for(let i=0;i<V.length;i++){const a=p[V[(i+V.length-1)%V.length]],b=p[V[i]],c=p[V[(i+1)%V.length]];if(cr(a,b,c)<=1e-9)continue;
   if(V.some(k=>{const q=p[k];return q!==a&&q!==b&&q!==c&&cr(a,b,q)>=0&&cr(b,c,q)>=0&&cr(c,a,q)>=0}))continue;T.push([V[(i+V.length-1)%V.length],V[i],V[(i+1)%V.length]]);V.splice(i,1);hit=1;break}
  if(!hit)V.splice(0,1)}if(V.length==3)T.push([V[0],V[1],V[2]]);return T}
// ---------- the graphics card side ----------
const H3_VTX=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aB;layout(location=3) in vec3 aC;layout(location=4) in float aQ;layout(location=5) in vec2 aT;layout(location=6) in vec4 aM;layout(location=7) in vec4 aI;layout(location=8) in vec4 aJ;
uniform mat4 uVP,uM;uniform vec4 uB[72];uniform vec4 uQ[16];uniform float uT;
out vec3 vP;out vec3 vN;out vec3 vC;out vec2 vT;flat out vec4 vM;
void main(){int b=int(aB)*3;vec4 p=vec4(aP,1.);vec3 q=vec3(dot(uB[b],p),dot(uB[b+1],p),dot(uB[b+2],p)),n=vec3(dot(uB[b].xyz,aN),dot(uB[b+1].xyz,aN),dot(uB[b+2].xyz,aN));
 if(aJ.w>0.){float c=cos(aI.w),s=sin(aI.w);q=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c)*aJ.w+aI.xyz;n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);}
 q=(uM*vec4(q,1.)).xyz;n=mat3(uM)*n;
 if(aM.w>0.&&aM.w<100.){float k=aM.w*.012;q.x+=(sin(uT*1.7+q.x*.021+q.z*.017)+.4*sin(uT*4.1+q.x*.13))*k*3.;q.z+=cos(uT*1.3+q.x*.019)*k*2.;}
 int i=int(aQ);vec3 c=pow(aC,vec3(2.2));vC=i>0?c*uQ[i].rgb:c;if(aJ.w>0.&&aQ<.5)vC*=aJ.rgb;vP=q;vN=n;vT=aT;vM=aM;if(i>0&&uQ[i].a>0.)vM.z=max(vM.z,uQ[i].a*255.);gl_Position=uVP*vec4(q,1.);}`;
// light, shadows, sky and haze, shared by the shaders
const H3_LIT=`
uniform highp sampler2DShadow uH0,uH1;uniform mat4 uS0,uS1;uniform vec3 uEye,uSun,uSunC,uSkyC,uGndC,uFogC;uniform vec4 uFog;uniform vec4 uL[8];uniform vec4 uLc[8];uniform int uLn;uniform float uT;
float sh1(sampler2DShadow t,vec3 p,float px){float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(t,vec3(p.xy+vec2(i,j)*px,p.z));return s/9.;}
float shade(vec3 p,vec3 n){if(uFog.z<.5)return 1.;vec3 a=(uS0*vec4(p+n*1.1,1.)).xyz*.5+.5;vec2 e=abs(a.xy-.5);float m=max(e.x,e.y);if(uFog.z>1.5&&m<.49){float s=sh1(uH0,a-vec3(0,0,.0009),uFog.w);if(m<.44)return s;vec3 b=(uS1*vec4(p+n*4.,1.)).xyz*.5+.5;return mix(s,sh1(uH1,b-vec3(0,0,.0016),1./1024.),(m-.44)*20.);}
 vec3 b=(uS1*vec4(p+n*4.,1.)).xyz*.5+.5;if(any(greaterThan(abs(b.xy-.5),vec2(.495))))return 1.;return sh1(uH1,b-vec3(0,0,.0016),1./1024.);}
vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(uFogC,uSkyC*1.15,pow(min(h*1.9,1.),.55));float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,350.)*1.2+pow(s,14.)*.07);}
vec3 light(vec3 c,vec3 p,vec3 n,float gl){float nl=max(dot(n,uSun),0.),s=nl>0.?shade(p,n):0.;vec3 a=mix(uGndC,uSkyC,n.y*.5+.5);vec3 o=c*(a*uFog.y+uSunC*nl*s);
 for(int i=0;i<uLn;i++){vec3 d=uL[i].xyz-p;float l=length(d),k=max(1.-l/uL[i].w,0.);o+=c*uLc[i].rgb*k*k*(.35+.65*max(dot(n,d/max(l,.01)),0.));}
 if(gl>.004){vec3 v=normalize(uEye-p),h=normalize(v+uSun),r=reflect(-v,n);float f=.04+.96*pow(1.-max(dot(v,n),0.),5.);o+=uSunC*s*pow(max(dot(n,h),0.),20.+gl*180.)*gl*1.4;o=mix(o,sky(normalize(r+vec3(0,.02,0))),clamp(f*gl*1.25+gl*.05,0.,.8));}return o;}
vec3 finish(vec3 c,vec3 p){float d=distance(p,uEye),f=1.-exp(-pow(d*uFog.x,2.));vec3 dir=(p-uEye)/max(d,.01);c=mix(c,uFogC+uSunC*pow(max(dot(dir,uSun),0.),10.)*.12,f);c=c*(1.+c*.16)/(1.+c*.62)*1.22;c=mix(c,.72+.28*(1.-exp((.72-c)/.28)),step(.72,c));return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const H3_FRG=`#version 300 es
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
in vec3 vP;in vec3 vN;in vec3 vC;in vec2 vT;flat in vec4 vM;uniform sampler2DArray uA;uniform vec4 uCut,uCut2;uniform vec4 uTint,uFade;out vec4 o;`+H3_LIT+`
void main(){int fl=int(vM.w+.5);vec3 n=normalize(vN);
 if(uFade.w>0.){vec3 e=vP-uEye,q=uFade.xyz-uEye;float L=length(q),d=length(e);q/=L;float t=dot(e,q),k=smoothstep(8.,uFade.w,d);if(uFade.w>20.&&t>0.&&t<L-16.){float r=length(e-q*t)/(7.+26.*t/L);k=min(k,smoothstep(.62,1.15,r));}
  if(k<.99){ivec2 b=ivec2(gl_FragCoord.xy)&3;int m=(b.x^b.y)*4+b.y;float h=(float(m&1)*8.+float((m>>1)&1)*4.+float((m>>2)&1)*2.+float((m>>3)&1)+.5)/16.;if(k<h)discard;}}
 if(fl==202){if(uCut.w>0.&&vP.y>uCut.z+max(0.,uCut2.z-dot(vP.xz-uCut.xy,uCut2.xy))*uCut2.w)discard;if(!gl_FrontFacing){o=vec4(.09,.1,.12,1.);return;}}
 else if(fl==203){float d=vP.z<uCut.x?abs(distance(vP.xz,vec2(uCut2.x,uCut.x))-uCut2.y):vP.z>uCut.y?abs(distance(vP.xz,vec2(uCut2.x,uCut.y))-uCut2.y):abs(vP.x-uCut2.x-uCut2.y);if(d<uCut2.z&&vP.y<uCut2.w)discard;}
 else if(!gl_FrontFacing)n=-n;
 if(fl==200){vec2 w=vP.xz;float t=uT;n=normalize(vec3(sin(w.x*.055+t*1.1)*.05+sin(w.x*.021-w.y*.043+t*.7)*.07+sin(w.y*.19+w.x*.11-t*1.9)*.035,1.,cos(w.y*.05+t*.9)*.05+sin(w.x*.034+w.y*.028-t*.8)*.07+cos(w.x*.17-w.y*.13+t*1.7)*.035));
  vec3 v=normalize(uEye-vP),r=reflect(-v,n);r.y=abs(r.y);float f=.04+.8*pow(1.-max(dot(v,n),0.),4.);vec3 c=light(vC,vP,n,0.);c=mix(c,sky(r),f)+uSunC*pow(max(dot(normalize(v+uSun),n),0.),260.)*1.6;o=vec4(finish(c,vP),1.);return;}
 vec4 t=texture(uA,vec3(vT,vM.x));if(t.a<.45)discard;vec3 c=vC*t.rgb;float e=vM.z/255.;float gk=clamp((1.-t.a)*2.7,0.,1.);vec3 l=light(c,vP,n,fl==204?mix(.05,.95,gk):vM.y/255.);if(fl==204&&gk>.05){vec3 v=normalize(uEye-vP);l=mix(l,sky(normalize(reflect(-v,n)+vec3(0,.06,0))),gk*.26);}l=mix(l,c*2.1,e);l=mix(l,uTint.rgb,uTint.a);o=vec4(finish(l,vP),1.);}`;
const H3_GVX=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec2 aT;uniform mat4 uVP;uniform vec4 uR;out vec3 vP;out vec2 vT;void main(){vP=aP*vec3(uR.z,1.,uR.w)+vec3(uR.x,0.,uR.y);vT=aT;gl_Position=uVP*vec4(vP,1.);}`;
const H3_GFR=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 vP;in vec2 vT;uniform sampler2D uG,uD;uniform vec4 uU;uniform vec4 uGk;out vec4 o;`+H3_LIT+`
void main(){vec3 c=texture(uG,vT*uU.zw+uU.xy).rgb;float d=distance(vP,uEye);vec3 a=texture(uD,vP.xz*.021).rgb,b=texture(uD,vP.xz*.0031).rgb;float k=1.-smoothstep(150.,900.,d);c*=mix(1.,.62+a.r*.76,k*uGk.x)*(.86+b.g*.28);
 vec3 n=normalize(vec3((a.g-.5)*k*.35,1.,(a.b-.5)*k*.35));float bl=clamp((c.b-max(c.r,c.g))*6.,0.,1.)*uGk.y;vec3 l=light(c,vP,n,0.);if(bl>0.){vec3 v=normalize(uEye-vP);l=mix(l,sky(reflect(-v,n)),bl*.35);}o=vec4(finish(l,vP),1.);}`;
const H3_SKV=`#version 300 es
precision highp float;out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.99999,1.);}`;
const H3_SKF=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 q;uniform mat4 uIV;uniform sampler2D uD;out vec4 o;`+H3_LIT+`
void main(){vec4 a=uIV*vec4(q,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=sky(d);if(d.y>.01){vec2 p=d.xz/(d.y+.12)*.09+uT*.0009;float n=texture(uD,p).b*.55+texture(uD,p*2.3+.3).b*.3+texture(uD,p*5.1).b*.15,k=smoothstep(.5,.72,n)*smoothstep(.01,.16,d.y);c=mix(c,vec3(1.02,1.03,1.06)-vec3(.2)*smoothstep(.6,.85,n),k*.85);}
 c=c*(1.+c*.16)/(1.+c*.62);o=vec4(pow(clamp(c*1.22,0.,1.),vec3(1./2.2)),1.);}`;
// see-through things: smoke, snow, glows, rings, skid marks, soft shadows
const H3_XVX=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in vec2 aT;uniform mat4 uVP;out vec4 vC;out vec2 vT;out vec3 vP;void main(){vC=aC;vT=aT;vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
const H3_XFR=`#version 300 es
precision highp float;in vec4 vC;in vec2 vT;in vec3 vP;uniform vec3 uEye;uniform vec4 uFog;out vec4 o;void main(){float r=length(vT),a=vC.a*(vT.x>4.?1.:smoothstep(1.,.15,r));a*=exp(-pow(distance(vP,uEye)*uFog.x,2.));o=vec4(vC.rgb*a,a);}`;
const H3_SVX=H3_VTX.replace(/vC=i>0[^;]*;if[^;]*;/,'vC=c;').replace(/if\(i>0&&uQ[^;]*;/,'');
const H3_SFR=`#version 300 es
precision mediump float;in vec2 vT;flat in vec4 vM;precision mediump sampler2DArray;uniform sampler2DArray uA;void main(){if(vM.x>13.5&&texture(uA,vec3(vT,vM.x)).a<.45)discard;}`;
function h3Prog(v,f){const g=H3.gl,p=g.createProgram();[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw new Error('3D shader: '+g.getShaderInfoLog(o));g.attachShader(p,o)});g.linkProgram(p);
 if(!g.getProgramParameter(p,g.LINK_STATUS)&&!g.isContextLost())throw new Error('3D shader: '+g.getProgramInfoLog(p));const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);u[a.name.replace('[0]','')]=g.getUniformLocation(p,a.name)}return{p,u}}
// a finished mesh, on the graphics card
function h3Mesh(b){const g=H3.gl,va=g.createVertexArray(),vb=g.createBuffer(),ib=g.createBuffer();g.bindVertexArray(va);g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,b.B.subarray(0,b.n*32),g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,b.I.subarray(0,b.k),g.STATIC_DRAW);h3Attr();g.bindVertexArray(null);
 const lo=b.lo,hi=b.hi,m={va,vb,ib,k:b.k,lo,hi,c:[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2]};m.r=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2;return m}
function h3Attr(){const g=H3.gl,A=(i,n,t,z,o)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,z,32,o)};A(0,3,g.FLOAT,false,0);A(1,3,g.BYTE,true,12);A(2,1,g.UNSIGNED_BYTE,false,15);A(3,3,g.UNSIGNED_BYTE,true,16);A(4,1,g.UNSIGNED_BYTE,false,19);A(5,2,g.FLOAT,false,20);A(6,4,g.UNSIGNED_BYTE,false,28)}
// many copies of one mesh: d = 8 numbers a copy (x, y, z, turn, red, green, blue, size)
function h3Many(b,d){const g=H3.gl,m=h3Mesh(b),q=g.createBuffer();g.bindVertexArray(m.va);g.bindBuffer(g.ARRAY_BUFFER,q);g.bufferData(g.ARRAY_BUFFER,d instanceof Float32Array?d:new Float32Array(d),g.DYNAMIC_DRAW);[[7,0],[8,16]].forEach(([i,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,o);g.vertexAttribDivisor(i,1)});g.bindVertexArray(null);m.q=q;m.many=d.length/8;m.r=1e9;return m}
function h3Free(m){if(!m||!H3.gl)return;const g=H3.gl;g.deleteVertexArray(m.va);[m.vb,m.ib,m.q].forEach(b=>b&&g.deleteBuffer(b))}
// ---------- textures: one stack of 512 x 512 sheets. The first 14 are surfaces that repeat; the rest hold signs and pictures ----------
const H3_SZ=512,H3_NL=52,H3L={white:0,shingle:1,siding:2,brick:3,stucco:4,wood:5,stone:6,rock:7,leaf:8,metal:9,cloth:10,tile:11,glass:12,road:13};
let H3_PG=null;
const h3Cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function h3Surf(k){const N=H3_SZ,c=h3Cv(N,N),g=c.getContext('2d'),r=h3Rnd(k*977+13),F=(v,x,y,w,h,a)=>{v=Math.round(v);g.fillStyle=`rgba(${v},${v},${v},${a==null?1:a})`;g.fillRect(x,y,w,h)};F(255,0,0,N,N);
 const spk=(n,lo,hi,s,a)=>{for(let i=0;i<n;i++)F(lo+r()*(hi-lo),r()*N,r()*N,1+r()*s,1+r()*s,a)};
 if(k==1)for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const X=x*64+(y%2)*32,Y=y*32;F(205+r()*50,X,Y,63,31);F(120,X,Y+28,64,4);F(150,X+62,Y,2,32);F(255,X,Y,62,2,.3)}
 else if(k==2)for(let y=0;y<16;y++){F(238+r()*14,0,y*32,N,32);F(168,0,y*32+28,N,4);F(210,0,y*32+25,N,3);F(255,0,y*32,N,3)}
 else if(k==3)for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const X=x*64+(y%2)*32,Y=y*32;F(200,X,Y,64,32);F(170+r()*75,X+2,Y+2,60,28);for(let i=0;i<10;i++)F(140+r()*100,X+4+r()*54,Y+4+r()*22,3,2,.5)}
 else if(k==4)spk(5200,205,255,4,.5);
 else if(k==5)for(let x=0;x<8;x++){const v=205+r()*50;F(v,x*64,0,64,N);F(120,x*64,0,3,N);for(let i=0;i<26;i++)F(v-20-r()*40,x*64+5+r()*54,r()*N,1.5,30+r()*120,.5);const y=r()*N;F(130,x*64,y,64,3)}
 else if(k==6)for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const X=x*128+(y%2)*64,Y=y*64;F(190,X,Y,128,64);F(205+r()*48,X+3,Y+3,122,58);for(let i=0;i<40;i++)F(170+r()*80,X+5+r()*114,Y+5+r()*50,3,3,.4)}
 else if(k==7){spk(3000,150,255,16,.28);spk(4000,120,250,5,.35);g.strokeStyle='rgba(70,70,70,.3)';for(let i=0;i<40;i++){let x=r()*N,y=r()*N;g.lineWidth=1+r()*2;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*70;y+=(r()-.3)*50;g.lineTo(x,y)}g.stroke()}}
 else if(k==8){F(215,0,0,N,N);for(let i=0;i<2600;i++){const v=150+r()*105;g.fillStyle=`rgba(${v},${v},${v},.75)`;g.beginPath();g.ellipse(r()*N,r()*N,5+r()*9,3+r()*5,r()*3,0,7);g.fill()}}
 else if(k==9)for(let x=0;x<16;x++){F(225,x*32,0,32,N);F(170,x*32,0,5,N);F(255,x*32+12,0,8,N)}
 else if(k==10){spk(9000,195,255,3,.6);for(let i=0;i<128;i++){F(205,0,i*4,N,1,.35);F(205,i*4,0,1,N,.35)}}
 else if(k==11)for(let y=0;y<4;y++)for(let x=0;x<4;x++){F(236+r()*18,x*128,y*128,128,128);F(165,x*128,y*128,128,4);F(165,x*128,y*128,4,128)}
 else if(k==12){const q=g.createLinearGradient(0,0,N,N);q.addColorStop(0,'#fff');q.addColorStop(.45,'#c9d6e2');q.addColorStop(.5,'#f4f8fb');q.addColorStop(1,'#aebccb');g.fillStyle=q;g.fillRect(0,0,N,N)}
 else if(k==13){spk(14000,190,255,3,.6);spk(2000,150,200,3,.5)}
 return c}
function h3Tex(){const g=H3.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texStorage3D(g.TEXTURE_2D_ARRAY,10,g.SRGB8_ALPHA8,H3_SZ,H3_SZ,H3_NL);
 for(let i=0;i<14;i++)g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,H3_SZ,H3_SZ,1,g.RGBA,g.UNSIGNED_BYTE,h3Surf(i));
 g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);const e=g.getExtension('EXT_texture_filter_anisotropic');H3.aniso=e;if(e)g.texParameterf(g.TEXTURE_2D_ARRAY,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 H3.arr=t;H3_PG={pg:[],cell:{},dirty:new Set(),mip:1};
 // noise for the ground and the clouds: r fine grain, g and b soft blobs (they repeat)
 const N=256,c=h3Cv(N,N),x=c.getContext('2d'),im=x.createImageData(N,N),r=h3Rnd(4711),lay=s=>{const G=[];for(let i=0;i<s*s;i++)G.push(r());return(u,v)=>{const a=u*s,b=v*s,i=Math.floor(a),j=Math.floor(b),f=a-i,h=b-j,q=(p,o)=>G[((o%s)+s)%s*s+((p%s)+s)%s],k=f*f*(3-2*f),l=h*h*(3-2*h);return(q(i,j)*(1-k)+q(i+1,j)*k)*(1-l)+(q(i,j+1)*(1-k)+q(i+1,j+1)*k)*l}},L=[4,8,16,32,64].map(lay),M=[5,10,20,40].map(lay);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,k=(j*N+i)*4;im.data[k]=clamp(255*(.35*L[4](u,v)+.25*L[3](u,v)+.4*r()),0,255);im.data[k+1]=255*(.4*L[1](u,v)+.3*L[2](u,v)+.3*L[3](u,v));im.data[k+2]=255*(.5*M[0](u,v)+.28*M[1](u,v)+.14*M[2](u,v)+.08*M[3](u,v));im.data[k+3]=255}
 x.putImageData(im,0,0);H3.noise=h3Pic(c,1)}
function h3Pic(c,rep,old){const g=H3.gl,t=old||g.createTexture();g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,rep?g.RGBA8:g.SRGB8_ALPHA8,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);const w=rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 if(H3.aniso)g.texParameterf(g.TEXTURE_2D,H3.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(H3.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t}
// a picture on the sign sheets: returns {l: sheet, uv}. The same key gives the same picture; again = draw it again
function h3Cell(key,w,h,draw,again){const S=H3_PG;let e=S.cell[key];if(e&&!again)return e;if(!e){w=Math.min(H3_SZ,Math.ceil(w));h=Math.min(H3_SZ,Math.ceil(h));let P=null;for(const p of S.pg){for(const s of p.sh)if(h<=s.h&&h>s.h*.6&&s.x+w<=H3_SZ){P=[p,s];break}if(P)break;if(p.y+h<=H3_SZ){const s={y:p.y,h,x:0};p.sh.push(s);p.y+=h;P=[p,s];break}}
  if(!P){if(S.pg.length>=H3_NL-14)return{l:0,uv:[0,1,1,0],full:1};const p={c:h3Cv(H3_SZ,H3_SZ),y:h,sh:[{y:0,h,x:0}],i:14+S.pg.length};S.pg.push(p);P=[p,p.sh[0]]}
  const[p,s]=P;e=S.cell[key]={l:p.i,p,x:s.x,y:s.y,w,h,uv:[(s.x+1)/H3_SZ,(s.y+h-1)/H3_SZ,(s.x+w-1)/H3_SZ,(s.y+1)/H3_SZ]};s.x+=w}
 const g=e.p.c.getContext('2d');g.save();g.beginPath();g.rect(e.x,e.y,e.w,e.h);g.clip();g.clearRect(e.x,e.y,e.w,e.h);g.translate(e.x,e.y);try{draw(g,e.w,e.h)}catch(x){console.error(x)}g.restore();S.dirty.add(e.p);return e}
function h3TexUp(){const S=H3_PG,g=H3.gl;if(!S||(!S.dirty.size&&!S.mip))return;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D_ARRAY,H3.arr);S.dirty.forEach(p=>g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,p.i,H3_SZ,H3_SZ,1,g.RGBA,g.UNSIGNED_BYTE,p.c));S.dirty.clear();S.mip=0;g.generateMipmap(g.TEXTURE_2D_ARRAY)}
// a sign's picture: text on a rounded plate. Returns the cell and how wide it is for a height of 1
function h3SignCell(txt,bg,o){o=o||{};const sz=o.sz||44,H=Math.round(sz*1.7),font=`${o.w||'bold'} ${sz}px "Trebuchet MS",sans-serif`;if(!H3.mc)H3.mc=h3Cv(8,8).getContext('2d');H3.mc.font=font;const w=Math.min(508,Math.ceil(H3.mc.measureText(txt).width+sz*1.1)),k=['s',txt,bg,sz,o.fg||'',o.ed||''].join('|');
 const e=h3Cell(k,w,H,(g,W,Hh)=>{g.fillStyle=bg;g.fillRect(0,0,W,Hh);if(o.ed){g.strokeStyle=o.ed;g.lineWidth=5;g.strokeRect(5,5,W-10,Hh-10)}g.fillStyle=o.fg||'#ffffff';g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,Hh*.53,W-sz*.6)});return{e,k:w/H}}
// ---------- starting up ----------
function h3Init(){if(H3.gl)return true;if(H3.bad)return false;try{const c=document.createElement('canvas');c.id='hd3';const g=c.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!g){H3.bad=1;return false}
  H3.cv=c;H3.gl=g;c.addEventListener('webglcontextlost',e=>{e.preventDefault();H3.lost=1});c.addEventListener('webglcontextrestored',()=>{H3.lost=0;H3.gl=g;try{h3Setup()}catch(x){console.error(x);H3.bad=1}});h3Setup();return true}catch(e){console.error(e);H3.bad=1;H3.gl=null;return false}}
function h3Setup(){const g=H3.gl;H3.town=H3.race=H3.home=null;H3.mdl={};H3.P={a:h3Prog(H3_VTX,H3_FRG),g:h3Prog(H3_GVX,H3_GFR),s:h3Prog(H3_SKV,H3_SKF),x:h3Prog(H3_XVX,H3_XFR),d:h3Prog(H3_SVX,H3_SFR)};h3Tex();
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 H3.sh=[0,1].map(()=>null);H3.va0=g.createVertexArray();
 // the ground's unit square, and the buffer for see-through things
 H3.gq=g.createVertexArray();g.bindVertexArray(H3.gq);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,0,0,0, 0,0,1,0,1, 1,0,0,1,0, 1,0,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,20,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.FLOAT,false,20,12);
 H3.xa=g.createVertexArray();g.bindVertexArray(H3.xa);H3.xb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,H3.xb);[[0,3,g.FLOAT,false,0],[1,4,g.UNSIGNED_BYTE,true,12],[2,2,g.FLOAT,false,16]].forEach(([i,n,t,z,o])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,z,24,o)});g.bindVertexArray(null);H3.X=new H3X();H3.shK=null}
// shadow maps: one close and sharp (drawn every frame), one wide (drawn when you've moved)
function h3ShadowTex(i,n){const g=H3.gl;let s=H3.sh[i];if(s&&s.n==n)return s;if(s){g.deleteTexture(s.t);g.deleteFramebuffer(s.f)}const t=g.createTexture(),f=g.createFramebuffer();g.activeTexture(g.TEXTURE2+i);g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,n,n);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER].forEach(p=>g.texParameteri(g.TEXTURE_2D,p,g.LINEAR));[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T].forEach(p=>g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE));
 g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);g.bindFramebuffer(g.FRAMEBUFFER,null);return H3.sh[i]={t,f,n}}
// ---------- see-through things, gathered each frame and drawn in one go ----------
class H3X{
 constructor(){this.cap=3000;this.buf=new ArrayBuffer(this.cap*24);this.F=new Float32Array(this.buf);this.B=new Uint8Array(this.buf);this.n=0;this.R=[1,0,0];this.U=[0,1,0]}
 v(x,y,z,c,a,u,w){if(this.n>=this.cap){this.cap*=2;const b=new ArrayBuffer(this.cap*24);new Uint8Array(b).set(this.B);this.buf=b;this.F=new Float32Array(b);this.B=new Uint8Array(b)}const i=this.n*6,j=this.n*24;this.F[i]=x;this.F[i+1]=y;this.F[i+2]=z;this.B[j+12]=c[0];this.B[j+13]=c[1];this.B[j+14]=c[2];this.B[j+15]=clamp(a,0,1)*255;this.F[i+4]=u;this.F[i+5]=w;this.n++}
 q(a,b,c,d,col,al,sf){const s=sf?1:9;[[a,-1,-1],[b,1,-1],[c,1,1],[a,-1,-1],[c,1,1],[d,-1,1]].forEach(([p,u,w])=>this.v(p[0],p[1],p[2],col,al,sf?u:s,sf?w:s))}
 // a soft puff facing the camera
 puff(x,y,z,r,c,a){const R=this.R,U=this.U,p=(i,j)=>[x+(R[0]*i+U[0]*j)*r,y+(R[1]*i+U[1]*j)*r,z+(R[2]*i+U[2]*j)*r];this.q(p(-1,-1),p(1,-1),p(1,1),p(-1,1),h3Rgb(c),a,1)}
 // a soft or hard patch lying on the ground, turned by a: half length, half width
 pat(x,z,l,w,a,c,al,y,hard){const s=Math.sin(a),k=Math.cos(a),h=y||.35,p=(i,j)=>[x+k*l*i-s*w*j,h,z+s*l*i+k*w*j];this.q(p(-1,-1),p(1,-1),p(1,1),p(-1,1),h3Rgb(c),al,!hard)}
 // a line on the ground
 ln(x0,z0,x1,z1,w,c,al,y){const l=Math.hypot(x1-x0,z1-z0);if(l<.01)return;this.pat((x0+x1)/2,(z0+z1)/2,l/2,w/2,Math.atan2(z1-z0,x1-x0),c,al,y,1)}
 // a ring on the ground, standing up a little so it reads from low down
 ring(x,z,r,w,c,al,y){const q=h3Rgb(c),n=28,h=y||.6;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,p=(t,k,u)=>[x+Math.cos(t)*k,u,z+Math.sin(t)*k];this.q(p(a,r-w,h),p(b,r-w,h),p(b,r,h),p(a,r,h),q,al);this.q(p(a,r,h),p(b,r,h),p(b,r,h+5),p(a,r,h+5),q,al*.35)}}
 draw(vp){if(!this.n)return;const g=H3.gl,P=H3.P.x;g.useProgram(P.p);g.uniformMatrix4fv(P.u.uVP,false,vp);g.uniform3fv(P.u.uEye,H3.eye);g.uniform4fv(P.u.uFog,H3.fog);g.bindVertexArray(H3.xa);g.bindBuffer(g.ARRAY_BUFFER,H3.xb);g.bufferData(g.ARRAY_BUFFER,this.B.subarray(0,this.n*24),g.DYNAMIC_DRAW);g.enable(g.BLEND);g.depthMask(false);g.disable(g.CULL_FACE);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(-2,-6);g.drawArrays(g.TRIANGLES,0,this.n);g.disable(g.POLYGON_OFFSET_FILL);g.enable(g.CULL_FACE);g.depthMask(true);g.disable(g.BLEND);H3.draws++;this.n=0}
}
// ---------- the recorder: a stand-in for a canvas that listens to the old drawing code ----------
// ground (k=1): keeps every stroke, so the ground can be painted again at any sharpness, one patch at a time.
// live (k=2): keeps nothing but the current position; cars, people and speech bubbles drawn onto it become 3D (hood3dc.js).
class H3G{
 constructor(k){this._h3=k;this.ops=[];this.m=[1,0,0,1,0,0];this.ms=[];this.w=null;this.cl=0;this.txt=[];const D=this.D={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',font:'10px sans-serif',textAlign:'start',textBaseline:'alphabetic',globalAlpha:1};
  Object.keys(D).forEach(p=>Object.defineProperty(this,p,{get:()=>D[p],set:v=>{if(D[p]===v)return;D[p]=v;if(k==1)this.ops.push([0,p,v])},enumerable:true}));this.ss=[];if(!H3G.x)H3G.x=h3Cv(8,8).getContext('2d')}
 pt(x,y){const m=this.m;return[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]}
 ang(){return Math.atan2(this.m[1],this.m[0])}
 scl(){return Math.hypot(this.m[0],this.m[1])}
 bb(b,x,y,p){const q=this.pt(x,y);p=(p||0)*this.scl();if(q[0]-p<b[0])b[0]=q[0]-p;if(q[1]-p<b[1])b[1]=q[1]-p;if(q[0]+p>b[2])b[2]=q[0]+p;if(q[1]+p>b[3])b[3]=q[1]+p;return b}
 M(a,b,c,d,e,f){const m=this.m;this.m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]}
 op(...a){if(this._h3==1)this.ops.push(a)}
 save(){this.ms.push(this.m);this.ss.push(Object.assign({},this.D));this.op(1,'save')}
 restore(){if(!this.ms.length)return;this.m=this.ms.pop();Object.assign(this.D,this.ss.pop());this.op(1,'restore')}
 translate(x,y){this.M(1,0,0,1,x,y);this.op(1,'translate',x,y)}
 rotate(a){const c=Math.cos(a),s=Math.sin(a);this.M(c,s,-s,c,0,0);this.op(1,'rotate',a)}
 scale(x,y){this.M(x,0,0,y,0,0);this.op(1,'scale',x,y)}
 setTransform(a,b,c,d,e,f){this.m=[a,b,c,d,e,f]}
 setLineDash(d){this.op(1,'setLineDash',d.slice())}
 createRadialGradient(...a){return H3G.x.createRadialGradient(...a)}
 createLinearGradient(...a){return H3G.x.createLinearGradient(...a)}
 measureText(t){H3G.x.font=this.D.font;return H3G.x.measureText(t)}
 fillRect(x,y,w,h){if(this._h3!=1)return;const b=[1e9,1e9,-1e9,-1e9];this.bb(b,x,y);this.bb(b,x+w,y+h);this.bb(b,x+w,y);this.bb(b,x,y+h);this.ops.push([2,b,'fillRect',x,y,w,h])}
 strokeRect(x,y,w,h){if(this._h3!=1)return;const b=[1e9,1e9,-1e9,-1e9],l=this.D.lineWidth;this.bb(b,x,y,l);this.bb(b,x+w,y+h,l);this.bb(b,x+w,y,l);this.bb(b,x,y+h,l);this.ops.push([2,b,'strokeRect',x,y,w,h])}
 clearRect(){}drawImage(){}putImageData(){}
 beginPath(){this.p=[];this.pb=[1e9,1e9,-1e9,-1e9]}
 pp(a,x,y,r){if(this._h3!=1||!this.p)return;this.p.push(a);if(x!=null)this.bb(this.pb,x,y,r)}
 closePath(){this.pp(['closePath'])}moveTo(x,y){this.pp(['moveTo',x,y],x,y)}lineTo(x,y){this.pp(['lineTo',x,y],x,y)}
 rect(x,y,w,h){this.pp(['rect',x,y,w,h],x,y);if(this.pb)this.bb(this.pb,x+w,y+h)}
 arc(x,y,r,...a){this.lastArc=[x,y,r];this.pp(['arc',x,y,r,...a],x,y,r)}
 ellipse(x,y,a,b,...c){this.pp(['ellipse',x,y,a,b,...c],x,y,Math.max(a,b))}
 arcTo(x,y,u,v,r){this.pp(['arcTo',x,y,u,v,r],x,y);if(this.pb)this.bb(this.pb,u,v)}
 quadraticCurveTo(x,y,u,v){this.pp(['quadraticCurveTo',x,y,u,v],x,y);if(this.pb)this.bb(this.pb,u,v)}
 bezierCurveTo(x,y,u,v,s,t){this.pp(['bezierCurveTo',x,y,u,v,s,t],x,y);if(this.pb){this.bb(this.pb,u,v);this.bb(this.pb,s,t)}}
 fill(r){if(this._h3!=1||!this.p)return;if(this.eat&&this.eat(this))return;this.ops.push([3,this.pb.slice(),this.p,'fill',r])}
 stroke(){if(this._h3!=1||!this.p)return;const l=this.D.lineWidth*this.scl(),b=this.pb;this.ops.push([3,[b[0]-l,b[1]-l,b[2]+l,b[3]+l],this.p,'stroke'])}
 clip(r){if(this._h3!=1||!this.p)return;this.ops.push([3,null,this.p,'clip',r])}
 fillText(t,x,y){const w=this.measureText(t).width;if(this._h3==1){const b=[1e9,1e9,-1e9,-1e9];this.bb(b,x-w,y,40);this.bb(b,x+w,y,40);this.ops.push([2,b,'fillText',t,x,y])}else this.txt.push({t:String(t),p:this.pt(x,y),f:this.D.font,c:this.D.fillStyle})}
 strokeText(){}
 // paint the part of the ground from (x0, y0) to (x1, y1) onto a real canvas (already moved and scaled to fit)
 play(g,x0,y0,x1,y1){const O=this.ops,st=[];let want={},have={};const flush=()=>{for(const k in want)if(have[k]!==want[k])g[k]=have[k]=want[k]};
  for(let i=0;i<O.length;i++){const o=O[i],k=o[0];if(k==0)want[o[1]]=o[2];else if(k==1){if(o[1]=='save'){flush();g.save();st.push([Object.assign({},want),Object.assign({},have)])}else if(o[1]=='restore'){if(st.length){g.restore();[want,have]=st.pop()}}else g[o[1]](o[2],o[3])}
   else{const b=o[1];if(b&&(b[2]<x0||b[0]>x1||b[3]<y0||b[1]>y1))continue;flush();if(k==2)g[o[2]](o[3],o[4],o[5],o[6]);else{g.beginPath();const p=o[2];for(let j=0;j<p.length;j++){const q=p[j];g[q[0]](q[1],q[2],q[3],q[4],q[5],q[6],...q.slice(7))}if(o[4])g[o[3]](o[4]);else g[o[3]]()}}}
  while(st.length){g.restore();st.pop()}}
}
const H3_LIVE=()=>H3.rec||(H3.rec=new H3G(2));
// ---------- drawing a mesh ----------
const H3_ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),H3_BN=new Float32Array(72*4),H3_QN=new Float32Array(64);
function h3Bind(P,vp){const g=H3.gl;g.useProgram(P.p);H3.cur=P;g.uniformMatrix4fv(P.u.uVP,false,vp);if(P.u.uT)g.uniform1f(P.u.uT,H3.t);g.uniformMatrix4fv(P.u.uM,false,H3_ID);if(P.u.uB)g.uniform4fv(P.u.uB,h3Bones([]).subarray(0,12));if(P.u.uA)g.uniform1i(P.u.uA,0);g.vertexAttrib4f(7,0,0,0,0);g.vertexAttrib4f(8,1,1,1,0);if(P.u.uTint)g.uniform4f(P.u.uTint,0,0,0,0);if(P.u.uFade)g.uniform4f(P.u.uFade,0,0,0,0)}
function h3Bones(B){const o=H3_BN;if(!B.length){o.set(H3I);return o}for(let i=0;i<B.length;i++){const m=B[i];for(let j=0;j<12;j++)o[i*12+j]=m[j]}return o}
// an entity: {m: mesh, M: where (3x4), B: joints, Q: palette colors [[r,g,b,glow]...] by slot}
function h3Draw(e){const g=H3.gl,P=H3.cur,m=e.m,M=e.M;g.uniformMatrix4fv(P.u.uM,false,new Float32Array([M[0],M[4],M[8],0,M[1],M[5],M[9],0,M[2],M[6],M[10],0,M[3],M[7],M[11],1]));if(e.B)g.uniform4fv(P.u.uB,h3Bones(e.B),0,e.B.length*12);
 if(P.u.uQ&&e.Q)g.uniform4fv(P.u.uQ,e.Q);if(P.u.uTint&&e.tint)g.uniform4fv(P.u.uTint,e.tint);g.bindVertexArray(m.va);g.drawElements(g.TRIANGLES,m.k,g.UNSIGNED_INT,0);H3.draws++;H3.tris+=m.k/3;
 if(P.u.uTint&&e.tint)g.uniform4f(P.u.uTint,0,0,0,0);if(e.B)g.uniform4fv(P.u.uB,h3Bones([]).subarray(0,12))}
function h3Pal(a){const o=new Float32Array(64);a.forEach((c,i)=>{if(!c)return;const q=Array.isArray(c)?c:[c,0],r=h3Rgb(q[0]);o[i*4]=h3Lin(r[0]);o[i*4+1]=h3Lin(r[1]);o[i*4+2]=h3Lin(r[2]);o[i*4+3]=q[1]||0});return o}
function h3Planes(m){const p=[],a=(s,i)=>{const q=[m[3]+s*m[i],m[7]+s*m[4+i],m[11]+s*m[8+i],m[15]+s*m[12+i]],l=Math.hypot(q[0],q[1],q[2])||1;p.push(q.map(v=>v/l))};[0,1,2].forEach(i=>{a(1,i);a(-1,i)});return p}
const h3In=(P,c,r)=>{for(let i=0;i<6;i++){const p=P[i];if(p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3]<-r)return false}return true};
// the light, sky and haze for this frame
function h3Light(P){const g=H3.gl,u=P.u,L=H3.sun;g.uniform3fv(u.uEye,H3.eye);g.uniform3fv(u.uSun,L.d);g.uniform3fv(u.uSunC,L.c);g.uniform3fv(u.uSkyC,L.sky);if(u.uGndC)g.uniform3fv(u.uGndC,L.gnd);g.uniform3fv(u.uFogC,L.fog);if(u.uFog)g.uniform4fv(u.uFog,H3.fog);if(u.uT)g.uniform1f(u.uT,H3.t);
 if(u.uS0)g.uniformMatrix4fv(u.uS0,false,H3.s0||H3_ID);if(u.uS1)g.uniformMatrix4fv(u.uS1,false,H3.s1||H3_ID);if(u.uH0)g.uniform1i(u.uH0,2);if(u.uH1)g.uniform1i(u.uH1,3);
 if(u.uLn){const n=Math.min(8,H3.lamps.length);g.uniform1i(u.uLn,n);if(n){const a=new Float32Array(32),b=new Float32Array(32);H3.lamps.slice(0,8).forEach((l,i)=>{a.set([l.x,l.y,l.z,l.r],i*4);b.set([l.c[0],l.c[1],l.c[2],0],i*4)});g.uniform4fv(u.uL,a);g.uniform4fv(u.uLc,b)}}}
H3.lamps=[];H3.fog=new Float32Array([.00035,1,2,1/2048]);
{const n=(x,y,z)=>{const l=Math.hypot(x,y,z);return[x/l,y/l,z/l]};
 H3.SUN={day:{d:n(-.52,.74,.42),c:[1.45,1.28,1.0],sky:[.30,.50,.86],gnd:[.30,.28,.22],fog:[.62,.76,.92],amb:.95},room:{d:n(-.35,.86,.36),c:[.62,.58,.52],sky:[.56,.62,.74],gnd:[.42,.38,.34],fog:[.62,.76,.92],amb:.92}}}
H3.sun=H3.SUN.day;
