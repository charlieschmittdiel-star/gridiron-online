'use strict';
// Superstar abilities (football career): passive abilities you unlock on the Upgrade your player page with XP. Each
// one only helps in one very particular moment (the last two minutes, the goal line, the sideline, a pick-six...),
// and when it kicks in you get its animation: a burst and its name over your head, a glow under you and particles
// while it lasts, and a celebration if you score with it on (ssfx.js draws them).
// How they help: while the moment lasts, your ratings in that game go up (the detailed ratings through fs(), the
// basic ones on your own copy of them, never the saved ones) and some make you faster. Real games only: not drills,
// practice or replays. "Superstar abilities" on the Game features page switches them off.
{const add=[['Career','superstar','Superstar abilities','Passive abilities you unlock with XP on the Upgrade your player page. Each one helps in one very particular moment (the last two minutes, the goal line, a pick-six...) and comes with its own animation.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
// c: off = your team has the ball, carry = you are carrying it, ytg = yards from the line to the goal (your offense),
// ytgMe = yards from you to the goal you attack
const SSA=[
 {id:'twomin',n:'Two-minute drill',ic:'⏱',pos:['QB'],d:'The last two minutes of the 2nd or 4th quarter (or overtime), tied or behind, with the ball: sharper, quicker throws.',k:'spark',col:'#facc15',b:{skl:8,awr:6},ds:{sac:8,dac:8,tor:8,rel:6,vis:6,pkt:6},
  on:(me,c)=>c.off&&(G.q==2||G.q>=4||G.ot)&&G.clk<=Math.min(120,QLEN()/2)&&G.sc[0]<=G.sc[1]},
 {id:'redzone',n:'Red-zone target',ic:'🎯',pos:['WR','TE'],d:'Inside the opponent\'s 20 while a pass is in the air: you win more catches, even with a defender on you.',k:'stars',col:'#38bdf8',b:{skl:10},ds:{cth:10,cit:12,jmp:8},
  on:(me,c)=>c.off&&c.ytg<=20&&P.b.st=='air'},
 {id:'toes',n:'Sideline toes',ic:'👣',pos:['WR','TE'],d:'A pass in the air while you are within 4 yards of the sideline: surer hands to haul it in.',k:'spark',col:'#a3e635',b:{skl:12},ds:{cth:14,cit:8},
  on:(me,c)=>c.off&&P.b.st=='air'&&(me.y<4||me.y>FW-4)},
 {id:'goalline',n:'Goal-line hammer',ic:'🔨',pos:['RB','TE'],d:'Carrying the ball inside the opponent\'s 5: you run through tackles and hold on to the ball.',k:'shock',col:'#f97316',b:{str:12},ds:{btk:14,pow:10,bsc:15},sp:1.04,
  on:(me,c)=>c.carry&&c.ytgMe<=5},
 {id:'pick6',n:'Pick-six',ic:'💨',pos:['CB','S','LB'],d:'Running back an interception or a fumble: extra speed and moves to take it to the house.',k:'streak',col:'#22d3ee',b:{spd:8},ds:{elu:10,btk:8,acc:6},sp:1.06,
  on:(me,c)=>c.carry&&me.s=='D'},
 {id:'blind',n:'Blindside',ic:'🔥',pos:['DL','LB'],d:'When the quarterback holds the ball past 2.5 seconds: a burst off the edge and a harder hit.',k:'flame',col:'#ef4444',b:{skl:10,str:6},ds:{prp:10,prf:10,bsh:8,hpw:10,pur:6},sp:1.05,
  on:(me,c)=>!c.off&&P.b.st=='qb'&&P.t>2.5},
 {id:'fourth',n:'Fourth-down ice',ic:'❄',pos:null,d:'On fourth down, on either side of the ball: all your ratings go up.',k:'ice',col:'#93c5fd',b:{str:5,awr:6,skl:6},ds:'all5',
  on:(me,c)=>G.down==4},
 {id:'comeback',n:'Comeback kid',ic:'⚡',pos:null,d:'In the 4th quarter or overtime, down by 1 to 8 points: a little faster and better at everything.',k:'flame',col:'#fb923c',b:{spd:3,str:4,awr:4,skl:4},ds:'all4',sp:1.02,
  on:(me,c)=>(G.q>=4||G.ot)&&G.sc[1]-G.sc[0]>=1&&G.sc[1]-G.sc[0]<=8}];
const SSF={me:null,on:[],ds:{},prev:{},cd:{},lastOn:0,last:0};
const ssOwn=()=>{if(!R)return[];if(!Array.isArray(R.ssA))R.ssA=[];return R.ssA};
const ssFor=p=>SSA.filter(a=>!a.pos||a.pos.includes(p.g));
const ssCost=()=>80+60*ssOwn().length;
const ssLive=()=>feat('superstar')&&CAR()&&!!R.me&&!!(G&&G.live&&!G.drill&&!G.prac&&!G.chal&&!G.tut&&!G.rp)&&!!P&&G.phase=='play';
// which of your abilities are on right now
function ssNow(me){const own=ssOwn();if(!own.length||!me||me.gone)return[];const d=G.dir,gx=d>0?110:10,b=P.b,c={off:G.poss=='U',carry:b.st=='carry'&&b.c===me&&!P.kr&&!P.kk,ytg:(gx-P.L)*d,ytgMe:(gx-me.x)*d};
 return SSA.filter(a=>own.includes(a.id)&&(!a.pos||a.pos.includes(myPos()))).filter(a=>{try{return!!a.on(me,c)}catch(e){return false}})}
// ---------- in the game ----------
{const _st=step;step=function(dt,...a){if(!ssLive())return _st.call(this,dt,...a);const me=careerMe();if(!me||me.gone){SSF.on=[];SSF.me=null;return _st.call(this,dt,...a)}
 const on=ssNow(me),now=performance.now()/1000;SSF.me=me;SSF.on=on;const ds={};
 on.forEach(a=>{if(a.ds=='all5'||a.ds=='all4'){const v=a.ds=='all5'?5:4;for(const s in DSN)if(s!='spd')ds[s]=(ds[s]||0)+v}else for(const s in a.ds)ds[s]=(ds[s]||0)+a.ds[s];
  if(!SSF.prev[a.id]&&now-(SSF.cd[a.id]||-99)>6){SSF.cd[a.id]=now;try{ssxBurst(a.k,a.col,a.n,a.ic)}catch(e){}}});
 SSF.ds=ds;SSF.prev={};on.forEach(a=>SSF.prev[a.id]=1);if(on.length)SSF.lastOn=now;
 // the basic ratings on your own copy, and speed
 let sv=null,s0=me.spd,m=1;if(on.length){if(!me._ssk){me.sk=Object.assign({},me.sk);me._ssk=1}sv={};const bs={};on.forEach(a=>{for(const k in a.b)bs[k]=(bs[k]||0)+a.b[k];if(a.sp)m*=a.sp});
  for(const k in bs){if(k=='spd'){const v=me.sk.spd||60;m*=(5.6+Math.min(99,v+bs.spd)*.03)/(5.6+v*.03);continue}if(typeof me.sk[k]!='number')continue;sv[k]=me.sk[k];me.sk[k]=Math.min(99,me.sk[k]+bs[k])}
  if(m!==1)me.spd=s0*m}
 const sc0=G.sc[0];let r;
 try{r=_st.call(this,dt,...a)}finally{if(sv)for(const k in sv)me.sk[k]=sv[k];if(m!==1&&me.spd)me.spd=s0+(me.spd-s0*m)}
 try{if(G&&G.sc[0]>sc0&&now-SSF.lastOn<2.5&&now-(SSF.cele||0)>3){SSF.cele=now;const a=on[0]||SSA.find(x=>SSF.cd[x.id]&&now-SSF.cd[x.id]<10)||SSA[0];ssxCele([a.col,'#facc15','#ffffff','#f472b6','#38bdf8'],'★ SUPERSTAR! ★')}}catch(e){}
 return r}}
{const _fs=fs;fs=function(p,s){const v=_fs(p,s);if(p&&p===SSF.me&&SSF.on.length&&G&&G.live){const b=SSF.ds[s];if(b)return Math.min(99,v+b)}return v}}
// a new play: abilities that are still on announce themselves again
{const _su=setup;setup=function(...a){SSF.prev={};SSF.on=[];SSF.ds={};return _su.apply(this,a)}}
// the glow under you while one is on, and where you are on the screen for the effects
{const _sp=sprite;sprite=function(p,t,...a){try{if(G&&G.live&&CAR()&&p&&p.pid===R.me&&!p.gone&&p===careerMe()){const s=P2(p.x,p.y),k=scY(p.y),z=34*k;
  const on=ssLive()?SSF.on:[];if(on.length)ssxAura(X,s[0],s[1],z,on[0].col,performance.now()/1000,on[0].k);else ssxMe(X,s[0],s[1],z)}}catch(e){}return _sp.call(this,p,t,...a)}}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&G.live&&!G.rp){const now=performance.now()/1000,dt=Math.min(.05,now-(SSF.last||now));SSF.last=now;
  if(ssLive())SSF.on.forEach(o=>ssxTrail(o.k,o.col,dt));ssxFrame(X)}}catch(e){console.error(e)}return r}}
