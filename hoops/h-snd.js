'use strict';
// More sounds on the court (Hardwood Lab): the ball on the floor in time with the dribble you see, sneakers, passes and
// catches, the rim, the glass and the net, dunks, blocks, steals, ankle breakers, a bright note for a perfect release,
// the shot clock and game clock counting down, the horn, crowd reactions, the organ and the "de-fense" chant.
// It only listens: it reads the game's event list before the old sounds use it, and compares this frame with the last.
// The old beeps go quiet while this is on (they still run, so the game's random numbers stay in the same order).
// Switch: "More game sounds" (gsnd). The sounds themselves are in ../snd.js.
{const on=()=>SND.master()&&SND.ft('gsnd'),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 const panOf=o=>{try{if(!o||o.x==null)return 0;const q=P(o.x,o.y||25,0);return isFinite(q[0])?lim((q[0]/VW-.5)*1.2,-.65,.65):0}catch(e){return 0}};
 const say=(n,o,x)=>{if(on())return SND.play(n,Object.assign({pan:o?panOf(o):0},x))};
 const T={};const once=(n,gap,o,x)=>{const t=performance.now()/1000;if(t-(T[n]||-9)<gap)return;T[n]=t;say(n,o,x)};
 const quiet=()=>on()&&SND.ft('sound2');
 if(typeof snd=='function'){const _s=snd;snd=function(...a){if(on())return;return _s.apply(this,a)}}
 if(typeof noise=='function'){const _n=noise;noise=function(d,v,hp,...a){return _n.call(this,d,on()?1e-5:v,hp,...a)}}
 if(typeof crowdNoise=='function'){const _c=crowdNoise;crowdNoise=function(...a){return SND.via('crowd',()=>_c.apply(this,a))}}
 // what the building thinks: the home crowd likes its own baskets
 const ours=k=>{try{return G.tm[k]===G.home}catch(e){return k===0}};
 const fans=(n,x)=>{if(quiet()&&!G.drill&&!G.street)say(n,null,Object.assign({bus:'crowd'},x))};
 const Q={G:null,q:0,sh:-1,sec:-1,ph:'',b:'',h:null,db:0,ctl:null,z:new WeakMap(),a:new WeakMap(),rp:null,over:0,organ:0,chant:0,poss:-1,bz:0,held:0};
 function events(ev){const b=G.b||{},k=G.poss;
  ev.forEach(e=>{
   if(e=='dunk'){say('dunk',b);say('net',b,{at:.05});fans(ours(b.sh?b.sh.t:k)?'roar':'groan',{at:.15})}
   else if(e=='three'){say('swish',b);if((b.sh?b.sh.t:k)===0)say('three',null,{at:.1});fans(ours(b.sh?b.sh.t:k)?'cheer':'groan',{at:.12})}
   else if(e=='score'){say(b.typ=='rim'?'net':'swish',b,{v:b.typ=='rim'?1.6:1});fans(ours(b.sh?b.sh.t:k)?'cheer':'groan',{at:.12,v:.55})}
   else if(e=='swish')say('swish',b);
   else if(e=='rim')say('rim',b);
   else if(e=='bounce'){if((b.st=='shot'||b.st=='net')&&(b.z||0)>7)say('glass',b);else say('dribble',b,{v:.75})}
   else if(e=='shot')say('release',b.sh||b);
   else if(e=='pass')say('pass',b.fr||b);
   else if(e=='block'){say('block',b);fans('ooh',{at:.05})}
   else if(e=='steal'){say('steal',b);fans(ours(k)?'cheer':'ooh',{at:.1,v:.5})}
   else if(e=='cross'){say('handle',b.h||b);say('squeak',b.h||b,{at:.05,v:1.3});if(/ankle|crossed him/i.test(G.msg||'')){once('ankles',1,b.h||b);fans('ooh',{at:.12})}}
   else if(e=='fake')say('squeak',b.h||b,{v:.8});
   else if(e=='screen')say('pads',b.h||b,{v:.55});
   else if(e=='reb')say('grip',b.h||b,{v:1.4});
   else if(e=='save')say('grip',b);
   else if(e=='whistle'){say('whistle');if(/shot clock/i.test(G.msg||''))say('buzzer',null,{v:.7})}
  })}
 function frame(){if(!G||!on())return;const b=G.b||{},t=performance.now();
  if(Q.G!==G){Q.G=G;Q.q=G.q;Q.sh=Q.sec=-1;Q.ph='';Q.over=0;Q.rp=null;Q.poss=G.poss;Q.organ=t+9e3;Q.chant=t+6e3;Q.ctl=G.ctl}
  // a replay starts and ends
  if(!!G.rp!==!!Q.rp){say(G.rp?'replayIn':'replayOut');Q.rp=G.rp}
  if(G.rp||G.viewer||G.paused||G.auto)return;
  if(G.phase!==Q.ph){if(G.phase=='tip')say('whistle2');if(G.phase=='over'&&!Q.over){Q.over=1;if(!G.drill)say('buzzer')}Q.ph=G.phase}
  if(G.q!==Q.q){Q.q=G.q;say('buzzer')}
  if(G.phase!='live'&&G.phase!='tip')return;
  // the ball on the floor, exactly when it touches
  const h=b.st=='held'?b.h:null;
  if(h&&!h.hold&&!(h.act&&/shot|gather|lay|dunk/.test(h.act.k))){const n=Math.floor(t/((typeof GFX=='function'&&GFX()?150:130)*Math.PI));if(n!==Q.db){if(Q.held===h)say('dribble',h,{v:h===G.ctl?1:.62});Q.db=n}}
  if(h&&Q.b=='pass')say('grip',h);Q.b=b.st;Q.held=h;
  // sneakers: a squeak on a hard cut, a thud coming down from a jump
  G.ent.forEach(e=>{const sp=Math.hypot(e.vx,e.vy),a=Math.atan2(e.vy,e.vx),la=Q.a.get(e),mine=e===G.ctl||e===h;
   if(la!=null&&sp>8){const d=Math.abs(Math.atan2(Math.sin(a-la),Math.cos(a-la)));if(d>(mine?.7:1.3))once('squeak',mine?.3:.7,e,{v:mine?1:.5})}if(sp>4)Q.a.set(e,a);
   const z=e.z||0,z0=Q.z.get(e)||0;if(z>0&&z0<=0&&e===G.ctl)say('jump',e,{v:.7});if(z<=0&&z0>0&&(e.vzTop||z0>.05))say('land',e,{v:mine?.6:.25});Q.z.set(e,z)});
  if(G.ctl!==Q.ctl){if(Q.ctl&&G.ctl&&G.poss===1)say('tock',null,{v:.6});Q.ctl=G.ctl}
  if(G.drill)return;
  // the clocks
  const sh=Math.ceil(G.shot),sec=Math.ceil(G.clk);
  if(sh!==Q.sh&&sh>0&&sh<=5&&Q.sh-sh==1&&b.st!='shot'&&sec>sh)say(sh<=2?'beep':'tick');Q.sh=sh;
  if(sec!==Q.sec&&sec>0&&sec<=10&&Q.sec-sec==1)say(sec<=3?'beep':'tock');Q.sec=sec;
  // the organ on a new possession now and then, and "de-fense" when the visitors have it
  if(G.poss!==Q.poss){Q.poss=G.poss;if(!quiet()||G.street)return;const hk=ours(0)?0:1;
   if(G.poss!==hk&&t>Q.chant&&(G.q>=4||SND.rr()<.4)){Q.chant=t+16e3;fans('defense',{at:.8});fans('defense',{at:2.5,force:1})}
   else if(G.poss===hk&&t>Q.organ&&SND.rr()<.5){Q.organ=t+32e3;fans('organ',{at:.5})}}}
 if(typeof hEvents=='function'){const _h=hEvents;hEvents=function(...a){try{if(G&&!G.viewer&&!G.auto&&on()){if(G.ev&&G.ev.length)events(G.ev.slice());frame()}}catch(e){}return _h.apply(this,a)}}
 // letting go at the perfect moment
 if(typeof releaseShot=='function'){const _r=releaseShot;releaseShot=function(...a){const f0=G&&G.relFx;const r=_r.apply(this,a);try{const f=G&&G.relFx;if(f&&f!==f0&&f.e)say(/PERFECT/.test(f.txt||'')?'green':/OFF/.test(f.txt||'')?'tock':'meter',f.e,{at:.02})}catch(e){}return r}}
 if(typeof pickUp=='function'){const _p=pickUp;pickUp=function(...a){const e=G&&G.ctl,h=e&&e.hold;const r=_p.apply(this,a);if(e&&e.hold&&!h)say('grip',e,{v:1.4});return r}}
 // ----- the end of a game, a season, an achievement, an ability -----
 const endS=(w,d)=>say(d?'toast':w?'win':'loss',null,{bus:'ui',at:.15});let ended=null;
 if(typeof endUI=='function'){const _e=endUI;endUI=function(...a){const r=_e.apply(this,a);try{if(G&&ended!==G){ended=G;if(!G.drill&&!G.viewer){const g=gameResult(),m=g.a===0?0:1,s=g.res.sc;endS(s[m]>s[1-m],s[m]===s[1-m])}}}catch(e){}return r}}
 if(typeof seasonEnd=='function'){const _s=seasonEnd;seasonEnd=function(...a){const r=_s.apply(this,a);try{const h=R.hist[R.hist.length-1];if(h&&h.champ===0)say('champ',null,{bus:'ui',at:.3})}catch(e){}return r}}
 if(typeof unlock=='function'){const _u=unlock;unlock=function(k,...a){const n=!!(R&&R.ach&&R.ach[k]);const r=_u.call(this,k,...a);try{if(!n&&R.ach[k])say('fame',null,{bus:'ui',at:.25})}catch(e){}return r}}
 if(typeof ssxBurst=='function'){const _f=ssxBurst;ssxBurst=function(...a){once('power',.6);return _f.apply(this,a)}}
}
