'use strict';
// Whole team attacks (Pitch Lab). Switch: "Whole team attacks" (Defense & CPU). Works for both teams.
// When a team has the ball (or one of its passes is on the way), every player has a job:
//  - Strikers and wingers pin the other team's back line. Wingers hold the width, come inside when their full-back
//    goes past them, and make diagonal runs in behind (between the full-back and the centre-back).
//  - Full-backs push high and wide, overlap or underlap the man on the ball on their side, and the far full-back
//    arrives at the edge of the box when the ball is on the other wing in the final third.
//  - Midfielders stay connected to the ball: the deepest one sits behind it as the pivot, the others play around it
//    and between the lines, and when the man on the ball is pressed the two nearest come short to give him an angle.
//  - Centre-backs stay back as the safe reset pass and the last line: they split wide in the build-up, step up behind
//    the play but never past the other team's most advanced forward, and a pressed player with nothing on plays it
//    back to them (or to the pivot).
// This replaces sc-ai4's "push up" positions while it is on (sc-ai4's late runs and overlaps still happen).
// Wraps homeSpot, teamAI, carrierAI and bestPass and leaves the originals alone. Load right after sc-ai4.js, before
// sc-coach.js, so player instructions from the coach still apply on top.
{const add=[['FC-style play','ai5','Whole team attacks','When a team has the ball, everyone has a job: full-backs and wingers make runs, midfielders stay close to the ball to keep it moving, and centre-backs hold back as the safe pass and the last defenders. Both teams.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='def');if(c&&!c[2].split(' ').includes('ai5'))c[2]+=' ai5'}catch(e){}
const A5on=()=>feat('ai5')&&G&&!G.tut&&!G.drill&&G.phase=='live'&&!G.spPost&&!G.pen;
const A5MID=e=>e.pos=='CM'||e.pos=='DM'||e.pos=='AM';
const a5user=e=>(e===G.ctl&&!G.auto)||e===G.ctl2;
// does team k have the ball, or is one of its passes on the way?
function a5Has(k){const b=G.b,c=b.own;if(c)return c.t===k;return !!(b.from&&b.from.t===k&&['pass','through','long','cross'].includes(b.kind))}
// worked out once per frame per team: where the ball is, the other team's back line and its most advanced forward
function a5Info(k){const fr=G._ac||0;G._a5=G._a5||{};const C=G._a5[k];if(C&&C.fr===fr)return C;
 const b=G.b,s=G.dir[k],own=goalX(-s),D=x=>(x-own)*s,O=onT(opp(k)).filter(o=>!o.off&&o.pos!='GK'),od=O.map(o=>D(o.x));
 const bx0=clamp(D(b.x),0,PL),deep=od.length?Math.max(...od):PL*.6,oppFwd=od.length?Math.min(...od):PL*.6;
 const mids=onT(k).filter(e=>A5MID(e)&&!e.off).sort((a,x)=>(a.pos=='DM'?-1:0)-(x.pos=='DM'?-1:0)||a.hx-x.hx);
 const I={fr,s,own,D,bx0,by:b.y,prog:clamp((bx0-25)/50,0,1),lineX:clamp(Math.max(deep,PL/2),PL/2,PL-4),oppFwd,pivot:mids.length>=2?mids[0]:null};
 G._a5[k]=I;return I}
// ---------- positions with the ball ----------
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);try{if(!A5on()||e.pos=='GK'||!a5Has(e.t))return r;
  const k=e.t,I=a5Info(k),tm=tacMod(k),W=tm.width||1,ln=tm.line||0,s=I.s,own=I.own,bx0=I.bx0,by=I.by,pr=I.prog,L=I.lineX;
  const bside=Math.sign(by-34)||1,sd=Math.sign(e.hy-.5)||bside;let X=(r[0]-own)*s,Y=r[1];
  if(e.pos=='ST'){// pin the back line
   X=Math.min(L-1.5,bx0+40);Y=Math.abs(e.hy-.5)<.04?34+(by-34)*.25:34+(e.hy-.5)*30*W+(by-34)*.2}
  else if(e.pos=='WG'){// hold the width high up; come inside when the full-back on this side is up alongside
   X=Math.min(L-2.5-(1-pr)*5,bx0+36);Y=34+sd*27*W;
   const fb=onT(k).find(x=>x.pos=='FB'&&!x.off&&(Math.sign(x.hy-.5)||0)===sd);if(fb&&I.D(fb.x)>X-8)Y=34+sd*13;
   // ball wide on the other wing in the final third: attack the back post
   if(bx0>68&&Math.abs(by-34)>14&&bside!==sd){X=Math.min(L-1,PL-6);Y=34+sd*7}}
  else if(e.pos=='FB'){// high and wide; the far one a little deeper to keep balance
   const near=sd===bside||Math.abs(by-34)<8;X=bx0-(near?5:15)+ln*.3;X=Math.max(X,24);X=Math.min(X,L-3,PL-8);Y=34+sd*29*W}
  else if(A5MID(e)){// around the ball: the pivot behind it, the others beside it and between the lines
   if(e===I.pivot){X=clamp(bx0-11+ln*.2,14,PL-30);Y=34+(by-34)*.45}
   else{const adv=e.pos=='AM'||e.hx>=.5;X=adv?Math.max(bx0+7,28):Math.max(bx0-2+(e.hx-.4)*20,20);X=Math.min(X,L-2,bx0+16,PL-9);Y=34+(e.hy-.5)*60*W+(by-34)*.4}}
  else if(e.pos=='CB'){// the reset pass and the last line: behind the play, never past their most advanced forward
   X=clamp(bx0-30+ln*.5,12,52+ln*.3);X=Math.max(9,Math.min(X,I.oppFwd-3));
   const off=e.hy-.5;Y=34+clamp(off*(125-50*pr),-22,22)+(by-34)*.2}
  else return r;
  if(!isFinite(X)||!isFinite(Y))return r;X=clamp(X,4,PL-3);return[own+s*X,clamp(Y,2,PW-2)]}catch(err){return r}}}
