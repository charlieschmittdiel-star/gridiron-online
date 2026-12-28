'use strict';
// Gridiron Lab's side of the secret cheats (the list, the codes and the switches are in secret.js). One block per part of
// the engine it touches, wrapped from the outside. Every wrapper does nothing at all while its cheat is off.
// Load it after secret.js, after everything else.
const secFbOn=()=>SEC.n>0&&!!(G&&P&&P.off&&!secNet());
const secFbLive=()=>secFbOn()&&!!G.live&&!G.rp&&$('modal').hidden&&!(typeof HD!='undefined'&&HD&&HD.on);
SECA={g:'f',live:secFbLive,w:()=>W,h:()=>H,P:(x,y,z)=>P2(x,y,z),jump:14,band:()=>3.2};
// who you are right now: your career player, the man with the ball, or the defender you control
const secMe=()=>{try{if(CAR()){const m=careerMe();return m||null}if(G.poss=='U')return P.b.st=='carry'?P.b.c:P.off[0];return cd}catch(e){return null}};
const secHold=()=>P.b.st=='carry'?P.b.c:P.b.st=='qb'?P.off[0]:null;
const secMine=p=>p&&p.t=='U';
const secFrz=p=>p.t=='C'&&secOn('freeze')&&G.phase=='play'&&!P.kr&&P.t<3;
// nobody can bring this ball carrier down
function secTough(h){if(!secMine(h))return false;const m=h===secMe();return m&&(secOn('giant')||secOn('carball')&&P.b.st=='carry'||SEC.ghost===P&&secOn('ghost')||(h.shop&&h.shop.t<h.shop.T&&secOn('superjump')))}
// send somebody flying: they spin through the air, lie there for a moment and get up
function secFling(p,vx,vy,k){if(!p||p.sfly&&p.sfly.t<p.sfly.T)return;if(p.eng){const o=p.eng;p.eng=null;if(o.eng===p)o.eng=null}if(p.helper){p.helper.help=null;p.helper=null}if(p.help){p.help.helper=null;p.help=null}
 const T=(.7+Math.random()*.4)*(k||1)*(secOn('moon')?1.6:1);p.sfly={t:0,T,vx,vy,h:3.2*T*T+1.5,sp:(Math.random()<.5?-1:1)*(5+Math.random()*7),x:p.x,y:p.y};p.stun=Math.max(p.stun||0,T+.7);p.cool=Math.max(p.cool||0,T+.9);if(secOn('squeak'))secSqueak()}
