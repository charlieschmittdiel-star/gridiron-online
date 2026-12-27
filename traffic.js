'use strict';
// Neighborhood traffic: other cars, vans and the town bus drive the streets, keep to the right-hand lane, slow down
// for corners, stop for whatever is in front of them (your car, you on foot, other cars), honk if you block them,
// and pull around you if you're parked in their lane. They are solid: hit one with your car and your car takes the
// damage like any other crash. Step out in front of one and it knocks you over (cartoon style, nobody gets hurt).
// This file wraps functions from hood.js and cars.js and leaves the originals alone. Load it after hood2.js.
{const add=[['Career','traffic','Neighborhood traffic','Other cars drive around the Neighborhood. They stop for you, honk if you block them, and crashing into one damages your car.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const tfOn=()=>typeof feat=='function'&&feat('traffic');
// lanes: right-hand side of each road. Through lanes run edge to edge (a car leaving the map comes back somewhere
// else); loops go round a block forever.
const TF_LANES=[
 {p:[[-90,767],[4290,767]]},{p:[[4290,723],[-90,723]]},
 {p:[[1123,-90],[1123,2578],[-90,2578]]},{p:[[-90,2612],[1167,2612],[1167,-90]]},
 {p:[[2583,-90],[2583,6262],[14090,6262]]},{p:[[14090,6218],[2627,6218],[2627,-90]]},         // over the bay to the city (city.js) and out to the desert
 {p:[[-90,1967],[4290,1967]]},{p:[[4290,1923],[-90,1923]]},
 {p:[[-90,2612],[4047,2612],[4047,723],[-90,723]]},{p:[[-90,767],[4003,767],[4003,2578],[-90,2578]]},
 {p:[[-90,1312],[1123,1312],[1123,2578],[-90,2578]]},{p:[[-90,2612],[1167,2612],[1167,1278],[-90,1278]]},
 {p:[[1167,767],[2583,767],[2583,1923],[1167,1923]],loop:1},{p:[[2627,723],[1123,723],[1123,1967],[2627,1967]],loop:1}];
TF_LANES.forEach(L=>{const P0=L.loop?L.p.concat([L.p[0]]):L.p;L.q=P0;L.d=[0];for(let i=1;i<P0.length;i++)L.d.push(L.d[i-1]+Math.hypot(P0[i][0]-P0[i-1][0],P0[i][1]-P0[i-1][1]));L.len=L.d[L.d.length-1]});
function tfAt(L,s){if(L.loop){s%=L.len;if(s<0)s+=L.len}else s=clamp(s,0,L.len);let i=1;while(i<L.d.length-1&&L.d[i]<s)i++;const a=L.q[i-1],b=L.q[i],k=(s-L.d[i-1])/((L.d[i]-L.d[i-1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
function tfTurnAhead(L,s,look){for(let i=1;i<L.d.length-1;i++){const d=L.d[i]-(L.loop?((s%L.len)+L.len)%L.len:s);if(d>-10&&d<look)return d}if(L.loop){const d=L.len-((s%L.len)+L.len)%L.len;if(d<look)return d}return -1}
const TF_COL=['#dc2626','#2563eb','#f8fafc','#111827','#16a34a','#9ca3af','#7c3aed','#ea580c','#0891b2','#a16207','#db2777','#4b5563'];
const TF_KIND=[['car',.72],['van',.2],['bus',.08]];
// what an ordinary car looks like (more common styles are listed more than once)
const TF_STY=['sedan','sedan','sedan','hatch','hatch','suv','suv','pickup','pickup','wagon','mini','sport','muscle','convertible','super','taxi','police','jeep','minivan','minivan','hotrod','limo'];
function tfMake(i,L,s){const r=rnd();let kind='car',acc=0;for(const [k,w] of TF_KIND){acc+=w;if(r<acc){kind=k;break}}
 const st=kind=='car'?TF_STY[(rnd()*TF_STY.length)|0]:'',c=st=='taxi'?'#facc15':st=='police'?'#f8fafc':TF_COL[(rnd()*TF_COL.length)|0];
 return{i,L,s,v:0,lo:0,lt:0,kind,st,c:kind=='bus'?'#facc15':c,top:kind=='bus'?200:kind=='van'?250:250+rnd()*90,len:kind=='bus'?97:kind=='van'?52:Math.round(hdBodyOf(st).L*.62),wid:kind=='bus'?17.5:16,
  wait:0,honk:0,say:'',sayT:0,ghost:0,hitC:0,x:0,y:0,a:0,gone:0}}
function tfInit(){if(!HD)return;HD.tf=[];if(!tfOn())return;const thr=TF_LANES.filter(L=>!L.loop),loops=TF_LANES.filter(L=>L.loop&&!L.city);let i=0;
 loops.forEach(L=>{for(let k=0;k<2;k++)HD.tf.push(tfMake(i++,L,k*L.len/2+rnd()*200))});
 for(let k=0;k<14;k++){const L=thr[k%thr.length];HD.tf.push(tfMake(i++,L,200+rnd()*(L.len-400)))}
 HD.tf.forEach(t=>{tfPlace(t);t.v=t.top*.8})}
function tfPlace(t){const L=t.L,a=tfAt(L,t.s-18),b=tfAt(L,t.s+18),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],h=Math.atan2(b[1]-a[1],b[0]-a[0]);
 const px=-Math.sin(h),py=Math.cos(h);t.x=m[0]+px*t.lo;t.y=m[1]+py*t.lo;t.a=h}
// is something in front of this car? returns how far (or 0 if nothing)
function tfAhead(t){const c=Math.cos(t.a),s=Math.sin(t.a),look=40+t.v*.55+t.len;let best=0;
 const chk=(x,y,w,obj,still)=>{const dx=x-t.x,dy=y-t.y,f=dx*c+dy*s,l=Math.abs(-dx*s+dy*c);if(f>t.len*.5&&f<look&&l<w+t.wid&&(!best||f<best.f))best={f,obj,still}};
 if(HD.car&&feat('cars'))chk(HD.car.x,HD.car.y,16,'car',Math.abs(HD.car.v)<5&&!HD.drive);
 if(!HD.drive&&!HD.boat&&!HD.fly&&!HD.chute)chk(HD.me.x,HD.me.y,12,'me',0);
 if(t.ghost<=0)HD.tf.forEach(o=>{if(o!==t&&!o.gone)chk(o.x,o.y,o.wid,o,o.v<5)});
 if(HD.husk)chk(HD.husk.x,HD.husk.y,18,'husk',1);[HD.tow,HD.towLeave].forEach(T=>{if(T&&T.x!=null&&T.ph!='wait')chk(T.x,T.y,18,'tow',T.ph=='hook')});
 (HD.tfX||[]).forEach(o=>chk(o.x,o.y,o.w||16,'x',1));
 return best}
function tfStep(dt){if(!HD)return;if(!tfOn()){HD.tf=[];return}if(!HD.tf)tfInit();
 const thr=TF_LANES.filter(L=>!L.loop);
 HD.tf.forEach(t=>{if(t.sayT>0)t.sayT-=dt;if(t.ghost>0)t.ghost-=dt;if(t.hitC>0)t.hitC-=dt;if(t.stop>0)t.stop-=dt;
  // respawn a car that drove off the map, on a lane whose start is clear
  if(t.gone){t.gone-=dt;if(t.gone>0)return;const L=thr[(rnd()*thr.length)|0],st=tfAt(L,60);if(HD.tf.some(o=>o!==t&&!o.gone&&Math.hypot(o.x-st[0],o.y-st[1])<140)||Math.hypot(HD.me.x-st[0],HD.me.y-st[1])<500){t.gone=.5;return}
   Object.assign(t,tfMake(t.i,L,0));t.v=t.top*.7;tfPlace(t);return}
  const L=t.L;let want=t.top;const turn=tfTurnAhead(L,t.s,110);if(turn>=0)want=Math.min(want,150);
  const ah=tfAhead(t);
  if(ah){const room=ah.f-t.len*.5-(ah.obj&&ah.obj.len?ah.obj.len*.5:22);want=room<14?0:Math.min(want,room*2.2);
   if(want<20){t.wait+=dt;
    if(ah.obj=='me'||ah.obj=='car'){if(t.wait>1.4&&t.honk<=0){t.honk=2.5+rnd()*2;t.say=['HONK!','Beep beep!','Move it!','Come on!'][rnd()*4|0];t.sayT=1.3}}
    if(ah.still&&t.wait>2.2)t.ltT=-36;                        // pull around something parked in the lane
    if(typeof ah.obj=='object'&&t.wait>5){t.ghost=1.6;t.wait=0}}else t.wait=Math.max(0,t.wait-dt*2)}
  else{t.wait=0;if(t.ltT&&!t.lt0)t.lt0=1.2}
  if(t.honk>0)t.honk-=dt;if(t.stop>0)want=0;
  if(t.lt0>0){t.lt0-=dt;if(t.lt0<=0){t.ltT=0;t.lt0=0}}
  t.lo+=((t.ltT||0)-t.lo)*Math.min(1,dt*2.2);
  t.v+=clamp(want-t.v,-520*dt,190*dt);t.v=Math.max(0,t.v);t.s+=t.v*dt;
  if(!L.loop&&t.s>=L.len-5){t.gone=1+rnd()*3;t.x=-999;t.y=-999;return}
  tfPlace(t);
  // you on foot, too close to a moving car
  if(!HD.drive&&!HD.boat&&!HD.fly&&!HD.chute&&t.v>90&&Math.hypot(HD.me.x-t.x,HD.me.y-t.y)<t.len*.5+10&&!(HD.tfKO>0)){HD.tfKO=3;const me=HD.me,d=Math.hypot(me.x-t.x,me.y-t.y)||1;me.spin=.9;me.jk=.25;me.jx=(me.x-t.x)/d*520;me.jy=(me.y-t.y)/d*520;t.stop=1.5;t.v=0;t.say='Whoa! Sorry!';t.sayT=1.8;hdToast('Ouch! Look both ways before you cross.')}
  // your car hit this one
  if(HD.car&&HD.drive&&t.hitC<=0&&Math.hypot(HD.car.x-t.x,HD.car.y-t.y)<t.len*.5+30&&Math.abs(HD.car.v)>140){t.hitC=3;t.stop=2;t.v=0;t.say=['Hey!!','My car!','Are you kidding me?!','Learn to drive!'][rnd()*4|0];t.sayT=2}});
 if(HD.tfKO>0)HD.tfKO-=dt}
// solid: you can't walk or drive through a car
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;if(!HD||!HD.tf||!tfOn())return false;
  for(const t of HD.tf){if(t.gone)continue;const dx=x-t.x,dy=y-t.y;if(Math.abs(dx)>t.len+rad+20&&Math.abs(dy)>t.len+rad+20)continue;const c=Math.cos(t.a),s=Math.sin(t.a),f=dx*c+dy*s,l=-dx*s+dy*c;
   if(Math.abs(f)<t.len*.5+rad*.7&&Math.abs(l)<t.wid+rad*.7)return true}return false}}
// drawing
function tfVan(g,x,y,a,c,long){g.save();g.translate(x,y);g.rotate(a);const L=long?156:84,W=long?56:50;g.fillStyle='#00000040';hdRR(g,-L/2+3,-W/2+3,L,W,6);g.fill();g.fillStyle=c;hdRR(g,-L/2,-W/2,L,W,6);g.fill();
 g.fillStyle='#1e293bdd';hdRR(g,L/2-16,-W/2+4,10,W-8,3);g.fill();if(long){g.fillStyle='#1e293b99';for(let i=0;i<7;i++){g.fillRect(-L/2+10+i*18,-W/2+2,12,4);g.fillRect(-L/2+10+i*18,W/2-6,12,4)}g.fillStyle='#111827';g.font='bold 11px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('TOWN BUS',-6,0)}
 else{g.fillStyle='#ffffff22';g.fillRect(-L/2+6,-W/2+5,L-28,W-10)}g.fillStyle='#fef9c3';g.fillRect(L/2-3,-W/2+3,3,6);g.fillRect(L/2-3,W/2-9,3,6);g.restore()}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(!HD||!HD.tf||!tfOn())return;
  HD.tf.forEach(t=>{if(t.gone)return;all.push([t.y,()=>{if(t.kind=='car'){g.save();g.translate(t.x,t.y);g.scale(.62,.62);hdCarTop(g,0,0,t.a,t.c,t.st);g.restore()}else{g.save();g.translate(t.x,t.y);g.scale(.62,.62);tfVan(g,0,0,t.a,t.c,t.kind=='bus');g.restore()}}])});
  all.push([1e9-1,()=>HD.tf.forEach(t=>{if(!t.gone&&t.sayT>0&&t.say)hdBubble(g,t.x,t.y-26,t.say)})])}catch(e){console.error(e)}}}
// the step, the start, the minimap
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{tfStep(dt)}catch(e){console.error(e)}return r}}
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{if(HD)tfInit()}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(HD&&HD.tf)HD.tf.forEach(t=>{if(!t.gone)dot(t.x,t.y,'#e5e7eb',1.6)})});
