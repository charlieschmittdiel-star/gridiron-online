'use strict';
// Areas (Neighborhood). The land past Far East Road (hwy.js, places.js) and the far country past that (city.js) is split
// into areas, each with its own ground, plants, weather and animals. The land gets wilder the further you go from town:
//  🌲 Pine Woods (next to town): a green pine forest with a duck pond.
//  ❄️ Pine Ridge (far north-east, in the mountains): snow, snowy pines, a snowman and a frozen pond. It snows. Deep snow
//     slows walking a little, cars turn wider off the road, and you leave footprints and tire tracks. The pond is ice.
//  🌼 Wildflower Meadow (north, round the star garden): long grass and wildflowers, butterflies, seeds on the wind.
//  🏙️ Eastgate (inside the Highway 1 loop): mowed lawns, sidewalks, lamp posts and benches, and pigeons that fly
//     off when you get close (and come back when you leave).
//  ⛰️ Eagle Peak (round the mountain): gravel and boulders, an eagle circling overhead, a few snowflakes.
//  🌵 Dusty Flats (far east, past the hills): sand, red rock mesas, cactus, tumbleweeds on the wind and heat haze. Cars kick up dust;
//     drive through a tumbleweed and it bursts.
//  🌾 Harvest Fields (south, between the highways): wheat, corn, pumpkins, a barn and silo, hay bales, a tractor
//     plowing a field (it waits for you) and crows that take off when you walk at them.
// The first time you go into an area you get a word about it; the HUD says where you are and how warm it is.
// The weather, animals and snow handling can be switched off (Game features: Neighborhood areas); the ground stays.
// Paints on the new land's picture through HWX (hwy.js). Wraps hdSolid, hdStep, hdCarStep, hdCarMul, hdCarDraw
// and hdHudX. Load after places.js.
{const add=[['Career','hoodArea','Neighborhood areas','The land past the highways has areas with their own weather and animals: snow and an icy pond at Pine Ridge (slower walking, cars slide wide), butterflies in the meadow, city pigeons, an eagle over Eagle Peak, desert tumbleweeds and heat, and a farm with a tractor and crows. Off: the ground stays, the weather, animals and snow handling go.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const arOn=()=>typeof feat!='function'||feat('hoodArea');
const AR={
 woods:{n:'Pine Woods',ic:'🌲',temp:'63°F',txt:'A green pine forest right at the edge of town. There\'s a duck pond in the clearing.'},
 snow:{n:'Pine Ridge',ic:'❄️',temp:'24°F',txt:'Snow country. Deep snow slows you down a little, cars turn wide off the highway, and the pond is frozen solid. Slippery!'},
 meadow:{n:'Wildflower Meadow',ic:'🌼',temp:'71°F',txt:'Long grass and wildflowers as far as you can see. Butterflies everywhere.'},
 city:{n:'Eastgate',ic:'🏙️',temp:'66°F',txt:'The new side of the city, inside the Highway 1 loop: lawns, sidewalks and a lot of pigeons.'},
 peak:{n:'Eagle Peak',ic:'⛰️',temp:'48°F',txt:'Gravel and big rocks round the mountain. Look up: there\'s an eagle.'},
 desert:{n:'Dusty Flats',ic:'🌵',temp:'104°F',txt:'Desert. Sand, cactus and tumbleweeds, and it\'s hot. Your car kicks up dust out here.'},
 farm:{n:'Harvest Fields',ic:'🌾',temp:'77°F',txt:'Farmland: wheat, corn, pumpkins, a barn, and a tractor that never takes a day off.'}};
const arR=v=>{const s={v};return()=>(s.v=(s.v*16807)%2147483647)/2147483647};
// ---------- where each area is ----------
const AR_LOOP=(()=>{const H=HWY[0],p=[];for(let s=0;s<H.L;s+=20){const q=hwAt(H,s,0);p.push([q[0],q[1]])}const e=hwAt(H,H.L,0);p.push([e[0],e[1]]);return p})();
const arSx0=y=>4232+14*Math.sin(y/41)+8*Math.sin(y/13);      // old town's grass | snow
const arSx=y=>5470+38*Math.sin(y/70)+18*Math.sin(y/23);       // snow | meadow
const arCT=typeof CT!='undefined'&&CT.on?CT:null;         // a city from cityplan.js: its own desert and snow, wherever they are (cityfill.js)
const arDes=(x,y)=>arCT?ctDes(x,y):x>11250+70*Math.sin(y/230)+30*Math.sin(y/71)&&y>2480+60*Math.sin(x/210)&&(y<8080+40*Math.sin(x/160)||x>13150+40*Math.sin(y/190));   // the desert
const arSno=(x,y)=>arCT?ctSno(x,y):x>8350+60*Math.sin(y/140)+24*Math.sin(y/47)&&y<2480+60*Math.sin(x/210);                 // the snow country
const AR_PK=1.3,arPkK=a=>AR_PK*(1+.04*Math.sin(5*a)+.03*Math.sin(11*a));   // the gravel round the mountain
const arInPk=(x,y)=>{const dx=(x-HW_MT.x)/HW_MT.rx,dy=(y-HW_MT.y)/HW_MT.ry;return Math.hypot(dx,dy)<arPkK(Math.atan2(dy,dx))};
function arAt(x,y){if(x>HW_E||y>2770)return x<0||y<0||x>HDW||y>HDH?null:arCT?gcAt(x,y):arSno(x,y)?'snow':arDes(x,y)?'desert':typeof gcAt=='function'?gcAt(x,y):'meadow';
 if(x<HW_W0||y<0||y>2500)return null;if(arInPk(x,y))return'peak';if(plPin(AR_LOOP,x,y))return'city';if(y<1345)return x<arSx0(y)?null:x<arSx(y)?'woods':'meadow';return'farm'}
function arPath(g,k){g.beginPath();const X=HW_W0;if(arCT&&(k=='snow'||k=='desert')){if(arCT.pk==k)ctIso(g,arCT.FP,0,0,arCT.OY,HDW,HDH);if(arCT.P.cl==k){g.rect(HW_E,arCT.OY,HDW-HW_E,HDH);g.rect(0,arCT.OY||2776,HW_E,HDH)}return}
 if(k=='meadow')g.rect(X,0,HDW-X,1345);else if(k=='farm')g.rect(X,1345,HDW-X,1255);
 else if(k=='city')AR_LOOP.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));
 else if(k=='woods'){for(let y=0;y<=760;y+=10)y?g.lineTo(arSx0(y),y):g.moveTo(arSx0(y),y);for(let y=760;y>=0;y-=10)g.lineTo(arSx(y),y)}
 else if(k=='snow'){const S=y=>8350+60*Math.sin(y/140)+24*Math.sin(y/47),T=x=>2480+60*Math.sin(x/210);g.moveTo(14400,-400);g.lineTo(S(0),-400);for(let y=0;y<=2480;y+=40)g.lineTo(S(y),y);for(let x=8400;x<=14400;x+=60)g.lineTo(x,T(x))}
 else if(k=='desert'){const S=y=>11250+70*Math.sin(y/230)+30*Math.sin(y/71),T=x=>2480+60*Math.sin(x/210),U=x=>8080+40*Math.sin(x/160),V=y=>13150+40*Math.sin(y/190);for(let x=14400;x>=11260;x-=60)g.lineTo(x,T(x));for(let y=2540;y<=8080;y+=40)g.lineTo(S(y),y);for(let x=11260;x<13150;x+=60)g.lineTo(x,U(x));for(let y=8100;y<=11400;y+=60)g.lineTo(V(y),y);g.lineTo(14400,11400)}
 else if(k=='peak'){const M=HW_MT;for(let i=0;i<=120;i++){const a=i/120*Math.PI*2,q=arPkK(a),x=M.x+Math.cos(a)*M.rx*q,y=M.y+Math.sin(a)*M.ry*q;i?g.lineTo(x,y):g.moveTo(x,y)}}
 g.closePath()}
// the frozen pond, the crop fields, and the solid things (circles, or boxes)
const AR_ICE={x:arCT?-9e4:9850,y:560,rx:190,ry:110},AR_DUCK={x:4470,y:215,rx:120,ry:72};
const arDuck=(x,y,pad)=>{pad=pad||0;const dx=(x-AR_DUCK.x)/(AR_DUCK.rx+pad),dy=(y-AR_DUCK.y)/(AR_DUCK.ry+pad);return dx*dx+dy*dy<1};
const arIce=(x,y,pad)=>{pad=pad||0;const dx=(x-AR_ICE.x)/(AR_ICE.rx+pad),dy=(y-AR_ICE.y)/(AR_ICE.ry+pad);return dx*dx+dy*dy<1};
const AR_FIELD=[{k:'wheat',x:4290,y:2105,w:500,h:330},{k:'corn',x:5200,y:2105,w:580,h:180},{k:'pump',x:5200,y:2312,w:330,h:124},{k:'plow',x:6230,y:2105,w:440,h:330}];
const arField=(x,y,pad)=>{pad=pad||0;return AR_FIELD.find(f=>x>f.x-pad&&x<f.x+f.w+pad&&y>f.y-pad&&y<f.y+f.h+pad)};
const AR_SOL=[...(arCT?[]:[{k:'snowman',x:9560,y:770,r:15}]),{k:'scare',x:4540,y:2270,r:9},{k:'barn',box:[5560,2322,140,108]},{k:'silo',x:5748,y:2372,r:30},
 ...(arCT?[]:[[11780,3250,170],[12120,3560,95],[13350,3080,240],[13720,3560,130],[11650,5350,120],[13380,5250,210],[13780,5520,110],[11900,7250,190],[13250,7050,150],[13650,7420,230],[13680,8900,180],[13500,10150,140]]).map(([x,y,R])=>({k:'mesa',x,y,r:R*.88,R}))];
const arNear=(q,x,y,pad)=>q.box?x>q.box[0]-pad&&x<q.box[0]+q.box[2]+pad&&y>q.box[1]-pad&&y<q.box[1]+q.box[3]+pad:Math.hypot(x-q.x,y-q.y)<q.r+pad;
// somewhere free to put a tree or a rock (not on a road, a place, a field, the pond, or another solid thing)
function arFree(x,y,gap){if(hwOn(x,y)||HWY.some(H=>hwProj(H,x,y).d<HW_FULL+HW_SH+40)||hwInMt(x,y,1.06)||plAt(x,y,45))return false;
 if(PL_BITS.some(q=>arNear(q,x,y,40))||(x>6880&&x<7360&&y>715&&y<1050)||arField(x,y,22)||arIce(x,y,30)||arDuck(x,y,30)||AR_SOL.some(q=>arNear(q,x,y,(q.R||0)*.2+34)))return false;
 if(typeof hdOnRoad=='function'&&hdOnRoad(x,y))return false;return!HDTREE.some(t=>Math.hypot(t.x-x,t.y-y)<(gap||46))}
// boulders round the foot of the mountain
{const r=arR(6161),M=HW_MT;let n=0;while(AR_SOL.filter(q=>q.k=='rock').length<16&&n++<3000){const a=r()*Math.PI*2,k=1.04+r()*(arPkK(a)-1.1),x=M.x+Math.cos(a)*M.rx*k,y=M.y+Math.sin(a)*M.ry*k;
 if(!arFree(x,y,40)||AR_SOL.some(q=>q.k=='rock'&&Math.hypot(q.x-x,q.y-y)<70))continue;const rr=11+r()*12;AR_SOL.push({k:'rock',x,y,r:rr*.9,R:rr,s:r()})}}
// trees: snowy pines in the snow and on the mountain, cactus in the desert, none in the fields; then more of each
if(typeof HDTREE!='undefined'){for(let i=HDTREE.length-1;i>=0;i--){const t=HDTREE[i];if(t.x<HW_W0-40)continue;const k=arAt(t.x,t.y);
  if((k=='farm'&&arField(t.x,t.y,t.r+16))||arDuck(t.x,t.y,t.r+20)||AR_SOL.some(q=>arNear(q,t.x,t.y,(q.R||0)*.2+t.r+6))){HDTREE.splice(i,1);continue}
  if(k=='woods'||k=='peak')t.kd='pine'}
 const r=arR(7717),grow=(k,n,kd,R0,R1)=>{let c=0,tries=0;while(c<n&&tries++<6000){const x=HW_W0+50+r()*(HW_E-HW_W0-100),y=40+r()*2440;if(arAt(x,y)!==k||!arFree(x,y,kd=='bale'?60:46))continue;
  HDTREE.push({x,y,r:R0+r()*(R1-R0),kd});c++}};
 grow('woods',58,'pine',18,30);grow('peak',8,'pine',16,24);grow('meadow',14,undefined,20,30);grow('farm',10,'bale',13,15)}
// ---------- the ground (painted once, under the roads) ----------
HWX.push({z:2,f:g=>{const r=arR(4401),X=HW_W0,W=HDW-X,F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},
  E=(c,x,y,rx,ry)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()},clip=k=>{g.save();arPath(g,k);g.clip()};
 // Wildflower Meadow
 clip('meadow');F('#5fa04a',X,0,W,1345);for(let i=0;i<7000;i++)F(['#6fb457','#4f8f3c','#7bbf5e'][(r()*3)|0],X+r()*W,r()*1345,2,4+r()*4);
 const FL=['#ffffff','#fde047','#f9a8d4','#c4b5fd','#fb923c','#fef3c7'];for(let i=0;i<3400;i++){g.fillStyle=FL[(r()*FL.length)|0];g.beginPath();g.arc(X+r()*W,r()*1345,1.4+r()*1.6,0,7);g.fill()}g.restore();
 // Harvest Fields: warm green
 clip('farm');F('#78a046',X,1345,W,1255);for(let i=0;i<5000;i++)F(r()<.5?'#86ad52':'#6a923c',X+r()*W,1345+r()*1255,3+r()*4,2+r()*2);g.restore();
 // Pine Woods: dark green, moss and needles on the ground
 for(let i=0;i<160;i++){const y=r()*760,x=r()<.5?arSx0(y)-r()*55:arSx(y)+r()*70;E('#3b7434cc',x,y,6+r()*16,3+r()*8)}
 clip('woods');F('#3f7a38',X,0,2000,780);for(let i=0;i<5200;i++)F(['#4a8a40','#366c31','#5b7a3a','#6b6a3a'][(r()*4)|0],X+r()*1400,r()*780,2+r()*3,2);
 for(let i=0;i<70;i++){const x=X+r()*1400,y=r()*780,rx=26+r()*50,ry=12+r()*22;E('#357031',x,y+4,rx,ry);E('#488640',x-4,y-2,rx*.8,ry*.6)}g.restore();
 // Eastgate: mowed lawn in stripes
 clip('city');F('#4e8f41',X,700,2500,1300);for(let x=X;x<6700;x+=72)F('#57984a',x,700,36,1300);for(let i=0;i<2500;i++)F('#46833a',X+r()*2400,760+r()*1240,2,3);g.restore();
 // Eagle Peak: gravel round the mountain's foot
 clip('peak');F('#a39c90',6100,850,1000,1000);for(let i=0;i<3200;i++)F(['#8a8378','#bcb5a8','#968f84'][(r()*3)|0],6150+r()*920,880+r()*940,2+r()*4,2+r()*3);g.restore();
 g.strokeStyle='#8a837866';g.lineWidth=6;arPath(g,'peak');g.stroke()}});
