'use strict';
// Gridiron City (Neighborhood). The map is about eight times bigger: 14,000 x 11,000. Old Town stays in the north-west and
// everything else is laid out round it so it makes sense:
//   north-west  Old Town, Eastgate, the farms (hood.js, hood2.js, hwy.js, places.js, areas.js)
//   middle      Gridiron Bay: open water with two big bridges over it (East Avenue and Far East Road carry on south)
//   south shore Gridiron City: harbor in the west, skyscrapers downtown, City Square, Central Park, the Gridiron Dome,
//               Midtown, then the houses of Maple Heights in the east
//   south       Cedar Valley (forest and a lake) and Gridiron International Airport
//   north-east  Pine Ridge: mountains and snow       far east  Dusty Flats: desert, with the town of Dry Gulch
// The streets are a grid, and a ring road goes round the lot. This file has the map's data (streets, blocks, buildings,
// trees), what's solid, the ground's painter (city3d.js uses it too), the traffic and the people that keep the streets
// round you busy, the shops' doors, the metro, and the radar (M: radar, whole map, off).
// Wraps hdSolid, hdStep, hdCarKey, hdKeyHook, hdEnter, hdCarDraw, hoodUI, tfInit, tfStep and hd2MiniDraw. Load after
// morecars.js; boats.js, planes.js and srace.js come after this file.
{const add=[['Career','cityLife','Busy city','Keeps the streets round you full of traffic and people anywhere on the big map. Off: only Old Town\'s people and cars.'],
  ['Career','metro','Metro','Metro stations in Old Town, downtown, the suburbs, the airport and further out. Ride free from one to another.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
HDW=14000;HDH=11000;
const gcOn=k=>typeof feat!='function'||feat(k);
const gcNew=(x,y)=>x>HW_E||y>2776;                  // past the old map
Object.assign(AR,{bay:{n:'Gridiron Bay',ic:'🌊',temp:'68°F',txt:'Open water. Sailboats, cargo ships, and two big bridges overhead.'},
 harbor:{n:'Harbor District',ic:'⚓',temp:'65°F',txt:'Cranes, containers and warehouses. The big ships dock here.'},
 downtown:{n:'Downtown',ic:'🌆',temp:'67°F',txt:'The middle of Gridiron City. Look up! City Square has shops, and Central Park is a block over.'},
 midtown:{n:'Midtown',ic:'🏟️',temp:'67°F',txt:'Brick apartments, corner shops and the Gridiron Dome.'},
 suburb:{n:'Maple Heights',ic:'🏡',temp:'69°F',txt:'Quiet streets, big yards, somebody is always mowing.'},
 forest:{n:'Cedar Valley',ic:'🌲',temp:'62°F',txt:'Deep woods round Cedar Lake. The ring road runs right through it.'},
 airport:{n:'Gridiron International',ic:'✈️',temp:'70°F',txt:'Planes come and go all day. The flying club is by the hangars.'},
 beach:{n:'Sunset Beach',ic:'🏖️',temp:'76°F',txt:'Palm trees and the best view of the skyline.'},
 hills:{n:'The Foothills',ic:'⛰️',temp:'64°F',txt:'Open country under the mountains. Mirror Lake is up the Summit Road.'}});
// ---------- the streets ----------
const GC_AX=[700,1180,1655,2130,2605,3078,3551,4025,4500,4975,5450,5925,6450,6975,7500,8030,8640,9250,9860,10470],GC_SY=[4440,4890,5340,5790,6240,6690,7140,7590];
const GC_HW=45,GC_SW=22,GC_IN=67;                    // half a road, a sidewalk, both
const GC_BR=[{x:2605,y0:2705,y1:4365,h:104},{x:4025,y0:2705,y1:4365,h:120,big:1}];      // the bridges
// roads: [x0, y0, x1, y1, name, country road (no sidewalks)]
const GC_RD=(()=>{const L=[],V=(x,y0,y1,n,c)=>L.push([x,y0,x,y1,n,c?1:0]),H=(y,x0,x1,n,c)=>L.push([x0,y,x1,y,n,c?1:0]);
 V(700,4440,7590,'Harbor Road');V(700,7590,10500,'Ring Road West',1);V(1180,4440,7590,'Dock Street');V(1655,4440,7590,'Anchor Avenue');V(2130,4440,7590,'Mason Avenue');
 V(2605,2640,7590,'East Avenue');V(3078,4440,7590,'Union Avenue');V(3551,4440,7590,'1st Avenue');V(4025,2640,7590,'Far East Avenue');V(4500,4440,7590,'Park Avenue');V(4500,7590,10500,'Cedar Road',1);
 V(4975,4440,5340,'Broadway');V(4975,6240,7590,'Broadway');V(5450,4440,7590,'Liberty Avenue');V(5925,4440,7590,'Grand Avenue');V(6450,4440,7590,'Stadium Way');V(6975,4440,5340,'Champions Avenue');V(6975,6240,7590,'Champions Avenue');
 V(7500,4440,7590,'Terminal Avenue');V(7500,7590,8110,'Airport Loop',1);V(8640,7590,8110,'Airport Loop',1);V(8030,4440,7590,'Bayshore Avenue');V(8640,4440,7590,'Maple Avenue');V(8640,900,4440,'Summit Road',1);V(9250,4440,7590,'Birch Avenue');V(9860,4440,7590,'Willow Avenue');
 V(10470,4440,7590,'Heights Avenue');V(10470,900,4440,'Summit Road',1);V(12400,2900,10500,'Ring Road East',1);
 H(4440,700,10470,'Bayfront Drive');H(4890,700,10470,'2nd Street');H(5340,700,10470,'3rd Street');H(5790,700,4500,'Center Street');H(5790,5450,6450,'Center Street');H(5790,7500,10470,'Center Street');H(6240,700,10470,'Main Street');H(6240,10470,14000,'Route 66',1);
 H(6690,700,10470,'6th Street');H(7140,700,10470,'7th Street');H(7590,700,10470,'South Street');H(8110,7500,8640,'Airport Loop',1);H(10500,700,12400,'Ring Road South',1);H(900,8640,10470,'Summit Road',1);H(2900,10470,12400,'Canyon Road',1);return L})();
GC_RD.forEach(([x0,y0,x1,y1])=>HD_ROADS.push(x0==x1?[x0-67,y0-67,134,y1-y0+134]:[x0-67,y0-67,x1-x0+134,134]));
if(typeof TW_ROADS!='undefined')GC_RD.forEach(([x0,y0,x1,y1])=>TW_ROADS.push([[x0,y0==2640?2595:y0],[x1,y1]]));      // the tow truck can get there too
// where they cross, and which ways out there are
const GC_X=(()=>{const L=[];GC_RD.forEach(v=>{if(v[0]!=v[2])return;GC_RD.forEach(h=>{if(h[1]!=h[3]||h[1]<v[1]||h[1]>v[3]||v[0]<h[0]||v[0]>h[2])return;const x=v[0],y=h[1];let c=L.find(q=>q.x==x&&q.y==y);if(!c)L.push(c={x,y,n:0,s:0,e:0,w:0});if(y>v[1])c.n=1;if(y<v[3])c.s=1;if(x>h[0])c.w=1;if(x<h[2])c.e=1})});
 const h9=L.find(q=>q.x==8030&&q.y==4440);if(h9)h9.n=1;L.forEach((c,i)=>{const arms=c.n+c.s+c.e+c.w,city=c.x<8100&&c.y>4400&&c.y<7600&&c.x>650;c.k=arms<3?'':city&&arms>2||c.y==6240?'light':'stop';c.o=((c.x/475|0)*2.25+(c.y/450|0)*3.1)%18});return L})();
const GC_XL=GC_X.filter(c=>c.k),GC_X0=TLW_X.slice();
// ---------- water, bridges and docks ----------
const GC_LAKES=[{x:2600,y:9080,rx:1150,ry:620,n:'Cedar Lake'},{x:9550,y:3420,rx:470,ry:270,n:'Mirror Lake'}],GC_ISLE={x:2950,y:9060,rx:150,ry:100};
const gcE=y=>7480+46*Math.sin(y/170)+14*Math.sin(y/61),gcW=y=>330+70*Math.sin(y/330)+24*Math.sin(y/97);      // the bay's east shore, the ocean's shore in the west
const GC_SEAWALL=4300;
// docks and piers: [x, y, w, h]. You can walk on them; boats go round them
const GC_DOCK=[[1486,2740,28,150],[1430,2862,140,26],[4590,3960,320,345],[5130,4080,26,225],[5130,4080,640,24],[5290,3930,22,160],[5450,3930,22,160],[5610,3930,22,160],[5744,3930,26,175],[2586,8384,28,140],[9536,3110,28,120]];
const gcEll=(L,x,y,p)=>{const a=(x-L.x)/(L.rx+(p||0)),b=(y-L.y)/(L.ry+(p||0));return a*a+b*b<1};
function gcWater(x,y){if(y<2776&&x<HW_E)return false;if(y<GC_SEAWALL&&y>2776&&x<gcE(y))return true;if(y>=GC_SEAWALL&&x<gcW(y))return true;return(gcEll(GC_LAKES[0],x,y)&&!gcEll(GC_ISLE,x,y))||gcEll(GC_LAKES[1],x,y)}
const gcBridge=(x,y)=>GC_BR.find(b=>Math.abs(x-b.x)<62&&y>b.y0&&y<b.y1)||null;
const gcDock=(x,y,p)=>GC_DOCK.some(d=>x>d[0]-p&&x<d[0]+d[2]+p&&y>d[1]-p&&y<d[1]+d[3]+p);
// how high the road is (the bridges climb; the docks are a step up)
const gcSm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function gcHgt(x,y){const b=gcBridge(x,y);if(b){const u=(y-b.y0)/(b.y1-b.y0);return b.h*Math.min(gcSm(u/.3),gcSm((1-u)/.3))*(.86+.14*Math.sin(u*Math.PI))}return gcDock(x,y,0)&&y>2776?6:0}
function gcAt(x,y){if(gcWater(x,y))return y<GC_SEAWALL&&x<HW_E+200?'bay':null;if(y>4330&&y<7660){if(x<2130)return x<620?null:'harbor';if(x<5925)return'downtown';if(x<8060)return'midtown';if(x<10540)return'suburb'}
 if(y>=7660){if(x<4560)return'forest';if(x>5450&&x<11300&&y<10440)return'airport'}if(y>2776&&y<4400&&x<7950)return'beach';return'hills'}
// ---------- what's on each block ----------
// H containers, W warehouses, S skyscrapers, M offices, A apartments, C shops, F gas, Q City Square, P Central Park, p a small park, G the Dome, h houses
const GC_MAP=['HHWWMSSSSMCMMAAhhhh','HHWMSSSSSSMMCAAhhhh','WWWMSSQSPPMAGGAhhph','WWMMSSSSPPMAGGAhhhh','WMAMMSSSSSMFMAAhCCh','AAAAMMSMMMAApAAhhhh','AAAAAMMMAAAAAAAhhhh'];
const GC_BL=[],GC_B=[],GC_TREE=[],GC_LAMP=[],GC_PROP=[],GC_PK=[],GC_DOORS=[],GC_LAWN=[];
const GC_GL=['#8fb7d6','#6f9fc4','#a9c4d4','#5f8fb0','#88a8a0','#b7a88c','#7f96b8','#9fb8c8'],GC_BK=['#a5563f','#8d4f3c','#b98a63','#c9b79a','#94655a','#7d6a5c','#b5a58f','#a3745a'];
{let n=0;GC_MAP.forEach((row,j)=>[...row].forEach((k,i)=>{let x0=GC_AX[i]+GC_IN,y0=GC_SY[j]+GC_IN,x1=GC_AX[i+1]-GC_IN,y1=GC_SY[j+1]-GC_IN;
  if(k=='P'||k=='G'){if(row[i-1]==k||(GC_MAP[j-1]&&GC_MAP[j-1][i]==k))return;x1=GC_AX[i+2]-GC_IN;y1=GC_SY[j+2]-GC_IN}
  const b={k,x:x0,y:y0,w:x1-x0,h:y1-y0,c:i,r:j,n:n++};GC_BL.push(b)}));
 const box=(x,y,w,h,H,k,o)=>{const b=Object.assign({x,y,w,h,H,k,s:GC_B.length,y0:0},o||{});GC_B.push(b);return b},tree=(x,y,r,k)=>GC_TREE.push([x,y,r,k||'oak']),prop=(k,x,y,o)=>{const p=Object.assign({k,x,y,a:0},o||{});GC_PROP.push(p);return p};
 GC_BL.forEach(b=>{const r=arR(b.n*9176+77),{x,y,w,h}=b,cx=x+w/2,cy=y+h/2,R=(a,c)=>a+r()*(c-a),near=1-clamp(Math.hypot(b.c-6.5,(b.r-2)*1.3)/5,0,1),gl=()=>GC_GL[(r()*GC_GL.length)|0],bk=()=>GC_BK[(r()*GC_BK.length)|0];
  if(b.k=='S'){const v=(b.n*7+b.c+b.r*3)%5,T=q=>['glass','glass','deco','slab','fin','glass','round'][(r()*7)|0],Hh=k=>(520+near*1150)*(.72+r()*.5)*k;
   if(b.c==5&&b.r==1){box(cx-150,cy-136,300,272,70,'base',{c:'#c9ccd2'});box(cx-84,cy-80,168,160,2450,'spire',{y0:70,c:'#7fa8c8'});b.hero='tower'}          // Gridiron Tower, the tallest
   else if(b.c==8&&b.r==1){box(x+16,y+30,136,256,1720,'round',{c:'#86b4c9'});box(x+w-152,y+30,136,256,1720,'round',{c:'#86b4c9'})}        // the twins over the park
   else if(v==0){box(cx-98,cy-92,196,184,Hh(1.25),T(),{c:gl()});[[30,30],[w-30,30],[30,h-30],[w-30,h-30],[cx-x,h-26]].forEach(p=>tree(x+p[0],y+p[1],22));prop('fount',x+36,cy,{r:22});b.pl=1}
   else if(v==1){box(x+8,y+12,152,h-24,Hh(1),T(),{c:gl()});box(x+w-160,y+12,152,h-24,Hh(.8),T(),{c:gl()});tree(cx,y+40,18);tree(cx,cy,18);tree(cx,y+h-40,18)}
   else if(v==2){[[8,8],[w-160,8],[8,h-150],[w-160,h-150]].forEach(p=>box(x+p[0],y+p[1],152,142,Hh(.72),r()<.35?'brick':T(),{c:r()<.35?bk():gl()}))}
   else if(v==3){box(x+8,y+8,w-16,h-16,82,'base',{c:'#cfd3d8'});box(cx-R(80,100),cy-R(70,90),R(160,195),R(150,170),Hh(1.2),T(),{y0:82,c:gl()})}
   else{box(x+8,y+8,w-16,130,Hh(.7),T(),{c:gl()});box(x+8,y+h-150,140,142,Hh(1.1),T(),{c:gl()});box(x+w-150,y+h-150,142,142,Hh(.55),'brick',{c:bk()})}}
  else if(b.k=='M'){const v=b.n%3,Hh=()=>170+near*260+r()*210,K=()=>['brick','brick','slab','glass','deco'][(r()*5)|0],P=(p,q,u,t)=>{const k=K();box(x+p,y+q,u,t,Hh(),k,{c:k=='glass'?gl():bk()})};
   if(v==0){P(6,6,158,146);P(w-164,6,158,146);P(6,h-152,158,146);P(w-164,h-152,158,146)}else if(v==1){P(6,6,w-12,138);P(6,h-146,120,140);P(134,h-146,w-140,140)}else{P(6,6,130,h-12);P(w-196,6,190,140);P(w-196,h-150,190,144)}}
  else if(b.k=='A'){const n4=4,u=(w-8)/n4;for(let q=0;q<n4;q++){box(x+4+q*u,y+6,u-3,112,96+((b.n*3+q*5)%4)*34,'apt',{c:bk(),f:'n'});box(x+4+q*u,y+h-118,u-3,112,96+((b.n*5+q*3)%4)*34,'apt',{c:bk()})}
   GC_LAWN.push([x+4,y+124,w-8,h-248]);for(let q=0;q<4;q++)tree(x+40+q*u,cy+R(-14,14),R(18,26))}
  else if(b.k=='W'){if(b.n%3==0){box(x+8,y+10,w-16,150,70,'ware',{c:['#8c95a0','#a7785a','#6f8596'][b.n%3]});[0,1,2,3].forEach(q=>prop('tank',x+50+q*78,y+h-60,{r:32,H:70}))}else{box(x+8,y+10,w*.56,h-20,78,'ware',{c:['#a7785a','#7d8791','#8a9a86'][b.n%3]});box(x+w*.56+30,y+10,w*.36,130,60,'ware',{c:'#8f6a55'});for(let q=0;q<4;q++)prop('cont',x+w*.56+70+(q%2)*62,y+h-90+((q/2)|0)*40,{a:0,st:1+(q%3),c:q+b.n})}}
  else if(b.k=='H'){for(let q=0;q<4;q++)for(let u=0;u<6;u++){if(r()<.12)continue;prop('cont',x+44+q*78,y+34+u*48,{a:0,st:1+((r()*4)|0),c:(r()*7)|0})}}
  else if(b.k=='C'){box(x+8,y+8,w-16,96,64,'shops',{c:'#d9cfc0'});const L=9;for(let q=0;q<L;q++)for(let u=0;u<2;u++)if(r()<.62)GC_PK.push([x+36+q*34,y+h-(u?40:128),u?-Math.PI/2:Math.PI/2]);b.lot=1;[[14,h-84],[w-14,h-84]].forEach(p=>tree(x+p[0],y+p[1],15))}
  else if(b.k=='F'){prop('gas',cx,cy+40,{});b.lot=1;[[16,16],[w-16,16],[16,h-16],[w-16,h-16]].forEach(p=>tree(x+p[0],y+p[1],16));HD_PUMPS.push({x:cx-80,y:cy-26,w:160,h:80})}
  else if(b.k=='h'){const u=w/3;for(let q=0;q<3;q++){const o={x:x+q*u+18,w:u-36};['n','s'].forEach((f,z)=>{const hw=Math.min(o.w,126);box(o.x+4,z?y+h-118:y+18,hw-8,100,r()<.55?74:40,'house',{f:f=='n'?'n':undefined,i:b.n*6+q*2+z,c:0});if(r()<.75)GC_PK.push([o.x+hw+8,z?y+h-44:y+44,z?Math.PI/2:-Math.PI/2])});tree(x+q*u+u*.5+R(-20,20),cy+R(-12,12),R(20,30));if(r()<.5)tree(x+q*u+10,cy+R(-60,60),R(16,24))}}
  else if(b.k=='p'){for(let q=0;q<16;q++){const a=q/16*6.283,k=R(.7,.95);tree(cx+Math.cos(a)*w*.45*k,cy+Math.sin(a)*h*.45*k,R(20,30))}prop('fount',cx,cy,{r:34});b.park=1;[[-90,0],[90,0]].forEach(p=>prop('bench',cx+p[0],cy+40,{}))}
  else if(b.k=='P'){let c=0,t=0;while(c<120&&t++<2500){const px=R(x+24,x+w-24),py=R(y+24,y+h-24),dx=(px-cx)/(w*.5),dy=(py-cy)/(h*.5),pond=Math.hypot((px-(x+w*.68))/150,(py-(y+h*.62))/100);if(pond<1.2||Math.abs(px-cx)<34||Math.abs(py-cy)<34||Math.hypot(px-(x+w*.27),py-(y+h*.3))<140||Math.abs(Math.hypot(dx,dy)-.74)<.07)continue;if(GC_TREE.some(q=>Math.hypot(q[0]-px,q[1]-py)<42))continue;tree(px,py,R(20,34));c++}
   prop('fount',cx,cy,{r:52,big:1});b.pond=[x+w*.68,y+h*.62,150,100];b.stage=[x+w*.27,y+h*.3];prop('stage',x+w*.27,y+h*.3-70,{});for(let q=0;q<10;q++)prop('bench',x+70+q*86,cy+30,{});prop('cart',cx+70,cy-60,{t:0});prop('cart',cx-120,cy+66,{t:1})}
  else if(b.k=='Q'){b.sq=1;const S=[['gc_clothes','City Threads','👕','#0f766e'],['gc_gym','Skyline Gym','🏋️','#7f1d1d'],['gc_sports','Pro Sports','🏈','#1e3a8a'],['gc_diner','Skyline Diner','🍔','#b45309']],u=(w-8)/4;
   S.forEach((s,q)=>{const B=box(x+4+q*u,y+4,u-2,92,96+(q%2)*26,'store',{c:['#d7dbe0','#c9b79a','#e4e0d6','#d6c3b1'][q],sg:s[1],sc:s[3]});GC_DOORS.push({k:s[0],n:s[1],ic:s[2],x:B.x,y:B.y,w:B.w,h:B.h,to:s[0].slice(3)})});
   box(x+4,y+100,66,h-104,560,'screen',{c:'#3a4654'});box(x+w-70,y+100,66,h-104,640,'screen',{c:'#2f3a48',fl:1});prop('statue',cx,cy+34,{});prop('cart',cx-74,cy+92,{t:0});prop('cart',cx+78,cy+88,{t:1})}
  else if(b.k=='G'){prop('dome',cx,cy,{rx:w*.46,ry:h*.46});for(let q=0;q<24;q++){const a=q/24*6.283;if(Math.abs(Math.sin(a))<.2||Math.abs(Math.cos(a))<.2)continue;tree(cx+Math.cos(a)*w*.485*(1+.32*Math.abs(Math.sin(2*a))),cy+Math.sin(a)*h*.485*(1+.32*Math.abs(Math.sin(2*a))),18)}}});
 // along the streets: lamps, trees and the odd bus stop
 GC_RD.forEach((q,qi)=>{const v=q[0]==q[2],L=v?q[3]-q[1]:q[2]-q[0],r=arR(qi*331+5);if(q[5]){for(let d=180;d<L-100;d+=420)GC_LAMP.push(v?[q[0]+58,q[1]+d,Math.PI]:[q[0]+d,q[1]+58,-Math.PI/2]);return}
  const from=v&&q[1]<3000?4440-q[1]:0;for(let d=from+118;d<L-90;d+=112){const x=v?q[0]:q[0]+d,y=v?q[1]+d:q[1];if(GC_X.some(c=>Math.abs(c.x-x)<96&&Math.abs(c.y-y)<96))continue;const sd=((d/112)|0)%2?1:-1,k=((d/112)|0)%4;
   if(k<2)GC_LAMP.push(v?[x+sd*56,y,sd>0?Math.PI:0]:[x,y+sd*56,sd>0?-Math.PI/2:Math.PI/2]);else{const tx=v?x+sd*57:x,ty=v?y:y+sd*57;if(x>2100&&(x<8100||r()<.5)&&!(y<4460&&sd<0&&!v&&x<2200))GC_TREE.push([tx,ty,x>8100?20:15,x>7600&&y<4600?'palm':'street'])}
   if(r()<.05)GC_PROP.push({k:'hyd',x:v?x-sd*52:x+20,y:v?y+20:y-sd*52,a:0});else if(r()<.05)GC_PROP.push({k:'bus',x:v?x-sd*58:x,y:v?y:y-sd*58,a:v?(sd>0?0:Math.PI):(sd>0?Math.PI/2:-Math.PI/2)})}});
 // the waterfront: palms and benches along the promenade, cranes at the port, the wheel on the pier, the marina's shop
 for(let x=2200;x<7440;x+=150){if(GC_BR.some(b=>Math.abs(b.x-x)<100))continue;if(x>4560&&x<4940||x>5100&&x<5180)continue;tree(x,4322,20,'palm');if(x%300<150)prop('bench',x+60,4326,{a:Math.PI})}
 for(let x=800;x<2100;x+=310)prop('crane',x,4334,{});prop('ship',1250,4210,{L:640});prop('wheel',4750,4050,{});prop('carousel',4665,4215,{});prop('cart',4830,4200,{t:0});prop('cart',4850,4260,{t:1});
 {const B=box(5200,4306,96,46,40,'store',{c:'#e9eef2',sg:'Marina',sc:'#0c4a6e'});GC_DOORS.push({k:'gc_marina',n:'Marina',ic:'⛵',x:B.x,y:B.y,w:B.w,h:B.h,act:'marina'})}
 // Sunset Beach
 for(let q=0;q<46;q++){const r=arR(q*71+3),y=2860+r()*1420,x=gcE(y)+40+r()*330;if(x>7900||x<gcE(y)+34||Math.hypot(x-7600,y-3025)>330&&x>7600&&y<3100)continue;if(q%3)tree(x,y,20,'palm');else prop('umb',x,y,{c:q%5})}prop('hut',7690,3700,{});prop('hut',7680,3300,{});
 // the airport
 box(6700,8230,1400,150,96,'term',{c:'#dfe5ea'});[[8290,8250,190,160],[8510,8250,190,160],[8730,8250,190,160]].forEach((q,i)=>box(q[0],q[1],q[2],q[3],92,'hangar',{c:['#c9d2da','#b8c7d4','#d5cfc2'][i]}));
 {const B=box(8960,8262,110,64,44,'store',{c:'#f1ede2',sg:'Flying Club',sc:'#7c2d12'});GC_DOORS.push({k:'gc_fly',n:'Flying Club',ic:'🛩️',x:B.x,y:B.y,w:B.w,h:B.h,act:'fly'})}
 prop('atc',6560,8300,{});for(let q=0;q<16;q++)for(let u=0;u<2;u++)if((q*7+u*3)%5)GC_PK.push([6720+q*42,7930+u*92,u?Math.PI/2:-Math.PI/2]);
 // Dry Gulch, on Route 66
 {const B=box(12500,6330,150,86,62,'store',{c:'#c98a52',sg:'Dry Gulch Diner',sc:'#7f1d1d'});GC_DOORS.push({k:'gc_diner2',n:'Dry Gulch Diner',ic:'🌵',x:B.x,y:B.y,w:B.w,h:B.h,to:'diner'});box(12690,6330,210,80,46,'motel',{c:'#d9b48f'});box(12500,6050,120,90,50,'shed',{c:'#9a5b34'});box(12660,6050,170,80,56,'shed',{c:'#b98a5a'});prop('gas',12230,6385,{});prop('dino',12960,6110,{});prop('watert',12250,6060,{})}
 // Pine Ridge lodge and cabins by the pond; cabins in Cedar Valley; a windmill farm in the desert; radio tower in the hills
 {const B=box(9520,300,200,100,70,'lodge',{c:'#7c4a1e',sg:'Pine Ridge Lodge',sc:'#5b3a1e'});GC_DOORS.push({k:'gc_lodge',n:'Pine Ridge Lodge',ic:'🏔️',x:B.x,y:B.y,w:B.w,h:B.h,to:'diner'})}
 [[9160,720],[9340,640],[10120,740],[10260,560],[8900,560]].forEach(p=>box(p[0],p[1],84,66,40,'cabin',{c:'#8a5a34'}));[[1080,8050],[1300,8180],[3900,8080],[4060,9900],[1000,9900],[2300,10180],[3300,10220]].forEach(p=>box(p[0],p[1],84,66,40,'cabin',{c:'#7a4d2b'}));
 for(let q=0;q<11;q++)prop('turb',11700+(q%4)*430+((q/4|0)%2)*200,8500+((q/4)|0)*620,{s:q});prop('radio',11200,3500,{});[[13200,6330],[11700,6120]].forEach(p=>prop('board',p[0],p[1],{t:p[0]>12000?0:1}));prop('board',5000,7760,{t:2});prop('board',9100,2700,{t:3})}
// mountains you can't walk through: x, y, half widths, height, snow on top
const GC_MT=[{x:11300,y:900,rx:560,ry:520,h:900},{x:12300,y:620,rx:760,ry:560,h:1350},{x:13400,y:900,rx:680,ry:640,h:1100},{x:11900,y:1750,rx:520,ry:430,h:700},{x:13000,y:1900,rx:640,ry:460,h:860},{x:7980,y:560,rx:330,ry:430,h:520},{x:9900,y:1650,rx:320,ry:250,h:430}];
// ---------- trees out in the country ----------
{const r=arR(90210),grid=new Map(),K=(x,y)=>((x/220)|0)*1000+((y/220)|0),put=t=>{const k=K(t[0],t[1]);(grid.get(k)||grid.set(k,[]).get(k)).push(t)};GC_TREE.forEach(put);
 const clear=(x,y,gap)=>{if(gcWater(x,y)||GC_LAKES.some(L=>gcEll(L,x,y,34))||GC_RD.some(q=>x>q[0]-96&&x<q[2]+96&&y>q[1]-96&&y<q[3]+96)||HWY.some(H=>hwProj(H,x,y).d<170))return false;if(x>5500&&x<11200&&y>7700&&y<10330)return false;if(GC_B.some(b=>x>b.x-40&&x<b.x+b.w+40&&y>b.y-40&&y<b.y+b.h+40)||GC_MT.some(m=>Math.hypot((x-m.x)/(m.rx+20),(y-m.y)/(m.ry+20))<1))return false;if(AR_SOL.some(q=>Math.hypot(q.x-x,q.y-y)<(q.R||q.r||60)+40)||arIce(x,y,40)||GC_PROP.some(q=>Math.hypot(q.x-x,q.y-y)<80))return false;
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of grid.get(K(x+i*220,y+j*220))||[])if(Math.hypot(t[0]-x,t[1]-y)<gap)return false;return true},
 grow=(n,x0,y0,x1,y1,k,R0,R1,gap,ok)=>{let c=0,t=0;while(c<n&&t++<n*14){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if((ok&&!ok(x,y))||!clear(x,y,gap))continue;const q=[x,y,R0+r()*(R1-R0),k];GC_TREE.push(q);put(q);c++}};
 grow(620,620,7680,4420,10980,'pine',20,34,50);grow(150,620,7680,4420,10980,'oak',22,34,56);grow(150,4600,7700,5480,10980,'oak',22,34,70);grow(60,5400,10560,12300,10960,'oak',22,34,90);
 grow(330,8420,60,13900,2460,'snow',20,34,62,(x,y)=>arSno(x,y));grow(90,7480,60,8380,2480,'pine',20,32,80);grow(170,8120,2540,11200,4340,'pine',20,32,80,(x,y)=>!arDes(x,y));grow(70,8120,2540,11200,4340,'oak',22,32,90,(x,y)=>!arDes(x,y));
 grow(90,10560,4400,11200,8000,'oak',22,34,90,(x,y)=>!arDes(x,y));grow(70,11300,8100,13100,10950,'oak',22,32,120,(x,y)=>!arDes(x,y));
 grow(260,11200,2500,13950,8050,'cactus',14,24,95,(x,y)=>arDes(x,y));grow(40,13200,8100,13950,10950,'cactus',14,24,120,(x,y)=>arDes(x,y))}
// ---------- solid ----------
const GC_G=new Map(),GC_C=256;
{const put=(x0,y0,x1,y1,o)=>{for(let i=Math.floor((x0-20)/GC_C);i<=Math.floor((x1+20)/GC_C);i++)for(let j=Math.floor((y0-20)/GC_C);j<=Math.floor((y1+20)/GC_C);j++){const k=i*1000+j;(GC_G.get(k)||GC_G.set(k,[]).get(k)).push(o)}},B=(x,y,w,h)=>put(x,y,x+w,y+h,[x,y,x+w,y+h]),C=(x,y,r)=>put(x-r,y-r,x+r,y+r,[x,y,r]);
 GC_B.forEach(b=>{if(!b.y0)B(b.x,b.y,b.w,b.h)});GC_TREE.forEach(t=>C(t[0],t[1],t[3]=='cactus'?t[2]*.4:t[3]=='street'||t[3]=='palm'?5:Math.max(7,t[2]*.32)));GC_LAMP.forEach(l=>C(l[0],l[1],3));GC_PK.forEach(p=>B(p[0]-14,p[1]-26,28,52));
 GC_PROP.forEach(p=>{if(p.k=='cont')B(p.x-29,p.y-16,58,32);else if(p.k=='tank')C(p.x,p.y,p.r);else if(p.k=='fount')C(p.x,p.y,p.r);else if(p.k=='crane')[[-26,-14],[26,-14],[-26,14],[26,14]].forEach(q=>C(p.x+q[0],p.y+q[1],5));else if(p.k=='statue')C(p.x,p.y,24);else if(p.k=='cart')C(p.x,p.y,15);else if(p.k=='stage')B(p.x-60,p.y-30,120,50);else if(p.k=='hyd')C(p.x,p.y,4);else if(p.k=='turb'||p.k=='board'||p.k=='radio')C(p.x,p.y,10);else if(p.k=='wheel')B(p.x-60,p.y-14,120,28);else if(p.k=='carousel')C(p.x,p.y,40);else if(p.k=='atc')C(p.x,p.y,26);else if(p.k=='hut')B(p.x-26,p.y-20,52,40);else if(p.k=='gas'){B(p.x-60,p.y+30,120,50);[-34,34].forEach(q=>C(p.x+q,p.y-20,8))}else if(p.k=='dino')C(p.x,p.y,34);else if(p.k=='watert')C(p.x,p.y,22)})}
function gcSolid(x,y,rad){if(gcWater(x,y)){const b=gcBridge(x,y);if(b?Math.abs(x-b.x)>54-rad*.5:!gcDock(x,y,-rad*.5))return true}
 const L=GC_G.get(Math.floor(x/GC_C)*1000+Math.floor(y/GC_C));if(L)for(const q of L)if(q.length==4?x>q[0]-rad&&x<q[2]+rad&&y>q[1]-rad&&y<q[3]+rad:Math.hypot(x-q[0],y-q[1])<q[2]+rad*.8)return true;
 if(x>6400&&x<7550&&y>5300&&y<6300){const D=GC_PROP.find(p=>p.k=='dome');if(D&&Math.hypot((x-D.x)/(D.rx+rad),(y-D.y)/(D.ry+rad))<1)return true}
 for(const b of GC_BL)if(b.pond&&Math.hypot((x-b.pond[0])/(b.pond[2]+rad*.5),(y-b.pond[1])/(b.pond[3]+rad*.5))<1)return true;
 if(x>7600&&y<2500)for(const m of GC_MT)if(Math.hypot((x-m.x)/(m.rx+rad),(y-m.y)/(m.ry+rad))<1)return true;return false}
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;if((HD&&HD.rc)||!gcNew(x,y))return false;return gcSolid(x,y,rad||0)}}
// gas out in the desert (the one in Midtown is with its block)
HD_PUMPS.push({x:12150,y:6320,w:160,h:80});
// ---------- the ground, painted for any piece of the map (k: pixels a unit; roofs: for the flat 2D map) ----------
const GC_PAT={};
function gcPat(g,n){let c=GC_PAT[n];if(!c){c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d'),r=arR(n.length*991+n.charCodeAt(0)*37),F=(l,m,w,h)=>{for(let i=0;i<m;i++){q.fillStyle=l[(r()*l.length)|0];q.fillRect(r()*256,r()*256,w+r()*w,h+r()*h)}};
  if(n=='grass')F(['#6cb45544','#437e3866','#7fc26a33'],900,3,2);else if(n=='wood')F(['#2f5a2a77','#6b5a3355','#4a7a3c66','#8a6a3a44'],900,3,3);else if(n=='snow')F(['#ffffff','#dbe4ee','#cfdbe8'],420,3,2);
  else if(n=='sand')F(['#cfa96c66','#f0d9a888','#b8956a66'],620,3,2);else if(n=='beach')F(['#dccb93','#f6ecc8'],420,3,2);else if(n=='road'){F(['#ffffff0a','#00000014'],700,3,3)}
  else if(n=='pave'){q.strokeStyle='#8f8a8055';q.lineWidth=1.4;for(let i=0;i<256;i+=32){q.strokeRect(i+.5,-2,32,260);q.strokeRect(-2,i+.5,260,32)}F(['#ffffff18','#00000010'],90,16,16)}
  else if(n=='conc')F(['#ffffff14','#00000012','#5a544a22'],420,5,4);else if(n=='rock')F(['#8a837866','#bcb5a855','#6f695f55'],700,6,4);GC_PAT[n]=c}
 return g.createPattern(c,'repeat')}
