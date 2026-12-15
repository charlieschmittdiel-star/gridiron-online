'use strict';
// Set pieces, done properly (manager and career mode). Before this a restart just teleported the nearest man to the
// ball a second later: nobody went into the box for a corner, there was no wall, defenders could tackle the taker
// straight away, you could dribble a throw-in down the line, throw-ins could be offside, the CPU's goal kicks skipped
// its own set-piece logic, and the penalty bar filled twice as fast as it should, still used a green zone and aimed the
// wrong way when you attacked to the left. In career mode a penalty for your team handed you a teammate to shoot with,
// and an opponent's penalty put you in goal.
// Now, each with its own switch:
//  (1) Real set pieces: everyone takes up a proper position for corners, free kicks, throw-ins and goal kicks
//      (runners and markers in the box, zonal men, a short option, a wall 9.15 m back with the referee's spray line,
//      men left up for the counter, the other team outside the box at goal kicks and 2 m from a throw), the ball is
//      dead until it is played, and players keep their jobs while the ball is in the air.
//  (2) Aim your set pieces like EA FC: W/A/S/D moves a target, R (or Space) puts a cross or long ball on it, Q drives
//      it in low, E plays it (or throws it) to the ringed teammate, and Space shoots a direct free kick (hold for
//      power: enough to get over the wall, not so much it flies over the bar). No green zones anywhere.
//  (3) FC-style penalties: hold W/S to aim, hold Space for power and let go. In goal you dive with W or S, and a keeper
//      who goes before the run-up gets read by good takers. Career: you take it only if you are the man for it.
//  (4) A drawn cup match goes to a penalty shootout you play kick by kick.
// It wraps existing functions and leaves the originals alone. Load it after sc-drill.js.
{const add=[['Set pieces','sp2','Real set pieces','Players take up proper positions for corners, free kicks, throw-ins and goal kicks: runners and markers in the box, a wall 9.15 m back, a short option, men left up for the counter. Nobody can tackle the taker before he plays it. Off: the old quick restarts.'],
 ['Set pieces','spaim','Aim your set pieces','Take your own corners, free kicks, throw-ins and goal kicks like EA FC: W/A/S/D moves a target, R or Space crosses to it, Q drives it in low, E passes or throws to the ringed teammate, and Space shoots a direct free kick (hold for power). In career mode only the ones your player takes. Off: the CPU takes them for you.'],
 ['Set pieces','pen2','FC-style penalties','Hold W or S to aim and hold Space for power, no green zone: too much power flies over. In goal, wait for the run-up and dive with W or S. Off: the old green-zone penalty.'],
 ['Set pieces','shoot2','Play cup shootouts','A drawn cup match goes to a penalty shootout you play kick by kick, instead of a result worked out for you.']];
 add.forEach(a=>{if(!HFEATS.some(f=>f[1]==a[1]))HFEATS.push(a)})}
try{if(typeof FCATS!='undefined'&&!FCATS.some(c=>c[0]=='set')){const i=FCATS.findIndex(c=>c[0]=='rules');FCATS.splice(i<0?FCATS.length:i+1,0,['set','Set pieces','sp2 spaim pen2 shoot2'])}if(typeof FCOF!='undefined')FCOF['Set pieces']='set'}catch(e){}
const SP_PT=.9,PEN_PT=.9;          // seconds of holding Space for a full-power free kick or penalty
const spOn=()=>feat('sp2')&&G&&!G.drill&&!G.tut;
const spCar=()=>typeof CAREER=='function'&&CAREER();
const spMe=()=>spCar()&&typeof myEnt=='function'?myEnt():null;
const spAer=e=>(e.p.sk.hd||50)+(e.p.sk.str||50)*.35+((e.p.ht||180)-180)*.7;
function spTake(list,score){if(!list.length)return null;let b=list[0],bs=-1e9;list.forEach(e=>{const v=score(e);if(v>bs){bs=v;b=e}});list.splice(list.indexOf(b),1);return b}
// does the person at the keyboard take this one? (manager: all of your team's; career: only when it is your player)
function spUserTakes(e){if(!G||G.auto||!e||e.t!==0||!feat('spaim'))return false;return spCar()?e===spMe():true}
function spMaxThrow(e){const s=e.p.sk.str||60;return 15+s*.09+(s>78?5:0)}
// ---------- who takes it ----------
function spTaker(kind,k,x,y){if(kind=='gk')return gkOf(k)||onT(k).find(e=>!e.off)||null;
 const T=onT(k).filter(e=>!e.off&&e.pos!='GK'),me=spMe(),gx=goalX(G.dir[k]),dG=Math.hypot(gx-x,34-y);let best=null,bs=-1e9;
 T.forEach(e=>{const sk=e.p.sk,near=Math.hypot(e.x-x,e.y-y);let v;
  if(kind=='throw')v=-near+(e.pos=='FB'?6:e.pos=='WG'?3:0);
  else if(kind=='corner')v=sk.crs+(e.pos=='WG'||e.pos=='FB'||e.pos=='CM'?6:0)-(e.pos=='CB'?25:0)-(e.pos=='ST'?8:0)-near*.15;
  else{v=dG<33?sk.lng*.6+sk.crs*.25+sk.fin*.15:dG<45?sk.crs*.7+sk.lpa*.3:sk.lpa*.6+sk.shp*.4;v-=near*(dG<45?.12:.6)}
  // career: the manager trusts you with them once you have earned it
  if(e===me&&R.car){const tr=R.car.trust||0;v+=kind=='throw'?3:tr>=60?8:tr>=45?3:-4}
  if(v>bs){bs=v;best=e}});return best}
