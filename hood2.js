'use strict';
// A much bigger Neighborhood. The old town (the shops, the park, the dealer) stays where it was in the top-left
// corner; the map grows from 2400 x 1600 to 4200 x 2800 with new roads to drive on:
//  - More streets: East Avenue, South Boulevard, Lake Drive and Far East Road make big loops to cruise and drift around
//    (where every street runs, and what it looks like, is in roads.js).
//  - New streets of houses in the north-east, south-west and south-east, a town square with a fountain, a lake with a
//    shore path, a beach, and Ace Salvage (where wrecks get towed).
//  - The Lakeside Speedway stadium sits between East Avenue and Far East Road (racing is in race.js).
// Also a minimap in the top-right corner (M hides or shows it), and more people out walking.
// This file wraps functions from hood.js and leaves the originals alone. Load it after wreck.js.
HDW=4200;HDH=2800;
const HD2LAKE={x:1875,y:2275,rx:560,ry:190},HD2FOUNT={x:1875,y:1740,r:46},HD2JUNK={x:220,y:2050,w:480,h:330};
// ---------- houses, trees and paths in the new parts of town ----------
{const R0=['#9a3412','#475569','#166534','#7c2d12','#1e3a8a','#6b21a8','#92400e','#334155','#0f766e','#7f1d1d','#3f6212','#4c1d95','#155e75','#854d0e'];let k=0;
 const add=(x,y)=>HDHOUSE.push({x,y,w:170,h:150,roof:R0[(k++)%R0.length]});
 [2720,2960,3200,3440,3680].forEach(x=>{add(x,90);add(x,390)});                     // north-east
 [90,330,570,810].forEach(x=>add(x,1660));                                         // south-west, along the cross street
 [2720,2960,3200,3440,3680].forEach(x=>{add(x,2070);add(x,2330)});                 // south-east
 add(790,2080);add(790,2330)}
{const sd={v:23},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,T=(x,y)=>HDTREE.push({x:x+(r()-.5)*24,y:y+(r()-.5)*24,r:20+r()*12});
 [[2460,120],[2460,330],[2460,560],[4000,80],[4120,260],[4020,450],[4130,600],[3930,340],[2700,600],[3900,610],
  [1290,1640],[1290,1830],[2470,1640],[2470,1830],[1500,1830],[2250,1830],[1700,1625],[2050,1625],
  [60,2080],[60,2300],[60,2480],[1120+150,2480],[2490,2100],[2490,2400],[4140,2100],[4140,2400],[4140,1300],[4140,900],[3930,2480],
  [150,2720],[600,2740],[1050,2720],[1500,2745],[1950,2720],[2400,2740],[2850,2720],[3300,2745],[3750,2720],[4150,2740]].forEach(([x,y])=>T(x,y))}
{const _np=hdNpcs;hdNpcs=function(...a){const out=_np.apply(this,a);try{const n0=out.length,cols=['#ef4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ec4899','#f8fafc','#64748b','#14b8a6','#84cc16'],sk=['#f2d0b1','#e0ac85','#c68863','#a86b4a','#8a5536','#6b3f26'],hr=['#1f1a17','#3b2414','#a16b2c','#d9b25c','#7a7a7a'];
 for(let i=0;i<20;i++){const w=HDNPCW[(6+i)%HDNPCW.length],f=rnd(),x=w[0]+(w[2]-w[0])*f,y=w[1]+(w[3]-w[1])*f;
  out.push({w,f,d:rnd()<.5?1:-1,sp:45+rnd()*35,x,y,a:0,ph:rnd()*6,stop:0,say:'',sayT:0,cool:2+rnd()*6,o:{shirt:cols[(i+n0)%cols.length],skin:sk[(rnd()*sk.length)|0],hair:hr[(rnd()*hr.length)|0],hat:rnd()<.25?'cap':null,hatC:cols[(i+3)%cols.length],pants:rnd()<.5?'#1f2937':'#334155'}})}}catch(e){console.error(e)}return out}}
