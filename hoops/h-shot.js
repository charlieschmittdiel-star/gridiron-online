'use strict';
// B5 + B6 + B10: shooting that makes sense.
//  B5  A misclicked, smothered, full-court heave could go in: the floor was 3%, a blocked heave could be called
//      goaltending (12%!), and timing only ever took off a bit. Now:
//        - heaves (past about 40 ft) top out at 3% with a perfect release and 1% otherwise, half that if contested
//        - a badly mistimed release (way early / way late, like a misclick) is 1-4% at most, any distance
//        - goaltending can only be called on shots from inside 22 ft
//  B6  A real release grade: PERFECT, GOOD, EARLY, LATE or WAY OFF, shown over your player in green / yellow /
//      orange / red. Make chance = player rating + distance + contest + movement + timing. Shot types picked from
//      where you are and what you're doing: jump shot, layup, floater, fadeaway, dunk.
//  B10 The contest is decided when the shot STARTS (with a 0.12 s grace window for a defender who was already on
//      his way), not when it is released. A defender who shows up during your gather doesn't make it contested,
//      can't block it and doesn't shrink your green window. If you got MORE open during the gather, you keep that.
// Wraps startShot, releaseShot, meterStep, shoot, makeProb and drawHUD.
{const add=[['On the court','shot2','Shot grades and types','Every release gets a grade (perfect, good, early, late) shown over your player. Floaters, fadeaways, layups and dunks are picked from where you are. Contest is judged when you start the shot, so a defender who arrives late can\'t spoil an open look.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const SHT={grace:.12,heave:40,heaveCap:[.03,.01],offCap:.04,gtMax:22,
 // release grades: how far off the sweet spot, in green-window widths
 G:[['perfect',.6,.10,'PERFECT','#4ade80',.018],['good',1.5,.035,'GOOD','#a3e635',.06],['ok',3,-.05,'','#fbbf24',.13],['bad',5,-.13,'','#fb923c',.22],['off',99,-.3,'WAY OFF','#f87171',9]]};
// (each grade: id, size in green-window widths, make-chance change, label, color, and a minimum size in meter units
//  so a tiny window on a smothered shot still leaves a fair GOOD / EARLY / LATE band)
const sh2=()=>feat('shot2');
// ---------- B10: the contest snapshot taken when a shot starts ----------
function ctTake(e){return onT(opp(e.t)).map(d=>({d,x:d.x,y:d.y,z:d.z||0,hu:d.hu||0,dd:dist(d,e)}))}
function ctStart(e){G.ct={e,age:0,defs:ctTake(e),ex:e.x,ey:e.y}}
function ctLive(e){const c=G&&G.ct;return c&&c.e===e&&c.age<3?c:null}
// during the grace window a defender who was already closing counts at his new spot
function ctGrace(dt){const c=G.ct;if(!c)return;c.age+=dt;if(c.age>SHT.grace)return;ctTake(c.e).forEach(n=>{const o=c.defs.find(q=>q.d===n.d);if(o&&n.dd<o.dd)Object.assign(o,n)})}
// move late-arriving defenders back to where they were when the shot started (only while the shot is judged)
function ctRewind(e,fn){const c=ctLive(e);if(!c)return fn();const back=[];
 c.defs.forEach(o=>{const d=o.d;if(!G.ent.includes(d))return;const now=dist(d,e);if(now>=o.dd-.05)return;  // he's farther now: he doesn't help the defense
  back.push([d,d.x,d.y,d.z,d.hu]);const ux=(d.x-e.x)/(now||1),uy=(d.y-e.y)/(now||1);d.x=e.x+ux*o.dd;d.y=e.y+uy*o.dd;if(o.z<=.3)d.z=0;if(!(o.hu>0))d.hu=0});
 try{return fn()}finally{back.forEach(([d,x,y,z,hu])=>{d.x=x;d.y=y;if(d.z===0||d.z===z)d.z=z;d.hu=hu})}}
// ---------- shot types ----------
function shotKind(e,info){const b=G.b,s=G.dir[e.t],hx=info.hx,d=info.d,sp=Math.hypot(e.vx||0,e.vy||0),toward=((e.vx||0)*(hx-e.x)+(e.vy||0)*(25-e.y))/(d||1);
 const a=e.act&&e.act.k;if(a=='dunk'||(e.dk&&d<5))return'dunk';if(e.layK=='euro'&&d<10)return'euro';if(d<4.6)return e.layK||'layup';
 if(e.fadeReq)return d<24?'fade':'jumper';
 const D=onT(opp(e.t)).filter(x=>dist(x,e)<4.2&&((x.x-e.x)*(hx-e.x)+(x.y-e.y)*(25-e.y))>0);
 if(d<12.5&&(toward>5||e.drv>0||D.some(x=>ftOf(x.p)>ftOf(e.p)+.15)))return'float';
 if(d>=8&&d<22&&!info.three&&D.length&&toward<-2)return'fade';
 if(!(e===G.ctl&&!G.auto)&&d>=9&&d<21&&D.length&&e.p.sk.mid>=66&&rnd()<.3)return'fade';
 return'jumper'}
const KINDN={jumper:'Jump shot',layup:'Layup',float:'Floater',fade:'Fadeaway',dunk:'Dunk',finger:'Finger roll',reverse:'Reverse layup',euro:'Euro step'};
// ---------- the make chance ----------
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(!sh2()||!e||!e.p)return r;let p=r.p;const k=e.kind,s=e.p.sk,cd=r.cd;
  // what the closest defender is doing to this shot (the same scale the base chance uses)
  const con=cd>6?.05:cd>4?.015:cd>2.5?-.025:-.06;
  if(k=='float'){p+=.02+(r.cdE&&ftOf(r.cdE.p)>ftOf(e.p)+.2&&cd<4.5?.035:0)+((s.lay+s.mid)/2-64)*.0015}
  else if(k=='fade'){p-=.035;if(con<0)p-=con*.55;p+=(s.mid-66)*.001}
  else if(k=='finger'){p+=.01}else if(k=='reverse'){if(con<0)p-=con*.4;p-=.02}else if(k=='euro'){if(con<0)p-=con*.6;p-=.01}
  if(k=='jumper'&&Math.hypot(e.vx||0,e.vy||0)<2.5)p+=.012;                          // set feet
  // B5: the hard caps
  const d=info.d,g=e.relG;
  if(d>SHT.heave){const cap=SHT.heaveCap[g==='perfect'?0:1]*(cd<5?.5:1);p=Math.min(p,cap)}
  else if(d>30)p=Math.min(p,.32-(d-30)*.025);                                       // logo range falls off fast
  if(g==='off')p=Math.min(p*.25,d<6?SHT.offCap:SHT.offCap*.5);else if(g==='bad')p=Math.min(p,Math.max(.06,p*.55));
  r.p=clamp(p,d>SHT.heave||g==='off'?.002:.02,.97);return r}}