// ---------- fields, the pond and the sidewalks ----------
const AR_WALK=[[4500,880,4500,1830],[5080,880,5080,1830],[5640,880,5640,1830],[6170,900,6170,1800],[4200,1650,6300,1650],[5080,1060,5640,1060],[4675,1334,4675,1650],[5330,1554,5330,1650],[5960,1254,5960,1420]];
HWX.push({z:3,f:g=>{const r=arR(5150),F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 AR_FIELD.forEach(f=>{const{x,y,w,h}=f;F('#6b4f2e',x-5,y-5,w+10,h+10);
  if(f.k=='wheat'){F('#d9b44a',x,y,w,h);g.strokeStyle='#c49a32';g.lineWidth=3;for(let yy=y+5;yy<y+h;yy+=9){g.beginPath();g.moveTo(x,yy);g.lineTo(x+w,yy);g.stroke()}for(let i=0;i<1800;i++)F(r()<.5?'#ecd27a':'#b98d2c',x+r()*w,y+r()*h,2,3)}
  else if(f.k=='corn'){F('#7a5a35',x,y,w,h);for(let xx=x+8;xx<x+w;xx+=16)for(let yy=y+6;yy<y+h-4;yy+=11){g.fillStyle=r()<.5?'#3f8f3a':'#57a84a';g.beginPath();g.arc(xx+(r()-.5)*3,yy,5.5,0,7);g.fill();if(r()<.3)F('#facc15',xx-1,yy-1,3,3)}}
  else if(f.k=='pump'){F('#6b4e2e',x,y,w,h);g.strokeStyle='#4d7c2f';g.lineWidth=2.5;for(let i=0;i<90;i++){let px=x+r()*w,py=y+r()*h;g.beginPath();g.moveTo(px,py);for(let s=0;s<4;s++){px=clamp(px+(r()-.5)*26,x+2,x+w-2);py=clamp(py+(r()-.5)*18,y+2,y+h-2);g.lineTo(px,py)}g.stroke()}
   for(let i=0;i<46;i++){const px=x+10+r()*(w-20),py=y+10+r()*(h-20),pr=5+r()*3.5;g.fillStyle='#ea6c0c';g.beginPath();g.arc(px,py,pr,0,7);g.fill();g.fillStyle='#fb923c';g.beginPath();g.arc(px-pr*.25,py-pr*.25,pr*.55,0,7);g.fill();F('#3f6212',px-1,py-pr-2,2,4)}}
  else{F('#7c5a36',x,y,w,h);for(let yy=y+3;yy<y+h;yy+=10){F('#5e4327',x,yy,w,4);F('#93704a',x,yy+5,w,2)}}});
 // the duck pond
 {const I=AR_DUCK;g.fillStyle='#8a7a52';g.beginPath();g.ellipse(I.x,I.y,I.rx+7,I.ry+7,0,0,7);g.fill();g.fillStyle='#2f7fb0';g.beginPath();g.ellipse(I.x,I.y,I.rx,I.ry,0,0,7);g.fill();g.fillStyle='#4f9cc8';g.beginPath();g.ellipse(I.x-18,I.y-10,I.rx*.6,I.ry*.5,0,0,7);g.fill()}
 // the frozen pond
 {const I=AR_ICE,gr=g.createRadialGradient?g.createRadialGradient(I.x-30,I.y-20,10,I.x,I.y,I.rx):null;if(gr){gr.addColorStop(0,'#e0f2fe');gr.addColorStop(1,'#a5cfe6')}
  g.fillStyle='#9cc3d8';g.beginPath();g.ellipse(I.x,I.y,I.rx+5,I.ry+5,0,0,7);g.fill();g.fillStyle=gr||'#cde8f5';g.beginPath();g.ellipse(I.x,I.y,I.rx,I.ry,0,0,7);g.fill();
  g.strokeStyle='#ffffffcc';g.lineWidth=1.5;for(let i=0;i<7;i++){let x=I.x+(r()-.5)*150,y=I.y+(r()-.5)*80;g.beginPath();g.moveTo(x,y);for(let s=0;s<3;s++){x+=(r()-.5)*40;y+=(r()-.5)*24;g.lineTo(x,y)}g.stroke()}
  g.strokeStyle='#ffffff88';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.ellipse(I.x+(r()-.5)*90,I.y+(r()-.5)*40,20+r()*30,8+r()*10,r()*3,0,4);g.stroke()}}
 // Eastgate's sidewalks
 g.save();arPath(g,'city');g.clip();AR_WALK.forEach(([x0,y0,x1,y1])=>{const v=x0==x1,a=v?[x0-12,Math.min(y0,y1),24,Math.abs(y1-y0)]:[Math.min(x0,x1),y0-12,Math.abs(x1-x0),24];
  F('#b9b5ae',a[0],a[1],a[2],a[3]);F('#d6d3cf',a[0]+2,a[1]+2,a[2]-4,a[3]-4);g.fillStyle='#bdb8b0';if(v)for(let y=a[1];y<a[1]+a[3];y+=24)g.fillRect(a[0]+2,y,a[2]-4,1.5);else for(let x=a[0];x<a[0]+a[2];x+=24)g.fillRect(x,a[1]+2,1.5,a[3]-4)});g.restore()}});