// ---------- off the ball with the ball: runs and support ----------
function a5Run(e,I,X,Y,t,f){e.a5={x:I.own+I.s*clamp(X,4,PL-3),y:clamp(Y,2,PW-2),t,f};e.run=t;e.cd.a5r=t+3;seek(e,e.a5.x,e.a5.y,f);return true}
// the two midfielders nearest a pressed man on the ball, and a centre-back if it is in our half or midfield
function a5Helpers(k,c,I){const T=onT(k).filter(x=>x!==c&&!x.off&&!(x.run>0)&&!a5user(x)),m=T.filter(x=>A5MID(x)&&dist(x,c)<22).sort((a,x)=>dist(a,c)-dist(x,c)).slice(0,2);
 if(I.D(c.x)<55){const cb=T.filter(x=>x.pos=='CB').sort((a,x)=>dist(a,c)-dist(x,c))[0];if(cb)m.push(cb)}return m}
// an open angle for the man on the ball: to his side or diagonally behind (a centre-back: behind him), with a clear lane and room to receive
function a5Angle(e,c,I){const s=I.s,O=onT(opp(e.t)).filter(o=>!o.off),back=e.pos=='CB';let best=null,bs=-1e9;
 for(const R of back?[11,15]:[8,11])for(let i=0;i<9;i++){const a=(back?.65:.3)*Math.PI+i*(back?.35:.48)*Math.PI/8;for(const sg of[-1,1]){
   const ang=sg*a,x=c.x+Math.cos(ang)*s*R,y=c.y+Math.sin(ang)*R;if(x<2||x>PL-2||y<2||y>PW-2)continue;const q={x,y};let m=99;O.forEach(o=>{m=Math.min(m,Math.hypot(o.x-x,o.y-y))});
   let sc=Math.min(m,7)-laneRisk(c,q)*4-Math.hypot(e.x-x,e.y-y)*.12;if(isOff(Object.assign({t:e.t},q)))sc-=4;if(sc>bs){bs=sc;best=q}}}
 return best}
{const _ta=teamAI;teamAI=function(e,dt){try{if(A5on()&&e.pos!='GK'&&!a5user(e)){const b=G.b,k=e.t,c=b.own;
   if(!a5Has(k)){if(e.a5){e.a5=null;e.run=0}}
   else if(c!==e&&b.to!==e){const I=a5Info(k),iq=IQ(k);
    // a run already on: keep going until it is done
    if(e.a5){const R=e.a5;R.t-=dt;if(R.t<=0||Math.hypot(R.x-e.x,R.y-e.y)<1.2){e.a5=null;e.run=0}else{e.run=R.t;seek(e,R.x,R.y,R.f);return}}
    if(c&&c.pos!='GK'){const cf=I.D(c.x),cside=Math.sign(c.y-34)||1,sd=Math.sign(e.hy-.5)||cside,ready=!(e.cd.a5r>0)&&!(e.run>0)&&!(e.cd.run>0)&&!(e.ovl>0),ex=I.D(e.x);
     // full-backs: overlap or underlap the man on the ball on their side; the far one arrives at the edge of the box
     if(e.pos=='FB'&&ready&&cf>32){
      if(sd===cside&&Math.abs(c.y-34)>8&&ex<cf+4&&rnd()<dt*.55*iq){const wideC=Math.abs(c.y-34)>21;return void a5Run(e,I,Math.min(cf+(wideC?13:15),I.lineX+12,PL-4),wideC?34+sd*14:34+sd*30,1.8,1.08)}
      if(sd!==cside&&cf>66&&Math.abs(c.y-34)>14&&rnd()<dt*.4*iq)return void a5Run(e,I,Math.min(PL-17,I.lineX+2),34+sd*13,2,1.02)}
     // wingers: a diagonal run in behind, between the full-back and the centre-back
     if(e.pos=='WG'&&ready&&cf>28&&cf<I.lineX-3&&ex<=I.lineX+.3&&I.lineX<PL-12&&rnd()<dt*.5*iq)return void a5Run(e,I,Math.min(I.lineX+11,PL-6),34+sd*10,1.7,1.1);
     // midfielders (and a centre-back in our half): the man on the ball is pressed, come short and give him an angle
     if(A5MID(e)||e.pos=='CB'){const O=onT(opp(k)).filter(o=>!o.off&&o.pos!='GK'),pressed=O.some(o=>dist(o,c)<3.2)||O.filter(o=>dist(o,c)<5.5).length>=2;
      if(pressed&&a5Helpers(k,c,I).includes(e)){if(!(e.cd.a5s>0)||!e.a5s){e.a5s=a5Angle(e,c,I);e.cd.a5s=.4}if(e.a5s){seek(e,e.a5s.x,e.a5s.y,1);return}}
      else e.a5s=null}
     // left behind the play: get forward to join in at a good pace (jogging, the team would leave a big gap)
     if(!(e.run>0)&&!(e.ovl>0)){const [hx,hy]=homeSpot(e),gap=I.D(hx)-ex;if(gap>4)return void seek(e,hx,hy,clamp(.95+gap*.012,.95,1.08))}}}}}catch(err){console.error(err)}return _ta(e,dt)}}
