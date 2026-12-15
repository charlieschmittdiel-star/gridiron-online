'use strict';
// A real tow truck. Before, "tow" just made a broken-down car appear in the repair bay, and a car that blew up left a
// burnt shell for a few seconds and then vanished. Now Ace's tow truck (orange lights flashing) drives out from Ace
// Salvage on South Boulevard along the roads, backs up to the car, hooks it and hauls it away:
//  - a totaled car (the burnt shell) goes to the salvage yard. If it wasn't insured, Ace pays a little scrap value.
//  - "Tow and repair" at Ace Body Shop: the truck brings your car to the repair bay and it's fixed when it gets there.
// Other cars stop for the tow truck. You can't drive a car while it's on the hook.
// This file wraps functions from hood.js, cars.js and wreck.js and leaves the originals alone. Load it after race.js.
{const add=[['Career','tow','Tow truck','A tow truck comes to haul away a car that blew up (to the salvage yard) or a broken-down one (to the body shop).']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const twOn=()=>typeof feat=='function'&&feat('tow')&&feat('cars');
const TW={sp:300,scrap:.05,yard:[460,2050],drop:[460,2210],bay:()=>[HD_BAY.x+HD_BAY.w/2,HD_BAY.y+HD_BAY.h/2]};
// the road centre lines the truck can use
const TW_ROADS=[[[0,745],[4200,745]],[[0,1295],[1145,1295]],[[0,1945],[4200,1945]],[[0,2595],[4025,2595]],[[1145,0],[1145,2800]],[[2605,0],[2605,2800]],[[4025,745],[4025,2595]]];
function twProj(p){let best=null;TW_ROADS.forEach((r,ri)=>{const [a,b]=r,dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy,t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2,0,1),q=[a[0]+dx*t,a[1]+dy*t],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!best||d<best.d)best={q,ri,d}});return best}
// shortest way along the roads from one point to another (Dijkstra over the crossings)
function twRoute(from,to){const A=twProj(from),Bp=twProj(to),nodes=[],key=p=>Math.round(p[0])+','+Math.round(p[1]),idx=new Map(),add=p=>{const k=key(p);if(!idx.has(k)){idx.set(k,nodes.length);nodes.push(p)}return idx.get(k)};
 const onR=TW_ROADS.map(()=>[]);TW_ROADS.forEach((r,i)=>{onR[i].push(add(r[0]),add(r[1]));TW_ROADS.forEach((s,j)=>{if(i>=j)return;const h=r[0][1]==r[1][1]?r:s,v=r[0][1]==r[1][1]?s:r;if(h[0][1]!=h[1][1]||v[0][0]!=v[1][0])return;
  const x=v[0][0],y=h[0][1];if(x>=Math.min(h[0][0],h[1][0])-1&&x<=Math.max(h[0][0],h[1][0])+1&&y>=Math.min(v[0][1],v[1][1])-1&&y<=Math.max(v[0][1],v[1][1])+1){const n=add([x,y]);onR[i].push(n);onR[j].push(n)}})});
 const sA=add(A.q),sB=add(Bp.q);onR[A.ri].push(sA);onR[Bp.ri].push(sB);
 const adj=nodes.map(()=>[]);onR.forEach((L,i)=>{const r=TW_ROADS[i],hz=r[0][1]==r[1][1],u=[...new Set(L)].sort((a,b)=>hz?nodes[a][0]-nodes[b][0]:nodes[a][1]-nodes[b][1]);for(let k=1;k<u.length;k++){const a=u[k-1],b=u[k],d=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);adj[a].push([b,d]);adj[b].push([a,d])}});
 const dist=nodes.map(()=>1e12),prev=nodes.map(()=>-1),done=new Set();dist[sA]=0;
 for(;;){let u=-1,bd=1e12;dist.forEach((d,i)=>{if(!done.has(i)&&d<bd){bd=d;u=i}});if(u<0||u==sB)break;done.add(u);adj[u].forEach(([v,w])=>{if(dist[u]+w<dist[v]){dist[v]=dist[u]+w;prev[v]=u}})}
 const path=[];for(let u=sB;u>=0;u=prev[u])path.unshift(nodes[u]);if(path[0]!==nodes[sA])path.unshift(nodes[sA]);return[from.slice(),...path,to.slice()]}
