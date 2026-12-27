'use strict';
// Highways (Neighborhood). The town map grows east (4200 -> 7400 wide) and two highways run out into the new land:
//  - Highway 1: Main Avenue and South Boulevard widen past Far East Road into a divided highway (two lanes each way,
//    a concrete barrier down the middle) that makes a big U to the east and back. Its east side runs through the
//    Eagle Peak Tunnel under a mountain (the mountain hides what's inside; your headlights show the road around you).
//  - Coast Highway 9: Lake Drive becomes a highway along the beach, bends south round the end of the bay and comes into
//    Gridiron City (city.js) as Bayshore Avenue.
// On a highway your car's top speed goes up by about a third, traffic moves much faster (cars, vans and now big
// semi trucks, in both lanes), and there are two gaps in the barrier on Highway 1 (one on the coast) for U-turns.
// The new land past the old edge is drawn on a second picture (so neither picture gets too big for phones), and
// later files paint their own things on it through HWX. The minimap shows the whole, wider map.
// This file wraps hdBake, hdSolid, hdCarDraw, hdCarMul, hdStep, hoodUI, tfMake, tfStep, tfInit and tfTurnAhead, and
// replaces hd2Mini and hd2MiniDraw (the minimap). Load it after realstreet.js (football) or the other town files.
const HW_W0=4200;                                    // the old east edge: the first picture stops here
HDW=7400;
const HW_E=7400,HW_S=2800;                          // this picture's east and south edge (city.js makes the map bigger still)
const HW_FULL=102,HW_SH=16,HW_T=280;                 // half width of the asphalt, shoulder width, taper length
const HW_LN=[34.5,79.5];                             // lane centers from the middle (left lane, right lane)
// ---------- shapes: a highway is a chain of straight ('L') and curved ('A', clockwise when a1>a0) pieces ----------
const HWY=[
 {k:'h1',n:'Highway 1',w0:45,w1:45,town:22,p:[['L',4200,745,6120,745],['A',6120,1175,430,-Math.PI/2,0],['L',6550,1175,6550,1515],['A',6120,1515,430,0,Math.PI/2],['L',6120,1945,4200,1945]],gaps:[[1200,1290]]},
 {k:'h9',n:'Coast Highway 9',w0:35,w1:45,town:17,town1:22,p:[['L',4200,2595,7600,2595],['A',7600,3025,430,-Math.PI/2,0],['L',8030,3025,8030,4440]],gaps:[[1500,1590]]}];
HWY.forEach(H=>{let s=0;H.pc=H.p.map(q=>{const len=q[0]=='L'?Math.hypot(q[3]-q[1],q[4]-q[2]):Math.abs(q[5]-q[4])*q[3],o={q,s0:s,len};s+=len;return o});H.L=s;
 if(H.k=='h1')H.gaps.push([H.L-1290,H.L-1200]);H.m0=H.w0?HW_T-40:0;H.m1=H.w1?H.L-HW_T+40:H.L});
const hwSm=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
// a point on a highway: s along it, off to the right of the way it runs (negative = left); returns [x, y, heading]
function hwAt(H,s,off){s=clamp(s,0,H.L);let o=H.pc[H.pc.length-1];for(const p of H.pc)if(s<=p.s0+p.len){o=p;break}
 const q=o.q,u=(s-o.s0)/(o.len||1);let x,y,h;
 if(q[0]=='L'){x=q[1]+(q[3]-q[1])*u;y=q[2]+(q[4]-q[2])*u;h=Math.atan2(q[4]-q[2],q[3]-q[1])}
 else{const a=q[4]+(q[5]-q[4])*u,cw=q[5]>q[4];x=q[1]+Math.cos(a)*q[3];y=q[2]+Math.sin(a)*q[3];h=a+(cw?1:-1)*Math.PI/2}
 if(off){x-=Math.sin(h)*off;y+=Math.cos(h)*off}return[x,y,h]}
// how wide the asphalt is at s (it narrows to the town road at a tapered end)
function hwW(H,s){let w=HW_FULL;if(H.w0&&s<HW_T)w=H.w0+(HW_FULL-H.w0)*hwSm(s/HW_T);if(H.w1&&s>H.L-HW_T)w=H.w1+(HW_FULL-H.w1)*hwSm((H.L-s)/HW_T);return w}
// a lane's offset at s: lane 1 = next to the barrier, 2 = the outside lane; side +1 = the way the highway runs, -1 = back
function hwLaneOff(H,s,lane,side){const base=HW_LN[lane-1],w=hwW(H,s),w0=s<H.L/2?H.w0:H.w1;if(!w0||w>=HW_FULL-.01)return side*base;
 const k=(w-w0)/(HW_FULL-w0);const t=s>H.L/2&&H.town1||H.town;return side*(t+(base-t)*k)}
