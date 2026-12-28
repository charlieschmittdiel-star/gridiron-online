'use strict';
// Golf, part 2 of 4: drawing it. Uses the town's 3D engine (hood3d.js) for light, shadows, trees and people, and adds its
// own ground: a height for every square metre, with grass, sand and mown stripes painted by the graphics card, and real
// blades of grass around you. Also here: the golfer's swing (worked out from where the hands must be), the clubs, the
// cart, the clubhouse, the flags, and all the cameras. Load after golf.js.
const GL3={R:null,K:null,eye:null,at:null,fv:1};
// ---------- shaders ----------
const GL_TVX=`#version 300 es
precision highp float;precision highp sampler2D;layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uK;uniform sampler2D uHt;out vec3 vP;out vec2 vM;
void main(){vec2 m=uK.xy+aP.xy*uK.z;float h=texelFetch(uHt,ivec2(clamp(m+.5,vec2(0.),vec2(1300.5,1100.5))),0).r;vM=m;vP=vec3(m.x,h,m.y)*14.;vP.y-=aP.z*uK.w;gl_Position=uVP*vec4(vP,1.);}`;
const GL_TFR=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 vP;in vec2 vM;uniform sampler2D uA1,uA2,uA3,uD;uniform vec3 uCo[10];uniform vec4 uOp;out vec4 o;`+H3_LIT+`
void main(){vec2 uv=(vM+.5)/vec2(1301.,1101.);vec4 a=texture(uA1,uv),s=(texture(uA2,uv)*255.-128.)/8.,q=texture(uA3,uv);float dP=(q.r*255.-128.)/8.,dT=(q.g*255.-128.)/8.,st=q.b*2.-1.;
 float D=distance(vP,uEye)/14.,w=.035+D*.0013,kn=1.-smoothstep(12.,70.,D),km=1.-smoothstep(60.,260.,D);
 vec3 n1=texture(uD,vM*.37).rgb,n2=texture(uD,vM*.047).rgb,n3=texture(uD,vM*.0051).rgb;vec2 sl=(a.xy-.5)*2.4;vec3 n=normalize(vec3(-sl.x,1.,-sl.y));float gl=0.;
 // the rough: longer and darker further from the fairway, patchy
 float dp=smoothstep(6.,12.,s.x+(n2.g-.5)*9.);vec3 c=mix(uCo[2],uCo[3],dp);c*=(.78+.44*n3.g)*(.84+.32*n2.g)*mix(1.,.52+n1.r*.96,kn*.9);if(uOp.x>.5){float bp=smoothstep(.52,.6,n2.b+n3.g*.25-.12);c=mix(c,uCo[2]*.8,bp*dp*.75);}
 float gn=(n1.g-.5)*.35*kn;
 // fairway, mown in stripes that run with the hole
 float f=1.-smoothstep(-w,w,s.x);if(f>0.){vec3 fc=mix(uCo[0],uCo[1],smoothstep(-.22,.22,st));fc*=(.9+.2*n3.g)*(.94+.12*n2.g)*mix(1.,.8+n1.r*.4,kn);c=mix(c,fc,f);gn*=1.-f*.6;}
 float te=1.-smoothstep(-w,w,dT);if(te>0.){vec3 tc=mix(uCo[0],uCo[1],smoothstep(-.3,.3,sin(vM.x*3.1+vM.y*1.1)))*1.02*mix(1.,.84+n1.r*.32,kn);c=mix(c,tc,te);}
 // the green: shorter still, with a checkerboard of mower lines
 float g=1.-smoothstep(-w,w,s.y),co=1.-smoothstep(-w,w,s.y-1.1);if(co>0.){c=mix(c,uCo[0]*1.06*mix(1.,.86+n1.r*.28,kn),co);}
 if(g>0.){float e1=sin(vM.x*2.6+vM.y*1.5),e2=sin(vM.x*1.5-vM.y*2.6),k=.5+.25*(smoothstep(-.2,.2,e1)+smoothstep(-.2,.2,e2)-1.)*km;vec3 gc=mix(uCo[4],uCo[5],k)*(.95+.1*n3.g)*mix(1.,.92+n1.r*.16,kn);c=mix(c,gc,g);gn*=1.-g*.9;}
 // the path
 float pa=1.-smoothstep(-w,w,dP);if(pa>0.){vec3 pc=uCo[7]*(.86+.28*n2.g)*mix(1.,.8+.4*n1.r,kn);pc*=1.-.25*(1.-smoothstep(0.,.18,-dP));c=mix(c,pc,pa);n=normalize(mix(n,vec3(0.,1.,0.),0.));gn*=1.-pa*.7;}
 // sand: raked, darker under the lip
 float sa=1.-smoothstep(-w,w,s.z);float lip=smoothstep(-.02,.1,s.z)*(1.-smoothstep(.1,.75,s.z));c*=1.-lip*.28*(1.-g);
 if(sa>0.){float rk=sin((vM.x*.8+vM.y*.6+(n2.g-.5)*2.6)*34.)*kn;vec3 sc=uCo[6]*(.93+.14*n2.g)*mix(1.,.86+n1.r*.28,kn)*(1.+rk*.035);sc*=mix(.66,1.,smoothstep(0.,.7,-s.z));c=mix(c,sc,sa);n=normalize(n+vec3(rk*.06,0.,rk*.045)*sa);gn*=1.-sa*.6;}
 // the edge of the water
 float mu=1.-smoothstep(.15,1.5+n2.g,s.w);c=mix(c,vec3(.052,.045,.024)*(1.+n1.r),mu*.8);
 n=normalize(n+vec3(gn,0.,(n1.b-.5)*.35*kn*(gn==0.?0.:gn/((n1.g-.5)*.35*kn+1e-5))));
 c*=mix(1.,.5,a.z*smoothstep(uOp.y*.55,uOp.y*.9,D));
 vec3 l=light(c,vP,n,gl);o=vec4(finish(l,vP),1.);}`;
// blades of grass around the camera: five to a tuft, placed by the graphics card alone
const GL_BVX=`#version 300 es
precision highp float;precision highp sampler2D;precision highp sampler2DShadow;uniform mat4 uVP;uniform vec4 uC;uniform vec4 uB;uniform vec3 uCo[10];uniform vec4 uOp;uniform sampler2D uHt,uA1,uA2,uA3;out vec3 vC;out vec3 vP;`+H3_LIT+`
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hg(vec2 m){ivec2 i=ivec2(floor(m));vec2 f=m-vec2(i);float a=texelFetch(uHt,i,0).r,b=texelFetch(uHt,i+ivec2(1,0),0).r,c=texelFetch(uHt,i+ivec2(0,1),0).r,d=texelFetch(uHt,i+ivec2(1,1),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){int N=int(uC.w);vec2 ce=uC.xy+vec2(float(gl_InstanceID%N),float(gl_InstanceID/N))-uC.w*.5;ce=mod(ce,4096.);float r1=hh(ce),r2=hh(ce+17.3),r3=hh(ce+41.9);vec2 m=(ce+vec2(r1,r2))*uC.z;gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vP=vec3(0.);
 if(m.x<2.||m.y<2.||m.x>1298.||m.y>1098.)return;vec2 uv=(m+.5)/vec2(1301.,1101.);vec4 s=(textureLod(uA2,uv,0.)*255.-128.)/8.,q=textureLod(uA3,uv,0.);float dP=(q.r*255.-128.)/8.,dT=(q.g*255.-128.)/8.;
 if(s.x<.02||s.y<1.15||s.z<.06||s.w<.5||dP<.12||dT<.08)return;float dp=smoothstep(5.,11.,s.x+(r3-.5)*4.);if(uOp.x>.5&&dp>.4&&r3<.82)return;float H=mix(.055,.17,dp)*(.6+.8*r2);if(s.z<.45)H=max(H,.1*(.6+.8*r2));float L=uC.w*.5*uC.z;
 vec2 ey=uEye.xz/14.;float d=distance(m,ey);H*=1.-smoothstep(L*.7,L*.98,d);float bd=distance(m,uB.xy);if(bd<uB.z)H*=.18+.82*smoothstep(uB.z*.35,uB.z,bd);if(H<.012)return;
 int k=gl_VertexID/3,v=gl_VertexID%3;float an=float(k)*2.4+r1*6.283,t=v==2?1.:0.,sd=v==0?-1.:v==1?1.:0.;vec2 dr=vec2(cos(an),sin(an)),sdv=vec2(-dr.y,dr.x);float wd=(.0045+.0009*d)*(.8+.5*r2),bk=.7+.6*hh(ce+float(k)*3.7);vec2 b=m+dr*.045*float(k%3)*(.6+r3)+sdv*sd*wd;float wv=sin(uT*1.9+m.x*.9+m.y*.6)*.22+sin(uT*4.3+m.x*2.1)*.07;b+=(dr*(.25+.35*r2)+vec2(wv,wv*.6))*H*bk*t;
 vec2 sl=(textureLod(uA1,uv,0.).xy-.5)*2.4;vec3 n=normalize(vec3(-sl.x+dr.x*.25,1.,-sl.y+dr.y*.25));vP=vec3(b.x,hg(m)+H*bk*t,b.y)*14.;vec3 c=mix(uCo[2],uCo[3],dp)*(.72+.75*t)*(.8+.45*r3);float sh=shade(vec3(m.x,hg(m)+.05,m.y)*14.,n);vC=c*(mix(uGndC,uSkyC,.85)*uFog.y+uSunC*(.55+.45*dot(n,uSun))*sh);gl_Position=uVP*vec4(vP,1.);}`;
const GL_BFR=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;in vec3 vC;in vec3 vP;out vec4 o;`+H3_LIT+`
void main(){o=vec4(finish(vC,vP),1.);}`;
// ---------- the light ----------
const GL_SUN={d:(()=>{const v=[-.56,.62,.5],l=Math.hypot(...v);return v.map(q=>q/l)})(),c:[1.62,1.36,1.0],sky:[.28,.49,.86],gnd:[.27,.30,.17],fog:[.66,.79,.93],amb:.92};
// ---------- putting a course on the graphics card ----------
function glf3Tex(u,fi,ff,ty,d,near){const g=H3.gl,t=g.createTexture();g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,fi,GLN,GLM,0,ff,ty,d);const f=near?g.NEAREST:g.LINEAR;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,near?f:g.LINEAR_MIPMAP_LINEAR);if(!near)g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
// a square patch of ground at one sharpness, with a skirt hanging down so patches of different sharpness show no gaps
function glf3Grid(n){const g=H3.gl,P=[],I=[],w=n+1;for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)P.push(x/n,y/n,0);const q=(a,b,c,d)=>I.push(a,c,b,b,c,d);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*w+x;q(k,k+1,k+w,k+w+1)}
 const edge=(f,fl)=>{const s=P.length/3;for(let i=0;i<=n;i++){const k=f(i);P.push(P[k*3],P[k*3+1],1)}for(let i=0;i<n;i++){if(fl)q(s+i,s+i+1,f(i),f(i+1));else q(f(i),f(i+1),s+i,s+i+1)}};edge(i=>i,1);edge(i=>n*w+i,0);edge(i=>i*w,0);edge(i=>i*w+n,1);
 const va=g.createVertexArray();g.bindVertexArray(va);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(P),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,12,0);const e=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),g.STATIC_DRAW);g.bindVertexArray(null);return{va,k:I.length,b,e}}