// shoot: pick the type, judge the contest from the start of the shot, and stop goaltending calls on long shots
{const _s=shoot;shoot=function(e,q){if(!sh2()||!G||G.b.st!='held'||G.b.h!==e||G.phase!='live')return _s(e,q);
  const info=shotInfo(e,e.x,e.y);e.kind=shotKind(e,info);
  try{ctRewind(e,()=>_s(e,q))}finally{const b=G.b;if(b.st=='shot'&&b.sh===e){b.kind=e.kind;b.rg=e.relG||null;
    if(b.gt&&b.dd>SHT.gtMax){b.gt=0;b.make=false}                                  // no goaltending on heaves
    if(e.kind=='float'){b.ap=Math.max(b.ap,RIM+5.5);b.T*=1.12}else if(e.kind=='fade'){b.ap+=1}}
   e.kind=null;e.fadeReq=0;e.layK=null;if(G.ct&&G.ct.e===e)G.ct=null}}}
// ---------- B6: the release grade ----------
function relGrade(e,m,v){const w=Math.max(.012,meterWin(e.p,m.k)*(m.close?1.15:1)),dv=Math.abs(v-.93);const g=SHT.G.find(x=>dv<Math.max(x[1]*w,x[5]))||SHT.G[SHT.G.length-1];
 const early=v<.93;let label=g[3];if(!label)label=(g[0]=='bad'?'WAY ':'')+(early?'EARLY':'LATE');return{id:g[0],q:g[2],label,col:g[4],early,v}}
{const _rs=releaseShot;releaseShot=function(){const m=G&&G.meter;if(!sh2()||!m)return _rs();G.meter=null;const e=m.e,v=m.t/MT,gr=relGrade(e,m,v);
  G.lastMeter={v,q:gr.q,t:1.2};G.relFx={e,txt:gr.label,col:gr.col,t:1.1,kind:null};e.relG=gr.id;
  if(gr.id=='perfect'&&G.mwF>=1.3)gr.q+=.02;                                          // a perfect release on a wide-open look
  if(G.b.st=='held'&&G.b.h===e&&G.phase=='live'){
   if(m.close){e.act={k:m.dk?'dunk':'lay',t:0};shoot(e,(m.dk?.02:.02*(e.p.sk.lay-60)/20)+gr.q*.8)}else shoot(e,gr.q)}
  if(G.relFx&&G.b.kind)G.relFx.kind=G.b.kind;e.relG=null}}
