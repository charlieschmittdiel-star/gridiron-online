'use strict';
// Restarts wait for the team (Pitch Lab). A throw-in, goal kick, corner or free kick taken by the computer used to go
// on a fixed timer, so the ball was often in play before the taker's teammates had reached their spots. Now the taker
// waits until every teammate is in position (on his set-piece spot, or wherever you moved your own man to), then a
// short beat, then plays it. He never waits more than a few seconds, so a slow player can't stall the match, and a
// "Sim the rest" match does not wait at all. Your own set pieces are still taken when you choose.
// Goals already reset everyone to their spots for the kick-off. Switch: "Restarts wait for the team" (Set pieces).
// Wraps spStep. Load it after sc-set3.js.
{const add=[['Set pieces','spwait','Restarts wait for the team','The computer takes throw-ins, goal kicks, corners and free kicks only once the taker\'s teammates are in position (never more than a few seconds).']];
 add.forEach(a=>{if(!HFEATS.some(f=>f[1]==a[1]))HFEATS.push(a)})}
try{const c=FCATS.find(x=>x[0]=='set');if(c&&!c[2].split(' ').includes('spwait'))c[2]+=' spwait'}catch(e){}
const SW_NEAR=1.3,SW_MAX={throw:4,gk:4.5,corner:5,fk:5};
// players well away from their set-piece spot run back to it instead of jogging (both teams, so the defence is set too)
let SW_RUN=0;
{const _sk=seek;seek=function(e,tx,ty,f){if(SW_RUN&&e&&f<.95&&Math.hypot(tx-e.x,ty-e.y)>3)f=.95;return _sk(e,tx,ty,f)}}
// is everyone on the taker's team where he should be?
function swReady(sp){const me=spCar()?spMe():null;let worst=0;
 G.ent.forEach(e=>{if(e.off||e.t!==sp.k||e===sp.e)return;const p=sp.pos.get(e);if(!p)return;
  // your own man: you decide where he goes, so he counts as ready
  if(!G.auto&&(e===G.ctl||e===me)&&sp.k===0)return;const d=Math.hypot(e.x-p[0],e.y-p[1]);if(d>worst)worst=d});return worst<=SW_NEAR}
{const _ss=spStep;spStep=function(dt){const sp=G&&G.sp;
  try{if(sp&&sp.placed&&!sp.user&&!G.auto&&feat('spwait')&&G.phase=='dead'&&sp.e){if(sp.sw0==null)sp.sw0=sp.cpu;
    const cap=sp.sw0+(SW_MAX[sp.kind]||4);
    if(sp.t+dt>=sp.cpu&&sp.t<cap){if(!swReady(sp)){sp.cpu=Math.min(cap,sp.t+dt+.4);sp.swW=1}else if(sp.swW){sp.swW=0;sp.cpu=Math.min(cap,Math.max(sp.cpu,sp.t+.35))}}}}catch(err){console.error(err)}
  SW_RUN=!!(sp&&sp.placed&&feat('spwait')&&!G.auto);try{return _ss(dt)}finally{SW_RUN=0}}}