const glfLc=c=>h3Rgb(c).map(h3Lin);
function glf3Free(R){if(!R||!H3.gl||R.K!==H3.mdl)return;const g=H3.gl;R.tx.forEach(t=>g.deleteTexture(t));R.gd.forEach(d=>{g.deleteVertexArray(d.va);g.deleteBuffer(d.b);g.deleteBuffer(d.e)});R.L.concat(R.far).forEach(h3Free)}
// the land outside the course: hills that go up from its edge
function glf3Out(C){const n=glfNoise(C.city.seed+91),m={snow:300,desert:190,pine:150,gold:130,green:80,dry:45,tropic:110}[C.cl]||90;return(x,y)=>{const X=clamp(x,0,GLW),Y=clamp(y,0,GLH),d=Math.hypot(x-X,y-Y),b=glfHt(C,X,Y);return b+(n(x/170,y/170)*14+2)*glfSm(d/220)+(n(x/620+7,y/620)+.42)*m*1.7*glfSm((d-150)/2100)}}
function glf3Build(C){const g=H3.gl,R={C,K:H3.mdl,L:[],far:[],tx:[],gd:[]},N=GLN*GLM,K=C.K,U=GLU;
 // the maps: slope and tree shade; fairway, green, sand and water; path, tee and stripes
 const A=new Uint8Array(N*4),B=new Uint8Array(N*4),D=new Uint8Array(N*4),sh=new Uint8Array(N),sd=GL_SUN.d;
 C.trees.forEach(t=>{const s=t[2],m=GL_TREE[t[3]]||GL_TREE.oak,h=(m[2]||2.4)*s*.55,X=t[0]-sd[0]/sd[1]*h,Y=t[1]-sd[2]/sd[1]*h,r=Math.max(1,(m[3]||.4)*s*1.15),q=Math.ceil(r*1.7),ax=-sd[0],ay=-sd[2],l=Math.hypot(ax,ay);for(let y=-q;y<=q;y++)for(let x=-q;x<=q;x++){const px=Math.round(X)+x,py=Math.round(Y)+y;if(px<0||py<0||px>=GLN||py>=GLM)continue;const u=(x*ax+y*ay)/l/1.5,v=(-x*ay+y*ax)/l,e=1-(u*u+v*v)/(r*r);if(e>0){const i=py*GLN+px;sh[i]=Math.max(sh[i],Math.min(255,e*420))}}});
 const S8=v=>v<-1?0:v>1?255:(v*127.5+127.5)|0;for(let i=0,j=0;i<N;i++,j+=4){A[j]=S8(C.gx[i]/1.2);A[j+1]=S8(C.gy[i]/1.2);A[j+2]=sh[i];A[j+3]=255;B[j]=C.F[i];B[j+1]=C.G[i];B[j+2]=C.S[i];B[j+3]=C.W[i];D[j]=C.P[i];D[j+1]=C.T[i];D[j+2]=C.M[i];D[j+3]=255}
 R.tx=[glf3Tex(4,g.R32F,g.RED,g.FLOAT,C.h,1),glf3Tex(5,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,A),glf3Tex(6,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,B),glf3Tex(7,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,D)];
 R.gd=[60,30,12,4].map(glf3Grid);if(!H3.mdl.glfP){H3.mdl.glfP=h3Prog(GL_TVX,GL_TFR);H3.mdl.glfB=h3Prog(GL_BVX,GL_BFR)}
 R.co=new Float32Array([K.fw[0],K.fw[1],K.ro,K.dr,K.gr[0],K.gr[1],K.sa,'#a9a59b','#000000','#000000'].flatMap(glfLc));
 // which patches there are, and how high they reach
 R.ch=[];const Z=60;for(let y=0;y<GLH;y+=Z)for(let x=0;x<GLW;x+=Z){let lo=1e9,hi=-1e9;for(let j=y;j<=Math.min(GLH,y+Z);j+=4)for(let i=x;i<=Math.min(GLW,x+Z);i+=4){const v=C.h[j*GLN+i];lo=Math.min(lo,v);hi=Math.max(hi,v)}R.ch.push({x,y,c:[(x+Z/2)*U,(lo+hi)/2*U,(y+Z/2)*U],r:Math.hypot(Z*.71*U,(hi-lo)*U/2+20)})}
 R.gr={draw:(G,pl)=>glf3Ground(R,pl),want(){}};
 // trees near and far
 const out=glf3Out(C),r=glfRnd(C.city.seed+5),T=C.trees.map(t=>t),ring=[];for(let i=0;i<1500;i++){const s=r()*4,o=8+Math.pow(r(),1.6)*330;let x,y;const u=r()*1.25-.125;if(s<1){x=u*GLW;y=-o}else if(s<2){x=u*GLW;y=GLH+o}else if(s<3){x=-o;y=u*GLH}else{x=GLW+o;y=u*GLH}if(C.cl=='desert'&&r()<.5)continue;const k=K.tr[(r()*3)|0],q=k=='pine'||k=='snow'?3.2+r()*2:k=='palm'?2+r()*.7:k=='cactus'?1.2+r()*.8:2.6+r()*1.8;ring.push([x,y,q,k,out(x,y)])}
 glf3Trees(R,T.concat(ring));R.L.push(glf3Land(C,out));glf3Water(R,C);glf3Props(R,C,out);return R}
function glf3Trees(R,T){const Ce=new Map(),all={},U=GLU;T.forEach((t,i)=>{const[x,y,s,k,z]=t,v=.88+((i*37)%29)/110,w=((i*13)%7)/60,d=[x*U,z*U-3,y*U,(i*2.4)%6.28,v+w,v,v-w*.5,s*U],q=k+':'+Math.floor(x/110)+':'+Math.floor(y/110);(Ce.get(q)||Ce.set(q,[]).get(q)).push(d);(all[k]=all[k]||[]).push(d)});
 Ce.forEach((v,q)=>{const k=q.split(':')[0],D=[];let a=1e9,b=-1e9,c=1e9,e=-1e9,h=0;v.forEach(d=>{D.push(...d);a=Math.min(a,d[0]);b=Math.max(b,d[0]);c=Math.min(c,d[2]);e=Math.max(e,d[2]);h+=d[1]});const m=h3Many(gc3TreeMesh(k),D);m.c=[(a+b)/2,h/v.length+90,(c+e)/2];m.r=Math.hypot(b-a,e-c)/2+190;m.dmax=k=='palm'?3400:3000;m.tree=1;R.L.push(m)});
 Object.keys(all).forEach(k=>{const D=[];all[k].forEach(d=>{const e=d.slice();if(k=='cactus'||k=='palm')e[7]*=.96;D.push(...e)});const m=h3Many(gc3TreeMesh(k,1),D);m.nosh=1;R.far.push(m)})}
// hills all the way round, and the city's towers in the distance
function glf3Land(C,out){const K=C.K,b=new H3B(6000),U=GLU,n=168,D=[-6,10,34,80,150,250,400,640,980,1450,2050,2700,3300],c0=h3Mix(K.dr,'#1f3d1c',C.cl=='desert'?0:.25),c1=C.cl=='desert'?'#b98a5e':C.cl=='snow'?'#8fa39a':'#2f5a33',c2=C.cl=='snow'?'#eef4f8':C.cl=='desert'?'#c78f63':'#4a7350',cx=GLW/2,cy=GLH/2,pt=(i,j)=>{const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=Math.min(cx/Math.max(1e-6,Math.abs(c)),cy/Math.max(1e-6,Math.abs(s))),q=k+D[j]*(1+.15*Math.abs(Math.sin(2*a)));const x=cx+c*q,y=cy+s*q;return[x,y,out(x,y)-(j?0:1.2)]},P=[];
 for(let j=0;j<D.length;j++){const R=[];for(let i=0;i<n;i++)R.push(pt(i,j));P.push(R)}
 b.grow(n*D.length+D.length,n*D.length*6);for(let j=0;j<D.length;j++)for(let i=0;i<=n;i++){const p=P[j][i%n],e=2+D[j]*.05,gx=(out(p[0]+e,p[1])-out(p[0]-e,p[1]))/(2*e),gy=(out(p[0],p[1]+e)-out(p[0],p[1]-e))/(2*e),h=(p[2]-12)/((C.cl=='snow'?190:140));b.c(j<2?c0:h3Mix(h3Mix(c0,c1,Math.min(1,j/4)),c2,clamp(h*1.2-.15,0,1)),{l:C.cl=='snow'&&h>.5?0:H3L.leaf});b.v(p[0]*U,p[2]*U,p[1]*U,-gx,1,-gy,p[0]/60,p[1]/60)}
 const w=n+1;for(let j=0;j<D.length-1;j++)for(let i=0;i<n;i++){const k=j*w+i;b.t3(k,k+1,k+w);b.t3(k+1,k+w+1,k+w)}
 // downtown, over the trees
 const r=glfRnd(C.city.seed+3),sd=C.mir?-1:1;for(let i=0;i<34;i++){const x=cx+sd*(260+(r()-.5)*760),y=GLH+780+r()*420,q=1-Math.min(1,Math.abs(x-cx-sd*260)/420),h=(34+r()*70+q*q*(70+r()*130)),s=16+r()*20,z=out(x,y)-14;b.c(['#8fa3b5','#a9b6c2','#7f8f9f','#b9aea0','#93a7a4'][(r()*5)|0],{l:H3L.glass,g:120,ts:260});b.cb(x*U,z*U,y*U,s*U,(h+14)*U,s*U*(.7+r()*.5));if(r()<.4)b.c('#6b7785').cb(x*U,(z+h+14)*U,y*U,s*U*.5,9*U,s*U*.5)}
 const m=b.done();m.nosh=1;return m}
function glf3Water(R,C){const U=GLU,K=C.K;C.lakes.forEach(B=>{const b=new H3B(400);b.c(K.wa,{f:200,g:200});const y=B.lv*U;if(B.ln){for(let i=0;i<B.ln.length-1;i++){const p=B.ln[i],q=B.ln[i+1],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=-(q[1]-p[1])/l*(B.w*1.4+2),ny=(q[0]-p[0])/l*(B.w*1.4+2),ex=(q[0]-p[0])/l*1.5,ey=(q[1]-p[1])/l*1.5;b.quad([(p[0]+nx-ex)*U,y,(p[1]+ny-ey)*U],[(q[0]+nx+ex)*U,y,(q[1]+ny+ey)*U],[(q[0]-nx+ex)*U,y,(q[1]-ny+ey)*U],[(p[0]-nx-ex)*U,y,(p[1]-ny-ey)*U])}}
  else{const p=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;let q=5;while(q<120&&glfBlob(B.x+Math.cos(a)*q,B.y+Math.sin(a)*q,B)<3.2)q+=1;p.push([(B.x+Math.cos(a)*q)*U,(B.y+Math.sin(a)*q)*U])}b.flat(p,y)}const m=b.done();m.nosh=1;m.c[1]=y;R.far.push(m)})}
