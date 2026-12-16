'use strict';
// Shaped places (Neighborhood). Every building in town is a box, so the new land past the old east edge (hwy.js) gets
// places with other shapes, each solid exactly where its walls are:
//  inside the Highway 1 loop: Eastgate Mall (an L), the Dome (round), Hex Hall (a hexagon) and Triangle Plaza;
//  up north: Frostbite Lodge (an octagon) and North Star Garden (a five-point star);
//  out east: the Diamond Drive-In (a diamond, with its big screen) and the Half Moon Motel (a crescent round a pool);
//  down south: Crossroads Chapel (a cross) and the Horseshoe Amphitheater (a half circle of seats round a stage).
// Buildings open with E at their door like the shops; the plaza, the garden and the amphitheater you just walk into.
// The first time you find each place you get +1 fame (people post about it); each one says how many you've found.
// This file adds to hwy.js's picture of the new land (HWX) and wraps hdSolid, hdEnter and hdStep. Load it after hwy.js.
// ---------- shapes ----------
const plReg=(cx,cy,r,n,rot)=>{const p=[];for(let i=0;i<n;i++){const a=(rot||0)+i/n*Math.PI*2;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p};
const plStar=(cx,cy,R1,R2,n)=>{const p=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i/n*Math.PI,r=i%2?R2:R1;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p};
const plArc=(cx,cy,r,a0,a1,n)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return p};
// k, name, icon, shape, solid building or walk-in ground, door (buildings), colors, what it says inside
const PLACES=[
 {k:'mall',n:'Eastgate Mall',ic:'🛍️',sh:{t:'poly',p:[[4580,940],[5020,940],[5020,1090],[4770,1090],[4770,1320],[4580,1320]]},b:1,door:[4675,1334],col:'#7c3aed',
  txt:'An L-shaped mall: stores along one arm, a food court in the corner and a cinema at the end of the other. Somebody asks for a selfie by the escalators.'},
 {k:'dome',n:'The Dome',ic:'🏟️',sh:{t:'circ',x:5330,y:1330,r:210},b:1,door:[5330,1554],col:'#e2e8f0',
  txt:'A round arena under a white roof. Concerts, boxing, monster trucks, and the city\'s indoor team on Thursdays. The ushers know your name.'},
 {k:'hex',n:'Hex Hall',ic:'🏛️',sh:{t:'poly',p:plReg(5960,1110,150,6,0)},b:1,door:[5960,1254],col:'#0f766e',
  txt:'A six-sided museum of sports history. One wall is all helmets, one is all sneakers, one is all trophies. There\'s an empty spot that might be yours one day.'},
 {k:'tri',n:'Triangle Plaza',ic:'🔺',sh:{t:'poly',p:[[5700,1780],[6250,1780],[5975,1400]]},b:0,col:'#cbbd99',
  txt:'A triangle of paving stones with a bronze runner at the middle. Skaters love the slopes.'},
 {k:'lodge',n:'Frostbite Lodge',ic:'🏔️',sh:{t:'poly',p:plReg(4900,310,150,8,Math.PI/8)},b:1,door:[4900,463],col:'#7c2d12',
  txt:'An eight-sided log lodge with a fireplace in the middle of the room. Hot cocoa, board games and a moose head called Gary.'},
 {k:'star',n:'North Star Garden',ic:'⭐',sh:{t:'poly',p:plStar(5900,330,235,98,5)},b:0,col:'#7ec46a',
  txt:'A garden planted in a five-point star, a different flower in every point. Best seen from above, they say.'},
 {k:'diamond',n:'Diamond Drive-In',ic:'🎬',sh:{t:'poly',p:[[7120,410],[7270,560],[7120,710],[6970,560]]},b:1,door:[7120,724],col:'#be123c',
  txt:'A diamond-shaped snack bar in front of a giant screen. Tonight: a double feature of old kung-fu movies. Popcorn is free for athletes, apparently.'},
 {k:'moon',n:'Half Moon Motel',ic:'🌙',sh:{t:'cres',x:7030,y:1900,r:200,x2:7115,y2:1900,r2:165},b:1,door:[7030,2114],col:'#1e3a8a',
  txt:'A crescent of rooms around a kidney-shaped pool. The sign says "Vacancy" and has said so since 1974.'},
 {k:'chapel',n:'Crossroads Chapel',ic:'⛪',sh:{t:'poly',p:[[4955,2120],[5045,2120],[5045,2215],[5150,2215],[5150,2305],[5045,2305],[5045,2420],[4955,2420],[4955,2305],[4850,2305],[4850,2215],[4955,2215]]},b:1,door:[5000,2434],col:'#f5f5f4',
  txt:'A small chapel built in the shape of a cross. Quiet inside, with a bench that has your team\'s name carved in it.'},
 {k:'amph',n:'Horseshoe Amphitheater',ic:'🎭',sh:{t:'poly',p:[[5830,2290]].concat(plArc(6000,2290,170,Math.PI,Math.PI*2,24))},b:0,col:'#a8a29e',
  txt:'Half-circle stone seats facing a little stage. A jazz trio is warming up.'}];