function secFlyTick(dt){P.off.concat(P.def).forEach(p=>{const f=p.sfly;if(!f)return;f.t+=dt;if(f.t<f.T){f.x=clamp(f.x+f.vx*dt,.5,119.5);f.y=clamp(f.y+f.vy*dt,.4,52.6)}else if(!f.land){f.land=1;puff(f.x,f.y,5,1)}if(f.t<f.T+.55||G.phase=='post'){p.x=f.x;p.y=f.y;p.vx=p.vy=0}else p.sfly=null})}
// ---------- running ----------
{const _mv=mv;mv=function(p,tx,ty,sp,dt,...a){if(!secFbOn())return _mv.call(this,p,tx,ty,sp,dt,...a);if(p.sfly||secFrz(p)){p.vx=p.vy=0;return}
 const me=p===secMe();if(me&&secOn('turbo'))sp*=2.7;if(me&&secOn('carball')&&P.b.c===p&&P.b.st=='carry')sp*=1.7;if(secMine(p)&&SEC.fire&&secOn('fire'))sp*=1.25;if(!secMine(p)&&secOn('tiny'))sp*=.55;
 if(me&&(secOn('turbo')||secOn('carball')))p.cs=(p.cs==null?Math.hypot(p.vx||0,p.vy||0):p.cs)+24*dt;   // and get up to speed quickly
 const x0=p.x,y0=p.y,r=_mv.call(this,p,tx,ty,sp,dt,...a);
 if(secOn('ice')&&dt>0){p.sic=P.t;const k=1-Math.exp(-1.7*dt),v=p.sv||[0,0],wx=(p.x-x0)/dt,wy=(p.y-y0)/dt;p.sv=[v[0]+(wx-v[0])*k,v[1]+(wy-v[1])*k];p.x=clamp(x0+p.sv[0]*dt,.5,119.5);p.y=clamp(y0+p.sv[1]*dt,.4,52.6);p.vx=p.sv[0];p.vy=p.sv[1]}return r}}
{const _q=cpuQB;cpuQB=function(...a){if(secFbOn()&&secFrz(P.off[0]))return;return _q.apply(this,a)}}
{const _st=step;step=function(dt,...a){if(!secFbOn())return _st.call(this,dt,...a);const me=secMe(),h=secHold();
 try{if(secOn('freeze'))P.off.concat(P.def).forEach(p=>{if(secFrz(p)){p.stun=.06;p.cool=.12}});
  if(secOn('noinj')||secOn('turbo'))if(me)me.stm=100;
  // people around you bounce off
  if(me&&me===h&&secTough(me)){const gh=SEC.ghost===P&&secOn('ghost'),R=secOn('giant')||secOn('carball')&&P.b.st=='carry'?2.3:1.5;P.off.concat(P.def).forEach(p=>{if(p.t=='U'||p.gone||dist(p,me)>R)return;if(gh||R<2){p.cool=.25;p.stun=Math.max(p.stun,.05);return}if(p.sfly)return;const dx=p.x-me.x,dy=p.y-me.y,m=Math.hypot(dx,dy)||1;secFling(p,dx/m*8+(me.vx||0)*.6,dy/m*8+(me.vy||0)*.6);puff(p.x,p.y,6,1.4);if(typeof sfx=='function')sfx('hit')})}
  else if(me&&secOn('giant')&&G.poss!='U')P.off.forEach(p=>{if(p.gone||p===h||p.sfly||dist(p,me)>2.2)return;const dx=p.x-me.x,dy=p.y-me.y,m=Math.hypot(dx,dy)||1;secFling(p,dx/m*9,dy/m*9)})}catch(e){console.error(e)}
 const r=_st.call(this,dt,...a);
 try{if(P.b.st!='dead'||G.phase=='play'){if(secOn('ice'))P.off.concat(P.def).forEach(p=>{const v=p.sv;if(!v||p.sic===P.t||p.eng||p.gone)return;const k=Math.exp(-.9*dt);v[0]*=k;v[1]*=k;if(Math.hypot(v[0],v[1])<.2)return;p.x=clamp(p.x+v[0]*dt,.5,119.5);p.y=clamp(p.y+v[1]*dt,.4,52.6)});
   if(me&&me.shop){me.shop.t+=dt;if(me.shop.t>me.shop.T)me.shop=null}secFlyTick(dt)}}catch(e){console.error(e)}return r}}
{const _ps=postStep;postStep=function(dt,...a){const r=_ps.call(this,dt,...a);if(secFbOn())secFlyTick(dt);return r}}
// a hurdle with Super jump or Moon gravity on goes a lot higher and further
{const _cm=cmove;cmove=function(c,m,...a){const r=_cm.call(this,c,m,...a);if(m=='hurdle'&&secFbOn()&&secMine(c)&&(secOn('superjump')||secOn('moon'))){const s=secOn('superjump');c.shop={t:0,T:s?1.5:1.1,h:s?7:4};c.hrd=c.shop.T;c.mc=c.shop.T+.2;c.stm=100;c.boost=c.shop.T}return r}}
// ---------- tackles ----------
let secSkip=null;
{const _tm=tackleMod;tackleMod=function(p,h,...a){const m=_tm.call(this,p,h,...a);if(!secFbOn())return m;if(secTough(h)||p.sfly)return 0;let k=1;if(secOn('tiny')){if(!secMine(p))k*=.3;else k*=2}if(secMine(h)&&SEC.fire&&secOn('fire'))k*=.55;if(p===secMe()&&secOn('giant'))k*=9;return m*k}}
{const _bt=brokeTackle;brokeTackle=function(p,h,...a){const r=_bt.call(this,p,h,...a);if(secFbOn()&&secOn('ragdoll')&&!secTough(h)){const dx=p.x-h.x,dy=p.y-h.y,m=Math.hypot(dx,dy)||1;secFling(p,dx/m*6,dy/m*6,.8)}return r}}
{const _rt=ragTackle;ragTackle=function(p,h,...a){if(secFbOn()&&secTough(h)){secSkip=P;return}const r=_rt.call(this,p,h,...a);
 if(secFbOn())try{if(secOn('squeak'))secSqueak();if(secOn('ragdoll')){const a=Math.atan2(h.y-p.y,h.x-p.x);secFling(h,Math.cos(a)*11,Math.sin(a)*9,1.25);secFling(p,Math.cos(a+.7)*8,Math.sin(a+.7)*7,1);P.off.concat(P.def).forEach(q=>{if(q===p||q===h||q.gone||dist(q,h)>5)return;const b=Math.atan2(q.y-h.y,q.x-h.x);secFling(q,Math.cos(b)*(5+Math.random()*5),Math.sin(b)*(5+Math.random()*5),.8)});shakeT=.28;shakeA=9}}catch(e){}return r}}
