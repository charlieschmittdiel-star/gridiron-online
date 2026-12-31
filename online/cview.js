'use strict';
// Hardwood Lab and Pitch Lab online: both players get the game's own normal screen (online/hoops.html,
// online/soccer.html; after cp2.js and clobby.js). The court games' version of p2view.js. What differs between the two
// games is in cvhoops.js and cvsoccer.js (the object CVG).
//
// The games are written for one person: "you" are team 0, the player with the ring is G.ctl, your meter is G.meter, your
// calls are G.calls[0], your keys are KEYS. So for Player 2 the host's game is TURNED AROUND for a moment: cvFlip swaps
// everything that belongs to a side (teams, score, benches, who has the ball, the player you steer, your meter, your
// keys...), the game's own code runs, and it is turned back. That way every move, menu, message and key works for
// Player 2 exactly as it does for the host, without a second copy of the rules. While a friend plays:
// - cvIn(1, f) runs f as Player 2, cvIn(0, f) as the host (nested calls are fine; it always turns back). Everything that
//   is about one player (a shot, a pass, his computer brain) runs on his own side (cvBy).
// - the other person's player stays in G.ctl2, so the game's "somebody is steering him" checks hold; couch mode's own
//   keys, ring and text are hidden (cvHide).
// - Player 2's picture is made on their side too (cvState) and turned half round, so they attack the way the game's
//   player always does; golHostSend (court.js) sends it to them, everybody else gets the host's.
// Player 2's page draws that with the game's own code: scoreboard, ring, names, meter, tips, Menu. Keys, clicks, taps and
// menu choices go to the host:
//   {t:'k',c,d,v}  a game key pressed or let go (v: what the shot meter showed when it was let go, so what you see counts)
//   {t:'c',x,y}    a click on the court     {t:'sub',o,i}  a substitution (out, in)      {t:'set',...}  calls, plan, tactics
//   {t:'pz',on}    a menu of theirs is open: the game waits, as it does offline ({t:'pzx'} back: the host plays on)
//   {t:'me',...}   their own control settings and "automatic substitutions"
// The host checks every message, and only from the one guest in the seat (cp2.js). {t:'ui',f} tells their page to open
// one of the game's own screens (halftime, a timeout).
const CVW={f:0,g:null,on:null,vg:null,v:null,all:new Set(),hid:0,hc:null,sm:null,pz:0,pzP:0,pzU:0,meO:{},meA:undefined,   // host
 own:{},as:undefined,mine:0,org:{},ng:null,ph:'',ms:null,pk:0,pzS:0,pzI:0,meS:'',meT:0,mt:null,fz:null,ov:null,es:null,sd:''};   // guest
