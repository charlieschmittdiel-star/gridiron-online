'use strict';
// Dec 10 list (Hardwood Lab). Everything wraps what's there; load it last. The numbers are in T10.
//  1. Jumps are drawn lower (the side view was drawing them at 2.2x their real height).
//  2. Floaters go up with one hand.
//  3. Fadeaways: smaller green window and faster meter, but very hard to block.
//  4. Long, contested and fadeaway shots: a bit smaller green window and a bit quicker meter.
//  5. No slow motion after a shot, unless it's a buzzer beater / late-game shot: then slow-mo and the camera goes in
//     on the ball.
//  6. A defender behind the shooter or ball handler barely affects him.
//  7. No changing direction in the air.
//  8. A missed steal slows you down for a second.
//  9. Free-throw shooter (or anyone) stuck in the air: players come down during free throws.
const T10={
 jz:1.55,                                   // how much higher than real a jump is drawn (was 2.2)
 hard:{far0:16,far1:28,farW:.10,farS:.10,   // distance where "long" starts and is at full; window and speed change
  conW:.10,conS:.10,fadeW:.22,fadeS:.22,min:.6},
 fadeBlk:.25,                               // a defender's block rating counts this much against a fadeaway
 behind:{cos:-.25,add:3.5,stl:25,miss:.7,read:.65}, // how clearly behind; feet added to him when judging a shot; steal rating lost
 slowSteal:{t:1,k:.65},
 big:{clk:3,late:10,margin:3,ts:.4,zoom:1.8}
};
HV.JZ=T10.jz;
{const f=HFEATS.find(x=>x[1]=='slowmo');if(f)f[3]='The game slows down while you time your shot. After the release it only stays slow on buzzer beaters and late-game shots, with the camera on the ball.'}
// ---------- 6. defense from behind ----------
// "behind" = the shooter / ball handler is between this man and the rim
function t10Behind(d,e){const hx=hoopX(G.dir[e.t]),ux=hx-e.x,uy=25-e.y,l=Math.hypot(ux,uy),dx=d.x-e.x,dy=d.y-e.y,dd=Math.hypot(dx,dy);
 return l>2.5&&dd>.1&&(dx*ux+dy*uy)/(dd*l)<T10.behind.cos}
let T10IN=0;
// while a shot is judged, a man behind counts as being farther off, with no hand up and no jump
function t10Judge(e,fn){if(T10IN||!G||!e||!e.p)return fn();const back=[];
 onT(opp(e.t)).forEach(d=>{const dd=dist(d,e);if(dd>6||!t10Behind(d,e))return;const o=[d,d.x,d.y,d.z,d.hu];const k=(dd+T10.behind.add)/dd;d.x=e.x+(d.x-e.x)*k;d.y=e.y+(d.y-e.y)*k;d.z=0;d.hu=0;back.push([o,d.x,d.y])});
 T10IN++;try{return fn()}finally{T10IN--;back.forEach(([[d,x,y,z,hu],px,py])=>{
   // (a foul call can move him into contact; if it did, leave him there)
   if(d.x===px&&d.y===py){d.x=x;d.y=y}d.z=z;d.hu=hu})}}
{const _mp=makeProb;makeProb=function(e,info,q){return t10Judge(e,()=>_mp(e,info,q))}}
{const _of=openF;openF=function(e){return t10Judge(e,()=>_of(e))}}
{const _g=guarding;guarding=function(e){return t10Judge(e,()=>_g(e))}}
// ---------- 3. fadeaways are way harder to block ----------
let T10SHOT=null;
{const _sk=shotKind;shotKind=function(e,info){const k=_sk(e,info),S0=T10SHOT;
  if(S0&&S0.e===e&&k=='fade'&&!S0.sv){S0.sv=onT(opp(e.t)).map(d=>[d.p.sk,d.p.sk.blk]);S0.sv.forEach(([sk,v])=>sk.blk=(v||55)*T10.fadeBlk)}return k}}
// ---------- shoot: blocks, behind, and whether it's a big shot ----------
{const _s=shoot;shoot=function(e,q){const was=G&&G.b&&G.b.st=='held'&&G.b.h===e,S0=T10SHOT;T10SHOT={e};
  try{const r=t10Judge(e,()=>_s(e,q));const b=G.b;if(was&&b.st=='shot'&&b.sh===e){b.big10=t10Big(e);if(e.dk==null)e._air10=null}return r}
  finally{const sv=T10SHOT.sv;if(sv)sv.forEach(([sk,v])=>sk.blk=v);T10SHOT=S0}}}