// the closest point of a highway to (x, y): {s, off, d}
function hwProj(H,x,y){let best=null;for(const o of H.pc){const q=o.q;let s,px,py,nx,ny;
  if(q[0]=='L'){const dx=q[3]-q[1],dy=q[4]-q[2],l=Math.hypot(dx,dy)||1,u=clamp(((x-q[1])*dx+(y-q[2])*dy)/(l*l),0,1);px=q[1]+dx*u;py=q[2]+dy*u;s=o.s0+u*l;nx=-dy/l;ny=dx/l}
  else{const cw=q[5]>q[4],lo=Math.min(q[4],q[5]),hi=Math.max(q[4],q[5]);let a=Math.atan2(y-q[2],x-q[1]);while(a<lo-Math.PI)a+=2*Math.PI;while(a>hi+Math.PI)a-=2*Math.PI;
   const ac=clamp(a,lo,hi);px=q[1]+Math.cos(ac)*q[3];py=q[2]+Math.sin(ac)*q[3];s=o.s0+Math.abs(ac-q[4])*q[3];nx=cw?-Math.cos(ac):Math.cos(ac);ny=cw?-Math.sin(ac):Math.sin(ac)}
  const d=Math.hypot(x-px,y-py);if(!best||d<best.d)best={s,off:(x-px)*nx+(y-py)*ny,d}}return best}
// on a highway's paved surface (shoulders included)? returns the highway or null
function hwOn(x,y){if(x<HW_W0-20)return null;for(const H of HWY){const p=hwProj(H,x,y);if(p&&p.d<=hwW(H,p.s)+HW_SH)return H}return null}
const hwGap=(H,s)=>H.gaps.some(g=>s>=g[0]&&s<=g[1]);
// ---------- the Eagle Peak Tunnel ----------
const HW_MT={x:6610,y:1345,rx:300,ry:330};
const hwInMt=(x,y,k)=>{const dx=(x-HW_MT.x)/(HW_MT.rx*(k||1)),dy=(y-HW_MT.y)/(HW_MT.ry*(k||1));return dx*dx+dy*dy<1};
{const H=HWY[0];let a=null,b=null;for(let s=0;s<=H.L;s+=5){const p=hwAt(H,s,0);if(hwInMt(p[0],p[1])){if(a==null)a=s;b=s}}H.tun=[a,b];H.tunMid=(a+b)/2}
// ---------- driving: the highways are roads (faster ones), the barrier and the mountain are solid ----------
if(typeof HD_ROADS!='undefined'){HD_ROADS.push([4070,2538,130,114]);                   // Lake Drive reaches the highway
 HWY.forEach(H=>{H.pc.forEach(o=>{const q=o.q,W=HW_FULL+HW_SH;
  if(q[0]=='L'&&(q[1]==q[3]||q[2]==q[4])){const x0=Math.min(q[1],q[3]),x1=Math.max(q[1],q[3]),y0=Math.min(q[2],q[4]),y1=Math.max(q[2],q[4]);HD_ROADS.push(q[1]==q[3]?[x0-W,y0,2*W,y1-y0]:[x0,y0-W,x1-x0,2*W])}
  else if(q[0]=='A'){const T=24,r0=q[3]-W,r1=q[3]+W,lo=Math.min(q[4],q[5]),hi=Math.max(q[4],q[5]);
   for(let x=q[1]-r1;x<q[1]+r1;x+=T)for(let y=q[2]-r1;y<q[2]+r1;y+=T){const cx=x+T/2,cy=y+T/2,r=Math.hypot(cx-q[1],cy-q[2]),a=Math.atan2(cy-q[2],cx-q[1]);if(r>=r0-6&&r<=r1+6&&a>=lo-.05&&a<=hi+.05)HD_ROADS.push([x,y,T,T])}}})})}
const hwLive=()=>!!(HD&&!HD.rc);                      // the big speedway (race2.js) is drawn out here during a race
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;try{if(x<HW_W0-140||(HD&&HD.rc))return false;
  for(const H of HWY){const p=hwProj(H,x,y);if(!p||p.d>HW_FULL+HW_SH+rad)continue;
   if(Math.abs(p.off)<7+rad*.55&&p.s>=H.m0&&p.s<=H.m1&&!hwGap(H,p.s))return true}       // the concrete barrier
  if(hwInMt(x,y,.97)){const p=hwProj(HWY[0],x,y);if(!p||p.d>HW_FULL+HW_SH-rad*.3)return true}          // the mountain (the tunnel goes through)
 }catch(e){}return false}}
if(typeof hdCarMul=='function'){const _m=hdCarMul;hdCarMul=function(C,...a){const m=_m.call(this,C,...a);try{if(m>0&&hwLive()&&C&&hwOn(C.x,C.y))return m*1.35}catch(e){}return m}}
// ---------- the pictures ----------
// HWX: painters for the new land, drawn in map coordinates in order of z (ground 0, roads 10, things on top 20+)
const HWX=[];let HW_BAKE=null,HW_ROOF=null;
function hwBake(){if(HW_BAKE)return HW_BAKE;const c=document.createElement('canvas');c.width=HW_E-HW_W0;c.height=HW_S;const g=c.getContext('2d');if(!g||!g.fillRect){HW_BAKE=c;return c}
 g.translate(-HW_W0,0);hwOld(()=>HWX.slice().sort((a,b)=>a.z-b.z).forEach(p=>{try{g.save();p.f(g);g.restore()}catch(e){console.error(e)}}));HW_BAKE=c;return c}