// a point inside a polygon (even-odd), and the distance to its edges
function plPin(p,x,y){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function plEdge(p,x,y){let d=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,u=clamp(((x-a[0])*dx+(y-a[1])*dy)/l,0,1);d=Math.min(d,Math.hypot(x-a[0]-dx*u,y-a[1]-dy*u))}return d}
// inside the shape, grown by pad
function plIn(sh,x,y,pad){pad=pad||0;if(sh.t=='circ')return Math.hypot(x-sh.x,y-sh.y)<sh.r+pad;
 if(sh.t=='cres')return Math.hypot(x-sh.x,y-sh.y)<sh.r+pad&&Math.hypot(x-sh.x2,y-sh.y2)>sh.r2-pad;
 return plPin(sh.p,x,y)||(pad>0&&plEdge(sh.p,x,y)<pad)}
const plBox=sh=>sh.t=='circ'||sh.t=='cres'?[sh.x-sh.r,sh.y-sh.r,sh.x+sh.r,sh.y+sh.r]:sh.p.reduce((b,q)=>[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[0]),Math.max(b[3],q[1])],[1e9,1e9,-1e9,-1e9]);
PLACES.forEach(P=>P.bb=plBox(P.sh));
const plAt=(x,y,pad)=>PLACES.find(P=>x>P.bb[0]-60&&x<P.bb[2]+60&&y>P.bb[1]-60&&y<P.bb[3]+60&&plIn(P.sh,x,y,pad));
// small solid things on the open places: the plaza's statue, the amphitheater's stage, the drive-in screen
const PL_BITS=[{x:5975,y:1655,r:22},{box:[5950,2265,100,60]},{box:[6910,1005,420,24]}];
// ---------- solid where the walls are ----------
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;try{if(x<HW_W0-60||(HD&&HD.rc))return false;
  const P=plAt(x,y,rad*.8);if(P&&P.b)return true;
  for(const q of PL_BITS){if(q.box){const b=q.box;if(x>b[0]-rad&&x<b[0]+b[2]+rad&&y>b[1]-rad&&y<b[1]+b[3]+rad)return true}else if(Math.hypot(x-q.x,y-q.y)<q.r+rad)return true}}catch(e){}return false}}
// no trees growing through the new places
if(typeof HDTREE!='undefined')for(let i=HDTREE.length-1;i>=0;i--){const t=HDTREE[i];if(t.x>HW_W0-40&&(plAt(t.x,t.y,t.r+30)||PL_BITS.some(q=>q.box&&t.x>q.box[0]-40&&t.x<q.box[0]+q.box[2]+40&&t.y>q.box[1]-60&&t.y<q.box[1]+q.box[3]+60)))HDTREE.splice(i,1)}
// buildings join the town's list for their doors (E at the door, the "E  name" bubble); their box is just a point,
// so the town's own box-shaped walls don't get in the way of the real shape
PLACES.forEach(P=>{if(P.b&&typeof HDBLD!='undefined')HDBLD.push({k:'pl_'+P.k,n:P.n,ic:P.ic,x:P.door[0],y:P.door[1]-14,w:0,h:0,door:'s',roof:P.col,pl:P})});
// ---------- drawing ----------
function plPath(g,sh){g.beginPath();if(sh.t=='circ'){g.arc(sh.x,sh.y,sh.r,0,Math.PI*2);return}
 if(sh.t=='cres'){g.arc(sh.x,sh.y,sh.r,0,Math.PI*2);g.moveTo(sh.x2+sh.r2,sh.y2);g.arc(sh.x2,sh.y2,sh.r2,0,Math.PI*2,true);return}
 sh.p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()}
