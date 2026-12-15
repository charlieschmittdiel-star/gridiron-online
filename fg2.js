'use strict';
// Gridiron Lab: field goals that are actually work (F3).
// - Your kick meter starts when the ball is snapped, not before. The power meter runs while the snap travels to the
//   holder, then the accuracy needle. The holder waits for you, but not forever: the power meter locks itself after
//   one full sweep and the needle after about a second, so you can't sit on it.
// - Longer kicks: faster power meter, faster needle and a smaller sweet spot. Better kickers (accuracy) get a slower
//   needle and a bigger sweet spot, stronger legs need less power.
// - Every kick of yours has a bit of spray, so chip shots are makeable but not automatic.
//   Extra points stay easy. (CPU kickers were already at about NFL make rates, so they stay as they were.)
// - Taking your sweet time at the hold makes a block a little more likely.
// Loaded after kick.js and everything that wraps kickStart, kickTick, kickTap, kLaunch and kDraw.
// Switch: set FG2_ON to 0 for the old kicking.
const FG2_ON=1;
const fgMult=kk=>kk.kind=='xp'?1.4:2.2+Math.max(0,kk.fd-20)*.012;                       // how far a mistimed needle pushes the kick off line
const fgSpray=kk=>(kk.kind=='xp'?.25:.35+kk.fd*.012)*kFac(kk.k.sk);                      // the kick's own wobble, in yards
const fgNeedle=kk=>kAccW(kk)*(kk.kind=='xp'?1.1:1.25+Math.max(0,kk.fd-20)*.012);         // needle speed
const fgPowPer=kk=>kk.kind=='xp'?1.5:clamp(1.55-(kk.fd-20)*.014,.9,1.55);               // seconds for one full up-and-down sweep
const FG2_ACCMAX=1.15;                                                                    // the needle locks itself after this long
if(FG2_ON){
 // the sweet spot drawn on the meter matches the real one
 kGreen=function(kk){if(kk.kind=='punt')return[.35,.7];const m=Math.min(1,3.08/(kk.fd*.11*kFac(kk.k.sk)*fgMult(kk)));return[m*.6,m]};
 // your kick: more push from a bad needle, plus spray (CPU kickers already hit about NFL rates, so they're left alone)
 {const _kl=kLaunch;kLaunch=function(...a){const r=_kl.apply(this,a);try{const kk=P&&P.kk;if(kk&&kk.kind!='punt'&&kk.m2&&!kk.fg2){kk.fg2=1;const s=kk.k.sk;
   kk.lat+=kk.acc*kk.fd*.11*kFac(s)*(fgMult(kk)-1)+gauss()*fgSpray(kk);
   if(kk.m2&&kk.m2.slow&&!kk.blk&&rnd()<.04)kk.blk=true}}catch(e){console.error(e)}return r}}
 // your kicks start at the snap
 {const _ks=kickStart;kickStart=function(kind,...a){const r=_ks.call(this,kind,...a);try{const kk=P&&P.kk;
   if(kk&&kk.u&&kind!='punt'&&G.phase=='kick'&&kk.st=='pow'){kk.st='snap';kk.t=0;kk.pow=0;kk.acc=0;kk.m2={ph:'pow',t:0,pt:0,at:0,a0:rnd()*6,done:0};if(typeof sfx=='function')try{sfx('hike')}catch(e){}}}catch(e){console.error(e)}return r}}
 function fgLock(kk){const m=kk.m2;if(!m||m.done)return;if(m.ph=='pow'){m.ph='acc';m.at=0;kk.acc=Math.sin(m.a0*fgNeedle(kk))}else{m.done=1;if(m.t>1.7)m.slow=1}}
 // the meters run on real time, so slow motion or game speed can't buy you time
 {const _kt=kickTick;kickTick=function(dt,...a){const kk=P&&P.kk,m=kk&&kk.m2;
   try{if(m&&!m.done&&G.phase=='kick'&&!(typeof fPaused=='function'&&fPaused())){m.t+=dt;
    if(m.ph=='pow'){m.pt+=dt;const per=fgPowPer(kk);kk.pow=1-Math.abs((m.pt/(per/2))%2-1);if(m.pt>=per){kk.pow=0;fgLock(kk)}}
    else{m.at+=dt;kk.acc=Math.sin((m.a0+m.at)*fgNeedle(kk));if(m.at>=FG2_ACCMAX)fgLock(kk)}}}catch(e){console.error(e)}
   const r=_kt.call(this,dt,...a);
   try{if(m&&!m.done&&kk.st=='plant')kk.t=0}catch(e){}   // the holder has it and waits for your taps
   return r}}
 {const _tp=kickTap;kickTap=function(...a){try{const kk=P&&P.kk,m=kk&&kk.m2;if(m&&!m.done&&G.phase=='kick'){if(m.ph=='acc'&&m.at<.12)return;fgLock(kk);return}}catch(e){console.error(e)}return _tp.apply(this,a)}}
 // draw the meter the old way while it runs, plus a little bar for the time you have left
 {const _kd=kDraw;kDraw=function(dt,...a){const kk=P&&P.kk,m=kk&&kk.m2;if(!m||m.done||G.phase!='kick')return _kd.call(this,dt,...a);
   const s=kk.st;kk.st=m.ph;let r;try{r=_kd.call(this,dt,...a)}finally{kk.st=s}
   try{const w=Math.min(300,W*.42),x0=W/2-w/2,y0=H-96,left=m.ph=='pow'?1-m.pt/fgPowPer(kk):1-m.at/FG2_ACCMAX;X.fillStyle=left<.3?'#ef4444':'#ffd84d';X.fillRect(x0,y0-30,w*clamp(left,0,1),3)}catch(e){}
   return r}}
 // the kicking tip explains the new timing
 try{if(typeof TIPS!='undefined')TIPS.kick=()=>(TOUCH()?'Kicking: the meter starts at the snap, so be quick! Tap to set the power, then tap again when the needle is in the green.':'Kicking: the meter starts at the snap, so be quick! Space or click to set the power, then again when the needle is in the green.')+' Long kicks have a faster meter and a smaller sweet spot.'}catch(e){}
}