// run something that paints or builds the old part of the map, as if the map still ended where it used to
function hwOld(f){const w=HDW,h=HDH;HDW=HW_E;HDH=HW_S;try{return f()}finally{HDW=w;HDH=h}}
// the town's own picture is still made 4200 wide; only Lake Drive's end and a sign are added to it
{const _hb=hdBake;hdBake=function(...a){const w=HDW,h=HDH;HDW=HW_W0;HDH=HW_S;let c;try{c=_hb.apply(this,a)}finally{HDW=w;HDH=h}
  try{if(c&&!c._hw){c._hw=1;const g=c.getContext('2d');if(g&&g.fillRect){const F=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
   F('#bdb6a4',4070,2538,130,22);F('#bdb6a4',4070,2630,130,22);F('#3b3f45',4070,2560,130,70);g.fillStyle='#facc15';for(let x=4090;x<4200;x+=60)g.fillRect(x,2593,32,4);
   hdSign(g,4140,655,'Highway 1 ➜',13,'#166534e6');hdSign(g,4140,1872,'Highway 1 ➜',13,'#166534e6');hdSign(g,4140,2522,'Coast Hwy 9 ➜',13,'#166534e6')}}}catch(e){console.error(e)}return c}}
// ground: grass, the beach and the sea carry on from the town
HWX.push({z:0,f:g=>{const sd={v:313},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},X=HW_W0,W=HDW-HW_W0;
 F('#4b8a3e',X,0,W,HDH);for(let i=0;i<8000;i++)F(r()<.5?'#559749':'#437e38',X+r()*W,r()*HDH,3+r()*5,2+r()*3);
 F('#e8d9a8',X,2662,W,HDH-2662);for(let i=0;i<900;i++)F(r()<.5?'#dccb93':'#f1e5bd',X+r()*W,2662+r()*(HDH-2662),3,2);
 F('#3b82f6',X,2770,W,30);g.fillStyle='#93c5fd88';for(let x=X;x<HDW;x+=46)g.fillRect(x,2768,24,3)}});
// band between two offset curves; a line along an offset curve
function hwBand(g,H,s0,s1,fo,fi,col){const A=[],B=[];for(let s=s0;;s+=8){const t=Math.min(s,s1);A.push(hwAt(H,t,fo(t)));B.push(hwAt(H,t,fi(t)));if(t>=s1)break}
 g.fillStyle=col;g.beginPath();A.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));for(let i=B.length-1;i>=0;i--)g.lineTo(B[i][0],B[i][1]);g.closePath();g.fill()}
function hwLine(g,H,s0,s1,fo,w,col,dash){if(s1<=s0)return;g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';if(g.setLineDash)g.setLineDash(dash||[]);g.beginPath();
 for(let s=s0;;s+=8){const t=Math.min(s,s1),p=hwAt(H,t,fo(t));s==s0?g.moveTo(p[0],p[1]):g.lineTo(p[0],p[1]);if(t>=s1)break}g.stroke();if(g.setLineDash)g.setLineDash([])}
// the barrier between two s values, with yellow-and-black crash cushions at its ends
function hwBarrier(g,H,s0,s1){if(s1-s0<10)return;hwBand(g,H,s0,s1,()=>-7,()=>7,'#d4d4d8');hwLine(g,H,s0,s1,()=>0,2,'#9ca3af');
 [s0,s1].forEach((s,i)=>{const p=hwAt(H,s,0);g.save();g.translate(p[0],p[1]);g.rotate(p[2]);for(let k=0;k<3;k++){g.fillStyle=k%2?'#111827':'#facc15';g.fillRect((i?0:-18)+k*6,-8,6,16)}g.restore()})}