// the grass verge along the highways matches the ground it runs through
HWX.push({z:11,f:g=>{[['woods','#3b6f35'],['peak','#8f887c'],['farm','#62873a']].forEach(([k,c])=>{g.save();arPath(g,k);g.clip();
 HWY.forEach(H=>{const W=s=>hwW(H,s);hwBand(g,H,0,H.L,s=>-W(s)-HW_SH-5,s=>-W(s)-HW_SH,c);hwBand(g,H,0,H.L,s=>W(s)+HW_SH,s=>W(s)+HW_SH+5,c)});g.restore()})}});
// ---------- things standing on the ground ----------
function arMesa(g,q){const r=arR(Math.round(q.x*7+q.y)),n=26,pts=k=>{const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([q.x+Math.cos(a)*q.R*k*(.86+.14*Math.sin(a*3+q.x)+.05*Math.sin(a*7)),q.y+Math.sin(a)*q.R*k*(.86+.14*Math.sin(a*3+q.x)+.05*Math.sin(a*7))])}return p},
  poly=(p,c,dx,dy)=>{g.fillStyle=c;g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0]+(dx||0),v[1]+(dy||0)):g.moveTo(v[0]+(dx||0),v[1]+(dy||0)));g.closePath();g.fill()};
 poly(pts(1.04),'#00000038',16,20);poly(pts(1.04),'#9a3412');poly(pts(.86),'#b45309');poly(pts(.62),'#c2410c');poly(pts(.4),'#ea7a3a');
 g.strokeStyle='#7c2d1288';g.lineWidth=2;for(let i=0;i<8;i++){const a=r()*7;g.beginPath();g.moveTo(q.x+Math.cos(a)*q.R*.45,q.y+Math.sin(a)*q.R*.45);g.lineTo(q.x+Math.cos(a)*q.R,q.y+Math.sin(a)*q.R);g.stroke()}}
function arRock(g,q){const R=q.R;g.fillStyle='#00000040';g.beginPath();g.ellipse(q.x+5,q.y+7,R,R*.8,0,0,7);g.fill();g.fillStyle='#7d7770';g.beginPath();
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2,k=.82+.18*Math.sin(i*2.3+q.s*9);i?g.lineTo(q.x+Math.cos(a)*R*k,q.y+Math.sin(a)*R*k):g.moveTo(q.x+Math.cos(a)*R*k,q.y+Math.sin(a)*R*k)}g.closePath();g.fill();
 g.fillStyle='#a19c95';g.beginPath();g.ellipse(q.x-R*.25,q.y-R*.3,R*.45,R*.32,-.4,0,7);g.fill()}