// ---------- the end of a play ----------
{const _ep=endPlay;endPlay=function(k,x,...a){if(!secFbOn()||P.over)return _ep.call(this,k,x,...a);
 if(secSkip===P&&(k=='tackle'||k=='sack'||k=='fum')&&!P.oob){secSkip=null;const p=P.tkl,h=secHold();P.tkl=null;if(p&&h&&p!==h){const d=Math.hypot(p.x-h.x,p.y-h.y)||1;p.cool=.5;if(!(SEC.ghost===P&&secOn('ghost')))secFling(p,(p.x-h.x)/d*9,(p.y-h.y)/d*9)}return}secSkip=null;
 const u=G.poss=='U',b=P.b,bx=b.x,by=b.y,L=P.L,d=G.dir,h=secHold(),down=G.down;if(k=='fum'&&secOn('glue')&&secMine(h))k='tackle';
 const r=_ep.call(this,k,x,...a);
 try{if(!P.over)return r;const gain=((x==null?L:x)-L)*d,good=u?k=='td'||(k=='tackle'&&gain>=4):k=='sack'||k=='inc'||k=='int'||k=='fum'||(k=='tackle'&&gain<=2);
  if(secOn('fire')&&!P.kr&&!P.knl&&!P.spk){SEC.str=good?(SEC.str||0)+1:0;const f=SEC.str>=3;if(f&&!SEC.fire){secToast('🔥 YOUR TEAM IS ON FIRE! 🔥');secBeep([392,523,659,784],.08)}if(!f&&SEC.fire)secToast('The fire goes out.');SEC.fire=f?1:0}
  if(k=='inc'&&secOn('boom')&&!P.spk){secBoom(bx,by,1);P.off.concat(P.def).forEach(p=>{const m=Math.hypot(p.x-bx,p.y-by);if(m<7&&!p.gone)secFling(p,(p.x-bx)/(m||1)*9,(p.y-by)/(m||1)*9,1.1)})}
  if(secOn('confetti'))secConf()}catch(e){console.error(e)}return r}}
