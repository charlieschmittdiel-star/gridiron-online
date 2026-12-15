'use strict';
// Animations for the new player models (Pitch Lab). Every player now moves like a footballer:
//  - running: a jog, a sprint with high knees and pumping arms, backpedalling, side-steps when jockeying, a lower
//    stance with the ball, a ready crouch when a defender or the keeper is set, idling with a weight shift, and a
//    heavier stride when tired (hands on hips or knees at a stoppage when exhausted);
//  - on the ball: a wind-up, strike and follow-through for passes and a bigger one for shots (with the player's
//    stronger foot), step-overs for skill moves, headers with a jump, throw-ins with the ball over the head, keepers
//    holding the ball, throwing it out or kicking it long;
//  - defending: lunging standing tackles, slide tackles that go down and get back up, keeper dives that leave the
//    ground toward the ball, the keeper going down at a striker's feet, the wall covering up and jumping;
//  - moments: goal celebrations (each scorer has his own: aeroplane, knee slide, fist pump, jumps, pointing to the
//    sky, the shush) with teammates piling in, the other team with hands on heads, a shooter who misses a big chance
//    holding his head, stumbles after losing the ball, and winners and losers at full time.
// Every pose blends smoothly into the next. It only changes how players are drawn: the match plays exactly the same
// (no timing, speed or collision changes). Switch: "Player animations" (Graphics & screen); off gives the basic poses.
// This file replaces lkPose from sc-look.js and wraps hStep, ballStep and drawBall. Load it after sc-look.js.
{const add=[['Presentation','anim5','Player animations','Run cycles that change with speed, kicks, passes and shots with a wind-up and follow-through, tackles and slides, keeper dives and catches, headers, throw-ins, step-overs, goal celebrations and reactions. Only the drawing changes: the match plays the same. Needs New player models.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\banim5\b/.test(c[2]))c[2]=c[2].replace('look4','look4 anim5')}catch(e){}
const AN=()=>feat('anim5');
// ---------- helpers ----------
const anS=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// keyframes: [[time, value], ...] -> the value at time t, eased between keys
function anK(t,K){if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++){if(t<=K[i][0]){const a=K[i-1],b=K[i],u=anS((t-a[0])/Math.max(1e-4,b[0]-a[0]));return a[1]+(b[1]-a[1])*u}}return K[K.length-1][1]}
function anCopy(P){return{lean:P.lean||0,bob:P.bob||0,z:P.z||0,roll:P.roll||0,pivot:P.pivot==null?.5:P.pivot,legs:P.legs.map(l=>[l[0],l[1],l[2]||0]),arms:P.arms.map(a=>[a[0],a[1]||0,a[2]||0]),spread:P.spread||0,nod:P.nod||0,air:P.air?1:0,fc:P.fc||0}}
function anBlend(A,B,k){const L=(a,b)=>a+(b-a)*k;A.lean=L(A.lean,B.lean);A.bob=L(A.bob,B.bob);A.z=L(A.z,B.z);A.roll=L(A.roll,B.roll);A.pivot=L(A.pivot,B.pivot);A.spread=L(A.spread,B.spread);A.nod=L(A.nod,B.nod);A.fc=L(A.fc||0,B.fc||0);A.air=B.air;
 for(let i=0;i<2;i++){for(let j=0;j<3;j++){A.legs[i][j]=L(A.legs[i][j],B.legs[i][j]);A.arms[i][j]=L(A.arms[i][j],B.arms[i][j])}}return A}
const anHash=id=>(id*2654435761>>>0);
// the game clock for animations (it only runs while the match runs, so pauses and replays freeze it)
{const _st=hStep;hStep=function(dt){if(G&&!G.viewer){G._ac=(G._ac||0)+dt;const n=G.sc[0]+G.sc[1];if(G._anSc==null)G._anSc=n;if(n!==G._anSc){G._anSc=n;if(G.cel){G._celT=G._ac;G._celK=G.cel.k;G._celE=G.cel.e}}}return _st(dt)}}
// reactions: a shooter who misses a good chance holds his head
{const _bs=ballStep;ballStep=function(dt){const S0=G.b&&G.b.shot;_bs(dt);try{if(S0&&G.b&&!G.b.shot&&!S0.goal&&S0.e&&!S0.pen&&!G.viewer){const near=(S0.d||30)<20||S0.onT;if(near)S0.e._rx={k:'miss',t:G._ac||0,u:1.7}}}catch(e){}}}
{const _tk=tackle;tackle=function(d,slide){const h=G&&G.b&&G.b.own;const r=_tk(d,slide);try{if(r===true&&h&&h!==d&&h.t!==d.t&&!G.viewer)h._rx={k:'stumble',t:G._ac||0,u:.6}}catch(e){}return r}}
// ---------- the poses ----------
function anRun(e,sp,ph,o){// o: {ball, tired, back, side}
 const v=clamp(sp/7.4,0,1.3),spr=e.spr||sp>7.2,A=(.14+.6*Math.min(1,v))*(o.tired?.85:1)*(spr?1.12:1),K=(.3+1.2*Math.min(1,v))*(spr?1.2:1),dir=o.back?-1:1;
 const kn=q=>.1+K*Math.max(.08,.25+.75*Math.cos(q+.75*dir)),s1=Math.sin(ph)*dir,s2=Math.sin(ph+Math.PI)*dir;
 const el=.5+.8*Math.min(1,v)+(spr?.3:0),aw=1.05*(spr?1.25:1);
 return{lean:(o.back?-.12:.04+.2*Math.min(1,v)+(spr?.08:0))*(o.tired?.7:1)+(o.ball?.06:0),bob:0,z:0,roll:0,pivot:.5,legs:[[A*s1,kn(ph),0],[A*s2,kn(ph+Math.PI),0]],
  arms:[[-A*aw*s1,el,o.ball?.25:.12],[-A*aw*s2,el,o.ball?.25:.12]],spread:o.ball?.02:0,nod:-.05*v,air:0}}
function anIdle(e,t){const w=Math.sin(t*1.3+anHash(e.p?e.p.id:1)%7)*.04,b=Math.sin(t*2.1)*.008;return{lean:.04,bob:b,z:0,roll:0,pivot:.5,legs:[[.04+w,.12,.02],[-.03-w,.14,-.02]],arms:[[.06,.25,.13],[-.03,.28,.13]],spread:.03,nod:0,air:0}}
function anReady(e,lo){return{lean:.28+(lo?.08:0),bob:0,z:0,roll:0,pivot:.5,legs:[[.32,.75,.06],[.28,.72,-.06]],arms:[[.55,.4,.55],[.55,.4,.55]],spread:.1,nod:-.15,air:0}}
// the leg he kicks with: his stronger foot (legs[0] is the right leg)
const anFoot=e=>e.p&&e.p.ft=='L'?1:0;
function anKick(e,t,big){const P=anIdle(e,0),f=anFoot(e),o=1-f;
 const a=big?anK(t,[[0,-.25],[.1,-1.0],[.2,.25],[.33,1.45],[.6,.45],[.75,.05]]):anK(t,[[0,-.1],[.08,-.6],[.16,.2],[.3,.95],[.5,.2],[.6,.03]]);
 const k=big?anK(t,[[0,.4],[.1,1.45],[.2,.3],[.33,.1],[.6,.35],[.75,.15]]):anK(t,[[0,.3],[.08,.95],[.16,.25],[.3,.15],[.5,.25],[.6,.15]]);
 P.legs[f]=[a,k,0];P.legs[o]=[-.12,.3,0];const sw=big?1:.7;P.arms[o]=[anK(t,[[0,.2],[.2,.9*sw],[.5,.3]]),.5,.35];P.arms[f]=[anK(t,[[0,0],[.2,-.4*sw],[.5,0]]),.4,anK(t,[[0,.2],[.2,.85*sw],[.6,.2]])];
 P.lean=big?anK(t,[[0,.1],[.15,.18],[.33,-.12],[.7,.05]]):anK(t,[[0,.08],[.3,-.04],[.6,.05]]);P.z=big?anK(t,[[.3,0],[.42,.06],[.55,0]]):0;P.air=big&&t>.3&&t<.55?1:0;return P}
function anTackle(e,t){const P=anReady(e,1),f=anFoot(e),o=1-f,u=anK(t,[[0,0],[.1,1],[.45,1],[.65,0]]);
 P.legs[f]=[.2+u*.85,.7-u*.65,0];P.legs[o]=[-.1-u*.25,.5+u*.25,0];P.lean=.3+u*.25;P.z=-u*.12;P.air=1;P.arms=[[.3+u*.5,.3,.8],[-.2,.3,.9]];return P}
// the whole body tips back (roll), so 'down' for the legs becomes 'forward along the grass'
function anSlide(e,t){const f=anFoot(e),o=1-f,d=anK(t,[[0,0],[.1,1],[.52,1],[.72,.25]]);
 const P={lean:-.15*d,bob:0,z:0,roll:1.08*d,pivot:.3,legs:[[0,0,0],[0,0,0]],arms:[[0,0,0],[0,0,0]],spread:.05,nod:.35*d,air:1};
 P.legs[f]=[-.42*d,.05,0];P.legs[o]=[.05*d,.15+1.25*d,0];P.arms[f]=[-.2-1.1*d,.2,.5];P.arms[o]=[.3+.7*d,.4,.6];return P}
function anDive(e){const d=e.dive,b=G.b,t=d?d.t:.5,T=d?Math.max(.3,d.T):.5,ty=d?d.ty:(b?b.y:e.y),side=Math.sign(ty-e.y)||1,wide=clamp(Math.abs(ty-e.y)/2.2,.35,1);
 const u=anK(t,[[0,0],[T*.45,1],[T+.35,1],[T+.75,.55]]);const P={lean:.1,bob:0,z:0,roll:0,pivot:.85,legs:[[.15*u,.25+.3*u,0],[-.25*u,.2+.4*u,0]],arms:[[.6+2.3*u,.2,.25],[.6+2.25*u,.25,.3]],spread:.08,nod:0,air:1};
 P.roll=-side*1.25*u*wide;P.z=anK(t,[[0,0],[T*.5,.55*wide],[T,.3*wide],[T+.4,0]]);return P}
function anSmother(e,t){const u=anK(t,[[0,0],[.12,1],[.7,1],[1,.4]]);return{lean:.3,bob:0,z:0,roll:(e.fa&&Math.cos(e.fa)<0?-1:1)*1.15*u,pivot:.45,legs:[[.3,.6,0],[.1,.9,0]],arms:[[1.3*u+.3,.2,.2],[1.2*u+.3,.25,.2]],spread:.05,nod:.2,air:1}}
function anHeader(e,t){const P=anIdle(e,0),j=Math.max(0,Math.sin(Math.PI*clamp(t/.5,0,1)));P.z=.42*j;P.air=j>.02?1:0;P.legs=[[.25*j,.2+.7*j,0],[-.05,.2+.9*j,0]];P.arms=[[.9+.9*j,.6,.55],[.9+.9*j,.6,.55]];P.nod=anK(t,[[0,-.2],[.22,-.35],[.32,.45],[.5,.1]]);P.lean=anK(t,[[0,-.05],[.25,-.12],[.35,.15],[.5,.05]]);return P}
function anStepOver(e,t){const P=anRun(e,Math.hypot(e.vx,e.vy),e._lp||0,{ball:1}),f=Math.floor(t/.22)%2,u=Math.sin(Math.PI*((t%.22)/.22));
 P.legs[f]=[.35+.3*u,.4+.8*u,(f?-1:1)*-.22*u];P.lean=.15;P.roll=(f?1:-1)*.06*u;P.arms=[[.3,.4,.7],[.3,.4,.7]];return P}
function anThrowHold(){return{lean:-.16,bob:0,z:0,roll:0,pivot:.5,legs:[[.25,.2,0],[-.25,.25,0]],arms:[[3.0,1.25,.25],[3.0,1.25,.25]],spread:.04,nod:-.1,air:0}}
function anThrowGo(t){const u=anS(clamp(t/.32,0,1));return{lean:-.16+.4*u,bob:0,z:0,roll:0,pivot:.5,legs:[[.25,.2,0],[-.25,.25,0]],arms:[[3.0-1.5*u,1.25-1.1*u,.2],[3.0-1.5*u,1.25-1.1*u,.2]],spread:.04,nod:.15*u,air:0}}
function anGkHold(e){return{lean:.08,bob:0,z:0,roll:0,pivot:.5,legs:[[.05,.18,.03],[-.05,.2,-.03]],arms:[[1.15,.75,.12],[1.15,.75,.12]],spread:.04,nod:.1,air:0}}
function anGkThrow(e,t){const P=anGkHold(e),u=anS(clamp(t/.35,0,1));P.arms[0]=[2.6-2.0*u,.2,.2];P.arms[1]=[.2,.4,.6];P.lean=.05+.3*u;P.legs=[[.35*u,.3,0],[-.3,.25,0]];return P}
function anWall(e){return{lean:.04,bob:0,z:0,roll:0,pivot:.5,legs:[[.03,.12,.02],[-.03,.12,-.02]],arms:[[.45,1.35,-.35],[.45,1.35,-.35]],spread:0,nod:.12,air:0}}
function anCornerWave(e,t){const P=anIdle(e,t);P.arms[0]=[2.8+Math.sin(t*6)*.12,.2,.35];return P}
// celebrations: one style per player
const CEL=['plane','knee','fist','jump','point','shush'];
function anCel(e,t,sp){const st=CEL[anHash(e.p.id)%CEL.length],run=anRun(e,sp,e._lp||0,{});let P=run;
 if(st=='plane'||t<.6&&st!='jump'){P.arms=[[.4,.05,1.55],[.4,.05,1.55]];P.roll=Math.sin(t*3)*.12;P.lean=.12}
 if(st=='knee'&&t>=.6){const u=anK(t,[[.6,0],[.85,1]]);P={lean:-.3*u,bob:0,z:-.44*u,roll:0,pivot:.5,legs:[[.1*(1-u),.2+1.45*u,0],[-.05*u,.2+1.5*u,0]],arms:[[2.6,.3,.6],[2.6,.3,.6]],spread:.14,nod:-.4*u,air:1}}
 else if(st=='fist'&&t>=.6){P.arms[0]=[1.3+Math.abs(Math.sin(t*7))*1.4,1.6-Math.abs(Math.sin(t*7))*1.2,.3];P.arms[1]=[.2,.4,.3]}
 else if(st=='jump'){const j=Math.abs(Math.sin(t*5));P=anIdle(e,t);P.z=.32*j;P.air=1;P.arms=[[2.9,.15,.35],[2.9,.15,.35]];P.legs=[[.2*j,.3+.5*j,0],[-.1,.3+.6*j,0]]}
 else if(st=='point'&&t>=.6){P.arms=[[2.75,.05,.25],[2.6,.1,.35]];P.nod=-.4}
 else if(st=='shush'&&t>=.6){P.arms[0]=[1.6,2.3,.15];P.arms[1]=[-.3,.3,.4];P.nod=.05}
 if(t>=.6||st=='jump')P.fc=sp>2?.35:.75;return P}
function anMateCel(e,t,sp,near){const P=sp>.8?anRun(e,sp,e._lp||0,{}):anIdle(e,t);const w=Math.sin(t*6+e.i);P.arms=[[2.4+.3*w,.35,.45],[2.4-.3*w,.35,.45]];if(near){const j=Math.abs(Math.sin(t*5+e.i));P.z=.18*j;P.air=1;P.fc=.6}return P}
function anUpper(P,k,t){if(k=='head'){P.arms=[[2.35,1.9,.85],[2.35,1.9,.85]];P.nod=.38;P.lean=Math.min(P.lean,.06)}
 else if(k=='hips'){P.arms=[[.15,1.6,.6],[.15,1.6,.6]];P.nod=.2}
 else if(k=='knees'){P.lean=.75;P.legs=[[.35,.55,.05],[.3,.55,-.05]];P.arms=[[1.05,.25,.25],[1.05,.25,.25]];P.nod=.25;P.z=-.08;P.air=1}
 else if(k=='stumble'){P.lean=-.22;P.arms=[[.9,.3,1.1],[-.3,.3,1.2]];P.nod=-.2}
 else if(k=='win'){const j=Math.abs(Math.sin(t*4.5));P.arms=[[2.8,.2,.4],[2.8,.2,.4]];P.z=.15*j;P.air=1}if(k!='stumble')P.fc=Math.max(P.fc||0,.5);return P}
// ---------- choosing the pose ----------
function anPose(e){const t=G._ac||0,sp=Math.hypot(e.vx||0,e.vy||0),ph=e._lp!=null?e._lp:(e.ph||0),b=G.b||{},act=e.act,k=act&&act.k,at=act?act.t:0,p=e.p||{};
 const st=G.st&&p.id!=null&&G.st[p.id]!=null?G.st[p.id]:100,tired=feat('tired')&&st<30;
 // celebrations and reactions after a goal
 if(G._celT!=null&&(t-G._celT)<3.4&&G.phase=='dead'&&!G.sp){const ct=t-G._celT,me=G._celE;
  if(me&&e===me&&G._celK===e.t)return anCel(e,ct,sp);
  if(e.t===G._celK&&e.pos!='GK')return anMateCel(e,ct,sp,me&&dist(e,me)<3);
  if(e.t!==G._celK){const P=sp>.8?anRun(e,sp,ph,{tired}):anIdle(e,t);return anUpper(P,e.pos=='GK'?'knees':anHash(p.id||1)%3==0?'hips':'head',ct)}}
 // full time
 if(G.phase=='over'&&!G.viewer){const d=G.sc[e.t]-G.sc[1-e.t],P=anIdle(e,t);return d>0?anUpper(P,'win',t):d<0?anUpper(P,anHash(p.id||1)%2?'knees':'hips',t):P}
 // set pieces
 const sp0=G.sp;if(sp0&&sp0.placed&&G.phase=='dead'){if(e===sp0.e){if(sp0.kind=='throw')return anThrowHold();if(sp0.kind=='corner'&&!sp0.user)return anCornerWave(e,t)}if(sp0.wall&&sp0.wall.includes(e))return anWall(e)}
 if(b.kind=='throw'&&b.from===e&&(b.t||0)<.5)return anThrowGo(b.t||0);
 // keepers
 if(e.pos=='GK'){if(e.dive||k=='dive')return e.dive?anDive(e):anSmother(e,at);if(b.own===e)return anGkHold(e);
  if(k=='kick'&&b.from===e&&!(b.vz>0)&&(b.t||0)<.6)return anGkThrow(e,at);if(k=='kick'||k=='shoot')return anKick(e,at,b.vz>0);
  const c=b.own;if(c&&c.t!==e.t&&Math.abs(c.x-e.x)<26&&sp<2.5){const P=anReady(e);P.arms=[[.6,.3,.75],[.6,.3,.75]];P.lean=.2;return P}}
 // actions
 if(k=='slide')return anSlide(e,at);
 if(k=='tackle')return anTackle(e,at);
 if(k=='shoot')return anKick(e,at,1);
 if(k=='kick')return anKick(e,at,0);
 if(k=='head'){if(G.spPost&&G.spPost.roles&&G.spPost.roles.get(e)&&G.spPost.roles.get(e).r=='wall'){const P=anWall(e);P.z=.3*Math.max(0,Math.sin(Math.PI*clamp(at/.45,0,1)));P.air=1;return P}return anHeader(e,at)}
 if(k=='skill')return anStepOver(e,at);
 // a reaction holds the upper body while the legs keep going
 const rx=e._rx;let up=null;if(rx&&t-rx.t<rx.u)up=rx.k=='miss'?'head':'stumble';else if(e.stun>.25&&!(e.jk))up='stumble';
 // moving
 let P;const own=b.own===e;
 if(sp>.7){const vx=e.vx/sp,vy=e.vy/sp,dot=vx*Math.cos(e.fa||0)+vy*Math.sin(e.fa||0);
  if(e.jk||(Math.abs(dot)<.45&&sp<3.8&&!own)){P=anReady(e);const sh=Math.sin(ph*1.4);P.spread=.12+.08*sh;P.legs[0][0]+=.08*sh;P.legs[1][0]-=.08*sh}
  else P=anRun(e,sp,ph,{ball:own,tired,back:dot<-.35&&!own})}
 else{const c=b.own;if(G.phase=='live'&&c&&c.t!==e.t&&dist(c,e)<5)P=anReady(e);else P=anIdle(e,t);
  if(G.phase=='dead'&&st<22&&!G.sp)P=anUpper(P,'knees',t);else if(G.phase=='dead'&&st<35)P=anUpper(P,'hips',t)}
 if(up)P=anUpper(P,up,t);return P}
// ---------- hook into the models ----------
{const _lp=lkPose;lkPose=function(e){if(!AN()||!G||!e||!e.p)return _lp(e);let T;try{T=anCopy(anPose(e))}catch(err){console.error(err);return _lp(e)}
  // replays and highlights redraw new copies each frame: no blending there
  if(G.rp||G.viewer||!e.cd)return T;const now=performance.now(),A=e._an;if(!A||now-A.t>400){e._an={p:T,t:now};return T}
  const dt=Math.min(.1,(now-A.t)/1000);A.t=now;const fast=e.act||e.dive||T.roll||A.p.roll;anBlend(A.p,T,1-Math.exp(-dt*(fast?26:18)));return anCopy(A.p)}}
// a keeper holding the ball has it in his hands, and the ball rises with a header (drawing only)
{const _db=drawBall;drawBall=function(){const b=G&&G.b;if(!AN()||!LK()||!b||G.rp||G.viewer)return _db();const e=b.own;let sv=null;
  try{if(e&&e.pos=='GK'&&e.p){sv=[b.x,b.y,b.z];b.x=e.x+Math.cos(e.fa||0)*.32;b.y=e.y+Math.sin(e.fa||0)*.32;b.z=1.05}}catch(err){}
  try{return _db()}finally{if(sv){b.x=sv[0];b.y=sv[1];b.z=sv[2]}}}}