HWX.push({z:27,f:g=>{AR_SOL.forEach(q=>{const{x,y}=q;
 if(q.k=='mesa')arMesa(g,q);else if(q.k=='rock')arRock(g,q);
 else if(q.k=='snowman'){g.fillStyle='#00000025';g.beginPath();g.ellipse(x+6,y+8,17,13,0,0,7);g.fill();[[0,0,15,'#f8fafc'],[0,-6,10,'#ffffff'],[0,-11,6.5,'#ffffff']].forEach(([dx,dy,rr,c])=>{g.fillStyle='#cbd5e1';g.beginPath();g.arc(x+dx,y+dy+1,rr,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x+dx,y+dy,rr,0,7);g.fill()});
  g.fillStyle='#111827';g.beginPath();g.arc(x,y-12,4.5,0,7);g.fill();g.fillStyle='#f97316';g.beginPath();g.moveTo(x+3,y-10);g.lineTo(x+13,y-8);g.lineTo(x+3,y-7);g.fill();g.strokeStyle='#78350f';g.lineWidth=2;g.beginPath();g.moveTo(x-9,y-4);g.lineTo(x-20,y-10);g.moveTo(x+9,y-4);g.lineTo(x+20,y-9);g.stroke()}
 else if(q.k=='scare'){g.strokeStyle='#7c4a1e';g.lineWidth=3;g.beginPath();g.moveTo(x-16,y);g.lineTo(x+16,y);g.moveTo(x,y-14);g.lineTo(x,y+12);g.stroke();g.fillStyle='#b91c1c';g.fillRect(x-7,y-4,14,12);g.fillStyle='#7f1d1d';g.fillRect(x-7,y,14,1.5);g.fillRect(x-1,y-4,1.5,12);
  g.fillStyle='#d4a54a';g.beginPath();g.arc(x,y-8,8,0,7);g.fill();g.fillStyle='#a16207';g.beginPath();g.arc(x,y-8,4.5,0,7);g.fill();g.strokeStyle='#e5c06a';g.lineWidth=1.5;g.beginPath();g.moveTo(x-16,y);g.lineTo(x-20,y+3);g.moveTo(x+16,y);g.lineTo(x+20,y+3);g.stroke()}
 else if(q.k=='barn'){const[b0,b1,w,h]=q.box;g.fillStyle='#00000035';g.fillRect(b0+8,b1+10,w,h);g.fillStyle='#b91c1c';g.fillRect(b0,b1,w,h/2);g.fillStyle='#991b1b';g.fillRect(b0,b1+h/2,w,h/2);
  g.fillStyle='#f8fafc';g.fillRect(b0,b1+h/2-2,w,4);g.strokeStyle='#f8fafc';g.lineWidth=3;g.strokeRect(b0+1.5,b1+1.5,w-3,h-3);g.fillStyle='#7f1d1d';for(let xx=b0+10;xx<b0+w-6;xx+=12)g.fillRect(xx,b1+4,1.5,h-8);
  g.fillStyle='#fef3c7';g.fillRect(b0+w/2-10,b1+h/2-10,20,8)}
 else if(q.k=='silo'){g.fillStyle='#00000035';g.beginPath();g.arc(x+7,y+9,q.r,0,7);g.fill();g.fillStyle='#94a3b8';g.beginPath();g.arc(x,y,q.r,0,7);g.fill();[.8,.6,.4].forEach((k,i)=>{g.fillStyle=['#cbd5e1','#e2e8f0','#f1f5f9'][i];g.beginPath();g.arc(x-q.r*(1-k)*.3,y-q.r*(1-k)*.3,q.r*k,0,7);g.fill()})}})}});
// Eastgate's lamp posts and benches
const AR_LAMP=[],AR_BENCH=[];
AR_WALK.slice(0,6).forEach(([x0,y0,x1,y1],j)=>{const v=x0==x1,L=Math.abs(v?y1-y0:x1-x0);for(let d=70;d<L;d+=150){const side=((d/150)|0)%2?1:-1,x=v?x0+side*22:x0+Math.sign(x1-x0)*d,y=v?y0+d:y0+side*22;
 if(arAt(x,y)!=='city'||plAt(x,y,16)||hwOn(x,y)||(x>4780&&x<5030&&y>1100&&y<1330))continue;AR_LAMP.push([x,y]);if(!v&&side<0&&((d/150)|0)%4==2)AR_BENCH.push([x+40,y+2])}});
HWX.push({z:28,f:g=>{AR_BENCH.forEach(([x,y])=>{g.fillStyle='#00000030';g.fillRect(x-14,y-1,30,10);g.fillStyle='#78350f';g.fillRect(x-15,y-5,30,9);g.fillStyle='#a16207';for(let i=0;i<3;i++)g.fillRect(x-15,y-5+i*3,30,2)});
 AR_LAMP.forEach(([x,y])=>{g.fillStyle='#fde68a33';g.beginPath();g.arc(x,y,16,0,7);g.fill();g.fillStyle='#00000040';g.beginPath();g.arc(x+3,y+4,5,0,7);g.fill();g.fillStyle='#374151';g.beginPath();g.arc(x,y,5,0,7);g.fill();g.fillStyle='#fef9c3';g.beginPath();g.arc(x,y,2.6,0,7);g.fill()})}});
// pines, cactus and hay bales (round trees are drawn by hwy.js)
function arPine(g,t,snowy){const x=t.x,y=t.y,r=t.r;g.fillStyle='#00000030';g.beginPath();g.ellipse(x+7,y+9,r,r*.8,0,0,7);g.fill();
 [[1,'#1d4a2a'],[.74,'#28603a'],[.48,'#357a4a']].forEach(([k,c],j)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<18;i++){const a=i/18*Math.PI*2+j*.3,rr=r*k*(i%2?.62:1);i?g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):g.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fill()});
 if(snowy){g.fillStyle='#f8fafce6';for(let i=0;i<6;i++){const a=i*1.05+x*.01,rr=r*(.35+.4*(((i*37+Math.round(y))%10)/10));g.beginPath();g.arc(x+Math.cos(a)*rr-r*.1,y+Math.sin(a)*rr-r*.15,r*.16,0,7);g.fill()}g.beginPath();g.arc(x-r*.08,y-r*.1,r*.2,0,7);g.fill()}}
function arCactus(g,t){const x=t.x,y=t.y,r=t.r*.62,a=(x*13+y*7)%6.28;g.fillStyle='#00000030';g.beginPath();g.ellipse(x+9,y+11,r*1.1,r*.7,.6,0,7);g.fill();
 [a,a+Math.PI*(.8+((x|0)%3)*.1)].forEach(b=>{const ax=x+Math.cos(b)*r*1.25,ay=y+Math.sin(b)*r*1.25;g.fillStyle='#2f6a2c';g.beginPath();g.arc(ax,ay,r*.55,0,7);g.fill();g.fillStyle='#4a8f42';g.beginPath();g.arc(ax-1,ay-1,r*.35,0,7);g.fill()});
 g.fillStyle='#2f6a2c';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#4a8f42';g.beginPath();g.arc(x-1.5,y-1.5,r*.72,0,7);g.fill();
 g.strokeStyle='#2f6a2c';g.lineWidth=1.2;for(let i=0;i<8;i++){const b=i/8*Math.PI*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*r*.7,y+Math.sin(b)*r*.7);g.stroke()}
 if(((x|0)+(y|0))%4==0){g.fillStyle='#f472b6';g.beginPath();g.arc(x,y,2.8,0,7);g.fill()}}
function arBale(g,t){const x=t.x,y=t.y,r=t.r;g.fillStyle='#00000035';g.beginPath();g.arc(x+5,y+6,r,0,7);g.fill();g.fillStyle='#c9a24a';g.beginPath();g.arc(x,y,r,0,7);g.fill();
 g.strokeStyle='#a17d2f';g.lineWidth=1.5;g.beginPath();for(let i=0;i<40;i++){const a=i*.5,rr=r*i/40;i?g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):g.moveTo(x,y)}g.stroke()}