// eight downs: 4th down (and 5th to 7th) count as a 3rd for the rules, then the real number goes back on
{const _e0=endPlay0;endPlay0=function(k,x,...a){const dn=G&&G.down;if(!secFbOn()||!secOn('downs')||G.poss!='U'||P.kr||P.over||G.two||dn<4||dn>7)return _e0.call(this,k,x,...a);G.down=3;const r=_e0.call(this,k,x,...a);if(G.down==4&&G.next=='same')G.down=dn+1;return r}}
{const _c4=coach4th;coach4th=function(...a){if(secFbOn()&&secOn('downs'))return false;return _c4.apply(this,a)}}
// ---------- throwing and catching ----------
{const _r=thRange;thRange=function(q,...a){const v=_r.call(this,q,...a);return secFbOn()&&secMine(q)&&secOn('rocket')?115:v}}
{const _a=accSc;accSc=function(q,...a){const v=_a.call(this,q,...a);return secFbOn()&&secMine(q)?v*(secOn('rocket')?.12:1)*(SEC.fire&&secOn('fire')?.4:1):v}}
{const _ta=throwAt;throwAt=function(...a){const w=P.b.st,r=_ta.apply(this,a);if(secFbOn()&&w=='qb'&&P.b.st=='air'){const b=P.b;let t=1,k=1;if(secOn('rocket')&&secMine(P.off[0])){t*=.55;k*=.6}if(secOn('moon')){t*=1.5;k*=2}if(secOn('beach')){t*=1.5;k*=1.7}b.T*=t;b.arc=(b.arc||1)*k;if(t>1&&b.tgt&&!P.def.some(p=>p.t=='U')){b.tx=clamp(b.tx+(b.tgt.vx||0)*b.T*.25,1,119);b.ty=clamp(b.ty+(b.tgt.vy||0)*b.T*.25,1,52)}if(secOn('chicken'))secSquawk()}return r}}
{const _rs=resolve;resolve=function(...a){if(!secFbOn()||!P.b)return _rs.apply(this,a);const b=P.b,l={x:b.tx,y:b.ty},st=secOn('stretch'),gl=secOn('glue')||SEC.fire&&secOn('fire'),near=(L,n)=>L.filter(p=>!p.gone&&!p.sfly&&dist(p,l)<n).sort((p,q)=>dist(p,l)-dist(q,l))[0];
 if(secOn('chicken'))secSquawk();
 if(b.st=='air'&&G.poss=='U'&&(st||gl)){const r=near(P.off.filter((p,i)=>i&&(i<6||p.route.length)),st?9:3.4);if(r){if(st)SEC.arm={p:r,x:b.tx,y:b.ty,t:.5};b.st='carry';b.c=r;P.rec=r;sRec(P.passer,'pc');sRec(r,'rc');return}}
 if(b.st=='air'&&G.poss!='U'&&(st||secOn('glue'))){const q=near(P.def,st?9:2.6);if(q){if(st)SEC.arm={p:q,x:b.tx,y:b.ty,t:.5};if(q===cd&&cd.hawk>0||rnd()<.35){b.st='dead';return intReturn(l,q)}if(st){G.msg='SWATTED from way over there!';return endPlay('inc')}}}
 return _rs.apply(this,a)}}
{const _xf=xFumRoll;xFumRoll=function(k,...a){const v=_xf.call(this,k,...a);return v&&secFbOn()&&secOn('glue')&&secMine(k=='sack'?P.off[0]:P.b.c)?false:v}}
// ---------- kicks ----------
{const _kl=kLaunch;kLaunch=function(...a){const kk=P.kk,u=secFbOn()&&G.poss=='U';if(u&&secOn('clutch')&&kk.u){kk.acc=0;kk.pow=kk.kind=='punt'?1:clamp(kNeed(kk)+.12,.2,1)}const r=_kl.apply(this,a);if(!u)return r;const d=G.dir;
 if(kk.kind=='punt'){if(secOn('moon')||secOn('cannon')){const dg=((d>0?110:10)-P.L)*d;kk.G0=Math.max(kk.G0,Math.min(104,dg+12));kk.hang*=secOn('moon')?1.7:1;kk.lat=clamp(kk.lat,-20,20);kk.fo=1;kk.lx=kk.kx+d*kk.G0;kk.ly=26.5+kk.lat;kk.T=.9+.42*kk.hang;kk.blk=false}}
 else if(secOn('cannon')||secOn('moon')){kk.C=Math.max(kk.C,kk.fd*1.6);kk.h=Math.max(kk.C*.22,secOn('moon')?kk.C*.4:0);if(secOn('cannon'))kk.lat=0;kk.S=Math.min(kk.C,kk.fd+12);kk.T=(.5+kk.S/40)*(secOn('moon')?1.5:1);kk.blk=false}return r}}
{const _ke=kEnd;kEnd=function(...a){const kk=P.kk,b=[P.b.x,P.b.y,P.b.z||0],r=_ke.apply(this,a);if(secFbOn()&&kk)try{if(secOn('confetti'))secConf();if(secOn('boom')&&kk.kind!='punt'&&/no good|missed/i.test(G.msg))secBoom(...b)}catch(e){}return r}}
secAct({id:'cannon',ic:'💥',n:'Kick',k:'-',lb:()=>`Kick (${fgDist()} yd)`,show:()=>secFbLive()&&G.phase=='pre'&&G.poss=='U'&&!G.ch&&!P.kr,run(){doFG()}});
secAct({id:'ghost',ic:'👻',n:'Ghost',k:'\\',show:()=>secFbLive()&&G.poss=='U'&&(G.phase=='pre'||G.phase=='play'||G.phase=='motion'),on:()=>SEC.ghost===P,run(){SEC.ghost=SEC.ghost===P?0:P}});
// ---------- weather ----------
function secWxSet(){if(!G||!G.live)return;if(!G.secWx0)G.secWx0=[G.wx,G.wind];const k=secOn('weather')?SEC.wx||'':null;if(k==null){[G.wx,G.wind]=G.secWx0;G.secWx0=null;return}G.wx={'':'clear',snow:'snow',fog:'clear',monsoon:'rain'}[k];G.wind=k=='monsoon'?{x:12,y:7,m:14}:{x:1,y:0,m:1}}
secAct({id:'weather',ic:'🌦️',n:'Weather',k:'=',lb:()=>SEC_WXN[SEC.wx||''],show:secFbLive,run(){SEC.wx=SEC_WX[(SEC_WX.indexOf(SEC.wx||'')+1)%SEC_WX.length];secWxSet()}});
SEC.hook.weather=v=>{if(!v){SEC.wx='';if(G&&G.secWx0)secWxSet()}};
// ---------- your roster: clones and the two extra men ----------
function secStar(){try{if(CAR()){const m=meRow();if(m)return m}return teamPl(0).slice().sort((a,b)=>ovr(b)-ovr(a))[0]}catch(e){return null}}
function secClones(){const s=secStar();if(!s)return;P.off.concat(P.def).forEach(p=>{if(!secMine(p)||p.scl)return;p.scl=1;const o=p.sk||{},n=Object.assign({},o);Object.keys(s.sk).forEach(k=>{if(typeof n[k]=='number')n[k]=Math.max(n[k],s.sk[k])});p.spd+=Math.max(0,(n.spd||0)-(o.spd||0))*.03;p.sk=n;p.o=Math.max(p.o,ovr(s))})}
const secXOk=()=>secFbOn()&&secOn('extra')&&!P.kr&&!P.kk&&!G.tut&&!G.drill&&!G.prac;
function secExtra(){const L=G.poss=='U'?P.off:P.def;if(!secXOk()||L.length!=11)return;const bench=teamPl(0).filter(p=>!p.inj&&!L.some(q=>q.pid===p.id)),pick=g=>{const l=bench.filter(p=>g.includes(p.g)).sort((a,b)=>ovr(b)-ovr(a))[0];if(l)bench.splice(bench.indexOf(l),1);return l};
 const src=G.poss=='U'?[[8,['OL','C','G','T']],[2,['WR','TE','RB']]]:[[5,['LB']],[9,['S','CB','DB']]];
 src.forEach(([i,g],n)=>{const q=L[i],pl=pick(g),c=Object.assign({},q,{i:11+n,eng:null,tg:null,help:null,helper:null,route:[],ri:0,mo:null,blk:-1,sfly:null,cover:null,zone:null,sw:null,on:null});if(pl){c.pid=pl.id;c.sk=pl.sk;c.o=ovr(pl)}L.push(c)});secXPos()}