// ---------- where everyone stands ----------
function spPlan(sp){const {kind,k,x,y}=sp,o=opp(k),s=G.dir[k],gx=goalX(s),own=goalX(-s),pos=sp.pos,role=sp.role,me=spMe();pos.clear();role.clear();
 sp.wall=[];sp.wallC=null;sp.box=[];sp.short=null;sp.edge=null;sp.direct=0;sp.cross=0;sp.npY=null;
 const put=(e,p,r,m)=>{if(!e||!p)return;pos.set(e,[clamp(p[0],.6,PL-.6),clamp(p[1],.6,PW-.6)]);if(r)role.set(e,{r,m:m||null})};
 const pt=(d,yy)=>[gx-s*d,yy],home=e=>{if(e&&!pos.has(e))put(e,homeSpot(e))};
 const A=onT(k).filter(e=>!e.off&&e!==sp.e&&e.pos!='GK'),Dd=onT(o).filter(e=>!e.off&&e.pos!='GK'),gkA=gkOf(k),gkD=gkOf(o);
 const upMan=dp=>{if(dp.length<9)return;put(spTake(dp,b=>(b.pos=='ST'?30:b.pos=='WG'?15:0)+b.p.sk.spd-spAer(b)*.3),[gx-s*47,34+(rnd()-.5)*12],'up')};
 if(kind=='corner'){const side=y<34?-1:1,iy=-side;pos.set(sp.e,[x+s*.55,y+side*.55]);
  const pool=A.slice(),nBox=clamp(pool.length-3,2,5),spots=[[5.6,side*2.3],[6.3,-side*3.3],[8.6,side*.4],[11,-side*1.8],[12.2,side*4.6]];
  // your player goes up for it unless he is a full back
  if(me&&pool.includes(me)&&me.pos!='FB'){pool.splice(pool.indexOf(me),1);sp.box.push(me)}
  while(sp.box.length<nBox&&pool.length)sp.box.push(spTake(pool,a=>spAer(a)+(a.pos=='CB'?9:a.pos=='ST'?7:0)));
  sp.box.sort((a,c)=>spAer(c)-spAer(a)).forEach((e,i)=>put(e,pt(spots[i][0]+(rnd()-.5)*.8,34+spots[i][1]+(rnd()-.5)*.8),'box'));
  if(pool.length>=3){sp.short=spTake(pool,a=>a.p.sk.shp+(a.pos=='WG'||a.pos=='CM'||a.pos=='FB'?8:0));put(sp.short,[gx-s*6.5,y+iy*5.5],'short')}
  if(pool.length>=3){sp.edge=spTake(pool,a=>a.p.sk.lng+(a.pos=='CM'?6:0));put(sp.edge,pt(19,34-side*3),'edge')}
  pool.forEach((e,j)=>put(e,[52.5-s*(3+j*6),34+(j%2?-9:9)],'back'));if(gkA)put(gkA,[own+s*15,34]);
  const dp=Dd.slice();upMan(dp);
  sp.box.forEach(a=>{const d=spTake(dp,b=>spAer(b)+b.p.sk.mrk*.4+(b.pos=='CB'?10:0));if(!d)return;const p=pos.get(a),ux=gx-p[0],uy=34-p[1],l=Math.hypot(ux,uy)||1;put(d,[p[0]+ux/l*.9,p[1]+uy/l*.9],'mark',a)});
  if(dp.length)put(spTake(dp,b=>-spAer(b)+(b.pos=='FB'?8:0)),pt(.7,34+side*(GW/2-.35)),'zone');
  if(sp.short&&dp.length){const d=spTake(dp,b=>b.p.sk.spd+(b.pos=='WG'||b.pos=='FB'?8:0)),p=pos.get(sp.short),ux=p[0]-x,uy=p[1]-y,l=Math.hypot(ux,uy)||1;put(d,[x+ux/l*9.8,y+uy/l*9.8],'mark',sp.short)}
  [[5.4,side*1.5],[5.4,-side*2.6]].forEach(z=>{if(dp.length)put(spTake(dp,spAer),pt(z[0],34+z[1]),'zone')});
  if(sp.edge&&dp.length){const d=spTake(dp,b=>b.p.sk.tkl),p=pos.get(sp.edge);put(d,[p[0]+s*1.3,p[1]],'mark',sp.edge)}
  dp.forEach(d=>put(d,pt(9+rnd()*7,34+(rnd()-.5)*20),'zone'));if(gkD)put(gkD,pt(.6,34-side*.5),'gk')}
 else if(kind=='fk'){const dx=Math.abs(gx-x),dG=Math.hypot(gx-x,34-y),side=Math.abs(y-34)<1?(rnd()<.5?-1:1):y<34?-1:1;
  sp.direct=dG<33&&dx>11&&Math.abs(y-34)<dx*1.1+4?1:0;sp.cross=!sp.direct&&dx<44?1:0;
  {const ux=gx-x,uy=34-y,l=Math.hypot(ux,uy)||1;pos.set(sp.e,[x-ux/l*1.5,y-uy/l*1.5])}
  if(sp.direct||sp.cross){const L=sp.direct?clamp(dx-10.5,8.5,14):clamp(dx-11,9,17),pool=A.slice(),dp=Dd.slice();sp.line=L;upMan(dp);
   // the wall, lined up on the near-post half of the goal
   let nW=sp.direct?(dG<19?5:dG<23?4:dG<27?3:2):(dG<36?2:dG<40?1:0);nW=Math.min(nW,Math.max(0,dp.length-4));
   if(nW){const np=side<0?GY0:GY1,ay=sp.direct?34+(np-34)*.5:34,ux=gx-x,uy=ay-y,l=Math.hypot(ux,uy)||1,wx=x+ux/l*9.15,wy=y+uy/l*9.15,px=-uy/l,py=ux/l;sp.npY=np;
    for(let i=0;i<nW;i++){const d=spTake(dp,b=>((b.p.ht||180)-180)+(b.pos=='CB'?-30:b.pos=='FB'?-8:0)+rnd()*4);if(d)sp.wall.push(d)}
    sp.wall.forEach((d,i)=>{const of=(i-(sp.wall.length-1)/2)*.62;put(d,[wx+px*of,wy+py*of],'wall')});
    sp.wallC={x:wx,y:wy,px,py,ux:ux/l,uy:uy/l,half:(sp.wall.length-1)/2*.62+.42}}
   // runners level with the last defender (onside), markers goal-side of them
   const nR=clamp(pool.length-4,1,sp.direct?3:5);if(me&&pool.includes(me)){pool.splice(pool.indexOf(me),1);sp.box.push(me)}
   while(sp.box.length<nR&&pool.length)sp.box.push(spTake(pool,a=>spAer(a)+(a.pos=='CB'?8:a.pos=='ST'?7:0)));
   sp.box.forEach((e,i)=>{const yy=sp.direct?34-side*(1.5+i*3.4):34+(i-(sp.box.length-1)/2)*4.2-side*2;put(e,pt(L+.5,yy),'box')});
   if(pool.length){const ux=gx-x,uy=34-y,l=Math.hypot(ux,uy)||1;sp.short=spTake(pool,a=>a.p.sk.shp+a.p.sk.lng*.4);
    if(sp.direct){const a1=[x-uy/l*1.6,y+ux/l*1.6],a2=[x+uy/l*1.6,y-ux/l*1.6];put(sp.short,Math.abs(a1[1]-34)<Math.abs(a2[1]-34)?a1:a2,'short')}
    else put(sp.short,[x-s*5,y+(34-y)/(Math.abs(34-y)||1)*6],'short')}
   if(!sp.direct&&pool.length){sp.edge=spTake(pool,a=>a.p.sk.lng);put(sp.edge,pt(Math.min(dx-3,L+9),34+side*4),'edge')}
   pool.forEach((e,j)=>put(e,j<2?[52.5-s*(2+j*6),34+(j?-10:10)]:homeSpot(e),'back'));if(gkA)put(gkA,[own+s*14,34]);
   sp.box.forEach(a=>{const d=spTake(dp,b=>spAer(b)+b.p.sk.mrk*.4+(b.pos=='CB'?10:0));if(!d)return;const p=pos.get(a);put(d,[p[0]+s*1,p[1]+(34-p[1])*.06],'mark',a)});
   if(dp.length)put(spTake(dp,spAer),pt(6,34-side*1.5),'zone');
   if(sp.edge&&dp.length){const d=spTake(dp,b=>b.p.sk.tkl),p=pos.get(sp.edge);put(d,[p[0]+s*1.3,p[1]],'mark',sp.edge)}
   dp.forEach((d,j)=>put(d,pt(Math.max(L-1,6),34+side*(3+j*3)),'zone'));
   if(gkD)put(gkD,pt(.5,sp.npY?34+(34-sp.npY)*.15:34),'gk')}
  else{A.forEach(home);Dd.forEach(home)}}
 else if(kind=='throw'){const iy=y<34?1:-1,ly=y<34?0:PW;pos.set(sp.e,[x,ly-iy*.35]);
  const pool=A.slice().sort((a,c)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(c.x-x,c.y-y)),opts=[[s*8.5,3],[-s*6,5.5],[s*2.5,11.5]],O=[];
  if(me&&pool.includes(me)&&Math.hypot(me.x-x,me.y-y)<28){pool.splice(pool.indexOf(me),1);pool.unshift(me)}
  pool.slice(0,3).forEach((e,i)=>{put(e,[clamp(x+opts[i][0],3,PL-3),ly+iy*opts[i][1]],'opt');O.push(e)});A.forEach(home);
  const dp=Dd.slice();O.forEach(a=>{const p=pos.get(a),d=spTake(dp,b=>-Math.hypot(b.x-p[0],b.y-p[1]));if(d)put(d,[p[0]+s*1.3,p[1]+iy*.6],'mark',a)});dp.forEach(home)}
 else if(kind=='gk'){pos.set(sp.e,[x-s*1.3,y]);
  A.forEach(e=>{if(e.pos=='CB'){const up=e.hy<.5?-1:1;put(e,[own+s*13,34+up*(9+Math.abs(e.hy-.5)*20)],'opt')}else if(e.pos=='FB')put(e,[own+s*27,e.hy<.5?4:PW-4],'opt');else home(e)});Dd.forEach(home)}
 G.ent.forEach(e=>{if(!e.off&&!pos.has(e))put(e,homeSpot(e))})}
// the laws: the other team 9.15 m from a corner or free kick (2 m from a throw), and out of the box for a goal kick or
// a free kick in a team's own box
function spRules(sp){const o=opp(sp.k),s=G.dir[sp.k],own=goalX(-s),need=sp.kind=='throw'?2:sp.kind=='gk'?0:9.15,
  inOwnBox=sp.kind=='gk'||sp.kind=='fk'&&Math.abs(sp.x-own)<16.5&&Math.abs(sp.y-34)<20.16;
 G.ent.forEach(e=>{if(e.off||e.t!==o)return;
  if(need){const dx=e.x-sp.x,dy=e.y-sp.y,d=Math.hypot(dx,dy);if(d<need-.05){if(d<.01){e.x=sp.x+s*need;e.y=sp.y}else{e.x=sp.x+dx/d*need;e.y=sp.y+dy/d*need}}}
  if(inOwnBox&&Math.abs(e.x-own)<17&&Math.abs(e.y-34)<20.7)e.x=own+s*17.2;
  e.x=clamp(e.x,-1,PL+1);e.y=clamp(e.y,-1,PW+1)})}
function spFace(sp){const b=G.b,e=sp.e;G.ent.forEach(x=>{if(x.off||x===e)return;if(Math.hypot(x.vx,x.vy)<.8)x.fa=Math.atan2(b.y-x.y,b.x-x.x)});
 if(e){const a=sp.user&&sp.aim?sp.aim:{x:goalX(G.dir[sp.k])-G.dir[sp.k]*10,y:34};e.fa=Math.atan2(a.y-sp.y,a.x-sp.x)}}
// the ball sits still on the spot, or in the taker's hands for a throw-in
function spBall(sp){const b=G.b,e=sp.e;b.own=null;b.vx=b.vy=b.vz=0;b.shot=null;b.kind=null;b.to=null;b.g=0;b.fkBlk=null;
 if(sp.kind=='throw'&&e&&sp.placed){b.x=e.x;b.y=e.y;b.z=2.05;e.act={k:'head',t:0}}else{b.x=sp.x;b.y=sp.y;b.z=0}}
