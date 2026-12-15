'use strict';
// Street pickup games where each crew really plays its own way (and stays inside the lines), plus a top-down pickup
// football game for the Neighborhood in Hardwood Lab and Pitch Lab (the football game plays pickup football on the
// real field, see sfb2.js).
// Basketball (2 on 2):
//  - Rec Center Crew: motion offense. They move the ball, cut to the rim when you ball-watch and run give-and-gos.
//    On defense they help in the paint.
//  - Blacktop Kings: isolation. The ball handler sizes you up, crosses you over and attacks; his teammate clears out to
//    the corner. On defense they pressure the ball and gamble for steals.
//  - Streetball Legends: pick and roll. The big sets a screen on your man and rolls to the rim; the guard hits the roller
//    or pulls up. On defense they switch screens and contest everything.
// Soccer (3 on 3 in the cage):
//  - Sunday League: direct. Long balls forward and shots from anywhere.
//  - Cage Masters: they use the walls: one-twos off the boards and dribblers who take you on.
//  - Semi-Pro Old Boys: possession. Short passes until someone is open, and they press you high as a pair.
// Football (3 on 3, top-down, in Hardwood Lab and Pitch Lab):
//  - Oak Ave Kids: quick, short passes. Park Regulars: a scrambling QB. Old College Guys: deep shots and a safety
//    who plays deep.
// This file wraps bkAI, scAI, smStart and hdStreet from smini.js and street.js and leaves the originals alone. Load it
// after smini.js (and after npcev.js in the football game).
const SM2STY={hoops:['motion','iso','pnr'],soc:['direct','walls','poss'],fb:['quick','scramble','deep']};
const SM2TXT={motion:'Motion offense: ball movement, cuts and give-and-gos. They help in the paint.',iso:'Isolation: their best player takes you one on one. They gamble for steals.',
 pnr:'Pick and roll: screens for the ball handler, the big rolls to the rim. They switch on defense.',direct:'Direct: long balls forward and shots from anywhere.',
 walls:'Off the walls: one-twos off the boards and dribblers who take you on.',poss:'Possession: short passes until someone is open, and a high press.',
 quick:'Quick game: short, fast passes.',scramble:'Their QB scrambles when nobody is open.',deep:'Deep shots, and a safety who plays deep.'};