function hwRoad(g,H){const rr={v:H.k=='h1'?77:99},r=()=>(rr.v=(rr.v*16807)%2147483647)/2147483647,L=H.L,W=s=>hwW(H,s);
 hwBand(g,H,0,L,s=>-W(s)-HW_SH-5,s=>W(s)+HW_SH+5,'#56604f');hwBand(g,H,0,L,s=>-W(s)-HW_SH,s=>W(s)+HW_SH,'#8a8d91');hwBand(g,H,0,L,s=>-W(s),s=>W(s),'#34383e');
 for(let i=0;i<L/2;i++){const s=r()*L,p=hwAt(H,s,(r()*2-1)*W(s));g.fillStyle=r()<.5?'#3d4248':'#2d3136';g.fillRect(p[0],p[1],3,2)}
 hwLine(g,H,0,L,s=>-W(s)+4,3,'#f1f5f9');hwLine(g,H,0,L,s=>W(s)-4,3,'#f1f5f9');
 const a=H.w0?HW_T:0,b=H.w1?L-HW_T:L;
 hwLine(g,H,a,b,()=>-15,3,'#facc15');hwLine(g,H,a,b,()=>15,3,'#facc15');hwLine(g,H,a,b,()=>-57,3,'#f1f5f9',[26,30]);hwLine(g,H,a,b,()=>57,3,'#f1f5f9',[26,30]);
 // gore stripes where the barrier starts in a tapered end
 [[H.w0,H.m0,1],[H.w1,H.m1,-1]].forEach(([w,m,dr])=>{if(!w)return;for(let k=0;k<4;k++){const s=m-dr*(18+k*22),p=hwAt(H,s,0);g.save();g.translate(p[0],p[1]);g.rotate(p[2]);g.fillStyle='#facc15';g.fillRect(-3,-10+k*1.5,6,20-k*3);g.restore()}});
 // the barrier, broken at the U-turn gaps
 let s0=H.m0;H.gaps.slice().sort((x,y)=>x[0]-y[0]).forEach(gp=>{hwBarrier(g,H,s0,gp[0]);s0=gp[1]});hwBarrier(g,H,s0,H.m1);
 H.gaps.forEach(gp=>{const p=hwAt(H,(gp[0]+gp[1])/2,-W(gp[0])-34);hdSign(g,p[0],p[1],'U-turn',11,'#1e3a8acc')});
 // lamps on the barrier
 for(let s=H.m0+160;s<H.m1-60;s+=320){if(hwGap(H,s))continue;const p=hwAt(H,s,0);g.fillStyle='#fde68a40';g.beginPath();g.arc(p[0],p[1],15,0,7);g.fill();g.fillStyle='#1f2937';g.beginPath();g.arc(p[0],p[1],4.5,0,7);g.fill()}}
HWX.push({z:10,f:g=>HWY.forEach(H=>hwRoad(g,H))});
HWX.push({z:40,f:g=>{
 // signs: names, a speed limit, where they go
 const S=(H,s,off,t,sz,bg)=>{const p=hwAt(H,s,off);hdSign(g,p[0],p[1],t,sz||14,bg||'#166534e6')},H1=HWY[0],H9=HWY[1];
 S(H1,420,150,'Highway 1 East · Eagle Peak Tunnel');S(H1,H1.L-420,-150,'Highway 1 East · Eagle Peak Tunnel');S(H1,H1.L-420,150,'Exit: South Blvd');S(H1,420,-150,'Exit: Main Ave');
 S(H9,420,150,'Coast Hwy 9 · Gridiron City 1 mi');S(H9,700,-150,'Exit: Lake Dr');
 [[H1,700,140],[H1,H1.L-700,-140],[H9,900,140]].forEach(([H,s,off])=>{const p=hwAt(H,s,off);g.fillStyle='#f8fafc';g.fillRect(p[0]-15,p[1]-19,30,38);g.strokeStyle='#111827';g.lineWidth=2;g.strokeRect(p[0]-13,p[1]-17,26,34);
  g.fillStyle='#111827';g.textAlign='center';g.textBaseline='middle';g.font='bold 7px sans-serif';g.fillText('SPEED',p[0],p[1]-10);g.fillText('LIMIT',p[0],p[1]-3);g.font='bold 12px sans-serif';g.fillText('65',p[0],p[1]+8)});
 {const p=hwAt(H9,H9.L-140,-150);hdSign(g,p[0],p[1],'Downtown ➜',14)}
 {const p=hwAt(H1,H1.tun[0]-30,-HW_FULL-70);hdSign(g,p[0],p[1],'⛰ Eagle Peak Tunnel',14,'#5b3a1ecc')}}});
// trees beside the highways (never on them); later files can add their own
const HW_TREES=(()=>{const t=[],sd={v:517},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647;let n=0;
 while(t.length<70&&n++<4000){const x=HW_W0+60+r()*(HDW-HW_W0-120),y=60+r()*2380;if(hwOn(x,y)||HWY.some(H=>{const p=hwProj(H,x,y);return p.d<HW_FULL+HW_SH+40})||hwInMt(x,y,1.1))continue;
  if(y>860&&y<1830&&x>4500&&x<6420&&r()<.6)continue;t.push({x,y,r:20+r()*12})}return t})();
if(typeof HDTREE!='undefined')HW_TREES.forEach(t=>HDTREE.push(t));
HWX.push({z:30,f:g=>{HDTREE.forEach(t=>{if(t.x<HW_W0-40||t.kd)return;g.fillStyle='#00000030';g.beginPath();g.ellipse(t.x+6,t.y+8,t.r,t.r*.8,0,0,7);g.fill();g.fillStyle='#2f6b2a';g.beginPath();g.arc(t.x,t.y,t.r,0,7);g.fill();
 g.fillStyle='#3c8a35';g.beginPath();g.arc(t.x-t.r*.25,t.y-t.r*.25,t.r*.65,0,7);g.fill();g.fillStyle='#4ea544';g.beginPath();g.arc(t.x-t.r*.35,t.y-t.r*.4,t.r*.3,0,7);g.fill()})}});