// the contest snapshot starts with the shot; the green window size comes from it too
{const _ss=startShot;startShot=function(){const e=G&&G.ctl;if(sh2()&&e&&G.b.st=='held'&&G.b.h===e&&G.phase=='live')ctStart(e);const r=_ss();
  if(sh2()&&G.ct&&!G.meter&&G.b.st!='held')G.ct=null;return r}}
{const _ms=meterStep;meterStep=function(dt){if(G&&sh2()&&G.ct)ctGrace(dt);
  const m=G&&G.meter;let f0=null;if(m&&sh2()&&feat('openmt')&&ctLive(m.e))f0=ctRewind(m.e,()=>openF(m.e));
  _ms(dt);if(f0!=null&&G.meter===m)G.mwF=Math.max(f0,openF(m.e))}}
// a contest snapshot from a shot that never happened (passed out of the gather, ball lost) is dropped
{const _st=hStep;hStep=function(dt){_st(dt);if(G&&G.ct&&!(G.meter&&G.meter.e===G.ct.e)&&!(G.b.st=='held'&&G.b.h===G.ct.e))G.ct=null;if(G&&G.relFx&&G.relFx.t>0)G.relFx.t-=dt}}
// ---------- feedback over the shooter ----------
// the meter itself, redrawn on top of the old one so the colors match the grades: bright green = perfect,
// light green = good, the rest early/late
function shMeter(){const mt=G.meter,lm=G.lastMeter&&G.lastMeter.t>0?G.lastMeter:null;if(!(mt||lm)||!G.ctl||G.ft)return;const e=mt?mt.e:G.ctl;if(!e||!e.p)return;
 const [gx,gy]=P(e.x,e.y,0),h=ftOf(e.p)*S*HZ,x=gx+S*1.8,y=gy-h-6,H=h*.95,v=mt?Math.min(1.3,mt.t/MT):lm.v,w=Math.max(.012,meterWin(e.p,mt?mt.k:'mid')*(mt&&mt.close?1.15:1));if(!isFinite(x)||!isFinite(y)||H<4)return;
 const Y=t=>y+H*(1-t/1.3);CX.fillStyle='rgba(15,23,42,.9)';CX.fillRect(x-2,y-2,12,H+4);
 const gw=Math.max(w*1.5,.06),pw=Math.max(w*.6,.018);CX.fillStyle='rgba(163,230,53,.45)';CX.fillRect(x,Y(.93+gw),8,Y(.93-gw)-Y(.93+gw));CX.fillStyle='#22c55e';CX.fillRect(x,Y(.93+pw),8,Math.max(2,Y(.93-pw)-Y(.93+pw)));
 const f=Math.min(1.3,v);CX.fillStyle=mt?'rgba(248,250,252,.95)':(G.relFx&&G.relFx.col||'#f8fafc');CX.fillRect(x+2,Y(f),4,y+H-Y(f));CX.fillStyle='#fff';CX.fillRect(x-3,Y(f)-1,14,2)}
{const _dh=drawHUD;drawHUD=function(){_dh();if(G&&sh2()&&feat('meter')&&!G.rp)try{shMeter()}catch(x){}const f=G&&G.relFx;if(!f||!(f.t>0)||!f.e||G.rp)return;const e=f.e;let gx,gy;try{[gx,gy]=P(e.x,e.y,0)}catch(x){return}if(!isFinite(gx))return;
  const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.15:1),a=Math.min(1,f.t*2.2),y=gy-h-S*1.6-(1.1-f.t)*S*1.2;CX.save();CX.globalAlpha=a;CX.textAlign='center';CX.textBaseline='middle';
  const t1=f.txt,t2=f.kind&&f.kind!='jumper'?KINDN[f.kind]||'':'';CX.font='900 17px system-ui,sans-serif';const w=Math.max(CX.measureText(t1).width,t2?CX.measureText(t2).width*.8:0)+20;
  if(t1){CX.fillStyle='rgba(15,23,42,.82)';CX.fillRect(gx-w/2,y-13,w,t2?40:26);CX.fillStyle=f.col;CX.fillText(t1,gx,y)}
  if(t2){CX.font='700 12px system-ui,sans-serif';CX.fillStyle='#e2e8f0';CX.fillText(t2,gx,t1?y+17:y)}CX.restore()}}
