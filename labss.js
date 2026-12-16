'use strict';
// Superstar abilities (Hardwood Lab and Pitch Lab careers): passive abilities you unlock with upgrade points on the
// Upgrade your player page (labpup.js). Each one only helps in one very particular moment (a buzzer beater, a
// corner three, a late winner, a penalty...), and when it kicks in you get its animation: a burst and its name over
// your head, a glow under you and particles while it lasts, and a celebration if you score with it on (ssfx.js).
// How they help: while the moment lasts your ratings go up (put back after every frame, and never saved), and some
// also make the shot itself likelier through shotAdj. Real games only, not drills, sims or replays. "Superstar
// abilities" on the Game features page switches them off. Shared by hoops/ and soccer/; load it after labpup.js.
{const add=[['Career','superstar','Superstar abilities','Passive abilities you unlock with upgrade points on the Upgrade your player page. Each one helps in one very particular moment and comes with its own animation.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c&&!c[2].split(' ').includes('superstar'))c[2]+=' superstar'}catch(e){}
// c: hold = you have the ball, corner = you are in a corner-three spot, pt = seconds since your team got the ball,
// def = the other team has it; soccer: own, alone (no outfield defender between you and the goal), bd = meters to
// the ball, oppBall, ownGoalD = ball's distance from your own goal
const LSA={hoops:[
 {id:'buzzer',n:'Buzzer beater',ic:'⏰',d:'Shooting with 3 seconds or less on the game clock or the shot clock: your shot goes in far more often.',k:'spark',col:'#facc15',sh:.14,b:{mid:6,thr:6},
  on:(e,c)=>c.hold&&(G.clk<=3||(feat('shotclk')&&G.shot<=3))},
 {id:'corner',n:'Corner three',ic:'📐',d:'Holding the ball in either corner behind the arc: corner threes drop much more often.',k:'stars',col:'#38bdf8',sh:.09,b:{thr:6},shOnly:(typ,info)=>info&&info.corner&&info.three,
  on:(e,c)=>c.hold&&c.corner},
 {id:'break',n:'Fast-break finisher',ic:'💨',d:'Taking the ball to the rim within 5 seconds of your team getting it back: quicker, and your layups and dunks go down.',k:'streak',col:'#22d3ee',sh:.08,b:{spd:8,acc:8,lay:8,dnk:8},shOnly:typ=>typ=='rim'||typ=='dunk'||typ=='close',
  on:(e,c)=>c.hold&&c.pt<5},
 {id:'clutch',n:'Clutch gene',ic:'🔥',d:'The last minute of the 4th quarter or overtime with the score within 5: better at everything with the ball.',k:'flame',col:'#ef4444',sh:.05,b:{han:6,mid:6,thr:6,lay:6,ft:6,pas:6},
  on:(e,c)=>G.q>=4&&G.clk<=60&&Math.abs(G.sc[0]-G.sc[1])<=5},
 {id:'lock',n:'Shot-clock lockdown',ic:'🔒',d:'On defense, under 6 seconds on the shot clock, with your man holding the ball: you guard and steal much better.',k:'shock',col:'#a78bfa',b:{pd:12,stl:8,id:6},
  on:(e,c)=>c.def&&feat('shotclk')&&G.shot<=6&&G.b.st=='held'&&G.b.h===e.man},
 {id:'ice',n:'Ice-cold free throws',ic:'❄',d:'Free throws in the 4th quarter or overtime: steadier at the line.',k:'ice',col:'#93c5fd',b:{ft:14},
  on:(e,c)=>G.phase=='ft'&&G.ft&&G.ft.e===e&&G.q>=4}],
 soccer:[
 {id:'late',n:'Late winner',ic:'⏱',d:'From the 80th minute, level or one goal down: your shots are deadlier.',k:'flame',col:'#ef4444',sh:.06,b:{fin:8,lng:6},
  on:(e,c)=>G.half==2&&G.clk>=35&&G.sc[0]-G.sc[1]<=0&&G.sc[0]-G.sc[1]>=-1},
 {id:'air',n:'Aerial threat',ic:'🎯',d:'A loose ball in the air within 4 meters of you: you win headers and volleys.',k:'stars',col:'#38bdf8',b:{hd:14,str:6,fin:6},
  on:(e,c)=>!G.b.own&&(G.b.z||0)>1&&c.bd<4},
 {id:'dead',n:'Dead-ball specialist',ic:'🌀',d:'Taking a free kick or a corner: more curl, power and aim.',k:'spark',col:'#facc15',sh:.08,b:{lng:12,crs:12,shp:8,fin:8},
  on:(e,c)=>(G.sp&&G.sp.e===e&&(G.sp.kind=='fk'||G.sp.kind=='corner'))||e.set=='fk'||e.set=='corner'},
 {id:'pen',n:'Ice-cold penalties',ic:'❄',d:'Taking a penalty: you hardly ever miss.',k:'ice',col:'#93c5fd',sh:.1,b:{fin:15,shp:6},
  on:(e,c)=>G.phase=='pen'&&G.pen&&G.pen.e===e},
 {id:'break',n:'Breakaway',ic:'💨',d:'Through on goal with the ball in their half and no outfield defender between you and the goal: faster, calmer finish.',k:'streak',col:'#22d3ee',sh:.05,b:{spd:8,acc:8,fin:6,dri:6},
  on:(e,c)=>c.own&&c.alone},
 {id:'wall',n:'Last-ditch defender',ic:'🛡',d:'The other team has the ball within 20 meters of your goal and you are close to it: you win more tackles.',k:'shock',col:'#a78bfa',b:{tkl:12,mrk:8,str:6},
  on:(e,c)=>c.oppBall&&c.ownGoalD<20&&c.bd<6}]};
const LSL=()=>LSA[CA.sport]||[];
const LSS={on:[],prev:{},cd:{},lastOn:0,pt:0,pk:-1,B:null,last:0,cele:0};
const lsOwn=()=>{const C=R&&R.car;if(!C)return[];if(!Array.isArray(C.ss))C.ss=[];return C.ss};
const lsCost=()=>(CA.sport=='hoops'?3:2)+lsOwn().length;
const lsLive=()=>feat('superstar')&&CAREER()&&!!R&&!!R.car&&!!G&&!!G.live&&!G.auto&&!G.viewer&&!G.drill&&!G.tut&&!G.prac&&!G.chal&&!G.rp&&G.phase!='over';
function lsCtx(e){const b=G.b;if(CA.sport=='hoops'){let corner=false;try{const i=shotInfo(e,e.x,e.y);corner=i.corner&&i.three}catch(x){}return{hold:b.st=='held'&&b.h===e,corner,pt:LSS.pt,def:G.poss===1}}
 const s=G.dir[e.t],gx=goalX(s),own=b.own===e,bd=Math.hypot(b.x-e.x,b.y-e.y);let alone=false;
 if(own&&(e.x-52.5)*s>0)alone=!G.ent.some(o=>o.t!==e.t&&!o.off&&o.pos!='GK'&&(o.x-e.x)*s>0&&Math.abs(o.y-e.y)<14&&Math.abs(o.x-gx)<Math.abs(e.x-gx));
 return{own,alone,bd,oppBall:!!b.own&&b.own.t!==e.t,ownGoalD:Math.abs(b.x-goalX(-s))}}
function lsNow(e){const own=lsOwn();if(!own.length||!e)return[];const c=lsCtx(e);return LSL().filter(a=>own.includes(a.id)).filter(a=>{try{return!!a.on(e,c)}catch(x){return false}})}
function lsOff(){const B=LSS.B;if(!B)return;for(const k in B.d)B.p.sk[k]-=B.d[k];LSS.B=null}
// ---------- in the game ----------
{const _st=hStep;hStep=function(dt,...a){if(!lsLive()||LSS.B)return _st.call(this,dt,...a);const e=myEnt();
 if(CA.sport=='hoops'){if(G.poss!==LSS.pk){LSS.pk=G.poss;LSS.pt=0}else LSS.pt+=dt||0}
 if(!e){LSS.on=[];return _st.call(this,dt,...a)}const on=lsNow(e),now=performance.now()/1000;LSS.on=on;
 on.forEach(o=>{if(!LSS.prev[o.id]&&now-(LSS.cd[o.id]||-99)>6){LSS.cd[o.id]=now;try{ssxBurst(o.k,o.col,o.n,o.ic)}catch(x){}}});LSS.prev={};on.forEach(o=>LSS.prev[o.id]=1);if(on.length)LSS.lastOn=now;
 // ratings up for this frame; LSS.B remembers how much so they go back exactly
 if(on.length){const d={};on.forEach(o=>{for(const k in o.b){const v=e.p.sk[k];if(typeof v!='number')continue;const n=Math.min(99,v+o.b[k]);d[k]=(d[k]||0)+(n-v);e.p.sk[k]=n}});LSS.B={p:e.p,d}}
 const sc0=G.sc[0];let r;try{r=_st.call(this,dt,...a)}finally{lsOff()}
 try{if(G&&G.sc[0]>sc0&&now-LSS.lastOn<2.5&&now-LSS.cele>3){LSS.cele=now;const o=on[0]||LSL()[0];ssxCele([o.col,'#facc15','#ffffff','#f472b6','#38bdf8'],'★ SUPERSTAR! ★')}}catch(x){}
 return r}}
{const _hs=hSave;hSave=function(...a){const B=LSS.B;if(!B)return _hs.apply(this,a);for(const k in B.d)B.p.sk[k]-=B.d[k];try{return _hs.apply(this,a)}finally{for(const k in B.d)B.p.sk[k]+=B.d[k]}}}
{const _sa=shotAdj;shotAdj=function(e,...a){let v=_sa.call(this,e,...a);try{if(LSS.on.length&&lsLive()&&e&&R.car&&e.p.id===R.car.id)LSS.on.forEach(o=>{if(o.sh&&(!o.shOnly||o.shOnly(a[0],a[1])))v+=o.sh})}catch(x){}return v}}
// the glow under you while one is on, and where you are on the screen for the effects
{const _dp=drawPlayer;drawPlayer=function(e,...a){try{if(e&&R&&R.car&&e.p&&e.p.id===R.car.id&&G&&G.live&&!G.rp&&CAREER()&&e===myEnt()){const q0=P(e.x,e.y,0),q1=P(e.x,e.y,CA.sport=='hoops'?6.5:1.8),z=Math.abs(q0[1]-q1[1]);
  const on=lsLive()?LSS.on:[];if(on.length)ssxAura(CX,q0[0],q0[1],z,on[0].col,performance.now()/1000,on[0].k);else ssxMe(CX,q0[0],q0[1],z)}}catch(x){}return _dp.call(this,e,...a)}}
{const _hd=hDraw;hDraw=function(...a){const r=_hd.apply(this,a);try{if(CX&&G&&G.live&&!G.rp){const now=performance.now()/1000,dt=Math.min(.05,now-(LSS.last||now));LSS.last=now;if(lsLive())LSS.on.forEach(o=>ssxTrail(o.k,o.col,dt));ssxFrame(CX)}}catch(x){console.error(x)}return r}}
// ---------- on the Upgrade your player page ----------
function lsBuy(id){const C=R.car,a=LSL().find(x=>x.id==id);if(!C||!a||lsOwn().includes(id))return lpUI();const c=lsCost();if(C.pts<c){toast(`${a.n} needs ${c} upgrade points.`);return lpUI()}
 C.pts-=c;lsOwn().push(id);addNews(`${me().n} unlocks the superstar ability ${a.n}.`,1);hSave();lpUI();toast(`Superstar ability unlocked: ${a.n}`)}
{const _lu=lpUI;lpUI=function(...a){const r=_lu.apply(this,a);try{if(!feat('superstar')||!lpOn()||PAGE!='upg')return r;const m=$('mainpg'),g=m&&m.querySelector('.lpgrps');if(!g)return r;
  const own=lsOwn(),c=lsCost(),C=R.car,L=LSL();
  const rows=L.map(s=>{const has=own.includes(s.id);return`<div class="lsrow ${has?'own':''}" style="--sc:${s.col}"><div class="lsic">${s.ic}</div><div class="lst"><b>${s.n}</b><span>${s.d}</span></div><div>${has?'<span class="lson">Passive · on</span>':B(`lsBuy('${s.id}')`,`Unlock · ${c} points`,C.pts>=c?'':'off')}</div></div>`}).join('');
  g.insertAdjacentHTML('afterend',lcCard(`Superstar abilities · ${own.length} of ${L.length}`,`<p class="small">Passive: they switch on by themselves in one very particular moment, with their own animation. They cost upgrade points, and each one you unlock makes the next cost more.</p><div class="lsrows">${rows}</div>`))}catch(x){console.error(x)}return r}}
(()=>{const s=document.createElement('style');s.textContent=`
.lsrows{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:8px}.lsrow{display:grid;grid-template-columns:40px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:#0f172a;border:1px solid #1e293b}
.lsrow.own{border-color:var(--sc);box-shadow:inset 0 0 18px -8px var(--sc)}.lsic{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:18px;background:#111a2e;border:2px solid var(--sc)}
.lst{display:flex;flex-direction:column;gap:2px}.lst span{font-size:12.5px;color:#cbd5e1}.lson{color:var(--sc);font-weight:800;font-size:13px;white-space:nowrap}.lsrow button.off{opacity:.45}`;document.head.appendChild(s)})();
