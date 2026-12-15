'use strict';
// Shooting fixes (Hardwood Lab). Each part has its own switch.
//  - Double tap to pump fake ("Double tap to pump fake", Moves & movement): tap the shoot button twice quickly (Space,
//    or the shoot button on a pad or touch screen) for a pump fake. A single quick tap no longer throws up a "way off"
//    brick: it does nothing, so you can't fire one by accident. Holding the button shoots like before. G still fakes.
//  - Release at the top of the jump ("Time it at the top of your jump", Shooting & scoring): when you hold shoot your
//    player really jumps: he leaves the floor partway through the meter and reaches the top of his jump exactly at the
//    sweet spot. Let go at the top and you get the green, PERFECT release, and a green release flies true: it goes in
//    unless you were smothered (a hand right in your face still hurts it) or it's from 30+ ft. Let go on the way up
//    (early) or on the way down (late) and it gets less accurate the further from the top you are. The ball leaves
//    from where his hands really are in the air.
//  - Airballs are loose balls ("Airballs are loose balls", Rules & realism): an airball used to snap back to the rim
//    and fly to a rebounder the game picked. Now it just keeps flying the way it was going, drops, bounces and is a
//    loose ball anyone can grab (or it goes out). It touched no rim, so the shot clock isn't reset and nobody gets a
//    rebound for it.
//  - Shorter step-back ("Shorter step-back", Moves & movement): your step-back is a quick, short hop back (about two
//    thirds of the old distance) instead of a long slide, and your defender is caught for a moment longer, so it still
//    makes space against the CPU.
// Wraps hKey, hStep, shoot, makeProb, m3BallZ, ballStep and arrowMove, and leaves the originals alone. Load it near the end.
{const add=[['On the court','dtfake','Double tap to pump fake','Tap shoot twice quickly to pump fake. A single quick tap does nothing (no accidental bricks); hold to shoot.'],
 ['On the court','jumprel','Time it at the top of your jump','Your shooter really jumps while the meter fills. Let go at the top of the jump for a green release that flies true; early or late is less accurate.'],
 ['On the court','airloose','Airballs are loose balls','An airball keeps flying, drops and bounces as a normal loose ball. No rebound and no shot clock reset (it never touched the rim).'],
 ['On the court','sbk2','Shorter step-back','A quick, short step-back instead of a long slide; your defender is caught a little longer.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{[['move','dtfake'],['shoot','jumprel'],['rules','airloose'],['move','sbk2']].forEach(([id,k])=>{const c=FCATS.find(x=>x[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
// ---------- double tap to pump fake ----------
const DT={tap:.2,gap:.35,   // a tap = let go before a fifth of the meter; second tap within .35 s
 down:0,up:null,eat:false};
const dtNow=()=>performance.now()/1000;
{const _hk=hKey;hKey=function(code,down){try{if(code=='Space'&&feat('dtfake')&&G&&G.live&&!G.paused&&G.phase=='live'&&G.poss===0&&G.ctl&&G.b.st=='held'&&G.b.h===G.ctl){const t=dtNow();
   if(down){if(DT.up!=null&&t-DT.up<DT.gap){DT.up=null;DT.eat=true;if(G.meter&&G.meter.e===G.ctl){G.meter=null;G.ctl.act=null}pumpFake(G.ctl);if(!(G.ctl.act&&G.ctl.act.k=='fake')){G.ctl.act={k:'fake',t:0}}return}DT.down=t}
   else{if(DT.eat){DT.eat=false;return}
    // a quick tap: drop the shot it started and wait for a second tap
    const m=G.meter;if(m&&m.e===G.ctl&&!m.close&&m.t/MT<DT.tap){G.meter=null;G.ctl.act=null;DT.up=t;return}}}
  else if(code=='Space'&&!down&&DT.eat){DT.eat=false;return}}catch(err){console.error(err)}return _hk(code,down)}}
// ---------- release at the top of the jump ----------
const JR={v0:.42,top:.93,land:1.3};
const jrH=e=>1.55+((e.p.sk.vert||60)-60)*.02;            // how high his jump shot goes (ft)
function jrZ(e,v){const H=jrH(e);if(v<=JR.v0)return 0;if(v<=JR.top)return H*Math.sin(Math.PI/2*(v-JR.v0)/(JR.top-JR.v0));return H*Math.cos(Math.PI/2*Math.min(1,(v-JR.top)/(JR.land-JR.top)))}
const jrOn=m=>feat('jumprel')&&m&&!m.close&&m.e&&m.e.p&&!(m.dk);
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{if(!G||!G.ent)return r;const m=G.meter;
  if(jrOn(m)){const e=m.e,v=m.t/MT;e.z=jrZ(e,v);e.vz=0;e._mj={v}}
  G.ent.forEach(e=>{if(e._mj&&!(G.meter&&G.meter.e===e)){if(!(G.b.st=='shot'&&G.b.sh===e)&&!(e.vz>0)&&e.z>0&&e._mj.keep!==1){e.vz=Math.min(e.vz||0,-1)}e._mj=null}})}catch(err){console.error(err)}return r}}
{const _s=shoot;shoot=function(e,q){const mj=e&&e._mj,z0=e&&e.z||0;const r=_s(e,q);try{const b=G.b;if(mj&&feat('jumprel')&&b.st=='shot'&&b.sh===e&&b.typ!='rim'&&b.typ!='dunk'){
   const H=jrH(e),v=mj.v;e.z=Math.max(.01,z0);e.vz=v<JR.top?Math.sqrt(2*32*Math.max(0,H-z0)):-Math.sqrt(2*32*Math.max(0,H-z0));b.sz+=z0;e._mj={v,keep:1}}}catch(err){console.error(err)}return r}}
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);try{if(feat('jumprel')&&e&&e.relG==='perfect'&&info&&info.d>=4.5&&info.d<=30){
   // a green release flies true; only a hand right in his face (or a defender in the air on him) takes some off
   const cd=r.cd,air=r.cdE&&r.cdE.z>.6;let g=.95;if(cd<2.5)g-=air?.3:.2;else if(cd<4)g-=air?.16:.1;r.p=Math.max(r.p,clamp(g,.03,.97))}}catch(err){}return r}}
