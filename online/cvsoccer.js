'use strict';
// Pitch Lab online, both players on the game's own screen: soccer's part of cview.js (online/soccer.html, after it).
// CVG says which values of the game belong to a side, to a person, or are places on the pitch; below it, the rules that
// have to run on the right person's side: set pieces, penalties, kick-offs, headers.
const CVG={W:105,H:68,mrate:1,
 // how fast a player gets going (up) and stops (moveAll in sc-move2.js), meters per second each second
 acc:(e,up)=>(up?2:2.6)*(8+((e.p.sk.acc||60)-60)*.08),
 // two values each, one per team / a team's number / objects with a team's number in k
 pair:['sc','dir','tm','bench','subs','slots','poss','tac','talk','xg'],side:['lastTeam'],kof:['sp','spPost','cel'],ball:[],
 // one person's own: his meters, his messages and hints, whether he steers, his kick-off, his header
 priv:['meter','lastMeter','pm','ctlInput','koHold','p3pre','p3call','hd','cpAfter','swT','press2','hints','msg','msgT','callT','fcp','fcspr'],
 // drawn from the page's own copy: not sent
 skip:new Set(['hints','swT','press2','camL','rpHint']),
 // "pick the closest player for me" is your own setting, wherever the game lists it
 own:['autoSw'],as:[undefined,false],priR:['coach','tac0','xi','cform','bn'],keep:['cpCall','ccMove'],local:/^Key[HB]$/,
 // messages about what you did yourself (nobody else gets them)
 mine:/^(Pass it!|Here! Pass it!|No pass this time|Too far away|You are |Kick-off: pass|Pass it to kick off|Coach: |Formation: |Corner: |Park the bus$|Defensive$|Balanced$|Attacking$|All-out attack$|(Low|Medium|High) press$|Keeper out!|First-time |Finesse shot|Chip!|Pressing!|The team comes out pressing|Heavy touch|Perfect header!|Good header|Header: |Drag back!|Knocked it past|Sold him the|One-two!|Pass and go|Overhead camera|Match camera|Control hints)| makes a run!$/,
 flip(g,v){
  for(const n of['_l3','_a3mk','_brk','_a5']){const o=g[n];if(o){const a=o[0];o[0]=o[1];o[1]=a}}   // what the AI worked out for a team this step
  if(Array.isArray(g.goals))for(const x of g.goals)x.k=cvK(x.k);
  const so=g.so;if(so){for(const k of['g','n','log','idx','ord']){const a=so[k];if(Array.isArray(a)&&a.length>1){const t=a[0];a[0]=a[1];a[1]=t}}so.turn=cvK(so.turn);so.w=cvK(so.w)}
  // who takes this set piece or penalty, or keeps goal: said for each person (the other's waits in _ou)
  const sp=g.sp,pn=g.pen;if(sp){const u=sp.user;sp.user=sp._ou||false;sp._ou=u}if(pn){const u=pn.user;pn.user=pn._ou||null;pn._ou=u}
  if(R){const x=v.x;for(const k of['coach','tac0','xi','cform']){const a=R[k];R[k]=x[k];x[k]=a}const t=R.t[0],f=t.form;t.form=x.form;x.form=f}},   // your tactics board, on their team
 // a friend takes over a team the computer coached: the normal starting tactics
 start(){if(!G._cvs){G._cvs=1;if(G.tac)G.tac[1]={m:'bal',p:'mid',w:'norm',s:'mix'};if(G.talk)G.talk[1]=null;CVW.v.x.form=(R.t[G.tm[1]]||{}).form}},
 // one step of the game does some things for "your" side only: the same for the other person
 before(){
  const p=CVW.v.p,s={g:CV_DN.map(k=>G[k]),p:CV_DN.map(k=>p[k]),pm:p.pm,ko:cvWait()?G.clk:null,st:null};
  if(G.phase=='live')cvIn(1,()=>{const c=ccOK()&&R.coach&&R.coach.cap;if(c!=null&&onT(0).some(e=>e.p.id===c)){s.st={};onT(0).forEach(e=>{s.st[e.p.id]=G.st[e.p.id]})}});return s},
 after(dt,s){
  const p=CVW.v.p;CV_DN.forEach((k,i)=>{if(s.g[i]>0&&G[k]===s.g[i])G[k]-=dt;if(s.p[i]>0&&p[k]===s.p[i])p[k]-=dt});
  if(s.ko!=null&&G.phase=='live'&&G.clk>s.ko)G.clk=s.ko;   // (their kick-off: the clock waits for the pass)
  if(s.st)for(const id in s.st){const a=s.st[id],b=G.st[id];if(a!=null&&b!=null&&b<a)G.st[id]=b+(a-b)*.08}   // (their captain)
  cvIn(1,()=>cvHide(()=>{
   if(s.pm&&G.pm===s.pm)s.pm.t+=dt*(scPass()-1);
   // charging before the ball arrives (sc-play3.js)
   const P=G.p3pre;if(P){P.age+=dt;if(P.down)P.t+=dt;const e=P.e,b=G.b;
    if(G.phase!='live'||P.age>3.2||e.off||b.own&&b.own!==e||b.kind=='shot'&&b.shot||!b.own&&G.ctl!==e)G.p3pre=null;
    else if(b.own===e){G.p3pre=null;p3Fire(P,e)}}
   // a corner played to the edge of the box (sc-corner.js)
   const C=G.cpAfter;if(C){C.t-=dt;if(C.t<=0||G.phase!='live')G.cpAfter=null;else if(G.b.own===C.e&&C.e!==G.ctl){G.cpAfter=null;C.e.cd.dec=0;shoot(C.e,.85,null)}}}))},
 meter(){const n=G.phase=='pen'&&G.pen,s=G.phase=='dead'&&G.sp;return G.meter||(n&&(n.hold||n.meter))||(s&&(s.s3&&s.s3.hold||s.hold))||G.pm||(G.p3pre&&G.p3pre.down?G.p3pre:null)},
 // (an old-style penalty's meter is the shooter's: it stands still while the other side's meter runs)
 unmeter(){const n=G.pen;if(!n||!n.meter||!n.e||n.e.t===0)return null;G.pen=null;return()=>{if(!G.pen)G.pen=n}},
 // the shootout: both shoot at the same goal, so nobody's picture is turned
 still:()=>!!G.so,novec:()=>!!G._s3mv,
 sub(o,i){const p=G.bench[0].includes(i)&&R.pl.find(q=>q.id===i),e=onT(0).find(x=>x.p.id===o);if(p&&e)subOn(0,e,p)},
 set(m){
  const c=G.tac&&G.tac[0],has=(O,k)=>typeof k=='string'&&Object.hasOwn(O,k);
  if(c&&feat('tact')){if(has(MENT,m.m))c.m=m.m;if(has(PRESS,m.p))c.p=m.p;if(has(WIDTH,m.w))c.w=m.w;if(has(STYLE,m.s))c.s=m.s}
  if(m.co&&typeof m.co=='object')R.coach=cvCoach(m.co);
  if(ccOK()&&G.phase!='over'){const was=CCCTX;CCCTX='match';try{
   if(has(FORMS,m.form)){ccForm(m.form);GOL.castSig=''}
   if(Array.isArray(m.mv)){const i=m.mv[0],x=cvNum(m.mv[1],.1,.76),y=cvNum(m.mv[2],.04,.96);if(Number.isInteger(i)&&i>0&&i<11&&x!=null&&y!=null){ccMove(i,x,y);GOL.castSig=''}}}finally{CCCTX=was}}
  if(['calm','praise','demand'].includes(m.tk)&&G.half==2&&G.talk&&!G.talk[0])giveTalk(0,m.tk)},
 pic(){G.cvKo=cvWait()?1:0},   // (the host is about to kick off: nobody else moves yet)
 cast(r){if(CVW.v&&CVW.v.x.form&&r.t[0])r.t[0]={...r.t[0],form:CVW.v.x.form}},
 // Player 2's picture: turned half round
 turn(k,v){
  if(k=='e.vx'||k=='e.vy')return cvN(v);if(k=='e.runY')return cvY(v);if(k=='G.netSide')return v?0:1;
  if(!v||typeof v!='object')return v;
  switch(k){
   case'G.dir':return v.map(cvN);
   case'G.b':cvV(v,'vx','vy');cvP(v,['passX'],[]);cvP(v.land,['x'],['y']);cvP(v.crossT,['x'],['y']);cvP(v.offside,['x'],['y']);if(v.shot)cvP(v.shot.long4,[],['ty']);
    if(v.spin&&Array.isArray(v.spin.w)){v.spin.w[0]=cvN(v.spin.w[0]);v.spin.w[1]=cvN(v.spin.w[1])}return v;
   case'G.sp':cvP(v,['x'],['y','npY']);cvP(v.aim,['x'],['y']);cvP(v.wallC,['x'],['y']);cvV(v.wallC,'px','py','ux','uy');if(v.s3&&Array.isArray(v.s3.tg))v.s3.tg.forEach(t=>cvP(t,['x'],['y']));return v;
   case'G.spPost':cvP(v.land,['x'],['y']);return v;
   case'G.pen':cvP(v,[],['ay']);cvP(v.cpu,[],['ay']);cvV(v,'dv','aim','dive');if(typeof v.s3i=='number')v.s3i=4-v.s3i;return v;
   case'G.hd':cvP(v.c,['x'],['y']);return v;
   case'G.cel':return cvP(v,['tx'],['ty']);
   case'e.spot':case'e.a5':case'e.a5s':return cvP(v,['x'],['y']);
   case'e.dive':return cvP(v,[],['ty','y0']);
   case'e.dash':return cvV(v,'x','y')}
  return v},
 frame(f){const r=cvRot(),X=r?cvX:v=>v,Y=r?cvY:v=>v,A=r?cvA:v=>v,N=r?cvN:v=>v;
  return{...f,e:f.e.map(a=>[a[0],cvK(a[1]),X(a[2]),Y(a[3]),A(a[4]),a[5],N(a[6]),N(a[7]),...a.slice(8)]),b:[X(f.b[0]),Y(f.b[1]),f.b[2],f.b[3],N(f.b[4]),N(f.b[5])],sc:[f.sc[1],f.sc[0]]}},
 // ---------- the host's page: Shift shoots, Space passes (sc-ctl2.js, sc-ctl3.js turn that off in couch mode) ----------
 keyFirst(e){
  if(e.type=='keypress')return;const own=GSO.mine.has(e);if(!own&&!RMK.syn.has(e)&&(e.code in RMK.down||(rmkHas()&&e.code in rmkMap())))return;   // (a key you moved comes again under its other name)
  if(!own&&golEvenMs()>=5)return;   // ("even out lag" holds it back first: social.js)
  cvHide(()=>{for(const f of e.type=='keydown'?[shDown,k3Down]:[shUp,k3Up])f(e)})},
 // ---------- Player 2's page ----------
 // from your own league: your usual tactics
 mineIn(){const c=R&&R.coach||{},x=CVW.x={tac:R&&R.tac0?{...R.tac0}:null,co:{}};for(const k of['line','tempo'])if(c[k])x.co[k]=c[k];if(c.sp&&c.sp.cplay)x.co.sp={cplay:c.sp.cplay}},
 guest(){
  subDo=id=>{if(!SUBP)return;gp2Send({t:'sub',o:id,i:SUBP});SUBP=null;subUI()};
  giveTalk=(k,t)=>gp2Send({t:'set',tk:t});
  cpCall=id=>{const i=CPLAYS.findIndex(c=>c[0]==id);if(i>=0)cvTap('Digit'+(i+1))};
  ccForm=f=>{gp2Send({t:'set',form:f});R.t[0].form=f};
  ccMove=(i,x,y)=>{CVW.org.ccMove(i,x,y);CVW.x.cform=R.cform;gp2Send({t:'set',mv:[i,golR2(x),golR2(y)]})}},
 // (a new game, or the host's league arrived again: your tactics board goes with you)
 board(){if(R&&CVW.rr!==R){CVW.rr=R;R.coach=CVW.x.co;if(CVW.x.cform)R.cform=CVW.x.cform;if(CVW.x.tac)R.tac0=CVW.x.tac}else if(R&&R.tac0)CVW.x.tac=R.tac0},
 fresh(){if(!G.hints)G.hints={};CVG.board();gp2Send({t:'set',...(CVW.x.tac||{}),co:R.coach})},
 sig(){CVG.board();const c=G.tac&&G.tac[0]||{};return JSON.stringify({m:c.m,p:c.p,w:c.w,s:c.s,co:R&&R.coach||0})},
 ui(f){if(f=='talk'){G.paused=true;talkUI()}},
 subSig(){const h=$('modal').querySelector('h2'),r=G.ent.map(e=>e.p&&e.p.id).join();
  if(h&&/^Substitutions/.test(h.textContent))return's'+r+'|'+(G.bench&&G.bench[0])+'|'+(G.subs&&G.subs[0]);
  return $('ccbox')?'t'+R.t[0].form+onT(0).map(e=>[e.p&&e.p.id,e.i,e.pos,golR2(e.hx),golR2(e.hy)]).join():''},
 subDraw(){if($('ccbox'))ccRender();else subUI()},
 meterIn(k,v){
  if(k=='G.meter'||k=='G.pm')return v&&typeof v.t=='number'?v:null;
  if(k=='G.p3pre')return v&&v.down&&typeof v.t=='number'?v:null;
  const h=k=='G.pen'?v&&v.user!='keep'&&(v.hold||(v.fc?null:v.meter)):k=='G.sp'?v&&v.user&&(v.s3&&v.s3.hold||v.hold):undefined;
  return h===undefined&&k!='G.pen'&&k!='G.sp'?undefined:h&&typeof h.t=='number'?{t:h.t}:null},
 meterKey:(c,m)=>m.k=='G.pm'?c=='KeyE'||c=='KeyQ':m.k=='G.p3pre'?c==m.raw.code:c=='Space',
 // the penalty camera looks at the goal from behind the shooter: A and D are up and down the goal line. Your page knows
 // which way it looks, so it says so (a key goes up as what it went down as)
 mapKey(c,down){const M=CVW.km=CVW.km||{};if(!down){const r=M[c]||c;delete M[c];return r}
  const s=G&&(G.so||G.phase=='pen')?c4PenDir():0,l=c=='KeyA'||c=='ArrowLeft',r=c=='KeyD'||c=='ArrowRight';return M[c]=s&&(l||r)?l===s>0?'KeyW':'KeyS':c},
 meterAt(k){const p=G.pen,s=G.sp;return k=='G.pen'?p&&(p.hold||p.meter):k=='G.sp'?s&&(s.s3&&s.s3.hold||s.hold):G[k.slice(2)]},
 meterPut(t,raw,k){
  let o=CVG.meterAt(k);if(!o){const p=G.pen,s=G.sp;if(k=='G.pen'){if(!p||p.done||p.st=='kick')return;o=p[p.fc?'hold':'meter']={t}}else if(k=='G.sp'){if(!s||!s.user)return;o=(s.s3||s).hold={t}}else o=G[k.slice(2)]=golDec(raw)}
  o.t=t},
 meterHold(t,k){const o=CVG.meterAt(k);if(o)o.t=t;return!!o},
 // standing still at a kick-off, or running onto a pass by himself: the host's game moves your player, not your stick
 busy:e=>{const b=G.b;return!!(G.koHold||G.cvKo||(b&&!b.own&&b.to===e&&b.kind!='shot'&&feat('recv2')))}};