// ---------- drawing the ground ----------
function glf3Ground(R,pl){const g=H3.gl,P=H3.mdl.glfP,e=H3.eye,U=GLU,vp=H3.vp;const bind=Q=>{g.useProgram(Q.p);g.uniformMatrix4fv(Q.u.uVP,false,vp);h3Light(Q);[[4,'uHt'],[5,'uA1'],[6,'uA2'],[7,'uA3']].forEach(([u,n],i)=>{g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,R.tx[i]);if(Q.u[n])g.uniform1i(Q.u[n],u)});if(Q.u.uD){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,H3.noise);g.uniform1i(Q.u.uD,1)}g.uniform3fv(Q.u.uCo,R.co);g.uniform4f(Q.u.uOp,R.C.K.waste?1:0,GL3.rf/14,0,0)};
 bind(P);R.ch.filter(c=>h3In(pl,c.c,c.r)).map(c=>[Math.hypot(c.c[0]-e[0],c.c[1]-e[1],c.c[2]-e[2])-c.r*.75,c]).sort((a,b)=>a[0]-b[0]).forEach(([d,c])=>{const m=d/U*(1/GL3.lod),G=R.gd[m<130?0:m<330?1:m<700?2:3];g.uniform4f(P.u.uK,c.x,c.y,60,m<130?6:m<330?14:34);g.bindVertexArray(G.va);g.drawElements(g.TRIANGLES,G.k,g.UNSIGNED_SHORT,0);H3.draws++;H3.tris+=G.k/3});
 const eh=e[1]/U-glfHt(R.C,e[0]/U,e[2]/U);if(H3.q>=1&&eh<9){const Q=H3.mdl.glfB;bind(Q);const N=[0,90,130,170][H3.q],s=.17;g.uniform4f(Q.u.uC,Math.floor(e[0]/U/s+GL3.fw[0]*N*.32),Math.floor(e[2]/U/s+GL3.fw[1]*N*.32),s,N);const b=GL3.ball;g.uniform4f(Q.u.uB,b?b[0]:-99,b?b[1]:-99,b?b[2]:1,0);g.disable(g.CULL_FACE);g.bindVertexArray(H3.va0);g.drawArraysInstanced(g.TRIANGLES,0,15,N*N);g.enable(g.CULL_FACE);H3.draws++}}
// ---------- the clubhouse, the range, signs, flags and tee markers ----------
function glf3Club(b,C){const U=GLU,c=C.club,ac='#7f1d1d',W=280,D=96,H=62;b.at(c.x*U,c.z*U,c.y*U,Math.PI);b.push(h3T(0,0,0));
 // stone foot, white walls, tall windows
 b.c('#9b948a',{l:H3L.stone,ts:90}).box(-W,-8,-D,W,10,D);b.c('#f3efe6',{l:H3L.siding,ts:60}).box(-W+6,10,-D+6,W-6,H,D-6,'bt');b.c('#dcd6c8').box(-W+2,H-3,-D+2,W-2,H+2,D-2);
 const win=(x,z,s,w,h,y)=>{b.c('#ffffff',{g:60}).box(x-w/2-2,y-2,z-(s>0?0:1.4),x+w/2+2,y+h+2,z+(s>0?1.4:0),'');b.c('#9fc3da',{l:H3L.glass,g:250,e:14});if(s>0)b.quad([x-w/2,y,z+1.8],[x+w/2,y,z+1.8],[x+w/2,y+h,z+1.8],[x-w/2,y+h,z+1.8],[0,1,1,0]);else b.quad([x+w/2,y,z-1.8],[x-w/2,y,z-1.8],[x-w/2,y+h,z-1.8],[x+w/2,y+h,z-1.8],[0,1,1,0]);b.c('#ffffff').box(x-.6,y,z-(s>0?-1.4:2.2),x+.6,y+h,z+(s>0?2.2:-1.4),'').box(x-w/2,y+h*.62,z-(s>0?-1.4:2.2),x+w/2,y+h*.62+1.2,z+(s>0?2.2:-1.4),'')};
 for(let i=-4;i<=4;i++){if(i)win(i*58,D-6,1,34,36,16);win(i*58,-D+6,-1,34,34,18)}[-1,1].forEach(s=>{b.push(h3Ry(s*Math.PI/2));[-44,0,44].forEach(z=>win(z,W-6,1,24,32,18));b.pop()});
 // roof: a long gable with a cross gable in the middle
 const rf=(x0,x1,z0,z1,y,h,col)=>{b.c(col,{l:H3L.shingle,ts:70});const m=(z0+z1)/2;b.quad([x0,y,z1],[x1,y,z1],[x1-34,y+h,m],[x0+34,y+h,m]);b.quad([x1,y,z0],[x0,y,z0],[x0+34,y+h,m],[x1-34,y+h,m]);b.tri([x1,y,z1],[x1,y,z0],[x1-34,y+h,m]).tri([x0,y,z0],[x0,y,z1],[x0+34,y+h,m]);b.c('#efe9dc').box(x0,y-3,z0,x1,y,z1)};
 rf(-W-14,W+14,-D-14,D+14,H+2,58,'#5b4a44');
 b.c('#f3efe6',{l:H3L.siding,ts:60}).box(-62,10,D-10,62,H+14,D+22,'b');b.c('#5b4a44',{l:H3L.shingle,ts:70});b.quad([-74,H+12,D+36],[0,H+66,D+36],[0,H+66,0],[-74,H+12,0]).quad([0,H+66,D+36],[74,H+12,D+36],[74,H+12,0],[0,H+66,0]);b.c('#f3efe6',{l:H3L.siding,ts:60}).tri([-62,H+14,D+22.5],[62,H+14,D+22.5],[0,H+60,D+22.5]);
 b.c('#4a2f1d',{l:H3L.wood,ts:40}).box(-15,10,D+20,15,46,D+23.4,'b');b.c('#f8fafc').box(-17,10,D+20,-15,48,D+24,'b').box(15,10,D+20,17,48,D+24,'b').box(-17,46,D+20,17,49,D+24,'b');b.c('#d4a72c',{g:220}).ball(3,28,D+24,1.2).ball(-3,28,D+24,1.2);
 // the clock tower
 b.c('#f3efe6',{l:H3L.siding,ts:60}).box(-19,H+44,-19,19,H+112,19,'b');b.c('#e8e1d2').box(-22,H+108,-22,22,H+113,22,'');b.c('#5b4a44',{l:H3L.shingle,ts:70});[[-24,24,24,24],[24,24,24,-24],[24,-24,-24,-24],[-24,-24,-24,24]].forEach(q=>b.tri([q[0],H+113,q[1]],[q[2],H+113,q[3]],[0,H+156,0]));b.c('#d4a72c',{g:200}).cyl(0,H+154,0,.9,.4,18,6);
 {const k=h3Cell('glfclock',128,128,(g,w,h)=>{g.fillStyle='#fffdf5';g.fillRect(0,0,w,h);g.strokeStyle='#1f2937';g.lineWidth=7;g.beginPath();g.arc(64,64,56,0,7);g.stroke();g.lineWidth=4;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(64+Math.cos(a)*44,64+Math.sin(a)*44);g.lineTo(64+Math.cos(a)*52,64+Math.sin(a)*52);g.stroke()}g.lineWidth=7;g.beginPath();g.moveTo(64,64);g.lineTo(42,36);g.moveTo(64,64);g.lineTo(90,28);g.stroke()});b.c('#ffffff',{l:k.l,e:40});[0,1,2,3].forEach(i=>{b.push(h3Ry(i*Math.PI/2));b.quad([-13,H+72,19.4],[13,H+72,19.4],[13,H+98,19.4],[-13,H+98,19.4],k.uv);b.pop()})}
 // the porch
 b.c('#b89b74',{l:H3L.wood,ts:80}).box(-W,0,D,W,9.5,D+58,'b');b.c('#5b4a44',{l:H3L.shingle,ts:70});[[-W-6,-60],[60,W+6]].forEach(([a,q])=>b.quad([a,H-14,D+64],[q,H-14,D+64],[q,H+3,D-4],[a,H+3,D-4]));b.c('#efe9dc');[[-W-6,-60],[60,W+6]].forEach(([a,q])=>b.quad([a,H-14.6,D-4],[q,H-14.6,D-4],[q,H-14.6,D+64],[a,H-14.6,D+64]));b.c('#ffffff',{g:40});for(let i=-5;i<=5;i++){if(Math.abs(i)<2)continue;b.cb(i*54,9.5,D+54,5,H-24,5)}[-1,1].forEach(s=>{b.box(s>0?60:-W,22,D+53,s>0?W:-60,24.4,D+55.6);for(let x=66;x<W;x+=7)b.box(s*x-.7,9.5,D+53.6,s*x+.7,22,D+55,'b')});
 b.c('#cfc6b4',{l:H3L.stone,ts:60});[0,1,2].forEach(i=>b.box(-34,-2,D+56,34,9.5-i*3.2,D+62+i*9));
 h3Board(b,C.n.toUpperCase(),ac,0,H+20,D+23.4,13,104,{fg:'#fde68a',ed:'#fde68a',sz:46,e:40});b.pop();
 // flowers, flagpoles, a putting clock, carts waiting in a row
 const r=glfRnd(77);[-1,1].forEach(s=>{for(let i=0;i<34;i++){const x=s*(50+r()*220),z=D+70+r()*12;b.c(['#e11d48','#facc15','#f472b6','#f8fafc','#a855f7'][(r()*5)|0],{f:4}).ball(x,3+r()*3,z,1.8,1.6,1.8,6,4);b.c('#2f7d32',{f:3}).ball(x,1.2,z,3.6,2.8,3.4,6,4)}b.c('#e5e7eb',{g:160}).cyl(s*52,0,D+96,1.4,.9,170,8);b.c(s>0?'#7f1d1d':'#1d4ed8',{f:7}).box(s*52,138,D+95.6,s*52+44,164,D+96.4,'');b.c('#fde68a',{f:7}).box(s*52+10,148,D+95.2,s*52+34,154,D+96.8,'')});
 b.pop()}