const plFill=(g,sh,col)=>{g.fillStyle=col;plPath(g,sh);if(sh.t=='cres')g.fill('evenodd');else g.fill()};
function plShade(c,k){const n=parseInt(c.slice(1),16),f=v=>clamp(Math.round(v*k),0,255);return'#'+((1<<24)+(f(n>>16)<<16)+(f((n>>8)&255)<<8)+f(n&255)).toString(16).slice(1)}
const plMid=P=>P.sh.t=='circ'||P.sh.t=='cres'?[P.sh.x,P.sh.y]:[(P.bb[0]+P.bb[2])/2,(P.bb[1]+P.bb[3])/2];
// the ground under the walk-in places, then the buildings (each with its own roof), then the names
HWX.push({z:15,f:g=>{const sd={v:808},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,P=k=>PLACES.find(q=>q.k==k);
 // Triangle Plaza: paving in triangles, a statue
 {const T=P('tri');plFill(g,T.sh,'#d6c9a3');g.save();plPath(g,T.sh);g.clip();g.strokeStyle='#b8a982';g.lineWidth=2;for(let i=-20;i<30;i++){g.beginPath();g.moveTo(5600+i*40,1800);g.lineTo(5600+i*40+230,1400);g.stroke();g.beginPath();g.moveTo(5600+i*40,1400);g.lineTo(5600+i*40+230,1800);g.stroke()}g.restore();
  g.strokeStyle='#8c7f5e';g.lineWidth=5;plPath(g,T.sh);g.stroke();g.fillStyle='#57534e';g.beginPath();g.arc(5975,1655,24,0,7);g.fill();g.fillStyle='#b45309';g.beginPath();g.arc(5975,1650,12,0,7);g.fill();g.fillStyle='#92400e';g.fillRect(5966,1660,6,14);g.fillRect(5978,1656,6,14)}
 // North Star Garden: a different flower in each point, gravel paths
 {const S=P('star'),c=[5900,330],cols=['#f43f5e','#facc15','#a855f7','#fb923c','#38bdf8'];plFill(g,S.sh,'#4f8f3c');
  for(let i=0;i<5;i++){const a=-Math.PI/2+i/5*Math.PI*2;for(let k=0;k<70;k++){const d=40+r()*180,w=(1-d/235)*70*(r()-.5),x=c[0]+Math.cos(a)*d-Math.sin(a)*w,y=c[1]+Math.sin(a)*d+Math.cos(a)*w;if(!plIn(S.sh,x,y,-6))continue;g.fillStyle=cols[i];g.beginPath();g.arc(x,y,3+r()*2.5,0,7);g.fill();g.fillStyle='#fef9c3';g.fillRect(x-1,y-1,2,2)}}
  g.strokeStyle='#d6c9a3';g.lineWidth=10;for(let i=0;i<5;i++){const a=-Math.PI/2+(i+.5)/5*Math.PI*2;g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(c[0]+Math.cos(a)*98,c[1]+Math.sin(a)*98);g.stroke()}
  g.fillStyle='#d6c9a3';g.beginPath();g.arc(c[0],c[1],26,0,7);g.fill();g.fillStyle='#38bdf8';g.beginPath();g.arc(c[0],c[1],14,0,7);g.fill();g.strokeStyle='#2f6b2a';g.lineWidth=4;plPath(g,S.sh);g.stroke()}
 // Horseshoe Amphitheater: rows of seats round a stage
 {const A=P('amph');plFill(g,A.sh,'#a8a29e');g.strokeStyle='#78716c';g.lineWidth=3;for(let rr=70;rr<=165;rr+=19){g.beginPath();g.arc(6000,2290,rr,Math.PI,0);g.stroke()}
  g.strokeStyle='#d6d3d1';g.lineWidth=6;[-.75,-.5,-.25].forEach(f=>{const a=Math.PI*(1+f+1)/1;g.beginPath();g.moveTo(6000+Math.cos(Math.PI*(-f))*60,2290-Math.sin(Math.PI*(-f))*60);g.lineTo(6000+Math.cos(Math.PI*(-f))*170,2290-Math.sin(Math.PI*(-f))*170);g.stroke()});
  g.fillStyle='#7c2d12';g.fillRect(5950,2265,100,60);g.fillStyle='#991b1b';g.fillRect(5950,2265,100,10);g.fillStyle='#fde68a';[5970,6000,6030].forEach(x=>{g.beginPath();g.arc(x,2300,4,0,7);g.fill()})}
 // the drive-in: a gravel lot facing the big screen
 {g.fillStyle='#a8a29e';g.fillRect(6900,735,440,265);g.fillStyle='#8f8a84';for(let i=0;i<260;i++)g.fillRect(6900+r()*440,735+r()*265,3,2);g.strokeStyle='#d6d3d1';g.lineWidth=2;for(let y=790;y<990;y+=55){g.beginPath();g.moveTo(6920,y);g.lineTo(7320,y);g.stroke()}}
 // the mall's parking lot in the crook of the L
 {g.fillStyle='#4b5058';g.fillRect(4790,1110,230,210);g.strokeStyle='#e5e7ebaa';g.lineWidth=2;for(let x=4800;x<5020;x+=38){g.beginPath();g.moveTo(x,1120);g.lineTo(x,1180);g.moveTo(x,1250);g.lineTo(x,1310);g.stroke()}}
 // the motel's pool in the middle of the crescent
 {g.fillStyle='#d6d3d1';g.beginPath();g.ellipse(7105,1900,70,95,0,0,7);g.fill();g.fillStyle='#22d3ee';g.beginPath();g.ellipse(7105,1900,55,80,0,0,7);g.fill();g.fillStyle='#ffffff55';g.fillRect(7080,1850,30,3);g.fillRect(7095,1930,25,3)}}});