// ---------- a restart starts here ----------
function spSetup(kind,k,x,y){const sp={kind,k,x,y,e:null,t:0,pre:G.auto?.06:.42,placed:0,user:false,aim:null,mate:null,hold:null,call:0,
  wall:[],box:[],pos:new Map(),role:new Map()};
 G.sp=sp;G.dead={t:1e9,fn:()=>{},sp:1};G.b.own=null;G.meter=null}
function spPlace(sp){sp.placed=1;
 // the usual moment for the CPU to make a substitution
 try{cpuSubs(1);if(G.auto)cpuSubs(0)}catch(e){}
 sp.e=spTaker(sp.kind,sp.k,sp.x,sp.y);if(!sp.e)return spAbort(sp);sp.e.set=null;sp.user=spUserTakes(sp.e);
 spPlan(sp);
 sp.pos.forEach((p,e)=>{if(e===sp.e){e.x=p[0];e.y=p[1]}else{let ox=e.x-p[0],oy=e.y-p[1];const l=Math.hypot(ox,oy);if(l>2.5){ox*=2.5/l;oy*=2.5/l}e.x=p[0]+ox;e.y=p[1]+oy}
  e.vx=e.vy=0;e.stun=0;e.act=null;e.run=0;e.dive=null;e.rush=0;e.jk=0;e.spr=false;e.callRun=0;e.give2=0});
 spRules(sp);
 if(sp.user){G.ctl=sp.e;spAimInit(sp)}else if(spCar()){if(!G.auto)G.ctl=spMe()}else if(!G.auto&&sp.k===1)spSwitch(sp,true);
 spFace(sp);spBall(sp);
 let w={corner:1.7,fk:1.5,throw:.75,gk:1.1}[sp.kind]+rnd()*.6;if(sp.direct)w+=.6;
 if(feat('late')&&G.half==2&&clkMin()>80&&G.sc[sp.k]>G.sc[opp(sp.k)]&&(sp.k===1||G.auto))w+=1.4;
 sp.cpu=sp.pre+w;sp.ready=sp.pre+.35}
// something went wrong (no one to take it): fall back to a plain restart
function spAbort(sp){G.sp=null;G.dead={t:.5,fn:()=>{const e=onT(sp.k).find(x=>!x.off);if(e){G.phase='live';give(e)}}}}
// defending a set piece in manager mode: control a man in the box (Q or Tab switches)
function spSwitch(sp,first){const s=G.dir[sp.k],gx=goalX(s),box=sp.kind=='corner'||sp.direct||sp.cross,cx=box?gx-s*9:sp.x,cy=box?34:sp.y;
 const T=onT(0).filter(e=>!e.off&&e.pos!='GK'&&!sp.wall.includes(e)).sort((a,c)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(c.x-cx,c.y-cy));if(!T.length)return;
 if(first){let m=null;sp.role.forEach((r,e)=>{if(!m&&e.t===0&&r.r=='mark'&&r.m===sp.box[0])m=e});G.ctl=m||T[0];return}
 const i=T.indexOf(G.ctl);G.ctl=T[(i+1)%T.length]}
// ---------- aiming (when you take it) ----------
function spMate(sp){const a=sp.aim;if(!a)return null;let best=null,bd=1e9;onT(sp.k).forEach(r=>{if(r.off||r===sp.e||r.pos=='GK'&&sp.kind!='throw')return;const d=Math.hypot(r.x-a.x,r.y-a.y);if(d<bd){bd=d;best=r}});return best}
function spClamp(sp){const a=sp.aim,e=sp.e;a.x=clamp(a.x,.5,PL-.5);a.y=clamp(a.y,.5,PW-.5);
 if(sp.kind=='throw'){const m=spMaxThrow(e),dx=a.x-sp.x,dy=a.y-sp.y,d=Math.hypot(dx,dy);if(d>m){a.x=sp.x+dx/d*m;a.y=sp.y+dy/d*m}a.y=sp.y<34?Math.max(a.y,1.5):Math.min(a.y,PW-1.5)}}
function spAimInit(sp){const s=G.dir[sp.k],gx=goalX(s);let a;
 if(sp.kind=='corner'||sp.kind=='fk'&&sp.cross){const t=sp.box[0],p=t?sp.pos.get(t):null;a=p?{x:p[0]+s*(sp.kind=='fk'?3.5:.4),y:p[1]}:{x:gx-s*9,y:34}}
 else if(sp.kind=='fk'&&sp.direct)a={x:gx,y:34};
 else{const r=spCpuTarget(sp);a=r?{x:sp.pos.get(r)?sp.pos.get(r)[0]:r.x,y:sp.pos.get(r)?sp.pos.get(r)[1]:r.y}:{x:sp.x+s*15,y:sp.y}}
 sp.aim=a;spClamp(sp);sp.mate=spMate(sp)}
const spCanShoot=sp=>sp.kind=='fk'&&Math.hypot(goalX(G.dir[sp.k])-sp.x,34-sp.y)<36;
// ---------- the CPU's choices ----------
function spCpuTarget(sp){const e=sp.e,k=sp.k,s=G.dir[k],iq=IQ(k),O=onT(opp(k)).filter(o=>!o.off),lim=sp.kind=='throw'?spMaxThrow(e):sp.kind=='gk'?75:62;let best=null,bs=-1e9;
 onT(k).forEach(r=>{if(r.off||r===e||r.pos=='GK')return;const d=Math.hypot(r.x-e.x,r.y-e.y);if(d<4||d>lim)return;const open=O.length?Math.min(...O.map(o=>dist(o,r))):9,prog=(r.x-e.x)*s;
  let sc=Math.min(open,9)*.5+prog*.04-laneRisk(e,r)*(sp.kind=='throw'?1:2)*iq+(rnd()-.5)*(1.4-iq);
  if(sp.kind=='gk'){if(r.pos=='CB'&&open>7)sc+=2-tacMod(k).direct*2;if(r.pos=='ST'||r.pos=='WG')sc+=1+tacMod(k).direct*2}if(sc>bs){bs=sc;best=r}});return best}
function spCPUTake(sp){const e=sp.e,k=sp.k,s=G.dir[k],gx=goalX(s),iq=IQ(k),me=spMe();
 // career: you called for it
 const call=sp.call&&me&&me.t===k&&!me.off&&rnd()<.55+(((R.car&&R.car.trust)||50)-50)/150?me:null;
 if(sp.kind=='corner'){if(call)return spDo(sp,Math.hypot(call.x-e.x,call.y-e.y)<14?{t:'feet',r:call}:{t:'loft',x:call.x+s*.5,y:call.y,r:call});
  if(sp.short&&rnd()<.12)return spDo(sp,{t:'feet',r:sp.short});
  const B2=sp.box.slice().sort((a,c)=>spAer(c)-spAer(a)),t=B2.length?(rnd()<.55+iq*.3?B2[0]:pick(B2)):null;
  return spDo(sp,{t:rnd()<.15?'driven':'loft',x:t?t.x+s*.6:gx-s*8,y:t?t.y:34,r:t})}
 if(sp.kind=='fk'&&(sp.direct||sp.cross)){
  if(sp.direct&&!call){const sk=e.p.sk,fk=sk.lng*.55+sk.crs*.25+sk.fin*.2,dG=Math.hypot(gx-sp.x,34-sp.y),pS=clamp(1.45-dG/26,.1,.92)*(.55+fk/220);
   if(rnd()<pS){const np=sp.npY||(sp.y<34?GY0:GY1),near=sp.wall.length>=2&&rnd()<.55,ay=near?np+(np<34?.5:-.5):(68-np)+(np<34?-.55:.55);
    return spDo(sp,{t:'shot',ay,pw:clamp((near?.75:.52)+gauss()*.05*(1.3-iq),.3,.95)})}}
  const t=call||(sp.box.length?(rnd()<.5+iq*.3?sp.box.slice().sort((a,c)=>spAer(c)-spAer(a))[0]:pick(sp.box)):null);
  if(t){const L=sp.line||10;return spDo(sp,{t:'loft',x:t.x+s*Math.min(L*.45,6),y:t.y+(34-t.y)*.15,r:t})}}
 // throws, goal kicks and free kicks further out
 let r=call&&Math.hypot(call.x-e.x,call.y-e.y)<(sp.kind=='throw'?spMaxThrow(e):60)?call:spCpuTarget(sp);
 if(!r)r=onT(k).filter(x=>!x.off&&x!==e&&x.pos!='GK').sort((a,c)=>(c.x-a.x)*s)[0];
 if(!r)return spDo(sp,{t:'loft',x:sp.x+s*30,y:34,r:null});
 if(sp.kind=='throw')return spDo(sp,{t:'feet',r});
 const d=Math.hypot(r.x-e.x,r.y-e.y);if(d>32||sp.kind=='gk'&&(r.pos=='ST'||r.pos=='WG'||r.pos=='CM'))return spDo(sp,{t:'loft',x:r.x+s*3,y:r.y,r});
 return spDo(sp,{t:'feet',r})}
