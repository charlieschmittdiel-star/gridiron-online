'use strict';
// Hardwood Lab online, both players on the game's own screen: basketball's part of cview.js (online/hoops.html, after it).
// CVG says which values of the game belong to a side, to a person, or are places on the court; below it, the rules that
// have to run on the right person's side.
const CVG={W:94,H:50,mrate:1,
 // how fast a player gets going and stops (moveAll in h-game.js), feet per second each second
 acc:e=>78+((e.p.sk.acc||60)-60)*.75,
 // two values each, one per team / a team's number / objects with a team's number in k / the same on the ball
 pair:['sc','tf','to','dir','tm','bench','rot','qs','calls','plan','znB','spPos'],side:['poss','lastTouch','tipWin'],kof:['run','oobNext','swat'],ball:['k','lt','reb'],
 // one person's own: his meter, his messages and hints, whether he steers
 priv:['meter','lastMeter','ctlInput','wantFT','mwF','mwM','mwCap','d10','relFx','ct','msg','msgT','hints','heldT','drT','lastA','sqT','bphSw','subNext','sgT','sgC'],
 // drawn from the page's own copy: not sent
 skip:new Set(['hints','heldT','drT','lastA','sqT','subNext','sgT','sgC','bphSw','mwM','cv']),
 as:[true,undefined],priR:['offer','cset'],keep:['subSwap','callTO'],local:/^KeyH$/,
 // messages about what you did yourself (nobody else gets them)
 mine:/^(Perfect (release|layup|dunk)|Offense:|Defense:|Coach:|You can call|Screen called off|5 seconds:)|sets a screen$|comes to set a screen/,
 // a message that says something else to each: [this side's words, the other's]
 two(t){if(!/still your ball/.test(t))return null;const w=['Out of bounds, still your ball','Out of bounds, still their ball'];return G.oobNext&&G.oobNext.k===1?w.reverse():w},
 flip(g,v){
  const r=g.b&&g.b.shotRef;if(r&&!(g.shots||[]).includes(r))r.k=cvK(r.k);
  const x=v.x,d=x.DT||(x.DT={});for(const k of['down','up','eat']){const a=DT[k];DT[k]=d[k];d[k]=a}   // the double tap (h-shot3.js)
  const c=R.cset;R.cset=x.cset;x.cset=c},   // the host's own drawn play is the host's
 // a friend takes over a team the computer coached: the normal starting calls
 start(){if(!G._cvs){G._cvs=1;G.calls[1]={o:'motion',d:'man'};G.plan[1]=null}},
 // one step of the game does some things for "your" player only: the same for the other person
 before(){const m=CVW.v.p.meter,e=m&&m.e;return e?{e,runK:e.runK,fadeDir:e.fadeDir}:null},
 after(dt,s){
  // your closest man goes for a loose ball (couch mode leaves this out)
  const near=()=>{const b=G.b;if(!bphOn()||G.phase!='live'||b.st!='loose'||b.scoop||!(b.t>.15))return;
   const d=e=>Math.hypot(e.x-b.x,e.y-b.y),c=G.ctl,my=onT(0).filter(x=>!x.fouledOut).sort((p,q)=>d(p)-d(q))[0];
   if(my&&c!==my&&(!c||d(c)>d(my)+2.5)){G.ctl=my;G.bphSw=(G.bphSw||0)+1}};
  near();
  cvIn(1,()=>{near();
   if(G.msgT>0)G.msgT-=dt;const m=G.meter,c=G.ctl;
   if(s&&m&&m.e===s.e){if(s.runK&&!s.e.runK)s.e.runK=s.runK;if(s.fadeDir&&!s.e.fadeDir)s.e.fadeDir=s.fadeDir}
   if(jrOn(m)){const e=m.e,v=m.t/MT;e.z=jrZ(e,v);e.vz=0;e._mj={v}}
   if(c&&c.cd&&c.cd.fk>0)c.cd.fk-=dt;
   if(G.ct&&!(m&&m.e===G.ct.e)&&!(G.b.st=='held'&&G.b.h===G.ct.e))G.ct=null;
   if(G.relFx&&G.relFx.t>0)G.relFx.t-=dt;
   if(G.d10&&!m&&!(G.lastMeter&&G.lastMeter.t>0))G.d10=null;
   if(icMine()){const b=G.b;b.ict=(b.ict||0)+dt;b.pick=icPick(b);G.ctl=b.e}})},
 meter:()=>G.meter||(G.ft&&G.ft.meter)||null,
 // (a free throw's meter is the shooter's: it stands still while the other side's meter runs)
 unmeter(){const f=G.ft;if(!f||!f.e||f.e.t===0)return null;G.ft=null;return()=>{if(!G.ft)G.ft=f}},
 sub(o,i){subSwap(o,i)},
 set(m){
  const c=G.calls&&G.calls[0];if(c){if(typeof m.o=='string'&&Object.hasOwn(OSETS,m.o))c.o=m.o;if(typeof m.d=='string'&&Object.hasOwn(DSETS,m.d))c.d=m.d}
  if(typeof m.p=='string'&&Object.hasOwn(PLANS,m.p))G.plan[0]=m.p;if(m.to)callTO(0)},
 // Player 2's picture: turned half round
 turn(k,v){
  if(k=='e.vx'||k=='e.vy'||k=='e.hitX')return cvN(v);
  if(!v||typeof v!='object')return v;
  switch(k){
   case'G.dir':return v.map(cvN);
   case'G.b':cvP(v,['sx','tx','hx'],['sy','ty']);cvV(v,'vx','vy');cvP(v.shotRef,['x','hx'],['y']);cvV(v.drop,'vx','vy');
    if(v.fx){const to=o=>{if(o&&Array.isArray(o.to)){o.to[0]=cvX(o.to[0]);o.to[1]=cvY(o.to[1])}};to(v.fx);if(Array.isArray(v.fx.segs))v.fx.segs.forEach(to);if(v.fx.roll)v.fx.roll.a0=cvA(v.fx.roll.a0)}return v;
   case'G.shots':v.forEach(s=>cvP(s,['x','hx'],['y']));return v;
   case'G.ct':cvP(v,['ex'],['ey']);if(Array.isArray(v.defs))v.defs.forEach(d=>cvP(d,['x'],['y']));return v;
   case'G.ftDrop':cvV(v.drop,'vx','vy');return cvP(v,['x','hx'],['y']);
   case'G.fFlash':case'e.ofs':case'e.scr2':case'e.sh0':case'e.t3s':return cvP(v,['x'],['y']);
   case'e.dk':return cvP(v,['x0','tx'],['y0','ty']);
   case'e.dash':case'e.fadeV':return cvV(v,'x','y');
   case'e.mv':if(Array.isArray(v.fr))v.fr=v.fr.map(cvN);return v}
  return v},
 frame:f=>({...f,e:f.e.map(a=>[a[0],cvK(a[1]),cvX(a[2]),cvY(a[3]),a[4],cvA(a[5]),a[6],cvN(a[7]),cvN(a[8]),...a.slice(9)]),b:[f.b[0],cvX(f.b[1]),cvY(f.b[2]),...f.b.slice(3)],sc:[f.sc[1],f.sc[0]]}),
 // ---------- Player 2's page ----------
 guest(){subSwap=(o,i)=>{gp2Send({t:'sub',o,i});return true};callTO=()=>{gp2Send({t:'set',to:1});return true}},
 fresh(){if(!G.hints)G.hints={}},
 sig(){const c=G.calls&&G.calls[0]||{};return JSON.stringify({o:c.o,d:c.d,p:G.plan&&G.plan[0]||0})},
 ui(f){if(f=='half'){G.paused=true;halfUI()}else if(f=='to'){G.paused=true;toUI()}},
 phase(p){if(p=='dead')subAsk()},   // "Coach: time for a change", at a whistle
 subSig:()=>$('modal').querySelector('.sbwrap')?G.ent.map(e=>e.p&&e.p.id).join()+'|'+(G.bench&&G.bench[0]):'',
 subDraw(){subDraw()},
 meterIn(k,v){if(k=='G.meter')return v&&typeof v.t=='number'?v:null;if(k=='G.ft')return v&&v.meter&&typeof v.meter.t=='number'?{t:v.meter.t,ft:1}:null},
 meterKey:c=>c=='Space',
 meterPut(t,raw){
  if(raw.ft){if(G.ft){if(!G.ft.meter)G.ft.meter={t};G.ft.meter.t=t}return}
  if(!G.meter)G.meter=golDec(raw);G.meter.t=t},
 meterHold(t){if(G.meter){G.meter.t=t;return true}if(G.ft&&G.ft.meter){G.ft.meter.t=t;return true}return false}};

