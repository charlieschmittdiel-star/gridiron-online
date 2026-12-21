'use strict';
// More X-factors to choose from (basketball and soccer careers). Both careers already hand you a new X-factor every
// few levels and let you pick it (h-car.js / sc-car.js xfPick). This adds five more to each game's list, so there is
// more to choose from, and the Upgrade your player page shows the ones you can still pick. Each one works through a
// small wrapper around the game's own code (steals, free throws, blocks, shots, headers, penalties, tackles), only
// for your player and only when you have it. When one makes the difference you get a burst and its name over your
// head (ssfx.js). Loaded after labss.js in both games.
const LXF={
 hoops:{pick:['Pickpocket','Your steal attempts work far more often.'],
  stripe:['Charity stripe','You make more of your free throws.'],
  rim:['Rim protector','You block more shots when you are the closest defender.'],
  range:['Limitless range','Threes from way downtown (past 27 feet) go in almost like normal ones.'],
  blur:['Blur','You are 7% faster with the ball in your hands.']},
 soccer:{aerial:['Aerial threat','Your headers go in far more often.'],
  spot:['Spot-kick king','You score more penalties.'],
  long:['Long-range specialist','Shots from more than 20 meters out go in more often.'],
  shadow:['Shadow','Players you are marking (within 4 meters) shoot worse.'],
  silky:['Silky','You are much harder to tackle when you have the ball.']}};
(()=>{const L=LXF[CA.sport];if(L&&typeof XF!='undefined')for(const k in L)if(!XF[k])XF[k]=L[k]})();
const LXS={sh:null,cd:{},sc:null};
const lxMe=e=>!!(e&&e.p&&R&&R.car&&e.p.id===R.car.id&&CAREER()&&G&&G.live);
const lxHas=k=>typeof hasXF=='function'&&hasXF(k);
function lxFx(k){try{const now=performance.now()/1000;if(now-(LXS.cd[k]||-99)<3)return;LXS.cd[k]=now;const x=XF[k];if(x&&typeof ssxBurst=='function')ssxBurst('spark','#facc15',x[0],'✖')}catch(e){}}
// a rating goes up for one call, then back by the same amount (and a save in the middle never keeps it)
LXS.B=[];
function lxBump(o,k,n,f){const b=[o,k,n];o[k]=(o[k]||0)+n;LXS.B.push(b);try{return f()}finally{o[k]-=n;const i=LXS.B.indexOf(b);if(i>=0)LXS.B.splice(i,1)}}
{const _sv=hSave;hSave=function(...a){const B=LXS.B.slice();if(!B.length)return _sv.apply(this,a);B.forEach(([o,k,n])=>o[k]-=n);try{return _sv.apply(this,a)}finally{B.forEach(([o,k,n])=>o[k]+=n)}}}
// a shot one of them helped: if it goes in within a few seconds, its burst plays
const lxShot=k=>{LXS.sh={k,t:performance.now()/1000}};
// (Rim protector works here, for the whole step: the game releases shots a moment after the shooter starts them)
{const _hs=hStep;hStep=function(dt,...a){const m=CAREER()&&G&&G.live?myEnt():null,s0=m&&G.sc?G.sc[m.t]:null;
 const r=m&&CA.sport=='hoops'&&lxMe(m)&&lxHas('rim')?lxBump(m.p.sk,'blk',20,()=>_hs.call(this,dt,...a)):_hs.call(this,dt,...a);
 try{const b=G&&G.b;if(m&&CA.sport=='hoops'&&b&&b.st=='shot'){const sig=[b.sx,b.sy,b.T,b.sh&&b.sh.p&&b.sh.p.id].join();
   if(sig!==LXS.shK){LXS.shK=sig;if(b.blk===m&&lxHas('rim'))lxFx('rim');if(b.sh===m&&lxHas('range')&&b.pts==3&&b.dd>27)lxShot('range')}}
  if(m&&G&&G.sc&&s0!=null&&G.sc[m.t]>s0&&LXS.sh&&performance.now()/1000-LXS.sh.t<4){lxFx(LXS.sh.k);LXS.sh=null}}catch(e){}return r}}
