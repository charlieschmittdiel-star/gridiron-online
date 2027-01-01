'use strict';
// Boxing, part 1 of 4: the fight. Every city's Neighborhood has a boxing gym (the door is in boxgo.js). This file knows the
// punches, how two boxers move, hit, block, slip, get tired, go down and get up again, how the judges score it, how the
// other boxer thinks, who is on the ladder, and the rules of the training drills. Nothing here draws anything or touches
// the page: bxStep moves a fight along and writes down what happened in M.ev for the pictures and the sounds.
// Distances are metres and seconds. The ring's middle is 0,0. A boxer faces angle a, and their right hand side is a + 90°.
// Load after golfgo.js, before box3d.js, boxui.js and boxgo.js.
{const add=[['Career','boxing','Boxing','A boxing gym in every city of the Neighborhood: first or third person fights, twelve boxers and three belts, a heavy bag, mitts, a speed bag and a jump rope.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const BXU=14,BX_IN=2.68,BX_DMG=.66;                  // 14 of the 3D engine's units are a metre; how far from the middle you can stand
// ---------- the punches ----------
// h: 0 lead hand, 1 rear hand. hit: seconds until it lands. end: seconds until the hand is home. r: reach. d: damage. c: energy
const BX_P={jab:{n:'Jab',s:'JAB',h:0,t:'str',hit:.13,end:.33,r:1.5,d:2.8,c:1.9},cross:{n:'Cross',s:'CROSS',h:1,t:'str',hit:.2,end:.52,r:1.5,d:6.4,c:4.4},
 lhook:{n:'Lead hook',s:'HOOK',h:0,t:'hook',hit:.22,end:.54,r:1.2,d:7,c:4.9},rhook:{n:'Rear hook',s:'REAR HOOK',h:1,t:'hook',hit:.27,end:.64,r:1.2,d:8.2,c:5.7},
 lupper:{n:'Lead uppercut',s:'UPPERCUT',h:0,t:'upper',hit:.24,end:.58,r:1.12,d:7.2,c:5.1},rupper:{n:'Rear uppercut',s:'REAR UPPERCUT',h:1,t:'upper',hit:.28,end:.66,r:1.12,d:8.6,c:5.9}};
const BX_C={j:'jab',c:'cross',h:'lhook',H:'rhook',u:'lupper',U:'rupper'};
const bxCode=s=>({p:BX_C[s[0]],body:s[1]=='b'?1:0});  // 'hb' is a lead hook to the body
// getting out of the way: when it works (from, to), how long it takes, and which head shots it beats
const BX_E={sl:{n:'Slip',on:.05,off:.36,end:.46,str:1,hook:0,upper:1},sr:{n:'Slip',on:.05,off:.36,end:.46,str:1,hook:0,upper:1},dk:{n:'Duck',on:.07,off:.42,end:.54,str:1,hook:1,upper:0},lb:{n:'Lean back',on:.06,off:.36,end:.52,str:1,hook:1,upper:1}};
const bxR=Math.random,bxLp=(a,b,k)=>a+(b-a)*k,bxPk=a=>a[Math.floor(bxR()*a.length)%a.length],bxAn=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---------- a boxer ----------
function bxFtr(o){return Object.assign({n:'Somebody',nick:'',st:{pow:50,spd:50,chin:50,car:50,def:50},so:0,k:1,lk:{},mul:1,tel:1,x:0,z:0,a:0,vx:0,vz:0,h:100,hm:100,b:100,bm:100,s:100,sm:100,g:100,act:null,aid:0,q:[],bl:0,blT:9,lo:0,ev:null,evN:0,evT:0,stun:0,brk:0,cnt:0,rg:0,sr:0,cb:0,cbT:0,una:0,unT:0,cl:0,ccd:0,kd:0,kdr:0,dn:null,
  I:{mx:0,mz:0,bl:0,lo:0},tot:{thr:0,land:0,pl:0,pt:0,jl:0,jt:0,bl:0,cnt:0,dmg:0},rs:[]},o)}
const bxStat=(F,k)=>clamp(F.st[k]||0,0,120)/100;
const bxDist=F=>Math.hypot(F.o.x-F.x,F.o.z-F.z);
// how fresh the arms are, 0.5 to 1
const bxFat=F=>.5+.5*Math.min(1,F.s/38);
const bxFree=F=>!F.dn&&!F.cl&&F.brk<=0;
// ask for a punch. It starts now, or waits a moment for the last one to finish
function bxTry(M,F,p,body,o){if(M.ph!='fight'&&!M.free||F.dn||F.cl)return 0;const c={p,body:body?1:0,t:.34,o:o||{}};if(bxNow(F,c)){bxThrow(M,F,c);return 1}if(F.q.length<2)F.q.push(c);else F.q[1]=c;return 0}
function bxNow(F,c){if(!bxFree(F)||F.stun>0&&F.stL>0)return 0;if(F.ev&&F.ev.t<.17)return 0;const a=F.act;if(!a)return 1;if(!a.done)return 0;const same=BX_P[a.p].h==BX_P[c.p].h,u=(a.t-a.hit)/(a.end-a.hit);return u>=(a.slow?.9:same?.6:.24)}
function bxThrow(M,F,c){const P=BX_P[c.p],O=F.o,s=c.o,sp=(.84+.32*bxStat(F,'spd'))*(.74+.26*Math.min(1,F.s/34))*(F.stun>0?.8:1),in_=F.I.mx>.35&&!s.flat,out=F.I.mx<-.35,m=s.sig?1.85:in_?1.27:out?.76:1,hit=P.hit*F.tel/sp*(in_?1.1:1)*(c.body?1.06:1)+(s.sig?.4:0),end=hit+(P.end-P.hit)/sp*(in_?1.15:1);
 F.act={p:c.p,body:c.body,t:0,hit,end,done:0,m,pw:in_?1:0,sig:s.sig?1:0,id:++F.aid,r:0};F.bl=0;if(F.ev){F.act.ev=F.ev.k;F.ev=null}F.s=Math.max(0,F.s-P.c*(s.sig?1.5:in_?1.3:out?.8:1));F.sm=Math.max(48,F.sm-P.c*.035);F.sr=0;
 // a small step to where the punch reaches
 const d=bxDist(F),w=P.r*F.k*.9,L=clamp(d-w,0,in_||s.sig?.46:.3);F.lun=M.free&&!O.x&&!O.z&&O.still?0:L/hit;F.lunT=hit;
 F.tot.thr++;const R=F.r;if(R)R.thr++;if(c.p=='jab')F.tot.jt++;else F.tot.pt++;M.ev.push({k:s.sig?'tell':'throw',f:F,p:c.p,body:c.body,pw:in_})}
function bxEvade(M,F,k){if(!bxFree(F)||F.ev&&F.ev.t<BX_E[F.ev.k].end-.08||F.act&&!F.act.done||F.act&&(F.act.t-F.act.hit)<.05||F.stL>0)return 0;if(M.ph!='fight'&&!M.free)return 0;F.act=null;F.evN=F.evT>0?F.evN+1:0;F.evT=.9;F.ev={k,t:0,w:F.evN>1?.6:1};F.bl=0;F.s=Math.max(0,F.s-1.5);M.ev.push({k:'dodge',f:F,e:k});return 1}
function bxClinch(M,F){const O=F.o;if(M.ph!='fight'||F.ccd>0||!bxFree(F)||O.dn||F.act&&!F.act.done)return 0;F.ccd=5;if(bxDist(F)>1.3){M.ev.push({k:'nocl',f:F});return 0}F.act=O.act=null;F.ev=O.ev=null;F.q=[];O.q=[];F.cl=O.cl=1.7;F.una=O.una=0;M.clb=F;M.ev.push({k:'clinch',f:F});return 1}
// ---------- the punch arrives ----------
function bxLand(M,F){const O=F.o,a=F.act,P=BX_P[a.p],d=bxDist(F),jab=a.p=='jab',tot=F.tot,R=F.r;a.done=1;if(O.dn||O.cl)return;if(O.hitT)O.hitT(a);
 const miss=(why)=>{a.r='miss';a.slow=1;a.end+=why=='ev'?.2:.08;F.cb=0;M.ev.push({k:'miss',f:F,o:O,p:a.p,body:a.body,why})};
 if(d>P.r*F.k+.07||Math.abs(bxAn(Math.atan2(O.z-F.z,O.x-F.x)-F.a))>.75)return miss('far');
 const e=O.ev,E=e&&BX_E[e.k],on=e&&e.t>=E.on&&e.t<=E.on+(E.off-E.on)*e.w;
 if(on){const ok=a.body?(e.k=='lb'?d>1.1:e.k=='dk'?0:P.t=='str'&&bxR()<.5):E[P.t];if(ok){O.cnt=1.05;O.una=0;O.g=Math.min(100,O.g+4);a.ev2=1;miss('ev');M.ev.push({k:'evade',f:O,o:F,e:e.k});return}}
 let D=P.d*(.7+.6*bxStat(F,'pow'))*bxFat(F)*a.m*(.9+.2*bxR())*F.mul*BX_DMG,cr='';if(a.sig)cr='sig';
 if(F.cnt>0&&!jab){D*=1.5;cr='counter';F.cnt=0;tot.cnt++}else if(F.cnt>0){D*=1.7;cr='counter';F.cnt=0;tot.cnt++}
 if(O.act&&!O.act.done&&!cr){D*=1.2;if(O.act.t>.06)cr='open'}if(O.act&&O.act.slow&&!cr)D*=1.22;if(O.I.mx>.35&&d<1.3)D*=1.08;if(on&&e.k=='dk'&&P.t=='upper'){D*=1.4;cr='into'}
 if(O.weak&&(O.weak==P.t||O.weak=='straight'&&P.t=='str'||O.weak=='body'&&a.body))D*=1.22;D*=a.body?1.12-.24*bxStat(O,'car'):1.24-.48*bxStat(O,'chin');if(F.cbT>0)D*=1+Math.min(.2,F.cb*.04);
 // a glove in the way
 const up=O.bl&&(!O.act||O.act.done)&&O.brk<=0,right=up&&(O.lo?a.body:!a.body);
 if(right&&O.blT<.17&&!a.sig){O.cnt=1;O.s=Math.min(O.sm,O.s+4);O.una=0;a.slow=1;a.end+=.26;a.r='parry';F.cb=0;M.ev.push({k:'parry',f:O,o:F,p:a.p,body:a.body});return}
 if(up){O.g-=D*(right?2.1:1.1)*(a.sig?1.5:1);O.s=Math.max(0,O.s-D*.35);O.una=right?0:O.una;if(O.g<=0){O.g=34;O.bl=0;O.brk=1.1;O.stun=Math.max(O.stun,.9);O.stL=.25;M.ev.push({k:'break',f:F,o:O});D*=.6}else D*=right?(a.sig?.34:.15):.74}
 const clean=!right||O.brk>0;a.r=clean?'hit':'block';F.una=0;
 if(clean){tot.land++;tot.dmg+=D;if(jab)tot.jl++;else tot.pl++;if(a.body)tot.bl++;if(R){R.land++;R.dmg+=D;if(jab)R.jl++;else R.pl++;if(a.body)R.bl++}F.cb++;F.cbT=1.25}
 O.rg=clean?1.25:.5;if(a.body){O.b-=D;O.bm=Math.max(28,O.bm-D*.27);O.s=Math.max(0,O.s-D*.75);O.sm=Math.max(40,O.sm-D*.24)}else{O.h-=D;O.hm=Math.max(16,O.hm-D*.3)}
 if(clean){if(O.act&&!O.act.done&&(D>3.4||a.p!='jab')){O.act.end=Math.min(O.act.end,O.act.t+.22);O.act.done=1;O.act.r='stop';O.q=[]}if(O.ev)O.ev=null;O.stL=Math.max(O.stL||0,D>6.5?.2:D>3.2?.12:.05);if(D>2.6)O.bl=0}
 const push=clamp(D*.034,.02,.32)*(clean?1:.8),c=Math.cos(F.a),s=Math.sin(F.a);O.px=(O.px||0)+c*push*7;O.pz=(O.pz||0)+s*push*7;
 M.ev.push({k:clean?'hit':'block',f:F,o:O,p:a.p,body:a.body,d:D,cr,cb:F.cb,sig:a.sig});if(!clean&&O.h>0&&O.b>0)return;
 // hurt?
 const was=O.stun>0&&O.rk;if(!a.body&&(D>=4.6&&O.h<36||D>=9.5)){O.stun=Math.max(O.stun,1+D*.09);if(!O.rk){O.rk=1;M.ev.push({k:'rock',f:F,o:O})}}
 O.una=O.unT>0?O.una+D:D;O.unT=2.4;
 const dn=O.h<=0||O.b<=0||!a.body&&was&&D>4.6&&bxR()<(D-3.8)*.05*(1.45-bxStat(O,'chin'))||!a.body&&D>12.5&&bxR()<.35;
 if(dn&&!M.nokd)return bxDown(M,O,F,a);if(dn){O.h=Math.max(12,O.h);O.b=Math.max(12,O.b)}
 if(!M.nokd&&O.una>32+12*bxStat(O,'chin')&&O.stun>0&&O.h<26&&O.hm<62)bxOver(M,F,'TKO','The referee has seen enough')}
// ---------- down, and up again ----------
function bxDown(M,O,F,a){O.kd++;O.kdr++;O.act=null;O.ev=null;O.q=[];F.q=[];O.h=Math.max(0,O.h);O.b=Math.max(0,O.b);const body=O.b<=0,P=BX_P[a.p];O.stun=0;O.rk=0;O.una=0;O.dn={t:0,k:body?'body':P.t=='hook'?(P.h?'left':'right'):P.t=='upper'?'back':bxR()<.75?'back':'fwd',up:0};if(F.r)F.r.kd++;M.ev.push({k:'down',f:F,o:O,p:a.p,body:a.body});
 // to the corner that's furthest away
 let bd=-1;[[1,-1],[-1,1]].forEach(q=>{const x=q[0]*2.35,z=q[1]*2.35,d=Math.hypot(x-O.x,z-O.z);if(d>bd){bd=d;F.goal=[x,z]}});M.ph='count';const n=Math.min(5,O.kd+(body?2:1)),C=M.cn={o:O,f:F,t:0,n:0,need:n,got:0,p:0,pt:0,c:0,lock:0,w:clamp(.3-.035*O.kd+(bxStat(O,'chin')-.5)*.08,.13,.34),v:1.25+.28*O.kd};C.c=(bxR()-.5)*1.1;
 if(!O.me){const p=clamp(1.08-.2*O.kd-.55*(1-O.hm/100)+.3*(bxStat(O,'chin')-.5)-(body?.08:0)+(O.heart||0),.03,.97);C.rise=bxR()<p?clamp(Math.round(2+O.kd*1.6+bxR()*3.4),3,9):99}
 if(O.kdr>=3){C.three=1;C.rise=99}}
// the balance game: hit the key when the needle is in the light
function bxTap(M){const C=M.cn;if(M.ph!='count'||!C||!C.o.me||C.lock>0||!C.o.dn||C.o.dn.up||C.t<1.1||C.three)return 0;if(Math.abs(C.p-C.c)<=C.w){C.got++;C.c=(bxR()-.5)*1.3;M.ev.push({k:'grit',ok:1});if(C.got>=C.need)C.rise=Math.max(C.n,1)}else{C.lock=.5;M.ev.push({k:'grit',ok:0})}return 1}
function bxCount(M,dt){const C=M.cn,O=C.o,F=C.f;C.t+=dt;if(O.dn)O.dn.t+=dt;C.pt+=dt*C.v;C.p=Math.sin(C.pt*2.1)*.75+Math.sin(C.pt*3.7+1)*.25;if(C.lock>0)C.lock-=dt;
 if(C.three&&C.t>1.7)return bxOver(M,F,'TKO','Three knockdowns in one round');
 const n=Math.floor((C.t-1.5)/.95)+1;if(O.dn&&!O.dn.up&&n>C.n&&n<=10){C.n=n;M.ev.push({k:'count',n,o:O});if(n>=10)return bxOver(M,F,'KO','')}
 if(O.dn&&!O.dn.up&&C.rise!=null&&C.n>=C.rise){O.dn.up=.001;M.ev.push({k:'up',o:O,n:C.n})}
 if(O.dn&&O.dn.up){O.dn.up+=dt;if(O.dn.up>1.5){O.dn=null;O.h=Math.max(O.h,Math.min(O.hm,58-9*O.kd));O.b=Math.max(O.b,Math.min(O.bm,46));O.s=Math.max(O.s,O.sm*.55);O.g=100;O.stun=0;O.stL=0;O.rg=0;O.act=null;C.ok=.9}}
 if(C.ok!=null&&(C.ok-=dt)<=0){M.ph='fight';M.cn=null;F.goal=null;M.ev.push({k:'box'})}}
// ---------- a whole fight ----------
function bxMatch(A,B,o){o=o||{};const M=Object.assign({F:[A,B],rd:1,nr:3,len:60,clk:60,ph:'ready',pt:0,ev:[],cards:[[],[],[]],t:0,rest:0},o);A.o=B;B.o=A;A.id=0;B.id=1;M.clk=M.len;bxNew(M);return M}
function bxNew(M){const[A,B]=M.F;[A,B].forEach((F,i)=>{const s=i?1:-1;Object.assign(F,{x:s*1.75,z:s*1.75,a:i?-Math.PI*.75:Math.PI/4,vx:0,vz:0,px:0,pz:0,act:null,ev:null,q:[],bl:0,stun:0,stL:0,brk:0,rk:0,cl:0,cnt:0,kdr:0,dn:null,una:0,cb:0,goal:null,lun:0,I:{mx:0,mz:0,bl:0,lo:0}});F.r={thr:0,land:0,pl:0,jl:0,bl:0,dmg:0,kd:0};F.rs.push(F.r)});M.clk=M.len;M.ph='ready';M.pt=0;M.tick=0}
function bxOver(M,F,by,why){if(M.ph=='over')return;M.ph='over';M.pt=0;M.w=F;M.by=by;M.why=why||'';M.at=M.len-M.clk;if(F)F.goal=null;M.ev.push({k:'over',w:F,by})}
// three judges. Each likes something a little different
const BX_J=[{n:'Judge Hatfield',p:1.55,j:.62,b:.3,d:.05},{n:'Judge Okafor',p:1.2,j:1,b:.2,d:.05},{n:'Judge Marlowe',p:1.35,j:.75,b:.75,d:.045}];
function bxScore(M){const[A,B]=M.F,a=A.r,b=B.r;BX_J.forEach((J,i)=>{const v=r=>r.pl*J.p+r.jl*J.j+r.bl*J.b+r.dmg*J.d+r.kd*7,q=v(a)-v(b)+(bxR()-.5)*1.6,w=q>=0?0:1,m=Math.abs(q);let s=[10,10];s[1-w]=9;if(m<.45&&a.kd==b.kd)s=[10,10];if(a.kd!=b.kd||m>26){const l=a.kd>b.kd?1:b.kd>a.kd?0:1-w;s=[10,10];s[l]=Math.max(6,m>26&&a.kd==b.kd?8:9-Math.abs(a.kd-b.kd))}M.cards[i].push(s)})}
function bxDecide(M){const t=M.cards.map(c=>c.reduce((s,q)=>[s[0]+q[0],s[1]+q[1]],[0,0])),v=[0,0,0];t.forEach(q=>v[q[0]>q[1]?0:q[1]>q[0]?1:2]++);M.sum=t;const w=v[0]>v[1]?0:v[1]>v[0]?1:-1;if(w<0||v[2]>=2)return bxOver(M,null,'Draw','');bxOver(M,M.F[w],v[w]==3?'Unanimous decision':v[1-w]?'Split decision':'Majority decision','')}
function bxBell(M){bxScore(M);M.ev.push({k:'bell',end:1});M.F.forEach(F=>{F.act=null;F.ev=null;F.q=[];F.cl=0;F.bl=0});if(M.rd>=M.nr)return bxDecide(M);M.ph='rest';M.pt=0}
// the minute on the stool. k: what your corner works on
const BX_COR={ice:['🧊 Ice the swelling','Brings your head back.'],ribs:['💨 Breathe, look after the ribs','Brings your body and your wind back.'],water:['💧 Water and a towel','Fills your energy for the next round.'],talk:['🗣️ Tell me what I\'m missing','Your next round hits 8% harder.']};
function bxCorner(F,k,cut){const g=cut?1.35:1,q=k=='ice'?1:.45,r=k=='ribs'?1:.45,w=k=='water'?1:.5;F.hm=Math.min(100,F.hm+(k=='ice'?13:3)*g);F.h=Math.min(F.hm,F.h+(F.hm-F.h)*.62*q*g+14*q);F.bm=Math.min(100,F.bm+(k=='ribs'?14:3)*g);F.b=Math.min(F.bm,F.b+(F.bm-F.b)*.6*r*g+12*r);F.sm=Math.min(100,F.sm+(100-F.sm)*(.35+.35*w));F.s=Math.min(F.sm,F.s+70*w+20);F.g=100;F.mul=(F.mul0||(F.mul0=F.mul))*(k=='talk'?1.08:1);F.stun=0}
function bxNext(M){M.rd++;bxNew(M)}
// ---------- one moment ----------
function bxStep(M,dt){M.t+=dt;M.pt+=dt;const[A,B]=M.F;
 if(M.ph=='ready'){if(M.pt>(M.rdy==null?1.7:M.rdy)){M.ph='fight';M.pt=0;M.ev.push({k:'bell'})}}
 else if(M.ph=='count')bxCount(M,dt);
 else if(M.ph=='fight'){const c=M.clk;M.clk-=dt;if(c>10&&M.clk<=10)M.ev.push({k:'clap'});if(M.clk<=0){M.clk=0;bxBell(M)}}
 M.F.forEach(F=>{if(F.ai&&!F.still)bxAI(M,F,dt)});M.F.forEach(F=>bxBody(M,F,dt));
 // keep them apart, and inside the ropes
 const dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||.01,lie=A.dn||B.dn,min=A.cl?.62:lie?.5:.84;if(d<min&&M.ph!='rest'){const q=(min-d)/2,ux=dx/d,uz=dz/d,wa=A.still||A.dn?0:B.still||B.dn?2:1;A.x-=ux*q*wa;A.z-=uz*q*wa;B.x+=ux*q*(2-wa);B.z+=uz*q*(2-wa)}
 if(!M.free)M.F.forEach(F=>{const L=F.dn?2.35:BX_IN;F.x=clamp(F.x,-L,L);F.z=clamp(F.z,-L,L)});
 if(A.cl>0){A.cl-=dt;B.cl=A.cl;if(A.cl<=0){A.cl=B.cl=0;const ux=(B.x-A.x)/d,uz=(B.z-A.z)/d;A.px=-ux*2.6;A.pz=-uz*2.6;B.px=ux*2.6;B.pz=uz*2.6;M.ev.push({k:'part'})}}}
function bxBody(M,F,dt){const O=F.o,I=F.I,go=M.ph=='fight'||M.free,dn=(k,v)=>{if(F[k]>0)F[k]=Math.max(0,F[k]-dt*(v||1))};['stun','stL','brk','cnt','rg','cbT','ccd','evT','unT'].forEach(k=>dn(k));if(F.stun<=0)F.rk=0;if(F.cbT<=0)F.cb=0;if(F.unT<=0)F.una=0;F.sr+=dt;
 // where to look, and how to get about
 const d=bxDist(F)||.01;let mx=0,mz=0;if(F.goal&&!F.dn){const gx=F.goal[0]-F.x,gz=F.goal[1]-F.z,l=Math.hypot(gx,gz);if(l>.12){const q=1.7*Math.min(1,l/.4);F.vx+=(gx/l*q-F.vx)*Math.min(1,dt*8);F.vz+=(gz/l*q-F.vz)*Math.min(1,dt*8)}else{F.vx*=.7;F.vz*=.7}F.wk=l>.12?1:0;if(l>.12)F.a=bxAn(F.a+bxAn(Math.atan2(gz,gx)-F.a)*Math.min(1,dt*7));else F.a=bxAn(F.a+bxAn(Math.atan2(O.z-F.z,O.x-F.x)-F.a)*Math.min(1,dt*6))}
 else if(!F.dn&&!F.still){F.wk=0;if(d>.2&&!F.free)F.a=bxAn(F.a+bxAn(Math.atan2(O.z-F.z,O.x-F.x)-F.a)*Math.min(1,dt*(F.stun>0?5:11)));if(go&&!F.cl){mx=I.mx;mz=I.mz;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}}
  const sp=(1.75+.75*bxStat(F,'spd'))*(.7+.3*Math.min(1,F.s/30))*(F.act?.38:1)*(F.bl?.6:1)*(F.stun>0?.55:1)*(F.ev?.6:1),c=Math.cos(F.a),s=Math.sin(F.a),fx=mx*(mx>0?1:.86)*sp,fz=mz*.9*sp,k=Math.min(1,dt*11);F.vx+=(c*fx-s*fz-F.vx)*k;F.vz+=(s*fx+c*fz-F.vz)*k}else{F.vx=F.vz=0}
 F.x+=(F.vx+(F.px||0))*dt;F.z+=(F.vz+(F.pz||0))*dt;const e=Math.exp(-dt*7);F.px=(F.px||0)*e;F.pz=(F.pz||0)*e;
 // hands
 const a=F.act;if(a){a.t+=dt;if(a.t<a.hit&&F.lun&&d>.9){F.x+=Math.cos(F.a)*F.lun*dt;F.z+=Math.sin(F.a)*F.lun*dt}if(!a.done&&a.t>=a.hit){bxLand(M,F)}if(F.act&&a.t>=a.end)F.act=null}
 if(F.ev){F.ev.t+=dt;if(F.ev.t>=BX_E[F.ev.k].end)F.ev=null}
 if(F.q.length){F.q.forEach(c=>c.t-=dt);if(F.q[0].t<=0&&!F.act)F.q.shift();if(F.q.length&&go&&bxNow(F,F.q[0])){const c=F.q.shift();bxThrow(M,F,c);if(F.q[0])F.q[0].t=Math.max(F.q[0].t,.34)}}
 // gloves up
 const wb=I.bl&&go&&!F.dn&&!F.cl&&F.brk<=0&&!F.ev&&F.stL<=0&&(!F.act||F.act.done&&F.act.t>F.act.hit+.09);if(wb){if(!F.bl)F.blT=0;else F.blT+=dt;F.bl=1;if(F.act)F.act=null}else{F.bl=0}if(F.lo!=(I.lo?1:0)){F.lo=I.lo?1:0;if(F.bl)F.blT=Math.max(F.blT,.08)}
 // getting your breath back
 if(!F.dn){const mv=Math.hypot(F.vx,F.vz)>.5,car=bxStat(F,'car');if(F.sr>.32&&!F.act)F.s=Math.min(F.sm,F.s+dt*(7.6+8*car)*(F.bl?.5:1)*(mv?.8:1)*(F.cl?1.7:1));if(!F.bl)F.g=Math.min(100,F.g+dt*(F.brk>0?6:15));if(F.rg<=0){F.h=Math.min(F.hm,F.h+dt*2.4);F.b=Math.min(F.bm,F.b+dt*1.8)}}}
// ---------- how the other boxer thinks ----------
// d: the distance they like. gap: seconds between attacks. ev: slips rather than blocks. cir: how much they circle
const BX_STY={all:{n:'Boxer-puncher',d:1.32,gap:[.7,1.7],ev:.45,cir:.5,c:['j','j c','j j','j c h','jb c','c h','j cb','h cb']},
 out:{n:'Out-boxer',d:1.72,gap:[.7,1.6],ev:.65,cir:.95,c:['j','j','j j','j c','j j c','jb j','c']},
 swarm:{n:'Swarmer',d:1.02,gap:[.35,1.1],ev:.35,cir:.25,c:['j h','hb h','h H','hb Hb','u h','j c h','hb u','h cb h','cb h H']},
 slug:{n:'Slugger',d:1.22,gap:[1,2.3],ev:.12,cir:.2,c:['c','H','h','j H','h H','U','c h']},
 count:{n:'Counter-puncher',d:1.55,gap:[1.4,3],ev:.85,cir:.6,c:['j','j','j c','cb']}};
function bxBrain(sty,sk){return{sty,sk,at:1.2,plan:[],pt:0,cir:bxR()<.5?-1:1,ct:2,mem:{},seen:0,sg:7+bxR()*8,df:null,bh:0,fd:0}}
function bxAI(M,F,dt){const O=F.o,b=F.ai,I=F.I,S=BX_STY[b.sty]||BX_STY.all,sk=b.sk,d=bxDist(F);I.mx=I.mz=0;if(M.ph!='fight'&&!M.free||F.dn){I.bl=0;b.plan=[];b.df=null;return}if(F.cl||O.dn){I.bl=0;return}
 const tired=F.s<28,hurt=F.stun>0,A=O.act;for(const k in b.mem)b.mem[k]*=1-dt*.09;
 // a punch is coming. Seen it before?
 if(A&&A.id!=b.seen&&!A.done){b.seen=A.id;const P=BX_P[A.p],k=A.p+(A.body?'b':''),m=b.mem[k]||0;b.mem[k]=Math.min(1,m+.17);const p=clamp((A.p=='jab'?.02:.1)+.4*sk+.28*bxStat(F,'def')+.42*m-(tired?.12:0)-(hurt?.28:0)-(F.act&&!F.act.done?.55:0)-(O.cnt>0?.2:0),0,.86);
  if(d<P.r*O.k+.42&&bxR()<p){let w='bl';const ev=bxR()<S.ev*(.35+.65*sk);if(A.body)w=ev&&bxR()<.5?'back':'lo';else if(P.t=='str')w=ev?bxPk(['sl','sr','lb','dk']):'bl';else if(P.t=='hook')w=ev?bxPk(['dk','lb']):'bl';else w=ev?bxPk(['sl','sr','lb']):'bl';b.df={t:Math.max(.03,A.hit-A.t-(w.length==2&&w!='bl'&&w!='lo'?.12:.1)-bxR()*.07),w}}}
 if(b.df&&(b.df.t-=dt)<=0){const w=b.df.w;b.df=null;if(w=='bl'||w=='lo'){b.bh=.3+bxR()*.35;b.lo=w=='lo'?1:0}else if(w=='back'){b.bk=.3}else bxEvade(M,F,w);b.plan=[]}
 if(b.bh>0){b.bh-=dt;I.bl=1;I.lo=b.lo}else{I.bl=0}
 // made them miss: now's the time
 if(F.cnt>0&&!b.cq){b.cq=1;if(bxR()<.28+.62*sk){b.plan=bxPk(['c h','c','H','h c','U','cb h']).split(' ');b.pt=.9;b.bh=0}}else if(F.cnt<=0)b.cq=0;
 // choose something to throw
 b.at-=dt*(O.stun>0?2.6:1);b.sg-=dt;b.ct-=dt;if(!b.plan.length&&b.at<=0&&!hurt&&b.bh<=0){const g=S.gap,sl=tired?1.9:1;b.at=bxLp(g[0],g[1],bxR())*sl*(1.5-.62*sk);
  if(F.sig&&b.sg<=0&&F.s>36&&d<1.75){b.sg=(b.sgap||13)*(.8+bxR()*.6);b.plan=[F.sig];b.ps=1;b.pt=1.3}else{b.plan=(O.stun>0?bxPk(['c h','h H','c h H','hb h c','U h']):bxPk(S.c)).split(' ');if(tired)b.plan.length=Math.min(b.plan.length,1);else if(bxR()<sk*.35)b.plan.push(bxPk(['h','cb','c','u']));b.ps=0;b.pt=1.1}}
 let want=S.d+(tired?.32:0)+(hurt?.6:0);if(O.stun>0&&!hurt)want=1;
 if(b.plan.length){const c=bxCode(b.plan[0]),P=BX_P[c.p],r=P.r*F.k;want=Math.min(want,r*.88);b.pt-=dt;if(b.pt<=0)b.plan=[];else if(d<r+.2){if(!F.q.length&&bxNow(F,{p:c.p})){if(b.ps){bxThrow(M,F,{p:c.p,body:c.body,o:{sig:1}});b.plan=[];b.ps=0}else{bxThrow(M,F,{p:c.p,body:c.body,o:{flat:bxR()>.25}});b.plan.shift();b.pt=.9;if(!b.plan.length&&bxR()<.4+.4*sk)b.fd=.45}}}}
 if(b.fd>0){b.fd-=dt;want+=.3}if(b.bk>0){b.bk-=dt;I.mx=-1}
 // feet
 if(b.ct<=0){b.ct=1.2+bxR()*2.6;b.cir*=bxR()<.55?-1:1}const rx=F.x,rz=F.z,rr=Math.max(Math.abs(rx),Math.abs(rz));if(!(b.bk>0))I.mx=clamp((d-want)*2.6,-1,1);if(Math.abs(d-want)<.08)I.mx=0;I.mz=b.cir*S.cir*(tired?.6:1);
 if(rr>2.15&&d<1.9){const c=Math.cos(F.a),s=Math.sin(F.a),side=-rx*-s+-rz*c;I.mz=side>=0?1:-1;b.cir=I.mz;if(I.mx<0)I.mx*=.3}
 if(hurt&&b.bh<=0){I.bl=1;I.lo=0;if(d<1.25&&F.ccd<=0&&bxR()<dt*(1+2.2*sk))bxClinch(M,F)}else if(tired&&d<1.1&&F.ccd<=0&&bxR()<dt*.25*sk)bxClinch(M,F);
 if(b.bh<=0&&!hurt&&!b.plan.length&&d<1.45&&sk>.25&&(b.gd=(b.gd||0)-dt)<=0){b.gd=.5+bxR()*.9;if(bxR()<.2+.25*sk){b.bh=.25+bxR()*.4;b.lo=bxR()<.25?1:0}}}
// ---------- who you fight ----------
// st: power, speed, chin, wind, defence. sk: how clever. sig: their big punch, and what it's called. weak: what hurts them more
const BX_L=(n,nick,rd,sty,so,k,st,sk,sig,sn,weak,lk,tip,pay,fw)=>({n,nick,rd,sty,so,k,st:{pow:st[0],spd:st[1],chin:st[2],car:st[3],def:st[4]},sk,sig,sn,weak,lk,tip,pay,fw});
const BX_LAD=[
 BX_L('Stan Pillowski','Soft Serve',3,'all',0,.98,[22,22,30,28,14],.02,'H','The Milkshake','hook',{skin:'#f2d0b1',hair:'#a16b2c',st:0,tr:'#f9a8d4',tm:'#ffffff',gl:'#f472b6',bt:'#ffffff',bd:0},'He drops his hands to admire his own jab. Hooks work.',.01,1),
 BX_L('Dizzy Delgado','Spin Cycle',3,'out',0,.97,[26,46,28,40,30],.14,'c','The Tilt-a-Whirl','body',{skin:'#c68863',hair:'#1f1a17',st:2,tr:'#22d3ee',tm:'#fde047',gl:'#22d3ee',bt:'#fde047',bd:0},'Runs all night. Cut off the ring and go to the body.',.015,1),
 BX_L('Tina Torres','Two Naps',3,'swarm',0,.95,[34,44,40,52,28],.24,'hb','Nap Time','upper',{skin:'#a86b4a',hair:'#2b2b2b',st:3,tr:'#a855f7',tm:'#fde047',gl:'#a855f7',bt:'#111827',tank:'#a855f7'},'Comes forward with her head down. Uppercuts were invented for this.',.02,1),
 BX_L('Reggie Rumble','Big',4,'slug',0,1.07,[62,28,58,36,24],.3,'H','The Garage Door','straight',{skin:'#6b3f26',hair:'#1f1a17',st:0,tr:'#dc2626',tm:'#fde047',gl:'#dc2626',bt:'#111827',bd:1},'When his right glove shines, get out of the way. Then hit him with everything.',.05,2),
 BX_L('Quincy Quill','The Professor',4,'count',0,1,[44,52,46,56,62],.45,'c','The Pop Quiz','body',{skin:'#e0ac85',hair:'#6b4423',st:1,tr:'#1e3a8a',tm:'#f8fafc',gl:'#1e3a8a',bt:'#f8fafc',bd:0},'He waits for you to miss. So don\'t throw the same thing twice.',.06,2),
 BX_L('Roxy Ruiz','Body Shop',4,'swarm',0,.96,[56,54,56,66,42],.5,'hb','The Invoice','straight',{skin:'#c68863',hair:'#b91c1c',st:3,tr:'#f97316',tm:'#111827',gl:'#f97316',bt:'#f97316',tank:'#111827'},'Everything goes to the ribs. Hold your guard low when she gets close, and jab her on the way in.',.08,2),
 BX_L('Lefty Lafayette','Wrong Way',5,'out',1,1.02,[54,64,50,64,58],.55,'c','The U-Turn','hook',{skin:'#4d2c1b',hair:'#1f1a17',st:0,tr:'#16a34a',tm:'#ffffff',gl:'#16a34a',bt:'#ffffff',bd:1},'Southpaw. Everything comes from the other side. Circle away from that left hand.',.1,2),
 BX_L('Ivory Stone','The Quarry',6,'slug',0,1.08,[74,44,82,60,44],.58,'U','The Dynamite','body',{skin:'#f2d0b1',hair:'#d9b25c',st:4,tr:'#e5e7eb',tm:'#111827',gl:'#e5e7eb',bt:'#e5e7eb',bd:2},'Head like a parking garage. Work the body until it stops working.',.2,3),
 BX_L('Kid Lightning','No Relation',6,'out',0,.96,[62,86,56,78,68],.68,'c','The Storm Warning','body',{skin:'#a86b4a',hair:'#1f1a17',st:2,tr:'#fde047',tm:'#1d4ed8',gl:'#fde047',bt:'#1d4ed8',bd:0},'Fastest hands you\'ll see. If you can see them. Block first, answer second.',.2,3),
 BX_L('Mama Thunder','Bedtime',8,'slug',0,1.04,[86,58,80,72,56],.72,'h','Lights Out','upper',{skin:'#6b3f26',hair:'#1f1a17',st:2,tr:'#7c3aed',tm:'#f472b6',gl:'#7c3aed',bt:'#f472b6',tank:'#7c3aed'},'One hook ends it. Duck under, come up with something of your own.',.28,3),
 BX_L('Gideon Gray','The Ghost',8,'count',1,1.01,[70,78,64,80,88],.8,'cb','The Haunting','hook',{skin:'#e0ac85',hair:'#d1d5db',st:1,tr:'#6b7280',tm:'#e5e7eb',gl:'#9ca3af',bt:'#374151',bd:2},'You will miss a lot. Mix it up, and feint with your feet.',.35,3),
 BX_L('Max Moreau','Midnight',10,'all',0,1.04,[84,80,82,86,80],.9,'U','Midnight','',{skin:'#8a5536',hair:'#1f1a17',st:0,tr:'#0b0f19',tm:'#d4a017',gl:'#d4a017',bt:'#0b0f19',bd:1},'The champion of the world. No tips. Good luck.',.75,6)];
const BX_BELT=[{k:'city',n:'City',i:3,c:'#dc2626'},{k:'nat',n:'National',i:7,c:'#1d4ed8'},{k:'world',n:'World',i:11,c:'#111827'}];
const bxTier=i=>i<4?0:i<8?1:2;
// once you're champion, somebody always wants the belt
const BX_N1=['Rocco','Benny','Duke','Marcus','Ollie','Jax','Cedric','Hugo','Omar','Vince','Theo','Silas','Bruno','Kofi','Andre'],BX_N2=['Hammond','Ironside','Bruiser','Castle','Knox','Barrett','Slade','Mercer','Stonewall','Graves','Boone','Vance','Rourke','Diaz','Okoro'],BX_N3=['The Tax Man','Sledge','Kid Concrete','The Landlord','Snack Break','Third Shift','The Dentist','Speed Bump','Loud Neighbor','Monday Morning','The Plumber','Overtime'];
function bxChal(seed){let s=(seed*2654435761+97)>>>0;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296},p=a=>a[Math.floor(r()*a.length)%a.length],q=()=>66+Math.round(r()*24),C=['#dc2626','#1d4ed8','#16a34a','#f97316','#a855f7','#0891b2','#e5e7eb','#111827'],c=p(C),sty=p(['all','out','swarm','slug','count']);
 return BX_L(p(BX_N1)+' '+p(BX_N2),p(BX_N3),8,sty,r()<.25?1:0,.95+r()*.13,[q(),q(),q(),q(),q()],.68+r()*.2,p(['H','c','U','h']),p(['The Late Fee','Final Notice','The Doorbell','Speed Camera','The Fine Print']),p(['body','hook','upper','straight']),{skin:p(['#f2d0b1','#e0ac85','#c68863','#a86b4a','#8a5536','#6b3f26','#4d2c1b']),hair:p(['#1f1a17','#3b2414','#6b4423','#a16b2c','#2b2b2b']),st:p([0,1,2,4]),tr:c,tm:p(['#ffffff','#fde047','#111827']),gl:c,bt:p(['#ffffff','#111827',c]),bd:Math.floor(r()*3)},'A new challenger. Nobody has any film on them.',.25,2)}
// ---------- the drills ----------
// What to do is worked out here; the bag, the coach and the rope are drawn in box3d.js. sc: points. need: for one, two or three stars
const BX_D={bag:{n:'Heavy bag',ic:'🥊',T:60,st:'pow',sn:'Power',need:[45,95,150],d:'Throw the combination on the screen, in order. The bag doesn\'t hit back.'},mitt:{n:'Mitts',ic:'🧤',T:60,st:'def',sn:'Defence',need:[40,85,130],d:'Hit the mitt your coach shows you. When they swing, get out of the way.'},speed:{n:'Speed bag',ic:'🎯',T:45,st:'spd',sn:'Speed',need:[45,100,165],d:'Left, right, left, right, on the beat. It gets faster.'},rope:{n:'Jump rope',ic:'🪢',T:45,st:'car',sn:'Wind',need:[40,90,145],d:'Jump when the rope comes round. It also gets faster.'}};
const BX_BAGC=['j c','j j c','j c h','c h','h c','jb c','j cb','h H','u c','j u','c h c','j c h c','hb h','cb h','U h','j c hb h','j j c h','hb Hb u','c u c','j cb h H'];
function bxDrill(k){const D={k,t:0,T:BX_D[k].T,sc:0,str:0,best:0,ok:0,bad:0,ev:[],lv:0};if(k=='bag'){D.i=0;D.c=bxBagC(D)}if(k=='mitt'){D.cue=null;D.w=1}if(k=='speed'){D.per=.62;D.ph=0;D.hand=0;D.hit=0}if(k=='rope'){D.per=.92;D.ph=.3;D.trip=0;D.air=0}return D}
function bxBagC(D){const n=D.str<2?6:D.str<5?13:BX_BAGC.length;let c;do c=BX_BAGC[Math.floor(bxR()*n)];while(c==D.lc);D.lc=c;D.ct=0;return c.split(' ')}
// a punch, a dodge or a key. Returns 1 if it was the right one
function bxDrillHit(D,p,body,kind){const add=(n,m)=>{D.sc+=n;D.ok++;D.str++;D.best=Math.max(D.best,D.str);D.ev.push({k:'ok',n,m})},bad=m=>{D.bad++;D.str=0;D.ev.push({k:'bad',m})};if(D.t>=D.T)return 0;
 if(D.k=='bag'){const c=bxCode(D.c[D.i]);if(c.p==p&&c.body==(body?1:0)){D.i++;if(D.i>=D.c.length){const f=D.ct<1.1*D.c.length?1:0;D.sc+=D.c.length*2+(f?2:0);D.ok++;D.str++;D.best=Math.max(D.best,D.str);D.ev.push({k:'combo',n:D.c.length*2+(f?2:0),m:f?'FAST!':'GOOD'});D.c=bxBagC(D);D.i=0}else D.ev.push({k:'part'});return 1}D.i=0;bad('Again: from the top');D.ev.push({k:'reset'});return 0}
 if(D.k=='mitt'){const q=D.cue;if(!q||q.done)return 0;if(q.dodge){if(kind&&(q.dodge=='any'||q.dodge==kind)){return 1}return 0}if(kind)return 0;if(q.p==p&&q.body==(body?1:0)){q.done=1;const f=q.t<q.w*.5;add(f?4:3,f?'SNAP!':'Good');D.gap=.22;return 1}q.done=1;D.gap=.35;bad('Wrong hand, wrong day');return 0}
 return 0}
const BX_MIT=[['jab',0],['cross',0],['jab',0],['cross',0],['lhook',0],['lupper',0],['rhook',0],['rupper',0],['jab',1],['lhook',1],['cross',1]];
function bxDrillStep(D,dt,me){D.t+=dt;if(D.t>=D.T){if(!D.end){D.end=1;D.ev.push({k:'end'})}return}
 if(D.k=='bag'){D.ct+=dt}
 else if(D.k=='mitt'){D.lv=Math.min(1,D.t/45);const q=D.cue;if(q){q.t+=dt;if(q.dodge&&!q.done&&q.t>=q.w){q.done=1;const e=me&&me.ev,ok=e&&e.t<.44&&(q.dodge=='dk'?e.k=='dk'||e.k=='lb':1)||me&&me.bl&&me.blT<.4&&q.dodge=='any';D.gap=.4;if(ok){D.sc+=5;D.ok++;D.str++;D.best=Math.max(D.best,D.str);D.ev.push({k:'ok',n:5,m:'Slick!'})}else{D.str=0;D.bad++;D.ev.push({k:'bonk',m:'Bonk. Move your head!'})}}
   else if(!q.dodge&&!q.done&&q.t>=q.w){q.done=1;D.str=0;D.bad++;D.gap=.3;D.ev.push({k:'bad',m:'Too slow'})}
   if(q.done&&(D.gap-=dt)<=0)D.cue=null}
  else{const n=D.t<12?4:D.t<26?8:BX_MIT.length;if(D.t>8&&bxR()<.24){const h=bxR()<.6;D.cue={dodge:h?'dk':'any',t:0,w:bxLp(1.05,.72,D.lv),h:bxR()<.5?0:1}}else{const m=BX_MIT[Math.floor(bxR()*n)];D.cue={p:m[0],body:m[1],t:0,w:bxLp(1.65,.88,D.lv)}}}}
 else if(D.k=='speed'){const o=D.ph;D.ph+=dt/D.per;D.hit=Math.max(0,D.hit-dt*5);if(Math.floor(D.ph)>Math.floor(o)&&!D.got){D.str=0;D.bad++;D.ev.push({k:'late'});D.per=Math.min(.62,D.per+.03)}if(Math.floor(D.ph)>Math.floor(o))D.got=0}
 else if(D.k=='rope'){if(D.air>0)D.air-=dt;if(D.trip>0){D.trip-=dt;if(D.trip<=0){D.ph=.2}return}const o=D.ph;D.ph+=dt/D.per;if(Math.floor(D.ph)>Math.floor(o)){if(D.air>0){D.sc+=2+Math.min(3,Math.floor(D.str/12));D.str++;D.ok++;D.best=Math.max(D.best,D.str);D.per=Math.max(.42,D.per-.0085);D.ev.push({k:'hop'})}else{D.trip=1;D.bad++;D.str=0;D.per=Math.min(.92,D.per+.12);D.ev.push({k:'trip'})}}}}
// the speed bag: h is the hand, and the moment to hit is when ph is close to a whole number and a half
function bxSpeedTap(D,h){if(D.k!='speed'||D.t>=D.T)return 0;const u=D.ph%1,e=Math.abs(u-.5);if(D.got)return 0;if(h!=null&&D.hand!=h){D.ev.push({k:'bad',m:'Other hand'});D.str=0;return 0}if(e<.27){D.got=1;D.hand=1-D.hand;D.hit=1;const p=e<.11;D.sc+=p?2:1;D.str++;D.ok++;D.best=Math.max(D.best,D.str);D.per=Math.max(.24,D.per-(p?.0062:.003));D.ev.push({k:'tap',p,h:1-D.hand});return 1}D.str=0;D.bad++;D.ev.push({k:'bad',m:u<.5?'Early':'Late'});return 0}
function bxHop(D){if(D.k!='rope'||D.trip>0||D.air>0||D.t>=D.T)return 0;D.air=.3;return 1}
const bxStars=D=>BX_D[D.k].need.filter(n=>D.sc>=n).length;