// ---------- jobs ----------
function twStart(job){if(!HD)return;HD.twQ=HD.twQ||[];HD.twQ.push(job);if(!HD.tow)twNext()}
function twNext(){const j=HD.twQ&&HD.twQ.shift();if(!j){HD.tow=null;return}const tgt=j.tgt();j.path=twRoute(TW.yard,[tgt.x-Math.cos(tgt.a)*0,tgt.y]);j.i=1;j.x=TW.yard[0];j.y=TW.yard[1]-30;j.a=-Math.PI/2;j.ph=j.ph=='wait'?'wait':'go';j.t=0;HD.tow=j;
 hdToast(j.kind=='husk'?'Ace Salvage is sending a tow truck for what\'s left of your car.':'The tow truck is on its way to your car.')}
function twDrive(T,dt,stopAt){const p=T.path,last=p.length-1;if(T.i>last)return true;const tg=p[T.i],dx=tg[0]-T.x,dy=tg[1]-T.y,d=Math.hypot(dx,dy);
 const fin=T.i==last,stop=fin?stopAt:0;if(fin&&d<=stop+2)return true;if(!fin&&d<14){T.i++;return false}
 const want=Math.atan2(dy,dx);let da=Math.atan2(Math.sin(want-T.a),Math.cos(want-T.a));T.a+=clamp(da,-3*dt,3*dt);
 const sp=Math.abs(da)>.6?110:fin&&d<160?Math.max(60,d):TW.sp;const step=Math.min(sp*dt,Math.max(0,d-stop));
 // keep right: drive a little to the right of the centre line
 const lane=fin?0:20,px=-Math.sin(T.a),py=Math.cos(T.a);T.x+=Math.cos(T.a)*step+px*(lane-(T.lo||0))*Math.min(1,dt*3);T.y+=Math.sin(T.a)*step+py*(lane-(T.lo||0))*Math.min(1,dt*3);T.lo=(T.lo||0)+(lane-(T.lo||0))*Math.min(1,dt*3);return false}
function twStep(dt){const T=HD&&HD.tow;if(!T)return;T.t+=dt;if(T.flash==null)T.flash=0;T.flash+=dt;
 if(T.ph=='wait'){if((T.delay-=dt)<=0)T.ph='go';return}
 if(T.ph=='go'){const tg=T.tgt();if(!tg){HD.tow=null;return twNext()}if(twDrive(T,dt,62)){T.ph='hook';T.t=0;T.a=Math.atan2(tg.y-T.y,tg.x-T.x)+Math.PI;hdToast('Hooking it up...')}return}
 if(T.ph=='hook'){const tg=T.tgt();if(!tg){HD.tow=null;return twNext()}if(T.t>1.4){T.ph='haul';T.t=0;const dest=T.kind=='husk'?TW.drop:TW.bay();T.path=twRoute([T.x,T.y],dest);T.i=1;T.dest=dest}twTowed(T,tg);return}
 if(T.ph=='haul'){const tg=T.tgt();const arr=twDrive(T,dt,4);if(tg)twTowed(T,tg);if(arr)twDone(T)}}
// the car on the hook trails behind the truck
function twTowed(T,o){const bx=T.x-Math.cos(T.a)*62,by=T.y-Math.sin(T.a)*62;o.x+=(bx-o.x)*.5;o.y+=(by-o.y)*.5;let da=Math.atan2(Math.sin(T.a-o.a),Math.cos(T.a-o.a));o.a+=da*.15;if(o.v!=null)o.v=0}
function twDone(T){const tg=T.tgt();
 if(T.kind=='husk'){HD.husk=null;if(T.scrap>0){hdPay(`Ace Salvage: scrap value (${T.n})`,T.scrap);hdToast(`Your old ${T.n.toLowerCase()} is at the salvage yard. Ace paid ${HM$(T.scrap)} for the scrap.`)}else hdToast('The wreck is at the salvage yard.');save()}
 else{const C=HD.car;if(C&&tg===C){const b=TW.bay();C.x=b[0];C.y=b[1];C.a=-Math.PI/2;C.v=0;C.slip=0;hdCarSave();save()}hdToast('Your car is in the repair bay at Ace Body Shop, fixed up and ready to go.')}
 T.ph='leave';T.path=twRoute([T.x,T.y],TW.yard);T.i=1;HD.towLeave=T;HD.tow=null;twNext()}
function twLeaveStep(dt){const T=HD&&HD.towLeave;if(!T)return;if(twDrive(T,dt,4))HD.towLeave=null}
// ---------- what starts a job ----------
// a car blows up: the shell stays until the truck takes it away (insured cars are paid by the insurance as before)
if(typeof hdTotal=='function'){const _tt=hdTotal;hdTotal=function(id,...a){const h=HCAR(),K=HD_CAR[id],ins=typeof hdIns=='function'&&hdIns(id),had=!!(h.cars&&h.cars[id]);const r=_tt.call(this,id,...a);
  try{if(twOn()&&HD&&HD.husk&&had&&K){const k=HD.husk;k.t=1e9;twStart({kind:'husk',n:K.n,scrap:ins?0:Math.max(.01,hdC(K.p*TW.scrap)),tgt:()=>HD&&HD.husk?HD.husk:null,ph:'wait',delay:2.5})}}catch(e){console.error(e)}return r}}
