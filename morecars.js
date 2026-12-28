'use strict';
// Neighborhood: cars parked in the driveways and in the mall's lot. Parked cars are solid. This file wraps functions from
// hood.js and cars.js and leaves the originals alone. Load it after roads.js, areas.js, places.js and hwy.js.
const MC_COL=['#dc2626','#2563eb','#f8fafc','#111827','#16a34a','#9ca3af','#7c3aed','#ea580c','#0891b2','#facc15','#db2777','#7c2d12','#1e3a8a','#14b8a6'];
const MC_STY=['sedan','hatch','suv','pickup','wagon','mini','sport','muscle','convertible','jeep','minivan','sedan','suv','super','hotrod'];
let MC_SPOTS=null;
// the parking places: one beside each house, and the stalls in the mall's lot. The same cars every visit.
function mcSpots(){if(MC_SPOTS)return MC_SPOTS;const sd={v:29},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,want=[];
 HDHOUSE.forEach(h=>{if(h.dw)want.push([h.x+h.w+28,h.y+h.h-36,Math.PI/2,1])});       // at the end of its driveway (roads.js)
 for(let i=0;i<6;i++){want.push([4819+i*38,1150,-Math.PI/2,0]);want.push([4819+i*38,1280,Math.PI/2,0])}
 const out=[];want.forEach(([x,y,a,drive])=>{const st=MC_STY[(r()*MC_STY.length)|0],c=MC_COL[(r()*MC_COL.length)|0],len=hdBodyOf(st).L*.62,half=len/2-12;
  if(drive&&[-half,0,half].some(d=>hdSolid(x,y+d,16)))return;
  out.push({x,y,a:r()<.5?a:-a,st,c,len,drive})});
 return MC_SPOTS=out}
const mcOn=()=>typeof feat=='function'&&feat('cars');
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;if(!MC_SPOTS||!mcOn())return false;
  return MC_SPOTS.some(o=>Math.abs(x-o.x)<10+rad*.7&&Math.abs(y-o.y)<o.len/2+rad*.7)}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(!HD||!mcOn())return;
  const me={x:HD.me.x,y:HD.me.y};
  mcSpots().forEach(o=>{if(Math.abs(o.x-me.x)>1400||Math.abs(o.y-me.y)>1000)return;
   all.push([o.y,()=>{g.save();g.translate(o.x,o.y);g.scale(.62,.62);hdCarTop(g,0,0,o.a,o.c,o.st);g.restore()}])})}catch(e){console.error(e)}}}