const sm2Sty=()=>SM&&SM.c?(SM2STY[SM.s]||[])[SM.c.i]||null:null;
// how each crew plays, on the crew list
{const _hs=hdStreet;hdStreet=function(z,note,...a){const r=_hs.call(this,z,note,...a);try{const s=sgSport(z),pb=$('hdpan')&&$('hdpan').querySelector('.hdpb');if(s&&pb&&SM2STY[s]&&feat('street'))pb.insertAdjacentHTML('beforeend',`<h3>How they play</h3>${SG[s].crews.map((c,i)=>`<p class="small"><b>${esc(c[0])}</b>: ${SM2TXT[SM2STY[s][i]]}</p>`).join('')}`)}catch(e){console.error(e)}return r}}
// =================== BASKETBALL ===================
{const _bk=bkAI;bkAI=function(q,dt,...a){const S=SM,sty=sm2Sty();if(!sty||q.team!==1||!S||S.s!='hoops')return _bk.call(this,q,dt,...a);try{if(sm2Bk(q,dt,sty))return}catch(e){console.error(e)}return _bk.call(this,q,dt,...a)}}
function sm2Bk(q,dt,sty){const S=SM,b=S.ball,H=S.hoop,off=S.off===1,mate=S.pl.find(x=>x.team==1&&x!==q),hd=b.m=='hold'?b.h:null,iq=smIQ();
 const nearD=o=>S.pl.filter(x=>x.team!=o.team).reduce((a,x)=>smD(x,o)<smD(a,o)?x:a),dH=o=>Math.hypot(o.x-H.x,o.y-H.y);
 if(b.m!='hold'&&b.m!='pass')return false;
 if(off){
  if(hd===q){q.dt-=dt;const g=nearD(q),gap=smD(g,q),d=dH(q);
   if(sty=='iso'){q.iso=q.iso||{ph:'size',t:.8+rnd()*.8};const I=q.iso;I.t-=dt;
    if(I.ph=='size'){smGo(q,250+Math.sin(S.t*3)*50,320,q.sp*.4,dt);if(I.t<=0){I.ph='go';if(gap<48&&rnd()<clamp(.38+(q.r-g.r)/150,.15,.7)){g.stun=.55;smMsg(g.me?'Crossed up!':'He crosses up your teammate!')}}return true}
    if(d<70||S.sclk>9){q.iso=null;bkShoot(q,clamp(.6+.35*rnd(),0,1));return true}
    if(gap<16&&d<BK_ARC+20&&rnd()<dt*2.5){q.iso=null;bkShoot(q,clamp(.45+.4*rnd(),0,1));return true}
    smGo(q,H.x+(q.x<H.x?-14:14),H.y+30,q.sp,dt);return true}
   if(sty=='pnr'){const scr=mate,rollOpen=scr.roll>0&&smD(nearD(scr),scr)>38&&dH(scr)<150;
    if(rollOpen&&rnd()<dt*4*(.5+iq)){scr.roll=0;bkPass(q,scr);return true}
    if(S.screened>0&&gap>44&&d<BK_ARC+15&&rnd()<dt*3){bkShoot(q,clamp(.55+.4*rnd(),0,1));return true}
    if(S.screened>0){smGo(q,H.x+(q.x<H.x?-30:30),H.y+60,q.sp,dt);if(d<75){bkShoot(q,clamp(.6+.3*rnd(),0,1))}return true}
    if(S.sclk>10){bkShoot(q,clamp(.4+.4*rnd(),0,1));return true}
    smGo(q,250+(scr.x<250?40:-40),330,q.sp*.5,dt);return true}
   if(sty=='motion'){if(q.dt<=0){q.dt=.5+rnd()*.4;const mo=smD(nearD(mate),mate);
     if(d<75||(gap>55&&d<BK_ARC&&rnd()<.5)){bkShoot(q,clamp(.55+.4*rnd(),0,1));return true}
     if(mo>36&&S.sclk>.8){bkPass(q,mate);q.cut=1.3;return true}
     if(S.sclk>9){bkShoot(q,clamp(.45+.4*rnd(),0,1));return true}}
    return false}}
  // without the ball
  if(hd&&hd.team==1&&hd!==q){
   if(sty=='iso'){smGo(q,hd.x<250?440:60,390,q.sp*.8,dt);return true}
   if(sty=='pnr'){const g=nearD(hd);if(!(q.roll>0)&&!(S.screened>0)){const tx=g.x+(g.x<hd.x?-6:6),ty=g.y+12;smGo(q,tx,ty,q.sp,dt);
     if(smD(q,g)<22&&S.sclk>1){g.stun=.6;S.screened=1.6;q.roll=1.8;smMsg(g.me?'Screen! You\'re stuck on the pick.':'Pick and roll!')}return true}
    if(q.roll>0){q.roll-=dt;smGo(q,H.x+(q.x<H.x?-20:20),H.y+50,q.sp,dt);return true}return false}
   if(sty=='motion'){if(q.cut>0){q.cut-=dt;smGo(q,H.x,H.y+40,q.sp,dt);return true}const g=nearD(q);if(smD(g,q)>48&&rnd()<dt*.8){q.cut=1.1;return true}return false}}
  return false}
 // defense
 const m=q.guard;if(!m)return false;
 if(sty=='iso'&&hd===m){const dx=H.x-m.x,dy=H.y-m.y,dm=Math.hypot(dx,dy)||1;smGo(q,m.x+dx/dm*20,m.y+dy/dm*20,q.sp*(.9+.1*iq),dt);
  if(smD(q,m)<24&&q.stun<=0&&rnd()<dt*.9*iq&&rnd()<clamp(.14+(q.r-m.r)/250,.05,.32)){smMsg('Stolen!');bkGive(q)}return true}
 if(sty=='motion'&&hd&&hd!==m&&dH(hd)<150){smGo(q,(hd.x+H.x)/2,(hd.y+H.y)/2+20,q.sp*.95,dt);return true}
 if(sty=='pnr'&&hd&&S.screened>0){const other=S.pl.find(x=>x.team==1&&x!==q);if(q.stun>0&&other&&other.guard!==hd){const t=q.guard;q.guard=other.guard;other.guard=t;smMsg('They switch the screen.')}}
 return false}
{const _bs=bkStep;bkStep=function(dt,...a){if(SM&&SM.screened>0)SM.screened-=dt;return _bs.call(this,dt,...a)}}
// =================== SOCCER ===================
{const _sc=scAI;scAI=function(q,dt,...a){const S=SM,sty=sm2Sty();if(!sty||q.team!==1||q.gk||!S||S.s!='soc')return _sc.call(this,q,dt,...a);try{if(sm2Sc(q,dt,sty))return}catch(e){console.error(e)}return _sc.call(this,q,dt,...a)}}
function sm2Sc(q,dt,sty){const S=SM,B=S.ball,own=S.own,gx=scGoalX(1),mate=S.pl.find(x=>x.team==1&&x!==q&&!x.gk),iq=smIQ(),D=S.pl.filter(x=>x.team==0&&!x.gk),nd=D.reduce((a,x)=>smD(x,q)<smD(a,q)?x:a),gap=smD(nd,q),gd=Math.abs(gx-q.x);
 if(own===q){if(q.dt>0){q.dt-=dt;return false}
  if(sty=='direct'){if(gd<420&&rnd()<.5){q.dt=.3;const gk=S.pl.find(x=>x.team==0&&x.gk);scShoot(q,.75+rnd()*.25,gk&&gk.y<210?SC_GB-16:SC_GT+16);smMsg('From way out!');return true}
   if(mate&&mate.x<q.x-60&&rnd()<.6){q.dt=.4;scPass(q,mate);return true}return false}
  if(sty=='walls'){if(gap<44&&rnd()<.55){q.dt=.5;const wy=q.y<210?6:S.H-6,tx=q.x-90,dx=tx-q.x,dy=wy-q.y,m=Math.hypot(dx,dy)||1;B.vx=dx/m*430;B.vy=dy/m*430;S.own=null;S.lastT=1;S.lastK=q;q.nk=.25;S.shot=0;
     q.dash=.3;q.dx=-q.sp*.8;q.dy=0;smMsg(nd.me?'Off the wall and round you!':'One-two off the wall!');return true}
   if(gap<30&&rnd()<clamp(.4+(q.r-nd.r)/150,.15,.7)){q.dt=.6;nd.stun=.5;const a=q.f+(rnd()<.5?-1:1)*Math.PI/2;q.dash=.2;q.dx=Math.cos(a)*q.sp*1.3;q.dy=Math.sin(a)*q.sp*1.3;smMsg(nd.me?'He skins you!':'Nutmeg!');return true}return false}
  if(sty=='poss'){const mo=mate?Math.min(...D.map(x=>smD(x,mate))):0;if(gd<170&&gap>30){q.dt=.3;scShoot(q,.6+rnd()*.3,rnd()<.5?SC_GT+14:SC_GB-14);return true}
   if(mate&&mo>45&&gap<70&&rnd()<.7){q.dt=.6;scPass(q,mate);mate.giveGo=1.2;q.run=1.1;return true}return false}}
 // without the ball
 if(own&&own.team==1){if(q.run>0){q.run-=dt;smGo(q,clamp(gx+120,60,640),clamp(q.y<210?160:260,40,380),q.sp*.95,dt);return true}return false}
 if(own&&own.team==0&&sty=='poss'){const near=[q,mate].filter(Boolean).reduce((a,x)=>smD(x,own)<smD(a,own)?x:a);if(near!==q){const m0=S.pl.find(x=>x.team==0&&!x.gk&&x!==own);if(m0){smGo(q,(own.x+m0.x)/2,(own.y+m0.y)/2,q.sp*.9,dt);return true}}}
 return false}