function glf3Props(R,C,out){const U=GLU,b=new H3B(9000);glf3Club(b,C);C.solid=[[C.club.x,C.club.y,20.6,12.2]];
 // every hole: a sign, markers on each tee, a bench and a ball washer
 const wh=(x,y,z,f)=>{b.at(x*U,glfHt(C,x,y)*U,y*U,z||0);f();b.pop()};C.signs=[];
 C.H.forEach(H=>{const t=H.tees[0],c=Math.cos(H.a0),s=Math.sin(H.a0),k=H.side,at=(u,v)=>[t.x+c*u-s*v,t.y+s*u+c*v],p=at(2,k*7.4);C.signs.push(p);
  wh(p[0],p[1],H.a0+Math.PI/2,()=>{b.c('#5b3d26',{l:H3L.wood,ts:20}).box(-13,-3,-1.2,-11,24,1.2,'b').box(11,-3,-1.2,13,24,1.2,'b');h3Board(b,`${H.i+1} · ${H.n}`,'#14532d',0,18.5,0,6.6,31,{two:1,fg:'#fefce8',ed:'#d4a72c',sz:40,e:40});h3Board(b,`Par ${H.par} · ${H.yd} yd`,'#fefce8',0,11.4,0,5.2,25,{two:1,fg:'#14532d',sz:36,e:40})});
  H.tees.forEach((q,i)=>{const cc=Math.cos(q.a),ss=Math.sin(q.a);[-1,1].forEach(o=>{const x=q.x+cc*1.4-ss*o*2.6,y=q.y+ss*1.4+cc*o*2.6;wh(x,y,0,()=>b.c(['#1d4ed8','#f8fafc','#dc2626'][i],{g:120}).ball(0,1.2,0,1.6,1.5,1.6,9,6))})});
  const q=at(-3.5,k*6.6);wh(q[0],q[1],H.a0+(k>0?Math.PI:0),()=>{b.c('#8a5a34',{l:H3L.wood,ts:24});b.box(-11,5.4,-3,11,6.2,3,'').box(-11,8,-3.6,11,12,-2.8,'');b.c('#374151').box(-9,0,-2.6,-8,5.4,2.6).box(8,0,-2.6,9,5.4,2.6)});const w=at(-1,k*7.6);wh(w[0],w[1],0,()=>{b.c('#dc2626',{g:120}).cyl(0,0,0,.6,.6,13,7).rb(0,13,0,3.4,5,3.4,1)});
  // 150 yards to go
  if(H.par>3)[-1,1].forEach(o=>{const z=glfAt(H,H.len-150/GL_YD,o*(H.D.w+4.5));if(glfD(C,C.W,z[0],z[1])<1||glfD(C,C.S,z[0],z[1])<.4)return;wh(z[0],z[1],0,()=>{b.c('#f8fafc').cyl(0,0,0,.7,.7,14,8);b.c('#111827').cyl(0,5,0,.75,.75,1.6,8,'t').cyl(0,8,0,.75,.75,1.6,8,'t')})});
  // a rake by every bunker
 });C.bk.forEach((q,i)=>{const a=i*2.4,x=q[0]+Math.cos(a)*q[2]*1.75,y=q[1]+Math.sin(a)*q[2]*1.75;if(glfD(C,C.S,x,y)<.2||glfD(C,C.G,x,y)<1.4)return;wh(x,y,a+1.4,()=>{b.c('#e8d5a5').tube([-9,.9,0],[9,.6,0],.28,.28,5);b.c('#374151').box(8.4,0,-3,9.4,1,3)})});
 // the range: mats, dividers, numbers to aim at
 {const G=C.range,z=G.z;for(let i=-3;i<=3;i++){const x=G.x+i*5.6;b.at(x*U,z*U,G.y*U,0);b.c('#2f7d3a',{l:H3L.cloth,ts:30}).box(-14,0,-13,14,.6,13);b.c('#1f2937').box(-14.8,0,-13.8,14.8,.4,13.8);b.c('#8a5a34',{l:H3L.wood,ts:30}).box(37,0,-12,39,7,14,'');b.c('#facc15',{g:60}).rb(-22,0,8,8,7,8,1.4);b.pop()}G.t=[];[50,100,150,200,250].forEach((yd,i)=>{const x=G.x+(i%2?1:-1)*(i<2?26:30),y=G.y-yd/GL_YD;wh(x,y,0,()=>{b.c('#374151').box(-9,0,-.6,-8,16,.6).box(8,0,-.6,9,16,.6);h3Board(b,yd+'','#facc15',0,15,0,13,30,{two:1,fg:'#111827',sz:60,w:'900',e:60})})});G.gr.forEach((g,i)=>wh(g.x,g.y,0,()=>{b.c('#f8fafc').cyl(0,0,0,.45,.45,32,7);b.c(['#dc2626','#facc15','#2563eb','#f8fafc'][i],{f:6}).box(0,24,-.3,13,32,.3,'')}))}
 const m=b.done();m.r+=30;R.L.push(m);
 // the flagsticks
 const f=new H3B(200);f.c('#f4f4ef',{g:90}).cyl(0,-2,0,.26,.2,32,7);f.c('#dc2626').cyl(0,8,0,.29,.29,4,7,'t').cyl(0,18,0,.28,.28,4,7,'t');R.pin=h3Many(f,new Float32Array(18*8));R.L.push(R.pin);glf3Pins(R)}
function glf3Pins(R){const g=H3.gl,D=[];R.C.H.forEach(H=>D.push(H.pin[0]*GLU,glfHt(R.C,H.pin[0],H.pin[1])*GLU,H.pin[1]*GLU,0,1,1,1,1));g.bindBuffer(g.ARRAY_BUFFER,R.pin.q);g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(D))}
// ---------- the golfer ----------
// A swing is ten moments. For each: where the hands are and which way the club points (x: towards the ball, y: up, z: away
// from the target), then how far the chest and hips have turned, the lean, the slide, the knees and the back heel. Arms
// and legs are worked out from those, so the hands always hold the club and the club always reaches the ball.
const GL_KEY={h:[[5.2,9.7,-.2],[5.6,11.2,6],[2,17.4,8.6],[-1.4,21.6,6.8],[1.6,17,8.2],[4.9,11.2,4],[5.5,9.8,-1.5],[5.2,12,-7.4],[1.4,18.8,-8.4],[-2.4,21.4,-5]],c:[[.55,-.83,0],[.12,.02,1],[-.12,1,.12],[.12,-.14,-1],[-.18,.86,.55],[.05,.12,1],[.55,-.83,0],[.12,.02,-1],[-.1,1,-.2],[-.55,-.35,.76]],
 y:[0,36,70,92,58,22,-16,-50,-88,-116],w:[0,12,30,42,18,-12,-38,-58,-76,-92],l:[33,33,32,31,33,35,34,30,18,5],s:[0,.1,.4,.6,-.2,-.7,-1.1,-1.4,-1.7,-1.9],d:[.75,.75,.8,.8,1,1.1,.75,.55,.4,.3],e:[0,0,0,0,0,.2,.7,1.5,2.3,2.7]};
const glfCr=(K,t)=>{const n=K.length-1,i=clamp(Math.floor(t),0,n-1),u=clamp(t-i,0,1),f=j=>K[clamp(j,0,n)],q=(a,b,c,d)=>.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u),A=f(i-1),B=f(i),C=f(i+1),D=f(i+2);return typeof B=='number'?q(A,B,C,D):B.map((v,j)=>q(A[j],v,C[j],D[j]))};
const glfN=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},glfX=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],glfDt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],glfMp=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
// a bone hanging from O along d, with its front towards hint
const glfBone=(O,d,hint)=>{const y=[-d[0],-d[1],-d[2]],k=glfDt(hint,y);let x=[hint[0]-y[0]*k,hint[1]-y[1]*k,hint[2]-y[2]*k];if(Math.hypot(...x)<1e-3)x=[y[1],-y[0],0];x=glfN(x);const z=glfX(x,y);return[x[0],y[0],z[0],O[0],x[1],y[1],z[1],O[1],x[2],y[2],z[2],O[2]]};
// two bones from S reaching to T, the joint pushed towards pole
function glfLimb(S,T,a,b,pole,hint){let v=[T[0]-S[0],T[1]-S[1],T[2]-S[2]],l=Math.hypot(...v)||1;const d=glfN(v);l=Math.min(l,a+b-.02);const c=clamp((a*a+l*l-b*b)/(2*a*l),-1,1),k=glfDt(pole,d);let p=glfN([pole[0]-d[0]*k,pole[1]-d[1]*k,pole[2]-d[2]*k]);const s=Math.sqrt(1-c*c),u=[d[0]*c+p[0]*s,d[1]*c+p[1]*s,d[2]*c+p[2]*s],J=[S[0]+u[0]*a,S[1]+u[1]*a,S[2]+u[2]*a],e=[S[0]+d[0]*l,S[1]+d[1]*l,S[2]+d[2]*l],w=glfN([e[0]-J[0],e[1]-J[1],e[2]-J[2]]);return[glfBone(S,u,hint),glfBone(J,w,hint)]}
// how far from the ball to stand with each club: [towards the ball, away from the target], and the club's reach
const GL_STAND={};
function glfStand(c){let S=GL_STAND[c.k];if(S)return S;const w=c.k=='pt',L=(c.len-(w?.1:.12))*14,P=glfSwing(0,{club:c,raw:1}),T=P.T,D=T[0]+Math.sqrt(Math.max(4,L*L-(T[1]-.3)**2));S={D,z:c.k=='dr'?-3.6:c.t=='wood'?-2.6:c.t=='iron'?-1.2:w?-1:-.3,L,an:Math.atan2(D-T[0],T[1]-.3)};const q=w?[.5,1.02]:c.k=='dr'?[.75,1.12]:c.k=='h4'?[.5,.88]:c.t=='wood'?[.6,.98]:[.72,.62];S.bx=D+q[0];S.bz=S.z-q[1];return GL_STAND[c.k]=S}
// k: which moment (0-9, between two is fine). o: {club, lh: left-handed, amp: how big a swing, bl: the ball, pt: a putt's sway}
function glfSwing(k,o){const lh=o.lh?-1:1,putt=o.club.k=='pt',amp=o.amp==null?1:o.amp,m=(a)=>glfCr(GL_KEY[a],k);let h,c,yw,wy,ln,sl,dr,he;
 if(putt){const s=o.pt||0;h=[4.9,9.5,s*4.2];c=null;yw=s*10;wy=0;ln=37;sl=0;dr=.8;he=0}
 else{h=m('h');c=glfN(m('c'));yw=m('y');wy=m('w');ln=m('l');sl=m('s');dr=m('d');he=m('e');if(amp<1){const q=k<=3?k:k<6?6-k:k-6,a=.5+.5*amp;const f=q>.01?1-(1-a)*Math.min(1,q):1,H=GL_KEY.h[k<6?0:6];h=h.map((v,i)=>H[i]+(v-H[i])*f);yw*=f;wy*=f;he*=f}}
 const st=putt?2.3:o.club.k=='dr'?4.5:o.club.t=='wood'?4:o.club.t=='iron'?3.5:2.9,R=Math.PI/180,B=[];
 const root=B[0]=h3M(h3T(0,-dr,sl*lh),h3Ry(wy*R*lh)),pel=[0,12.9-dr,sl*lh],ch=B[1]=h3M(h3T(0,13.2-dr,sl*lh),h3M(h3Rz(-ln*R),h3Ry(yw*R*lh)));
 const Sl=glfMp(ch,[0,H3_SH[1],-H3_SH[2]]),Sr=glfMp(ch,[0,H3_SH[1],H3_SH[2]]),RE=9.42;let T=[h[0],h[1],h[2]*lh];
 for(let i=0;i<4;i++)[Sl,Sr].forEach(S=>{const v=[T[0]-S[0],T[1]-S[1],T[2]-S[2]],l=Math.hypot(...v);if(l>RE)T=[S[0]+v[0]*RE/l,S[1]+v[1]*RE/l,S[2]+v[2]*RE/l]});
 if(o.raw)return{T};const Q=glfStand(o.club),bl=o.bl||[Q.D,.3,Q.z*lh];
 let dir;if(putt){const s=o.pt||0;dir=glfN([bl[0]-T[0],bl[1]+.15+s*s*.9-T[1],bl[2]+s*8.6-T[2]])}else{dir=[c[0],c[1],c[2]*lh];const near=k<1?1-glfSm(k/.8):Math.max(0,1-Math.abs(k-6)/.55);if(near>0){const q=glfN([bl[0]-T[0],bl[1]-T[1],bl[2]-T[2]]);dir=glfN(dir.map((v,i)=>v+(q[i]-v)*near))}}
 const a=T.map((v,i)=>v-dir[i]*.45),b=T.map((v,i)=>v+dir[i]*.75),lead=lh>0?a:b,tr=lh>0?b:a,hint=[1,.2,0];
 const L=glfLimb(Sl,lead,4.7,4.7,[-.25,-1,-.55],hint),r=glfLimb(Sr,tr,4.7,4.7,[-.25,-1,.55],hint);B[3]=L[0];B[5]=L[1];B[4]=r[0];B[6]=r[1];
 const hq=glfMp(h3M(h3T(...pel),h3Ry(wy*R*lh)),[0,0,-H3_HIP]),hr=glfMp(h3M(h3T(...pel),h3Ry(wy*R*lh)),[0,0,H3_HIP]),kp=[Math.cos(wy*R),0,Math.sin(wy*R)*lh*.6],back=lh>0?1:-1;
 const ft=(H,sd)=>{const bk=sd==back,y=.86+(bk?he:0),e=[bk?he*.4:0,y,sd*(st-(bk?he*.35:0))];const q=glfLimb(H,e,6.2,5.98,[1,0,sd*.12+(bk?kp[2]*(he/2.7):0)],[1,0,bk?-he*.28*lh:sd*.18]);if(bk&&he>.2){const m=q[1],t=h3Rz(-he*.2);q[1]=h3M(m,t)}return q};const f=ft(hq,-1),g=ft(hr,1);B[7]=f[0];B[9]=f[1];B[8]=g[0];B[10]=g[1];
 // the head stays on the ball until it's gone
 const nk=glfMp(ch,[0,8.5,0]),lk=o.look!=null?o.look:clamp((k-6.3)/1.6,0,1),hy=-1.45*lk*lh+yw*R*lh*.12*(1-lk),hp=-(1-lk)*(putt?.95:.75)-.02;B[2]=h3M(h3T(...nk),h3M(h3Ry(hy),h3Rz(hp)));
 return{B,T,dir,cl:glfBone(T,dir,[.85,.5,0]),nk,look:lk}}