if(CA.sport=='hoops'){
 {const _s=stealTry;stealTry=function(d,...a){if(!(lxMe(d)&&lxHas('pick')))return _s.call(this,d,...a);const h=G.b&&G.b.st=='held'&&G.b.h&&G.b.h.t!==d.t?G.b.h:null;
  // your hands get quicker and the handler's grip looser for this one try (the game keeps steals between 2% and 20% a try)
  const r=lxBump(d.p.sk,'stl',20,()=>h?lxBump(h.p.sk,'han',-20,()=>_s.call(this,d,...a)):_s.call(this,d,...a));try{if(r&&G.b&&G.b.st=='loose')lxFx('pick')}catch(e){}return r}}
 {const _f=ftShoot;ftShoot=function(q,...a){try{if(G.ft&&lxMe(G.ft.e)&&lxHas('stripe')){q=(q||0)+.07;lxShot('stripe')}}catch(e){}return _f.call(this,q,...a)}}
 {const _sa=shotAdj;shotAdj=function(e,typ,info,...a){let v=_sa.call(this,e,typ,info,...a);try{if(lxMe(e)&&lxHas('range')&&typ=='three'&&info&&info.d>27)v+=Math.min(.15,(info.d-27)*.03)}catch(x){}return v}}
 {const _ts=topSpd;topSpd=function(e,...a){const v=_ts.call(this,e,...a);try{if(lxMe(e)&&lxHas('blur')&&G.b&&G.b.st=='held'&&G.b.h===e)return v*1.07}catch(x){}return v}}
}
if(CA.sport=='soccer'){
 {const _h=headShot;headShot=function(e,...a){if(!(lxMe(e)&&lxHas('aerial')))return _h.call(this,e,...a);lxShot('aerial');return lxBump(e.p.sk,'hd',18,()=>_h.call(this,e,...a))}}
 {const _p=penShoot;penShoot=function(aim,q,...a){try{const P=G.pen;if(P&&lxMe(P.e)&&lxHas('spot')){q=(q||0)+.1;lxShot('spot');
   // the keeper guesses wrong more often: he picks his side the way the game does, then a third of his right guesses go the other way
   if(aim==null)aim=pick([-1,0,1]);if(P.dive==null){let dv=rnd()<.85?pick([-1,1]):0;if(dv===aim&&rnd()<.35)dv=aim===0?pick([-1,1]):-aim;P.dive=dv}}}catch(x){}return _p.call(this,aim,q,...a)}}
 {const _sh=shoot;shoot=function(e,...a){try{if(lxMe(e)&&lxHas('long')&&G.b.own===e&&shotQuality(e).d>20)lxShot('long')}catch(x){}return _sh.call(this,e,...a)}}
 {const _sa=shotAdj;shotAdj=function(e,q,...a){let v=_sa.call(this,e,q,...a);try{if(lxMe(e)&&lxHas('long')&&q&&q.d>20)v+=.05;
   else if(CAREER()&&lxHas('shadow')&&e){const m=myEnt();if(m&&e.t!==m.t&&dist(m,e)<4)v-=.03}}catch(x){}return v}}
 {const _t=tackle;tackle=function(d,slide,...a){const h=G&&G.b&&G.b.own;if(!(h&&d&&d.t!==h.t&&lxMe(h)&&lxHas('silky')))return _t.call(this,d,slide,...a);
  const b0=h.cd&&h.cd.beat,r=lxBump(h.p.sk,'dri',18,()=>_t.call(this,d,slide,...a));try{if(!r&&G.b.own===h&&h.cd&&h.cd.beat===.6&&b0!==.6)lxFx('silky')}catch(x){}return r}}
}