// =================== FOOTBALL (top-down, for the basketball and soccer Neighborhoods) ===================
const FBM={W:700,H:360,start:200,goal:640,fd:420,cnt:3,y0:26,y1:334};
const FBR={slant:[[30,0],[150,60]],go:[[300,0]],out:[[60,0],[110,-80]],curl:[[120,0],[95,14]],post:[[95,0],[230,70]],in:[[80,0],[120,70]],hitch:[[55,0],[45,0]],corner:[[90,0],[200,-70]]};
const FBSET={quick:['slant','hitch','in','curl','out'],scramble:['slant','curl','post','out','go','in'],deep:['go','post','corner','curl','go']};
{const _ss=smStart;smStart=function(s,c,...a){if(s!='fb')return _ss.call(this,s,c,...a);if(!HD)return;HD.pan='mini';for(const k in HDK)HDK[k]=0;const el=document.createElement('div');el.id='smw';
  el.innerHTML='<canvas id="smc"></canvas><div id="smhud"></div><div id="smmsg"></div><div id="smkeys"></div>';$('hood').appendChild(el);
  const p=meRow(),sk=p.sk||{spd:60,str:60,awr:60,skl:60},tc=teamCol(0)||['#2563eb','#1e3a8a'];
  SM={s,c,on:1,cv:$('smc'),t:0,last:0,sc:[0,0],msgT:0,me0:{sp:sk.spd,r:Math.round((sk.awr+sk.skl)/2),col:tc[0],col2:tc[1]||'#fff'},st8:{}};
  smResize();fbmInit();$('smkeys').textContent=SGKEYS.fb;requestAnimationFrame(smFrame)}}