// put the pieces that are only there sometimes (hair, hats, glasses, the watch) on the right joints
const glfOn=(B,on)=>{for(let i=11;i<23;i++)B[i]=!on[i]?H30:i<19?B[2]:i<21?B[1]:i==21?B[5]:B[6];return B};
// ---------- clubs ----------
function glfClubMesh(c,lh,col){return h3Mdl('glfc_'+c.k+(lh?'l':'')+(col||''),()=>{const S=glfStand(c),b=new H3B(900),s=lh?-1:1;b.c('#1b1b1f').cyl(0,-3.6,0,.3,.36,5,8,'b');b.c(c.t=='wood'?'#23272e':'#c9ced6',{g:200}).cyl(0,-S.L+.6,0,.13,.24,S.L-4,7);b.push(h3M(h3T(0,-S.L,0),h3Rz(-S.an)));const m=col||'#cfd4da';
  if(c.k=='pt'){b.c('#1f2937',{g:170}).rb(.5,-.16,s*.35,2.6,.62,1.7,.24);b.c(m,{g:220}).box(-.8,-.16,-s*.5-.12,1.8,.46,-s*.5+.12,'');b.c('#f8fafc').box(.44,.46,-.3,.56,.5,s>0?1.1:-1.1,'')}
  else if(c.t=='wood'){const q=c.k=='dr'?1:c.k=='h4'?.68:.8;b.c(c.k=='dr'?'#15181d':'#1f2733',{g:235}).ball(.75*q,.42*q,s*.42*q,1.35*q,.72*q,1.08*q,14,8,(x,y,z)=>y<-.4?.86:1);b.c(m,{g:200}).push(h3T(.78*q,.42*q,-s*.52*q));b.ball(0,0,0,1.12*q,.6*q,.16,12,6);b.pop();b.c(col||'#dc2626',{g:160}).box(.6*q,1.08*q,-s*.4*q-.1,.9*q,1.16*q,-s*.4*q+.3,'')}
  else{const lo=(18+(c.la-15)*1.5)*Math.PI/180;b.push(h3Rx(-s*lo*.9));b.c(m,{g:225});const p=[[-.3,-.16],[1.25,-.16],[1.72,.12],[1.66,.98],[1.3,1.16],[-.05,.5],[-.3,.3]];const f=(z,fl)=>{b.fan((fl?p:p.slice().reverse()).map(v=>[v[0],v[1],z]),[0,0,fl?1:-1])};f(.13,1);f(-.13,0);for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];b.quad([v[0],v[1],-.13],[u[0],u[1],-.13],[u[0],u[1],.13],[v[0],v[1],.13]);b.quad([u[0],u[1],-.13],[v[0],v[1],-.13],[v[0],v[1],.13],[u[0],u[1],.13])}b.c('#6b7280');for(let i=0;i<4;i++)b.box(.25,.08+i*.2,-s*.15-.01,1.35,.12+i*.2,-s*.15+.01,'');b.pop()}
  b.pop();return b.done()})}
// ---------- the cart ----------
function glfCartMesh(){return h3Mdl('glfcart',()=>{const b=new H3B(5000),PT=(c,o)=>b.c(c||'#ffffff',Object.assign({p:1,g:150},o||{})),W=8.2;
 b.c('#1b1f24').box(-15,4.2,-W+1,15,5.4,W-1,'');PT();const R=(x,y0,y1,w,e)=>[[x,y1,w*.72],[x,y1+(e||.5),0],[x,y1,-w*.72],[x,y1-1.4,-w*.96],[x,(y0+y1)/2,-w],[x,y0,-w*.94],[x,y0,w*.94],[x,(y0+y1)/2,w],[x,y1-1.4,w*.96]];
 b.skin([R(17.4,6.4,8.4,W*.6),R(17.2,5.2,10,W*.86),R(15,4.6,12.4,W),R(11,4.6,14.6,W),R(8.6,4.8,15.6,W*.96),R(8.2,5,15.4,W*.94)]);b.skin([R(-4,4.8,8.6,W*.96),R(-9,4.8,10.6,W),R(-14,4.8,10.8,W),R(-16.6,5.6,9.6,W*.92),R(-17,6.4,8.4,W*.8)]);
 b.c('#2a2f36').box(-5,5.2,-W+.8,8.6,5.8,W-.8,'b');b.c('#e8dcc2',{l:H3L.cloth,ts:16}).rb(-1.6,7.6,0,8.4,2.4,W*1.8,1.1);b.push(h3Rz(.14,-5.6,10,0));b.rb(0,0,0,1.9,7,W*1.8,.8);b.pop();b.c('#1b1f24').box(-4.6,5.4,-W+1.4,2,7.8,W-1.4);
 b.c('#d9dde2',{g:200});[[9.4,15,W*.9,8.4,28],[-7.4,10,W*.94,-8.6,28]].forEach(([x,y,z,X,Y])=>[-1,1].forEach(s=>b.tube([x,y,s*z],[X,Y,s*W*.86],.42,.42,6)));PT('#ffffff',{p:0,g:90}).rb(-.4,28,0,24,1.3,W*2.16,.6);b.c('#c9e3f0',{g:250,e:8});b.c('#d9dde2',{g:200}).tube([9.2,17.6,-W*.88],[9.2,17.6,W*.88],.24,.24,5);
 b.c('#111827').tube([8.4,13.4,-W*.45],[4.6,15.8,-W*.45],.3,.3,6);b.push(h3M(h3T(4.5,15.9,-W*.45),h3Rz(-.95)));for(let i=0;i<14;i++){const a=i/14*6.2832,c=(i+1)/14*6.2832;b.tube([0,Math.cos(a)*2.5,Math.sin(a)*2.5],[0,Math.cos(c)*2.5,Math.sin(c)*2.5],.24,.24,5)}b.box(-.15,-2.4,-.25,.15,2.4,.25,'').box(-.15,-.25,-2.4,.15,.25,2.4,'');b.pop();
 [-1,1].forEach(s=>{b.c('#fffbe6',{g:200,e:90}).rb(16.4,8.2,s*W*.52,1.8,1.7,3,.6);b.c('#dc2626',{g:140,e:40}).rb(-16.7,8,s*W*.62,1,1.5,2.4,.4)});
 // two bags of clubs on the back
 [-1,1].forEach((s,i)=>{b.push(h3Rz(.2,-12.6,9.6,s*3.6));b.c(i?'#7f1d1d':'#1d4ed8',{l:H3L.cloth,ts:12}).cyl(0,0,0,2.1,2.3,12.4,10);b.c('#e5e7eb').cyl(0,11.6,0,2.4,2.4,.9,10);for(let j=0;j<7;j++){const a=j/7*6.28,x=Math.cos(a)*1.3,z=Math.sin(a)*1.3;b.c('#c9ced6',{g:200}).cyl(x,12,z,.13,.13,3+j%3,5);b.c(j%3?'#cfd4da':'#15181d',{g:210}).ball(x+.3,15.4+j%3,z,j%3?.7:1,.6,.5,7,5)}b.pop()});
 h3Wheels(b,[[11,3.7,-W+.6],[11,3.7,W-.6],[-10.6,3.7,-W+.6],[-10.6,3.7,W-.6]],1.5);const m=b.done();m.wh=b.wh;m.L=35;m.h=30;return m})}