// ---------- taking it ----------
function spNear(k,x,y,not){let b=null,bd=1e9;onT(k).forEach(r=>{if(r.off||r===not||r.pos=='GK')return;const d=Math.hypot(r.x-x,r.y-y);if(d<bd){bd=d;b=r}});return b}
// a goalkeeper strikes the ball with his kicking rating
function spKicker(e,fn){if(e.pos!='GK')return fn();const k=e.p.sk,a=k.lpa,b=k.shp,kc=k.kic||60;k.lpa=Math.max(a,kc);k.shp=Math.max(b,kc*.9);try{return fn()}finally{k.lpa=a;k.shp=b}}
function spThrow(sp,e,tx,ty,r,long){const b=G.b,iy=sp.y<34?1:-1,m=spMaxThrow(e),x0=e.x,y0=sp.y<34?.06:PW-.06;let d=Math.hypot(tx-x0,ty-y0);
 if(d>m){tx=x0+(tx-x0)*m/d;ty=y0+(ty-y0)*m/d;d=m}const acc=(e.p.sk.shp||60)*.5+(e.p.sk.str||60)*.2+(e.p.sk.lpa||60)*.3,err=(1.2-acc/100)*d*(long?.07:.045);
 tx=clamp(tx+gauss()*err,.5,PL-.5);ty=clamp(ty+gauss()*err,.5,PW-.5);if(iy>0)ty=Math.max(ty,.8);else ty=Math.min(ty,PW-.8);d=Math.hypot(tx-x0,ty-y0);
 const T=clamp(d/(long?16:12),.35,1.6),zt=r&&!long?.8:.3;Object.assign(b,{own:null,x:x0,y:y0,z:2,t:0,lt:e,from:e,to:r||null,kind:'throw',pc:e,offside:null,land:{x:tx,y:ty,T}});
 b.vx=(tx-x0)/T;b.vy=(ty-y0)/T;b.vz=(zt-2+4.9*T*T)/T;bx(e,'pas');e.act={k:'head',t:0};G.ev.push('kick')}
// the free kick shot: aim across the goal, power decides how high (over the wall, under the bar)
function spShoot(sp,e,ay,pw){const k=e.t,s=G.dir[k],gx=goalX(s),gk=gkOf(opp(k)),b=G.b,x=sp.x,y=sp.y,sk=e.p.sk,fk=(sk.lng||50)*.55+(sk.crs||50)*.25+(sk.fin||50)*.2;
 ay=clamp(ay,GY0-2.5,GY1+2.5);const D0=Math.hypot(gx-x,ay-y);
 const sig=(1.34-fk/100)*(.6+D0/26)*(1+Math.max(0,pw-.84)*3)*(feat('fatigue')?1.12-(G.st[e.p.id]||100)/800:1);
 let ty=ay+gauss()*sig*.8,tz=clamp(.1+pw*2.75+gauss()*sig*.3,.05,5.5);
 const D=Math.hypot(gx-x,ty-y),ux=(gx-x)/D,uy=(ty-y)/D,v=16+pw*12+(sk.lng||50)*.03,T=D/v,wc=sp.wallC;
 // the wall: where the ball goes past it, and how high
 let blk=null,tw=0,zw=0,off=99;
 if(wc&&sp.wall.length){const cs=ux*wc.ux+uy*wc.uy;if(cs>.2){const dW=Math.hypot(wc.x-x,wc.y-y)/cs,px=x+ux*dW,py=y+uy*dW;tw=dW/v;off=(px-wc.x)*wc.px+(py-wc.y)*wc.py;zw=clamp(.32+pw*2.75+gauss()*.13,.05,6);
   if(Math.abs(off)<wc.half&&zw<2.12+rnd()*.12)blk=sp.wall.slice().sort((a,c)=>Math.hypot(a.x-px,a.y-py)-Math.hypot(c.x-px,c.y-py))[0]}}
 let on=!blk&&ty>GY0+.12&&ty<GY1-.12&&tz<GH-.11;
 if(!blk&&!on&&Math.abs(ty-34)<GW/2+.15&&tz<GH+.15){if(tz>=GH-.11)tz=GH+.25;else ty=ty<34?GY0-.35:GY1+.35}
 // the keeper: the further from him (and the harder) it is, the less likely he gets there
 let goal=false;if(on){if(!gk)goal=true;else{const dy=Math.abs(ty-gk.y),ps=clamp(1.74-.35*dy+((gk.p.sk.div||60)-70)/250-Math.max(0,v-26)*.02,.08,.95);goal=rnd()>ps}}
 Object.assign(b,{own:null,lt:e,from:e,to:null,t:0,z:.12,pc:null,offside:null,kind:'shot',g:0,fkBlk:null,land:null});b.vx=ux*v;b.vy=uy*v;
 if(blk){const zb=Math.min(zw,1.9);b.vz=(zb-.12+4.9*tw*tw)/Math.max(.05,tw);b.fkBlk={t:tw,e:blk};b.shot={e,goal:false,onT:false,T,gk,fk:1}}
 else{let vz=(tz-.12+4.9*T*T)/T;
  // a dipping free kick: up over the wall, down under the bar
  if(wc&&sp.wall.length&&tw>0&&tw<T*.9&&Math.abs(off)<wc.half+.6){const zt=tz-.12,zww=Math.max(zw,2.25)-.12,g=2*(zww/tw-zt/T)/(T-tw);if(g>9.8&&g<60){vz=zww/tw+g/2*tw;b.g=g}}
  b.vz=vz;b.shot={e,goal,onT:on,T,gk,fk:1}}
 bx(e,'sh');if(on)bx(e,'sot');try{const xg=clamp(.11-D0*.0025,.02,.09);(G.shots=G.shots||[]).push({k,x:s>0?x:PL-x,y:s>0?y:PW-y,xg,S:b.shot,m:Math.floor(clkMin()),n:e.p.ln});G.xg=G.xg||[0,0];G.xg[k]+=xg}catch(x){}
 if(gk)gk.dive=on&&!goal?{ty,T,t:0}:goal&&rnd()<.75?{ty:gk.y+Math.sign(ty-gk.y)*Math.min(2.6,Math.abs(ty-gk.y)),T,t:0}:null;
 sp.wall.forEach(w=>{w.act={k:'head',t:0}});e.act={k:'shoot',t:0};G.ev.push('shot')}
// a = {t:'feet'|'loft'|'driven'|'shot', r (teammate), x,y (target), ay,pw (shot)}
function spDo(sp,a){const e=sp.e,k=sp.k,b=G.b,s=G.dir[k],gx=goalX(s);if(!e||e.off||G.sp!==sp)return;
 G.sp=null;G.dead=null;G.phase='live';G.lastTeam=k;e.set=null;sp.hold=null;
 const post={t:3.2,t0:3.2,k,kind:sp.kind,roles:new Map(),pos:sp.pos,land:null};
 if(sp.kind=='throw'){if(a.t=='feet'&&a.r)spThrow(sp,e,a.r.x+(a.r.vx||0)*.3,a.r.y+(a.r.vy||0)*.3,a.r,false);else spThrow(sp,e,a.x,a.y,a.r||spNear(k,a.x,a.y,e),a.t=='loft')}
 else{give(e);b.x=sp.x;b.y=sp.y;b.z=0;const ex=e.x,ey=e.y;e.x=sp.x;e.y=sp.y;
  try{if(a.t=='shot'){spShoot(sp,e,a.ay,a.pw);sp.wall.forEach(w=>post.roles.set(w,{r:'wall'}))}
   else if(a.t=='feet'&&a.r){spKicker(e,()=>passTo(e,a.r,.3,null))}
   else{const fake={x:a.x,y:a.y,vx:0,vy:0,t:k},inBox=Math.abs(gx-a.x)<18&&Math.abs(a.y-34)<22,kind=inBox&&sp.kind!='gk'?'cross':'long';
    spKicker(e,()=>passTo(e,fake,0,kind));
    if(!b.own&&b.from===e){b.to=a.r&&!a.r.off?a.r:spNear(k,a.x,a.y,e);if(b.to&&Math.hypot(b.to.x-a.x,b.to.y-a.y)>8)b.to=null;
     if(a.t=='driven'){const L=b.land,sp0=Math.hypot(b.vx,b.vy),f=Math.min(1.45,32/Math.max(1,sp0));if(L&&b.vz>0){const T=L.T/f,zt=kind=='cross'?.95:.4;b.vx*=f;b.vy*=f;b.vz=(zt-b.z+4.9*T*T)/T;L.T=T}else if(sp0>0){b.vx*=Math.min(1.3,f);b.vy*=Math.min(1.3,f);b.vz=1.6}}
     post.land=b.land?{x:b.land.x,y:b.land.y}:{x:a.x,y:a.y};if(inBox)sp.role.forEach((r,x)=>{if(r.r=='box'||r.r=='mark'||r.r=='zone')post.roles.set(x,r)})}}}
  finally{e.x=ex;e.y=ey}
  // no offside straight from a corner, goal kick or throw-in; a free kick follows the normal rule
  if(sp.kind!='fk'||a.t=='shot')b.offside=null;else{const r=b.to;b.offside=r&&r.t===k&&feat('offside')&&isOff(r)?{r,x:r.x,y:r.y}:null}}
 if(sp.kind=='throw'&&b.land)post.land={x:b.land.x,y:b.land.y};
 G.spPost=post.roles.size?post:null;e.cd.dec=.4;
 // who you control now
 if(spCar()){if(!G.auto)G.ctl=spMe()}else if(!G.auto&&k===0&&a.t!='shot'){const r=b.to;if(r&&r.t===0)G.ctl=r;else if(post.land){const n=spNear(0,post.land.x,post.land.y,null);if(n)G.ctl=n}}}