function fbmInit(){const S=SM,c=S.c,m=S.me0,mk=(team,r,sp,o)=>smP(Object.assign({team,r,sp:smSpd(sp)*.95,col:team?'#9ca3af':m.col,col2:team?'#111827':m.col2},o||{}));
 S.W=FBM.W;S.H=FBM.H;S.pl=[mk(0,m.r,m.sp,{me:1}),mk(0,c.r+(rnd()-.5)*6,c.r),mk(0,c.r+(rnd()-.5)*6,c.r),mk(1,c.r+(rnd()-.5)*6,c.r),mk(1,c.r+(rnd()-.5)*6,c.r),mk(1,c.r+(rnd()-.5)*6,c.r)];
 S.you=S.pl[0];S.me=S.pl[0];S.poss=0;S.np=0;S.N=8;S.st8={td:0,int:0,sk:0};S.step=fbmStep;S.draw=fbmDraw;S.key=fbmKey;
 S.lines=()=>[S.st8.td?`Your touchdowns: ${S.st8.td}.`:'',S.st8.int?`Interceptions: ${S.st8.int}.`:'',S.st8.sk?`Sacks: ${S.st8.sk}.`:''].filter(Boolean);fbmPoss(0);smMsg('Your ball. 1 or 2 throws to a receiver, E to the open one.')}