const GL_CART=[['White','#f3f4f6'],['Racing green','#166534'],['Fire red','#dc2626'],['Sky blue','#38bdf8'],['Hot pink','#ec4899'],['Gold','#d4a017'],['Black','#111827']];
// a cart sits on the ground under its wheels
function glfCartEnt(C,k,col,st){const m=glfCartMesh(),U=GLU,c=Math.cos(k.a),s=Math.sin(k.a),q=(u,v)=>glfHt(C,k.x+c*u-s*v,k.y+s*u+c*v),f=(q(.8,-.55)+q(.8,.55))/2,b=(q(-.76,-.55)+q(-.76,.55))/2,l=(q(.8,-.55)+q(-.76,-.55))/2,r=(q(.8,.55)+q(-.76,.55))/2,h=(f+b)/2,pt=Math.atan2(f-b,1.56),ro=Math.atan2(l-r,1.1),sp=-((k.o||0)*U/3.7)%(Math.PI*2),B=[H3I];m.wh.forEach((w,i)=>B.push(h3M(h3T(...w),i<2?h3M(h3Ry((k.st||0)*.5),h3Rz(sp)):h3Rz(sp))));const M=h3M(h3Ry(k.a,k.x*U,h*U+(k.bo||0),k.y*U,1),h3M(h3Rz(pt),h3Rx(ro+(k.ln||0))));return{m,M,B,Q:h3Pal([null,col||'#f3f4f6']),x:k.x*U,z:k.y*U,y0:h*U,r:26,top:30,k:'c',h}}
const glfBallMesh=()=>h3Mdl('glfball',()=>{const b=new H3B(400);b.c('#ffffff',{p:1,g:150}).ball(0,0,0,.3,.3,.3,14,10);return b.done()});
const glfDuck=()=>h3Mdl('glfduck',()=>{const b=new H3B(400);b.c('#f8fafc').ball(0,1.4,0,3.2,1.7,1.9,10,7).ball(-2.8,2.4,0,1.2,.8,.7,7,5).ball(2.4,4.2,0,1.2,1.2,1.1,9,6).cyl(2.2,1.8,0,.8,.7,2.2,7,'t');b.c('#f59e0b').ball(3.8,4,0,.9,.35,.55,6,4);b.c('#111827').ball(3,4.6,.7,.2).ball(3,4.6,-.7,.2);return b.done()});
// ---------- the cameras (all in metres until the last line) ----------
const glfLp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
// where the golfer stands to hit this ball: place and facing
function glfSpot(G){const A=G.ad,S=glfStand(A.c),lh=G.lh?-1:1,f=A.a+lh*Math.PI/2,k=1/GLU,c=Math.cos(f),s=Math.sin(f),z=S.bz*lh;return{x:G.ball.x-(c*S.bx-s*z)*k,y:G.ball.y-(s*S.bx+c*z)*k,a:f}}
function glf3Cam(dt){const G=GLF,C=G.C,K=G.cam,h=(x,y)=>glfHt(C,x,y),V=Math.cos,Z=Math.sin;let e,a,fv=1,key,sm=0,see=null;GL3.n=2.2;GL3.see=null;
 if(G.fly){const F=G.fly,H=F.H,L=H.len,u=clamp(F.t/F.T,0,1);key='fly'+H.i;if(u<.72){const s=glfSm(u/.72)*(L-34)-26,p=s<0?[H.ln[0][0]+V(H.a0)*s,H.ln[0][1]+Z(H.a0)*s,H.a0]:glfAt(H,s,0),q=glfAt(H,clamp(s+70,0,L),0),y=h(p[0],p[1])+(H.par==3?15:21)-6*glfSm(u);e=[p[0],Math.max(y,h(p[0],p[1])+7),p[1]];a=[q[0],h(q[0],q[1])+2,q[1]];sm=5}
  else{const w=(u-.72)/.28,an=H.a1+Math.PI-1.25*w,r=34-5*w;e=[H.g[0]+V(an)*r,h(H.g[0],H.g[1])+13-4*w,H.g[1]+Z(an)*r];a=[H.g[0],H.z+.6,H.g[1]];sm=3.4}fv=.95}
 else if(G.fl&&G.fl.t>=0){const F=G.fl,b=F.pos,R=F.R;key='fl'+(K.fp?1:0);if(K.fp&&!F.putt){const n=F.eye,d=Math.hypot(b[0]-n[0],b[2]-n[2]);e=n;fv=clamp(26/Math.max(d,6),.2,1);const el=Math.max(0,b[1]-n[1]);a=[b[0],b[1]+(d<25?0:.3)-Math.min(el*.8,d*fv*.3),b[2]];sm=9}
  else if(F.putt){const c=V(F.a),s=Z(F.a),q=F.back;e=[F.b0[0]*.45+b[0]*.55-c*q,0,F.b0[1]*.45+b[2]*.55-s*q];e[1]=h(e[0],e[2])+F.up;a=[b[0]+c*1.6,b[1]+.1,b[2]+s*1.6];sm=3.2}
  else{const T=F.t,c=V(F.a),s=Z(F.a),up=b[1]-h(b[0],b[2]);if(T<.5){e=F.eye;a=[b[0],b[1]+.5,b[2]];sm=7}else{const v=F.vel,l=Math.hypot(v[0],v[2]),q=clamp(up/25,0,1),slow=clamp(l/16,0,1),hx=l>1.5?v[0]/l:c,hz=l>1.5?v[2]/l:s;F.hd=F.hd||[c,s];const kk=1-Math.exp(-dt*2.2);F.hd=[F.hd[0]+(hx-F.hd[0])*kk,F.hd[1]+(hz-F.hd[1])*kk];const n=5.5+7*slow+3*q,lft=2+3.2*slow+q*2.5;e=[b[0]-F.hd[0]*n,Math.max(b[1]-up*.12+lft,h(b[0]-F.hd[0]*n,b[2]-F.hd[1]*n)+1.7),b[2]-F.hd[1]*n];a=[b[0]+F.hd[0]*(3+9*slow),b[1]+.4-up*.16*(v[1]<0?1:0),b[2]+F.hd[1]*(3+9*slow)];sm=4.2}}}
 else if(G.ad){const A=G.ad,B=G.ball,c=V(A.a),s=Z(A.a),bh=B.h,putt=A.s=='putt',lh=G.lh?-1:1,sw=A.k>.05;
  if(K.tgt&&!sw&&A.pv){key='tgt';const q=putt?G.pin:A.pv.carry,d=putt?3.2:Math.min(24,8+A.d*.12);e=[q[0]-c*d,0,q[1]-s*d];e[1]=Math.max(h(e[0],e[2])+(putt?1.6:d*.62),h(q[0],q[1])+(putt?1.4:d*.55));a=[q[0]+c*2,h(q[0],q[1])+.4,q[1]+s*2];if(!putt){const pd=Math.hypot(G.pin[0]-q[0],G.pin[1]-q[1]);if(pd<45)a=[(q[0]*1.3+G.pin[0]*.7)/2,h(q[0],q[1])+.4,(q[1]*1.3+G.pin[1]*.7)/2]}}
  else if(K.fp){const p=glfSpot(G);key='afp';A.lk=(A.lk||0)+((sw||A.dn?1:0)-(A.lk||0))*(1-Math.exp(-dt*(sw?9:5)));e=[p.x+V(p.a)*.16,h(p.x,p.y)+(putt?1.5:1.6),p.y+Z(p.a)*.16];const d=putt?Math.max(2.5,A.d):30,up=putt?-e[1]+h(B.x+c*d,B.y+s*d):-1.6+K.apit*14+(putt?0:clamp((A.pv?h(A.pv.carry[0],A.pv.carry[1]):e[1])-bh,-14,14)/Math.max(30,A.d)*30);const f=[e[0]+c*d,e[1]+up,e[2]+s*d],g=[B.x-c*.1,bh+.12,B.y-s*.1];a=glfLp([e[0]+(f[0]-e[0])/d,e[1]+(f[1]-e[1])/d,e[2]+(f[2]-e[2])/d],glfLp(e,g,1/Math.hypot(g[0]-e[0],g[1]-e[1],g[2]-e[2])),A.lk);fv=1.12;GL3.n=1.1}
  else{key='adr'+(putt?1:0);const d=(putt?clamp(2.9+A.d*.13,3.1,5.2):6.1)*(K.az||1),up=(putt?1.35+d*.12:1.8)+K.apit*d*.6,sd=(putt?.42:.62)*lh,tz=A.pv?h(A.pv.carry[0],A.pv.carry[1])-bh:0;e=[B.x-c*d-s*sd,0,B.y-s*d+c*sd];e[1]=Math.max(bh+up,h(e[0],e[2])+.7);const L=putt?clamp(A.d*.55,1.6,7):30;a=[B.x+c*L-s*sd*(putt?.35:.9),bh+(putt?-.1:clamp(tz/Math.max(30,A.d)*30,-4,5)-1.5-K.apit*8),B.y+s*L+c*sd*(putt?.35:.9)];fv=putt?.86:.92}}
 else if(G.m=='cart'){const k=G.cart;K.off*=Math.exp(-dt*(Math.abs(k.v)>1.5&&K.free>1.2?2:0));K.free+=dt;K.cy=K.cy==null?k.a:K.cy+glfAng(k.a-K.cy)*(1-Math.exp(-dt*4.5));if(K.fp){key='cfp';const y=k.a+K.off,x=k.x+V(k.a)*.2-Z(k.a)*-.24,q=k.y+Z(k.a)*.2+V(k.a)*-.24;e=[x,(k.gh==null?h(k.x,k.y):k.gh)+1.62,q];const P=K.pit*.7-.22;a=[e[0]+V(y)*V(P),e[1]-Z(P),e[2]+Z(y)*V(P)];fv=1.12;GL3.n=1.2}
  else{key='car';const y=K.cy+K.off,P=clamp(K.pit,.05,1.2),d=6.6*K.zm;e=[k.x-V(y)*V(P)*d,h(k.x,k.y)+1.3+Z(P)*d,k.y-Z(y)*V(P)*d];a=[k.x+V(y)*2.2,h(k.x,k.y)+1.5,k.y+Z(y)*2.2];see=[k.x,h(k.x,k.y)+1,k.y]}}
 else{const p=G.me,y=K.yaw,g=G.meh==null?h(p.x,p.y):G.meh;if(K.fp){key='wfp';const bob=p.A*Math.abs(Z(p.ph))*.035;e=[p.x,g+1.72+bob,p.y];const P=K.pit*.9-.24;a=[e[0]+V(y)*V(P),e[1]-Z(P),e[2]+Z(y)*V(P)];fv=1.1;GL3.n=1.2}
  else{key='wlk';const P=clamp(K.pit,-.05,1.25),d=4.4*K.zm;e=[p.x-V(y)*V(P)*d-Z(y)*.35,g+1.5+Z(P)*d,p.y-Z(y)*V(P)*d+V(y)*.35];a=[p.x-Z(y)*.35,g+1.45,p.y+V(y)*.35];see=[p.x,g+1,p.y]}}
 // smooth it, and glide from one kind of camera to the next
 if(key!=K.key){const far=!K.e||Math.hypot(K.e[0]-e[0],K.e[2]-e[2])>70||K.cut;K.fr=far?null:[K.e,K.a,K.f];K.bt=0;if(far){K.se=e;K.sa=a}else if(sm){K.se=K.e;K.sa=K.a}K.key=key;K.cut=0}
 if(sm){const q=1-Math.exp(-dt*sm);K.se=glfLp(K.se||e,e,q);K.sa=glfLp(K.sa||a,a,Math.min(1,q*1.5));e=K.se;a=K.sa}
 if(K.fr&&!sm){K.bt+=dt;const u=glfSm(K.bt/.65);if(u>=1)K.fr=null;else{e=glfLp(K.fr[0],e,u);a=glfLp(K.fr[1],a,u);fv=K.fr[2]+(fv-K.fr[2])*u}}else if(sm&&K.f)fv=K.f+(fv-K.f)*(1-Math.exp(-dt*6));
 const lo=h(e[0],e[2])+(K.fp?.3:.45);if(e[1]<lo)e=[e[0],lo,e[2]];if(K.shk>0){K.shk-=dt;const q=K.shk*.12;a=[a[0]+(Math.random()-.5)*q,a[1]+(Math.random()-.5)*q,a[2]+(Math.random()-.5)*q]}
 K.e=e;K.a=a;K.f=fv;if(innerWidth<innerHeight)fv*=1.25;H3.eye=e.map(v=>v*GLU);H3.at=a.map(v=>v*GLU);H3.fv=fv;const dx=a[0]-e[0],dz=a[2]-e[2],l=Math.hypot(dx,dz)||1;GL3.fw=[dx/l,dz/l];if(see)GL3.see=[see[0]*GLU,see[1]*GLU,see[2]*GLU,34];else GL3.see=[0,0,0,14];GL3.key=key}