const CV_DN=['msgT','press2','callT'];   // counting down, one for each person
// a coach's settings from the other page: only what the board can say, about their own players
function cvCoach(c){
 const o={line:Object.hasOwn(CC_LINE,c.line)?c.line:'norm',tempo:Object.hasOwn(CC_TEMPO,c.tempo)?c.tempo:'norm',pi:{},sp:{},cap:null},own=new Set(onT(0).map(e=>e.p.id).concat(G.bench[0]||[])),id=v=>own.has(+v)?+v:null;
 if(c.pi&&typeof c.pi=='object')for(const k of Object.keys(c.pi).slice(0,60)){const p=c.pi[k],q={};if(id(k)==null||!p||typeof p!='object')continue;for(const f in CC_PI)if(typeof p[f]=='string'&&Object.hasOwn(CC_PI[f][1],p[f]))q[f]=p[f];o.pi[+k]=q}
 const s=c.sp&&typeof c.sp=='object'?c.sp:{};for(const k of['corner','fk','pen'])if(id(s[k])!=null)o.sp[k]=+s[k];
 if(s.cplay=='mix'||CPLAYS.some(x=>x[0]===s.cplay))o.sp.cplay=s.cplay;if(c.cap!=null)o.cap=id(c.cap);return o}

// drawn with the host's team numbers: the same building on both screens
cvReals(['drawStadium','drawPitch','c4Backdrop','drawIntro']);