// ---------- the step while a set piece is being set up ----------
function spStep(dt){const sp=G.sp;if(G.phase!='dead'){G.sp=null;return}G.msgT-=dt;if(G.hype>0)G.hype-=dt;if(G.press2>0)G.press2-=dt;if(G.callT>0)G.callT-=dt;sp.t+=dt;
 if(!sp.placed){moveAll(dt,true);if(sp.t>=sp.pre)spPlace(sp);return}
 if(!sp.e||!G.ent.includes(sp.e)||sp.e.off){sp.placed=0;sp.t=sp.pre;return}   // the taker was substituted: set it up again
 const me=spCar()?spMe():null;
 G.ent.forEach(e=>{if(e.off)return;e.tx=e.ty=0;for(const c in e.cd)if(c!='dec'&&typeof e.cd[c]=='number')e.cd[c]-=dt;if(e.stun>0)e.stun-=dt;
  if(e===sp.e){e.vx*=.5;e.vy*=.5;return}
  // you can move your man (manager: the one you control when they have it; career: your player when it is not yours to take)
  if(!G.auto&&e===G.ctl&&!sp.user&&(spCar()?e===me:sp.k===1)){const mv=moveVec();if(mv){const v=topSpd(e)*.8;e.tx=mv[0]*v;e.ty=mv[1]*v;sp.pos.set(e,[e.x,e.y]);return}}
  const p=sp.pos.get(e);if(p)seek(e,p[0],p[1],.55);else{const h=homeSpot(e);seek(e,h[0],h[1],.5)}});
 moveAll(dt);spRules(sp);if(sp.e){sp.e.x=sp.pos.get(sp.e)?sp.pos.get(sp.e)[0]:sp.e.x;sp.e.y=sp.pos.get(sp.e)?sp.pos.get(sp.e)[1]:sp.e.y}
 if(sp.user){const mv=moveVec();if(mv&&sp.aim){const gx=goalX(G.dir[sp.k]),fine=sp.kind=='fk'&&sp.direct&&Math.abs(sp.aim.x-gx)<3,V=fine?7:sp.kind=='throw'?11:16;sp.aim.x+=mv[0]*V*dt;sp.aim.y+=mv[1]*V*dt;spClamp(sp);sp.mate=spMate(sp)}
  if(sp.hold){sp.hold.t+=dt;if(sp.hold.t>=SP_PT+.15)spUser(sp,'shot')}}
 spFace(sp);if(G.sp===sp)spBall(sp);
 if(!sp.user&&G.sp===sp&&sp.t>=sp.cpu)spCPUTake(sp)}
function spUser(sp,how){if(!sp||!sp.user||!sp.placed||sp.t<sp.ready)return;const a=sp.aim;
 if(how=='shot'){const pw=Math.min(1,(sp.hold?sp.hold.t:0)/SP_PT);sp.hold=null;return spDo(sp,{t:'shot',ay:a.y,pw:Math.max(.15,pw)})}
 if(how=='feet'){if(sp.mate)spDo(sp,{t:'feet',r:sp.mate});return}
 spDo(sp,{t:how,x:a.x,y:a.y,r:sp.mate&&Math.hypot(sp.mate.x-a.x,sp.mate.y-a.y)<6?sp.mate:null})}
function spKey(code,down){const sp=G.sp;if(!sp.placed)return;
 if(sp.user){if(sp.t<sp.ready)return;
  if(code=='Space'&&spCanShoot(sp)){if(down&&!sp.hold)sp.hold={t:0};else if(!down&&sp.hold)spUser(sp,'shot');return}
  if(!down)return;if(code=='KeyE')spUser(sp,'feet');else if(code=='KeyR'||code=='Space')spUser(sp,'loft');else if(code=='KeyQ')spUser(sp,'driven');return}
 if(!down||G.auto)return;
 if(code=='KeyQ'||code=='Tab'){if(spCar()){const me=spMe();if(sp.k===0&&me&&sp.e!==me&&!sp.call){sp.call=1;say('Here! Pass it!',.9)}}else if(sp.k===1)spSwitch(sp,false)}}
// ---------- after it is played: players keep their jobs while the ball is in the air ----------
{const _ta=teamAI;teamAI=function(e,dt){try{const pp=G&&G.spPost;if(pp&&G.phase=='live'&&e.pos!='GK'){const b=G.b;if(b.own||pp.t<=0)G.spPost=null;else{const r=pp.roles.get(e),gone=pp.t0-pp.t;
   if(r&&b.to!==e&&!(e===G.ctl&&!G.auto&&G.ctlInput)){const L=pp.land;
    if(r.r=='wall'){if(gone<.6)return seek(e,e.x,e.y,.2)}
    else if(r.r=='box'&&L){const p=pp.pos.get(e)||[e.x,e.y];return seek(e,L.x+(p[0]-L.x)*.35,L.y+(p[1]-L.y)*.35,1)}
    else if(r.r=='mark'&&r.m&&!r.m.off){const m=r.m,g2=goalX(-G.dir[e.t]),ux=g2-m.x,uy=34-m.y,l=Math.hypot(ux,uy)||1;return seek(e,m.x+ux/l*.8,m.y+uy/l*.8,1)}
    else if(r.r=='zone'){if(L&&Math.hypot(L.x-e.x,L.y-e.y)<5)return seek(e,L.x,L.y,1);const p=pp.pos.get(e);if(p)return seek(e,p[0],p[1],.6)}}}}}catch(err){console.error(err)}return _ta(e,dt)}}
{const _bs=ballStep;ballStep=function(dt){const b=G.b;
  try{// a free kick that hits the wall
   if(b.fkBlk&&(b.t||0)+dt>=b.fkBlk.t){const w=b.fkBlk.e;b.fkBlk=null;b.shot=null;b.kind=null;b.g=0;b.vx=-b.vx*.22+(rnd()-.5)*7;b.vy=-b.vy*.15+(rnd()-.5)*9;b.vz=1.5+rnd()*3;b.lt=w;b.from=w;b.to=null;b.t=0;G.ev.push('block');say('Blocked by the wall',1.1);if(w)w.act={k:'head',t:0}}
   // the dip on a free kick
   if(b.g&&!b.own&&(b.z>0||b.vz>0))b.vz-=(b.g-9.8)*dt}catch(err){}
  const k0=b.kind,z0=b.z;_bs(dt);
  try{if(b.g&&(b.own||b.kind!='shot'||b.z<=0&&b.t>.15))b.g=0;
   // a defender who wins a cross in his own box heads it clear instead of trapping it
   const pp=G.spPost,e=b.own;if(pp&&e&&k0=='cross'&&z0>.9&&e.pos!='GK'&&e.t!==pp.k&&G.phase=='live'){const s=G.dir[e.t],own=goalX(-s);
    if(Math.abs(e.x-own)<18&&rnd()<.8){const a=Math.atan2((e.y-34)*.6+(rnd()-.5)*20,s*20),v=11+rnd()*5;Object.assign(b,{own:null,lt:e,from:e,to:null,kind:null,t:0,z:1.2});b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;b.vz=4.5+rnd()*2;e.act={k:'head',t:0};G.ev.push('head');say(`${e.p.ln} heads it clear`,1)}}}catch(err){console.error(err)}}}