// ---------- see-through things: the shot's path, trails, rings, the green's slope, splashes ----------
function glfRib(X,p,w,col,al){const e=H3.eye;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],vx=a[0]-e[0],vy=a[1]-e[1],vz=a[2]-e[2];let nx=dy*vz-dz*vy,ny=dz*vx-dx*vz,nz=dx*vy-dy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-6)continue;const wa=Math.max(w,Math.hypot(vx,vy,vz)*.0011)/l;nx*=wa;ny*=wa;nz*=wa;const k=typeof al=='function'?al(i/(p.length-1)):al;if(k>.004)X.q([a[0]-nx,a[1]-ny,a[2]-nz],[b[0]-nx,b[1]-ny,b[2]-nz],[b[0]+nx,b[1]+ny,b[2]+nz],[a[0]+nx,a[1]+ny,a[2]+nz],col,k)}}
// a ring that lies on the ground, whatever the ground does
function glfRing(X,x,y,r,w,c,al,n){const C=GLF.C,U=GLU;n=n||30;const q=h3Rgb(c),P=(a,k)=>{const X0=x+Math.cos(a)*k,Y0=y+Math.sin(a)*k;return[X0*U,(glfHt(C,X0,Y0)+.05)*U,Y0*U]};for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;X.q(P(a,r-w),P(b,r-w),P(b,r),P(a,r),q,al)}}
function glfDisc(X,x,y,r,c,al,n,lift){const C=GLF.C,U=GLU;n=n||16;const q=h3Rgb(c),L=lift==null?.03:lift,P=(a,k)=>{const X0=x+Math.cos(a)*k,Y0=y+Math.sin(a)*k;return[X0*U,(glfHt(C,X0,Y0)+L)*U,Y0*U]},o=[x*U,(glfHt(C,x,y)+L)*U,y*U];for(let i=0;i<n;i++)X.q(o,P(i/n*6.2832,r),P((i+1)/n*6.2832,r),o,q,al)}
function glfPuff(x,h,y,n,c,o){const L=GLF.pt;o=o||{};for(let i=0;i<n&&L.length<420;i++){const a=Math.random()*6.28,s=Math.random();L.push({x:x+(Math.random()-.5)*(o.w||.1),y:y+(Math.random()-.5)*(o.w||.1),h:h+Math.random()*.05,vx:Math.cos(a)*s*(o.sp||1)+(o.dx||0)*(.4+Math.random()*.8),vy:Math.sin(a)*s*(o.sp||1)+(o.dy||0)*(.4+Math.random()*.8),vh:(o.up||2)*(.4+Math.random()*.8),r:(o.r||.03)*(.6+Math.random()*.8),c:Array.isArray(c)?c[(Math.random()*c.length)|0]:c,t:0,l:(o.l||.8)*(.6+Math.random()*.7),g:o.g==null?9.8:o.g,gr:o.gr||0})}}
function glf3Fx(X,dt){const G=GLF,C=G.C,U=GLU,e=H3.eye,h=(x,y)=>glfHt(C,x,y),t=G.t,dst=(x,y)=>Math.hypot(x*U-e[0],y*U-e[2])/U;
 // flags and cups
 C.H.forEach((H,i)=>{const p=H.pin,d=dst(p[0],p[1]);if(d>900)return;const z=h(p[0],p[1]),on=G.H&&G.H.i==i&&G.m!='range',wa=G.wind.a,fl=1.0+Math.min(1,G.wind.v/7)*.35,n=d<160?6:2,L=.62*(d>220?1.5:1),Hh=.42*(d>220?1.5:1),top=z+2.24,c0=on?[220,38,38]:i%2?[245,245,240]:[250,204,21],P=(j,k)=>{const u=j/n,dr=(1-fl/1.4)*u*.7,w=Math.sin(t*7-u*5+i)*.07*u;return[(p[0]+Math.cos(wa)*L*u*(.8+.2*fl)-Math.sin(wa)*w)*U,(top-k*Hh-dr*L)*U,(p[1]+Math.sin(wa)*L*u*(.8+.2*fl)+Math.cos(wa)*w)*U]};
  for(let j=0;j<n;j++){const s=.82+.22*Math.sin(t*7-j/n*5+i+1);X.q(P(j,1),P(j+1,1),P(j+1,0),P(j,0),c0.map(v=>Math.min(255,v*s)),1)}
  if(d<70){glfDisc(X,p[0],p[1],.088,'#f8fafc',.9,20,.006);glfDisc(X,p[0],p[1],.072,'#10140d',1,20,.009)}
  if(on&&G.R&&d>14&&!G.fl)glfRing(X,p[0],p[1],.9+.12*Math.sin(t*3),.1,'#ffffff',.22)});
 // ducks leave a ripple
 // the putting grid: lines a metre apart, and beads that run downhill
 if(G.ad&&G.ad.s=='putt'&&G.opt.grid&&!G.fl){const b=G.ball,p=G.pin,mx=(b.x+p[0])/2,my=(b.y+p[1])/2,D=Math.hypot(b.x-p[0],b.y-p[1]),r=Math.min(15,D/2+2.5),a=G.ad.a,ca=Math.cos(a),sa=Math.sin(a),wl=Math.min(r,3.5+D*.12),nu=Math.ceil(r),nv=Math.ceil(wl),W=(u,v)=>[mx+ca*u-sa*v,my+sa*u+ca*v],al=q=>.2*Math.max(0,1-Math.abs(q));
  const pt=(u,v)=>{const w=W(u,v);return[w[0]*U,(h(w[0],w[1])+.018)*U,w[1]*U]},wd=.008*U,ok=(u,v)=>{const w=W(u,v);return glfD(C,C.G,w[0],w[1])<.2};
  const seg=(A,B)=>{const dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*wd,nz=dx/l*wd;X.q([A[0]-nx,A[1],A[2]-nz],[B[0]-nx,B[1],B[2]-nz],[B[0]+nx,B[1],B[2]+nz],[A[0]+nx,A[1],A[2]+nz],[255,255,255],.3)};
  for(let i=-nu;i<nu;i++)for(let j=-nv;j<=nv;j++){if(ok(i,j)&&ok(i+1,j))seg(pt(i,j),pt(i+1,j));if(j<nv&&ok(i,j)&&ok(i,j+1))seg(pt(i,j),pt(i,j+1))}
  for(let i=-nu;i<nu;i++)for(let j=-nv;j<nv;j++){const w=W(i+.5,j+.5);if(glfD(C,C.G,w[0],w[1])>-.2)continue;const g=glfGr(C,w[0],w[1]),s=Math.hypot(g[0],g[1]);if(s<.004)continue;const k=clamp(s/.05,0,1),u=((t*(.25+s*22)+(i*7+j*13)*.17)%1+1)%1,x=w[0]-g[0]/s*(u-.5)*.9,y=w[1]-g[1]/s*(u-.5)*.9,c=k<.35?'#7dd3fc':k<.7?'#fde047':'#fb7185';glfDisc(X,x,y,.028+.02*k,c,.95*Math.sin(u*Math.PI),7,.03)}}
 // where the shot should go
 if(G.ad&&G.ad.pv&&!G.fl&&!(G.ad.phase=='thru')){const A=G.ad,R=A.pv,p=R.p,as=G.opt.as,N=p.length/3;if(A.s=='putt'){if(as<2){const q=[],lim=as==0?N:Math.min(N,Math.round(N*.35));for(let i=0;i<lim;i+=2)q.push([p[i*3]*U,(p[i*3+1]+.025)*U,p[i*3+2]*U]);for(let i=0;i<q.length-1;i++){const s=((i*.5-t*6)%6+6)%6;if(s<3.4)glfRib(X,[q[i],q[i+1]],.24,[253,224,71],.85)}if(as==0)glfRing(X,R.x,R.y,.14,.035,'#fde047',.9,18)}else{const c=Math.cos(A.a),s=Math.sin(A.a);glfRib(X,[[(G.ball.x+c*.3)*U,(G.ball.h+.03)*U,(G.ball.y+s*.3)*U],[(G.ball.x+c*1.3)*U,(h(G.ball.x+c*1.3,G.ball.y+s*1.3)+.03)*U,(G.ball.y+s*1.3)*U]],.2,[255,255,255],.7)}}
  else{const ci=R.ci||N-1;if(as<2){for(let i=5;i<ci;i+=5){const k=i/ci,d=Math.hypot(p[i*3]*U-e[0],p[i*3+1]*U-e[1],p[i*3+2]*U-e[2]);X.puff(p[i*3]*U,p[i*3+1]*U,p[i*3+2]*U,Math.max(.5,d*.0028),R.blk>2.5?'#fb7185':'#ffffff',.34+.4*k)}}const q=R.carry,rr=clamp(A.d*.028,1.2,5.5)*(as==0?.8:1);glfRing(X,q[0],q[1],rr,rr*.13,R.wet||R.ob?'#ef4444':'#fde047',.85);glfRing(X,q[0],q[1],rr*(.35+.3*((t*.7)%1)),.12,'#ffffff',.6*(1-(t*.7)%1));if(as==0&&Math.hypot(R.x-q[0],R.y-q[1])>2.5&&!R.wet){const z=[];for(let i=ci;i<N;i+=3)z.push([p[i*3]*U,(p[i*3+1]+.08)*U,p[i*3+2]*U]);glfRib(X,z,.6,[253,224,71],.5);glfRing(X,R.x,R.y,.7,.2,'#fde047',.85,18)}}}
 // the ball in the air: a trail, and its shadow
 if(G.fl&&G.fl.t>=0){const F=G.fl,p=F.R.p,i=Math.min(p.length/3-1,Math.floor(F.t*60)),b=F.pos,c=h3Rgb(G.tr||'#ffffff');if(!F.putt){const q=[],st=Math.max(0,i-150);for(let j=st;j<=i;j+=3)q.push([p[j*3]*U,(p[j*3+1]+.03)*U,p[j*3+2]*U]);if(q.length>1)glfRib(X,q,.42*(F.gd>2?1.5:1),c,u=>.75*u*u);if(F.gd>=3)for(let j=0;j<2;j++){const k=Math.max(0,i-((Math.random()*24)|0))*3;X.puff(p[k]*U+(Math.random()-.5)*4,p[k+1]*U+(Math.random()-.5)*4,p[k+2]*U,1+Math.random()*2,'#fde68a',.7)}}else if(F.t>.1){const q=[];for(let j=0;j<=i;j+=3)q.push([p[j*3]*U,(p[j*3+1]+.02)*U,p[j*3+2]*U]);if(q.length>1)glfRib(X,q,.12,c,.35)}
  const up=b[1]-h(b[0],b[2]);if(up>.03)glfDisc(X,b[0],b[2],.09+Math.min(1.1,up*.045),'#04140a',.5*Math.max(.35,1-up/40),12)}
 // a marker over the ball when you're away from it
 if(G.R&&!G.fl&&!G.ad&&G.m!='range'&&!G.done){const b=G.ball,d=dst(b.x,b.y),q=2.2+.35*Math.sin(t*3)+d*.012;if(d>4)for(let i=0;i<7;i++){const k=i/7;X.puff(b.x*U,(b.h+.25+k*q)*U,b.y*U,Math.max(.9,d*.045)*(.5+.5*k),'#fde047',.5*(1-k*.6))}if(d>1.2)glfRing(X,b.x,b.y,.5+.07*Math.sin(t*4)+d*.004,.08+d*.0012,'#fde047',.85,20)}
 (G.dv||[]).forEach(d=>{if(dst(d[0],d[1])<60)glfDisc(X,d[0],d[1],d[2],d[3],.8,7,.012)});
 // bits: grass, sand, water
 G.pt=G.pt.filter(p=>(p.t+=dt)<p.l);G.pt.forEach(p=>{p.vh-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;p.r+=p.gr*dt;X.puff(p.x*U,p.h*U,p.y*U,p.r*U,p.c,.9*(1-p.t/p.l))});
 (G.rg||[]).forEach(q=>{q.t+=dt;const k=q.t/q.l;if(k<1&&k>0){const c=h3Rgb('#ffffff'),r=q.r*k,n=24,y=(q.h+.03)*U;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,P=(w,z)=>[(q.x+Math.cos(w)*z)*U,y,(q.y+Math.sin(w)*z)*U];X.q(P(a,r*.9),P(b,r*.9),P(b,r),P(a,r),c,.6*(1-k))}}});G.rg=(G.rg||[]).filter(q=>q.t<q.l);
 // confetti for the big ones
 if(G.conf>0){G.conf-=dt;if(Math.random()<.8){const b=G.pin,a=Math.random()*6.28;for(let i=0;i<3;i++)glfPuff(b[0]+Math.cos(a)*2,h(b[0],b[1])+.4,b[1]+Math.sin(a)*2,2,['#f43f5e','#facc15','#22c55e','#38bdf8','#a855f7'],{up:7,sp:2.2,r:.05,l:2.2,g:4})}}}