HWX.push({z:25,f:g=>{const sd={v:909},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647;
 PLACES.forEach(P=>{if(!P.b)return;const sh=P.sh,m=plMid(P);
  g.save();g.translate(9,11);plFill(g,sh,'#00000044');g.restore();                                     // shadow
  const gr=g.createLinearGradient?g.createLinearGradient(P.bb[0],P.bb[1],P.bb[2],P.bb[3]):null;if(gr){gr.addColorStop(0,plShade(P.col,1.18));gr.addColorStop(1,plShade(P.col,.82))}
  plFill(g,sh,gr||P.col);g.strokeStyle=plShade(P.col,.6);g.lineWidth=5;plPath(g,sh);g.stroke();
  // roof details that follow each shape
  g.save();plPath(g,sh);if(sh.t=='cres')g.clip('evenodd');else g.clip();g.strokeStyle=plShade(P.col,.75);g.lineWidth=2;
  if(P.k=='dome'){for(let rr=40;rr<210;rr+=34){g.beginPath();g.arc(sh.x,sh.y,rr,0,7);g.stroke()}for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.beginPath();g.moveTo(sh.x,sh.y);g.lineTo(sh.x+Math.cos(a)*210,sh.y+Math.sin(a)*210);g.stroke()}
   g.fillStyle='#bae6fd';g.beginPath();g.arc(sh.x,sh.y,36,0,7);g.fill()}
  else if(P.k=='hex'||P.k=='lodge'||P.k=='diamond'){sh.p.forEach(q=>{g.beginPath();g.moveTo(m[0],m[1]);g.lineTo(q[0],q[1]);g.stroke()});
   if(P.k=='hex'){g.fillStyle='#99f6e4';g.beginPath();plReg(m[0],m[1],46,6,0).forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()}
   if(P.k=='lodge'){g.fillStyle='#57534e';g.fillRect(m[0]-14,m[1]-14,28,28);g.fillStyle='#a8a29e88';g.beginPath();g.arc(m[0]+6,m[1]-24,10,0,7);g.arc(m[0]+16,m[1]-40,13,0,7);g.fill()}
   if(P.k=='diamond'){g.fillStyle='#fde68a';for(let i=0;i<12;i++){const a=i/12*Math.PI*2;g.beginPath();g.arc(m[0]+Math.cos(a)*120*.65,m[1]+Math.sin(a)*120*.65,4,0,7);g.fill()}}}
  else if(P.k=='mall'){g.fillStyle=plShade(P.col,.7);for(let i=0;i<14;i++){const x=4600+r()*400,y=960+r()*340;if(plIn(sh,x,y,-14))g.fillRect(x,y,18,12)}g.fillStyle='#bae6fd99';g.fillRect(4600,1000,400,22);g.fillRect(4640,1100,22,200)}
  else if(P.k=='moon'){for(let i=0;i<14;i++){const a=Math.PI*.38+i/13*Math.PI*1.24;g.beginPath();g.moveTo(sh.x2+Math.cos(a)*sh.r2,sh.y2+Math.sin(a)*sh.r2);g.lineTo(sh.x+Math.cos(a)*sh.r,sh.y+Math.sin(a)*sh.r);g.stroke()}}
  else if(P.k=='chapel'){g.strokeStyle='#a8a29e';g.lineWidth=4;g.beginPath();g.moveTo(5000,2125);g.lineTo(5000,2415);g.moveTo(4855,2260);g.lineTo(5145,2260);g.stroke();g.fillStyle='#d97706';g.beginPath();g.arc(5000,2260,16,0,7);g.fill()}
  g.restore();
  // the door: a step and a mat
  const d=P.door;g.fillStyle='#3f2a1a';g.fillRect(d[0]-16,d[1]-20,32,10);g.fillStyle='#fbbf24';g.fillRect(d[0]-12,d[1]-9,24,6)});
 // the drive-in's screen
 g.fillStyle='#00000040';g.fillRect(6916,1013,420,24);g.fillStyle='#e7e5e4';g.fillRect(6910,1005,420,24);g.fillStyle='#57534e';[6930,7120,7310].forEach(x=>g.fillRect(x-4,1025,8,14))}});