// "Tow and repair": the truck brings it in
if(typeof hdFix=='function'){const _fx=hdFix;hdFix=function(tow,...a){const C=HD&&HD.car;if(!tow||!twOn()||!C||(HD.tow&&HD.tow.kind=='repair'))return _fx.call(this,tow,...a);
  const p0={x:C.x,y:C.y,a:C.a},was=HD.drive,id=C.id;const r=_fx.call(this,tow,...a);
  try{if(HD.car===C&&typeof hdRepairCost=='function'&&!hdRepairCost(id)&&(C.x!==p0.x||C.y!==p0.y)){C.x=p0.x;C.y=p0.y;C.a=p0.a;C.v=0;
    if(was){HD.drive=0;const o=[[0,46],[0,-46],[46,0],[-46,0],[60,60],[-60,-60]].find(([dx,dy])=>!hdSolid(C.x+dx,C.y+dy,10))||[0,50];HD.me.x=C.x+o[0];HD.me.y=C.y+o[1];hdKeysTxt()}
    twStart({kind:'repair',tgt:()=>HD&&HD.car&&HD.car.id===id?HD.car:null,ph:'go'});hdBody('Paid. The tow truck is on its way; the crew fixes your car when it gets to the shop.')}}catch(e){console.error(e)}return r}}
// you can't get into a car that's on the hook
{const _ck=hdCarKey;hdCarKey=function(k,...a){try{if(k=='f'&&HD&&!HD.drive&&HD.tow&&HD.tow.kind=='repair'&&HD.car&&HD.tow.tgt()===HD.car&&Math.hypot(HD.me.x-HD.car.x,HD.me.y-HD.car.y)<90){hdToast('It\'s being towed to the body shop.');return true}}catch(e){}return _ck.call(this,k,...a)}}
// leaving the map mid-job: finish it at once
function twFlush(){if(!HD)return;const all=[HD.tow].concat(HD.twQ||[]).filter(Boolean);HD.tow=null;HD.twQ=[];HD.towLeave=null;all.forEach(T=>{if(T.kind=='husk'){HD.husk=null;if(T.scrap>0)hdPay(`Ace Salvage: scrap value (${T.n})`,T.scrap)}else{const C=HD.car;if(C){const b=TW.bay();C.x=b[0];C.y=b[1];C.a=-Math.PI/2;C.v=0}}})}
{const _hc=hoodClose;hoodClose=function(...a){try{twFlush()}catch(e){console.error(e)}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{twFlush()}catch(e){console.error(e)}return _hh.apply(this,a)}}
// ---------- drawing ----------
function twTruck(g,T){g.save();g.translate(T.x,T.y);g.rotate(T.a);g.fillStyle='#00000040';hdRR(g,-44,-17,94,38,7);g.fill();
 g.fillStyle='#57534e';hdRR(g,-46,-16,58,32,4);g.fill();g.fillStyle='#78716c';g.fillRect(-44,-4,52,8);g.strokeStyle='#d6d3d1';g.lineWidth=3;g.beginPath();g.moveTo(-40,0);g.lineTo(-60,0);g.stroke();
 g.fillStyle='#f97316';hdRR(g,12,-18,36,36,6);g.fill();g.fillStyle='#1e293bdd';hdRR(g,30,-14,12,28,3);g.fill();
 const on=Math.floor((T.flash||0)*6)%2;g.fillStyle=on?'#fbbf24':'#f97316';g.fillRect(16,-14,6,12);g.fillStyle=on?'#f97316':'#fbbf24';g.fillRect(16,2,6,12);
 g.fillStyle='#fef9c3';g.fillRect(46,-14,3,7);g.fillRect(46,7,3,7);g.restore();
 g.fillStyle='#fff';g.font='bold 10px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle'}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{[HD&&HD.tow,HD&&HD.towLeave].forEach(T=>{if(T&&T.ph!='wait'&&T.x!=null)all.push([T.y,()=>twTruck(g,T)])})}catch(e){console.error(e)}}}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD){twStep(dt);twLeaveStep(dt)}}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{[HD&&HD.tow,HD&&HD.towLeave].forEach(T=>{if(T&&T.ph!='wait')dot(T.x,T.y,'#f97316',3)});if(HD&&HD.husk)dot(HD.husk.x,HD.husk.y,'#78716c',3)});