// drawn with the host's team numbers: the same building on both screens
cvReals(['drawArena','drawCourt','drawBody']);

// ---------- rules, each on the side of the person it is about ----------
cvBy(['offAI','defAI','shoot','passTo','catchBall','stealTry','pumpFake','startMove','mvResolve','counter','dunkGo','ctStart','intFoul','poke'],cvT);
cvBy(['inbStep'],()=>G.b&&G.b.k);
cvBy(['ftStep'],()=>G.ft&&G.ft.e&&G.ft.e.t);
cvBy(['moveAll'],()=>G.b&&G.b.st=='held'&&G.b.h?G.b.h.t:0);   // (the ball handler at the line: his own stick says if he walks out)
cvByK(['giveBall','callTO']);
// a player somebody steers doesn't jump by himself: not at a shot or a fake while he moves, not for a rebound
const cvStill=(o,fn)=>{const s=o?[o.z,o.vz,o.bite,o.act]:null,r=fn();if(s&&!(s[0]>0)&&o.z>0)[o.z,o.vz,o.bite,o.act]=s;return r};
for(const n of['shoot','pumpFake']){const f=globalThis[n];globalThis[n]=function(e,...a){
 if(!cvOn()||!e)return f.call(this,e,...a);const c=G.ctl,o=cvOther();   // the man on the other team, if his person is moving him
 return cvStill(c&&c.t!==e.t?G.ctlInput?c:null:o&&o.t!==e.t&&CVW.v.p.ctlInput?o:null,()=>f.call(this,e,...a))}}
{const f=ballStep;ballStep=function(...a){return cvOn()?cvStill(cvOther(),()=>f.apply(this,a)):f.apply(this,a)}}
// two people: the computer coaches neither team
{const f=cpuCall;cpuCall=function(...a){return cvOn()?undefined:f.apply(this,a)}}
{const f=subs;subs=function(...a){
 if(!cvOn())return f.apply(this,a);
 for(const s of[0,1])cvIn(s,()=>cvHide(()=>{const b=G.bench[1];G.bench[1]=[];try{f.apply(this,a)}finally{G.bench[1]=b}}))}}