function secXPos(){const d=G.dir,x=P.L;if(P.off.length==13){const O=P.off,ln=O.slice(6,11),lo=Math.min(...ln.map(p=>p.sy)),a=O[11],b=O[12];a.x=a.sx=x-.6*d;a.y=a.sy=Math.max(2,lo-2.1);a.route=[];const hi=Math.max(...ln.map(p=>p.sy));b.x=b.sx=x-1.2*d;b.y=b.sy=Math.min(50,hi+7);b.ri=0;b.route=P.run?[]:[[b.sx+d*9,b.sy],[b.sx+d*26,clamp(b.sy+3,2,51)]];[a,b].forEach(p=>{p.fa=d>0?0:Math.PI;p.mo=null})}
 if(P.def.length==13){const D=P.def,q=P.dp;[[0,[6,26.5]],[1,[15,26.5]]].forEach(([n,z])=>{const p=D[11+n];p.x=p.sx=x+d*(n?11:4.5);p.y=p.sy=z[1]+(n?-6:0);p.fa=d>0?Math.PI:0});if(q&&q.p&&q.p.length==11)q.p.push([4.5,26.5,'z',[6,26.5],7],[11,20.5,'z',[15,20.5],11])}}
const secCut=()=>{if(P&&P.off){if(P.off.length>11)P.off.length=11;if(P.def.length>11)P.def.length=11}};
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);if(secFbOn())try{if(secOn('clones'))secClones();secExtra()}catch(e){console.error(e)}return r}}
{const _ap=applyPlay;applyPlay=function(...a){const r=_ap.apply(this,a);if(SEC.n&&P&&P.off&&P.off.length==13)secXPos();return r}}
{const _ad=applyDef;applyDef=function(...a){const r=_ad.apply(this,a);if(SEC.n&&P&&P.def&&P.def.length==13)secXPos();return r}}
{const _kf=kForm;kForm=function(...a){secCut();return _kf.apply(this,a)}}
{const _kr=krSetup;krSetup=function(...a){const r=_kr.apply(this,a);secCut();return r}}
SEC.hook.extra=v=>{try{if(!secFbOn()||G.phase!='pre')return;if(v)secExtra();else secCut()}catch(e){console.error(e)}};SEC.hook.clones=()=>{};
// ---------- speed of time ----------
{const _gt=gameTick;gameTick=function(dt,...a){return _gt.call(this,SEC.n?secSlow(dt):dt,...a)}}
// ---------- drawing ----------
const SEC_NEON={U:{j:'#00f0ff',j2:'#0369a1',h:'#00f0ff',pt:'#0b1026',st:'#e0ffff',num:'#03263a'},C:{j:'#ff2bd6',j2:'#86198f',h:'#ff2bd6',pt:'#1a0820',st:'#ffe0fb',num:'#3b0330'}};
let secHead=null,secDim=0,secIn=0;
if(typeof mDraw=='function'){const _md=mDraw;mDraw=function(g,cx,yb,u,o,...a){const r=_md.call(this,g,cx,yb,u,o,...a);if(SEC.n&&secIn){const s=o.view=='side',l=o.ps.l||0;secHead=[cx+(s?o.f*l*1.1:l*.25)*u,yb-(4-(o.ps.d||0)*.75+4.95+1.55)*o.hs*u,1.6*u*Math.max(1,o.hs)]}return r}}
const secCarC=()=>{try{const r=typeof hdRide=='function'&&hdRide();return r&&r.c||teamCol(0)[0]}catch(e){return'#ef4444'}};
// before the first player of a frame: turn the lights down for the neon uniforms
function secFloor(){if(secDim)return;secDim=1;if(!secOn('neon')&&!secOn('disco'))return;X.save();if(secOn('neon')){X.fillStyle='rgba(3,4,24,.8)';X.fillRect(-W,-H,W*3,H*3);X.strokeStyle='#39ff14';X.globalAlpha=.5;X.lineWidth=2;for(let x=10;x<=110;x+=10){const a=P2(x,0),b=P2(x,53.3);if(isFinite(a[0]+a[1]+b[0]+b[1])&&!(PC&&PC.on)){X.beginPath();X.moveTo(a[0],a[1]);X.lineTo(b[0],b[1]);X.stroke()}}}
 else if(!(PC&&PC.on)){for(let x=0;x<120;x+=8)for(let y=0;y<53;y+=7.6){const c=((x*7+y*13+Math.floor(SEC.t*3)*71)%360)|0;X.fillStyle=`hsla(${c},95%,55%,.33)`;const q=[P2(x,y),P2(x+8,y),P2(x+8,y+7.6),P2(x,y+7.6)];X.beginPath();q.forEach((v,i)=>i?X.lineTo(v[0],v[1]):X.moveTo(v[0],v[1]));X.fill()}}X.restore()}
{const _sp=sprite;sprite=function(p,t,...a){if(!SEC.n||secIn||!G||!P||secNet())return _sp.call(this,p,t,...a);secFloor();
 const o={},me=p===secMe(),k=scY(p.y),s=P2(p.x,p.y),HH=k*34,yd=HH*.5,mine=p.t=='U',T0=TEAM[p.t],id=p.pid,seed=p.pid||p.i+(mine?1:40);
 if(secOn('bighead'))o.big=1;if(secOn('mascot'))o.an=SEC_AN[(secRnd(seed,3)+(mine?0:3))%6];if(me&&secOn('giant'))o.s=2;if(!mine&&secOn('tiny'))o.s=.48;if(secOn('paper'))o.sx=.1+.5*Math.abs(Math.sin(SEC.t*2.2+seed%7));
 if(mine&&SEC.fire&&secOn('fire'))o.fire=1;if(secOn('neon'))o.glow=(SEC_NEON[p.t]||SEC_NEON.C).j;
 if(me&&secOn('carball')&&P.b.st=='carry'&&P.b.c===p)o.car={c:secCarC(),f:Math.cos(p.fa)>=0?1:-1};
 let up=0;const v=Math.hypot(p.vx||0,p.vy||0),q=p.sfly;if(q){if(q.t<q.T){const u=q.t/q.T;up=4*q.h*u*(1-u);o.rot=q.t*q.sp}else o.rot=Math.sign(q.sp)*1.45}else if(p.shop){const u=p.shop.t/p.shop.T;up=4*p.shop.h*u*(1-u)}else if(secOn('moon')&&v>1.5&&!p.eng)up=1.7*Math.abs(Math.sin(SEC.t*2.4+seed));
 if(secOn('disco')&&(G.phase!='play'||v<1)&&!q){up+=.35*Math.abs(Math.sin(SEC.t*6.2+(seed%2)*1.57));o.rot=(o.rot||0)+Math.sin(SEC.t*6.2+seed)*.13;if(G.phase!='play')o.sx=(o.sx||1)*(Math.cos(SEC.t*3.1+seed)>0?1:-1)}o.up=up*yd;
 const c=secOn('clones')&&mine?secStar():null,ga=X.globalAlpha;if(me&&SEC.ghost===P&&secOn('ghost'))X.globalAlpha=ga*.4;
 if(c)p.pid=c.id;if(o.glow)TEAM[p.t]=SEC_NEON[p.t]||SEC_NEON.C;secIn=1;secHead=null;o.hd=()=>secHead;let r;
 try{r=secBody(X,s,HH,o,()=>_sp.call(this,p,t,...a))}finally{secIn=0;if(c)p.pid=id;if(o.glow)TEAM[p.t]=T0;X.globalAlpha=ga}
 const bk=secBallK();if(bk&&secHold()===p&&G.phase!='post'&&!(typeof G.rp!='undefined'&&G.rp))secBall(X,s[0]+(Math.cos(p.fa)>=0?1:-1)*HH*.24*(o.s||1),s[1]-HH*.5*(o.s||1)-o.up,k*(bk=='beach'?11:7),bk);
 const top=typeof r=='number'?r:s[1]-HH;return s[1]-(s[1]-top)*(o.s||1)-o.up}}
{const _df=drawFallen;drawFallen=function(p,now,...a){if(!SEC.n)return _df.call(this,p,now,...a);secFloor();if(p.sfly)return sprite(p,now);return _df.call(this,p,now,...a)}}
{const _db=drawBall;drawBall=function(s,k,b,now,...a){if(!SEC.n||secNet())return _db.call(this,s,k,b,now,...a);secFloor();const c=secBallK();if(!c){if(secOn('neon')){X.save();X.shadowColor='#fde047';X.shadowBlur=18;const r=_db.call(this,s,k,b,now,...a);X.restore();return r}return _db.call(this,s,k,b,now,...a)}secBall(X,s[0],s[1],Math.max(4,k*(c=='beach'?14:9)),c)}}
let secT0=0;
{const _dr=draw;draw=function(...a){if(!SEC.n)return _dr.apply(this,a);secDim=0;const r=_dr.apply(this,a);const now=performance.now()/1000,dt=Math.min(.05,secT0?now-secT0:0);secT0=now;if(!secFbOn())return r;
 const ks=typeof KS=='number'?KS:1;X.save();try{X.setTransform(ks,0,0,ks,0,0);if(G.live){
  const b=P.b,A=SEC.arm;if(A&&(A.t-=dt)>0&&!A.p.sfly){const k=scY(A.p.y),s=P2(A.p.x,A.p.y);secArm(X,[s[0],s[1]-k*20],P2(A.x,A.y,1),k*4,(TEAM[A.p.t]||TEAM.C).j)}
  if(secOn('stretch')&&b.st=='air'&&b.t/b.T>.45)P.off.concat(P.def).forEach((p,i)=>{if(!secMine(p)||p.gone||p.sfly)return;const m=Math.hypot(p.x-b.tx,p.y-b.ty);if(m>9||(G.poss=='U'&&p!==b.tgt))return;const f=(b.t/b.T-.45)/.55,k=scY(p.y),s=P2(p.x,p.y),z=P2(b.tx,b.ty,1),y=s[1]-k*20;secArm(X,[s[0],y],[s[0]+(z[0]-s[0])*f,y+(z[1]-y)*f],k*4,(TEAM[p.t]||TEAM.C).j)});
  secFx(X,dt)}if(secOn('retro'))secPixel(X,C,4)}catch(e){console.error(e)}finally{X.restore()}return r}}