// ---------- 3 + 4. harder shots: smaller window, quicker meter ----------
function t10Hard(m){const e=m.e,info=shotInfo(e,e.x,e.y),H=T10.hard;
 const far=clamp((info.d-H.far0)/(H.far1-H.far0),0,1),con=clamp((1-(G.mwF||1))/.6,0,1),fade=!m.close&&(e.fadeReq||shotKind(e,info)=='fade')?1:0;
 return{p:e.p,win:Math.max(H.min,1-far*H.farW-con*H.conW-fade*H.fadeW),spd:1+far*H.farS+con*H.conS+fade*H.fadeS,fade}}
const t10Win=p=>G&&!G.auto&&G.d10&&(!p||G.d10.p===p)?G.d10.win:1;
{const _mw=meterWin;meterWin=function(p,k){return _mw(p,k)*(k!='ft'?t10Win(p):1)}}
// the smallest GOOD / EARLY / LATE bands shrink with it
if(typeof SHT!='undefined')SHT.G.forEach((g,i)=>{if(i>3)return;const prev=Object.getOwnPropertyDescriptor(g,5),get=prev&&prev.get,v=prev&&prev.value;
 Object.defineProperty(g,5,{get:()=>(get?get():v)*t10Win(),configurable:true})});
{const _ss=startShot;startShot=function(){if(G)G.d10=null;const r=_ss();try{if(G&&G.meter&&!G.auto)G.d10=t10Hard(G.meter)}catch(err){console.error(err)}return r}}
{const _ms=meterStep;meterStep=function(dt){const m=G&&G.meter;if(!m||G.auto)return _ms(dt);try{G.d10=t10Hard(m)}catch(err){console.error(err)}return _ms(dt*(G.d10?G.d10.spd:1))}}
// ---------- 5. slow motion only on big shots ----------
function t10Big(e){const B=T10.big,m=G.sc[e.t]-G.sc[opp(e.t)];return G.clk<=B.clk||(G.q>=4&&G.clk<=B.late&&m<=0&&m>=-B.margin)}
const t10BigNow=()=>!!(G&&G.b&&G.b.st=='shot'&&G.b.big10&&!G.b.blk);
if(typeof smWant=='function'){
 smWant=function(){if(!feat('slowmo')||!G||G.auto||G.rp||G.viewer||G.paused||G.phase=='over')return 1;if(G.meter&&G.meter.e===G.ctl)return SLOW.meter;return t10BigNow()?T10.big.ts:1};
 const _tk=smTick;smTick=function(dt){if(G&&G.b&&G.b.st=='shot'&&!G.b.big10){SM.ts=1;SM.tgt=1;SM.run=0;return 1}return _tk(dt)}}
// the camera goes in on the ball (the picture is enlarged around it, then the scoreboard is drawn on top as usual)
const Z10={k:1,last:0,x:0,y:0,hold:0};
{const _hd=hDraw;hDraw=function(){if(!G||!CX||G.rp||G.auto)return _hd();const now=performance.now(),dt=Math.min(.1,(now-(Z10.last||now))/1000);Z10.last=now;
  if(t10BigNow())Z10.hold=now+700;const on=feat('slowmo')&&Z10.hold>now&&G.phase!='over';
  Z10.k+=((on?T10.big.zoom:1)-Z10.k)*(1-Math.exp(-dt*(on?5:9)));if(Z10.k<1.01){Z10.k=1;return _hd()}
  const real=drawHUD;let done=false;
  drawHUD=function(){done=true;const pj=PROJ;try{const k=Z10.k,b=G.b,q=P(b.x,b.y,b.z),W=VW/k,H=VH/k,r=CV.width/VW;
     if(isFinite(q[0])){Z10.x=clamp(q[0]-W/2,0,VW-W);Z10.y=clamp(q[1]-H/2,0,VH-H)}else{Z10.x=clamp(Z10.x,0,VW-W);Z10.y=clamp(Z10.y,0,VH-H)}
     CX.drawImage(CV,Z10.x*r,Z10.y*r,W*r,H*r,0,0,VW,VH);
     const base=pj||((x,y,z)=>[OX+x*S,OY+y*S*KY-(z||0)*S*HZ]);PROJ=(x,y,z)=>{const p=base(x,y,z||0);return[(p[0]-Z10.x)*k,(p[1]-Z10.y)*k]}}catch(err){console.error(err)}
    try{return real.apply(this,arguments)}finally{PROJ=pj}};
  try{return _hd()}finally{drawHUD=real}}}
// ---------- 2. one-handed floaters ----------
function t10Floating(e){const b=G&&G.b;if(!b||!e||!e.p)return false;if(b.st=='shot'&&b.sh===e&&b.kind=='float')return(e.z||0)>0||!!e.act;
 const m=G.meter;return!!(m&&m.e===e&&!m.dk&&shotKind(e,shotInfo(e,e.x,e.y))=='float')}
{const _po=poseOf;poseOf=function(e,o){const P0=_po(e,o);try{if(t10Floating(e)){const H=o.H,face=o.face,sw=.1*H*o.wf,LD=face>0?'R':'L',OF=face>0?'L':'R',sd=s=>s=='R'?1:-1,shY=o.y0-.8*H+P0.c,shX=s=>o.gx+sd(s)*sw+P0.lean;
    P0.hand[LD]=[shX(LD)+face*.1*H,shY-.34*H];                  // the shooting arm, up and out
    P0.hand[OF]=[shX(OF)-face*.03*H,shY+.2*H];P0.flick=(e.act&&e.act.t>.12)?LD:null}}catch(err){}return P0}}