// the mountain over the tunnel: its own picture, drawn above cars and people
function hwRoof(){if(HW_ROOF)return HW_ROOF;const M=HW_MT,pad=30,c=document.createElement('canvas');c.width=Math.ceil(M.rx*2+pad*2);c.height=Math.ceil(M.ry*2+pad*2);const g=c.getContext('2d');HW_ROOF=c;if(!g||!g.fillRect)return c;
 const ox=M.x-M.rx-pad,oy=M.y-M.ry-pad;c.ox=ox;c.oy=oy;g.translate(-ox,-oy);const sd={v:4242},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647;
 g.fillStyle='#00000040';g.beginPath();g.ellipse(M.x+10,M.y+14,M.rx,M.ry,0,0,7);g.fill();
 const gr=g.createRadialGradient?g.createRadialGradient(M.x-60,M.y-80,20,M.x,M.y,M.ry):null;if(gr){gr.addColorStop(0,'#a8a29e');gr.addColorStop(.55,'#78716c');gr.addColorStop(1,'#57534e')}
 g.fillStyle=gr||'#78716c';g.beginPath();g.ellipse(M.x,M.y,M.rx,M.ry,0,0,7);g.fill();
 g.save();g.beginPath();g.ellipse(M.x,M.y,M.rx,M.ry,0,0,7);g.clip();
 for(let i=0;i<500;i++){const a=r()*7,k=Math.sqrt(r()),x=M.x+Math.cos(a)*M.rx*k,y=M.y+Math.sin(a)*M.ry*k;g.fillStyle=r()<.5?'#6b6560':'#8f8a84';g.fillRect(x,y,4+r()*8,3+r()*5)}
 g.strokeStyle='#44403c88';g.lineWidth=3;for(let i=0;i<9;i++){const a=i/9*Math.PI*2+r()*.3;g.beginPath();g.moveTo(M.x-20+r()*40,M.y-40+r()*30);g.lineTo(M.x+Math.cos(a)*M.rx*.95,M.y+Math.sin(a)*M.ry*.95);g.stroke()}
 // pines on the lower slopes and snow on the peak
 for(let i=0;i<46;i++){const a=r()*7,k=.62+r()*.33,x=M.x+Math.cos(a)*M.rx*k,y=M.y+Math.sin(a)*M.ry*k,s=8+r()*7;g.fillStyle='#00000030';g.beginPath();g.arc(x+3,y+4,s,0,7);g.fill();g.fillStyle='#1f4d2b';g.beginPath();g.moveTo(x,y-s*1.4);g.lineTo(x+s,y+s*.8);g.lineTo(x-s,y+s*.8);g.closePath();g.fill()}
 for(let i=0;i<22;i++){const a=r()*7,k=r()*.2,x=M.x-30+Math.cos(a)*M.rx*k,y=M.y-45+Math.sin(a)*M.ry*k,rr=18+r()*26;g.fillStyle=i%3?'#f8fafc':'#e2e8f0';g.beginPath();g.arc(x,y,rr,0,Math.PI*2);g.fill()}g.restore();
 // the two tunnel mouths: a concrete face across the road, dark inside
 const H=HWY[0];[H.tun[0],H.tun[1]].forEach((s,i)=>{const p=hwAt(H,s,0);g.save();g.translate(p[0],p[1]);g.rotate(p[2]);const dir=i?-1:1;
  g.fillStyle='#111317';g.fillRect(dir>0?0:-26,-HW_FULL-6,26,2*HW_FULL+12);g.fillStyle='#d6d3d1';g.fillRect(dir>0?-6:-4,-HW_FULL-22,10,2*HW_FULL+44);g.fillStyle='#a8a29e';g.fillRect(dir>0?-6:-4,-4,10,8);g.restore()});
 return c}