// chunky beeps in place of the game's sounds
{const _sx=sfx;sfx=function(n,...a){if(SEC.n&&secOn('retro')){const h=secRnd(n,5);secBeep([[220,165],[440,660],[523,392,262],[330,440,550],[880,440]][h],.05);return}return _sx.call(this,n,...a)}}
// ---------- things that are kept topped up ----------
let secTk=0;SEC.tick.push(dt=>{
 if(secFbOn()&&G.live){const b=P.b;if(secOn('rainbow')&&(G.phase=='play'||G.phase=='kick')&&b.st!='pre'){let z=1;if(b.st=='air'){const t=clamp(b.t/b.T,0,1);z=1.2+4*Math.min(9,Math.hypot(b.tx-b.sx,b.ty-b.sy)*.18)*(b.arc||1)*t*(1-t)}else if(b.st=='kick')z=b.z||0;secTrailAdd(b.x,b.y,z)}else if(SEC.trail.length)SEC.trail.shift();
  if(secOn('timeouts')&&G.to&&G.to[0]<3)G.to[0]=3;if(!secOn('fire'))SEC.fire=SEC.str=0;if(secOn('weather')&&SEC.wx&&!G.secWx0)secWxSet();if(secOn('chicken')&&G.phase=='play'&&Math.random()<dt*.35)secSquawk()}
 if((secTk-=dt)>0)return;secTk=.5;if(typeof R=='undefined'||!R||secNet())return;
 if(secOn('noinj')&&R.pl)teamPl(0).forEach(p=>{if(p.inj)p.inj=0});if(CAR()){if(secOn('money')&&typeof hdSync=='function')secMoney();if(secOn('xp')&&!((R.xp||0)>=999))R.xp=999;if(secOn('practice')){const s=trS();if(s.e<trMax())s.e=trMax()}}});
// the wallet's history only lists what you buy, not the top-ups
function secMoney(){if((R.money||0)>=999)return;hdSync();R.money=999;HDS().bal=999}
{const _tf=trFinish;trFinish=function(k,g,...a){return _tf.call(this,k,SEC.n&&secOn('practice')?3:g,...a)}}
// ---------- the secret screen on the Settings page ----------
{const _su=settingsUI;settingsUI=function(...a){const r=_su.apply(this,a);try{secMount($('mainpg')||$('modal').firstElementChild&&$('modal'))}catch(e){console.error(e)}return r}}