// ---------- hooking it in ----------
{const _rs=restart;restart=function(kind,k,x,y){_rs(kind,k,x,y);try{if(spOn()&&G.phase=='dead'&&!G.so)spSetup(kind,k,x,y)}catch(e){console.error(e)}}}
{const _st=hStep;hStep=function(dt){if(G&&G.sp&&G.phase=='dead'&&G.live&&!G.rp&&!(G.intro>0)&&!G.drill){const n=G.waitSub?4:1;for(let i=0;i<n&&G&&G.sp;i++)spStep(dt);return}
  const r=_st(dt);try{if(G&&G.spPost){G.spPost.t-=dt;if(G.phase!='live')G.spPost=null}}catch(e){}return r}}
{const _as=autoSwitch;autoSwitch=function(dt){if(G&&(G.sp||G.phase=='pen'))return;return _as(dt)}}
{const _hc=hClick;hClick=function(fx,fy){const sp=G&&G.sp;if(sp&&sp.user&&sp.placed&&sp.aim){sp.aim.x=fx;sp.aim.y=fy;spClamp(sp);sp.mate=spMate(sp);return}if(G&&G.phase=='pen')return;return _hc(fx,fy)}}
// the camera leans toward where the set piece is going
{const _cam=camera;camera=function(){let fx=null,fy=null;try{const sp=G&&G.sp,pn=G&&G.phase=='pen'&&G.pen&&G.pen.fc?G.pen:null;
  if(G&&G.so){fx=PL-10;fy=34}
  else if(sp&&sp.placed&&sp.user&&sp.aim){fx=G.b.x*.55+sp.aim.x*.45;fy=G.b.y*.55+sp.aim.y*.45}
  else if(sp&&sp.placed&&(sp.kind=='corner'||sp.direct||sp.cross)){const s=G.dir[sp.k],gx=goalX(s);fx=G.b.x*.55+(gx-s*10)*.45;fy=G.b.y*.55+34*.45}
  else if(pn&&!pn.done){const s=G.dir[pn.e.t];fx=goalX(s)-s*8;fy=34}}catch(e){}
  if(fx==null)return _cam();const b=G.b,x0=b.x,y0=b.y,c0=G.ctl;b.x=fx;b.y=fy;G.ctl=null;try{return _cam()}finally{b.x=x0;b.y=y0;G.ctl=c0}}}
// kick-offs: the other team stays out of the centre circle
{const _ko=kickoff;kickoff=function(k){_ko(k);try{if(!feat('sp2')||!G||G.drill||G.tut)return;const o=opp(k),s=G.dir[o];
  G.ent.forEach(e=>{if(e.off||e.t!==o)return;const dy=e.y-34;if(Math.hypot(e.x-52.5,dy)<9.4)e.x=52.5-s*Math.sqrt(Math.max(0,9.4*9.4-dy*dy))})}catch(e){}}}
// ---------- penalties ----------
function penFC(pn){pn.fc=1;pn.st='wait';pn.ay=34;pn.hold=null;pn.dv=null;pn.early=0;pn.ru=0;pn.idle=0;pn.cpu=null;pn.t=0;
 const e0=pn.e,s=G.dir[e0.t],gx=goalX(s),spot=gx-s*11;
 // career: you take it if you are the man for it; otherwise a teammate does and you watch
 if(!pn.so&&spCar()&&e0.t===0&&R.car){const me=spMe();if(me&&me!==e0&&!me.off){const tr=R.car.trust||0;if(me.p.sk.fin>=e0.p.sk.fin-2||tr>=62&&me.p.sk.fin>=e0.p.sk.fin-10){e0.x=gx-s*21;e0.y=me.y<34?44:24;pn.e=me}}}
 const e=pn.e;e.x=spot-s*2.6;e.y=34;e.vx=e.vy=0;e.fa=s>0?0:Math.PI;e.act=null;if(pn.gk){pn.gk.x=gx;pn.gk.y=34;pn.gk.dive=null;pn.gk.vx=pn.gk.vy=0}
 Object.assign(G.b,{x:spot,y:34,z:0,vx:0,vy:0,vz:0,own:null,shot:null,kind:null,to:null,g:0,fkBlk:null});
 pn.user=null;if(!G.auto){if(e.t===0&&(!spCar()||e===spMe()))pn.user='shoot';else if(pn.gk&&pn.gk.t===0&&!spCar())pn.user='keep'}
 if(spCar()&&!G.auto&&!G.drill)G.ctl=spMe();else if(pn.user=='shoot')G.ctl=e;else if(pn.user=='keep')G.ctl=pn.gk;
 pn.wait=pn.so?.7:1.3}
{const _ps=penStart;penStart=function(v){const r=_ps(v);try{if(feat('pen2')&&G&&G.pen)penFC(G.pen)}catch(e){console.error(e)}return r}}
function penCpuPick(pn){const iq=IQ(pn.e.t),r=rnd(),side=r<.12?0:rnd()<.5?-1:1;
 return{ay:side===0?34+gauss()*.3:34+side*(GW/2-.55-rnd()*.7*(1.25-iq)),pw:clamp(.62+gauss()*.07+(rnd()<.15?.12:0),.4,.93)}}
function fcPenStep(dt){const pn=G.pen,e=pn.e,s=G.dir[e.t],gx=goalX(s),spot=gx-s*11;pn.t+=dt;
 G.ent.forEach(x=>{if(!x.off){x.tx=x.ty=0}});moveAll(dt,true);
 if(pn.st!='wait')return;if(pn.wait>0){pn.wait-=dt;return}
 if(pn.user=='shoot'){const mv=moveVec();if(mv&&Math.abs(mv[1])>.2)pn.ay=clamp(pn.ay+mv[1]*6.5*dt,GY0-1.3,GY1+1.3);
  if(pn.hold){pn.hold.t+=dt;const f=Math.min(1,pn.hold.t/PEN_PT);e.x=spot-s*(2.6-2*f);e.vx=s*2.4;if(pn.hold.t>=PEN_PT+.15)penGo()}else{e.x=spot-s*2.6;e.vx=0}e.y=34;return}
 // the CPU: a pause, the run-up, the kick
 if(!pn.cpu)pn.cpu=penCpuPick(pn);pn.idle+=dt;if(pn.idle<(pn.so?.55:1)){e.x=spot-s*2.6;e.y=34;return}
 pn.ru+=dt;const f=Math.min(1,pn.ru/.75);e.x=spot-s*(2.6-2.1*f);e.y=34;e.vx=s*2.8;if(pn.ru>=.75)penGo()}
{const _pst=penStep;penStep=function(dt){const pn=G.pen;if(G.so)return soStep(dt);if(!pn||!pn.fc)return _pst(dt);return fcPenStep(dt)}}
function penGo(){const pn=G.pen;if(!pn||pn.st!='wait')return;pn.st='kick';const e=pn.e,gk=pn.gk,k=e.t,s=G.dir[k],gx=goalX(s),spot=gx-s*11,b=G.b;
 let ay,pw;if(pn.user=='shoot'){ay=pn.ay;pw=Math.max(.15,Math.min(1,(pn.hold?pn.hold.t:0)/PEN_PT))}
 else{ay=pn.cpu.ay;pw=pn.cpu.pw;// a keeper who went early gets read by a good taker
  if(pn.user=='keep'&&pn.dv!=null&&pn.early&&rnd()<.55*IQ(k))ay=pn.dv===0?34+(rnd()<.5?-1:1)*(GW/2-.6):34-pn.dv*(GW/2-.6)}
 pn.hold=null;e.x=spot-s*.5;e.y=34;e.vx=0;
 const sk=e.p.sk,q=(sk.fin||60)*.7+(sk.ctl||60)*.3,nerve=pn.so?1+Math.min(.45,(pn.soN||0)*.04):1,
  sig=(1.2-q/100)*.62*(1+Math.max(0,pw-.72)*2.4)*nerve;
 let ty=ay+gauss()*sig,tz=clamp(.12+pw*1.85+Math.max(0,pw-.86)*5+gauss()*sig*.45,.05,6);
 const v=13+pw*17,D=Math.hypot(gx-spot,ty-34),T=D/v;let on=ty>GY0+.12&&ty<GY1-.12&&tz<GH-.11;
 if(!on&&Math.abs(ty-34)<GW/2+.15&&tz<GH+.15){if(tz>=GH-.11)tz=GH+.22;else ty=ty<34?GY0-.3:GY1+.3}
 // the keeper's dive
 let dv=null;const sideT=Math.abs(ty-34)<.9?0:Math.sign(ty-34);
 if(pn.user=='keep'){dv=pn.dv;if(dv==null){const mv=moveVec();dv=mv&&Math.abs(mv[1])>.5?Math.sign(mv[1]):0}}
 else if(gk){const gq=((gk.p.sk.div||60)+(gk.p.sk.pos||60))/2,pr=clamp(.34+(gq-65)/250+(IQ(gk.t)-.7)*.25,.22,.5),r=rnd();dv=r<.1?0:sideT!==0&&r<.1+pr?sideT:sideT===0?(rnd()<.5?-1:1):-sideT}
 let goal=false;if(on){if(!gk)goal=true;else{const o=ty-34,hi=Math.max(0,tz-1.55);
   if(dv===0)goal=!(Math.abs(o)<1.05+(T>.5?.4:0)&&tz<2);
   else if(Math.sign(o)===dv&&Math.abs(o)>=.6){const reach=1.7+(gk.p.sk.div||60)/100*1.3+Math.max(0,T-.38)*2.4-hi*1.1;goal=Math.abs(o)>reach}
   // he went the wrong way (or it went down the middle): only a slow one can still hit his legs
   else goal=!(Math.abs(o)<.7&&T>.55&&rnd()<.35)}}
 Object.assign(b,{own:null,lt:e,from:e,to:null,kind:'shot',t:0,x:spot,y:34,z:.1,g:0,fkBlk:null,offside:null});b.vx=(gx-spot)/T;b.vy=(ty-34)/T;b.vz=(tz-.1+4.9*T*T)/T;
 b.shot={e,goal,onT:on,T,gk,pen:1};
 if(gk)gk.dive=dv?{ty:on&&!goal&&Math.sign(ty-34)===dv?ty:34+dv*2.9,T:.42,t:0}:null;
 pn.goal=goal;pn.on=on;pn.T=T;pn.done=1;e.act={k:'shoot',t:0};G.ev.push('shot');
 if(pn.so){pn.st='flight';pn.ft=0;return}
 bx(e,'sh');if(on)bx(e,'sot');try{(G.shots=G.shots||[]).push({k,x:PL-11,y:34,xg:.76,S:b.shot,m:Math.floor(clkMin()),n:e.p.ln,pen:1});G.xg=G.xg||[0,0];G.xg[k]+=.76}catch(x){}
 G.phase='live';if(spCar()&&!G.auto&&!G.drill)G.ctl=spMe()}