// ---------- rules, each on the side of the person it is about ----------
cvBy(['give','passTo','shoot','headShot','tackle','skill','finesse','penStart','homeSpot'],cvT,cvHide);
cvBy(['penStep','fcPenStep'],()=>G.pen&&G.pen.e&&G.pen.e.t,cvHide);
cvBy(['soNext'],()=>G.so&&G.so.turn,cvHide);
cvByK(['kickoff'],cvHide);
{const f=restart;restart=function(kind,k,...a){return cvOn()?cvIn(k===1?CVW.f^1:CVW.f,()=>cvHide(()=>f.call(this,kind,0,...a))):f.call(this,kind,k,...a)}}
// the other person's kick-off: until they pass, nobody else moves and the clock stands (sc-ctl2.js does the same for yours)
const cvWait=()=>{const h=CVW.v&&CVW.v.p.koHold;return!!(h&&cvOn()&&G.phase=='live'&&G.b.own===h)};
{const f=userControls;userControls=function(e,...a){if(cvOn()&&cvWait()){e.tx=e.ty=0;e.spr=false;return true}return f.call(this,e,...a)}}
{const f=tackle;tackle=function(...a){return cvOn()&&cvWait()?false:f.apply(this,a)}}
// each team's players think on their own side; the one you steer listens to you
{const f=teamAI;teamAI=function(e,dt){
 if(!cvOn())return f.call(this,e,dt);
 return cvIn(e.t===1?CVW.f^1:CVW.f,()=>cvHide(()=>{
  if(cvWait()){e.tx=e.ty=0;return}
  if(e===G.ctl&&userControls(e,dt))return;return f.call(this,e,dt)}))}}
{const f=autoSwitch;autoSwitch=function(...a){if(!cvOn())return f.apply(this,a);for(const s of[0,1])if(cvOn())cvIn(s,()=>cvHide(()=>f.apply(this,a)))}}
{const f=moveAll;moveAll=function(...a){const r=f.apply(this,a);if(cvOn()){const o=cvOther(),c=G.b.own;if(o&&o.jk&&c)o.fa=Math.atan2(c.y-o.y,c.x-o.x)}return r}}   // (jockeying: he faces the ball)
{const f=sendOff;sendOff=function(e,...a){const o=cvOn()&&cvOther()===e,r=f.call(this,e,...a);if(o){if(CVW.hid)CVW.hc=null;else G.ctl2=null}return r}}
// the ball: on the side of whoever has it or is getting it, after the other person's header (sc-head.js looks at yours)
function cvHead(dt){
 const H=G.hd,b=G.b,e=H.e;H.age+=dt;
 if(!feat('head2')||G.phase!='live'||e.off||b.own||b.kind=='shot'&&b.shot||H.age>HD_LOOK+1||(b.z||0)<=0&&(b.vz||0)<=0){G.hd=null;return false}
 if(Math.hypot(b.x-e.x,b.y-e.y)<1.3&&b.z>.8&&b.z<2.9){G.hd=null;hdResolve(H);return true}return false}
{const f=ballStep;ballStep=function(...a){
 if(!cvOn())return f.apply(this,a);const b=G.b,o=b.own||b.to||b.from;
 return cvIn(o&&o.t===1?CVW.f^1:CVW.f,()=>cvHide(()=>{
  const H=CVW.v.p.hd,M=G.hd,d=x=>Math.hypot(b.x-x.e.x,b.y-x.e.y);
  if(H){if(M&&d(M)<d(H)&&d(M)<1.3)CVW.v.p.hd=null;   // (both went up for it: the one who is there first)
   else if(cvIn(CVW.f^1,()=>cvHide(()=>cvHead(a[0]))))return}
  return f.apply(this,a)}))}}
