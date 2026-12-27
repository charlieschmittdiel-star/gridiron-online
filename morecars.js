'use strict';
// Neighborhood: a busier town. Extra traffic on the streets and highways, and cars parked beside the houses and in the
// mall's lot. Parked cars are solid. This file wraps functions from hood.js, cars.js and traffic.js and leaves the
// originals alone. Load it after traffic.js, areas.js, places.js and hwy.js.
const MC_COL=['#dc2626','#2563eb','#f8fafc','#111827','#16a34a','#9ca3af','#7c3aed','#ea580c','#0891b2','#facc15','#db2777','#7c2d12','#1e3a8a','#14b8a6'];
const MC_STY=['sedan','hatch','suv','pickup','wagon','mini','sport','muscle','convertible','jeep','minivan','sedan','suv','super','hotrod'];
let MC_SPOTS=null;
// the parking places: one beside each house, and the stalls in the mall's lot. The same cars every visit.
function mcSpots(){if(MC_SPOTS)return MC_SPOTS;const sd={v:29},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,want=[];
 HDHOUSE.forEach(h=>want.push([h.x+h.w+28,h.y+h.h-36,Math.PI/2,1]));
 for(let i=0;i<6;i++){want.push([4819+i*38,1150,-Math.PI/2,0]);want.push([4819+i*38,1280,Math.PI/2,0])}
 const out=[];want.forEach(([x,y,a,drive])=>{const st=MC_STY[(r()*MC_STY.length)|0],c=MC_COL[(r()*MC_COL.length)|0],len=hdBodyOf(st).L*.62,half=len/2-12;
  const road=HD_ROADS.some(([rx,ry,w,h])=>x>rx-18&&x<rx+w+18&&y>ry-len/2&&y<ry+h+len/2);
  if(drive&&(road||[-half,0,half].some(d=>hdSolid(x,y+d,16))))return;
  out.push({x,y,a:r()<.5?a:-a,st,c,len,drive})});
 return MC_SPOTS=out}
const mcOn=()=>typeof feat=='function'&&feat('cars');
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;if(!MC_SPOTS||!mcOn())return false;
  return MC_SPOTS.some(o=>Math.abs(x-o.x)<10+rad*.7&&Math.abs(y-o.y)<o.len/2+rad*.7)}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(!HD||!mcOn())return;
  const me={x:HD.me.x,y:HD.me.y};
  mcSpots().forEach(o=>{if(Math.abs(o.x-me.x)>1400||Math.abs(o.y-me.y)>1000)return;
   if(o.drive)all.push([-1e9,()=>{g.fillStyle='#9ca3af';g.fillRect(o.x-19,o.y-38,38,76)}]);
   all.push([o.y,()=>{g.save();g.translate(o.x,o.y);g.scale(.62,.62);hdCarTop(g,0,0,o.a,o.c,o.st);g.restore()}])})}catch(e){console.error(e)}}}
// more traffic: extra cars on every lane, spread out and never right on top of you
if(typeof tfInit=='function'){const _ti=tfInit;tfInit=function(...a){const r=_ti.apply(this,a);try{if(HD&&HD.tf&&HD.tf.length&&tfOn()){let i=HD.tf.reduce((m,t)=>Math.max(m,t.i),0)+1;
   TF_LANES.forEach(L=>{if(L.city)return;const want=Math.min(L.hw?4:L.loop?4:5,Math.floor(L.len/600));
    for(let tries=0;tries<30&&HD.tf.filter(o=>o.L===L).length<want;tries++){const s=L.hw&&L.hs?L.hs[0]+rnd()*(L.hs[1]-L.hs[0]):200+rnd()*(L.len-400),p=tfAt(L,s);
     if(Math.hypot(p[0]-HD.me.x,p[1]-HD.me.y)<400||HD.tf.some(o=>Math.hypot(o.x-p[0],o.y-p[1])<150))continue;
     const t=tfMake(i++,L,s);tfPlace(t);t.v=t.top*.8;HD.tf.push(t)}})}}catch(e){console.error(e)}return r}}
