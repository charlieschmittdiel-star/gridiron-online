'use strict';
// Dribble combos (Hardwood Lab, B16). Chain dribble moves together (crossover R, spin J, hesitation K, behind the back
// L, or the arrow crossovers): start the next move after the last one's timing window has opened and before it has
// been over for long, and it's a combo. Each link of the chain makes the move more likely to beat your man (a 2-move
// combo a bit, 3 or more a lot), and named combos are worth a little extra:
//   Hesi-cross (K, R) · Cross-spin (R, J) · Double crossover (R, R) · Double switch (L, R) · Cross into behind-the-back
//   (R, L) · Spin-cross (J, R) · Hesi-spin (K, J) · Hesi behind-the-back (K, L)
//   3 moves: Ankle breaker (K, R, L) · Iso killer (R, L, J) · Shake and bake (R, R, J)
// The combo name pops over your player. Mashing doesn't count (the last move has to reach its window), and long chains
// are a little riskier for players with weaker handles. The CPU's ball handlers can chain moves too.
// Double tap: the same move twice quickly (R R, J J, K K, L L, or an arrow crossover twice) is a double move, even
// though the second tap comes before the first one's window. Only the pair counts: keep tapping and it's mashing.
// The ball swings on from where it is when a move cuts off the last one, instead of jumping across.
// Switch: "Dribble combos" (Moves & movement). Wraps startMove and hStep. Load it after h-flow.js.
{const add=[['On the court','combo','Dribble combos','Chain dribble moves (R J K L or the arrow crossovers) one after another for a combo: each link beats your man more often, named combos a bit more.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='move');if(c&&!c[2].split(' ').includes('combo'))c[2]+=' combo'}catch(e){}
const CB={gap:.55,dtap:.3,blend:.14,link:[0,0,.08,.15],named:.06,cpu:.35,risk:.002};
const CBN={'hesi>cross':'Hesi-cross','cross>spin':'Cross-spin','cross>cross':'Double crossover','btb>cross':'Double switch','cross>btb':'Cross into behind-the-back',
 'spin>cross':'Spin-cross','spin>spin':'Double spin','hesi>hesi':'Double hesitation','btb>btb':'Double behind-the-back','hesi>spin':'Hesi-spin','hesi>btb':'Hesi behind-the-back','hesi>cross>btb':'Ankle breaker','cross>btb>spin':'Iso killer','cross>cross>spin':'Shake and bake'};
const cbOn=()=>feat('combo')&&typeof mv2=='function'&&mv2()&&G&&!G.tut;
function cbName(seq){const s3=seq.slice(-3).join('>'),s2=seq.slice(-2).join('>');return CBN[s3]||CBN[s2]||null}
{const _sm=startMove;startMove=function(e,k){if(!cbOn()||!e)return _sm(e,k);const now=G._cbk||0,L=e._cbL;
  let bx0=null;try{if(e.act&&G.b.h===e&&typeof m3BallDX=='function')bx0=m3BallDX(e)}catch(err){}   // where the ball is in the move being cut off
  const ok=_sm(e,k);
  try{if(!ok||!e.mv||e.mv.k!==k||!(G.b.st=='held'&&G.b.h===e))return ok;let n=1,seq=[k],dt=false,mash=false;
   const user=e===G.ctl&&!G.auto;if(bx0!=null&&e.act)e.act.bx0=bx0;
   if(L&&MV[L.k]){const age=now-L.at,M=MV[L.k],quick=user&&k===L.k&&age<=CB.dtap;
    if(quick&&(L.dt||L.mash))mash=true;                                   // a third quick tap of the same move
    else{dt=quick;if(dt||(age>=M.w[0]&&age<=M.T+CB.gap)){n=L.n+1;seq=L.seq.concat(k).slice(-3)}}}
   e._cbL={k,at:now,n,seq,dt,mash};if(n<2)return ok;
   if(!user&&rnd()>CB.cpu)return ok;          // the CPU doesn't get every chain to count
   const nm=cbName(seq);e.mv.bonus=(e.mv.bonus||0)+CB.link[Math.min(3,n)]+(nm?CB.named:0);e.mv.combo=n;
   // a long chain with shaky handles can get away from him
   if(n>=3&&rnd()<Math.max(0,72-(e.p.sk.han||60))*CB.risk*(n-2)){e.mv=null;bx(e,'tov');say('Lost the handle!',1);G.ev.push('steal');G.b={st:'loose',x:e.x,y:e.y,z:1,vx:(rnd()-.5)*10,vy:(rnd()-.5)*10,vz:2,t:0};e._cbL=null;return ok}
   mvFx(e,`${nm?nm.toUpperCase():'COMBO'} x${n}`,n>=3?'#f472b6':'#c084fc',1.1);if(n>=3)G.ev.push('cross')}catch(err){console.error(err)}return ok}}
// the ball carries on from where the cut-off move had it
if(typeof m3BallDX=='function'){const _bd=m3BallDX;m3BallDX=function(e){const v=_bd(e);try{const a=e&&e.act;if(a&&a.bx0!=null&&a.t<CB.blend)return a.bx0+(v-a.bx0)*Math.max(0,a.t/CB.blend)}catch(err){}return v}}
// the combo clock (game time, so a paused game doesn't break a chain) and losing the ball ends the chain
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{if(G){G._cbk=(G._cbk||0)+dt;const b=G.b;if(G.ent)G.ent.forEach(e=>{if(e._cbL&&!(b&&b.st=='held'&&b.h===e))e._cbL=null})}}catch(err){}return r}}
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('combo'))return h;const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;
  return h+`<table class="t"><tr><th colspan="2">Dribble combos (chain the moves)</th></tr>${r('Hesi-cross','K then R')}${r('Cross-spin','R then J')}${r('Double crossover (also double spin, hesitation, behind the back)','Double tap R (J, K, L)')}${r('Double switch','L then R')}${r('Ankle breaker','K, R, L')}${r('Iso killer','R, L, J')}${r('Shake and bake','R, R, J')}</table><p class="small">Start the next move once the last one's timing window has opened, or double tap the same move. Every link beats your man more often.</p>`}}