function fbmPoss(team){const S=SM;S.poss=team;S.los=FBM.start;S.down=1;S.fd=FBM.fd;fbmSnap()}
function fbmRoute(n,L,y0,s){return(FBR[n]||FBR.go).map(([a,b])=>[Math.min(FBM.goal+20,L+a),clamp(y0+b*s,FBM.y0+10,FBM.y1-10)])}
function fbmSnap(){const S=SM,L=S.los,o=S.pl.filter(q=>q.team==S.poss),d=S.pl.filter(q=>q.team!=S.poss),sty=sm2Sty()||'scramble',set=S.poss==1?FBSET[sty]:FBSET.scramble;
 S.qb=S.poss==0?S.you:o[0];const wr=o.filter(q=>q!==S.qb);S.wr=wr;S.rush=S.poss==0?d[0]:S.pl.filter(q=>q.team==0&&q!==S.you)[1];S.cov=d.filter(q=>q!==S.rush);
 if(S.poss==1){S.cov=[S.you,S.pl.filter(q=>q.team==0&&q!==S.you)[0]]}
 const Y=[S.H*.27,S.H*.73];Object.assign(S.qb,{x:L-40,y:S.H/2,vx:0,vy:0,f:0});wr.forEach((w,i)=>{Object.assign(w,{x:L-6,y:Y[i],vx:0,vy:0,f:0,ri:0});w.route=fbmRoute(set[(rnd()*set.length)|0],L,Y[i],i?-1:1)});
 S.cov.forEach((c,i)=>{const w=wr[i];Object.assign(c,{x:L+36,y:w.y+(i?-10:10),vx:0,vy:0,f:Math.PI})});Object.assign(S.rush,{x:L+22,y:S.H/2,vx:0,vy:0,f:Math.PI});
 S.deep=S.poss==0&&sty=='deep'?S.cov[1]:null;
 S.pl.forEach(q=>{q.stun=0;q.dash=0;q.tk=0;q.dive=0});S.b={m:'qb',h:S.qb,x:S.qb.x,y:S.qb.y};S.ph='pre';S.pt=1.1;S.pt0=0;S.tt=sty=='quick'?1.1+rnd()*.8:sty=='deep'?2.1+rnd()*1:1.5+rnd()*1.2;
 if(S.poss==0)S.me=S.you;else S.me=S.cov[0]}
function fbmOpen(w){return Math.min(...SM.pl.filter(x=>x.team!=w.team).map(x=>smD(x,w)))}
function fbmThrow(qb,w){const S=SM,dd=smD(qb,w),T=Math.max(.25,dd/520),tx=clamp(w.x+w.vx*T,qb.x+10,FBM.goal+16),ty=clamp(w.y+w.vy*T,FBM.y0+6,FBM.y1-6);S.b={m:'air',sx:qb.x,sy:qb.y,tx,ty,t:0,T:Math.max(.25,Math.hypot(tx-qb.x,ty-qb.y)/520),x:qb.x,y:qb.y,tgt:w,thr:qb}}
function fbmEnd(res,x){const S=SM,u=S.poss==0;let msg='',turn=0;if(S.ph=='dead')return;S.ph='dead';S.pt=1.3;
 if(res=='td'){S.sc[S.poss]++;turn=1;msg=u?'TOUCHDOWN!':'They scored.';if(u&&S.b.h===S.you)S.st8.td++}
 else if(res=='int'){turn=1;msg=u?'Intercepted!':'INTERCEPTION! Your ball.';if(!u)S.st8.int++}
 else{if(x!=null)S.los=clamp(x,FBM.start-60,FBM.goal-10);msg={inc:'Incomplete.',tackle:'Tackled.',out:'Out of bounds.',sack:u?'Sacked!':'SACK!',time:'Play over.'}[res]||'';if(res=='sack'&&!u)S.st8.sk++;
  if(S.los>=S.fd){S.fd=FBM.goal;S.down=1;msg+=' First down!'}else if(++S.down>4){turn=1;msg+=u?' Turnover on downs.':' Stopped on downs!'}}
 smMsg(msg);
 if(turn){S.np++;const uRem=S.N/2-Math.ceil(S.np/2),cRem=S.N/2-Math.floor(S.np/2);if(S.sc[0]>S.sc[1]+cRem||S.sc[1]>S.sc[0]+uRem)S.over2=1;else if(S.np>=S.N){if(S.sc[0]==S.sc[1]&&S.N<12){S.N+=2;smMsg(msg+' Tied: one more each!')}else S.over2=1}S.next=S.poss?0:1}else S.next=null}