function gcWaterPath(g){g.beginPath();g.moveTo(-9000,2776);g.lineTo(gcE(2776),2776);for(let y=2800;y<GC_SEAWALL;y+=40)g.lineTo(gcE(y),y);g.lineTo(gcE(GC_SEAWALL),GC_SEAWALL);g.lineTo(gcW(GC_SEAWALL),GC_SEAWALL);for(let y=GC_SEAWALL;y<=HDH+400;y+=60)g.lineTo(gcW(y),y);g.lineTo(-9000,HDH+400);g.closePath()}
function gcPaint(g,X0,Y0,X1,Y1,k,roofs){const hit=(x,y,w,h)=>x<X1&&x+w>X0&&y<Y1&&y+h>Y0,F=(c,x,y,w,h)=>{if(hit(x,y,w,h)){g.fillStyle=c;g.fillRect(x,y,w,h)}},det=k>=.4,P=(n,x,y,w,h)=>{if(det&&hit(x,y,w,h)){g.fillStyle=gcPat(g,n);g.fillRect(Math.max(x,X0),Math.max(y,Y0),Math.min(x+w,X1)-Math.max(x,X0),Math.min(y+h,Y1)-Math.max(y,Y0))}},W=X1-X0,H=Y1-Y0,
  E=(c,x,y,rx,ry)=>{if(!hit(x-rx,y-ry,rx*2,ry*2))return;g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()},LN=(c,w,p,dash)=>{g.strokeStyle=c;g.lineWidth=w;if(dash&&g.setLineDash)g.setLineDash(dash);g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();if(dash&&g.setLineDash)g.setLineDash([])};
 // the country: grass, woods, snow, sand
 F('#579746',X0,Y0,W,H);P('grass',X0,Y0,W,H);
 if(hit(-200,7680,4760,3500)){F('#43743a',-200,7680,4760,3500);P('wood',-200,7680,4760,3500)}
 if(X1>8200&&Y0<2700){g.save();arPath(g,'snow');g.clip();F('#eaf0f6',X0,Y0,W,H);P('snow',X0,Y0,W,H);g.restore();if(det){g.save();g.strokeStyle='#eaf0f688';g.lineWidth=26;if(g.setLineDash)g.setLineDash([40,34]);arPath(g,'snow');g.stroke();if(g.setLineDash)g.setLineDash([]);g.restore()}}
 if(X1>11000&&Y1>2300){g.save();arPath(g,'desert');g.clip();F('#dfbf88',X0,Y0,W,H);P('sand',X0,Y0,W,H);if(det){const r=arR(818);for(let i=0;i<240;i++){const x=11200+r()*2800,y=2500+r()*8400,rx=40+r()*120,ry=14+r()*40;E(i%3?'#d3ae7444':'#ecd3a055',x,y,rx,ry)}}g.restore();g.save();g.strokeStyle='#dfbf8877';g.lineWidth=40;if(g.setLineDash)g.setLineDash([60,50]);arPath(g,'desert');g.stroke();if(g.setLineDash)g.setLineDash([]);g.restore()}
 GC_MT.forEach(m=>{E('#7c766c',m.x,m.y,m.rx*1.07,m.ry*1.07);if(det&&hit(m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2)){g.save();g.beginPath();g.ellipse(m.x,m.y,m.rx*1.07,m.ry*1.07,0,0,7);g.clip();P('rock',X0,Y0,W,H);g.restore()}});
 // the shore and the water
 if(Y1>2700){const sh=[];for(let y=2660;y<=GC_SEAWALL;y+=40)sh.push([gcE(y)+34,y]);if(X1>7300&&X0<7700&&Y0<4400){LN('#e6d5a2',150,sh);if(det){g.save();g.beginPath();for(let y=2640;y<=GC_SEAWALL;y+=40)y>2640?g.lineTo(gcE(y)-60,y):g.moveTo(gcE(y)-60,y);for(let y=GC_SEAWALL;y>=2640;y-=40)g.lineTo(gcE(y)+108,y);g.closePath();g.clip();P('beach',X0,Y0,W,H);g.restore()}}
  if(X0<600&&Y1>4200){const p=[];for(let y=GC_SEAWALL;y<=HDH+400;y+=60)p.push([gcW(y)+20,y]);LN('#e6d5a2',130,p)}
  F('#a9a294',560,GC_SEAWALL,6900,76);P('pave',560,GC_SEAWALL,6900,76);
  if(Y1>2776&&(X0<7600&&Y0<GC_SEAWALL||X0<500)){g.save();gcWaterPath(g);g.fillStyle='#1f6f9f';g.fill();g.strokeStyle='#cfe8f3aa';g.lineWidth=6;g.stroke();g.restore();if(roofs)for(let y=Math.ceil(Y0/70)*70;y<Y1;y+=70)for(let x=Math.ceil(X0/120)*120;x<X1;x+=120)if(gcWater(x+((y/70)%2)*60,y)){g.fillStyle='#3f8fbd88';g.fillRect(x+((y/70)%2)*60,y,36,3)}}
  F('#8b857a',560,GC_SEAWALL-7,6900,9);F('#e6d5a2',-1e3,2700,0,0)}
 GC_LAKES.forEach(L=>{E('#8c8155',L.x,L.y,L.rx+26,L.ry+22);E('#2a77a3',L.x,L.y,L.rx,L.ry);E('#3b8cba66',L.x-L.rx*.1,L.y-L.ry*.1,L.rx*.7,L.ry*.6)});E('#d9c793',GC_ISLE.x,GC_ISLE.y,GC_ISLE.rx,GC_ISLE.ry);E('#4d8a40',GC_ISLE.x,GC_ISLE.y,GC_ISLE.rx-24,GC_ISLE.ry-20);
 // the airport
 if(hit(5500,7700,5800,2700)){const T='#6d7177',R='#34373c';F('#c5c8cc',5700,7690,0,0);F('#9aa0a6',6640,7850,1900,170);P('conc',6640,7850,1900,170);F(T,6450,8380,3000,640);P('conc',6450,8380,3000,640);F('#c9cdd1',6640,8190,2560,210);F(T,5960,9240,5180,90);[6060,7400,8900,10240,11020].forEach(x=>F(T,x-36,9240,72,360));F(T,6900,9000,80,260);F(T,8900,9000,80,260);
  F('#4a7d3c',5880,9470,5340,310);F(R,5920,9530,5260,190);P('road',5920,9530,5260,190);F('#f1f5f9',5930,9536,5240,3);F('#f1f5f9',5930,9711,5240,3);for(let x=6200;x<10900;x+=150)F('#f1f5f9',x,9622,80,5);[[5960,1],[11020,-1]].forEach(q=>{for(let i=0;i<10;i++)F('#f1f5f9',q[0],9548+i*16,110,8)});
  if(det){g.fillStyle='#f1f5f9';g.font='bold 60px sans-serif';g.textAlign='center';g.textBaseline='middle';[[6130,'09',Math.PI/2],[10960,'27',-Math.PI/2]].forEach(q=>{if(!hit(q[0]-60,9560,120,130))return;g.save();g.translate(q[0],9625);g.rotate(q[2]);g.fillStyle='#f1f5f9';g.fillText(q[1],0,0);g.restore()});
   LN('#facc15',3,[[5980,9285],[11120,9285]]);LN('#facc15',3,[[6940,9000],[6940,9285]]);LN('#facc15',3,[[8940,9000],[8940,9285]]);[6060,7400,8900,10240,11020].forEach(x=>LN('#facc15',3,[[x,9285],[x,9530]]));for(let q=0;q<6;q++){LN('#facc15',3,[[6830+q*230,8390],[6830+q*230,8620]]);LN('#f1f5f9',2,[[6720+q*230,8400],[6720+q*230,8640]])}
   for(let q=0;q<17;q++){F('#f1f5f9',6700+q*42,7900,2,60);F('#f1f5f9',6700+q*42,7992,2,60)}}}
 // country roads, then the city's
 GC_RD.forEach(q=>{const v=q[0]==q[2],x=q[0]-(v?45:45),y=q[1]-(v?45:45),w=q[2]-q[0]+90,h=q[3]-q[1]+90;if(!q[5]||!hit(x-24,y-24,w+48,h+48))return;const ds=arDes((q[0]+q[2])/2,(q[1]+q[3])/2);F(ds?'#c9a66d':'#8f8a70',x-14,y-14,w+28,h+28)});
 GC_RD.forEach(q=>{const x=q[0]-45,y=q[1]-45,w=q[2]-q[0]+90,h=q[3]-q[1]+90;if(!hit(x-24,y-24,w+48,h+48))return;if(!q[5]){F('#8d887d',x-24,y-24,w+48,h+48);F('#bcb6a8',x-22,y-22,w+44,h+44);if(det){const v=q[0]==q[2];g.fillStyle='#a19b8d';if(v)for(let yy=Math.ceil(Math.max(y,Y0)/34)*34;yy<Math.min(y+h,Y1);yy+=34)g.fillRect(x-22,yy,w+44,1.2);else for(let xx=Math.ceil(Math.max(x,X0)/34)*34;xx<Math.min(x+w,X1);xx+=34)g.fillRect(xx,y-22,1.2,h+44)}}});
 // what's on each block
 GC_BL.forEach(b=>{if(!hit(b.x-2,b.y-2,b.w+4,b.h+4))return;const{x,y,w,h}=b,cx=x+w/2,cy=y+h/2;
  if('SMQ'.includes(b.k)){F(b.k=='Q'?'#cfc8ba':'#b3b0a9',x,y,w,h);P('pave',x,y,w,h);if(b.k=='Q'&&det){for(let i=5;i>0;i--)E(i%2?'#a8553f':'#e4dccb',cx,cy+34,i*20,i*17);LN('#8f6a4a',4,[[x+90,y+110],[x+w-90,y+110]])}if(b.pl)E('#9d988c',cx,cy,150,140)}
  else if(b.k=='A'){F('#a9a59b',x,y,w,h);P('conc',x,y,w,h)}else if(b.k=='W'||b.k=='H'){F('#8f8f8c',x,y,w,h);P('conc',x,y,w,h);if(b.k=='H'&&det)for(let q=0;q<5;q++)LN('#facc15aa',3,[[x+8+q*78,y+8],[x+8+q*78,y+h-8]])}
  else if(b.k=='C'||b.k=='F'){F('#55595f',x,y,w,h);P('road',x,y,w,h);if(b.k=='C'){F('#bcb6a8',x+4,y+104,w-8,22);if(det)for(let q=0;q<10;q++){F('#e5e7eb',x+19+q*34,y+h-152,2,50);F('#e5e7eb',x+19+q*34,y+h-66,2,56)}}}
  else if(b.k=='h'){F('#5fa04a',x,y,w,h);P('grass',x,y,w,h);for(let q=0;q<3;q++){const u=w/3,hw=Math.min(u-36,126),dx=x+q*u+18+hw+8;['n','s'].forEach((f,z)=>{F('#b9b4a8',dx-15,z?y+h-84:y,30,84);F('#cfc6ad',x+q*u+18+hw/2-2,z?y+h-18:y,12,18)});F('#7a5a3a',x+q*u-1,y+4,2,h-8)}F('#7a5a3a',x+4,cy-1,w-8,2)}
  else if(b.k=='G'){F('#9d9a93',x,y,w,h);P('pave',x,y,w,h);E('#55595f',cx,cy,w*.49,h*.49)}
  else if(b.k=='P'||b.k=='p'){F('#4f9440',x,y,w,h);P('grass',x,y,w,h);g.strokeStyle='#cfc6ad';g.lineWidth=20;if(b.k=='P'){g.beginPath();g.ellipse(cx,cy,w*.37,h*.37,0,0,7);g.stroke();F('#cfc6ad',cx-13,y,26,h);F('#cfc6ad',x,cy-13,w,26);E('#cfc6ad',cx,cy,92,86);E('#8c8155',b.pond[0],b.pond[1],162,111);E('#2f7fb0',b.pond[0],b.pond[1],150,100);E('#63aa50',b.stage[0],b.stage[1]+20,120,92)}else{F('#cfc6ad',cx-9,y,18,h);F('#cfc6ad',x,cy-9,w,18);E('#cfc6ad',cx,cy,62,58)}}});
 GC_LAWN.forEach(l=>{F('#5b9b48',l[0],l[1],l[2],l[3]);P('grass',l[0],l[1],l[2],l[3])});
 GC_RD.forEach(q=>{const x=q[0]-45,y=q[1]-45,w=q[2]-q[0]+90,h=q[3]-q[1]+90;if(!hit(x,y,w,h))return;F('#3b3f45',x,y,w,h)});
 GC_RD.forEach(q=>{const v=q[0]==q[2],near=c=>GC_X.some(o=>(v?o.x==q[0]&&Math.abs(o.y-c)<104:o.y==q[1]&&Math.abs(o.x-c)<104)&&(o.k||o.n+o.s+o.e+o.w<3));if(!hit(q[0]-45,q[1]-45,q[2]-q[0]+90,q[3]-q[1]+90))return;if(!det&&k<.2)return;
  const a=v?q[1]:q[0],z=v?q[3]:q[2],lo=Math.max(a,v?Y0-40:X0-40),hi=Math.min(z,v?Y1+40:X1+40);g.fillStyle='#facc15';for(let c=a+Math.ceil((lo-a)/60)*60;c<hi;c+=60)if(!near(c+16))v?g.fillRect(q[0]-2,c,4,32):g.fillRect(c,q[1]-2,32,4);
  if(q[5]&&det){g.fillStyle='#e5e7eb99';v?(g.fillRect(q[0]-41,lo,2,hi-lo),g.fillRect(q[0]+39,lo,2,hi-lo)):(g.fillRect(lo,q[1]-41,hi-lo,2),g.fillRect(lo,q[1]+39,hi-lo,2))}});
 GC_X.forEach(c=>{if(!hit(c.x-110,c.y-110,220,220))return;F('#3b3f45',c.x-45,c.y-45,90,90);if(!c.k||!det)return;const Z='#f1f5f9d0',B=TLW_BOX;for(let i=0;i<7;i++){const u=-41+i*13;if(c.n)F(Z,c.x+u,c.y-66,7,18);if(c.s)F(Z,c.x+u,c.y+48,7,18);if(c.w)F(Z,c.x-66,c.y+u,18,7);if(c.e)F(Z,c.x+48,c.y+u,18,7)}
  if(c.n)F('#f8fafc',c.x-42,c.y-B,40,4);if(c.s)F('#f8fafc',c.x+2,c.y+B-4,40,4);if(c.w)F('#f8fafc',c.x-B,c.y+2,4,40);if(c.e)F('#f8fafc',c.x+B-4,c.y-42,4,40)});
 // the bridges' decks and the docks (3D has its own)
 if(roofs||k<.4){GC_BR.forEach(b=>{F('#00000033',b.x-46,b.y0+60,120,b.y1-b.y0-80);F('#7f8790',b.x-58,b.y0,116,b.y1-b.y0);F('#3b3f45',b.x-45,b.y0,90,b.y1-b.y0);for(let y=b.y0+10;y<b.y1-20;y+=60)F('#facc15',b.x-2,y,4,32)});}
 GC_DOCK.forEach(d=>{F('#9a7448',d[0],d[1],d[2],d[3]);if(det&&hit(d[0],d[1],d[2],d[3]))for(let q=0;q<Math.max(d[2],d[3]);q+=12)d[2]>d[3]?F('#7d5b36',d[0]+q,d[1],1.5,d[3]):F('#7d5b36',d[0],d[1]+q,d[2],1.5)});
 // the highway where it runs past the old map: Coast Highway 9 round the end of the bay
 if(X1>7340&&X0<8200&&Y0<4500){const H9=HWY[1],w=s=>hwW(H9,s),s0=2950;g.save();hwBand(g,H9,s0,H9.L,s=>-w(s)-HW_SH-5,s=>w(s)+HW_SH+5,'#62873a');hwBand(g,H9,s0,H9.L,s=>-w(s)-HW_SH*.6,s=>w(s)+HW_SH*.6,'#4b4f55');hwBand(g,H9,s0,H9.L,s=>-w(s),s=>w(s),'#3b3f45');
  [-1,1].forEach(sd=>{hwLine(g,H9,s0,H9.L,s=>sd*(w(s)-5),2.5,'#f1f5f9');hwLine(g,H9,s0,H9.L-HW_T,s=>sd*57,2,'#f1f5f9',[24,28])});hwLine(g,H9,H9.L-HW_T,H9.L,()=>0,3,'#facc15');hwBarrier(g,H9,s0,H9.m1);g.restore()}
 AR_SOL.forEach(q=>{if(q.x<HW_E&&q.y<HW_S)return;if(!hit(q.x-300,q.y-300,600,600))return;if(q.k=='mesa'){if(roofs||k<.4)arMesa(g,q);else E('#a8552c',q.x,q.y,q.R*.98,q.R*.98)}});
 {const I=AR_ICE;E('#9cc3d8',I.x,I.y,I.rx+6,I.ry+6);E('#cde8f5',I.x,I.y,I.rx,I.ry);if(det&&hit(I.x-200,I.y-120,400,240)){const r=arR(5);g.strokeStyle='#ffffffcc';g.lineWidth=1.5;for(let i=0;i<12;i++){let x=I.x+(r()-.5)*240,y=I.y+(r()-.5)*130;g.beginPath();g.moveTo(x,y);for(let s=0;s<4;s++){x+=(r()-.5)*40;y+=(r()-.5)*24;g.lineTo(x,y)}g.stroke()}}}
 // from above: roofs, trees and the rest (the flat map only)
 if(roofs)gcRoofs(g,X0,Y0,X1,Y1,k)}