// slow motion when it is a big moment for either of them
{const f=smWant;smWant=function(...a){return cvOn()?Math.min(f.apply(this,a),cvIn(CVW.f^1,()=>f.apply(this,a))):f.apply(this,a)}}
// halftime: your plan on your screen, theirs on theirs
{const f=endQuarter;endQuarter=function(...a){
 if(!cvOn())return f.apply(this,a);const q=G.q,p=G.plan[1];cvIn(0,()=>cvHide(()=>f.apply(this,a)));
 if(q===2&&G.q===3){G.plan[1]=p;if(feat('half'))cvUI('half')}}}
{const f=toUI;toUI=function(...a){return CVW.f?cvUI('to'):f.apply(this,a)}}
{const f=subAsk;subAsk=function(...a){return cvOn()?cvIn(0,()=>cvHide(()=>f.apply(this,a))):f.apply(this,a)}}   // (Player 2's page asks Player 2)
// little words over a player that only tell the one who steers him something (COOLDOWN, TOO FAR...)
const CV_FX=/^(COOLDOWN|TOO FAR|MISSED|FROM BEHIND · |BALL PROTECTED|TOO QUICK|NOT A DUNKER|COUNTER WITH)/;
{const f=mvFx;mvFx=function(e,txt,...a){const r=f(e,txt,...a);if(cvOn()&&CV_FX.test(txt))G.mvFx[G.mvFx.length-1]._f=CVW.f;return r}}
{const f=mvFxDraw;mvFxDraw=function(...a){const l=G.mvFx;if(cvOn()&&l)G.mvFx=l.filter(x=>x._f!==1);try{return f.apply(this,a)}finally{G.mvFx=l}}}