// ---------- drawing it each frame ----------
const hwHide=t=>t&&!t.gone&&(t.kind=='semi'||(HD&&HD.rc&&t.x>HW_W0-40));
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){
  // the new land first (under everything the other drawing code adds to the list)
  try{if(HD&&HD.cv){const Z=HD.Z*(HD.dpr||1),cx=HD.cam[0],cy=HD.cam[1],vw=HD.cv.width/Z,vh=HD.cv.height/Z,x0=Math.max(HW_W0,cx),x1=Math.min(HW_E,cx+vw+2),y0=Math.max(0,cy),y1=Math.min(HW_S,cy+vh+2);
   if(x1>x0&&y1>y0)g.drawImage(hwBake(),x0-HW_W0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0)}}catch(e){console.error(e)}
  // semis are drawn here (traffic.js only knows cars, vans and the bus); during a race the traffic out here is hidden
  const hid=HD&&HD.tf?HD.tf.filter(hwHide):[];hid.forEach(t=>t.gone=1);try{_cd.call(this,g,all,...a)}finally{hid.forEach(t=>t.gone=0)}
  try{if(!HD)return;const live=hwLive();
   hid.forEach(t=>{if(t.kind=='semi'&&live)all.push([t.y,()=>hwSemi(g,t)])});
   if(live){const M=HW_MT,vis=HD.cam[0]+HD.cv.width/(HD.Z*(HD.dpr||1))>M.x-M.rx-40&&HD.cam[0]<M.x+M.rx+40;
    if(vis)all.push([1e9-2,()=>{const roof=hwRoof();if(!roof.ox&&roof.ox!==0)return;const me=HD.drive&&HD.car?HD.car:HD.me,under=hwInMt(me.x,me.y,1.02);g.save();
     if(under){g.beginPath();g.rect(roof.ox,roof.oy,roof.width,roof.height);g.moveTo(me.x+95,me.y);g.arc(me.x,me.y,95,0,Math.PI*2);g.closePath();g.clip('evenodd')}
     g.drawImage(roof,roof.ox,roof.oy);g.restore();
     if(under){g.strokeStyle='#00000088';g.lineWidth=10;g.beginPath();g.arc(me.x,me.y,98,0,7);g.stroke();g.strokeStyle='#fde68a55';g.lineWidth=2;g.beginPath();g.arc(me.x,me.y,93,0,7);g.stroke()}}])}
  }catch(e){console.error(e)}}}
function hwSemi(g,t){g.save();g.translate(t.x,t.y);g.rotate(t.a);const L=t.len,W=t.wid*2;g.fillStyle='#00000040';hdRR(g,-L/2+3,-W/2+3,L,W,4);g.fill();
 g.fillStyle=t.tc||'#e5e7eb';hdRR(g,-L/2,-W/2,L-30,W,3);g.fill();g.fillStyle='#00000018';for(let x=-L/2+8;x<L/2-36;x+=12)g.fillRect(x,-W/2+2,2,W-4);
 g.fillStyle='#1f2937';g.fillRect(L/2-31,-3,4,6);g.fillStyle=t.c;hdRR(g,L/2-27,-W/2+1,27,W-2,5);g.fill();g.fillStyle='#1e293bdd';hdRR(g,L/2-11,-W/2+4,7,W-8,2);g.fill();
 g.fillStyle='#fef9c3';g.fillRect(L/2-2,-W/2+3,2,5);g.fillRect(L/2-2,W/2-8,2,5);g.fillStyle='#b91c1c';g.fillRect(-L/2,-W/2+2,2,5);g.fillRect(-L/2,W/2-7,2,5);g.restore()}
// ---------- traffic on the highways ----------
// lanes are sampled along the highway; town roads at the ends join them
function hwLanePts(H,s0,s1,lane,side){const out=[],st=s1>s0?24:-24;for(let s=s0;;s+=st){const t=st>0?Math.min(s,s1):Math.max(s,s1),p=hwAt(H,t,hwLaneOff(H,t,lane,side));out.push([Math.round(p[0]*10)/10,Math.round(p[1]*10)/10]);if(t===s1)break}return out}
function hwLaneMk(p,o){const L=Object.assign({p,hw:1},o||{});L.q=p;L.d=[0];for(let i=1;i<p.length;i++)L.d.push(L.d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));L.len=L.d[L.d.length-1];
 // the stretch that is highway (for the speed)
 let a=null,b=null;for(let i=0;i<p.length;i++)if(p[i][0]>HW_W0+HW_T*.6&&hwOn(p[i][0],p[i][1])){if(a==null)a=L.d[i];b=L.d[i]}L.hs=[a==null?1e9:a,b==null?-1:b];return L}