function gcRoofs(g,X0,Y0,X1,Y1,k){const hit=(x,y,w,h)=>x<X1&&x+w>X0&&y<Y1&&y+h>Y0,F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},det=k>=.4,sh=[];
 GC_PK.forEach(p=>{if(hit(p[0]-30,p[1]-30,60,60)&&det){const s=(p[0]*7+p[1])|0;g.save();g.translate(p[0],p[1]);g.scale(.62,.62);hdCarTop(g,0,0,p[2],TF_COL[s%TF_COL.length],['sedan','hatch','suv','pickup','minivan'][s%5]);g.restore()}});
 GC_B.forEach(b=>{const o=Math.min(120,b.H*.14);if(!hit(b.x,b.y,b.w+o,b.h+o))return;sh.push(b);if(!b.y0)F('#00000030',b.x+o*.6,b.y+o*.8,b.w,b.h)});
 sh.forEach(b=>{const c=b.c&&b.k!='house'?b.c:['#9a3412','#475569','#166534','#7c2d12','#1e3a8a','#92400e'][(b.i||0)%6];F(h3DkS(c,.62),b.x,b.y,b.w,b.h);F(h3DkS(c,.9),b.x+4,b.y+4,b.w-8,b.h-8);if(det){if(b.k=='house'||b.k=='cabin'){F('#00000022',b.x,b.y+b.h/2,b.w,b.h/2);F('#ffffff33',b.x,b.y+b.h/2-1.5,b.w,3)}else{g.strokeStyle='#ffffff44';g.lineWidth=2;g.strokeRect(b.x+9,b.y+9,b.w-18,b.h-18);F('#9ca3af',b.x+b.w*.3,b.y+b.h*.3,22,16);F('#6b7280',b.x+b.w*.6,b.y+b.h*.55,18,18)}
   if(b.sg)hdSign(g,b.x+b.w/2,b.y+b.h-10,b.sg,13,b.sc)}});
 GC_PROP.forEach(p=>{if(!hit(p.x-420,p.y-420,840,840))return;const C=(c,r)=>{g.fillStyle=c;g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()};
  if(p.k=='cont')F(GC_CC[p.c%GC_CC.length],p.x-29,p.y-16,58,32);else if(p.k=='tank'){C('#8f98a3',p.r);C('#d5dbe1',p.r*.8)}else if(p.k=='fount'){C('#94a3b8',p.r);C('#38bdf8',p.r*.82);C('#e0f2fe',p.r*.25)}else if(p.k=='dome'){[['#8d95a0',1],['#b9c0c9',.9],['#6b7280',.78],['#3f8f3a',.6]].forEach(([c,q])=>{g.fillStyle=c;g.beginPath();g.ellipse(p.x,p.y,p.rx*q,p.ry*q,0,0,7);g.fill()});g.strokeStyle='#fff';g.lineWidth=3;for(let i=-5;i<=5;i++){g.beginPath();g.moveTo(p.x+i*42,p.y-110);g.lineTo(p.x+i*42,p.y+110);g.stroke()}}
  else if(p.k=='ship'){F('#7f1d1d',p.x-p.L/2,p.y-46,p.L,92);for(let i=0;i<9;i++)for(let j=0;j<3;j++)F(GC_CC[(i*3+j)%GC_CC.length],p.x-p.L/2+100+i*52,p.y-38+j*26,48,24);F('#f1f5f9',p.x-p.L/2+20,p.y-36,60,72)}else if(p.k=='wheel'){F('#e5e7eb',p.x-120,p.y-5,240,10);for(let i=0;i<9;i++)F(['#ef4444','#facc15','#3b82f6'][i%3],p.x-120+i*28,p.y-8,14,16)}
  else if(p.k=='crane'){F('#f59e0b',p.x-30,p.y-16,60,32);F('#d97706',p.x-7,p.y-190,14,210)}else if(p.k=='turb'){C('#e5e7eb',8);g.strokeStyle='#f8fafc';g.lineWidth=6;for(let i=0;i<3;i++){g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+Math.cos(i*2.09+p.s)*70,p.y+Math.sin(i*2.09+p.s)*70);g.stroke()}}
  else if(p.k=='gas'){F('#dc2626',p.x-64,p.y-46,128,50);F('#f8fafc',p.x-60,p.y+30,120,50)}else if(p.k=='statue'){C('#94a3b8',24);C('#b08d57',12)}else if(p.k=='cart'){F('#b91c1c',p.x-12,p.y-9,24,18);C('#facc15',9)}else if(p.k=='stage')F('#7c4a1e',p.x-60,p.y-30,120,50);else if(p.k=='carousel'){C('#f43f5e',40);C('#fde68a',26);C('#f43f5e',12)}else if(p.k=='atc'){C('#94a3b8',26);C('#334155',18)}else if(p.k=='hut')F('#a16207',p.x-26,p.y-20,52,40);else if(p.k=='umb')C(['#ef4444','#facc15','#3b82f6','#f8fafc','#10b981'][p.c||0],13);else if(p.k=='bench')F('#8a5a2b',p.x-14,p.y-4,28,8)});
 if(det){GC_LAMP.forEach(l=>{if(hit(l[0]-8,l[1]-8,16,16)){g.fillStyle='#fde68a';g.beginPath();g.arc(l[0],l[1],4,0,7);g.fill()}})}
 GC_TREE.forEach(t=>{const[x,y,r,kd]=t;if(!hit(x-r-10,y-r-10,r*2+20,r*2+20))return;if(!det){g.fillStyle=kd=='cactus'?'#4a8f42':kd=='snow'?'#9fb8b0':'#2f6a2c';g.fillRect(x-r*.7,y-r*.7,r*1.4,r*1.4);return}
  if(kd=='cactus')arCactus(g,{x,y,r});else if(kd=='pine'||kd=='snow')arPine(g,{x,y,r},kd=='snow');else{g.fillStyle='#00000030';g.beginPath();g.arc(x+6,y+8,r,0,7);g.fill();g.fillStyle=kd=='palm'?'#3f8a3f':'#2f7031';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle=kd=='palm'?'#57a850':'#4a9444';g.beginPath();g.arc(x-r*.2,y-r*.22,r*.66,0,7);g.fill()}});
 GC_MT.forEach(m=>{if(!hit(m.x-m.rx,m.y-m.ry,m.rx*2,m.ry*2))return;[['#6f695f',1],['#857e73',.8],['#9b948a',.58],['#e8eef5',.36],['#ffffff',.2]].forEach(([c,q])=>{g.fillStyle=c;g.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.2832,w=q*(1+.07*Math.sin(a*5+m.x)+.05*Math.sin(a*11));g.lineTo(m.x+Math.cos(a)*m.rx*w,m.y+Math.sin(a)*m.ry*w)}g.closePath();g.fill()})})}