// two people: the computer coaches neither team (an injured man still comes off by himself, unless you turned that off)
for(const n of['cpuSubs','cpuTac']){const f=globalThis[n];globalThis[n]=function(...a){return cvOn()?undefined:f.apply(this,a)}}
{const f=subOn;subOn=function(k,...a){return cvOn()&&k===1?cvIn(CVW.f^1,()=>R.autoSub===false?false:cvHide(()=>f.call(this,0,...a))):f.call(this,k,...a)}}
// half time: your team talk on your screen, theirs on theirs
{const f=endHalf;endHalf=function(...a){
 if(!cvOn())return f.apply(this,a);const h=G.half;cvIn(0,()=>cvHide(()=>f.apply(this,a)));
 if(h===1&&G.half===2&&feat('half')){G.talk[1]=null;cvUI('talk')}}}
for(const n of['ccRender','cpButtons']){const f=globalThis[n];globalThis[n]=function(...a){return CVW.f?undefined:f.apply(this,a)}}   // (the host's own screen)
// ---------- set pieces ----------
// one person takes it, the other moves his man meanwhile (sc-set.js does both for one person)
let CVS=null;
{const f=seek;seek=function(e,...a){
 if(!CVS||e!==CVS.e)return f.call(this,e,...a);const v=topSpd(e)*.8;e.tx=CVS.mv[0]*v;e.ty=CVS.mv[1]*v;if(G.sp)G.sp.pos.set(e,[e.x,e.y])}}
{const f=spStep;spStep=function(...a){
 const sp=G.sp;if(!cvOn()||!sp)return f.apply(this,a);
 return cvIn(sp.k===1?CVW.f^1:CVW.f,()=>cvHide(()=>{
  const c=cvOther(),mv=c&&c.t===1&&sp.placed?cvIn(CVW.f^1,()=>moveVec()):null;
  CVS=mv?{e:c,mv}:null;try{return f.apply(this,a)}finally{CVS=null}}))}}
{const f=spPlace;spPlace=function(sp,...a){const r=f.call(this,sp,...a);if(cvOn()&&G.sp===sp&&sp.placed)cvIn(CVW.f^1,()=>cvHide(()=>spSwitch(sp,true)));return r}}
// ---------- penalties ----------
// one shoots, the other is in goal
{const f=penStart;penStart=function(...a){const r=f.apply(this,a);const n=G.pen;
 if(cvOn()&&n&&!n.fc&&n.gk&&n.e)cvIn(n.gk.t===1?CVW.f^1:CVW.f,()=>cvHide(()=>{G.ctl=n.gk}));return r}}
{const f=penFC;penFC=function(n,...a){const r=f.call(this,n,...a);
 if(cvOn()&&n.gk&&n.gk.t!==n.e.t&&n.user=='shoot'){n._ou='keep';cvIn(CVW.f^1,()=>cvHide(()=>{G.ctl=n.gk}))}return r}}
{const f=penGo;penGo=function(...a){
 const n=G.pen,two=cvOn()&&n&&n.st=='wait'&&n.user=='shoot'&&n._ou=='keep',r=f.apply(this,a);if(!two||n.st=='wait')return r;
 // the game picked a dive for a computer keeper: this one dives where his person says (no key: his stick, else he stays)
 const b=G.b,S=b.shot,gk=n.gk,T=n.T,ty=34+b.vy*T,tz=.1+b.vz*T-4.9*T*T,o=ty-34,hi=Math.max(0,tz-1.55);let d=n.dv;
 if(d==null){const m=cvIn(CVW.f^1,()=>moveVec());d=m&&Math.abs(m[1])>.5?Math.sign(m[1]):0}
 let goal=false;
 if(n.on){if(d===0)goal=!(Math.abs(o)<1.05+(T>.5?.4:0)&&tz<2);
  else if(Math.sign(o)===d&&Math.abs(o)>=.6)goal=Math.abs(o)>1.7+(gk.p.sk.div||60)/100*1.3+Math.max(0,T-.38)*2.4-hi*1.1;
  else goal=!(Math.abs(o)<.7&&T>.55&&rnd()<.35)}
 n.goal=goal;if(S){S.goal=goal;S.user3=0}   // (it is settled now, so the check at the line trusts it)
 gk.dive=d?{ty:n.on&&!goal&&Math.sign(o)===d?ty:34+d*2.9,T:.42,t:0}:null;return r}}
