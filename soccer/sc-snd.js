'use strict';
// More sounds on the pitch (Pitch Lab): the first touch, dribbling touches, passes, shots, headers, slide tackles,
// boots on grass, saves, the post, the ball bouncing and hitting the net, cards, the whistle, crowd reactions and the
// final minutes. It only listens: it reads the game's event list before the old sounds use it, and compares this frame
// with the last. The old beeps go quiet while this is on (they still run, so the game's random numbers stay in order).
// Switch: "More game sounds" (gsnd). The sounds themselves are in ../snd.js.
{const on=()=>SND.master()&&SND.ft('gsnd'),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 const panOf=o=>{try{if(!o||o.x==null)return 0;const q=P(o.x,o.y==null?34:o.y,0);return isFinite(q[0])?lim((q[0]/VW-.5)*1.2,-.65,.65):0}catch(e){return 0}};
 const say=(n,o,x)=>{if(on())return SND.play(n,Object.assign({pan:o?panOf(o):0},x))};
 const T={};const once=(n,gap,o,x)=>{const t=performance.now()/1000;if(t-(T[n]||-9)<gap)return;T[n]=t;say(n,o,x)};
 if(typeof snd=='function'){const _s=snd;snd=function(...a){if(on())return;return _s.apply(this,a)}}
 if(typeof noise=='function'){const _n=noise;noise=function(d,v,hp,...a){return _n.call(this,d,on()?1e-5:v,hp,...a)}}
 if(typeof crowd=='function'){const _c=crowd;crowd=function(...a){return SND.via('crowd',()=>_c.apply(this,a))}}
 const ours=k=>{try{return G.tm[k]===G.home}catch(e){return k===0}};
 const fans=(n,x)=>{if(on()&&SND.ft('sound2')&&!G.drill&&!G.cage&&!G.street)say(n,null,Object.assign({bus:'crowd'},x))};
 const Q={G:null,vz:0,z:0,rp:null,cd:'',sub:'',st:new WeakMap(),act:new WeakMap(),shot:null,own:null,ctl:null,min:-1};
 function events(ev){const b=G.b||{};
  ev.forEach(e=>{
   if(e=='goal'){const was=Q.sc||[0,0],us=G.sc[0]>was[0],hk=ours(0)?0:1;say('goalnet',b);if(!G.drill)say(us?'touchdown':'pickoff',null,{at:.18});else say('good',null,{at:.1});fans(G.sc[hk]>was[hk]?'roar':'groan',{at:.08});if(G.sc[hk]>was[hk])fans('airhorn',{at:.9,v:.7})}
   else if(e=='shot')say('shot',b);
   else if(e=='kick')say('kick',b);
   else if(e=='head')say('header',b);
   else if(e=='tackle'){say('slidet',b);say('touch',b,{at:.05})}
   else if(e=='touch')say(/post|wall/i.test(G.msg||'')&&G.cage?'post':'touch',b);
   else if(e=='dtouch')say('touch',b,{v:.7});
   else if(e=='steal')say('steal',b,{v:.7});
   else if(e=='block'){say('save',b);fans('ooh')}
   else if(e=='save'){say('save',b);fans('ooh',{at:.05,v:1.1})}
   else if(e=='whistle'){const m=G.msg||'';if(/full time|half time/i.test(m)){say('whistle');say('whistle',null,{at:.55,force:1});if(/full/i.test(m))say('whistle',null,{at:1.1,force:1})}else say(/foul|penalty/i.test(m)?'whistle':'whistle2')}
  });Q.sc=G.sc.slice()}
 function steps(e,v){let s=Q.st.get(e);if(!s){Q.st.set(e,{x:e.x,y:e.y,d:0});return}const d=Math.hypot(e.x-s.x,e.y-s.y);s.x=e.x;s.y=e.y;if(d>1.5){s.d=0;return}s.d+=d;if(s.d>1.5){s.d=0;say('gstep',e,{v:v*lim(Math.hypot(e.vx,e.vy)/6,.4,1.2)})}}
 function frame(){if(!G||!on())return;const b=G.b||{};
  if(Q.G!==G){Q.G=G;Q.rp=null;Q.cd=JSON.stringify(G.cards||{});Q.sc=G.sc.slice();Q.sub=String(G.subs);Q.ctl=G.ctl;Q.shot=null}
  if(!!G.rp!==!!Q.rp){say(G.rp?'replayIn':'replayOut');Q.rp=G.rp}
  if(G.rp||G.viewer||G.paused||G.auto)return;
  // cards and substitutions
  const cd=JSON.stringify(G.cards||{});if(cd!==Q.cd){Q.cd=cd;say('card',null,{at:.35})}if(/^Red card|sent off/.test(G.msg||''))once('card',4,null,{at:.35});
  const sb=String(G.subs);if(sb!==Q.sub){Q.sub=sb;say('toast')}
  // the ball: a bounce on the grass, and a shot that goes close
  const z=b.z||0;if(z<=.02&&Q.z>.05&&!b.own)say('ground',b,{v:lim(Math.abs(Q.vz)/8,.25,.8),p:1.5});Q.z=z;Q.vz=b.vz||0;
  if(b.shot)Q.shot={s:b.shot,x:b.x,t:performance.now()};else if(Q.shot){const S=Q.shot;Q.shot=null;if(!S.s.goal&&!S.s.onT&&!S.s.blocked)fans('ooh',{v:.9})}
  if(b.own!==Q.own)Q.own=b.own;
  // boots on grass, slides and dives
  if(b.own)steps(b.own,1);if(G.ctl&&G.ctl!==b.own)steps(G.ctl,.8);
  G.ent.forEach(e=>{const k=e.act&&e.act.k||'';if(Q.act.get(e)!==k){Q.act.set(e,k);if(k=='dive')say('dive',e,{v:.8});else if(k=='slide')say('slidet',e);else if(k=='skill'&&e===G.ctl)say('juke',e,{v:.8})}});
  if(G.ctl!==Q.ctl){if(Q.ctl&&G.ctl&&!(b.own&&b.own.t===0))say('tock',null,{v:.45});Q.ctl=G.ctl}
  // the clock: a chime for the last five minutes
  try{const m=Math.floor(clkMin());if(m!==Q.min){if(m==85&&Q.min==84&&!G.drill)say('twomin');Q.min=m}}catch(e){}}
 if(typeof kickoff=='function'){const _k=kickoff;kickoff=function(...a){const r=_k.apply(this,a);if(G&&!G.auto&&!G.viewer)say('whistle2',null,{at:.15});return r}}
 if(typeof hEvents=='function'){const _h=hEvents;hEvents=function(...a){try{if(G&&!G.viewer&&!G.auto&&on()){frame();if(G.ev&&G.ev.length)events(G.ev.slice())}}catch(e){}return _h.apply(this,a)}}
 // ----- the end of a match, a season, an achievement, an ability -----
 let ended=null;
 if(typeof endUI=='function'){const _e=endUI;endUI=function(...a){const r=_e.apply(this,a);try{if(G&&ended!==G){ended=G;if(!G.drill&&!G.viewer){const g=gameResult(),m=g.a===0?0:1,s=g.res.sc;let w=s[m]>s[1-m],d=s[m]===s[1-m];if(d&&G.so&&G.so.done){d=false;w=G.so.w===0}say(d?'toast':w?'win':'loss',null,{bus:'ui',at:.15})}}}catch(e){}return r}}
 if(typeof seasonEnd=='function'){const _s=seasonEnd;seasonEnd=function(...a){const r=_s.apply(this,a);try{const h=R.hist[R.hist.length-1];if(h&&h.champ===0)say('champ',null,{bus:'ui',at:.3})}catch(e){}return r}}
 if(typeof achGet=='function'){const _u=achGet;achGet=function(k,...a){const n=!!(R&&R.ach&&R.ach[k]);const r=_u.call(this,k,...a);try{if(!n&&R.ach[k])say('fame',null,{bus:'ui',at:.25})}catch(e){}return r}}
 if(typeof ssxBurst=='function'){const _f=ssxBurst;ssxBurst=function(...a){once('power',.6);return _f.apply(this,a)}}
}