function fbmKey(k){const S=SM;if(S.ph!='live')return;const b=S.b,me=S.me;
 if(S.poss==0){if(b.m=='qb'&&b.h===S.you&&S.you.x<=S.los){if(k=='1'||k=='2'){fbmThrow(S.you,S.wr[+k-1]);return}if(k=='e'){const w=S.wr.slice().sort((a,c)=>fbmOpen(c)-fbmOpen(a))[0];fbmThrow(S.you,w);return}}
  if(b.m=='carry'&&b.h===me&&(k=='arrowleft'||k=='arrowright'||k=='arrowup'||k=='arrowdown')&&!(me.dash>0)){const s=k=='arrowleft'||k=='arrowup'?-1:1;me.dash=.2;me.dx=0;me.dy=s*me.sp*1.5;
   const nd=S.pl.filter(x=>x.team==1).reduce((a,x)=>smD(x,me)<smD(a,me)?x:a);if(smD(nd,me)<40&&rnd()<clamp(.4+(me.r-nd.r)/150,.15,.7)){nd.stun=.6;smMsg('Juked him!')}}return}
 if(k=='e'&&!(me.dive>0)){me.dive=.3;me.dash=.25;const t=b.m=='air'?{x:b.tx,y:b.ty}:b.h||me,dx=t.x-me.x,dy=t.y-me.y,d=Math.hypot(dx,dy)||1;me.dx=dx/d*me.sp*.8;me.dy=dy/d*me.sp*.8;S.diveT=S.t}}