if(typeof TF_LANES!='undefined'){const H1=HWY[0],H9=HWY[1],mid=H1.tunMid,E=[[-90,767],[HW_W0,767]],SB=[[-90,1967],[HW_W0,1967]],LD=[[-90,2612],[HW_W0,2612]],
  toW=y=>[[HW_W0,y],[-90,y]],H9OUT=[[8008,6262],[14090,6262]],H9IN=[[14090,6218],[8052,6218]];
 const lanes=[
  hwLaneMk(E.concat(hwLanePts(H1,0,H1.L,1,1).slice(1),toW(1923).slice(1))),          // Main Ave east -> round the U -> South Blvd west
  hwLaneMk(SB.concat(hwLanePts(H1,H1.L,0,1,-1).slice(1),toW(723).slice(1))),         // South Blvd east -> round the U -> Main Ave west
  hwLaneMk(E.concat(hwLanePts(H1,0,mid,2,1).slice(1)),{fast:0}),                       // into the tunnel and on to the city
  hwLaneMk(hwLanePts(H1,mid,H1.L,2,1).concat(toW(1923).slice(1))),                    // out of the tunnel
  hwLaneMk(hwLanePts(H1,mid,0,2,-1).concat(toW(723).slice(1))),
  hwLaneMk(SB.concat(hwLanePts(H1,H1.L,mid,2,-1).slice(1))),
  hwLaneMk(LD.concat(hwLanePts(H9,0,H9.L,1,1).slice(1),H9OUT),{fast:1,cor:1}),           // the coast, both ways, on through the city and out across the desert
  hwLaneMk(LD.concat(hwLanePts(H9,0,H9.L,2,1).slice(1),H9OUT),{cor:1}),
  hwLaneMk(H9IN.concat(hwLanePts(H9,H9.L,0,1,-1),[[-90,2578]]),{fast:1,cor:1}),
  hwLaneMk(H9IN.concat(hwLanePts(H9,H9.L,0,2,-1),[[-90,2578]]),{cor:1})];
 lanes[0].fast=1;lanes[1].fast=1;
 // the old ends of Main Ave and South Blvd at the town's edge are gone (those cars come round the U now)
 for(let i=TF_LANES.length-1;i>=0;i--){const L=TF_LANES[i];if(L.loop)continue;const a=L.p[0],b=L.p[L.p.length-1];
  if((a[0]>=4200&&(a[1]==723||a[1]==1923))||(b[0]>=4200&&(b[1]==767||b[1]==1967)&&L.p.length==2))TF_LANES.splice(i,1)}
 lanes.forEach(L=>TF_LANES.push(L))}
const HW_SEMI=['#b91c1c','#1d4ed8','#f8fafc','#15803d','#ea580c','#111827'],HW_TRAIL=['#e5e7eb','#cbd5e1','#f8fafc','#fde68a','#d1d5db'];
if(typeof tfMake=='function'){const _mk=tfMake;tfMake=function(i,L,s,...a){const t=_mk.call(this,i,L,s,...a);try{if(L&&L.hw&&t.kind!='bus'&&rnd()<.22){t.kind='semi';t.len=118;t.wid=15;t.top=210;t.c=HW_SEMI[(rnd()*HW_SEMI.length)|0];t.tc=HW_TRAIL[(rnd()*HW_TRAIL.length)|0]}}catch(e){}return t}}
// following on a highway: what's ahead is measured along the highway (so a car in the next lane on a curve doesn't count)
let HW_FR=0;const hwCP=(o,H)=>{if(!o._hp||o._hp.f!==HW_FR||o._hp.H!==H)o._hp={f:HW_FR,H,p:hwProj(H,o.x,o.y)};return o._hp.p};
function hwAhead(t,H){const me=hwCP(t,H),dir=me.off>=0?1:-1,look=40+t.v*.55+t.len;let best=0;
 const chk=(o,w,obj,still)=>{const p=o._hp!==undefined||obj!=='x'?hwCP(o,H):hwProj(H,o.x,o.y);if(!p||p.d>HW_FULL+HW_SH+40)return;const f=(p.s-me.s)*dir,l=Math.abs(p.off-me.off);if(f>t.len*.5&&f<look&&l<w+t.wid&&(!best||f<best.f))best={f,obj,still}};
 if(HD.car&&feat('cars'))chk(HD.car,16,'car',Math.abs(HD.car.v)<5&&!HD.drive);if(!HD.drive&&!HD.boat&&!HD.fly&&!HD.chute)chk(HD.me,12,'me',0);
 if(t.ghost<=0)HD.tf.forEach(o=>{if(o!==t&&!o.gone)chk(o,o.wid,o,o.v<5)});
 if(HD.husk)chk(HD.husk,18,'husk',1);[HD.tow,HD.towLeave].forEach(T=>{if(T&&T.x!=null&&T.ph!='wait')chk(T,18,'tow',T.ph=='hook')});(HD.tfX||[]).forEach(o=>chk(o,o.w||16,'x',1));return best}
if(typeof tfAhead=='function'){const _ah=tfAhead;tfAhead=function(t,...a){try{const L=t&&t.L;if(L&&L.hw&&HD&&!HD.rc&&t.s>=L.hs[0]-40&&t.s<=L.hs[1]+40){const H=hwOn(t.x,t.y);if(H)return hwAhead(t,H)}}catch(e){console.error(e)}return _ah.call(this,t,...a)}}
if(typeof tfTurnAhead=='function'){const _ta=tfTurnAhead;tfTurnAhead=function(L,...a){if(L&&L.hw){if(L.cor){const s=a[0],k=L.cr||(L.cr=L.q.map((p,i)=>i&&i<L.q.length-1&&Math.abs(Math.sin(Math.atan2(L.q[i+1][1]-p[1],L.q[i+1][0]-p[0])-Math.atan2(p[1]-L.q[i-1][1],p[0]-L.q[i-1][0])))>.7?L.d[i]:-1).filter(d=>d>0));for(const d of k)if(d-s>-10&&d-s<a[1])return d-s}return -1}return _ta.call(this,L,...a)}}
// faster on the highway: each car's top speed is set for where it is
if(typeof tfStep=='function'){const _ts=tfStep;tfStep=function(dt,...a){HW_FR++;try{if(HD&&HD.tf)HD.tf.forEach(t=>{if(t.gone||!t.L)return;if(t.top!==t.hwSet)t.top0=t.top;
   const L=t.L,on=L.hw&&t.s>=L.hs[0]&&t.s<=L.hs[1];t.top=on?t.top0*(t.kind=='semi'?1.6:L.fast?1.9:1.7):t.top0;t.hwSet=t.top})}catch(e){}return _ts.call(this,dt,...a)}}