HWX.push({z:45,f:g=>PLACES.forEach(P=>{const m=plMid(P),y=P.k=='moon'?P.bb[1]-22:P.k=='diamond'?P.bb[1]-18:P.k=='amph'?P.bb[1]-20:P.k=='star'?P.bb[1]-14:P.b?m[1]:P.bb[1]-18;hdSign(g,m[0],y,`${P.ic} ${P.n}`,P.b?16:15,P.b?'#0b1626dd':'#5b3a1ecc')})});
// ---------- visiting ----------
function plSeen(){const h=HDS();if(!h.pv||typeof h.pv!='object')h.pv={};return h.pv}
function plFind(P){const pv=plSeen();if(pv[P.k])return false;pv[P.k]=1;try{fameAdd(1)}catch(e){}if(typeof save=='function')save();return true}
const plCount=()=>Object.keys(plSeen()).filter(k=>PLACES.some(P=>P.k==k)).length;
function plList(){const pv=plSeen();return`<p class="small">Places you've found: <b>${plCount()} of ${PLACES.length}</b></p><div class="hdgrid">${PLACES.map(P=>`<span class="small" style="display:inline-block;margin:2px 8px 2px 0;opacity:${pv[P.k]?1:.45}">${pv[P.k]?P.ic:'❔'} ${pv[P.k]?esc(P.n):'???'}</span>`).join('')}</div>`}
function plOpen(P){const first=plFind(P);hdPanel('pl_'+P.k,`${P.ic} ${P.n}`,`<p>${esc(P.txt)}</p>${first?'<p><b>First visit: +1 fame.</b> People are posting pictures of you here.</p>':''}${plList()}`)}
{const _he=hdEnter;hdEnter=function(k,...a){try{if(typeof k=='string'&&k.startsWith('pl_')){const P=PLACES.find(q=>'pl_'+q.k==k);if(P&&HD)return plOpen(P)}}catch(e){console.error(e)}return _he.call(this,k,...a)}}
// walking (or driving) into the plaza, the garden or the amphitheater
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD&&HD.me&&!HD.pan&&!HD.rc){const me=HD.me,P=me.x>HW_W0-60?plAt(me.x,me.y,0):null,k=P&&!P.b?P.k:null;
  if(k&&HD.plIn!==k){const first=plFind(P);hdToast(`${P.ic} ${P.n}${first?' · first visit, +1 fame':''}. ${P.txt.split('.')[0]}.`)}HD.plIn=k}}catch(e){console.error(e)}return r}}