function fbmStep(dt){const S=SM,b=S.b,u=S.poss==0,iq=smIQ();S.hud=`${['','1st','2nd','3rd','4th'][S.down]} & ${S.fd>=FBM.goal?'goal':Math.round((S.fd-S.los)/11)} · possession ${Math.min(S.N/2,Math.floor(S.np/2)+1)} of ${S.N/2} · ${u?'your ball':'their ball'}`;
 if(S.ph=='pre'){S.pt-=dt;S.pl.forEach(q=>{q.vx=q.vy=0});if(S.pt<=0){S.ph='live';S.pt0=0}return}
 if(S.ph=='dead'){S.pt-=dt;S.pl.forEach(q=>{q.vx*=.9;q.vy*=.9});smMove(S,dt,11);if(S.pt<=0){if(S.over2){S.over=1;return setTimeout(()=>smEnd(0),50)}if(S.next!=null)fbmPoss(S.next);else fbmSnap()}return}
 S.pt0+=dt;const me=S.me,[ix,iy]=smInput();me.vx=ix*me.sp;me.vy=iy*me.sp;if(ix||iy)me.f=Math.atan2(iy,ix);
 ['dive','tk'].forEach(k=>S.pl.forEach(q=>{if(q[k]>0)q[k]-=dt}));
 const chase=(q,t,k)=>{const lt=Math.min(.5,smD(q,t)/(q.sp*2));smGo(q,t.x+(t.vx||0)*lt,t.y+(t.vy||0)*lt,q.sp*(k||.9),dt)};
 // receivers: routes, then keep running inside the lines
 if(b.m!='carry')S.wr.forEach(w=>{if(w===me)return;if(b.m=='air'&&b.tgt===w)return smGo(w,b.tx,b.ty,w.sp*.95,dt);if(w.ri<w.route.length){const t=w.route[w.ri];smGo(w,t[0],t[1],w.sp*.92,dt);if(Math.hypot(t[0]-w.x,t[1]-w.y)<8)w.ri++}else smGo(w,Math.min(FBM.goal+10,w.x+30),clamp(w.y,FBM.y0+12,FBM.y1-12),w.sp*.7,dt)});
 // coverage (one plays deep against the Old College Guys)
 S.cov.forEach((c,i)=>{if(c===me)return;const w=S.wr[i];if(b.m=='carry')return chase(c,b.h);if(b.m=='air')return smGo(c,b.tx,b.ty,c.sp*.9,dt);
  if(c===S.deep)return smGo(c,Math.max(S.los+150,w.x+40),clamp((S.wr[0].y+S.wr[1].y)/2,FBM.y0+20,FBM.y1-20),c.sp*.8,dt);
  smGo(c,w.x+w.vx*.25+14,w.y+w.vy*.25,c.sp*clamp(.82+(c.r-60)/250,.7,.97),dt)});
 // the rusher counts to 3
 const R0=S.rush;if(R0!==me){if(b.m=='qb')S.pt0>FBM.cnt?chase(R0,b.h,.9):smGo(R0,R0.x,R0.y,0,dt);else if(b.m=='carry')chase(R0,b.h);else smGo(R0,R0.x,R0.y,0,dt)}
 // the QB
 if(b.m=='qb'){const q=b.h;if(q!==me){q.vx=q.vy=0;const sty=sm2Sty();const open=S.wr.map(w=>fbmOpen(w)),best=open[0]>open[1]?0:1;
   if(sty=='scramble'&&S.pt0>S.tt-.4&&Math.max(...open)<26&&!q.scr){q.scr=1;S.b={m:'carry',h:q,x:q.x,y:q.y};smMsg('The QB scrambles!')}
   else if(S.pt0>=S.tt||(S.pt0>FBM.cnt&&smD(R0,q)<44)){fbmThrow(q,rnd()<.35+.55*iq?S.wr[best]:S.wr[(rnd()*2)|0])}}
  if(S.pt0>FBM.cnt&&smD(R0,q)<14){return fbmEnd('sack',q.x)}
  if(q===S.you&&q.x>S.los+4){S.b={m:'carry',h:q,x:q.x,y:q.y};smMsg('QB keeper!')}}
 else if(b.m=='air'){b.t+=dt;const k=Math.min(1,b.t/b.T);b.x=b.sx+(b.tx-b.sx)*k;b.y=b.sy+(b.ty-b.sy)*k;if(k>=1){const l={x:b.tx,y:b.ty};
   const D=S.pl.filter(x=>x.team!=S.poss),nd=D.reduce((a,x)=>smD(x,l)<smD(a,l)?x:a),dd=smD(nd,l),dive=nd===S.me&&S.t-(S.diveT||-9)<.5;
   if(dd<(dive?26:16)&&rnd()<(dive?.42:clamp(.16+(nd.r-60)/250,.06,.3))){b.m='dead';return fbmEnd('int')}
   if(dive&&dd<30&&rnd()<.6){b.m='dead';smMsg('Swatted!');return fbmEnd('inc')}
   const w=b.tgt,rd=smD(w,l);if(rd<26&&rnd()<clamp(.86-clamp(1-dd/40,0,1)*.5+(w.r-60)/200,.15,.96)){S.b={m:'carry',h:w,x:w.x,y:w.y};if(u)S.me=w;smMsg(u?'Caught! Run (arrows to juke).':'Caught. Bring him down!');w.route=[]}
   else{b.m='dead';return fbmEnd('inc')}}}
 if(S.b.m=='carry'){const c=S.b.h;S.b.x=c.x;S.b.y=c.y;
  if(c!==me){const D=S.pl.filter(x=>x.team!=c.team&&!(x.stun>0)),nd=D.reduce((a,x)=>smD(x,c)<smD(a,c)?x:a);let ty=c.y;if(smD(nd,c)<70)ty+=(c.y>=nd.y?1:-1)*60;smGo(c,c.x+60,clamp(ty,FBM.y0+14,FBM.y1-14),c.sp*.95,dt)}
  S.pl.filter(x=>x.team==c.team&&x!==c&&x!==me).forEach(o=>smGo(o,c.x-20,o.y,o.sp*.6,dt));
  for(const d of S.pl){if(d.team==c.team||d.stun>0||d.tk>0)continue;const reach=d===me&&d.dive>0?24:15;if(smD(d,c)<reach){d.tk=.35;let p=clamp(.55+(d.r-c.r)/160,.25,.9);if(c.dash>0)p*=.4;if(d===me&&d.dive>0)p=Math.min(.95,p+.2);
    if(rnd()<p)return fbmEnd('tackle',c.x);c.stun=0;d.stun=.4;if(c===me)smMsg('Broke the tackle!')}}
  if(c.x>=FBM.goal)return fbmEnd('td');if(c.y<FBM.y0-8||c.y>FBM.y1+8)return fbmEnd('out',c.x)}
 if(S.pt0>14)return fbmEnd('time',S.b.m=='carry'?S.b.h.x:null);
 smMove(S,dt,11);
 // (the user can run out of bounds; everyone else stays in)
 S.pl.forEach(q=>{if(q!==me&&!(S.b.m=='carry'&&S.b.h===q))q.y=clamp(q.y,FBM.y0,FBM.y1)})}