const CV_KEY=/^(Key[A-Z]|Digit\d|Space|Tab|Shift(Left|Right)|Arrow(Up|Down|Left|Right))$/;
const CV_TURN={KeyW:'KeyS',KeyS:'KeyW',KeyA:'KeyD',KeyD:'KeyA',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp',ArrowLeft:'ArrowRight',ArrowRight:'ArrowLeft'};
const CV_PZMAX=90000;   // the longest Player 2's menu holds up the game

// ---------- host: turning the game around ----------
const cvOn=()=>CVW.on!==null&&CVW.on===G&&!G.auto;
// their control settings: the keys of the game's own "Controls" switches
const cvCtl=()=>{try{return FCATS.find(c=>c[0]=='ctl')[2].split(' ').filter(k=>!['pad','touch','p2'].includes(k)).concat(CVG.own||[])}catch(e){return[]}};
function cvFresh(){
 if(CVW.g!==G){CVW.g=G;CVW.all=new Set();CVW.sm=null}
 const o={},p=CVW.v&&CVW.vg===G?CVW.v.p:G&&!CVG.mine.test(G.msg)?G:{};cvCtl().forEach(k=>o[k]=CVW.meO[k]);
 CVW.v={p:{msg:p.msg||'',msgT:p.msgT||0},K:{},o,as:CVW.meA,x:CVW.v&&CVW.vg===G?CVW.v.x:{}}}
function cvTurnOn(){if(CVW.on===G)return;cvFresh();CVW.on=CVW.vg=G;if(CVG.start)CVG.start()}
function cvOff(){if(CVW.on===null)return;cvPz(0);CVW.on=null;if(G&&CVW.g===G)cvFresh()}
const cvK=k=>k===0?1:k===1?0:k;
const cvBall=b=>{if(b)for(const k of CVG.ball)if(typeof b[k]=='number')b[k]=cvK(b[k])};
function cvFlip(){
 const g=G,v=CVW.v,sw=(o,k,s)=>{const a=o[k];o[k]=s[k];s[k]=a};CVW.f^=1;
 g.ent.forEach(e=>CVW.all.add(e));CVW.all.forEach(e=>{e.t=cvK(e.t)});   // (players who went off too: a shot of theirs may still be in the air)
 for(const k of CVG.pair){const a=g[k];if(Array.isArray(a)&&a.length>1){const t=a[0];a[0]=a[1];a[1]=t}}
 for(const k of CVG.side)if(k in g)g[k]=cvK(g[k]);
 for(const k of CVG.kof){const o=g[k];if(o&&typeof o=='object')o.k=cvK(o.k)}
 if(g.mom)g.mom=-g.mom;
 const S=g.shots;if(Array.isArray(S))for(const s of S)s.k=cvK(s.k);
 cvBall(g.b);
 for(const k of CVG.priv)sw(g,k,v.p);
 for(const k in v.o)sw(OPT,k,v.o);
 for(const k in KEYS)if(!(k in v.K))v.K[k]=0;for(const k in v.K)sw(KEYS,k,v.K);
 if(R){const a=R.autoSub;R.autoSub=v.as;v.as=a}
 const c=g.ctl;g.ctl=g.ctl2;g.ctl2=c;
 if(CVG.flip)CVG.flip(g,v)}
// run fn as one side (0 the host, 1 Player 2). A dead ball it starts goes on from that side too.
function cvIn(f,fn){
 if(!G||f===CVW.f)return fn();
 if(CVW.g!==G||!CVW.v)cvFresh();
 const g=G,hid=CVW.hid,d0=g.dead,b0=g.b;if(hid){g.ctl2=CVW.hc;CVW.hid=0}
 cvFlip();
 try{return fn()}
 finally{
  if(G===g){const d=g.dead;if(d&&d!==d0&&!d._cv){d._cv=1;if(typeof d.fn=='function'){const h=d.fn;d.fn=()=>cvIn(f,h)}}
   cvFlip();if(b0!==g.b)cvBall(b0);   // (the ball it came in with: the game may still read it)
   if(hid){CVW.hc=g.ctl2;g.ctl2=null;CVW.hid=1}}
  else CVW.f=CVW.hid=0}}
// run fn as if nobody else were playing (the game leaves out couch mode's split keyboard, blue ring and text)
function cvHide(fn){
 if(!G||CVW.hid||!cvOn())return fn();
 const g=G;CVW.hc=g.ctl2;CVW.hid=1;g.ctl2=null;
 try{return fn()}finally{if(G===g&&CVW.hid)g.ctl2=CVW.hc;CVW.hid=0}}
const cvOther=()=>CVW.hid?CVW.hc:G.ctl2;   // the other person's player
// ... and the rules inside it do know about the other person
function cvShow(fn){
 if(!CVW.hid)return fn();const g=G;g.ctl2=CVW.hc;CVW.hid=0;
 try{return fn()}finally{if(G===g){CVW.hc=g.ctl2;g.ctl2=null;CVW.hid=1}}}
// functions about one player: of(arguments) says whose side it is (1: the other side's, so turn around). wr: cvShow, or
// cvHide where the game's checks for "somebody else is steering" only mean couch mode
function cvBy(names,of,wr=cvShow){for(const n of names){const f=globalThis[n];if(typeof f!='function')continue;
 globalThis[n]=function(...a){return cvOn()?cvIn(of(a)===1?CVW.f^1:CVW.f,()=>wr(()=>f.apply(this,a))):f.apply(this,a)}}}
// the same for functions that take the team's number first
function cvByK(names,wr=cvShow){for(const n of names){const f=globalThis[n];
 globalThis[n]=function(k,...a){return cvOn()?cvIn(k===1?CVW.f^1:CVW.f,()=>wr(()=>f.call(this,k===1?0:k,...a))):f.call(this,k,...a)}}}
const cvT=a=>a[0]&&a[0].t;
// something the game starts for later (a timer) goes on from the side it was started on
{const f=globalThis.setTimeout;globalThis.setTimeout=function(h,ms,...a){
 if(CVW.f&&typeof h=='function'){const g=G,s=CVW.f;return f(()=>{if(G===g)cvIn(s,()=>h(...a))},ms)}return f(h,ms,...a)}}
// the host's screen and saves are never touched on Player 2's behalf
for(const n of['modal','closeModal','toast']){const f=globalThis[n];if(typeof f=='function')globalThis[n]=function(...a){if(CVW.f)return;return f.apply(this,a)}}
{const f=hSave;hSave=function(...a){if(CVW.f){return void Promise.resolve().then(()=>{if(!CVW.f)hSave()})}return f.apply(this,a)}}
// messages: both see what happened on the court, but "Perfect release!" or your own call is only yours
{const f=say;say=function(...a){
 if(!cvOn())return f.apply(this,a);
 const n=G.pbp&&G.pbp[0];const r=f.apply(this,a);
 if(CVW.f&&G.pbp&&G.pbp[0]&&G.pbp[0]!==n&&Array.isArray(G.pbp[0].sc))G.pbp[0].sc.reverse();   // (the play-by-play is kept the host's way round)
 const two=CVG.two&&CVG.two(String(a[0]));if(two){[G.msg,CVW.v.p.msg]=two;CVW.v.p.msgT=G.msgT;CVW.sm=null;return r}
 if(CVG.mine.test(String(a[0])))CVW.sm=null;else{CVW.v.p.msg=G.msg;CVW.v.p.msgT=G.msgT;CVW.sm=G.msg}
 return r}}
// (the game also changes a message it already shows: a foul's reason, the referee's line. Both copies then.)
function cvMsg(){
 const m=CVW.sm,p=CVW.v.p;if(m==null)return;
 if(G.msg!==m){p.msg=G.msg;p.msgT=G.msgT;CVW.sm=G.msg}else if(p.msg!==m){G.msg=p.msg;G.msgT=p.msgT;CVW.sm=G.msg}}
// their picture is turned half round (not in a penalty shootout, where everybody shoots at the same goal: CVG.still)
const cvRot=()=>!(CVG.still&&CVG.still());
// your stick: Player 2's is what they sent, turned like their picture
function cvVec(){if(performance.now()-GP2.t>1000||(CVG.novec&&CVG.novec()))return null;const m=Math.hypot(GP2.x,GP2.y),s=cvRot()?-1:1;return m>.2?[s*GP2.x/m,s*GP2.y/m]:null}
{const f=moveVec;moveVec=function(...a){return CVW.f?cvVec():cvHide(()=>f.apply(this,a))}}
{const f=hKey;hKey=function(...a){
 if(cvOn()&&!CVW.f&&CVW.pz&&a[1]&&a[0]=='KeyP'&&$('modal').hidden)return cvPlayOn();
 return cvHide(()=>f.apply(this,a))}}
{const f=userControls;userControls=function(...a){return cvHide(()=>f.apply(this,a))}}
if(typeof userControls2=='function'){const f=userControls2;userControls2=function(e,...a){return cvOn()?cvIn(CVW.f^1,()=>userControls(e,...a)):f.call(this,e,...a)}}
// who you steer, the meter: once for each side
{const f=setCtl;setCtl=function(...a){if(!cvOn())return f.apply(this,a);cvHide(()=>f.apply(this,a));cvIn(CVW.f^1,()=>cvHide(()=>f.apply(this,a)))}}
{const f=meterStep;meterStep=function(...a){if(!cvOn())return f.apply(this,a);
 for(const s of[0,1])if(cvOn())cvIn(s,()=>{const p=CVG.unmeter?CVG.unmeter():null;try{cvHide(()=>f.apply(this,a))}finally{if(p)p()}})}}
{const f=hDraw;hDraw=function(...a){return cvHide(()=>f.apply(this,a))}}
{const f=hStep;hStep=function(dt,...a){
 if(!cvOn()||G.rp||G.intro>0||!G.live)return f.call(this,dt,...a);
 const b=CVG.before?CVG.before():null,g=G,r=f.call(this,dt,...a);
 if(G===g&&cvOn()&&!G.rp)try{CVG.after(dt,b);cvMsg()}catch(e){console.error(e)}return r}}

// ---------- host: what Player 2 sends ----------
const cvNum=(v,a,b)=>{v=+v;return isFinite(v)?Math.min(b,Math.max(a,v)):null};
function cvHostMsg(m){
 if(m.t=='me'){const o=m.o&&typeof m.o=='object'?m.o:{};CVW.meO={};cvCtl().forEach(k=>{if(o[k]===0||o[k]===1)CVW.meO[k]=o[k]});CVW.meA=m.as?CVG.as[0]:CVG.as[1];
  if(CVW.v&&!CVW.f){cvCtl().forEach(k=>CVW.v.o[k]=CVW.meO[k]);CVW.v.as=CVW.meA}return}
 if(m.t=='pz')return cvPz(m.on?1:0);
 if(!cvOn())return;
 if(m.t=='k'){let c=String(m.c);const d=m.d?1:0;if(!CV_KEY.test(c)||(d&&G.paused&&!G.rp))return;if(!G.rp&&cvRot())c=CV_TURN[c]||c;
  return cvIn(1,()=>{KEYS[c]=d;
   if(!d&&m.v!=null){const t=CVG.meter(),v=cvNum(m.v,0,9);if(t&&v!=null&&Math.abs(v-t.t)<.5)t.t=v}   // the meter as they saw it
   try{hKey(c,!!d)}catch(e){console.error(e)}})}
 if(G.rp)return;
 if(m.t=='c'){const x=cvNum(m.x,-9,CVG.W+9),y=cvNum(m.y,-9,CVG.H+9);if(x!=null&&y!=null&&!G.paused)cvIn(1,()=>cvHide(()=>cvRot()?hClick(CVG.W-x,CVG.H-y):hClick(x,y)));return}
 if(m.t=='sub'){const o=+m.o,i=+m.i;if(Number.isInteger(o)&&Number.isInteger(i))cvIn(1,()=>cvHide(()=>CVG.sub(o,i)));return}
 if(m.t=='set')return cvIn(1,()=>cvHide(()=>CVG.set(m)))}
// a screen of the game that opens by itself (halftime, a timeout): on Player 2's page, and the game waits for them
function cvUI(f){if(!cvOn())return;netSend({t:'ui',f},GP2.id);CVW.pz=CVW.pzU=performance.now();CVW.pzP=1;G.paused=true}
// Player 2's menu is open: the game waits, the way your own menu makes it wait
function cvPz(on){
 CVW.pzU=0;if(on){if(!cvOn())return;CVW.pz=performance.now();if(!G.paused){G.paused=true;CVW.pzP=1}return}
 CVW.pz=0;if(CVW.pzP){CVW.pzP=0;if(G&&G===CVW.on&&$('modal').hidden)G.paused=false}}
function cvPlayOn(){CVW.pz=CVW.pzP=0;if(G)G.paused=false;netSend({t:'pzx'},GP2.id)}
function cvHostTick(now){
 if(!CVW.pz)return;if(!cvOn())return cvPz(0);
 if(now-CVW.pz>CV_PZMAX)return cvPlayOn();
 if(CVW.pzU&&now-CVW.pzU>4000)return cvPz(0);   // (their page never opened it)
 if(!G.paused&&!G.rp){G.paused=true;CVW.pzP=1}}
const cvMn=()=>!$('modal').hidden||(G.paused&&!CVW.pz)?1:0;   // for Player 2: is the host in a menu (or paused)?
function cvSign(t){
 if(GOL.role=='host')return CVW.pz&&cvOn()?gp2Nm()+' is in the menu... (P: play on)':t;
 return CVW.pzS&&gp2Mine()?'':t}

// ---------- host: Player 2's picture ----------
// who gets it: the friend in the seat, from the moment they played in this game until it is gone (the final score too)
const cvView=id=>GP2.id===id&&!!G&&CVW.vg===G&&Array.isArray(G.tm)?1:0;
// their team is team 0 of the league on their page, and the host's has their number
const cvTid=i=>i===G.tm[0]?G.tm[1]:i===G.tm[1]?G.tm[0]:i;
function cvState(){if(cvOn())cvMsg();return cvIn(1,()=>{
 const c=G.ctl2,fx=G.mvFx;if(CVG.pic)CVG.pic();G.cvRp=G.rec&&G.rec.length>20&&!G.rp?1:0;G.ctl2=null;if(Array.isArray(fx))G.mvFx=fx.filter(f=>f._f!==0);
 GOL.tr=cvTr;GOL.skip=CVG.skip;GOL.tid=cvTid;
 try{return golState()}finally{G.ctl2=c;if(Array.isArray(fx))G.mvFx=fx;GOL.tr=GOL.skip=GOL.tid=null}})}
function cvTr(k,v){
 if(k=='G.tm')return Array.isArray(v)?v.map(cvTid):v;if(k=='G.home'||k=='G.olt')return cvTid(v);
 if(k=='G.pbp')return Array.isArray(v)?v.map(x=>x&&Array.isArray(x.sc)?{...x,sc:x.sc.slice().reverse()}:x):v;
 if(!cvRot())return v;
 if(k=='pos'){for(let i=0;i+2<v.length;i+=4){v[i]=golR2(CVG.W-v[i]);v[i+1]=golR2(CVG.H-v[i+1]);if(i+3<v.length)v[i+3]=cvA(v[i+3])}return v}
 return CVG.turn(k[0]=='e'?'e.'+k.slice(k.indexOf('.')+1):k,v)}
const cvX=v=>typeof v=='number'?golR2(CVG.W-v):v,cvY=v=>typeof v=='number'?golR2(CVG.H-v):v,cvN=v=>typeof v=='number'&&v?golR2(-v):v;
const cvA=v=>typeof v=='number'?golR2(v>0?v-Math.PI:v+Math.PI):v;
// change some fields of an object: places (x and y fields), speeds and directions
const cvP=(o,xs,ys)=>{if(o&&typeof o=='object'){for(const k of xs)if(k in o)o[k]=cvX(o[k]);for(const k of ys)if(k in o)o[k]=cvY(o[k])}return o};
const cvV=(o,...ks)=>{if(o&&typeof o=='object')for(const k of ks)if(k in o)o[k]=cvN(o[k]);return o};
function cvCast(c){
 const r={...c.R},sw=a=>Array.isArray(a)?a.map((x,i)=>{const j=cvTid(i);return j<a.length?a[j]:x}):a;
 r.t=sw(r.t);if(Array.isArray(r.rot))r.rot=sw(r.rot);
 r.pl=(c.R.pl||[]).map(p=>p&&typeof p.tid=='number'&&cvTid(p.tid)!==p.tid?{...p,tid:cvTid(p.tid)}:p);
 for(const k of['autoSub',...CVG.priR])delete r[k];if(CVG.cast)CVG.cast(r);return{...c,R:r,me:1}}
const cvFrames=fr=>fr.map(f=>CVG.frame(f));
const cvMk=mk=>mk.map(a=>[cvX(a[0]),...a.slice(1)]);

// ---------- guest: the game's own screen ----------
// the settings: the host's rules, your own look, camera, sound and controls
const CV_RULE=new Set(['shoot','att','move','def','rules','set','book']),CV_TUNE=/^[hs][A-Z][A-Za-z]+$/;
const cvRule=()=>{const s=new Set();try{HFEATS.forEach(f=>{if(CV_RULE.has(fcCat(f[1])))s.add(f[1])});(CVG.own||[]).forEach(k=>s.delete(k))}catch(e){}return s};
function cvOpt(m){
 const h=m.OPT,rule=cvRule(),mine=k=>!rule.has(k)&&!CV_TUNE.test(k)&&k!='mode';
 if(CVW.mine)for(const k in OPT)if(mine(k)&&k!='p2')CVW.own[k]=OPT[k];   // (what you changed on this page)
 CVW.mine=m.me?1:0;if(!m.me)return h;
 const o={};for(const k in CVW.own)if(mine(k))o[k]=CVW.own[k];for(const k in h)if(!mine(k))o[k]=h[k];return o}
// watching starts (court.js, before it switches the game's own menus off): keep what is yours
function cvWatchOn(){
 CVW.own={...OPT};try{MODEOFF.clear()}catch(e){}CVW.as=R?R.autoSub===CVG.as[0]:CVG.as[0]===undefined;if(CVG.mineIn)CVG.mineIn();
 for(const n of['gameMenu','endUI','hKey',...CVG.keep])if(typeof globalThis[n]=='function')CVW.org[n]=globalThis[n]}
{const f=golWatchOn;golWatchOn=function(...a){const first=!document.body.classList.contains('golw');f.apply(this,a);
 if(!first)return;gameMenu=cvMenu;endUI=cvEnd;hClick=(x,y)=>{if(gp2Play()&&!G.paused&&$('modal').hidden)gp2Send({t:'c',x:golR2(x),y:golR2(y)})};CVG.guest()}}
// keys, before the game sees them (court.js): while you play, the game's own handlers get them as always
function golP2Key(e){return gp2Play()}
// ... and what they do with one ends up here (so do the touch buttons and a gamepad)
function cvKeyOut(code,down){
 if(!gp2Play())return;
 if(code=='KeyP'){if(down&&(CVW.pk||!G.paused)){CVW.pk^=1;G.paused=!!CVW.pk;cvSync()}return}
 if(CVG.local.test(code)&&!G.rp){try{const m=G.msg;CVW.org.hKey(code,down);if(G.msg!==m)CVW.lm={m:G.msg,t:performance.now()+1000*(G.msgT||1)}}catch(e){console.error(e)}return}
 if(CVG.mapKey)code=CVG.mapKey(code,down);
 if(!CV_KEY.test(code)||!!GP2.down[code]===!!down)return;
 GP2.down[code]=down?1:0;cvSync();const m={t:'k',c:code,d:down?1:0};
 // (what counts is the meter as last drawn, as in your own game, not where it would be by now)
 if(!down){let v=cvMeterV(performance.now());if(v!=null&&CVW.fz!=null&&CVW.fk===CVW.mt.k&&CVW.fz<v)v=CVW.fz;if(v!=null&&CVG.meterKey(code,CVW.mt)){m.v=Math.round(v*1000)/1000;CVW.mt.rel=v}}
 gp2Send(m)}
function cvTap(code){cvSync();gp2Send({t:'k',c:code,d:1});gp2Send({t:'k',c:code,d:0})}
addEventListener('blur',()=>{if(!gp2Mine())return;for(const c in GP2.down)if(GP2.down[c]){GP2.down[c]=0;gp2Send({t:'k',c,d:0})}});
// a menu of yours is open (or you paused): the host's game waits for you
function cvSync(){
 const want=gp2Play()&&(!$('modal').hidden||CVW.pk)?1:0;
 if(!want)CVW.pzI=0;if(CVW.pzI||want===CVW.pzS)return;
 CVW.pzS=want;gp2Send({t:'pz',on:want})}
{const f=golP2GuestMsg;golP2GuestMsg=function(m){
 if(m.t=='pzx'){CVW.pzS=CVW.pk=0;CVW.pzI=1;if(G)G.paused=false;return}   // the host plays on
 if(m.t=='ui'){setTimeout(()=>{if(gp2Play())try{CVG.ui(String(m.f||''))}catch(e){console.error(e)}},GOL_DELAY+80);return}   // (once the screen has caught up)
 return f(m)}}
// the pause menu: the game's own, without what only the host can do (the same for both in a league game, cmatch.js)
const CV_NOMENU=/simRest|ssGo|lvAsk|lvGo|glbEnd|Quit|exitAsk/i;
function cvMenu(){
 if(!gp2Play())return G&&G.phase=='over'?cvEnd():undefined;
 G.rec=G.cvRp?Array(30):null;   // (the host's recording: the menu only looks whether there is one)
 try{CVW.org.gameMenu()}catch(e){console.error(e)}finally{G.rec=null}
 const m=$('modal'),row=m.querySelector('.row');if(m.hidden||!row)return;
 row.querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(CV_NOMENU.test(o))b.remove();
  else if(/startReplay/.test(o))b.setAttribute('onclick',"closeModal();G.paused=false;cvTap('KeyY')")});
 if(typeof CMT=='undefined'||!CMT)row.insertAdjacentHTML('beforeend',B('closeModal();netSend({t:\'p2\',on:0})','Just watch')+B("golLeave('left')",'Leave the room'))}
