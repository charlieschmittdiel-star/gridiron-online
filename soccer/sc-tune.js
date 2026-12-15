'use strict';
// Settings additions for Pitch Lab:
//  Timing sliders: how fast the shot power bar fills, the free kick / corner / penalty power bar, and the pass power
//   (lower = slower and easier to control).
//  Sandbox mode (cheat): every transfer goes through. Clubs always sell (as long as they keep 12 players), you can
//   buy even when you don't have the money (your transfer money just drops to 0), and any club will buy your players
//   even if it can't really afford them. Squad limits still count. Only for the save you turn it on in.
// Wraps meterStep, spStep, fcPenStep, penStep, hStep, setUI, buyOK, buyUI and sellUI.
const scMt=()=>clamp(ltNum('sMtSpd',1),.4,2.5);
{const _ms=meterStep;meterStep=function(dt){return _ms(G&&G.meter&&!G.auto?dt*scMt():dt)}}
const scSet=()=>clamp(ltNum('sSetSpd',1),.4,2.5),scPass=()=>clamp(ltNum('sPassSpd',1),.4,2.5);
// set pieces and penalties: the hold timer runs faster or slower (the game adds dt itself; this adds the difference)
if(typeof spStep=='function'){const _sp=spStep;spStep=function(dt){const sp=G&&G.sp,h=sp&&sp.user&&sp.hold;const r=_sp(dt);if(h&&G.sp===sp&&sp.hold===h)h.t+=dt*(scSet()-1);return r}}
if(typeof fcPenStep=='function'){const _fp=fcPenStep;fcPenStep=function(dt){const pn=G&&G.pen,h=pn&&pn.hold;const r=_fp(dt);if(h&&G.pen===pn&&pn.hold===h)h.t+=dt*(scSet()-1);return r}}
if(typeof penStep=='function'){const _pe=penStep;penStep=function(dt){const P=G&&G.pen,m=P&&P.meter;const r=_pe(dt);if(m&&G.pen===P&&P.meter===m)m.t+=dt*(scSet()-1);return r}}
{const _hs=hStep;hStep=function(dt){const pm=G&&G.pm;const r=_hs(dt);if(pm&&G&&G.pm===pm)pm.t+=dt*(scPass()-1);return r}}
{const _su=setUI;setUI=function(){_su();try{const m=document.querySelector('.main');if(!m)return;m.insertAdjacentHTML('beforeend',`<div class="card lt-card"><h3>Timing</h3>
  ${ltSlider('sMtSpd','Shot power speed',.5,2,.05,1,'How fast the power bar fills while you hold Shoot. Lower is slower and easier to control.',['Slower','Faster'])}
  ${ltSlider('sSetSpd','Set piece and penalty power speed',.5,2,.05,1,'Free kicks, corners, throw-ins and penalties.',['Slower','Faster'])}
  ${ltSlider('sPassSpd','Pass power speed',.5,2,.05,1,'How fast pass power builds while you hold a pass.',['Slower','Faster'])}</div>
  <div class="card lt-card"><h3>Cheats</h3>${ltSbxHTML('hSave','Every transfer goes through: clubs always sell, you can buy without enough money (your transfer money drops to 0), and any club will buy your players. Only for this save.')}</div>`)}catch(e){}}}
{const _bo=buyOK;buyOK=function(p){const r=_bo(p);if(r===true||!ltSbx())return r;if(/full/i.test(r))return r;if(teamPl(p.tid).length<=12)return'They need at least 12 players, even in Sandbox mode.';return true}}
{const _bu=buyUI;buyUI=function(id){const p=R.pl.find(q=>q.id===id);if(!p||!ltSbx())return _bu(id);const fee=valueOf(p),short=Math.max(0,fee-R.cash);R.cash+=short;
  try{_bu(id)}finally{if(p.tid!==0)R.cash-=short;else{R.cash=Math.max(0,R.cash);hSave()}}}}
let SCDEF=0,SCPEND=0;{const _hs=hSave;hSave=function(...a){if(SCDEF){SCPEND=1;return}return _hs.apply(this,a)}}
{const _se=sellUI;sellUI=function(id){const p=R.pl.find(q=>q.id===id);if(!p||!ltSbx())return _se(id);const v=sellValue(p);R.t.forEach((t,i)=>{if(i)t.bud+=v});SCDEF=1;SCPEND=0;
  try{_se(id)}finally{R.t.forEach((t,i)=>{if(i)t.bud=Math.max(0,t.bud-v)});SCDEF=0;if(SCPEND){SCPEND=0;hSave()}}}}
