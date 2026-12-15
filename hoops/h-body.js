'use strict';
// How players look and move on the court ("Players 2.0" figures from h-look.js).
//  Build: players were narrow with thin, long arms and a small head, so they looked lanky. Now shoulders, hips and
//    limbs are fuller, the arms are a bit shorter and the head a bit bigger. Heights and the court are unchanged.
//  Running: the leg cycle used to advance every drawn frame, so it ran about three times too fast (and faster on a
//    120 Hz screen) and the arms flailed. Now the stride rate comes from real time and how fast he's running (about
//    2 steps a second jogging, 3 to 3.5 at full speed), and the arm swing is smaller and tighter.
//  Facing: players turned to face wherever they moved, so a defender backpedaling or sliding faced away from his
//    man, and a shooter drifting while he shot could face away from the rim. Now defenders face their man (or the
//    ball) and only turn around when they really run (fast, away from him), and shooters always face the rim.
//  Defensive stances: the old stance (very wide feet, arms straight out) looked like a crab. Now it's a normal
//    athletic stance, and each defender switches between a few (active hands, one hand up, a hand in the passing
//    lane, a lower rest stance) every second or two, blending from one to the next, with a real shuffle when he slides.
//  Fadeaway: a real fadeaway jumper: he jumps back away from the defender, leans back more and more in the air,
//    kicks the front knee up and follows through. (Z with the ball, or the CPU picks one.)
// Wraps poseOf, fig3, head3, ik, drawPlayer, moveAll and shoot.
{const add=[['Presentation','body2','Player build and running','Fuller builds (less lanky), running at a real stride rate with a calmer arm swing, defenders that face their man, shooters that face the rim, and a real fadeaway.'],
 ['Presentation','dstance','Defensive stances','Defenders use a normal stance and switch between a few (hands active, a hand up, a hand in the lane) so they don\'t look frozen.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='look');if(c)c[2]+=' body2 dstance'}catch(e){}
const BODY={wf:1.16,head:1.1,arm:.92,armSwing:.6,stride:.85};
const b2On=()=>feat('body2');
// ---------- build ----------
let BODYH=0;   // the height of the figure being drawn (so ik can tell an arm from a leg)
{const _ik=ik;ik=function(ax,ay,tx,ty,l1,l2,sg){if(BODYH&&l1<.2*BODYH){l1*=BODY.arm;l2*=BODY.arm}return _ik(ax,ay,tx,ty,l1,l2,sg)}}
{const _f=fig3;fig3=function(o,P0){if(!b2On())return _f(o,P0);if(!o._b2){o._b2=1;o.wf=(o.wf||1)*BODY.wf}const h0=BODYH;BODYH=o.H;try{return _f(o,P0)}finally{BODYH=h0}}}
{const _h=head3;head3=function(o,hx,hy,hr,face){if(!b2On())return _h(o,hx,hy,hr,face);const r2=hr*BODY.head;return _h(o,hx,hy-(r2-hr)*.6,r2,face)}}
// ---------- the running cycle on real time ----------
{const _dp=drawPlayer;drawPlayer=function(e){if(!b2On()||!e||!e.p||!G||G.refl||G.rp)return _dp(e);const now=performance.now();
  let dt=Math.min(.1,(now-(e._phT||now))/1000);e._phT=now;if(G.paused||!G.live)dt=0;
  const ts=(typeof SM!='undefined'&&!G.auto?SM.ts:1)*(typeof paceK=='function'?paceK():1),sp=Math.hypot(e.vx||0,e.vy||0);
  // radians per second: one cycle is two steps
  e._ph2=(e._ph2||0)+(sp>1?Math.PI*(1.4+sp*.1)*dt*ts:0);e.ph=e._ph2;const r=_dp(e);e.ph=e._ph2;return r}}
// ---------- poses: arm swing, defensive stances, fadeaway ----------
const DST=[   // c: crouch, w: half the stance width (in heights); hands are set in dstHands
 {c:.04,w:.12,k:'active'},{c:.035,w:.11,k:'up'},{c:.045,w:.13,k:'lane'},{c:.025,w:.1,k:'rest'}];
// hand spots as [forward (toward the way he faces), below the shoulder], in heights; lead hand LD, other hand OF
function dstHands(s,face,LD,OF){const h={},put=(sd,f,y)=>{h[sd]=[face*f,y]};
 if(s.k=='up'){put(LD,.05,-.31);put(OF,.14,.15)}            // lead hand high at the shooter, the other low and out front
 else if(s.k=='lane'){put(LD,.17,.16);put(OF,-.2,.02)}      // the back hand out to the side, in the passing lane
 else if(s.k=='rest'){put(LD,.1,.25);put(OF,.03,.25)}       // hands down near the knees
 else{put(LD,.21,.12);put(OF,.09,.17)}                      // active hands out in front, palms up
 return h}
function dstPick(e,on){const opts=on?[0,0,1,2]:[0,2,3,3];let n=opts[Math.floor(rnd()*opts.length)];if(n===e._ds&&rnd()<.7)n=opts[(opts.indexOf(n)+1)%opts.length];return n}
{const _po=poseOf;poseOf=function(e,o){if(b2On()&&!o._b2){o._b2=1;o.wf=(o.wf||1)*BODY.wf}const P0=_po(e,o);if(!b2On()&&!feat('dstance'))return P0;
  try{const H=o.H,face=o.face,gx=o.gx,y0=o.y0,LD=face>0?'R':'L',OF=face>0?'L':'R',sd=s=>s=='R'?1:-1,sw=.1*H*o.wf,hw=.07*H*o.wf;
   const k=e.act&&e.act.k,at=e.act?e.act.t:0,air=(e.z||0)>.3,sp=Math.hypot(e.vx||0,e.vy||0),b=G&&G.b,amp=air?0:clamp(sp/17,0,1.1);
   const held=b&&((b.st=='held'&&b.h===e)||(b.st=='inb'&&b.e===e)),def=G&&G.poss!==e.t&&G.phase=='live',myShot=b&&b.sh===e&&b.st=='shot';
   const shX=s=>gx+sd(s)*sw+P0.lean,shY=()=>y0-.8*H+P0.c;
   // calmer running: shorter arm swing, a little shorter stride
   if(b2On()&&amp>.05&&!k&&!held&&!(def&&P0.c>.04*H)){['L','R'].forEach(s=>{const h=P0.hand[s];if(!h)return;const bx=shX(s)+sd(s)*.01*H;h[0]=bx+(h[0]-bx)*BODY.armSwing});P0.eb.L=P0.eb.R=face;
    ['L','R'].forEach(s=>{const f=P0.foot[s],bx=gx+sd(s)*hw*1.15;f[0]=bx+(f[0]-bx)*BODY.stride})}
   // defensive stances
   const stanceOK=feat('dstance')&&!held&&def&&!air&&k!='reach'&&k!='jump'&&!myShot&&!(e.dk&&(e.z||0)>.5);
   const h=b&&b.st=='held'?b.h:null,near=h&&dist(e,h)<7,on=e.man&&h===e.man;
   if(stanceOK&&(near||e.hu>0||(sp<5&&h))){const now=performance.now()/1000,dtR=Math.min(.1,now-(e._dsN||now));e._dsN=now;
    e._dsT=(e._dsT||0)-dtR;if(e._ds==null||e._dsT<=0){e._dsP=e._dsCur||null;e._ds=dstPick(e,on);e._dsT=1+rnd()*1.6;e._dsK=0}
    e._dsK=Math.min(1,(e._dsK||0)+dtR/.25);
    const s=e.hu>0?DST[1]:DST[e._ds],far=!near&&!(e.hu>0),cc=(far?.55:1)*s.c,hd=dstHands(s,face,LD,OF);
    const cur={c:cc,w:s.w*(far?.85:1),L:hd.L,R:hd.R};
    // blend from the last stance
    const p=e._dsP,k2=e._dsK,mix=(a,c)=>p?a+(c-a)*k2:c;const B={c:mix(p?p.c:0,cur.c),w:mix(p?p.w:0,cur.w),L:[mix(p?p.L[0]:0,cur.L[0]),mix(p?p.L[1]:0,cur.L[1])],R:[mix(p?p.R[0]:0,cur.R[0]),mix(p?p.R[1]:0,cur.R[1])]};
    e._dsCur=cur;if(k2>=1)e._dsP=null;
    P0.c=B.c*H;P0.lean=face*.012*H;P0.dy=Math.sin(now*6+e.p.id)*.004*H;
    // the slide: feet come together and apart with the stride, the lead foot a little in front
    const sl=sp>2?Math.sin((e._ph2||0)*1.3)*.035*H*Math.min(1,sp/8):0,wd=B.w*H+sl;
    P0.foot[LD]=[gx+sd(LD)*wd+face*.025*H,y0];P0.foot[OF]=[gx+sd(OF)*wd-face*.01*H,y0];
    const jig=Math.sin(now*7+e.p.id*1.7)*.012*H;
    ['L','R'].forEach(sd2=>{const q=B[sd2];P0.hand[sd2]=[gx+q[0]*H+P0.lean,shY()+q[1]*H+(near?jig*(sd2=='L'?1:-1):0)]});
    P0.eb.L=P0.eb.R=face;P0.kb=-face}
   // a real fadeaway: lean back more and more, front knee up, trail leg down
   if(b2On()&&k=='shot'&&myShot&&b.kind=='fade'){const a=clamp(at/.45,0,1);P0.lean=-face*(.03+.09*a)*H;
    P0.foot[LD]=[gx+face*(.05+.09*a)*H,y0-(.04+.1*a)*H];P0.foot[OF]=[gx-face*.04*H,y0+.01*H];P0.kb=-face;
    P0.hand[LD]=[shX(LD)+face*(.05-.04*a)*H,shY()-.33*H];P0.hand[OF]=at<.22?[shX(OF)+face*.02*H,shY()-.22*H]:[shX(OF)-face*.06*H,shY()+.1*H];P0.flick=at<.65?LD:null}
  }catch(err){if(!G.b2Err){G.b2Err=1;console.warn('body2',err)}}
  return P0}}
// ---------- which way players face ----------
const SHOTK=['shot','gather','lay','dunk','fake'];
function faceFix(e){const b=G.b,sp=Math.hypot(e.vx||0,e.vy||0);
 // a shooter faces the rim (all the way through a fadeaway)
 if((e.act&&SHOTK.includes(e.act.k))||(G.meter&&G.meter.e===e)||(b.st=='shot'&&b.sh===e&&(e.z||0)>0)){const hx=hoopX(G.dir[e.t]);e.fa=Math.atan2(25-e.y,hx-e.x);return}
 if(G.phase!='live'||G.poss===e.t)return;
 // a defender faces his man (or the ball), and only turns his back when he really runs away from him
 let t=null;if(b.st=='held'&&b.h&&b.h.t!==e.t)t=e.man&&dist(e.man,e)<22?e.man:b.h;else if(b.st=='pass'||b.st=='shot')t=b;else return;
 const lx=t.x-e.x,ly=t.y-e.y,ll=Math.hypot(lx,ly)||1,dot=sp>.1?(e.vx*lx+e.vy*ly)/(sp*ll):1,top=topSpd(e);
 if(e._away){if(sp<top*.5||dot>0)e._away=0}else if(sp>top*.72&&dot<-.25)e._away=1;
 if(e._away)return;   // keep facing where he runs (moveAll already set that)
 e.fa=Math.atan2(ly,lx)}
{const _ma=moveAll;moveAll=function(dt,slow){if(b2On()&&G&&G.ent)G.ent.forEach(e=>{if(e.fadeV){if((e.z||0)>0){e.tx=e.fadeV.x;e.ty=e.fadeV.y}else if(e.fadeV.up)e.fadeV=null}});
  _ma(dt,slow);if(b2On()&&G&&G.ent)G.ent.forEach(e=>{try{faceFix(e)}catch(x){}})}}
// the fadeaway jump drifts back, away from the rim
{const _s=shoot;shoot=function(e,q){const was=G&&G.b&&G.b.st;_s(e,q);const b=G&&G.b;
  if(b2On()&&was=='held'&&b&&b.st=='shot'&&b.sh===e&&b.kind=='fade'){const hx=hoopX(G.dir[e.t]),dx=hx-e.x,dy=25-e.y,l=Math.hypot(dx,dy)||1;e.fadeV={x:-dx/l*6.5,y:-dy/l*6.5,up:1};e.vz=(e.vz||7.5)+.8}}}