HWX.push({z:31,f:g=>HDTREE.forEach(t=>{if(!t.kd)return;if(t.kd=='pine')arPine(g,t,arAt(t.x,t.y)=='snow');else if(t.kd=='cactus')arCactus(g,t);else if(t.kd=='bale')arBale(g,t)})});
HWX.push({z:46,f:g=>{const S=(x,y,t)=>hdSign(g,x,y,t,14,'#5b3a1ecc');
 S(4420,585,'🌲 Pine Woods');S(5640,585,'🌼 Wildflower Meadow');S(4330,1020,'🏙️ Eastgate');S(5150,2090,'🌾 Harvest Fields');S(6168,1345,'⛰️ Eagle Peak · 6,288 ft');
 S(AR_DUCK.x,AR_DUCK.y-AR_DUCK.ry-22,'🦆 Duck pond')}});
// solid: the mesas, rocks, barn, silo, snowman and scarecrow
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;try{if(x<HW_W0-60&&!(arCT&&y>2800)||(HD&&HD.rc))return false;if(arDuck(x,y,rad*.6))return true;for(const q of AR_SOL)if(arNear(q,x,y,rad))return true}catch(e){}return false}}
// ---------- what moves: weather, animals, tracks ----------
let ARST=null;
function arS(){if(ARST&&ARST.HD===HD)return ARST;const R=Math.random,M=HW_MT,S={HD,k:undefined,k2:null,kT:0,tr:[],pf:[],trD:0,side:1,brT:0,duT:0,iv:[0,0],last:{},t:0};
 S.fx=[];for(let i=0;i<150;i++)S.fx.push({x:R(),y:R(),z:.3+R()*.7,p:R()*7});S.sd=[];for(let i=0;i<22;i++)S.sd.push({x:R(),y:R(),p:R()*7});
 const fl=(hx,hy,n,c,rr)=>{const b=[];for(let i=0;i<n;i++){const a=R()*7,d=8+R()*rr;b.push({ox:Math.cos(a)*d,oy:Math.sin(a)*d,x:hx+Math.cos(a)*d,y:hy+Math.sin(a)*d,a:R()*7,ph:R()*7,h:0,vx:0,vy:0,th:R()*7})}return{hx,hy,b,st:'g',t:0,c}};
 S.fl=[fl(5080,1650,7,'pigeon',34),fl(5330,1675,6,'pigeon',30),fl(5900,1725,8,'pigeon',40),fl(4675,1420,6,'pigeon',28),fl(4540,2200,9,'crow',60),fl(5480,2200,6,'crow',50)];
 S.tw=[];for(let i=0;i<6;i++){const t={r:9+R()*4,rot:0,h:0,hv:0,vx:60,vy:15,i};arTwSpawn(t,1);S.tw.push(t)}
 const bh=[];const rr=arR(99);let n=0;while(bh.length<16&&n++<4000){const x=HW_W0+100+rr()*3000,y=40+rr()*1200;if(arAt(x,y)=='meadow'&&!hwOn(x,y))bh.push([x,y])}
 for(let i=0;i<5;i++)bh.push([5900+Math.cos(i*1.26)*130,330+Math.sin(i*1.26)*130]);S.bf=bh.map(([x,y],i)=>({x,y,p:i*1.7,c:['#fb923c','#f8fafc','#60a5fa','#facc15','#f472b6'][i%5]}));
 S.trac={row:0,dir:1,dn:1,x:AR_FIELD[3].x+25,y:AR_FIELD[3].y+20,a:0,tn:-1,say:0,cool:0};S.eg={A:0};
 ARST=S;return S}
// (somewhere near you, upwind, if you're out in the desert; out of the way if you aren't)
function arTwSpawn(t,any){const P=HD?(HD.drive&&HD.car?HD.car:HD.me):{x:0,y:0};if(arAt(P.x,P.y)=='desert')for(let n=0;n<24;n++){const x=P.x+(any?(Math.random()-.5)*1700:-300-Math.random()*700),y=P.y+(Math.random()-.5)*1100;if(arAt(x,y)=='desert'&&!hdSolid(x,y,12)){t.x=x;t.y=y;t.h=0;t.hv=60;t.far=0;return}}t.far=1;t.x=12700;t.y=4300}
const arPuff=(S,o)=>{if(S.pf.length<260)S.pf.push(Object.assign({t:0,life:1,r0:3,r1:12,c:'255,255,255',a:.6,vx:0,vy:0,top:0},o))};
function arStep(dt,x0,y0,dr){const S=arS(),me=HD.me,Z=HD.Z,vw=innerWidth/Z,vh=innerHeight/Z;S.t+=dt;
 // walking: deep snow is slower, the pond is ice (you keep sliding)
 if(!dr&&!HD.drive&&!HD.boat&&!HD.fly&&!HD.chute&&dt>0){const xa=me.x,ya=me.y,k=arAt(me.x,me.y);
  if(arIce(me.x,me.y)||arIce(x0,y0)){const vx=(me.x-x0)/dt,vy=(me.y-y0)/dt,f=Math.min(1,dt*1.5);S.iv[0]+=(vx-S.iv[0])*f;S.iv[1]+=(vy-S.iv[1])*f;me.x=x0;me.y=y0;
   const nx=x0+S.iv[0]*dt,ny=y0+S.iv[1]*dt;if(!hdSolid(nx,y0,10))me.x=nx;else S.iv[0]*=-.4;if(!hdSolid(me.x,ny,10))me.y=ny;else S.iv[1]*=-.4;
   if(Math.hypot(S.iv[0],S.iv[1])>30){me.mv=1;me.ph+=dt*6}}
  else{S.iv=[(me.x-x0)/dt,(me.y-y0)/dt];if(k=='snow'&&arAt(x0,y0)=='snow'&&!hwOn(me.x,me.y)){me.x=x0+(me.x-x0)*.82;me.y=y0+(me.y-y0)*.82}}
  if(me.x!==xa||me.y!==ya){HD.cam[0]=clamp(HD.cam[0]+me.x-xa,0,Math.max(0,HDW-vw));HD.cam[1]=clamp(HD.cam[1]+me.y-ya,arCT?arCT.OY:0,Math.max(0,HDH-vh))}
  // footprints in snow and sand; your breath in the cold
  const d=Math.hypot(me.x-x0,me.y-y0);if((k=='snow'||k=='desert')&&!hwOn(me.x,me.y)&&!arIce(me.x,me.y)){S.trD+=d;if(S.trD>17){S.trD=0;S.side*=-1;const s=Math.sin(me.a),c=Math.cos(me.a);S.tr.push({x:me.x-s*4*S.side,y:me.y+c*4*S.side,a:me.a,t:S.t,c:k})}}
  if(k=='snow'||k=='peak'){if((S.brT-=dt)<=0){S.brT=1.1+Math.random()*.5;arPuff(S,{x:me.x+Math.cos(me.a)*13,y:me.y+Math.sin(me.a)*13-8,vx:Math.cos(me.a)*14,vy:Math.sin(me.a)*14-6,life:.9,r0:2,r1:7,a:.55,top:1})}}}
 // driving: tire tracks in the snow, dust in the desert
 const C=HD.car;if(HD.drive&&C){const d=S.cx==null?0:Math.hypot(C.x-S.cx,C.y-S.cy),k=arAt(C.x,C.y),off=!hwOn(C.x,C.y);S.cx=C.x;S.cy=C.y;
  if(off&&k=='snow'){S.trD+=d;if(S.trD>13){S.trD=0;const s=Math.sin(C.a),c=Math.cos(C.a);[-1,1].forEach(sd=>S.tr.push({x:C.x-c*16-s*10*sd,y:C.y-s*16+c*10*sd,a:C.a,t:S.t,c:'tire'}))}}
  if(off&&k=='desert'&&Math.abs(C.v)>60&&(S.duT-=dt)<=0){S.duT=.045;const b=C.v>0?-1:1;arPuff(S,{x:C.x+Math.cos(C.a)*24*b+(Math.random()-.5)*12,y:C.y+Math.sin(C.a)*24*b+(Math.random()-.5)*12,vx:(Math.random()-.5)*30,vy:(Math.random()-.5)*30-10,life:1.3,r0:6,r1:24,c:'214,185,138',a:.5})}}
 else S.cx=null;
 while(S.tr.length>420)S.tr.shift();while(S.tr.length&&S.t-S.tr[0].t>45)S.tr.shift();
 S.pf=S.pf.filter(p=>(p.t+=dt)<p.life);S.pf.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt});
 // which area you're in (on a highway you stay in the last one); a word when you come in
 const P=HD.drive&&C?C:me,k=hwOn(P.x,P.y)?S.k:arAt(P.x,P.y);
 if(S.k===undefined){S.k=k;S.k2=k}else if(k!==S.k){if(k===S.k2)S.kT+=dt;else{S.k2=k;S.kT=0}if(S.kT>.5){S.k=k;S.kT=0;if(k)arEnter(S,k)}}else{S.k2=k;S.kT=0}
 S.fx.forEach(f=>{f.y+=(.05+.09*f.z)*dt;f.x+=(.012*Math.sin(S.t*.7+f.p)+.01)*dt;if(f.y>1)f.y-=1;if(f.x>1)f.x-=1});
 S.sd.forEach(f=>{f.x+=(.018+.01*Math.sin(S.t*.5+f.p))*dt;f.y+=(-.006+.012*Math.sin(S.t*.9+f.p*2))*dt;f.x=(f.x+1)%1;f.y=(f.y+1)%1});
 // the animals: only while the new land is on screen
 if(HD.cam[0]+vw<HW_W0-300&&!arCT)return;arTractor(S,dt);S.fl.forEach(F=>arFlock(S,F,dt));S.tw.forEach(t=>arTw(S,t,dt));S.eg.A+=dt*.42}
