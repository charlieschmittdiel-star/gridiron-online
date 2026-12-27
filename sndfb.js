'use strict';
// More sounds on the football field: cleats, pads at the snap, every move, broken tackles, dives, swats, fumbles,
// the kick meter, the clock running down, replays, first downs, touchdowns, wins and losses.
// It only listens: it compares this frame with the last one and wraps the functions where things happen, and never
// changes a play (no dice, no timers). The crowd and drumline from sound2.js go through the Crowd slider here.
// Switch: "More game sounds" (gsnd). The sounds themselves are in snd.js.
{const on=()=>SND.master()&&SND.ft('gsnd'),clampv=(v,a,b)=>Math.max(a,Math.min(b,v));
 // left or right in the speakers, from where it happens on the screen
 const panOf=o=>{try{if(!o||o.x==null)return 0;const s=P2(o.x,o.y);return isFinite(s[0])?clampv((s[0]/W-.5)*1.2,-.65,.65):0}catch(e){return 0}};
 // the practice game that runs behind the menus (and behind the Neighborhood) stays silent
 const seen=()=>{const m=$('modal');return!!(m&&m.hidden)&&!(typeof HD!='undefined'&&HD&&HD.on)};
 if(typeof sfx=='function'){const _f=sfx;sfx=function(...a){if(G&&!G.live&&!seen())return;return _f.apply(this,a)}}
 const say=(n,o,x)=>{if(on()&&(x&&x.bus=='ui'||seen()))return SND.play(n,Object.assign({pan:o?panOf(o):0},x))};
 const T={};const once=(n,gap,o,x)=>{const t=performance.now()/1000;if(t-(T[n]||-9)<gap)return;T[n]=t;say(n,o,x)};
 const mineP=p=>p&&p.t=='U';
 // ----- moves -----
 const MOVE={spin:'spin',truck:'truck',hurdle:'hurdle'};
 if(typeof cmove=='function'){const _f=cmove;cmove=function(c,m,...a){const b=c&&(c.mc||0);const r=_f.call(this,c,m,...a);if(c&&m!='juke'&&(c.mc||0)>b)say(MOVE[m]||'whoosh',c,{v:mineP(c)?1:.6});return r}}
 if(typeof juke=='function'){const _f=juke;juke=function(c,...a){const b=c&&(c.jc||0);const r=_f.call(this,c,...a);if(c&&(c.jc||0)>b)say('juke',c,{v:mineP(c)?1:.6});return r}}
 if(typeof stiffArm=='function'){const _f=stiffArm;stiffArm=function(c,...a){const b=c&&(c.mc||0);const r=_f.call(this,c,...a);if(c&&(c.mc||0)>b)say('whoosh',c,{v:.8});return r}}
 if(typeof brokeTackle=='function'){const _f=brokeTackle;brokeTackle=function(p,h,...a){const k=h&&(h.trk>0?'truck':h.sa>0?'stiff':h.spin>0?'swat':h.hrd>0?'cleat':'stiff');const r=_f.call(this,p,h,...a);say(k,h,{v:k=='truck'?1:.8});say('ground',p,{at:.16,v:.7});return r}}
 if(typeof ragTackle=='function'){const _f=ragTackle;ragTackle=function(p,h,...a){const big=p&&h&&(p.hs>0||h.trk>0);const r=_f.call(this,p,h,...a);say('pads',h,{v:big?1:.7});if(big)say('helmet',h);say('ground',h,{at:.24,v:big?1:.75});return r}}
 if(typeof dvStart=='function'){const _f=dvStart;dvStart=function(p,...a){const r=_f.call(this,p,...a);if(p&&p.dv)say('dive',p,{v:p===cd?1:.6});return r}}
 if(typeof rushMove=='function'){const _f=rushMove;rushMove=function(m,...a){const p=cd,b=p&&(p.rm||0);const r=_f.call(this,m,...a);if(p&&(p.rm||0)>b){say(m=='bull'?'pads':m=='spin'?'spin':'stiff',p);if(!p.eng)say('juke',p,{at:.09})}return r}}
 if(typeof wrMove=='function'){const _f=wrMove;wrMove=function(r0,m,...a){const b=r0&&(r0.fk||0);const r=_f.call(this,r0,m,...a);if(r0&&(r0.fk||0)>b&&mineP(r0))say(m=='fake'?'juke':m=='release'?'stiff':'whoosh',r0,{v:.8});return r}}
 // ----- the ball -----
 if(typeof throwAt=='function'){const _f=throwAt;throwAt=function(...a){const was=P&&P.b&&P.b.st;const r=_f.apply(this,a);if(was=='qb'&&P.b.st=='air')say('release',P.off[0],{v:1.6});return r}}
 if(typeof tip=='function'){const _f=tip;tip=function(l,...a){const r=_f.call(this,l,...a);say('swat',l);return r}}
 if(typeof looseStart=='function'){const _f=looseStart;looseStart=function(c,...a){const r=_f.call(this,c,...a);once('fumble',1.5,c);return r}}
 if(typeof intReturn=='function'){const _f=intReturn;intReturn=function(...a){const us=G.poss!='U';const r=_f.apply(this,a);say(us?'first':'pickoff',null,{at:.08});return r}}
 if(typeof fumbleReturn=='function'){const _f=fumbleReturn;fumbleReturn=function(...a){const us=G.poss!='U';const r=_f.apply(this,a);say(us?'first':'pickoff',null,{at:.08});return r}}
 // ----- how a play ends -----
 if(typeof endPlay=='function'){const _f=endPlay;endPlay=function(k,...a){const was=!P||P.over,po=G&&G.poss,m0=G&&G.msg||'',b=P&&P.b,spot=b?{x:b.st=='air'||b.tx!=null?b.tx:b.x,y:b.ty!=null?b.ty:b.y}:null,car=b&&b.c;const r=_f.call(this,k,...a);
  try{if(was||!P||!P.over||!on())return r;const m=G.msg||'',u=po=='U';
   if(k=='td')say(u?'touchdown':'pickoff',null,{at:.12});
   else if(k=='inc'){if(/SWAT/i.test(m0))say('swat',spot);say('ground',spot,{at:.13,v:.8,p:1.25})}
   else if(k=='int')say(u?'pickoff':'first',null,{at:.1});
   else if(k=='fum'){once('fumble',1.5,car);say(u?'pickoff':'first',null,{at:.45})}
   else if(k=='sack')say('helmet',P.off[0]);
   if(k!='td'){if(/SAFETY/.test(m))say(u?'pickoff':'first',null,{at:.3});else if(/TURNOVER ON DOWNS/.test(m))say(u?'pickoff':'first',null,{at:.35});else if(/FIRST DOWN/.test(m)&&u)say('first',null,{at:.3,v:.85})}
   if(P.oob)say('whistle2',null,{at:.1})}catch(e){}return r}}
 if(typeof kEnd=='function'){const _f=kEnd;kEnd=function(...a){const kk=P&&P.kk,u=G.poss=='U';const r=_f.apply(this,a);try{if(kk&&kk.kind!='punt'&&on()){const good=/GOOD|is good/i.test(G.msg)&&!/no good/i.test(G.msg);if(u)say(good?'first':'bad',null,{at:.1})}}catch(e){}return r}}
 // ----- the kick meter: a tick for each tap, and a bright one when it lands in the green -----
 if(typeof kickTap=='function'){const _f=kickTap;kickTap=function(...a){const kk=P&&P.kk,m=kk&&kk.m2,s0=kk&&(kk.st+(m?m.ph+m.done:''));const r=_f.apply(this,a);
  try{if(kk&&kk.u&&s0!==kk.st+(m?m.ph+m.done:'')){const pow=m?!m.done:kk.st=='acc';let sweet=0;if(pow)sweet=kk.pow>=(kk.kind=='punt'?.75:Math.max(.05,Math.min(.95,kNeed(kk))));else{const g=kGreen(kk);sweet=kk.kind=='punt'?Math.abs(kk.acc)<.35:Math.abs(kk.acc)<g[0]}say(sweet?'sweet':'meter',null,{p:pow?1:1.12})}}catch(e){}return r}}
 // ----- calling the play -----
 if(typeof callTO=='function'){const _f=callTO;callTO=function(...a){const r=_f.apply(this,a);if(r){say('whistle2');say('whistle2',null,{at:.24,force:1})}return r}}
 if(typeof hotRoute=='function'){const _f=hotRoute;hotRoute=function(...a){const r=_f.apply(this,a);once('audible',.3,null,{v:.7});return r}}
 if(typeof pump=='function'){const _f=pump;pump=function(...a){const b=P&&P.pump;const r=_f.apply(this,a);if(P&&P.pump>0&&!(b>0))say('juke',P.off[0],{v:.7});return r}}
 // ----- the end of a game, a season, an achievement -----
 let champ=0;
 if(typeof finishSeason=='function'){const _f=finishSeason;finishSeason=function(...a){let c=null;try{c=R.lg.po.champ}catch(e){}const r=_f.apply(this,a);if(c===0){champ=1;say('champ',null,{bus:'ui',at:.2})}return r}}
 if(typeof endGame=='function'){const _f=endGame;endGame=function(...a){const live=G&&G.live,s=G&&G.sc.slice();champ=0;const r=_f.apply(this,a);if(live&&!champ){if(s[0]>s[1])say('win',null,{bus:'ui',at:.1});else if(s[0]<s[1])say('loss',null,{bus:'ui',at:.1});else say('toast',null,{bus:'ui'})}return r}}
 if(typeof simGame=='function'){const _f=simGame;simGame=function(quiet,...a){champ=0;const r=_f.call(this,quiet,...a);try{if(!quiet&&!champ){const m=String(lastMsg||'');if(/^Won/.test(m))say('good',null,{bus:'ui',at:.32});else if(/^Lost/.test(m))say('bad',null,{bus:'ui',at:.32})}}catch(e){}return r}}
 if(typeof achGet=='function'){const _f=achGet;achGet=function(id,...a){const n=!!ACHD[id];const r=_f.call(this,id,...a);if(!n&&ACHD[id])say('fame',null,{bus:'ui',at:.25});return r}}
 if(typeof ssxBurst=='function'){const _f=ssxBurst;ssxBurst=function(...a){once('power',.6);return _f.apply(this,a)}}
 // ----- every frame -----
 const Q={P:null,ph:'',q:0,w:'',sec:-1,pcl:-1,aud:null,cd:null,hs:0,sw:0,hk:0,eng:null,n:0,st:new WeakMap()};
 // footsteps: one step for every yard and a bit, louder the faster he runs
 function steps(p,v){if(!p||p.fall||p.gone)return;let s=Q.st.get(p);if(!s){Q.st.set(p,s={x:p.x,y:p.y,d:0});return}const d=Math.hypot(p.x-s.x,p.y-s.y);s.x=p.x;s.y=p.y;if(d>1.5){s.d=0;return}s.d+=d;
  if(s.d>1.15){s.d=0;const sp=Math.hypot(p.vx||0,p.vy||0);say('cleat',p,{v:v*clampv(sp/7,.35,1.15)})}}
 function frame(){if(!G||!P||!on()||!seen())return;const b=P.b||{},ph=G.phase,live=ph=='play';
  if(Q.P!==P){Q.P=P;Q.eng=new WeakSet();Q.n=0;Q.pcl=-1;if(ph=='pre'&&Q.ph=='post')say('set',null,{v:.7})}
  if(Q.ph!==ph){if(ph=='replay')say('replayIn');else if(Q.ph=='replay')say('replayOut');else if(ph=='motion')say('set');else if(live&&(Q.ph=='pre'||Q.ph=='motion')&&!P.kr)say('set',P.off[8],{v:.9});Q.ph=ph}
  if(live&&!P.over){
   if(b.st=='carry')steps(b.c,mineP(b.c)?1:.75);else if(b.st=='qb')steps(P.off[0],.5);
   if(G.poss!='U'&&cd&&cd!==b.c)steps(cd,.6);
   // the lines crash together, then more pads as blocks start
   P.off.forEach(o=>{const e=o.eng;if(e&&!Q.eng.has(o)){Q.eng.add(o);const f=Q.n++;if(f==0)say('pads',o,{v:.95});else if(f<9)once('pads',.13,o,{v:.4})}else if(!e&&Q.eng.has(o))Q.eng.delete(o)});
   if(cd){if(cd.hs>0&&!Q.hs)say('whoosh',cd);if((cd.swat>0&&!Q.sw)||(cd.hawk>0&&!Q.hk))say('jump',cd);Q.hs=cd.hs>0;Q.sw=cd.swat>0;Q.hk=cd.hawk>0;if(Q.cd&&Q.cd!==cd&&G.poss!='U'&&Q.cdP===P)say('tock',null,{v:.6});Q.cd=cd;Q.cdP=P}}
  // the weather: rain on the stadium, wind across the mics, thunder now and then
  if(SND.ft('weather')&&G.wx&&G.wx!='clear'){if(G.wx=='rain'){(Q.rain||(Q.rain=SND.loop('L_rain','crowd'))).set(1.3);const t=performance.now()/1000;if(!Q.thn)Q.thn=t+12+SND.rr()*30;if(t>Q.thn){Q.thn=t+35+SND.rr()*60;say('thunder',null,{bus:'crowd',v:.5+SND.rr()*.5,pan:SND.rr()*1.2-.6})}}
   else(Q.wind||(Q.wind=SND.loop('L_wind','crowd'))).set(G.wx=='wind'?1.5:.8,G.wx=='wind'?1.05:.85)}
  if(!G.live)return;
  if(Q.aud!=null&&G.aud<Q.aud&&ph=='pre'&&G.poss=='U')once('audible',.3);Q.aud=G.aud;
  if(Q.q&&G.q!==Q.q&&Q.G===G){say('whistle');if(G.q==3)say('whistle',null,{at:.7,force:1})}Q.q=G.q;Q.G=G;
  const w=(G.w2?1:0)+(G.w4?2:0);if(Q.w!==''&&w>Q.w)say('twomin');Q.w=w;
  // the last ten seconds of a half, and the play clock's last five
  const sec=Math.ceil(G.clk);if((G.q==2||G.q>=4)&&sec!==Q.sec&&sec<=10&&sec>0&&Q.sec-sec==1&&(live||G.run))say(sec<=3?'beep':'tick');Q.sec=sec;
  const pc=P.pcl==null?-1:Math.ceil(P.pcl);if(pc!==Q.pcl&&pc>0&&pc<=5&&ph=='pre'&&G.poss=='U')say('tock');Q.pcl=pc}
 if(typeof gameTick=='function'){const _f=gameTick;gameTick=function(...a){const r=_f.apply(this,a);try{frame()}catch(e){}return r}}
 // ----- the crowd, claps and drumline from sound2.js get the Crowd slider -----
 let cm=0;if(typeof sOut=='function'){const _o=sOut;sOut=function(){const b=_o();return cm&&SND.bus('crowd')||b};
  const wrap=k=>{const f=window[k];if(typeof f!='function')return;window[k]=function(...a){cm++;try{return f.apply(this,a)}finally{cm--}}};['sReact','sBand','sChant','sClaps'].forEach(wrap);
  const _b=sBus;sBus=function(){const had=SN.bus,r=_b();if(!had&&SN.bus&&SND.bus('crowd'))try{[SN.mur,SN.rum].forEach(g=>{g.disconnect();g.connect(SND.bus('crowd'))})}catch(e){}return r}}
}
