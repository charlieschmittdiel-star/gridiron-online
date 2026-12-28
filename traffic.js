'use strict';
// Neighborhood traffic: the cars, vans, the town bus and trucks that drive the streets: what they are and what they look
// like. How they drive (lanes, lights, stop signs, right of way, sirens) is in drivers.js. They are solid: hit one with
// your car and your car takes the damage like any other crash. Step out in front of one and it knocks you over (cartoon
// style, nobody gets hurt). This file wraps functions from hood.js and cars.js and leaves the originals alone. Load it
// after roads.js.
{const add=[['Career','traffic','Neighborhood traffic','Other cars drive around the Neighborhood. They stop for you, honk if you block them, pull over for the police, and crashing into one damages your car.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const tfOn=()=>typeof feat=='function'&&feat('traffic');
const TF_COL=['#dc2626','#2563eb','#f8fafc','#111827','#16a34a','#9ca3af','#7c3aed','#ea580c','#0891b2','#a16207','#db2777','#4b5563'];
const TF_KIND=[['car',.72],['van',.2],['bus',.08]];
// what an ordinary car looks like (more common styles are listed more than once)
const TF_STY=['sedan','sedan','sedan','hatch','hatch','suv','suv','pickup','pickup','wagon','mini','sport','muscle','convertible','super','taxi','police','jeep','minivan','minivan','hotrod','limo'];
function tfMake(i,L,s){const r=rnd();let kind='car',acc=0;for(const [k,w] of TF_KIND){acc+=w;if(r<acc){kind=k;break}}
 const st=kind=='car'?TF_STY[(rnd()*TF_STY.length)|0]:'',c=st=='taxi'?'#facc15':st=='police'?'#f8fafc':TF_COL[(rnd()*TF_COL.length)|0];
 return{i,L,s,v:0,lo:0,lt:0,kind,st,c:kind=='bus'?'#facc15':c,top:kind=='bus'?200:kind=='van'?250:250+rnd()*90,len:kind=='bus'?97:kind=='van'?52:Math.round(hdBodyOf(st).L*.62),wid:kind=='bus'?17.5:16,
  wait:0,honk:0,say:'',sayT:0,ghost:0,hitC:0,x:0,y:0,a:0,gone:0}}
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
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(typeof tfStep=='function')tfStep(dt)}catch(e){console.error(e)}return r}}
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{if(HD&&typeof tfInit=='function')tfInit()}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(HD&&HD.tf)HD.tf.forEach(t=>{if(!t.gone)dot(t.x,t.y,'#e5e7eb',1.6)})});