function arEnter(S,k){const A=AR[k],h=HDS();if(!h.av||typeof h.av!='object')h.av={};if(HD.pan)return;
 const ak=arCT&&gcNew(HD.me.x,HD.me.y)?arCT.n+':'+k:k;if(!h.av[ak]){h.av[ak]=1;hdToast(`${A.ic} ${A.n} · ${A.temp}. ${A.txt}`);if(typeof save=='function')save()}else if(!S.last[k]||S.t-S.last[k]>25)hdToast(`${A.ic} ${A.n} · ${A.temp}`);S.last[k]=S.t}
// the tractor plows the field row by row (and waits if you're in its way)
function arTractor(S,dt){const T=S.trac,F=AR_FIELD[3],x0=F.x+25,x1=F.x+F.w-25,y0=F.y+20,rows=Math.floor((F.h-40)/30),me=HD.drive&&HD.car?HD.car:HD.me;
 T.say-=dt;T.cool-=dt;const ax=T.x+Math.cos(T.a)*30,ay=T.y+Math.sin(T.a)*30;
 if(Math.hypot(me.x-ax,me.y-ay)<52||Math.hypot(me.x-T.x,me.y-T.y)<34){if(T.cool<=0){T.say=2.2;T.cool=9}return}
 if(T.tn<0){T.x+=T.dir*45*dt;T.a=T.dir>0?0:Math.PI;T.y=y0+T.row*30;if((T.dir>0&&T.x>=x1)||(T.dir<0&&T.x<=x0)){T.x=T.dir>0?x1:x0;if((T.dn>0&&T.row>=rows)||(T.dn<0&&T.row<=0))T.dn*=-1;T.tn=0}}
 else{T.tn+=dt*45/(Math.PI*15);const th=-Math.PI/2+Math.min(1,T.tn)*Math.PI,cy=y0+T.row*30+15*T.dn;T.x=(T.dir>0?x1:x0)+T.dir*Math.cos(th)*15;T.y=cy+T.dn*Math.sin(th)*15;T.a=Math.atan2(T.dn*Math.cos(th),-T.dir*Math.sin(th));
  if(T.tn>=1){T.tn=-1;T.row+=T.dn;T.dir*=-1}}
 if((T.du=(T.du||0)-dt)<=0){T.du=.35;arPuff(S,{x:T.x-Math.cos(T.a)*26,y:T.y-Math.sin(T.a)*26,vx:(Math.random()-.5)*16,vy:(Math.random()-.5)*16,life:1.4,r0:4,r1:16,c:'150,110,70',a:.45})}}
// pigeons and crows: peck about; fly off when you get close; circle, and land again once you're gone
function arFlock(S,F,dt){const me=HD.drive&&HD.car?HD.car:HD.me,car=HD.drive&&HD.car&&Math.abs(HD.car.v)>20,crow=F.c=='crow',R0=(crow?125:95)*(car?1.7:1),d=Math.hypot(me.x-F.hx,me.y-F.hy);F.t+=dt;
 if(F.st=='g'){if(d<R0){F.st='up';F.t=0;F.b.forEach(b=>{let a=Math.atan2(b.y-me.y,b.x-me.x)+(Math.random()-.5)*1.2;const sp=150+Math.random()*90;b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp})}
  else F.b.forEach(b=>{b.ph+=dt*(4+Math.random()*3);if(Math.random()<dt*.35){b.ox=clamp(b.ox+(Math.random()-.5)*16,-60,60);b.oy=clamp(b.oy+(Math.random()-.5)*12,-45,45)}b.x+=(F.hx+b.ox-b.x)*Math.min(1,dt*3);b.y+=(F.hy+b.oy-b.y)*Math.min(1,dt*3);if(Math.random()<dt*.4)b.a+=(Math.random()-.5)*2})}
 else if(F.st=='up'){F.b.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.h=Math.min(1,b.h+dt*1.2);b.a=Math.atan2(b.vy,b.vx);b.ph+=dt*22});if(F.t>1.4){F.st='air';F.t=0}}
 else if(F.st=='air'){F.b.forEach((b,i)=>{b.th+=dt*(.8+i*.03);const tx=F.hx+Math.cos(b.th)*(150+i*6),ty=F.hy+Math.sin(b.th)*(95+i*4),vx=(tx-b.x)*1.5,vy=(ty-b.y)*1.5;b.x+=vx*dt;b.y+=vy*dt;b.a=Math.atan2(vy,vx);b.ph+=dt*16;b.h=1});
  if(F.t>7&&d>R0*1.6){F.st='dn';F.t=0}}
 else{let all=1;F.b.forEach(b=>{const tx=F.hx+b.ox,ty=F.hy+b.oy,dd=Math.hypot(tx-b.x,ty-b.y);if(dd>3){all=0;const sp=Math.min(dd,150*dt);b.x+=(tx-b.x)/dd*sp;b.y+=(ty-b.y)/dd*sp;b.a=Math.atan2(ty-b.y,tx-b.x);b.ph+=dt*16}b.h=Math.max(0,Math.min(b.h,dd/120))});
  if(d<R0){F.st='up';F.t=0;F.b.forEach(b=>{const a=Math.atan2(b.y-me.y,b.x-me.x);b.vx=Math.cos(a)*170;b.vy=Math.sin(a)*170})}else if(all){F.st='g';F.b.forEach(b=>b.h=0)}}}