// the result screen, as after your own game (the host's league keeps the result)
function cvEnd(){
 if(!gp2Mine()||!G||G.phase!='over'||CVW.es===G)return;CVW.es=CVW.ov=G;
 try{CVW.org.endUI()}catch(e){console.error(e);return closeModal()}
 $('modal').querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';
  if(/doneGame|glbEnd\(\)/.test(o)){b.setAttribute('onclick',typeof CMT!='undefined'&&CMT?"closeModal();golLeave('left')":'closeModal()');b.textContent='Close'}else if(/playHL|glbEnd/.test(o))b.remove()})}
// each frame, before and after the host's updates (golGuestFrame, court.js)
function cvBefore(){
 if(!gp2Play()||CVW.ms==null)return;const s=CVG.sig();if(s!==CVW.ms){CVW.ms=s;gp2Send({t:'set',...JSON.parse(s)})}}
function cvAfter(now){
 if(!gp2Mine()||!G||!G.ent||!G.ent.length){CVW.ms=null;CVW.ph='';if(CVW.meS){CVW.meS='';HIDEHELP=true;const t=$('tch');if(t)t.hidden=true}CVW.ng=null;return}
 if(G!==CVW.ng){CVW.ng=G;CVW.ph=G.phase;CVW.pk=CVW.pzS=CVW.pzI=0;CVW.mt=CVW.fz=null;HIDEHELP=false;try{touchShow();hResize()}catch(e){}if(CVG.fresh)CVG.fresh()}
 if(now-CVW.meT>1000||!CVW.meS){CVW.meT=now;const o={};cvCtl().forEach(k=>{if(OPT[k]!=null)o[k]=OPT[k]===0?0:1});const s=JSON.stringify([o,CVW.as]);if(s!==CVW.meS){CVW.meS=s;gp2Send({t:'me',o,as:CVW.as?1:0})}}
 if(R)R.autoSub=CVG.as[CVW.as?0:1];
 if(CVW.lm){if(now<CVW.lm.t){G.msg=CVW.lm.m;G.msgT=1}else CVW.lm=null}   // ("Control hints hidden": only this page knows)
 CVW.ms=CVG.sig();
 if(G.phase!==CVW.ph){CVW.ph=G.phase;if(CVG.phase&&gp2Play())try{CVG.phase(G.phase)}catch(e){console.error(e)}}
 // an open substitutions screen follows the game
 const d=$('modal').hidden?'':CVG.subSig();if(d!==CVW.sd){const was=CVW.sd;CVW.sd=d;if(d&&was)try{CVG.subDraw()}catch(e){console.error(e)}}
 cvSync();cvMeter(now);
 if(G.phase=='over'&&CVW.ov!==G){const g=CVW.ov=G;setTimeout(()=>{if(G===g)cvEnd()},900)}}