function fbmDraw(g){const S=SM,W=S.W,H=S.H,F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};for(let i=0;i<14;i++)F(i%2?'#3f9a45':'#48a84e',i*W/14,0,W/14+1,H);
 F('#1d4ed8aa',FBM.goal,0,W-FBM.goal,H);F('#dc262666',0,0,40,H);g.strokeStyle='#f8fafc';g.lineWidth=3;g.strokeRect(0,FBM.y0,W,FBM.y1-FBM.y0);
 g.fillStyle='#f8fafcbb';for(let x=40;x<FBM.goal;x+=40)g.fillRect(x,FBM.y0,2,FBM.y1-FBM.y0);g.fillStyle='#f8fafc';g.fillRect(FBM.goal-1,FBM.y0,4,FBM.y1-FBM.y0);
 g.fillStyle='#60a5fa';g.fillRect(S.los-1,FBM.y0,3,FBM.y1-FBM.y0);if(S.fd<FBM.goal){g.fillStyle='#facc15';g.fillRect(S.fd-1,FBM.y0,3,FBM.y1-FBM.y0)}
 g.fillStyle='#ffffff55';g.font='bold 30px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('END ZONE',(FBM.goal+W)/2,H/2);
 S.pl.slice().sort((a,b)=>a.y-b.y).forEach(q=>smMan(g,q,11,q===S.me));
 if(S.ph=='live'||S.ph=='pre')S.wr.forEach((w,i)=>{if(S.poss==0&&S.b.m=='qb'){g.fillStyle='#0f172acc';g.beginPath();g.arc(w.x,w.y-22,9,0,7);g.fill();g.fillStyle='#fff';g.font='bold 12px sans-serif';g.fillText(i+1,w.x,w.y-22)}});
 const b=S.b;let bx=b.x,by=b.y,z=0;if(b.m=='qb'||b.m=='carry'){bx=b.h.x+Math.cos(b.h.f)*8;by=b.h.y+Math.sin(b.h.f)*8}else if(b.m=='air'){const k=Math.min(1,b.t/b.T);z=Math.sin(k*Math.PI)*28}
 g.fillStyle='#00000055';g.beginPath();g.ellipse(bx+2,by+3,6,4,0,0,7);g.fill();g.fillStyle='#7c2d12';g.beginPath();g.ellipse(bx,by-z,7,4.5,b.m=='air'?Math.atan2(b.ty-b.sy,b.tx-b.sx):0,0,7);g.fill();
 if(S.ph=='pre'){g.fillStyle='#ffffffcc';g.font='bold 22px "Trebuchet MS",sans-serif';g.fillText(S.poss==0?'YOUR BALL':'THEIR BALL',W/2,40)}
 if(S.ph=='live'&&S.b.m=='qb'&&S.pt0<FBM.cnt){g.fillStyle='#fde047';g.font='bold 16px "Trebuchet MS",sans-serif';g.fillText(`rush in ${Math.ceil(FBM.cnt-S.pt0)}`,S.rush.x,S.rush.y-24)}}