// tumbleweeds roll with the wind, bounce off walls and you, and burst if you drive through one
function arTw(S,t,dt){const me=HD.me,C=HD.car;if(t.far||Math.hypot((HD.drive&&C?C.x:me.x)-t.x,(HD.drive&&C?C.y:me.y)-t.y)>1900){if((t.w8=(t.w8||0)-dt)<0){t.w8=1;arTwSpawn(t,1)}if(t.far)return}
 const wind=85+40*Math.sin(S.t*.5+t.i*1.7),wa=.22+.15*Math.sin(S.t*.23+t.i);
 t.vx+=(Math.cos(wa)*wind-t.vx)*Math.min(1,dt*.8);t.vy+=(Math.sin(wa)*wind-t.vy)*Math.min(1,dt*.8);
 const nx=t.x+t.vx*dt,ny=t.y+t.vy*dt;if(hdSolid(nx,ny,7)){t.vy=(Math.random()<.5?-1:1)*90;t.vx*=-.3}else{t.x=nx;t.y=ny}
 t.rot+=t.vx*dt/t.r;t.h+=t.hv*dt;t.hv-=420*dt;if(t.h<0){t.h=0;t.hv=50+Math.random()*90}
 if(HD.drive&&C&&Math.abs(C.v)>40&&Math.hypot(C.x-t.x,C.y-t.y)<30){for(let i=0;i<10;i++)arPuff(S,{x:t.x,y:t.y-t.h,vx:(Math.random()-.5)*160+Math.cos(C.a)*C.v*.3,vy:(Math.random()-.5)*160+Math.sin(C.a)*C.v*.3,life:.9,r0:2,r1:3,c:'139,106,62',a:.9,top:1});arTwSpawn(t);return}
 if(!HD.drive&&Math.hypot(me.x-t.x,me.y-t.y)<18){const a=Math.atan2(t.y-me.y,t.x-me.x);t.vx=Math.cos(a)*160;t.vy=Math.sin(a)*160;t.hv=160}
 if(arAt(t.x,t.y)!=='desert')arTwSpawn(t)}
// ---------- drawing what moves ----------
function arBird(g,b,c,air){const cols=c=='crow'?['#111827','#1f2937','#374151']:['#6b7280','#9ca3af','#4b5563'];g.save();g.translate(b.x,b.y);g.rotate(b.a);
 if(air){const f=Math.sin(b.ph)*.8;g.fillStyle=cols[1];g.beginPath();g.moveTo(0,0);g.lineTo(-3,-12*(.4+Math.abs(f)));g.lineTo(-8,-10*(.4+Math.abs(f)));g.closePath();g.fill();g.beginPath();g.moveTo(0,0);g.lineTo(-3,12*(.4+Math.abs(f)));g.lineTo(-8,10*(.4+Math.abs(f)));g.closePath();g.fill()}
 g.fillStyle=cols[0];g.beginPath();g.ellipse(0,0,6,3.5,0,0,7);g.fill();g.fillStyle=cols[2];const peck=air?0:Math.max(0,Math.sin(b.ph))*2.5;g.beginPath();g.arc(5+peck,0,2.6,0,7);g.fill();
 if(c!='crow'){g.fillStyle='#34d39988';g.beginPath();g.arc(3.5,0,1.8,0,7);g.fill()}g.fillStyle=c=='crow'?'#374151':'#f59e0b';g.fillRect(7+peck,-.6,2.2,1.2);g.restore()}
function arDraw(g,all){const S=arS(),Z=HD.Z*(HD.dpr||1),cx=HD.cam[0],cy=HD.cam[1],vw=HD.cv.width/Z,vh=HD.cv.height/Z,vis=(x,y,m)=>x>cx-m&&x<cx+vw+m&&y>cy-m&&y<cy+vh+m;
 if(cx+vw<HW_W0-60&&!arCT)return;
 // tracks and dust on the ground
 all.push([-1e9+1,()=>{S.tr.forEach(p=>{if(!vis(p.x,p.y,20))return;const age=S.t-p.t,a=Math.max(0,1-age/(p.c=='desert'?20:40));if(a<=0)return;g.save();g.translate(p.x,p.y);g.rotate(p.a);
   if(p.c=='tire'){g.fillStyle=`rgba(150,165,185,${.55*a})`;g.fillRect(-7,-2.5,14,5)}else{g.fillStyle=p.c=='snow'?`rgba(160,178,200,${.7*a})`:`rgba(170,135,85,${.55*a})`;g.beginPath();g.ellipse(0,0,4.2,2.4,0,0,7);g.fill()}g.restore()});
  S.pf.forEach(p=>{if(p.top||!vis(p.x,p.y,40))return;const u=p.t/p.life;g.fillStyle=`rgba(${p.c},${p.a*(1-u)})`;g.beginPath();g.arc(p.x,p.y,p.r0+(p.r1-p.r0)*u,0,7);g.fill()})}]);
 // the tractor
 const T=S.trac;if(vis(T.x,T.y,60))all.push([T.y,()=>{g.save();g.translate(T.x,T.y);g.rotate(T.a);g.fillStyle='#00000035';g.fillRect(-26,-12,50,28);
   g.fillStyle='#6b7280';g.fillRect(-34,-15,8,30);g.fillStyle='#111827';g.fillRect(-18,-17,14,7);g.fillRect(-18,10,14,7);g.fillRect(10,-12,9,4);g.fillRect(10,8,9,4);
   g.fillStyle='#dc2626';g.fillRect(-16,-9,26,18);g.fillRect(8,-6,16,12);g.fillStyle='#111827';g.fillRect(-12,-8,12,16);g.fillStyle='#93c5fd';g.fillRect(-11,-6,10,12);g.fillStyle='#374151';g.beginPath();g.arc(14,-3,2,0,7);g.fill();g.restore();
   if(T.say>0)hdBubble(g,T.x,T.y-26,'Beep beep! Coming through!')}]);
 // pigeons and crows (on the ground they're sorted with people; in the air they're over everything)
 S.fl.forEach(F=>F.b.forEach(b=>{if(!vis(b.x,b.y,60))return;if(b.h<.15)all.push([b.y,()=>{g.fillStyle='#00000030';g.beginPath();g.ellipse(b.x+1,b.y+2,5,3,0,0,7);g.fill();arBird(g,b,F.c,0)}]);
  else{all.push([b.y,()=>{g.fillStyle=`rgba(0,0,0,${.18*b.h})`;g.beginPath();g.ellipse(b.x+22*b.h,b.y+30*b.h,6,3,0,0,7);g.fill()}]);all.push([1e9-1.5,()=>arBird(g,b,F.c,1)])}}));
 // tumbleweeds
 S.tw.forEach(t=>{if(!vis(t.x,t.y,40))return;all.push([t.y,()=>{g.fillStyle='#00000030';g.beginPath();g.ellipse(t.x+3,t.y+4,t.r,t.r*.6,0,0,7);g.fill();g.save();g.translate(t.x,t.y-t.h);g.rotate(t.rot);
  g.strokeStyle='#a0784a';g.lineWidth=2;g.beginPath();g.arc(0,0,t.r,0,7);g.stroke();g.strokeStyle='#8b6a3e';g.lineWidth=1.4;for(let i=0;i<5;i++){g.beginPath();g.arc(i%2?2:-2,i-2,t.r*(.35+i*.12),i,i+3.6);g.stroke()}
  g.strokeStyle='#c19a63';g.beginPath();g.moveTo(-t.r,0);g.lineTo(t.r,2);g.moveTo(0,-t.r);g.lineTo(-2,t.r);g.stroke();g.restore()}])});
 // butterflies over the meadow
 S.bf.forEach(b=>{const x=b.x+40*Math.sin(S.t*.7+b.p)+16*Math.sin(S.t*2.3+b.p*2),y=b.y+28*Math.sin(S.t*.9+b.p*3)+10*Math.sin(S.t*3.1+b.p);if(!vis(x,y,20))return;
  all.push([1e9-1.6,()=>{const f=Math.abs(Math.sin(S.t*13+b.p*5));g.save();g.translate(x,y);g.rotate(Math.sin(S.t*.7+b.p)*.8);g.fillStyle='#00000022';g.beginPath();g.ellipse(6,10,3,1.5,0,0,7);g.fill();g.fillStyle=b.c;
   [[-1,1],[1,1]].forEach(([s])=>{g.beginPath();g.ellipse(-1,s*4*f,3.2,4.4*f+.4,0,0,7);g.fill();g.beginPath();g.ellipse(2.5,s*3*f,2.4,3.2*f+.3,0,0,7);g.fill()});g.fillStyle='#1f2937';g.fillRect(-3,-.7,7,1.4);g.restore()}])});
 // the eagle over the mountain, and its shadow
 const M=HW_MT,A=S.eg.A,ex=M.x+Math.cos(A)*250,ey=M.y+Math.sin(A)*190,ea=A+Math.PI/2;
 if(vis(ex,ey,120)){const eagle=(x,y,sh)=>{g.save();g.translate(x,y);g.rotate(ea);const f=1+.12*Math.sin(S.t*2.4);g.fillStyle=sh?'rgba(0,0,0,.2)':'#5b3a1e';
   g.beginPath();g.moveTo(8,0);g.quadraticCurveTo(-2,-22*f,-6,-30*f);g.lineTo(-10,-27*f);g.quadraticCurveTo(-8,-12,-12,-2);g.lineTo(-12,2);g.quadraticCurveTo(-8,12,-10,27*f);g.lineTo(-6,30*f);g.quadraticCurveTo(-2,22*f,8,0);g.fill();
   g.beginPath();g.moveTo(-10,-5);g.lineTo(-22,-7);g.lineTo(-22,7);g.lineTo(-10,5);g.fill();if(!sh){g.fillStyle='#f8fafc';g.beginPath();g.ellipse(11,0,5,4,0,0,7);g.fill();g.fillStyle='#f59e0b';g.beginPath();g.moveTo(15,-1.5);g.lineTo(20,0);g.lineTo(15,1.5);g.fill()}g.restore()};
  all.push([1e9-1.8,()=>eagle(ex+60,ey+80,1)]);all.push([1e9-1.2,()=>eagle(ex,ey,0)])}
 // puffs that float up (your breath, tumbleweed bits), then the weather over everything
 all.push([1e9-1.4,()=>S.pf.forEach(p=>{if(!p.top||!vis(p.x,p.y,40))return;const u=p.t/p.life;g.fillStyle=`rgba(${p.c},${p.a*(1-u)})`;g.beginPath();g.arc(p.x,p.y,p.r0+(p.r1-p.r0)*u,0,7);g.fill()})]);
 // the weather, each over its own area: snow on Pine Ridge (a little on the mountain), heat haze over the desert, seeds over the meadow
 all.push([1e9-1,()=>{const on=b=>b[2]>cx&&b[0]<cx+vw&&b[3]>cy&&b[1]<cy+vh,zone=(k,f)=>{g.save();arPath(g,k);g.clip();f();g.restore()},
   snow=(a,every)=>S.fx.forEach((f,i)=>{if(i%every)return;g.fillStyle=`rgba(255,255,255,${(.45+.55*f.z)*a})`;g.beginPath();g.arc(cx+f.x*vw,cy+f.y*vh,1+1.9*f.z,0,7);g.fill()});
  if(on(arCT?[0,arCT.OY,HDW,HDH]:[8200,0,HDW,2600])&&(!arCT||arCT.pk=='snow'||arCT.P.cl=='snow'))zone('snow',()=>{g.fillStyle='rgba(200,220,255,.08)';g.fillRect(cx,cy,vw,vh);snow(1,1)});
  const me=HD.drive&&HD.car?HD.car:HD.me;if(on([6150,850,7080,1840])&&!hwInMt(me.x,me.y,1.02))zone('peak',()=>snow(.45,3));
  if(on(arCT?[0,arCT.OY,HDW,HDH]:[11100,2300,HDW,HDH])&&(!arCT||arCT.pk=='desert'||arCT.P.cl=='desert'))zone('desert',()=>{g.fillStyle='rgba(255,170,60,.08)';g.fillRect(cx,cy,vw,vh);for(let i=0;i<6;i++){const y=cy+vh-((S.t*26+i*vh/6)%vh);g.fillStyle=`rgba(255,244,214,${.06*(.6+.4*Math.sin(S.t*3+i))})`;g.fillRect(cx,y,vw,12+4*Math.sin(S.t*2+i))}});
  if(on([5400,0,HW_E,1345]))S.sd.forEach(f=>{const x=cx+f.x*vw,y=cy+f.y*vh;if(arAt(x,y)!=='meadow')return;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();for(let i=0;i<5;i++){const a=i/5*Math.PI*2+f.p;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*3.5,y+Math.sin(a)*3.5)}g.stroke();g.fillStyle='rgba(245,245,220,.7)';g.fillRect(x-.8,y-.8,1.6,4)})}])}