// the ball goes up with him in the gather
if(typeof m3BallZ=='function'){const _bz=m3BallZ;m3BallZ=function(e){const z=_bz(e);try{if(feat('jumprel')&&G&&G.meter&&G.meter.e===e&&e._mj)return z+(e.z||0)}catch(err){}return z}}
// ---------- airballs are loose balls ----------
{const _bs=ballStep;ballStep=function(dt){const b=G.b,air=feat('airloose')&&b&&b.st=='shot'&&b.fx&&b.fx.end=='air'&&!b.fx.done,sx=b&&b.sx,sy=b&&b.sy,hx=b&&b.hx,T=b&&b.T;
  const r=_bs(dt);try{if(air&&G.b===b&&b.st=='loose'&&b.fx&&b.fx.done){
    // keep flying the way the shot was going
    const dx=hx-sx,dy=25-sy,l=Math.hypot(dx,dy)||1,sp=Math.min(26,l/Math.max(.3,T||1));b.vx=dx/l*sp;b.vy=dy/l*sp;b.vz=Math.min(b.vz||0,-2);
    b.tgt=null;delete b.reb;b.lt=G.b.sh?G.b.sh.t:G.poss;G.ev=G.ev.filter(x=>x!=='rim');if(G.msg=='Airball!'){G.msg='';G.msgT=0}}}catch(err){console.error(err)}return r}}
// ---------- a shorter step-back ----------
if(typeof arrowMove=='function'){const _am=arrowMove;arrowMove=function(code){const e=G&&G.ctl,d0=e&&e.dash,s0=e&&e.sbk,m=e&&e.man,st0=m&&m.stun;const r=_am(code);
  try{if(feat('sbk2')&&e&&e.dash&&e.dash!==d0&&e.sbk>=1.05&&e.sbk!==s0){const dl=Math.hypot(e.dash.x,e.dash.y)||1;e.dash.x=e.dash.x/dl*13;e.dash.y=e.dash.y/dl*13;e.dash.t=.08;
    if(m&&(m.stun||0)>(st0||0))m.stun=Math.max(m.stun,.55)}}catch(err){console.error(err)}return r}}