// ---------- guest: the same building ----------
// Some looks are picked by the home team's league number (the floor, the crowd, the mowing pattern, the stadium's name)
// or are the host's own team's (a custom jersey or floor), and on this page the two teams have swapped numbers. cvReal
// runs fn with the host's numbers. cvReals: the game's drawing functions that need it (cvhoops.js, cvsoccer.js).
let CVR=0;
function cvReal(fn){
 const g=G,T=R&&R.t,m=g&&g.tm;if(CVR||GOL.role!='guest'||!CVW.mine||!T||!Array.isArray(m)||!T[m[0]]||!T[m[1]])return fn();
 const[a,b]=m,A=T[a],B=T[b],h=g.home;CVR=1;T[a]=B;T[b]=A;g.tm=[b,a];g.home=h===a?b:h===b?a:h;
 try{return fn()}finally{T[a]=A;T[b]=B;g.tm=m;g.home=h;CVR=0}}
function cvReals(names){for(const n of names){const f=globalThis[n];if(typeof f=='function')globalThis[n]=function(...a){return cvReal(()=>f.apply(this,a))}}}
// ---------- guest: your shot meter ----------
// Everything else is shown 110 ms late so it can glide, but a meter you have to stop at the right moment is shown from the
// newest update, moved on by itself between updates; when you let go, the host counts what you saw.
function cvNote(m){
 if(!gp2Mine()||!Array.isArray(m.s))return;if(m.f)CVW.mt=null;
 for(let i=0;i<m.s.length;i+=2){const v=CVG.meterIn(m.s[i],m.s[i+1]);if(v===undefined)continue;const o=CVW.mt;
  if(!v){if(o&&o.k===m.s[i])CVW.mt=null;continue}
  const go=o&&o.k===m.s[i]&&v.t>=o.t,dt=go?(m.tm-o.tm)/1000:0;
  CVW.mt={k:m.s[i],raw:v,t:v.t,tm:m.tm,r:go?(dt>.02?o.r*.4+.6*Math.min(2,(v.t-o.t)/dt):o.r):CVG.mrate,sh:go?o.sh:0,rel:go?o.rel:null}}}
function cvMeterV(now){const m=CVW.mt;if(!m||GOL.off==null)return null;if(m.rel!=null)return m.rel;
 return m.sh=Math.max(m.sh||0,m.t+m.r*Math.min(.12,Math.max(0,(now-GOL.off-m.tm)/1000)))}
function cvMeter(now){const v=cvMeterV(now);if(v!=null){CVW.fz=v;CVW.fk=CVW.mt.k;CVG.meterPut(v,CVW.mt.raw,CVW.fk)}else if(CVW.fz!=null&&!CVG.meterHold(CVW.fz,CVW.fk))CVW.fz=null}