// ---------- hooking it in ----------
{const _st=hdStep;hdStep=function(dt,...a){const me=HD&&HD.me,x0=me?me.x:0,y0=me?me.y:0,dr=!!(HD&&HD.drive);const r=_st.call(this,dt,...a);
  try{if(HD&&HD.on!==0&&hwLive()&&arOn())arStep(dt,x0,y0,dr)}catch(e){console.error(e)}return r}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);try{if(HD&&HD.cv&&hwLive()&&arOn())arDraw(g,all)}catch(e){console.error(e)}return r}}
// cars in the snow: a bit slower off the highway, and they turn wide; on the pond they slide
if(typeof hdCarMul=='function'){const _m=hdCarMul;hdCarMul=function(C,...a){const m=_m.call(this,C,...a);try{if(m>0&&C&&C.x>HW_W0&&hwLive()&&arOn()&&!hwOn(C.x,C.y)&&(arAt(C.x,C.y)=='snow'||arIce(C.x,C.y)))return m*.85}catch(e){}return m}}
if(typeof hdCarStep=='function'){const _cs=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car,x0=C?C.x:0,y0=C?C.y:0,a0=C?C.a:0,v0=C?C.v:0;const r=_cs.call(this,dt,...a);
  try{if(C&&HD.drive&&C.x>HW_W0&&hwLive()&&arOn()&&!hwOn(C.x,C.y)&&(C.x!==x0||C.y!==y0)){
   if(arIce(C.x,C.y)){C.a=a0+(C.a-a0)*.35;if(!HDK.w&&!HDK.s&&!HDK[' '])C.v=v0*(1-.15*dt)}else if(arAt(C.x,C.y)=='snow')C.a=a0+(C.a-a0)*.75;
   // the tractor: you can't drive through it
   const T=ARST&&ARST.HD===HD?ARST.trac:null;if(T&&Math.hypot(C.x-T.x,C.y-T.y)<36){C.x=x0;C.y=y0;HD.me.x=x0;HD.me.y=y0;if(Math.abs(v0)>150)hdToast('You bumped the tractor. The farmer shakes a fist at you.');C.v=-v0*.3}}}catch(e){console.error(e)}return r}}
// walking into the tractor: it nudges you aside
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{const T=ARST&&HD&&ARST.HD===HD&&arOn()&&hwLive()?ARST.trac:null,me=HD&&HD.me;if(T&&me&&!HD.drive){const d=Math.hypot(me.x-T.x,me.y-T.y);
  if(d<26&&d>0.01){const nx=T.x+(me.x-T.x)/d*26,ny=T.y+(me.y-T.y)/d*26;if(!hdSolid(nx,ny,10)){me.x=nx;me.y=ny}}}}catch(e){}return r}}
// the HUD says where you are
if(typeof hdHudX=='function'){const _hx=hdHudX;hdHudX=function(...a){const s=_hx.apply(this,a)||'';try{if(!HD||!hwLive())return s;const P=HD.drive&&HD.car?HD.car:HD.me,H=hwOn(P.x,P.y);
  if(H)return s+`<span class="small">📍 ${H.n}</span>`;const k=arAt(P.x,P.y);if(k)return s+`<span class="small">📍 ${AR[k].ic} ${AR[k].n} · ${AR[k].temp}</span>`}catch(e){}return s}}