const GC_CC=['#b91c1c','#1d4ed8','#15803d','#c2410c','#a16207','#475569','#0f766e'];
function h3DkS(c,k){const n=parseInt(c.slice(1),16);return`rgb(${((n>>16)*k)|0},${((n>>8&255)*k)|0},${((n&255)*k)|0})`}
// the flat map draws the new land from squares it paints as you get there
const GC_T2=new Map();let GC_TN=0;
function gcFlat(g){const Z=HD.Z,cx=HD.cam[0],cy=HD.cam[1],vw=innerWidth/Z,vh=innerHeight/Z,T=512;GC_TN++;let made=0;
 for(let j=Math.floor(cy/T);j<=Math.floor((cy+vh)/T);j++)for(let i=Math.floor(cx/T);i<=Math.floor((cx+vw)/T);i++){const x=i*T,y=j*T;if(x<0||y<0||x>=HDW||y>=HDH||(x+T<=HW_E&&y+T<=2776))continue;const k=i+','+j;let t=GC_T2.get(k);
  if(!t){if(made>1){g.fillStyle='#4f8f3f';g.fillRect(x,y,T,T);continue}made++;const c=document.createElement('canvas');c.width=c.height=T;const q=c.getContext('2d');if(!q||!q.fillRect)return;q.translate(-x,-y);gcPaint(q,x,y,x+T,y+T,1,1);t={c,n:0};GC_T2.set(k,t);if(GC_T2.size>42){let o=null,m=1e9;GC_T2.forEach((v,w)=>{if(v.n<m&&w!==k){m=v.n;o=w}});GC_T2.delete(o)}}
  t.n=GC_TN;const oy=y<2776&&x<HW_E?2776-y:0,ox=x<HW_E&&y<2776&&x+T>HW_E?HW_E-x:0;if(ox){g.drawImage(t.c,ox,0,T-ox,T,x+ox,y,T-ox,T);if(y+T>2776)g.drawImage(t.c,0,2776-y,ox,T-(2776-y),x,2776,ox,T-(2776-y))}else g.drawImage(t.c,0,oy,T,T-oy,x,y+oy,T,T-oy)}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);try{if(HD&&HD.cv&&!HD.rc&&!g._h3&&(HD.cam[0]+innerWidth/HD.Z>HW_E||HD.cam[1]+innerHeight/HD.Z>2776))all.push([-1e9,()=>gcFlat(g)])}catch(e){console.error(e)}return r}}