// ---------- the lake, the fountain and the salvage yard fence are solid ----------
const hd2InLake=(x,y,pad)=>{const dx=(x-HD2LAKE.x)/(HD2LAKE.rx+pad),dy=(y-HD2LAKE.y)/(HD2LAKE.ry+pad);return dx*dx+dy*dy<1};
function hd2Fence(x,y,rad){const J=HD2JUNK,gx=J.x+J.w/2;if(x<J.x-rad||x>J.x+J.w+rad||y<J.y-rad||y>J.y+J.h+rad)return false;
 const nearL=Math.abs(x-J.x)<rad+4,nearR=Math.abs(x-(J.x+J.w))<rad+4,nearB=Math.abs(y-(J.y+J.h))<rad+4,nearT=Math.abs(y-J.y)<rad+4&&Math.abs(x-gx)>80;return nearL||nearR||nearB||nearT}
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;
  return hd2InLake(x,y,rad*.6)||Math.hypot(x-HD2FOUNT.x,y-HD2FOUNT.y)<HD2FOUNT.r+rad||hd2Fence(x,y,rad)}}
// ---------- drawing the new parts of town (once) ----------
function hd2Draw(g){const sd={v:91},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 // more grass texture where the map grew
 for(let i=0;i<9000;i++){const x=r()*HDW,y=r()*HDH;if(x<2400&&y<1600)continue;F(r()<.5?'#559749':'#437e38',x,y,3+r()*5,2+r()*3)}
 // the beach along the bottom
 F('#e8d9a8',0,2662,HDW,HDH-2662);for(let i=0;i<1400;i++)F(r()<.5?'#dccb93':'#f1e5bd',r()*HDW,2662+r()*(HDH-2662),3,2);
 F('#3b82f6',0,2770,HDW,30);g.fillStyle='#93c5fd88';for(let x=0;x<HDW;x+=46)g.fillRect(x,2768,24,3);
 // the town square and the fountain
 g.fillStyle='#cfc6ad';hdRR(g,1300,1625,1150,230,18);g.fill();g.strokeStyle='#a8a190';g.lineWidth=3;g.stroke();
 g.fillStyle='#b9b09a';for(let x=1320;x<2440;x+=40)for(let y=1640;y<1850;y+=40)if((x/40+y/40)%2<1)g.fillRect(x,y,40,40);
 g.fillStyle='#64748b';g.beginPath();g.arc(HD2FOUNT.x,HD2FOUNT.y,HD2FOUNT.r+8,0,7);g.fill();g.fillStyle='#38bdf8';g.beginPath();g.arc(HD2FOUNT.x,HD2FOUNT.y,HD2FOUNT.r,0,7);g.fill();
 g.fillStyle='#e0f2fe';g.beginPath();g.arc(HD2FOUNT.x,HD2FOUNT.y,12,0,7);g.fill();hdSign(g,HD2FOUNT.x,1615,'Town Square',15,'#5b3a1ecc');
 // the lake with a shore path
 {const L=HD2LAKE;g.fillStyle='#d8cba5';g.beginPath();g.ellipse(L.x,L.y,L.rx+34,L.ry+34,0,0,7);g.fill();g.fillStyle='#5ea34f';g.beginPath();g.ellipse(L.x,L.y,L.rx+14,L.ry+14,0,0,7);g.fill();
  const lg=g.createRadialGradient?g.createRadialGradient(L.x,L.y,20,L.x,L.y,L.rx):null;if(lg){lg.addColorStop(0,'#1d4ed8');lg.addColorStop(1,'#3b82f6')}g.fillStyle=lg||'#2563eb';g.beginPath();g.ellipse(L.x,L.y,L.rx,L.ry,0,0,7);g.fill();
  g.fillStyle='#93c5fd66';for(let i=0;i<70;i++){const a=r()*7,k=r()*.85;g.fillRect(L.x+Math.cos(a)*L.rx*k,L.y+Math.sin(a)*L.ry*k,14+r()*10,2)}
  g.fillStyle='#78350f';g.fillRect(L.x-14,L.y-L.ry-30,28,64);hdSign(g,L.x,L.y-L.ry-44,'Mirror Lake',15,'#5b3a1ecc')}
 // Ace Salvage
 {const J=HD2JUNK;F('#6b6255',J.x,J.y,J.w,J.h);for(let i=0;i<500;i++)F(r()<.5?'#5b5347':'#7a705f',J.x+r()*J.w,J.y+r()*J.h,4,3);
  g.strokeStyle='#9ca3af';g.lineWidth=4;g.beginPath();g.moveTo(J.x+J.w/2-80,J.y);g.lineTo(J.x,J.y);g.lineTo(J.x,J.y+J.h);g.lineTo(J.x+J.w,J.y+J.h);g.lineTo(J.x+J.w,J.y);g.lineTo(J.x+J.w/2+80,J.y);g.stroke();
  g.strokeStyle='#d1d5db55';g.lineWidth=1;for(let x=J.x;x<J.x+J.w;x+=10){g.beginPath();g.moveTo(x,J.y+J.h-2);g.lineTo(x+10,J.y+J.h+2);g.stroke()}
  [[J.x+60,J.y+70,'#7c2d12',.3,'muscle'],[J.x+150,J.y+60,'#1e3a8a',-.2,'hatch'],[J.x+90,J.y+150,'#525252',1.4,'pickup'],[J.x+60,J.y+250,'#713f12',.1,'wagon'],[J.x+400,J.y+80,'#3f3f46',-.4,'mini'],[J.x+420,J.y+200,'#7f1d1d',1.2,'sedan'],[J.x+380,J.y+280,'#374151',.2,'suv']].forEach(([x,y,c,a,st])=>{g.save();g.translate(x,y);g.scale(.62,.62);hdCarTop(g,0,0,a,c,st);g.fillStyle='#0004';g.beginPath();g.arc(0,0,30,0,7);g.fill();g.restore()});
  hdSign(g,J.x+J.w-90,J.y-18,'🔩 Ace Salvage',15,'#5b3a1ecc')}}