// more cars when the map opens: some start out on the highways
if(typeof tfInit=='function'){const _ti=tfInit;tfInit=function(...a){const r=_ti.apply(this,a);try{if(HD&&HD.tf&&HD.tf.length&&typeof tfOn=='function'&&tfOn()){const hw=TF_LANES.filter(L=>L.hw);let i=HD.tf.length;
  for(let k=0;k<12;k++){const L=hw[k%hw.length];if(!(L.hs[1]>L.hs[0]))continue;const s=L.hs[0]+rnd()*(L.hs[1]-L.hs[0]);if(HD.tf.some(o=>o.L===L&&Math.abs(o.s-s)<160))continue;const t=tfMake(i++,L,s);tfPlace(t);t.v=t.top;HD.tf.push(t)}}}catch(e){console.error(e)}return r}}
// ---------- the minimap covers the wider map ----------
const HW_MMW=280;
hd2Mini=function(){if(HD2MM)return HD2MM;const W=HW_MMW,Hh=Math.round(W*HDH/HDW),c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');
 if(g&&g.drawImage){const k=W/HDW;g.imageSmoothingEnabled=true;g.drawImage(hdBake(),0,0,HW_W0,HDH,0,0,HW_W0*k,HDH*k);const e=hwBake();g.drawImage(e,0,0,e.width,e.height,HW_W0*k,0,e.width*k,HDH*k);
  const r=hwRoof();if(r.ox!=null)g.drawImage(r,r.ox*k,r.oy*k,r.width*k,r.height*k)}HD2MM=c;return c};
hd2MiniDraw=function(g){if(!HD||!HD.cv)return;const h=HDS();if(h.mm===0)return;const W=HW_MMW,Hh=Math.round(W*HDH/HDW),x0=innerWidth-W-12,y0=12,k=W/HDW,P0=(x,y)=>[x0+x*k,y0+y*k];
 g.save();g.setTransform(HD.dpr||1,0,0,HD.dpr||1,0,0);g.globalAlpha=.92;g.fillStyle='#0b1626e0';g.fillRect(x0-4,y0-4,W+8,Hh+8);g.drawImage(hd2Mini(),x0,y0,W,Hh);g.globalAlpha=1;
 const Z=HD.Z,[cx,cy]=HD.cam;g.strokeStyle='#ffffffaa';g.lineWidth=1;g.strokeRect(x0+cx*k,y0+cy*k,innerWidth/Z*k,innerHeight/Z*k);
 const dot=(x,y,c,r)=>{const q=P0(x,y);g.fillStyle=c;g.beginPath();g.arc(q[0],q[1],r||2.5,0,7);g.fill()};
 HD2DOTS.forEach(f=>{try{f(dot)}catch(e){}});
 if(HD.car&&!HD.drive)dot(HD.car.x,HD.car.y,'#22d3ee',3);dot(HD.me.x,HD.me.y,'#ffffff',4);
 g.fillStyle='#cbd5e1';g.font='bold 10px "Trebuchet MS",sans-serif';g.textAlign='right';g.textBaseline='top';g.fillText('M hides the map',x0+W,y0+Hh+6);g.restore()};
// ---------- a word the first time you drive onto a highway; never stuck in a wall when you come back ----------
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD&&HD.drive&&HD.car&&hwLive()){const H=hwOn(HD.car.x,HD.car.y);
  if(H&&HD.hwOn!==H.k&&Math.abs(HD.car.v)>60){if(!HD.hwSeen){HD.hwSeen=1;hdToast(`${H.n}: your top speed is up a third out here. Traffic is fast, so watch your mirrors.`)}else hdToast(`${H.n}`)}HD.hwOn=H?H.k:null}}catch(e){console.error(e)}return r}}
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{const C=HD&&HD.car;if(C&&typeof hdCarFree=='function'&&!hdCarFree(C.x,C.y,C.a)&&typeof hdCarPlace=='function'&&typeof HD_HOMESPOT!='undefined'){hdCarPlace(HD_HOMESPOT);if(HD.drive&&HD.car){HD.me.x=HD.car.x;HD.me.y=HD.car.y}}}catch(e){console.error(e)}return r}}