// ---------- on the Upgrade your player page ----------
function ssBuy(id){const p=meRow(),a=SSA.find(x=>x.id==id);if(!p||!a||ssOwn().includes(id)||!ssFor(p).includes(a))return pupUI();const c=ssCost();
 if((R.xp||0)<c){PUP.msg=`Not enough XP yet: ${a.n} costs ${c}.`;PUP.ok=0;return pupUI()}R.xp-=c;ssOwn().push(id);addNews(`${p.n} unlocks the superstar ability ${a.n}.`);
 PUP.msg=`Superstar ability unlocked: ${a.n}. It works on its own when the moment comes.`;PUP.ok=1;save();pupUI()}
{const _pu=pupUI;pupUI=function(...a){const r=_pu.apply(this,a);try{if(!feat('superstar')||!pupOn()||VW.page!='upg')return r;const p=meRow(),d=document.querySelector('#modal .pupdash');if(!p||!d)return r;
  const own=ssOwn(),c=ssCost(),xp=R.xp||0,L=ssFor(p);
  const rows=L.map(s=>{const has=own.includes(s.id);return`<div class="ssrow ${has?'own':''}" style="--sc:${s.col}"><div class="ssic">${s.ic}</div><div class="sst"><b>${s.n}</b><span>${s.d}</span></div><div class="ssb">${has?'<span class="sson">Passive · on</span>':B(`ssBuy('${s.id}')`,`Unlock · ${c} XP`,xp>=c?'':'dim')}</div></div>`}).join('');
  const h=card(`Superstar abilities · ${own.filter(id=>L.some(s=>s.id==id)).length} of ${L.length}`,`<p class="small dim">Passive: they switch on by themselves in one very particular moment, with their own animation. Each one you unlock makes the next cost more.</p><div class="ssrows">${rows}</div>`);
  const f=d.firstElementChild;if(f)f.insertAdjacentHTML('afterend',h);else d.insertAdjacentHTML('afterbegin',h)}catch(e){console.error(e)}return r}}
(()=>{const s=document.createElement('style');s.textContent=`
.ssrows{display:grid;gap:8px}.ssrow{display:grid;grid-template-columns:40px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border-radius:8px;background:#ffffff08;border:1px solid #ffffff12}
.ssrow.own{border-color:var(--sc);box-shadow:inset 0 0 18px -8px var(--sc)}.ssic{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:18px;background:#0f1d15;border:2px solid var(--sc)}
.sst{display:flex;flex-direction:column;gap:2px}.sst span{font-size:12.5px;opacity:.85}.sson{color:var(--sc);font-weight:800;font-size:13px;white-space:nowrap}
.pupdash>.cardx:nth-child(2){grid-column:1/-1}`;document.head.appendChild(s)})();