// ---------- traffic: loops round the blocks, picked so every street has cars both ways ----------
{const xs=[...new Set(GC_X.map(c=>c.x))].sort((a,b)=>a-b),ys=[...new Set(GC_X.map(c=>c.y))].sort((a,b)=>a-b),at=(x,y)=>GC_X.find(c=>c.x==x&&c.y==y),V=(x,y0,y1)=>GC_RD.some(q=>q[0]==q[2]&&q[0]==x&&q[1]<=y0&&q[3]>=y1),H=(y,x0,x1)=>GC_RD.some(q=>q[1]==q[3]&&q[1]==y&&q[0]<=x0&&q[2]>=x1);
 const need=new Set();GC_RD.forEach(q=>{const v=q[0]==q[2],L=GC_X.filter(c=>v?c.x==q[0]&&c.y>=q[1]&&c.y<=q[3]:c.y==q[1]&&c.x>=q[0]&&c.x<=q[2]).map(c=>v?c.y:c.x).sort((a,b)=>a-b);for(let i=1;i<L.length;i++)['+','-'].forEach(s=>need.add((v?'v':'h')+(v?q[0]:q[1])+s+L[i]))});
 const cand=[],r=arR(4242);xs.forEach((x0,i)=>xs.slice(i+1).forEach(x1=>ys.forEach((y0,j)=>ys.slice(j+1).forEach(y1=>{if(!at(x0,y0)||!at(x1,y0)||!at(x0,y1)||!at(x1,y1)||!V(x0,y0,y1)||!V(x1,y0,y1)||!H(y0,x0,x1)||!H(y1,x0,x1))return;const P=2*(x1-x0+y1-y0);if(P>2500)cand.push([x0,y0,x1,y1,P*(.6+r())])}))));
 cand.sort((a,b)=>Math.abs(a[4]-4600)-Math.abs(b[4]-4600));const mk=(p,o)=>{const L=Object.assign({p,loop:1,city:1},o||{}),q=L.q=L.loop?p.concat([p[0]]):p;L.d=[0];for(let i=1;i<q.length;i++)L.d.push(L.d[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));L.len=L.d[L.d.length-1];TF_LANES.push(L)};
 const side=(k,c,s,a,b)=>GC_X.filter(q=>k=='v'?q.x==c&&q.y>a&&q.y<=b:q.y==c&&q.x>a&&q.x<=b).map(q=>k+c+s+(k=='v'?q.y:q.x));
 const run=ccw=>cand.forEach(([x0,y0,x1,y1])=>{const K=ccw?[...side('h',y0,'-',x0,x1),...side('v',x1,'-',y0,y1),...side('h',y1,'+',x0,x1),...side('v',x0,'+',y0,y1)]:[...side('h',y0,'+',x0,x1),...side('v',x1,'+',y0,y1),...side('h',y1,'-',x0,x1),...side('v',x0,'-',y0,y1)];
   if(K.filter(k=>need.has(k)).length<2)return;K.forEach(k=>need.delete(k));ccw?mk([[x1+22,y0-22],[x0-22,y0-22],[x0-22,y1+22],[x1+22,y1+22]]):mk([[x0+22,y0+22],[x1-22,y0+22],[x1-22,y1-22],[x0+22,y1-22]])});run(0);run(1);
 [0,1].forEach(c=>{const x0=2605,x1=4025,y0=2595,y1=4440;c?mk([[x1+22,y0-17],[x0-22,y0-17],[x0-22,y1+22],[x1+22,y1+22]]):mk([[x0+22,y0+17],[x1-22,y0+17],[x1-22,y1-22],[x0+22,y1-22]])})}      // over one bridge and back on the other
