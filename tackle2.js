'use strict';
// Smarter CPU (football): defenders take pursuit angles to cut off the ball carrier, the CPU defense reads your
// formation (and re-reads it when you change it), and receivers come back for underthrown balls and hang on to the ones
// they get under. Smarter on higher difficulties; nothing here changes player ratings. Each part has its own switch.
{const add=[['Smarter CPU','angles','Pursuit angles','Defenders take an angle to cut off the ball carrier (where he is going, not where he is) instead of chasing straight at him. The smarter the CPU, the better its angles.'],
 ['Smarter CPU','dread','Defense reads your formation','The CPU picks its defense from how you line up (spread, trips, empty, heavy, shotgun) and the down and distance, and shifts when you change formation. Smarter on higher difficulties.'],
 ['On the field','comeback','Receivers come back to the ball','On an underthrown or off-target pass, receivers work back to where the ball comes down. A receiver who gets there in time and gets under it can catch it and rarely drops it.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
// where they show on the Game features page
const t2Cat=(id,k)=>{try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k}catch(e){}};
t2Cat('pass','comeback');

// ---------- pursuit angles ----------
// While a play runs, any defender who is chasing the ball carrier (his target is right on the carrier) is pointed at the
// spot where he can meet him instead: solve for when a man at his speed reaches the carrier's path. Close in, he goes
// straight at him to make the tackle. CPU defenders lead more on higher difficulties; your teammates lead like a pro.
const ANG={on:0,c:null};
const angCarrier=()=>{const b=P&&P.b;if(!b)return null;if(b.st=='carry')return b.c||null;if(b.st=='qb'){const q=P.off[0];return q&&Math.hypot(q.vx||0,q.vy||0)>2.5?q:null}return null};
function angPrep(dt){const c=angCarrier();ANG.c=c;if(!c)return;const k=Math.min(1,dt/.22);c.svx=(c.svx==null?c.vx||0:c.svx)+((c.vx||0)-(c.svx==null?c.vx||0:c.svx))*k;c.svy=(c.svy==null?c.vy||0:c.svy)+((c.vy||0)-(c.svy==null?c.vy||0:c.svy))*k}
const angMine=p=>{try{if(typeof autoMode=='function'&&autoMode())return false;if(CAR()&&typeof careerMe=='function'&&p===careerMe())return true;return G.poss!='U'&&typeof cd!='undefined'&&p===cd}catch(e){return false}};
function angAim(p,tx,ty,sp){const c=ANG.c;if(!c||p===c||p.s===c.s||p.eng||p.fall||p.gone||!(sp>0))return null;
 const vx=c.vx||0,vy=c.vy||0,v=Math.hypot(vx,vy),near=1.2+v*1.1,sx=c.svx==null?vx:c.svx,sy=c.svy==null?vy:c.svy,s=sp*.92,Dx=c.x-p.x,Dy=c.y-p.y,dc=Math.hypot(Dx,Dy);
 // smarter CPU = better angles; a good pursuit rating helps too (when player skills are on)
 let lf=p.t=='C'?.45+.55*IQ():.8;try{if(typeof DS2=='function'&&DS2()&&typeof fs=='function')lf*=clamp(.75+.25*fs(p,'pur')/85,.7,1.05)}catch(e){}
 const fw=P.off.includes(c)?G.dir:-G.dir,gl=fw>0?110:10;
 // kick coverage far from the returner stays in its lane but runs to where he'll be, not where he is
 if(P.kr&&Math.abs(tx-c.x)<.05&&dc>13&&!angMine(p)){let ax=c.x+sx*Math.min(1.6,dc/Math.max(1,s))*lf;if((ax-gl)*fw>0)ax=gl;return[ax,ty]}
 if((tx-c.x)*(tx-c.x)+(ty-c.y)*(ty-c.y)>near*near)return null;if(angMine(p))return null;
 // time to meet him on his path (largest useful look-ahead ~2.2 s)
 const a=sx*sx+sy*sy-s*s,bq=2*(Dx*sx+Dy*sy),cq=Dx*Dx+Dy*Dy;let t=null;
 if(Math.abs(a)<1e-6){if(bq<0)t=-cq/bq}else{const disc=bq*bq-4*a*cq;if(disc>=0){const r1=(-bq-Math.sqrt(disc))/(2*a),r2=(-bq+Math.sqrt(disc))/(2*a);t=[r1,r2].filter(x=>x>0).sort((x,y)=>x-y)[0]??null}}
 if(t==null)t=Math.min(1.2,dc/Math.max(1,s));t=Math.min(t,2.2)*lf;
 let ax=c.x+sx*t,ay=c.y+sy*t;
 // he can't run past the goal line he is heading for, or out of bounds
 if((ax-gl)*fw>0)ax=gl;ay=clamp(ay,1,52.3);
 // close in: go right at him
 const w=clamp((dc-2.2)/1.8,0,1),dx=c.x+sx*.12,dy=c.y+sy*.12;return[dx+(ax-dx)*w,dy+(ay-dy)*w]}
{const _st=step;step=function(dt){ANG.on=feat('angles')?1:0;try{if(ANG.on)angPrep(dt)}catch(e){ANG.on=0}try{return _st(dt)}finally{ANG.on=0;ANG.c=null}}}
{const _mv=mv;mv=function(p,tx,ty,sp,dt){if(ANG.on&&p&&G&&G.phase=='play'){try{const t=angAim(p,tx,ty,sp);if(t){tx=t[0];ty=t[1]}}catch(e){}}return _mv(p,tx,ty,sp,dt)}}

// ---------- the defense reads your formation ----------
// What the CPU sees: how many receivers are split wide (and to which side), how many backs, tight ends, and whether
// the QB is in the shotgun. From that and the situation it guesses run or pass and picks the defense that fits.
function fdRead(){const O=P.off,d=G.dir,L=P.L,f={w:0,wl:0,wr:0,b:0,te:0,gun:0,uc:0,deep:0};const q=O[0],qd=q?(L-q.sx)*d:4;f.gun=qd>4.5?1:0;f.uc=qd<2?1:0;
 for(let i=1;i<=5;i++){const p=O[i];if(!p)continue;const lat=p.sy-26.5,dep=(L-p.sx)*d;if(Math.abs(lat)>7.5){f.w++;if(lat<0)f.wl++;else f.wr++}else if(dep>2.2){f.b++;if(dep>=6.5)f.deep=1}else f.te++}
 f.trips=Math.max(f.wl,f.wr)>=3?1:0;f.empty=f.b==0?1:0;f.heavy=f.w<=1?1:0;f.sig=[f.w,f.wl,f.wr,f.b,f.te,f.gun,f.uc,f.deep].join('');return f}
function fdRunP(f){let r=f.heavy?.68:f.empty?.1:f.b>=2?.6:f.gun?.32:.45;if(f.uc)r+=.05;if(f.deep)r+=.08;if(f.trips)r-=.08;if(f.w>=4)r-=.12;
 if(G.ytg<=2)r+=.22;else if(G.down>=2&&G.ytg>=8)r-=.15;if(G.down>=3&&G.ytg>=6)r-=.2;
 const lead=G.sc[1]-G.sc[0];if(G.q>=4&&G.clk<=240){if(lead>0)r-=.15;else if(lead<0)r+=.1}
 const h=(G.otd||{})[typeof sitKey=='function'?sitKey():''];if(h){const n=h.r+h.p;if(n>=3)r=r*.6+h.r/n*.4}return clamp(r,.03,.92)}
// how good each stock call is against the run and the pass (0-1); calls not listed are judged from their tags
const FD_PRO={'Cover 2 Zone':[.45,.65],'Man Free':[.5,.6],'Blitz':[.75,.35],'Cover 3':[.65,.55],'All Out':[.85,.15],'Cover 1':[.6,.6],'Cover 4':[.35,.8],'Tampa 2':[.45,.75],
 'Fire Zone':[.55,.55],'Corner Blitz':[.7,.4],'Goal Line D':[.95,.1],'Prevent':[.1,.7],'Spy Man':[.5,.6],'Nickel Blitz':[.5,.5],'Cover 2 Man':[.35,.8],'Run Blitz':[.9,.25]};
function fdScore(n,f,rp,iq){const pl=DPRE[n];if(!pl)return-99;const tg=typeof defTags=='function'?defTags(n):[],has=t=>tg.includes(t);
 const pro=FD_PRO[n]||[has('Run stop')||has('Goal line')?.75:.5,has('Pass defense')?.7:has('Blitz')?.4:.5];
 const gl=((G.dir>0?110:10)-P.L)*G.dir,late=G.q>=4&&G.clk<=120,lead=G.sc[1]-G.sc[0],B=(o)=>o[n]||0;
 let s=4*(rp*pro[0]+(1-rp)*pro[1]);
 // what fits the formation
 if(f.heavy)s+=B({'Run Blitz':1,'Cover 3':.8,'Blitz':.6,'Corner Blitz':.4});
 else if(f.empty)s+=B({'Fire Zone':.9*iq,'Nickel Blitz':.8*iq,'Cover 1':.5,'Cover 2 Man':.6,'Cover 4':.4,'Run Blitz':-1,'Goal Line D':-3,'All Out':-.5});
 else if(f.trips)s+=B({'Cover 3':.8,'Cover 4':.6,'Fire Zone':.5,'Tampa 2':.3,'Man Free':-.5,'Cover 2 Man':-.2});
 else if(f.w>=3)s+=B({'Cover 2 Zone':.5,'Tampa 2':.5,'Cover 1':.4,'Cover 2 Man':.4,'Cover 3':.2});
 else s+=B({'Cover 3':.6,'Cover 1':.6,'Man Free':.5,'Cover 2 Zone':.3});
 // the situation
 if(G.down>=3&&G.ytg>=7)s+=B({'Cover 4':.6,'Cover 2 Man':.6,'Tampa 2':.5,'Spy Man':.3,'Fire Zone':.4,'Nickel Blitz':.4});
 if(G.ytg<=2)s+=B({'Run Blitz':.7,'All Out':.3})+(f.heavy?B({'Goal Line D':.4}):0);
 if(gl<=12)s+=B({'Cover 1':.5,'Cover 2 Man':.4,'Man Free':.4,'Cover 4':-.4});
 if(has('Goal line')||n=='Goal Line D')s+=(gl<=4||(G.ytg<=1&&f.heavy))&&!f.empty?1:-3;
 if(has('Prevent')||n=='Prevent')s+=late&&lead>0&&gl>25?2:-4;
 if((G.q==2||G.q>=4)&&G.clk<=120&&lead>=0)s+=B({'Tampa 2':.4,'Cover 2 Zone':.4});
 const burn=(G.dburn||{})[n]||0;s-=clamp(burn/20,-.5,2);return s}
function fdPick(){const iq=IQ(),f=fdRead(),rp=fdRunP(f),ban=G.ban||[],ns=Object.keys(DPRE).filter(n=>!ban.includes(n));if(!ns.length)return null;
 const sc=ns.map(n=>[n,fdScore(n,f,rp,iq)+(rnd()-.5)*(3.2-2.6*iq)]).sort((a,b)=>b[1]-a[1]);
 // mix it up between the best few so it can't be read
 const k=rnd()<.7?0:rnd()<.6?1:2;return(sc[k]||sc[0])[0]}
{const _cd=cpuDef;cpuDef=function(...a){try{if(feat('dread')&&G&&P&&P.off&&G.poss=='U'&&rnd()<.3+.65*IQ()){const n=fdPick();if(n&&DPRE[n])return n}}catch(e){console.error(e)}return _cd.apply(this,a)}}
function fdHint(){const D=P.def,L=P.L;P.hint=D.slice(4,7).filter(p=>Math.abs(p.x-L)<=2.5).length>=2?'linebackers crowding the line':Math.abs(D[7].x-L)<=3?'corners pressed up':Math.abs(D[9].x-L)>=15?'safeties sitting deep':'a standard look'}
// you changed formation before the snap: the defense may shift into a new call (a dumb CPU often doesn't)
function fdAdjust(){if(!feat('dread')||!G||!P||!P.dp||!P.off||G.poss!='U'||G.phase!='pre'||G.ch||P.fdBusy)return;const f=fdRead();if(P.fdSig==null){P.fdSig=f.sig;return}if(f.sig===P.fdSig)return;P.fdSig=f.sig;
 if(rnd()>.3+.65*IQ())return;const n=fdPick();if(!n||n===P.dpn||!DPRE[n])return;P.fdBusy=1;
 try{applyDef(n);const d=G.dir,L=P.L,k=Object.keys(DPRE);if(rnd()<.2+.45*IQ()){const lk=DPRE[k[rnd()*k.length|0]];lk.p.forEach((e,i)=>{const p=P.def[i];p.x=p.sx=L+d*e[0];p.y=p.sy=e[1]});matchFormation()}fdHint()}finally{P.fdBusy=0}
 G.msg=`The defense shifts to match your formation. It shows ${P.hint}.`;ui()}
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);try{if(P&&P.off&&G&&G.poss=='U')P.fdSig=fdRead().sig}catch(e){}return r}}
{const _ap=applyPlay;applyPlay=function(...a){const r=_ap.apply(this,a);try{fdAdjust()}catch(e){console.error(e)}return r}}
if(typeof fForm=='function'){const _ff=fForm;fForm=function(...a){const r=_ff.apply(this,a);try{fdAdjust()}catch(e){console.error(e)}return r}}
{const _sn=snap;snap=function(...a){if(P)P.fdBusy=1;try{return _sn.apply(this,a)}finally{if(P)P.fdBusy=0}}}

