'use strict';
// Smooth players: redraws every player (on the field, in player photos and in the uniform preview) with rounded,
// shaded shapes instead of blocks: a real helmet shell with a facemask cage, stripe, logo and shine; shoulder pads and
// a curved jersey with a hem and sleeve stripes; gloves, socks and cleats. It uses the same poses, body types, skin
// tones and uniform colors as the Detailed players drawing (models.js), so every animation, tackle and celebration
// still works. Switch: "Smooth players" on the Game features page (it needs Detailed players on). Off: the blocky look.
{const add=[['Presentation','model3','Smooth players','Rounded, shaded players with real helmet shells, facemasks, shoulder pads and jersey stripes. Off: the blocky look. Needs Detailed players.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\bmodel3\b/.test(c[2]))c[2]+=' model3'}catch(e){}
// lighten (k>0) or darken (k<0) a #hex color; anything else comes back unchanged
// (the same few team and skin colors come up for every player in every frame, so the answers are remembered)
const M3T=new Map();
function m3Tone(h,k){if(typeof h!='string'||h[0]!='#'||!k)return h;const q=h+k;let r=M3T.get(q);if(r===undefined){if(M3T.size>2000)M3T.clear();M3T.set(q,r=m3Tone0(h,k))}return r}
function m3Tone0(h,k){const n=h.slice(1),x=n.length==3?n.split('').map(c=>c+c).join(''):n.slice(0,6),v=parseInt(x,16);if(isNaN(v))return h;
 const t=k>0?255:0,a=Math.abs(k);return'#'+[v>>16&255,v>>8&255,v&255].map(c=>Math.round(c+(t-c)*a).toString(16).padStart(2,'0')).join('')}
// one player, same arguments and return value (top of the helmet, screen y) as mDraw in models.js
function m3Draw(g,cx,yb,u,o){const ps=o.ps,d=ps.d,l=ps.l,hs=o.hs,C=o.C,bw=5*o.bw,hw=bw/2,side=o.view=='side',back=o.view=='back',f=side?o.f:1;
 const SX=x=>cx+f*x*u,SY=y=>yb-y*hs*u,P=q=>[SX(q[0]),SY(q[1])],S=[];let ballAt=null,txt=null;
 // shapes in body units: cap = rounded limb, poly = smoothed outline, ell = ellipse, ln = thin open line (no outline)
 const cap=(a,b,w,c,ol=1,bt=0)=>S.push({k:0,p:[a,b],w,c,ol,bt}),poly=(p,c,ol=1)=>S.push({k:1,p,c,ol}),ell=(x,y,rx,ry,c,ol=1)=>S.push({k:2,x,y,rx,ry,c,ol}),ln=(p,w,c)=>S.push({k:3,p,w,c,ol:0});
 const arc=(x,y,rx,ry,a0,a1,n=10)=>{const r=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;r.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry])}return r},lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const hipY=4-d*.75,skin=o.skin||'#c68863',sock=o.sockCol||'#f8fafc',glove=o.gloveCol||'#f8fafc',J=C.j||'#2563eb',J2=C.j2||m3Tone(J,-.35),PT=C.pt||'#e5e7eb',H=C.h||J2,ST=C.st||'#ffffff';
 const jD=m3Tone(J,-.24),ptD=m3Tone(PT,-.18),skD=m3Tone(skin,-.14),MASK='#c3c8cf',SHD='rgba(0,0,0,.17)',SHN='rgba(255,255,255,.5)';
 if(side){
  const leg=j=>{const hip=[j?-.55:.55,hipY],ft=ps.F[j],dv=hip[1]-ft[1];let kn=[(hip[0]+ft[0])/2+Math.max(0,4-dv)*.45,(hip[1]+ft[1])/2+.1];if(ps.F.kneel&&j==1)kn=[-.3,.5];
   const an=[ft[0],ft[1]+.75],mid=lerp(kn,an,.42),pc=j?ptD:PT;cap(hip,kn,1.8,pc);cap(kn,mid,1.42,pc);cap(mid,an,1.16,j?m3Tone(sock,-.12):sock);
   poly([[ft[0]-.6,ft[1]+.95],[ft[0]+.4,ft[1]+.95],[ft[0]+1.4,ft[1]+.38],[ft[0]+1.35,ft[1]-.02],[ft[0]-.7,ft[1]-.02]],'#16191f');cap([ft[0]-.5,ft[1]+.1],[ft[0]+1.15,ft[1]+.1],.2,'#d6dae0',0)};
  const arm=j=>{const sh=[(j?.7:-.5)+l*.75,8.3-d],E=ps.A[j][0],Hn=ps.A[j][1],m=lerp(sh,E,.55),far=!j;
   cap(sh,m,1.62,far?jD:J);cap(lerp(sh,m,.45),lerp(sh,m,.85),1.64,far?m3Tone(ST,-.2):ST,0,1);cap(m,E,1.08,far?skD:skin);cap(E,Hn,1,far?skD:skin);ell(Hn[0],Hn[1],.64,.6,far?m3Tone(glove,-.15):glove);if(ps.ball===j)ballAt=Hn};
  arm(0);leg(1);leg(0);
  const bx=l*.35,tx=l*.75,top=hipY+5;
  ell(bx-.1,hipY+.15,hw*.95,1.1,PT);
  poly([[-hw*.88+bx,hipY-.25],[hw*.88+bx,hipY-.25],[hw*1.02+tx*.95,hipY+3.1],[hw*1.3+tx,hipY+4.25],[hw*.8+tx,top+.05],[-hw*.85+tx,top+.05],[-hw*1.25+tx,hipY+4.25],[-hw*1.02+tx*.95,hipY+3.1]],J);
  poly([[-hw*.88+bx,hipY-.25],[-hw*.15+bx,hipY-.25],[-hw*.1+tx,top],[-hw*.85+tx,top+.05],[-hw*1.25+tx,hipY+4.25],[-hw*1.02+tx*.95,hipY+3.1]],SHD,0);
  cap([-hw*.82+bx,hipY+.05],[hw*.82+bx,hipY+.05],.4,J2,0);
  ln(arc(tx,hipY+4.05,hw*1.08,.85,Math.PI*.12,Math.PI*.55,6),.3,'rgba(255,255,255,.22)');
  txt=[l*.6+.15,hipY+3.3,1.3];
  const hc=[-.1+l*1.1,hipY+6.55];
  cap([hc[0]-.2,hipY+4.7],[hc[0]+.05,hipY+5.5],1.05,skin);
  ell(hc[0],hc[1],1.68,1.6,H);
  poly(arc(hc[0],hc[1],1.62,1.56,Math.PI*.95,Math.PI*1.62,8).concat([[hc[0]+.1,hc[1]-.2]]),SHD,0);
  ell(hc[0]+1.02,hc[1]-.42,.66,.72,skin,0);
  if(o.visor)ell(hc[0]+1.12,hc[1]-.08,.56,.3,'#0f172a',0);else ell(hc[0]+1.22,hc[1]-.12,.13,.13,'#1b1b1b',0);
  ln(arc(hc[0],hc[1],1.4,1.34,Math.PI*.2,Math.PI*.98,10),.4,ST);
  ell(hc[0]-.6,hc[1]+.28,.38,.36,ST,0);ell(hc[0]+.12,hc[1]-.4,.13,.13,'rgba(0,0,0,.45)',0);
  ln(arc(hc[0]-.15,hc[1]+.1,1.12,1.04,Math.PI*.52,Math.PI*.82,6),.32,SHN);
  ln([[hc[0]+1.55,hc[1]+.35],[hc[0]+1.78,hc[1]-.55],[hc[0]+1.45,hc[1]-1.32]],.24,MASK);ln([[hc[0]+.82,hc[1]-.08],[hc[0]+1.72,hc[1]-.08]],.2,MASK);ln([[hc[0]+.8,hc[1]-.78],[hc[0]+1.68,hc[1]-.72]],.2,MASK);
  arm(1)}
 else{const lc=l*.25;
  const legF=j=>{const s=j?1:-1,ft=ps.F[j],hip=[s*.85+lc,hipY],fx=s*.95+lc,fy=ft[1],kn=[s*.92+lc,(hipY+fy)/2+.2+fy*.3],an=[fx,fy+.75],mid=lerp(kn,an,.42);
   cap(hip,kn,1.85,PT);cap(kn,mid,1.45,PT);cap(mid,an,1.2,sock);ell(fx,fy+.32,.74,.42,'#16191f')};
  const armF=j=>{const s=j?1:-1,sh=[s*bw*.6+lc,8.2-d],E=[s*(bw*.68+.35)+lc,ps.A[j][0][1]],Hn=[s*(bw*.62+.45)+lc,ps.A[j][1][1]],m=lerp(sh,E,.5);
   cap(sh,m,1.62,J);cap(lerp(sh,m,.45),lerp(sh,m,.85),1.64,ST,0,1);cap(m,E,1.08,skin);cap(E,Hn,1,skin);ell(Hn[0],Hn[1],.64,.6,glove);if(ps.ball===j)ballAt=[Hn[0],Hn[1],1]};
  legF(0);legF(1);if(back){armF(0);armF(1)}
  const tw=bw*1.15,top=hipY+5;
  ell(lc,hipY+.15,tw*.47,1.05,PT);ln([[lc,hipY-.75],[lc,hipY+.4]],.12,ptD);
  poly([[-tw*.45+lc,hipY-.25],[tw*.45+lc,hipY-.25],[tw*.5+lc,hipY+3],[tw*.72+lc,hipY+4.15],[tw*.42+lc,top+.05],[-tw*.42+lc,top+.05],[-tw*.72+lc,hipY+4.15],[-tw*.5+lc,hipY+3]],J);
  poly([[tw*.12+lc,hipY-.25],[tw*.45+lc,hipY-.25],[tw*.5+lc,hipY+3],[tw*.72+lc,hipY+4.15],[tw*.42+lc,top+.05],[tw*.18+lc,top]],SHD,0);
  cap([-tw*.42+lc,hipY+.05],[tw*.42+lc,hipY+.05],.4,J2,0);
  ln(arc(-tw*.42+lc,hipY+4.05,tw*.28,.7,Math.PI*.25,Math.PI*.85,6),.28,'rgba(255,255,255,.24)');ln(arc(tw*.42+lc,hipY+4.05,tw*.28,.7,Math.PI*.15,Math.PI*.75,6),.28,'rgba(255,255,255,.14)');
  if(!back)poly([[-.65+lc,top+.02],[.65+lc,top+.02],[lc,top-.85]],J2,0);
  txt=[lc,hipY+(back?3.05:3.25),back?2.2:1.55];
  const hc=[lc,hipY+6.55];
  cap([hc[0],hipY+4.7],[hc[0],hipY+5.5],1.1,skin);
  ell(hc[0],hc[1],1.5,1.62,H);
  poly(arc(hc[0],hc[1],1.5,1.62,-Math.PI*.45,Math.PI*.3,8).concat([[hc[0]+.25,hc[1]]]),SHD,0);
  if(back){cap([hc[0],hc[1]-1.25],[hc[0],hc[1]+1.45],.44,ST,0);ln(arc(hc[0],hc[1],1.12,1.2,Math.PI*.6,Math.PI*.85,5),.3,SHN)}
  else{poly([[hc[0]-.95,hc[1]+.28],[hc[0]+.95,hc[1]+.28],[hc[0]+.88,hc[1]-1.28],[hc[0]-.88,hc[1]-1.28]],skin,0);
   if(o.visor)poly([[hc[0]-.9,hc[1]+.15],[hc[0]+.9,hc[1]+.15],[hc[0]+.88,hc[1]-.32],[hc[0]-.88,hc[1]-.32]],'#0f172a',0);else{ell(hc[0]-.42,hc[1]-.12,.13,.13,'#1b1b1b',0);ell(hc[0]+.42,hc[1]-.12,.13,.13,'#1b1b1b',0)}
   ln([[hc[0]-1.05,hc[1]-.4],[hc[0]+1.05,hc[1]-.4]],.2,MASK);ln([[hc[0]-.95,hc[1]-.95],[hc[0]+.95,hc[1]-.95]],.2,MASK);ln([[hc[0],hc[1]-.4],[hc[0],hc[1]-1.3]],.2,MASK);
   cap([hc[0],hc[1]+.6],[hc[0],hc[1]+1.5],.42,ST,0);ln(arc(hc[0],hc[1],1.12,1.2,Math.PI*.62,Math.PI*.86,5),.3,SHN)}
  if(!back){armF(0);armF(1)}}
 // paint: one dark outline pass under everything (so only the silhouette gets an outline), then the colors in order
 const ow=Math.max(1,u*.3);g.save();g.lineCap='round';g.lineJoin='round';
 // each outline is worked out once and used for both passes
 const path=s=>{const g=new Path2D();if(s.k==1){const p=s.p.map(P),n=p.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],s0=m(p[n-1],p[0]);g.moveTo(s0[0],s0[1]);
   for(let i=0;i<n;i++){const q=m(p[i],p[(i+1)%n]);g.quadraticCurveTo(p[i][0],p[i][1],q[0],q[1])}g.closePath()}
  else if(s.k==2){const c=P([s.x,s.y]);g.ellipse(c[0],c[1],Math.max(.5,s.rx*u),Math.max(.5,s.ry*hs*u),0,0,7)}
  else{s.p.forEach((q,i)=>{const r=P(q);i?g.lineTo(r[0]+.01,r[1]):g.moveTo(r[0],r[1])})}return g};
 g.strokeStyle='rgba(9,14,22,.74)';
 for(const s of S){if(!s.ol)continue;g.lineWidth=s.k==0?s.w*u+ow*2:ow*2;g.stroke(s.d=path(s))}
 for(const s of S){const d=s.d||path(s);if(s.k==0||s.k==3){g.lineCap=s.bt?'butt':'round';g.strokeStyle=s.c;g.lineWidth=Math.max(.6,s.w*u);g.stroke(d)}else{g.fillStyle=s.c;g.fill(d)}}
 if(o.num!=null&&txt&&u>1.4){const sz=Math.max(6,Math.round(txt[2]*u*hs));g.font=`800 ${sz}px "Barlow Condensed","Trebuchet MS",sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';
  const x=side?SX(txt[0]):cx+txt[0]*u,y=SY(txt[1]);g.lineWidth=Math.max(1,sz*.14);g.strokeStyle='rgba(0,0,0,.35)';g.strokeText(String(o.num),x,y);g.fillStyle=C.num||'#fff';g.fillText(String(o.num),x,y);g.textAlign='left'}
 if(ballAt){const bx=ballAt[2]?cx+ballAt[0]*u:SX(ballAt[0]+.5),by=SY(ballAt[1]+.1),k=u/2.6;g.translate(bx,by);g.rotate(f*-.4);
  g.fillStyle='#3a200b';g.beginPath();g.ellipse(0,0,4.6*k,3*k,0,0,7);g.fill();g.fillStyle='#8b5a2b';g.beginPath();g.ellipse(-.25*k,-.25*k,3.8*k,2.3*k,0,0,7);g.fill();
  if(k>.55){g.fillStyle='#f5f5f4';g.fillRect(-1.5*k,-1.2*k,3*k,.6*k)}}
 g.restore();return SY(hipY+8.1)}
// swap it in for mDraw when the switch is on (mdlSprite, mPhoto and uniPrev all call mDraw by name)
if(typeof mDraw=='function'){const _md=mDraw;mDraw=function(g,cx,yb,u,o){if(feat('model3'))try{return m3Draw(g,cx,yb,u,o)}catch(e){console.error(e)}return _md.call(this,g,cx,yb,u,o)}}
// player photos are cached; keep the smooth and blocky pictures apart so flipping the switch redraws them
if(typeof mPhoto=='function'){const _mp=mPhoto;mPhoto=function(rec,w,h,C,key){const k=(key||(rec.id+':'+w+':'+JSON.stringify(C)))+(feat('model3')?':m3':'');return _mp.call(this,rec,w,h,C,k)}}