// every lane in points on a grid, to find a spot for a car near you
const GC_LP=new Map();TF_LANES.forEach(L=>{for(let s=60;s<L.len-60;s+=130){const p=tfAt(L,s);if(p[0]<0||p[1]<0||p[0]>HDW||p[1]>HDH)continue;const k=Math.floor(p[0]/500)*100+Math.floor(p[1]/500);(GC_LP.get(k)||GC_LP.set(k,[]).get(k)).push([L,s,p[0],p[1]])}});
const gcP=()=>HD.fly||HD.boat||(HD.drive&&HD.car?HD.car:HD.me);
function gcSpotCar(P,R0,R1){for(let n=0;n<8;n++){const a=rnd()*6.283,R=R0+rnd()*(R1-R0),L=GC_LP.get(Math.floor((P.x+Math.cos(a)*R)/500)*100+Math.floor((P.y+Math.sin(a)*R)/500));if(!L)continue;const q=L[(rnd()*L.length)|0];if(Math.hypot(q[2]-P.x,q[3]-P.y)<R0||HD.tf.some(o=>!o.gone&&Math.hypot(o.x-q[2],o.y-q[3])<130))continue;return q}return null}
// cars that are too far away to matter come back on a street near you
let GC_TT=0;
function gcTraffic(dt,R0){if(!HD.tf||!HD.tf.length||(GC_TT-=dt)>0&&!R0)return;GC_TT=.12;const P=gcP();if(P.h>700)return;HD.tf.forEach(t=>{if(HD.cop&&HD.cop.t===t||t.sr)return;if(!t.gone&&Math.hypot(t.x-P.x,t.y-P.y)<2700)return;const q=gcSpotCar(P,R0||1250,2300);if(!q)return;Object.assign(t,tfMake(t.i,q[0],q[1]));t.gone=0;t.tr=null;t.ltT=0;t.lt0=0;tfPlace(t);t.v=t.top*.7});
 // only the crossings round you matter to the traffic
 const near=GC_XL.filter(c=>Math.abs(c.x-P.x)<3000&&Math.abs(c.y-P.y)<3000);TLW_X.length=0;TLW_X.push(...GC_X0,...near)}
{const _ti=tfInit;tfInit=function(...a){const r=_ti.apply(this,a);try{if(HD&&HD.tf&&HD.tf.length&&gcOn('cityLife')){const n=HD.tf.length;for(let i=0;i<40;i++){const L=TF_LANES[(i*7)%TF_LANES.length],t=tfMake(n+i,L,rnd()*L.len);t.x=-9e4;t.y=-9e4;HD.tf.push(t)}gcTraffic(1,260)}}catch(e){console.error(e)}return r}}
// ---------- people on the city's sidewalks ----------
const GC_SAY=['Taxi!','Love this city.','Did you see the skyline from the bridge?','I\'m late, I\'m late...','Best hot dogs are in City Square.','They say there\'s racing downtown at night.','Watch the lights!','My feet hurt.','That tower is 140 stories!','Is that a seaplane?','Coffee first. Then talk.','I found a parking spot! A free one!'];
const gcBlk=b=>[b.x-GC_IN+56,b.y-GC_IN+56,b.x+b.w+GC_IN-56,b.y+b.h+GC_IN-56];
function gcPed(P,R0,R1){const near=GC_BL.filter(b=>{const d=Math.hypot(Math.max(b.x-P.x,0,P.x-b.x-b.w),Math.max(b.y-P.y,0,P.y-b.y-b.h));return d<R1&&(b.k!='h'||rnd()<.4)&&(b.k!='H'||rnd()<.3)});if(!near.length)return null;
 for(let n=0;n<8;n++){const b=near[(rnd()*near.length)|0],q=gcBlk(b),L=2*(q[2]-q[0]+q[3]-q[1]),p={b,q,L,s:rnd()*L,d:rnd()<.5?1:-1,sp:0,x:0,y:0,a:0,ph:rnd()*6,stop:0,say:'',sayT:0,cool:rnd()*8,cr:null,lt:0};gcPedAt(p);const d=Math.hypot(p.x-P.x,p.y-P.y);if(d<R0||d>R1)continue;return p}return null}