// ---------- receivers come back to the ball ----------
// While a pass is in the air: if nobody was picked to go get it, the receiver who can get there in time goes; the
// receiver who reaches the spot turns to face the ball; time spent waiting under it is counted. A receiver who got
// under it can catch an off-target ball, and with nobody right on him he hangs on to it.
{const _ta=throwAt;throwAt=function(...a){const r=_ta.apply(this,a);try{if(P&&P.b&&P.b.st=='air'){P.b.uT=0;P.b.cbPick=0}}catch(e){}return r}}
function cbTick(dt){const b=P&&P.b;if(!b||b.st!='air'||!feat('comeback')||G.phase!='play')return;const l={x:b.tx,y:b.ty},left=b.T-b.t;
 if(!b.tgt&&!b.cbPick&&b.t>=.1){b.cbPick=1;let best=null,bt=1e9;P.off.forEach((r,i)=>{if(i==0||r.eng||r.fall||(i>5&&!(r.route&&r.route.length)))return;const tt=dist(r,l)/Math.max(1,r.spd);if(tt<=left+.3&&tt<bt){bt=tt;best=r}});if(best)b.tgt=best}
 const r=b.tgt;if(!r||r.fall)return;const rd=dist(r,l);
 if(rd<1){b.uT=(b.uT||0)+dt;if(left>.08&&typeof face=='function')face(r,Math.atan2(b.sy-r.y,b.sx-r.x),7,dt)}}
{const _st=step;step=function(dt){const r=_st(dt);try{cbTick(dt)}catch(e){console.error(e)}return r}}
{const _rs=resolve;resolve=function(...a){const b=P&&P.b,sv=[];
 try{const r=b&&b.tgt;if(feat('comeback')&&b&&b.st=='air'&&r&&!r.fall&&(b.uT||0)>=.12){const l={x:b.tx,y:b.ty};
   if(dist(r,l)<1.3){if(b.mis&&b.mis.bad){b.mis.bad=false;b.mis.cb=1}
    // nobody right on him: the closest defenders (2 to 3.2 yards away) are no threat to the catch
    P.def.forEach(p=>{const q=dist(p,l);if(q>=2&&q<3.25&&!p.eng){sv.push([p,p.x,p.y]);const k=q||1;p.x=l.x+(p.x-l.x)/k*3.3;p.y=l.y+(p.y-l.y)/k*3.3}})}}}catch(e){console.error(e)}
 try{return _rs.apply(this,a)}finally{sv.forEach(([p,x,y])=>{p.x=x;p.y=y})}}}