// ---------- on the ball: pressed with nothing on, play it back to a centre-back or the pivot ----------
{const _ca=carrierAI;carrierAI=function(e,dt){G._a5c=e;try{return _ca(e,dt)}finally{G._a5c=null}}}
{const _bp=bestPass;bestPass=function(e,safe){const t=_bp(e,safe);try{if(safe||!A5on()||!e||G._a5c!==e||e.pos=='GK'||a5user(e)||(t&&t.sc>.15))return t;
  const k=e.t,s=G.dir[k],O=onT(opp(k)).filter(o=>!o.off);if(!O.some(o=>dist(o,e)<3.2))return t;const I=a5Info(k);let best=null,bs=-9;
  onT(k).forEach(r=>{if(r===e||r.off||!(r.pos=='CB'||r===I.pivot)||(r.x-e.x)*s>-2)return;const d=dist(e,r);if(d<6||d>34)return;
   const open=Math.min(...O.map(o=>dist(o,r))),risk=laneRisk(e,r);if(open<5||risk>.35)return;const sc=open/8-risk*2-d/60;if(sc>bs){bs=sc;best=r}});
  if(best&&rnd()<.4+IQ(k)*.5)return{r:best,sc:Math.max(.25,t?t.sc+.2:.25),kind:null,long:dist(e,best)>32}}catch(err){console.error(err)}return t}}