// ---------- 7. no steering in the air ----------
const t10Air=e=>((e.z||0)>0||e.vz>0)&&!e.dk;
{const _ma=moveAll;moveAll=function(dt,slow){if(!G||!G.ent)return _ma(dt,slow);
  G.ent.forEach(e=>{if(!t10Air(e)){e._air10=null;return}
   if(!e._air10){const f=e.fadeV;e._air10=f&&Math.hypot(e.vx,e.vy)<1.5?{x:f.x,y:f.y}:{x:e.vx,y:e.vy}}
   e.tx=e._air10.x;e.ty=e._air10.y;if(e.dash)e.dash=null});
  const r=_ma(dt,slow);
  G.ent.forEach(e=>{const a=e._air10;if(!a)return;e.x=clamp(e.x+(a.x-e.vx)*dt,-3,CW+3);e.y=clamp(e.y+(a.y-e.vy)*dt,-3,CH+3);e.vx=a.x;e.vy=a.y});return r}}
// ---------- 6 + 8. steals: worse from behind, and a miss costs you ----------
function t10Slow(d){d.slow10=T10.slowSteal.t}
{const _ts=topSpd;topSpd=function(e){const v=_ts(e);return e&&e.slow10>0?v*T10.slowSteal.k:v}}
// run a steal attempt: from behind his hands count for less; if he doesn't get it, he is slowed
function t10Reach(d,fn){const b=G.b,h=b.h,back=t10Behind(d,h),sk=d.p.sk,s0=sk.stl;if(back)sk.stl=s0-T10.behind.stl;let r;
 T10REACH++;try{
   // from behind most swipes never get near the ball
   if(back&&rnd()<T10.behind.miss){d.cd.st=.9;d.cd.pk=Math.max(d.cd.pk||0,1);d.act={k:'reach',t:0};r=false}else r=fn()}finally{T10REACH--;if(back)sk.stl=s0}
 if(!T10REACH&&G.b.st=='held'&&G.b.h===h){t10Slow(d);if(d===G.ctl&&!G.auto&&typeof mvFx=='function')mvFx(d,back?'FROM BEHIND · SLOWED':'MISSED · SLOWED','#f87171',.9)}return r}
let T10REACH=0;
const t10Can=d=>!!(d&&G&&G.phase=='live'&&!G.drill&&G.b.st=='held'&&G.b.h.t!==d.t);
{const _st=stealTry;stealTry=function(d){if(!t10Can(d)||(d.cd.st||0)>0)return _st(d);return t10Reach(d,()=>_st(d))}}
if(typeof poke=='function'){const _pk=poke;poke=function(d){if(!t10Can(d)||(d.cd.pk||0)>0||!feat('poke'))return _pk(d);return t10Reach(d,()=>_pk(d))}}
if(typeof counter=='function'){const _c=counter;counter=function(d,btn){if(!t10Can(d)||btn!='steal'||!G.b.h.mv)return _c(d,btn);
  // even a good read rarely works from behind
  if(t10Behind(d,G.b.h)&&rnd()<T10.behind.read){t10Slow(d);if(typeof mvFx=='function')mvFx(d,'FROM BEHIND','#f87171',.9);return false}
  return t10Reach(d,()=>_c(d,btn))}}
{const _st=hStep;hStep=function(dt){const r=_st(dt);if(G&&G.ent){G.ent.forEach(e=>{if(e.slow10>0)e.slow10-=dt});if(G.d10&&!G.meter&&!(G.lastMeter&&G.lastMeter.t>0))G.d10=null}return r}}
// ---------- 9. nobody hangs in the air during free throws ----------
// free throws don't run the normal movement step, so a man who was in the air when the whistle blew stayed there
function t10Land(e){e.z=0;e.vz=0;e.dk=null;e.fadeV=null;e._air10=null;e._mj=null}
{const _fs=ftStart;ftStart=function(e,n){const r=_fs(e,n);if(G&&G.ent){G.ent.forEach(t10Land);const s=G.ft&&G.ft.e;if(s)s.act=null}return r}}
{const _ft=ftStep;ftStep=function(dt){if(G&&G.ent)G.ent.forEach(e=>{if(e.dk)t10Land(e);if(e.z>0||e.vz>0){e.z+=(e.vz||0)*dt;e.vz=(e.vz||0)-32*dt;if(e.z<=0){e.z=0;e.vz=0}}});return _ft(dt)}}