// ---------- everybody and everything that moves ----------
const GL_NPC=[{skin:'#e0ac86',hair:'#5a3a22',shirt:'#f8fafc',pants:'#94a3b8',hat:'cap',hatC:'#1d4ed8'},{skin:'#7a4a2b',hair:'#17110d',shirt:'#f472b6',pants:'#f8fafc'},{skin:'#c68863',hair:'#1f1a17',shirt:'#facc15',pants:'#1e3a8a',hat:'cap',hatC:'#f8fafc'},{skin:'#f1c9a5',hair:'#b9b9b9',shirt:'#16a34a',pants:'#d6c7a1',hat:'bucket',hatC:'#f8fafc'}];
function glf3Golfer(E,x,y,a,look,o){const U=GLU,z=glfHt(GLF.C,x,y),e=h3Person(x*U,y*U,a,0,look,{A:0},1,z*U),w=h3Who(look),S=glfSwing(o.k,o);e.B=glfOn(S.B,w.on);if(o.fp)for(let i=0;i<21;i++)if(i!=5&&i!=6||o.away)e.B[i]=H30;if(o.fp&&o.away)e.B[21]=e.B[22]=H30;e.r=60;e.y0=z*U;E.push(e);const M=h3M(e.M,S.cl);if(!(o.fp&&o.away))E.push({m:glfClubMesh(o.club,o.lh,o.col),M,x:x*U,z:y*U,y0:z*U,r:40,top:40});return[S,e]}
function glf3Ents(dt){const G=GLF,C=G.C,U=GLU,E=[],K=G.cam,h=(x,y)=>glfHt(C,x,y),e0=H3.eye,near=(x,y,d)=>Math.hypot(x*U-e0[0],y*U-e0[2])<d*U;
 // you: swinging, driving or walking
 if(G.ad||(G.fl&&G.fl.t<G.fl.hold&&G.fl.sp)){const A=G.ad||G.fl.A,p=G.fl?G.fl.sp:glfSpot(G),fp=K.fp&&(GL3.key=='afp'||GL3.key=='fl1'&&!G.fl.putt),S=glfStand(A.c),lz=(G.fl?G.fl.b0h:G.ball.h)-h(p.x,p.y),o={k:A.k||0,club:A.c,lh:G.lh,amp:A.amp,pt:A.pt,bl:[S.D,.3+lz*U,(S.z+(G.fl?0:A.s=='putt'?1.1*Math.max(0,1-Math.abs(A.pt||0)*4)*(A.phase=='aim'?1:0):2*Math.max(0,1-(A.k||0)*1.2)))*(G.lh?-1:1)],fp,away:G.fl?G.fl.t>.45:(A.lk||0)<.3,col:G.ccol};G.me.x=p.x;G.me.y=p.y;G.me.a=p.a;glf3Golfer(E,p.x,p.y,p.a,HD.look,o)}
 else if(G.m=='cart'){const k=G.cart,c=Math.cos(k.a),s=Math.sin(k.a),x=k.x-c*.16+s*.27,y=k.y-s*.16-c*.27,q=glfCartEnt(C,k,G.kcol);k.gh=q.h/1;const p=h3Person(x*U,y*U,k.a,0,HD.look,{A:0,sit:9.6,drive:1,t:G.t},1,0);p.M=h3M(q.M,h3T(-2.2,0,-3.8));p.y0=q.y0;p.r=50;if(K.fp){[1,2,11,12,13,14,15,16,17,18,19,20].forEach(i=>p.B[i]=H30)}E.push(p)}
 else if(!(K.fp&&GL3.key=='wfp')){const m=G.me,z=G.meh==null?h(m.x,m.y):G.meh,p=h3Person(m.x*U,m.y*U,m.a,m.ph,HD.look,{A:m.A,run:m.run||0,t:G.t,wave:G.wave>0?1:0},1,z*U);p.y0=z*U;p.r=50;E.push(p)}
 if(near(G.cart.x,G.cart.y,700))E.push(glfCartEnt(C,G.cart,G.kcol));
 // the ball (never smaller than a dot you can see)
 const ball=(x,z,y,col)=>{const d=Math.hypot(x*U-e0[0],z*U-e0[1],y*U-e0[2]),px=d*2*Math.tan(H3.fv/2)/innerHeight,k=Math.max(1.08,px*2/.3);E.push({m:glfBallMesh(),M:[k,0,0,x*U,0,k,0,z*U+.3*k,0,0,k,y*U],Q:h3Pal([null,[col||'#ffffff',.25]]),x:x*U,z:y*U,y0:z*U,r:20,top:20})};
 if(G.fl&&G.fl.t>=0){if(!(G.fl.end&&(G.fl.R.wet||G.fl.R.holed)))ball(G.fl.pos[0],G.fl.pos[1],G.fl.pos[2],G.bcol)}else if(!G.done&&(G.R||G.m=='range')&&!G.sunk)ball(G.ball.x,G.ball.h,G.ball.y,G.bcol);
 // people practising on the range
 if(near(C.range.x,C.range.y,150)){G.np=G.np||[-2,-1,2].map((i,j)=>({x:C.range.x+i*5.6,t:j*2.3,c:GL_CLUBS[[0,6,9][j]],w:GL_NPC[j]}));G.np.forEach((n,j)=>{n.t+=dt;const T=n.t%7.5,k=T<1.6?0:T<2.5?3*glfSm((T-1.6)/.9):T<2.62?3:T<2.9?3+3*((T-2.62)/.28)**1.6:T<3.7?6+3*glfSm((T-2.9)/.7):T<5.4?9:9*(1-glfSm((T-5.4)/.8)),S=glfStand(n.c);if(T<n.lt){n.f=null}n.lt=T;const by=C.range.y-.6,bx=n.x;if(T>2.9&&!n.f){const L=glfFor(n.c,'straight',999,1);n.f=glfFollow(C,glfBall(bx,by,C.range.z+.03,-Math.PI/2+(Math.random()-.5)*.14,L.la,L.v*(.9+Math.random()*.1),L.sp,(Math.random()-.5)*12),{seed:Math.random()*1e5|0});if(typeof glfSnd=='function'&&near(bx,by,40))glfSnd('hit',n.c,.25)}
   glf3Golfer(E,bx-S.bx/U,by-S.bz/U,0,n.w,{k:T>5.4&&T<6.2?9*(1-glfSm((T-5.4)/.8)):k,club:n.c});if(n.f&&T>2.9&&T<7.2){const i=Math.min(n.f.p.length/3-1,Math.floor((T-2.9)*60)),q=n.f.p;ball(q[i*3],q[i*3+1],q[i*3+2]);const z=[];for(let s=Math.max(0,i-50);s<=i;s+=5)z.push([q[s*3]*U,q[s*3+1]*U,q[s*3+2]*U]);GL3.ex=GL3.ex||[];if(z.length>1)GL3.ex.push(z)}else if(T<2.9)ball(bx,C.range.z+.03,by)})}
 // people on the clubhouse porch
 if(near(C.club.x,C.club.y,160)){const c=C.club,q=[[-9,-9.4,-1.2,0],[-7.7,-9.7,-2.2,1],[8,-9.2,-1.6,3]];q.forEach(([x,y,a,i])=>{const z=c.z+9.5/U,p=h3Person((c.x+x)*U,(c.y+y)*U,a,0,GL_NPC[i],{A:0,t:G.t+i*2,look:.3*Math.sin(G.t*.4+i),wave:G.ckw>0&&i==1?1:0},1,z*U);p.y0=z*U;E.push(p)})}
 // spare carts by the clubhouse
 if(near(C.club.x,C.club.y,220))for(let i=0;i<4;i++){const x=C.club.x+(C.mir?-1:1)*(27+i*2.6),y=C.club.y-9;E.push(glfCartEnt(C,{x,y,a:-Math.PI/2,o:0},GL_CART[i][1]))}
 // ducks
 C.lakes.forEach((L,i)=>{if(L.ln||!near(L.x,L.y,170))return;for(let j=0;j<3;j++){const a=G.t*.05*(j%2?1:-1)+i*2+j*.4,r=(L.is?.8:.45)*(1+j*.12),x=L.x+Math.cos(a)*L.rx*r,y=L.y+Math.sin(a)*L.ry*r;if(glfD(C,C.W,x,y)>-1.6)continue;const f=Math.atan2(Math.cos(a)*L.ry,-Math.sin(a)*L.rx)+(j%2?0:Math.PI);E.push({m:glfDuck(),M:h3Ry(f,x*U,L.lv*U+.3*Math.sin(G.t*1.6+j),y*U,1.1),x:x*U,z:y*U,y0:L.lv*U,r:12,top:10})}});
 // birds
 if(typeof h3BirdEnt=='function'&&HD.look){G.bd=G.bd||[0,1,2,3,4].map(i=>({r:60+i*9,h:34+i*4,p:i*.5}));G.bd.forEach((b,i)=>{const a=G.t*.11+b.p,x=G.me.x+Math.cos(a)*b.r,y=G.me.y+Math.sin(a)*b.r;try{E.push(h3BirdEnt(x*U,(h(G.me.x,G.me.y)+b.h)*U,y*U,a+Math.PI/2,Math.sin(G.t+i)>.3?null:G.t*13+i,GL3.bq=GL3.bq||h3Pal([null,'#475569','#334155','#f59e0b']),1.4,0))}catch(x){}})}
 return E}
function glf3Frame(dt){const G=GLF;if(!GL3.R||GL3.R.C!==G.C||GL3.R.K!==H3.mdl){glf3Free(GL3.R);GL3.R=glf3Build(G.C)}h3Size();H3.lamps=[];H3.t+=dt;if(H3.t>7200)H3.t=0;H3.sun=GL_SUN;GL3.lod=[.5,.65,.85,1][H3.q];GL3.rf=H3.q>=3?3000:2300;glf3Cam(dt);
 const X=H3.X;X.n=0;const V=h3Look(H3.eye,H3.at);X.R=[V[0],V[4],V[8]];X.U=[V[1],V[5],V[9]];GL3.ex=null;const E=glf3Ents(dt);glf3Fx(X,dt);if(GL3.ex)GL3.ex.forEach(z=>glfRib(X,z,.4,[255,255,255],u=>.4*u));
 const b=G.ad||G.fl?G.ball:G.me,f=G.fl&&G.fl.t>=0&&!G.cam.fp?[G.fl.pos[0],glfHt(G.C,G.fl.pos[0],G.fl.pos[2]),G.fl.pos[2]]:G.m=='cart'?[G.cart.x,glfHt(G.C,G.cart.x,G.cart.y),G.cart.y]:G.fly||GL3.key=='tgt'?[H3.at[0]/GLU,H3.at[1]/GLU,H3.at[2]/GLU]:[b.x,glfHt(G.C,b.x,b.y),b.y];GL3.ball=G.R||G.m=='range'?[G.ball.x,G.ball.y,G.ad?.55:.35]:null;
 h3Render(GL3.R,E,{fog:.000052,f:47000,n:GL3.n,foc:f.map(v=>v*GLU),fw:GL3.fw,see:GL3.see,sr:760,rf:GL3.rf,amb:GL_SUN.amb})}
