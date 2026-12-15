'use strict';
// Career mode, part 3 (football). Five switches on the Game features page (Career group):
//  - X-factor needs a hot streak: your unlocked X-factor only switches on in a game after you string good plays together
//    (for example 5 runs of 3+ yards in a row as a running back), and a bad play switches it off again.
//  - Potential limits your ratings: upgrades stop at your potential. Good games raise your potential, bad games lower it
//    (never below the rating you already have).
//  - Injuries heal during the playoffs, and in career mode you can play through an injury in a playoff game, so your
//    playoff games aren't simmed just because you got hurt late in the season.
//  - Flying camera: when your unit is off the field the game still fast-forwards, and you can fly the camera around with
//    WASD (Q/E or the mouse wheel to zoom, C to follow the ball again).
//  - Keep moving without the ball: hold a direction to move your player after the ball goes to someone else
//    (the QB after a handoff or a throw, a receiver after someone else catches it, a back who was blocking).
// This file wraps existing functions and leaves the originals alone. Load it after every other football file except lock.js.
{const add=[['Career','xfzone','X-factor needs a hot streak','Your unlocked X-factor only switches on during a game after a hot streak (QB: 4 completions in a row, RB: 5 runs or catches of 3+ yards in a row, WR/TE: 3 catches in a row, defense: 2-3 stops). A bad play switches it off. Turn this off to have it on all the time again.'],
 ['Career','potcap','Potential limits your ratings','Upgrades stop at your potential. Great games raise your potential, bad games lower it (never below what you already have). Simmed games don\'t change it.'],
 ['Career','poheal','Injuries heal during the playoffs','Every playoff round counts as a week for injuries. In career mode you can also play through an injury in a playoff game instead of having it simmed.'],
 ['Career','flycam','Flying camera when you\'re off the field','When your unit is off the field the game still fast-forwards, and you can fly the camera: WASD to move, Q/E or the mouse wheel to zoom, C to follow the ball again.'],
 ['Career','mvfree','Keep moving without the ball','Hold a direction to move your player after the ball goes to someone else: the QB after a handoff or a throw, a receiver after someone else catches it, a back who was blocking. Let go and he goes back to his assignment.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}

// =====================================================================================================
// what happened to you on a play: a grade (for potential) and a streak result (for the X-factor)
// =====================================================================================================
const XZR={QB:[4,'completions in a row'],RB:[5,'runs or catches of 3+ yards in a row'],WR:[3,'catches in a row'],TE:[3,'catches in a row'],
 DL:[2,'stops (sack, tackle for 3 yards or less, pick, breakup)'],LB:[3,'stops (sack, tackle for 3 yards or less, pick, breakup)'],S:[3,'stops (sack, tackle for 3 yards or less, pick, breakup)'],CB:[2,'stops (pick, breakup, tackle for 3 yards or less)']};
const xzRule=g=>XZR[g]||[3,'good plays in a row'];
function xzS(){if(!G)return null;if(!G.xz)G.xz={n:0,on:0,g:0,inv:0,f:0};return G.xz}
// k = how the play ended, x = where. Returns null when you weren't involved, else {g:grade, s:'up'|'reset'|'bad'|null}
function xzEval(k,x){const me=careerMe();if(!me||!P||P.kk||P.kr||G.two||P.knl||P.spk||autoMode())return null;
 const d=G.dir,L=P.L,b=P.b,gain=k=='td'?Math.round(((d>0?110:10)-L)*d):Math.round(((x==null?L:x)-L)*d),fum=!!P.xzF;
 const off=G.poss=='U'&&P.off.includes(me),def=G.poss=='C'&&P.def.includes(me);if(!off&&!def)return null;
 if(off){
  if(fum&&k!='td')return{g:-2,s:'bad'};
  if(me===P.off[0]&&P.passer===me){                                     // you threw it
   if(k=='int')return{g:-2,s:'bad'};
   if(k=='inc')return{g:-.5,s:'reset'};
   if(P.rec&&(k=='tackle'||k=='td'))return{g:1+(k=='td'?1:0)+(gain>=20?.5:0),s:'up'};
   return null}
  if(k=='sack'&&me===P.off[0])return{g:-1,s:'bad'};
  if(P.rusher===me&&!P.rec){                                             // you ran it
   const g=(gain>=5?1:gain>=3?.5:gain>=1?0:-1)+(k=='td'?1:0);
   if(me===P.off[0])return{g,s:null};                                   // QB runs: grade only
   return{g,s:gain>=3||k=='td'?'up':gain<=0?'bad':'reset'}}
  if(P.rec===me){const g=1+(gain>=15||k=='td'?1:0);                    // you caught it
   if(myPos()=='RB')return{g,s:gain>=3||k=='td'?'up':'reset'};return{g,s:'up'}}
  if(b&&b.tgt===me){if(k=='int')return{g:-1,s:'bad'};if(k=='inc')return{g:-.5,s:'reset'}}
  return null}
 // defense
 if(k=='td'||(k!='inc'&&k!='int'&&gain>=20))return{g:-1,s:'bad'};       // big play or touchdown allowed
 if(k=='sack'&&P.tkl===me)return{g:2,s:'up'};
 if(k=='int'&&P.intBy===me)return{g:3,s:'up'};
 if(k=='tackle'&&P.tkl===me)return gain<=3?{g:1,s:'up'}:{g:.5,s:null};
 if(k=='inc'&&b&&b.tx!=null&&Math.hypot(me.x-b.tx,me.y-b.ty)<3)return{g:1,s:'up'};
 return null}
function xzMine(){const p=meRow();if(!p||!feat('xf'))return null;const x=XF[p.g];if(!x||R.xfOn!==x[0]||!(R.xfU||[]).includes(x[0]))return null;return x}
{const _ep=endPlay;endPlay=function(k,x){let r=null;try{if(CAR()&&G&&G.live&&P&&!P.over)r=xzEval(k,x)}catch(e){console.error(e)}
 const out=_ep.apply(this,arguments);
 try{if(r){const z=xzS(),xf=xzMine(),need=xzRule(myPos())[0];z.g+=r.g;z.inv++;let note='';
  if(r.s=='up'){z.n++;if(!z.on&&z.n>=need){z.on=1;z.f=3;if(xf&&feat('xfzone'))note=` X-FACTOR ON: ${xf[1]}!`}}
  else if(r.s=='reset'){if(!z.on)z.n=0}
  else if(r.s=='bad'){if(z.on&&xf&&feat('xfzone'))note=` X-factor lost.`;z.on=0;z.n=0}
  if(note&&G.msg&&!G.msg.includes(note.trim())){G.msg+=note;if(/ON/.test(note)){try{sfx('roar')}catch(e){}}}}}catch(e){console.error(e)}
 return out}}
// a fumble by you (the ball comes loose from your hands) is a bad play
{const _st=step;step=function(dt,...a){const r=_st.call(this,dt,...a);try{if(CAR()&&P&&P.b&&P.b.st=='loose'&&P.b.fum&&P.b.fum.pid===R.me)P.xzF=1}catch(e){}return r}}
// the X-factor only counts while you're in the zone
{const _xm=xfMe;xfMe=function(id){const r=_xm(id);if(!r||!feat('xfzone'))return r;const z=G&&G.xz;return z&&z.on?r:null}}

// =====================================================================================================
// potential: upgrades stop there; it goes up after great games and down after bad ones
// =====================================================================================================
const potOn=()=>feat('potcap')&&CAR()&&!!R.me;
const potNm=(p,k)=>({spd:'speed',str:'strength',awr:'awareness',skl:{QB:'accuracy',RB:'hands',WR:'hands',TE:'hands',DL:'pass rush',LB:'tackling',CB:'coverage',S:'coverage'}[p.g]||'skill'})[k];
{const _up=upgrade;upgrade=function(k){try{if(potOn()){const p=meRow();if(p&&p.sk[k]>=p.mx[k]){R.potMsg=`Your ${potNm(p,k)} is at your potential (${p.mx[k]}). Play well to raise it.`;return careerHub()}}}catch(e){console.error(e)}return _up.apply(this,arguments)}}
if(typeof dsUp=='function'){const _du=dsUp;dsUp=function(p,gk,n,noCap){try{if(noCap&&potOn()&&p&&p.id===R.me)noCap=false}catch(e){}return _du.call(this,p,gk,n,noCap)}}
if(typeof dsCarUp=='function'){const _dc=dsCarUp;dsCarUp=function(gk){try{const p=meRow();if(potOn()&&p&&typeof dsRoom=='function'){dsSync(p);if(dsRoom(p,gk)<=0){R.dsLast=`${DGRP[gk][0]} is at your potential. Play well to raise it.`;return careerHub()}}}catch(e){console.error(e)}return _dc.apply(this,arguments)}}
// off-the-field choices that give +1 to a rating: at your potential you get XP instead
{const _ev=evtPick;evtPick=function(i){let p=null,k=null,s0=0,m0=0;try{if(potOn()){const e=EVT.find(x=>x[0]==R.evt);p=meRow();k=e&&e[2][i]&&e[2][i][1].sk;if(p&&k){s0=p.sk[k];m0=p.mx[k]}}}catch(e){}
 if(!(p&&k&&s0>=m0))return _ev.apply(this,arguments);
 const was=careerHub;careerHub=function(){};try{_ev.apply(this,arguments)}finally{careerHub=was}
 p.sk[k]=s0;p.mx[k]=m0;R.xp=(R.xp||0)+8;R.potMsg=`Your ${potNm(p,k)} is at your potential, so the extra work became +8 XP.`;save();return careerHub()}}
// after a game you played (not simmed): raise or lower your potential
function potGame(){const p=meRow(),z=G&&G.xz;if(!p||!z||!z.inv)return'';const g=z.g;
 const up=g>=6?2:g>=3?1:0,dn=g<=-6?2:g<=-3?1:0;if(!up&&!dn)return'';const key=(XF[p.g]||[0,0,0,'skl'])[3],got=[];
 if(up){for(let i=0;i<up;i++){const c=ST.filter(k=>p.mx[k]<99);if(!c.length)break;const w=c.map(k=>k==key?3:1);let r=rnd()*w.reduce((a,b)=>a+b,0),k=c[0];for(let j=0;j<c.length;j++){r-=w[j];if(r<=0){k=c[j];break}}p.mx[k]++;got.push(`+1 ${potNm(p,k)}`)}}
 else{for(let i=0;i<dn;i++){const c=ST.filter(k=>p.mx[k]>p.sk[k]);if(!c.length)break;const k=c.sort((a,b)=>(p.mx[b]-p.sk[b])-(p.mx[a]-p.sk[a]))[0];p.mx[k]--;got.push(`-1 ${potNm(p,k)}`)}}
 try{if(typeof dsSync=='function'&&typeof DS2=='function'&&DS2())dsSync(p)}catch(e){}
 if(!got.length)return up?'':' Potential held (a rough game, but you are already at it).';
 return ` Potential ${got.join(', ')} (${up?(up>1?'great game':'good game'):(dn>1?'rough game':'off game')}).`}
{const _cx=careerXP;careerXP=function(s,won,sim,...a){const r=_cx.call(this,s,won,sim,...a);try{if(!sim&&potOn()&&G&&G.xz){const t=potGame();if(t){R.lastXP=(R.lastXP||'')+t;R.potMsg=t.trim()}}}catch(e){console.error(e)}return r}}

// =====================================================================================================
// playoffs: injuries heal each round, and in career you can play through an injury
// =====================================================================================================
const poHeal=()=>{if(!feat('poheal')||!R||!R.lg||!R.lg.po)return;R.pl.forEach(p=>{if(p.inj>0&&!(p.inj>=1000))p.inj--})};
{const _pr=poRound;poRound=function(...a){try{poHeal()}catch(e){}return _pr.apply(this,a)}}
{const _ba=byeAdvance;byeAdvance=function(...a){try{poHeal()}catch(e){}return _ba.apply(this,a)}}
function cpPlayHurt(){const p=meRow();if(!p||!p.inj||!R.lg.po||G&&G.live)return careerHub();R.ptI=p.inj;p.inj=0;save();startGame()}
{const _pn=playNext;playNext=function(...a){try{const p=CAR()&&meRow();if(feat('poheal')&&p&&p.inj&&R.lg.po&&!R.stage&&nextOpp()>=0&&!(G&&G.live))return cpPlayHurt()}catch(e){console.error(e)}return _pn.apply(this,a)}}
function cpHurtBack(){if(R&&R.ptI!=null&&!(G&&G.live)){const p=meRow();if(p)p.inj=Math.max(p.inj||0,R.ptI-1);delete R.ptI;save()}}
{const _eg=endGame;endGame=function(...a){const hurt=R&&R.ptI!=null&&CAR();if(!hurt)return _eg.apply(this,a);
 const was=lobby;let go=0;lobby=function(){go=1};try{_eg.apply(this,a)}finally{lobby=was}cpHurtBack();if(go)lobby()}}

// =====================================================================================================
// the career home page: potential on the upgrade card, the streak rule on the X-factor card, play hurt in the playoffs
// =====================================================================================================
{const _ch=careerHub;careerHub=function(...a){try{cpHurtBack()}catch(e){}const r=_ch.apply(this,a);try{if(!CAR()||!R.me||(G&&G.live))return r;const p=meRow(),m=$('modal');if(!p||!m)return r;
 const secs=[...m.querySelectorAll('section.cardx')],sec=t=>secs.find(s=>t.test((s.querySelector('h4')||{}).textContent||''));
 if(potOn()){const up=sec(/Upgrade yourself/);if(up){
   up.querySelectorAll('button').forEach(b=>{const oc=b.getAttribute('onclick')||'';let mm=oc.match(/^upgrade\('(\w+)'\)/);
    if(mm){const k=mm[1],td=b.closest('tr'),v=td&&td.querySelector('td.num b');if(v&&!v.dataset.pot){v.dataset.pot=1;v.insertAdjacentHTML('afterend',`<span class="dim"> / ${p.mx[k]}</span>`)}
     if(p.sk[k]>=p.mx[k]){b.textContent='At potential';b.className='dim';b.setAttribute('onclick',`upgrade('${k}')`)}return}
    mm=oc.match(/^dsCarUp\('(\w+)'\)/);if(mm&&typeof dsRoom=='function'){const gk=mm[1],I=PSI[p.g],L=DGRP[gk][1].filter(s=>I[s]!=null),pa=Math.round(L.reduce((a,s)=>a+p.dm[I[s]],0)/L.length),td=b.closest('tr'),v=td&&td.querySelector('td.num b');
     if(v&&!v.dataset.pot){v.dataset.pot=1;v.insertAdjacentHTML('afterend',`<span class="dim"> / ${pa}</span>`)}if(dsRoom(p,gk)<=0){b.textContent='At potential';b.className='dim'}}});
   up.insertAdjacentHTML('beforeend',`<p class="small">Upgrades stop at your potential (the number after the slash). Great games raise it, bad games lower it.${R.potMsg?` <b>${esc(R.potMsg)}</b>`:''}</p>`)}}
 if(feat('xfzone')&&feat('xf')){const xs=sec(/^X-factor/);if(xs){const ru=xzRule(p.g);xs.insertAdjacentHTML('beforeend',`<p class="small">In games it switches on after a hot streak: ${ru[0]} ${ru[1]}. A bad play switches it off.</p>`)}}
 if(feat('poheal')&&R.lg.po&&p.inj&&nextOpp()>=0){const sb=[...m.querySelectorAll('button')].find(b=>(b.getAttribute('onclick')||'')=='simGame()');
  if(sb&&!m.querySelector('[data-hurt]'))sb.insertAdjacentHTML('beforebegin',`<button class="go" data-hurt="1" onclick="cpPlayHurt()">Play through the injury</button>`)}
 }catch(e){console.error(e)}return r}}

{const _sg=startGame;startGame=function(...a){try{if(R)R.potMsg=null}catch(e){}return _sg.apply(this,a)}}

// =====================================================================================================
// flying camera while your unit is off the field (the game keeps fast-forwarding)
// =====================================================================================================
const FC={on:0,x:60,y:26.6,z:1,follow:1,t:0};
const fcOn=()=>{try{return feat('flycam')&&CAR()&&G&&G.live&&P&&P.b&&autoMode()&&$('modal').hidden&&G.phase!='replay'&&!G.rp}catch(e){return false}};
function fcBall(){const b=P.b;if(G.phase=='play'||G.phase=='kick'){const c=b.st=='carry'&&b.c?b.c:null;return c?[c.x,c.y]:[b.x,b.y]}return[P.L,26.6]}
function fcTick(dt){const on=fcOn();if(on&&!FC.on){FC.on=1;FC.follow=1;FC.z=1;FC.x=camC();FC.y=26.6;FC.t=4}if(!on){FC.on=0;return false}
 const k=n=>keys[n]?1:0,mx=k('d')-k('a'),my=k('s')-k('w'),mz=k('e')-k('q');
 if(mx||my||mz)FC.follow=0;
 const sp=55/FC.z;FC.x=clamp(FC.x+mx*sp*dt,-5,125);FC.y=clamp(FC.y+my*sp*.7*dt,0,FW);FC.z=clamp(FC.z*Math.exp(mz*1.6*dt),1,3.2);
 if(FC.follow){const t=fcBall(),a=1-Math.exp(-dt*4);FC.x+=(t[0]-FC.x)*a;FC.y+=(t[1]-FC.y)*a}
 FC.t=Math.max(0,FC.t-dt);
 camX=clamp(FC.x-48,-2,26);
 if(FC.z>1.002){const s=P2(FC.x,FC.y,0),z=FC.z;CZ.z=z;CZ.fx=(z*s[0]-W/2)/(z-1);CZ.fy=(z*s[1]-H/2)/(z-1)}else CZ.z=1;
 CZ.lb=0;return true}
{const _ct=camTick;camTick=function(dt){let f=false;try{f=fcTick(dt)}catch(e){console.error(e)}if(f)return;return _ct(dt)}}
{const _cg=camTgt;camTgt=function(b,L){if(FC.on&&fcOn())return FC.x;return _cg(b,L)}}
{const _cw=pcWant;pcWant=function(...a){if(fcOn())return false;return _cw.apply(this,a)}}
addEventListener('keydown',e=>{try{if(e.key.toLowerCase()=='c'&&!e.repeat&&fcOn()){FC.follow=1;FC.t=2}}catch(x){}});
C.addEventListener('wheel',e=>{try{if(!fcOn())return;e.preventDefault();FC.follow=0;FC.z=clamp(FC.z*Math.exp(-e.deltaY*.0015),1,3.2)}catch(x){}},{passive:false});
// a small label: the camera controls while you watch, your X-factor streak while you play
let XZB=null;
function xzBar(){if(!XZB){XZB=document.createElement('div');XZB.id='xzb';XZB.style.cssText='position:fixed;left:12px;bottom:12px;z-index:6;pointer-events:none;font:bold 13px sans-serif;color:#fff;background:#0b1626d9;border:1px solid #ffffff33;border-radius:8px;padding:6px 10px;display:none;max-width:46vw';document.body.appendChild(XZB)}return XZB}
setInterval(()=>{try{const e=xzBar();let t='',hot=0;
 if(G&&G.live&&CAR()&&$('modal').hidden){
  if(fcOn())t=`Flying camera · WASD move · Q/E or wheel zoom · C ${FC.follow?'(following the ball)':'follow the ball'}`;
  else if(feat('xfzone')){const x=xzMine(),z=G.xz||{n:0,on:0};if(x){const ru=xzRule(myPos());if(z.on){t=`X-FACTOR ON · ${x[1]}`;hot=1}else t=`X-factor ${x[1]}: ${Math.min(z.n,ru[0])}/${ru[0]} ${ru[1]}`}}}
 e.style.display=t?'':'none';if(t&&e.textContent!==t)e.textContent=t;e.style.borderColor=hot?'#facc15':'#ffffff33';e.style.color=hot?'#facc15':'#fff'}catch(x){}},250);

// =====================================================================================================
// keep moving without the ball: hold a direction and your player follows it instead of his assignment
// =====================================================================================================
{const _st=step;step=function(dt,...a){let me=null,sv=null;
 try{if(feat('mvfree')&&CAR()&&G&&G.live&&!G.drill&&G.phase=='play'&&P&&!P.over&&!P.kk&&!P.kr&&G.poss=='U'&&!autoMode()){const m=careerMe(),b=P.b;
  if(m&&P.off.includes(m)&&!m.fall&&!m.gone&&!m.eng&&!(b.st=='carry'&&b.c===m)&&!(b.st=='qb'&&m===P.off[0])&&!(b.st=='air'&&b.tgt===m)&&b.st!='loose'&&b.st!='dead'){me=m;sv=[m.x,m.y]}}}catch(e){}
 const r=_st.call(this,dt,...a);
 try{if(me&&P&&!P.over&&!me.eng&&!me.fall){const[ix,iy,im]=inp();if(im){me.x=sv[0];me.y=sv[1];mv(me,me.x+ix*5,me.y+iy*5,me.spd,dt);me.x=clamp(me.x,-5,125);me.y=clamp(me.y,.3,FW-.3)}}}catch(e){console.error(e)}
 return r}}