// ---------- the minimap (top right; M hides it) ----------
let HD2MM=null;const HD2DOTS=[];                      // other files add their own dots to the minimap here
function hd2Mini(){if(HD2MM)return HD2MM;const b=hdBake(),c=document.createElement('canvas');c.width=252;c.height=168;const g=c.getContext('2d');if(g&&g.drawImage){g.imageSmoothingEnabled=true;g.drawImage(b,0,0,HDW,HDH,0,0,252,168)}HD2MM=c;return c}
function hd2MiniDraw(g){if(!HD||!HD.cv)return;const h=HDS();if(h.mm===0)return;const dpr=HD.dpr||1,W=252,Hh=168,x0=innerWidth-W-12,y0=12,k=W/HDW,P0=(x,y)=>[x0+x*k,y0+y*k];
 g.save();g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=.92;g.fillStyle='#0b1626e0';g.fillRect(x0-4,y0-4,W+8,Hh+8);g.drawImage(hd2Mini(),x0,y0,W,Hh);g.globalAlpha=1;
 // what the screen shows
 const Z=HD.Z,[cx,cy]=HD.cam;g.strokeStyle='#ffffffaa';g.lineWidth=1;g.strokeRect(x0+cx*k,y0+cy*k,innerWidth/Z*k,innerHeight/Z*k);
 const dot=(x,y,c,r)=>{const q=P0(x,y);g.fillStyle=c;g.beginPath();g.arc(q[0],q[1],r||2.5,0,7);g.fill()};
 HD2DOTS.forEach(f=>{try{f(dot)}catch(e){}});
 if(HD.car&&!HD.drive)dot(HD.car.x,HD.car.y,'#22d3ee',3);dot(HD.me.x,HD.me.y,'#ffd84d',4);
 g.fillStyle='#cbd5e1';g.font='bold 10px "Trebuchet MS",sans-serif';g.textAlign='right';g.textBaseline='top';g.fillText('M hides the map',x0+W,y0+Hh+6);g.restore()}
{const _hd=hdDraw;hdDraw=function(...a){const r=_hd.apply(this,a);try{if(HD&&HD.cv&&!HD.pan){const g=HD.cv.getContext('2d');if(g&&g.drawImage)hd2MiniDraw(g)}}catch(e){console.error(e)}return r}}
{const _ck=hdCarKey;hdCarKey=function(k,...a){if(k=='m'&&HD){const h=HDS();h.mm=h.mm===0?1:0;save();return true}return _ck.call(this,k,...a)}}
{const _kt=hdKeysTxt;hdKeysTxt=function(...a){const r=_kt.apply(this,a);try{const el=$('hdkeys');if(el&&HD&&!/ M map/.test(el.textContent))el.textContent+=' · M map'}catch(e){}return r}}