function gcPedAt(p){const[x0,y0,x1,y1]=p.q,w=x1-x0,h=y1-y0;let s=((p.s%p.L)+p.L)%p.L;if(s<w){p.x=x0+s;p.y=y0;p.a=p.d>0?0:Math.PI}else if((s-=w)<h){p.x=x1;p.y=y0+s;p.a=p.d>0?Math.PI/2:-Math.PI/2}else if((s-=h)<w){p.x=x1-s;p.y=y1;p.a=p.d>0?Math.PI:0}else{p.x=x0;p.y=y1-(s-w);p.a=p.d>0?-Math.PI/2:Math.PI/2}}
function gcPeople(dt,R0){if(!gcOn('cityLife')||HD.rc){HD.cp=[];return}const P=gcP(),near=P.h>500?null:1,N=34;if(!HD.cp)HD.cp=[];const L=HD.cp;
 if(!near||(!gcNew(P.x,P.y)&&P.y<2300)){if(L.length&&!L.some(p=>p.ev))L.length=0;return}
 const C=['#ef4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ec4899','#f8fafc','#64748b','#14b8a6','#84cc16','#111827','#7c2d12'],SK=['#f2d0b1','#e0ac85','#c68863','#a86b4a','#8a5536','#6b3f26'],HR=['#1f1a17','#3b2414','#a16b2c','#d9b25c','#7a7a7a'],pk=a=>a[(rnd()*a.length)|0];
 for(let i=L.length-1;i>=0;i--){const p=L[i];if(!p.ev&&Math.hypot(p.x-P.x,p.y-P.y)>1450)L.splice(i,1)}
 for(let k=0;k<(R0?N:2)&&L.length<N;k++){const p=gcPed(P,R0||620,1300);if(!p)break;const run=rnd()<.12;p.sp=run?150:44+rnd()*40;p.o={shirt:pk(C),skin:pk(SK),hair:pk(HR),hat:rnd()<.2?'cap':null,hatC:pk(C),pants:pk(['#1f2937','#334155','#7c6f5a','#111827']),top:rnd()<.18?'suit':undefined,shades:rnd()<.15};L.push(p)}
 const me=HD.me;L.forEach(p=>{if(p.sayT>0)p.sayT-=dt;p.cool-=dt;if(p.ev)return;if(p.stop>0){p.stop-=dt;return}
  if(p.cr){const c=p.cr,dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy),v=Math.max(p.sp,90)*dt;if(c.w){if(tlwLight(c.w,c.ax)!='g'||c.lt>3.2){c.lt+=dt;if(c.lt>3.2&&tlwLight(c.w,c.ax)!='g')c.lt=0;p.a=Math.atan2(dy,dx);if(tlwLight(c.w,c.ax)!='g')return}c.w=null}
   if(d<=v){p.x=c.x;p.y=c.y;p.b=c.b;p.q=c.q;p.L=2*(p.q[2]-p.q[0]+p.q[3]-p.q[1]);p.s=c.s;p.cr=null}else{p.x+=dx/d*v;p.y+=dy/d*v;p.a=Math.atan2(dy,dx);p.ph+=dt*(p.sp>120?16:10);BR_ROAD.push(p)}return}
  const w=p.q[2]-p.q[0],h=p.q[3]-p.q[1],cs=[0,w,w+h,2*w+h],s0=((p.s%p.L)+p.L)%p.L;p.s=s0+p.d*p.sp*dt;gcPedAt(p);p.ph+=dt*(p.sp>120?16:9);
  // at a corner: maybe cross the street
  for(const c of cs)if((s0-c)*(p.s-c)<=0&&rnd()<.4){const k=cs.indexOf(c),cx=k==0||k==3?p.q[0]:p.q[2],cy=k<2?p.q[1]:p.q[3],ho=rnd()<.5,dx=ho?(cx==p.q[0]?-1:1):0,dy=ho?0:(cy==p.q[1]?-1:1),nb=GC_BL.find(b=>{const q=gcBlk(b);return Math.abs((dx>0?q[0]:dx<0?q[2]:cx)-cx-dx*112)<3&&Math.abs((dy>0?q[1]:dy<0?q[3]:cy)-cy-dy*112)<3&&cx+dx*112>q[0]-3&&cx+dx*112<q[2]+3&&cy+dy*112>q[1]-3&&cy+dy*112<q[3]+3});
   if(nb){const q=gcBlk(nb),x=cx+dx*112,y=cy+dy*112,W=q[2]-q[0],Hh=q[3]-q[1],s=Math.abs(y-q[1])<4?x-q[0]:Math.abs(x-q[2])<4?W+y-q[1]:Math.abs(y-q[3])<4?W+Hh+q[2]-x:2*W+Hh+q[3]-y,I=GC_XL.find(o=>Math.abs(o.x-cx-dx*56)<70&&Math.abs(o.y-cy-dy*56)<70);p.cr={x,y,b:nb,q,s,w:I&&I.k=='light'?I:null,ax:ho?'EW':'NS',lt:0}}break}
  if(rnd()<dt*.03)p.stop=1+rnd()*3;const d=Math.hypot(p.x-me.x,p.y-me.y);
  if(d<150&&p.cool<=0&&!HD.pan&&!HD.fly){p.cool=16+rnd()*16;const f=fame(),m=meRow(),fn=m?m.n.split(' ')[0]:'';if(f>=35&&rnd()<.6){p.say=pk([`It's ${fn}!`,`${fn}! Over here!`,'Big fan!','Can I get a picture?']);p.stop=1.5;p.a=Math.atan2(me.y-p.y,me.x-p.x)}else if(rnd()<.6)p.say=pk(GC_SAY);else return;p.sayT=2.6}
  if(HD.drive&&HD.car&&Math.abs(HD.car.v)>120&&Math.hypot(p.x-HD.car.x,p.y-HD.car.y)<30){p.sp=170;p.say='HEY! Watch it!';p.sayT=2;p.d*=-1;HD.car.v*=.7}})}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);try{if(HD&&HD.cp&&!HD.rc){HD.cp.forEach(p=>all.push([p.y,()=>hdPerson(g,p.x,p.y,p.a,p.stop>0||p.ev&&!p.mv||p.cr&&p.cr.w?0:p.ph,p.o)]));all.push([1e9-1,()=>HD.cp.forEach(p=>{if(p.sayT>0&&p.say)hdBubble(g,p.x,p.y-26,p.say)})])}}catch(e){console.error(e)}return r}}
// ---------- doors in the new land, and the metro ----------
const GC_MET=[['Old Town',1262,1560],['City Square',3787,6108],['Bayfront',5030,4365],['Stadium',6975,6168],['Harbor',1420,4368],['Maple Heights',9555,6168],['Airport',7560,8180],['Cedar Lake',2680,8300],['Pine Ridge',9640,470],['Dry Gulch',12470,6320]];
GC_MET.forEach((m,i)=>GC_DOORS.push({k:'gc_met'+i,n:'Metro: '+m[0],ic:'🚇',x:m[1]-22,y:m[2]-34,w:44,h:20,act:'metro',i}));
function gcDoorNear(){const me=HD.me;let b=null,bd=60;for(const d of GC_DOORS){if(Math.abs(d.x-me.x)>400||Math.abs(d.y-me.y)>300)continue;if(d.act=='metro'&&!gcOn('metro'))continue;const p=hdDoor(d),q=Math.hypot(me.x-p[0],me.y-p[1]);if(q<bd){bd=q;b=d}}return b}
const GC_ACT={};                                      // boats.js and planes.js put their panels in here
GC_ACT.metro=(d,note)=>hdPanel('gcmetro','🚇 Metro',`<p class="small dim">You're at ${GC_MET[d.i][0]}. Every line is free. Your car stays where you parked it.</p>`+GC_MET.map((m,i)=>i==d.i?'':hdRow(m[0],['Shops, your house, the speedway','Shops and big screens in the middle of downtown','The pier, the marina and the bay bridge','The Gridiron Dome and Midtown','Cranes, ships and warehouses','Quiet streets in the suburbs','Planes, and the Flying Club','Deep woods and a lake','Snow, a lodge and a frozen pond','A desert town on Route 66'][i],'Free',hdBtn(`gcRide(${i})`,'Ride'))).join(''),note);
function gcRide(i){if(!HD||HD.boat||HD.fly)return;const m=GC_MET[i];hdPanClose();const me=HD.me,c=$('hood');let f=$('gcfade');if(!f&&c){f=document.createElement('div');f.id='gcfade';f.style.cssText='position:absolute;inset:0;background:#0b1220;opacity:0;transition:opacity .25s;pointer-events:none;z-index:5;display:flex;align-items:center;justify-content:center;color:#fff;font:bold 26px "Trebuchet MS",sans-serif';c.appendChild(f)}
 if(f){f.textContent=`🚇 Next stop: ${m[0]}`;f.style.opacity=1}setTimeout(()=>{if(!HD)return;gcGo(m[1],m[2]+16);if(f)setTimeout(()=>{f.style.opacity=0},350)},280)}