function penKey(code,down){const pn=G.pen;if(!pn||pn.st!='wait')return;
 if(pn.user=='shoot'){if(code=='Space'){if(down&&!pn.hold&&pn.wait<=0)pn.hold={t:0};else if(!down&&pn.hold)penGo()}return}
 if(pn.user=='keep'&&down&&pn.dv==null){if(code=='KeyW'||code=='ArrowUp')pn.dv=-1;else if(code=='KeyS'||code=='ArrowDown')pn.dv=1;else if(code=='Space')pn.dv=0;else return;pn.early=pn.ru>0?0:1}}
// ---------- the shootout ----------
function soOrder(k){const T=onT(k).filter(e=>!e.off&&e.pos!='GK').sort((a,c)=>((c.p.sk.fin||50)+(c.p.sk.ctl||50)*.3)-((a.p.sk.fin||50)+(a.p.sk.ctl||50)*.3)),me=spMe();
 if(me&&me.t===k&&T.includes(me)){T.splice(T.indexOf(me),1);T.splice((R.car&&R.car.trust>=60)?0:Math.min(3,T.length),0,me)}
 const g=onT(k).find(e=>!e.off&&e.pos=='GK');if(g)T.push(g);return T}
function soStart(){G.so={g:[0,0],n:[0,0],log:[[],[]],turn:rnd()<.5?0:1,idx:[0,0],ord:[soOrder(0),soOrder(1)],wait:2,last:null,done:0};
 G.phase='pen';G.pen=null;G.dead=null;G.meter=null;G.sp=null;G.spPost=null;G.dir=[1,1];say('Penalty shootout!',2.5);G.ev.push('whistle');
 G.ent.forEach(e=>{if(e.off)return;e.vx=e.vy=0;e.dive=null;e.act=null;if(e.pos=='GK'){e.x=PL-20;e.y=e.t?47:21}else{const a=rnd()*Math.PI*2,r=1.5+rnd()*5;e.x=52.5+Math.cos(a)*r*.8+(e.t?2.5:-2.5);e.y=34+Math.sin(a)*r}});
 Object.assign(G.b,{x:PL-11,y:34,z:0,vx:0,vy:0,vz:0,own:null,shot:null,kind:null,to:null})}
function soNext(){const so=G.so,k=so.turn,L=so.ord[k];if(!L.length){so.n[k]++;so.log[k].push(0);return soCheck(k)}const e=L[so.idx[k]%L.length];so.idx[k]++;
 const gk=gkOf(opp(k))||onT(opp(k)).find(x=>!x.off);
 if(so.last&&so.last!==e){const x=so.last;x.x=52.5+(x.t?2.5:-2.5)+(rnd()-.5)*5;x.y=34+(rnd()-.5)*8;x.vx=x.vy=0}
 G.ent.forEach(x=>{if(x.pos=='GK'&&!x.off&&x!==gk&&x!==e){x.x=PL-20;x.y=x.t?47:21;x.dive=null}});
 const pn={e,gk,t:0,aim:null,dive:null,meter:null,done:0,so:1,soN:so.n[0]+so.n[1]};G.pen=pn;penFC(pn);so.last=e;
 say(`${R.t[G.tm[k]].ab}: ${e.p.ln}`,1.3)}
function soBall(dt){const b=G.b,pn=G.pen,S=b.shot;b.t=(b.t||0)+dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vz-=9.8*dt;
 if(b.z<0){b.z=0;b.vz=Math.abs(b.vz)>2?-b.vz*.4:0;b.vx*=.8;b.vy*=.8}
 if(!pn.hit&&S){if(S.onT&&!S.goal&&b.t>=S.T*.92){pn.hit=1;G.ev.push('save');b.vx=-b.vx*.25;b.vy=(rnd()-.5)*9;b.vz=2.5;say(`Saved by ${pn.gk?pn.gk.p.ln:'the keeper'}!`,1.4)}
  else if(b.x>=PL){pn.hit=1;if(S.goal){G.netT=1;G.netSide=1;G.ev.push('goal');G.hype=1.2;b.vx*=.15;b.vy*=.15;b.vz=Math.min(b.vz,0);b.x=PL+.3;say('Scored!',1.3)}else say(Math.abs(b.y-34)<GW/2+.3?'Over the bar!':'Wide!',1.4)}}
 if(b.x>PL+1.8){b.x=PL+1.8;b.vx=0}}
function soStep(dt){const so=G.so;if(so.done){moveAll(dt,true);so.endT-=dt;if(so.endT<=0&&G.phase!='over'){G.phase='over';G.live=0}return}
 const pn=G.pen;if(!pn||pn.st=='done'){moveAll(dt,true);so.wait-=dt;if(so.wait<=0)soNext();return}
 if(pn.st=='flight'){pn.ft+=dt;soBall(dt);G.ent.forEach(x=>{if(!x.off)x.tx=x.ty=0});if(pn.gk&&pn.gk.dive)gkAI(pn.gk,dt);moveAll(dt,true);if(pn.ft>pn.T+1.4)soResolve();return}
 return fcPenStep(dt)}
function soResolve(){const so=G.so,pn=G.pen,k=pn.e.t,g=pn.goal?1:0;so.g[k]+=g;so.n[k]++;so.log[k].push(g);pn.st='done';soCheck(k)}
function soCheck(k){const so=G.so,[a,c]=so.g,[na,nc]=so.n;let w=-1;
 if(na<=5&&nc<=5){if(a+Math.max(0,5-na)<c)w=1;else if(c+Math.max(0,5-nc)<a)w=0}else if(na===nc&&a!==c)w=a>c?0:1;
 if(w<0&&na===nc&&na>=5&&a!==c)w=a>c?0:1;
 if(w<0&&na+nc>60){w=rnd()<.5?0:1;so.g[w]++}
 if(w>=0){const kH=G.tm.indexOf(G.home);G.pens=[so.g[kH],so.g[1-kH]];so.done=1;so.w=w;so.endT=2.6;G.ev.push('whistle');if(w===0)G.hype=2.5;
  say(`${R.t[G.tm[w]].n} win ${Math.max(a,c)}-${Math.min(a,c)} on penalties!`,3.5);return}
 so.turn=opp(k);so.wait=1.3}
{const _eh=endHalf;endHalf=function(){try{if(G&&G.half==2&&G.cupTie&&G.sc[0]===G.sc[1]&&!G.pens&&!G.so&&feat('shoot2')&&!G.auto&&!G.drill&&!G.tut)return soStart()}catch(e){console.error(e)}return _eh()}}
// ---------- keys ----------
{const _hk=hKey;hKey=function(code,down){try{if(G&&G.live&&!G.paused&&!G.rp&&!(G.intro>0)&&!(code=='Escape'||code=='KeyP'||code=='KeyY')){
   if(G.phase=='pen'&&(G.so||G.pen&&G.pen.fc)){if(G.pen&&G.pen.fc)penKey(code,down);return}
   if(G.sp&&G.phase=='dead'&&!G.auto){if(code=='KeyC'||code=='KeyV'||code=='KeyX')return _hk(code,down);spKey(code,down);return}}}catch(e){console.error(e)}return _hk(code,down)}}
// ---------- on screen ----------
function spBanner(t,y){CX.save();CX.font='700 14px system-ui';CX.textAlign='center';CX.textBaseline='middle';const w=Math.min(VW-20,CX.measureText(t).width+30);CX.fillStyle='rgba(15,23,42,.88)';CX.fillRect(VW/2-w/2,y-15,w,30);CX.fillStyle='#fde68a';CX.fillText(t,VW/2,y,VW-36);CX.restore()}
function spRing(x,y,r,col,lw,cross){const q=P(x,y,0),q2=P(x+r,y,0),rx=Math.max(5,Math.abs(q2[0]-q[0])),ry=rx*.45;CX.strokeStyle=col;CX.lineWidth=lw||2;CX.beginPath();CX.ellipse(q[0],q[1],rx,ry,0,0,7);CX.stroke();
 if(cross){CX.beginPath();CX.moveTo(q[0]-rx*1.3,q[1]);CX.lineTo(q[0]+rx*1.3,q[1]);CX.moveTo(q[0],q[1]-ry*1.3);CX.lineTo(q[0],q[1]+ry*1.3);CX.stroke()}}
