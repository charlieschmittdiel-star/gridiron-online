'use strict';
// Speeding and fame (Neighborhood). Uses the speeding rules from police.js: spdOver() is how many mph over the limit you
// are, and more than SPD.slack over counts as speeding.
//  - while you speed, a fame streak builds up (it shows under your car), quicker the faster you go. Slow down again and
//    it's yours. SPF.cap fame a week at most
//  - crash, or get a police ticket, and the streak is gone. Outrun the police and you keep it
//  - every crash costs fame on top of that, more for a harder one. Bouncing around right after a crash counts as one crash
// Speedway races don't count either way: they have their own prizes.
// Wraps hdStep, hdCrash, plCharge, hdCarUI, hoodClose and hdHide. Load it after police.js.
{const add=[['Career','speedfame','Neighborhood speeding fame','Speeding around town earns you fame. Crashing costs you some.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const SPF={base:.04,per:.0015,max:.14,              // fame a second = base + per for every mph over, up to max
 cap:5,rest:1.5,min:.1,                             // most fame from speeding in a week; seconds of slowing down before you get the streak; smallest streak that counts
 hit:160,cost:240,lo:.5,hi:3,again:4};              // crashes: slowest one that counts, fame lost = impact / cost between lo and hi, seconds before the next one counts
const sfOn=()=>feat('speedfame')&&feat('cars');
const sfNum=v=>String(Math.round(v*10)/10);
function sfWeek(){const h=HDS();if(!h.spf||h.spf.wk!==h.wk)h.spf={wk:h.wk,n:0};return h.spf}
function sfLeft(){return Math.max(0,SPF.cap-sfWeek().n)}
// the streak is yours
function sfBank(){const s=HD&&HD.sf;if(!s||!s.p)return;const v=Math.round(Math.min(s.p,sfLeft())*10)/10;HD.sf=null;if(v<SPF.min)return;
 const w=sfWeek();w.n=Math.round((w.n+v)*10)/10;fameAdd(v);save();hdToast(`People love a fast car! +${sfNum(v)} fame${sfLeft()<SPF.min?'. That\'s all speeding gets you this week.':''}`)}
function sfStep(dt){if(!HD)return;if(HD.sfC>0)HD.sfC-=dt;if(!sfOn()||HD.rc||HD.pan)return;
 const o=spdOver();
 if(o>SPD.slack&&!HD.burn){const left=sfLeft();if(left<SPF.min)return;const s=HD.sf=HD.sf||{p:0,off:0};s.off=0;s.p=Math.min(left,s.p+Math.min(SPF.max,SPF.base+SPF.per*o)*dt)}
 else if(HD.sf&&!HD.cop&&(HD.sf.off+=dt)>SPF.rest)sfBank()}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{sfStep(dt)}catch(e){console.error(e)}return r}}
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){const r=_cr.call(this,C,imp,...a);
  try{if(HD&&HD.drive&&!HD.rc&&sfOn()&&imp>SPF.hit&&!(HD.sfC>0)){HD.sfC=SPF.again;const s=HD.sf,had=s&&s.p>=SPF.min;HD.sf=null;
    const v=Math.min(fame(),Math.round(clamp(imp/SPF.cost,SPF.lo,SPF.hi)*10)/10);if(v>0){fameAdd(-v);save()}
    if((v>0||had)&&!HD.burn)hdToast((HD.cop&&HD.cop.tm==0?'🚨 Police! Stop the car. ':'')+`${v>0?`Everyone saw that crash. -${sfNum(v)} fame`:'Crash!'}${had?`${v>0?', and your':' Your'} speeding streak is gone`:''}.`)}}catch(e){console.error(e)}return r}}
// a ticket, handed over or mailed, ends the streak
{const _pc=plCharge;plCharge=function(...a){try{if(HD)HD.sf=null}catch(e){}return _pc.apply(this,a)}}
// leaving the map with a streak running: you get it, unless the police are after you
{const _hc=hoodClose;hoodClose=function(...a){try{if(HD&&!HD.cop&&sfOn())sfBank()}catch(e){console.error(e)}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{if(HD&&!HD.cop&&sfOn())sfBank()}catch(e){console.error(e)}return _hh.apply(this,a)}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const s=HD&&HD.sf,C=HD&&HD.car;if(s&&C&&!HD.pan&&!HD.rc&&s.p>=SPF.min)hdBubble(g,C.x,C.y+70,`🔥 +${sfNum(s.p)} fame`)}catch(e){}return r}}