// put yourself somewhere else, with the streets there already busy
function gcGo(x,y){const me=HD.me;me.x=x;me.y=y;me.a=Math.PI/2;for(let r=0;r<200&&hdSolid(me.x,me.y,10);r+=6){const a=r*.7;me.x=x+Math.cos(a)*r;me.y=y+Math.sin(a)*r}HD.cam=[clamp(me.x-innerWidth/HD.Z/2,0,HDW),clamp(me.y-innerHeight/HD.Z/2,0,HDH)];if(typeof H3C!='undefined')H3C.fx=null;try{if(HD.tf&&HD.tf.length)gcTraffic(1,240);HD.cp=[];gcPeople(.01,140)}catch(e){console.error(e)}}
{const _he=hdEnter;hdEnter=function(k,...a){if(typeof k=='string'&&k.startsWith('gc_')){const d=GC_DOORS.find(q=>q.k==k);if(!d||!HD)return;if(d.to)return _he.call(this,d.to,...a);return GC_ACT[d.act]?GC_ACT[d.act](d,...a):undefined}return _he.call(this,k,...a)}}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD&&HD.on!==0&&!HD.in&&!HD.rc){if(!HD.drive&&!HD.near&&!HD.boat&&!HD.fly)HD.near=gcDoorNear();if(gcOn('cityLife')){gcTraffic(dt);gcPeople(dt)}}}catch(e){console.error(e)}return r}}
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{if(HD){HD.cp=[];gcPeople(.01,140)}}catch(e){console.error(e)}return r}}
// ---------- the radar and the big map (M) ----------
let GC_MAPC=null;const GC_MK=.1;
function gcMap(){if(GC_MAPC)return GC_MAPC;const c=document.createElement('canvas'),k=GC_MK;c.width=HDW*k;c.height=HDH*k;const g=c.getContext('2d');if(!g||!g.fillRect)return null;g.scale(k,k);gcPaint(g,0,0,HDW,HDH,k,1);
 // the old part, simply
 const F=(l,x,y,w,h)=>{g.fillStyle=l;g.fillRect(x,y,w,h)};F('#5d9c4c',0,0,HW_E,2776);g.save();g.beginPath();g.rect(0,0,HW_E,2776);g.clip();[['woods','#3f7a38'],['meadow','#6fae55'],['farm','#86a850']].forEach(([n,l])=>{g.fillStyle=l;arPath(g,n);if(n=='meadow'||n=='farm'){g.save();g.beginPath();g.rect(HW_W0,n=='farm'?1345:0,HW_E-HW_W0,1345);g.clip();g.fillRect(HW_W0,0,HW_E,2776);g.restore()}else g.fill()});F('#e6d5a2',0,2662,HW_E,114);
 g.fillStyle='#4e8f41';arPath(g,'city');g.fill();AR_FIELD.forEach(f=>F({wheat:'#d9b44a',corn:'#57a84a',pump:'#a8652a',plow:'#7c5a36'}[f.k],f.x,f.y,f.w,f.h));HD_ROADS.forEach(q=>{if(q[0]<HW_E&&q[1]<2700){const u=q[2]<60?0:16;F('#454a51',q[0]+u,q[1]+u,q[2]-2*u,Math.min(q[3]-2*u,2776-q[1]))}});g.fillStyle='#8d867c';arPath(g,'peak');g.fill();g.fillStyle='#6f695f';g.beginPath();g.ellipse(HW_MT.x,HW_MT.y,HW_MT.rx,HW_MT.ry,0,0,7);g.fill();g.fillStyle='#e8eef5';g.beginPath();g.ellipse(HW_MT.x,HW_MT.y,90,100,0,0,7);g.fill();
 const L=HD2LAKE;[[L.x,L.y,L.rx,L.ry],[AR_DUCK.x,AR_DUCK.y,AR_DUCK.rx,AR_DUCK.ry]].forEach(q=>{g.fillStyle='#2f7fb0';g.beginPath();g.ellipse(q[0],q[1],q[2],q[3],0,0,7);g.fill()});HDHOUSE.forEach(o=>F(o.roof,o.x,o.y,o.w,o.h));HDBLD.forEach(o=>F('#e8ddc4',o.x,o.y,o.w,o.h));HDTREE.forEach(t=>F('#2f6a2c',t.x-14,t.y-14,28,28));g.restore();return GC_MAPC=c}
const GC_LB=[['Old Town',1500,1200],['Eastgate',5200,1360],['Harvest Fields',5400,2300],['Gridiron Bay',2300,3500],['Harbor',1200,5700],['Downtown',4030,5900],['Midtown',6950,6900],['Maple Heights',9250,5700],['Cedar Valley',2600,10150],['Airport',8500,9150],['Pine Ridge',9560,1050],['Dusty Flats',12650,5700],['Mirror Lake',9550,3800],['Eagle Peak',6610,1000],['Sunset Beach',7740,3560]];
// at the speedway: the track, and who's where on it
function gcTrackMini(g){const P=[],n=90;let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<n;i++){const p=rcPt(SPW.L*i/n,0);P.push(p);a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[1]);d=Math.max(d,p[1])}const W=216,Hh=130,k=Math.min((W-34)/(c-a),(Hh-34)/(d-b)),x0=innerWidth-W-12,y0=12,T=(x,y)=>[x0+W/2+(x-(a+c)/2)*k,y0+Hh/2+(y-(b+d)/2)*k],dpr=HD.dpr||1,C=HD.car||HD.me;g.save();g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=.94;g.fillStyle='#0b1220';hdRR(g,x0-5,y0-5,W+10,Hh+10,10);g.fill();
 g.lineJoin='round';[['#475569',13],['#94a3b8',1.4]].forEach(([l,w])=>{g.strokeStyle=l;g.lineWidth=w;g.beginPath();P.forEach((p,i)=>{const q=T(p[0],p[1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.stroke()});const dot=(x,y,l,r)=>{const q=T(x,y);g.fillStyle=l;g.beginPath();g.arc(q[0],q[1],r,0,7);g.fill()},s=rcPt(SPW.s0,0),q=T(s[0],s[1]);g.fillStyle='#fff';g.fillRect(q[0]-1.5,q[1]-8,3,16);(HD.rc.ai||[]).forEach(o=>dot(o.x,o.y,o.c||'#ef4444',4));dot(C.x,C.y,'#2563eb',6.4);dot(C.x,C.y,'#ffffff',4.2);g.restore()}
{const _md=hd2MiniDraw;hd2MiniDraw=function(g,yaw){if(!HD||!HD.cv)return;const h=HDS(),m=h.mm==null?1:h.mm;if(m===0)return;if(HD.rc&&typeof rcPt=='function')return gcTrackMini(g);const c=gcMap();if(!c)return _md.call(this,g);const dpr=HD.dpr||1,P=gcP(),big=m==2;g.save();g.setTransform(dpr,0,0,dpr,0,0);
  const W=big?Math.min(innerWidth-40,(innerHeight-90)*HDW/HDH):216,Hh=big?W*HDH/HDW:184,x0=big?Math.max((innerWidth-W)/2,Math.min(innerWidth-W-14,350)):innerWidth-W-12,y0=big?(innerHeight-Hh)/2:12,k=big?W/HDW:.092,ox=big?0:P.x-W/2/k,oy=big?0:P.y-Hh/2/k,PT=(x,y)=>[x0+(x-ox)*k,y0+(y-oy)*k];
  g.globalAlpha=big?.97:.94;g.fillStyle='#0b1220';hdRR(g,x0-5,y0-5,W+10,Hh+(big?32:28),10);g.fill();g.save();hdRR(g,x0,y0,W,Hh,7);g.clip();g.fillStyle='#1f6f9f';g.fillRect(x0,y0,W,Hh);g.imageSmoothingEnabled=true;const a=PT(0,0);g.drawImage(c,a[0],a[1],HDW*k,HDH*k);
  const dot=(x,y,l,r)=>{const p=PT(x,y);if(p[0]<x0-4||p[0]>x0+W+4||p[1]<y0-4||p[1]>y0+Hh+4)return;g.fillStyle=l;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()};
  if(HD.sr&&HD.sr.route){g.strokeStyle='#38bdf8';g.lineWidth=3;g.lineJoin='round';g.beginPath();HD.sr.route.forEach((q,i)=>{const p=PT(q[0],q[1]);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke()}
  const tx=(t,x,y,s)=>{g.font=s;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#0b1220cc';g.strokeText(t,x,y);g.fillStyle='#f8fafc';g.fillText(t,x,y)};
  GC_DOORS.forEach(d=>{if(d.act=='metro'&&!gcOn('metro'))return;const p=PT(d.x+d.w/2,d.y+d.h);if(p[0]<x0+4||p[0]>x0+W-4||p[1]<y0+4||p[1]>y0+Hh-4)return;if(!big||d.act=='metro'||d.act){g.font=(big?14:12)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(d.ic,p[0],p[1])}});if(!big)HDBLD.forEach(b=>{const p=PT(b.x+b.w/2,b.y+b.h/2);if(p[0]<x0+4||p[0]>x0+W-4||p[1]<y0+4||p[1]>y0+Hh-4||!b.ic)return;g.font='12px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(b.ic,p[0],p[1])});
  HD2DOTS.forEach(f=>{try{f(dot)}catch(e){}});if(HD.car&&!HD.drive&&feat('cars'))dot(HD.car.x,HD.car.y,'#f472b6',4);
  if(big)GC_LB.forEach(l=>{const p=PT(l[1],l[2]);tx(l[0],p[0],p[1],'bold '+Math.max(10,Math.round(W/90))+'px "Trebuchet MS",sans-serif')});
  // you: a white arrow with a blue edge
  {const p=PT(P.x,P.y),A=HD.drive||HD.boat||HD.fly?P.a:HD.me.a;if(yaw!=null&&!big){g.fillStyle='#ffffff30';g.beginPath();g.moveTo(p[0],p[1]);g.arc(p[0],p[1],46,yaw-.55,yaw+.55);g.closePath();g.fill()}g.translate(p[0],p[1]);g.rotate(A);g.fillStyle='#ffffff';g.strokeStyle='#2563eb';g.lineWidth=2.4;g.lineJoin='round';g.beginPath();g.moveTo(9,0);g.lineTo(-6,-6.5);g.lineTo(-3,0);g.lineTo(-6,6.5);g.closePath();g.fill();g.stroke()}
  g.restore();g.fillStyle='#cbd5e1';g.font='11px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';const K=typeof arAt=='function'&&arAt(P.x,P.y);g.fillText(big?'M: hide the map · 🚇 metro stations are free':`${K&&AR[K]?AR[K].n:P.y<2776&&P.x<HW_W0?'Old Town':'Gridiron City'} · M: whole map`,x0+W/2,y0+Hh+(big?14:12));g.restore()}}
{const _ck=hdCarKey;hdCarKey=function(k,...a){if(k=='m'&&HD){const h=HDS(),m=h.mm==null?1:h.mm;h.mm=m==1?2:m==2?0:1;save();return true}return _ck.call(this,k,...a)}}