function spGoalMark(gx,y,h){const q=P(gx,y,h),r=Math.max(11,Math.min(20,S*.5));CX.strokeStyle='rgba(15,23,42,.8)';CX.lineWidth=5;CX.beginPath();CX.arc(q[0],q[1],r,0,7);CX.stroke();CX.strokeStyle='#facc15';CX.lineWidth=2.5;CX.beginPath();CX.arc(q[0],q[1],r,0,7);CX.stroke();
 CX.beginPath();CX.moveTo(q[0]-r*1.6,q[1]);CX.lineTo(q[0]-r*.5,q[1]);CX.moveTo(q[0]+r*.5,q[1]);CX.lineTo(q[0]+r*1.6,q[1]);CX.moveTo(q[0],q[1]-r*1.6);CX.lineTo(q[0],q[1]-r*.5);CX.moveTo(q[0],q[1]+r*.5);CX.lineTo(q[0],q[1]+r*1.6);CX.stroke()}
function spBar(e,v,mk){const q=P(e.x,e.y,0),W=70,x0=q[0]-W/2,y0=q[1]+12;CX.fillStyle='rgba(15,23,42,.85)';CX.fillRect(x0-2,y0-2,W+4,13);const g=CX.createLinearGradient(x0,0,x0+W,0);g.addColorStop(0,'#fde68a');g.addColorStop(.6,'#fb923c');g.addColorStop(1,'#ef4444');CX.fillStyle=g;CX.fillRect(x0,y0,W*clamp(v,0,1),9);if(mk){CX.fillStyle='rgba(255,255,255,.8)';CX.fillRect(x0+W*mk,y0-2,1.5,13)}}
const SPTXT={corner:'Corner · W/A/S/D move the target · R or Space cross · Q driven · E short to the ringed man',throw:'Throw-in · W/A/S/D aim · E throw to the ringed man · R long throw · Q into space',
 gk:'Goal kick · W/A/S/D aim · E short pass · R long ball · Q driven',fkd:'Free kick · W/A/S/D aim (in the goal to shoot) · hold Space to shoot · R cross · Q driven · E short',fk:'Free kick · W/A/S/D aim · E pass to the ringed man · R long ball · Q driven'};
function spHUD(){const sp=G.sp;if(!sp||!sp.placed||!sp.e)return;const b=G.b,s=G.dir[sp.k],gx=goalX(s),by=124;CX.save();
 if(sp.user&&sp.aim){const a=sp.aim,q0=P(b.x,b.y,b.z),q1=P(a.x,a.y,0);CX.setLineDash([6,5]);CX.strokeStyle='rgba(250,204,21,.7)';CX.lineWidth=2;CX.beginPath();CX.moveTo(q0[0],q0[1]);CX.lineTo(q1[0],q1[1]);CX.stroke();CX.setLineDash([]);
  if(sp.mate)spRing(sp.mate.x,sp.mate.y,.95,'#38bdf8',2.5);
  const inGoal=spCanShoot(sp)&&Math.abs(a.x-gx)<3;
  if(inGoal){const pw=sp.hold?Math.min(1,sp.hold.t/SP_PT):.55;spGoalMark(gx,clamp(a.y,GY0-2,GY1+2),clamp(.2+pw*2.45,.2,3.4))}else spRing(a.x,a.y,1.2,'#facc15',2.5,1);
  if(sp.hold)spBar(sp.e,Math.min(1,sp.hold.t/SP_PT),.86);
  if(sp.t>=sp.ready)spBanner(sp.kind=='fk'?(spCanShoot(sp)?SPTXT.fkd:SPTXT.fk):SPTXT[sp.kind],by)}
 else if(!G.auto){const me=spMe(),big=sp.kind=='corner'||sp.direct||sp.cross,what=sp.kind=='corner'?'corner':sp.kind=='throw'?'throw-in':sp.kind=='gk'?'goal kick':'free kick';
  if(spCar()&&me){if(sp.k===0&&sp.e!==me)spBanner(`${sp.e.p.ln} takes the ${what} · move into space · Q call for it${sp.call?' (called!)':''}`,by);else if(sp.k===1&&big)spBanner(`Defend the ${what} · W/A/S/D move`,by)}
  else if(sp.k===1&&big)spBanner(`Defend the ${what} · W/A/S/D move your man · Q or Tab switch`,by)}
 CX.restore()}
function penHUD(){const pn=G.pen;if(!pn||!pn.fc)return;const e=pn.e,s=G.dir[e.t],gx=goalX(s),by=G.so?182:124;CX.save();
 if(pn.st=='wait'&&pn.user=='shoot'){const pw=pn.hold?Math.min(1,pn.hold.t/PEN_PT):0;spGoalMark(gx,pn.ay,clamp(.12+pw*1.85+Math.max(0,pw-.86)*5,.2,3.2));if(pn.hold)spBar(e,pw,.86);
  if(pn.wait<=0)spBanner('Penalty · hold W or S to aim · hold Space for power and let go (past the white line it flies over)',by)}
 else if(pn.st=='wait'&&pn.user=='keep')spBanner(pn.dv==null?'Save it! Wait for the run-up, then W or S to dive · Space stays up':pn.dv?`You dive ${pn.dv<0?'up':'down'}`:'You stay up',by);
 else if(pn.st=='wait'&&!pn.user&&!G.auto&&pn.wait<=0)spBanner(`${e.p.ln} steps up${pn.gk?` against ${pn.gk.p.ln}`:''}`,by);
 CX.restore()}
function soHUD(){const so=G.so;if(!so)return;const cx=VW/2,y0=106,w=Math.min(330,VW-20),h=56,kH=G.tm.indexOf(G.home);CX.save();CX.fillStyle='rgba(11,18,32,.9)';CX.fillRect(cx-w/2,y0,w,h);CX.textBaseline='middle';
 [kH,1-kH].forEach((k,row)=>{const yy=y0+15+row*26,L=so.log[k],n=Math.max(5,L.length,so.log[1-k].length),gap=Math.min(22,(w-110)/n);CX.fillStyle='#fff';CX.font='800 14px system-ui';CX.textAlign='left';CX.fillText(R.t[G.tm[k]].ab,cx-w/2+10,yy);
  for(let i=0;i<n;i++){const x=cx-w/2+66+i*gap;CX.beginPath();CX.arc(x,yy,Math.min(7,gap*.38),0,7);CX.fillStyle=i<L.length?(L[i]?'#22c55e':'#ef4444'):'rgba(148,163,184,.35)';CX.fill()}
  CX.fillStyle='#fff';CX.textAlign='right';CX.fillText(so.g[k],cx+w/2-10,yy)});CX.restore()}
{const _dh=drawHUD;drawHUD=function(){const busy=G&&(G.sp&&G.sp.placed||G.phase=='pen'&&(G.so||G.pen&&G.pen.fc&&!G.pen.done));
  if(!busy)return _dh();const a0=G.auto;G.auto=1;try{_dh()}finally{G.auto=a0}
  try{if(G.rp)return;if(G.sp)spHUD();if(G.phase=='pen'){penHUD();soHUD()}}catch(e){console.error(e)}}}
// the referee's spray line in front of the wall
{const _dp=drawPitch;drawPitch=function(){_dp();try{const sp=G&&G.sp;if(!sp||!sp.placed||!sp.wallC)return;const wc=sp.wallC,h=wc.half+.6,x0=wc.x-wc.ux*.5,y0=wc.y-wc.uy*.5;CX.save();CX.globalAlpha=.8;CX.setLineDash([3,3]);line([[x0-wc.px*h,y0-wc.py*h],[x0+wc.px*h,y0+wc.py*h]],'#ffffff',2);CX.setLineDash([]);CX.restore()}catch(e){}}}
// ---------- the controls page ----------
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;let x='';
  if(feat('sp2')&&feat('spaim'))x+=r('Set pieces: move the target','W A S D')+r('Cross or long ball to the target','R or Space')+r('Driven, low ball to the target','Q')+r('Pass or throw to the ringed teammate','E')+r('Direct free kick: shoot (hold for power)','hold Space');
  if(feat('sp2'))x+=r('Their set piece: switch man (manager) · call for it (career)','Q or Tab');
  if(feat('pen2'))x+=r('Penalty: aim, then hold for power and let go','hold W/S, hold Space')+r('Penalty in goal: dive after the run-up starts','W / S (Space stays)');
  return _kh()+(x?`<table class="t"><tr><th colspan="2">Set pieces</th></tr>${x}</table>`:'')}}
// the penalty drill uses the same penalty
try{if(typeof CA!='undefined'&&CA.drills&&CA.drills.pen){const old=CA.drills.pen.keys;Object.defineProperty(CA.drills.pen,'keys',{configurable:true,enumerable:true,get(){return feat('pen2')?'Hold W/S to aim, hold Space for power and let go':old}})}}catch(e){}
