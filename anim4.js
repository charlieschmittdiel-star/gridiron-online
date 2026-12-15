'use strict';
// Move animations: the line fight and the moves that used to show only as yellow words over a player's head.
// Blockers kick-step into a pass set, pop the rusher at contact, then hand-fight; their anchor, punch and slide
// each have their own motion. Pass rushers come off with their hands up and bull (head down, arms locked, legs
// driving), swim (club, then the arm over the top), rip (uppercut under the arm) and spin (a full turn).
// Receivers head-fake, burst and swipe free at the release, and reach for the ball as it comes in; defenders
// swat at it. Tacklers reach out for the ball carrier, rushers get their hands up when the QB winds up, and the
// ball carrier lowers his shoulder on a truck and tucks his legs on a hurdle. Dust pops when linemen meet.
// Pure looks: none of this changes how plays turn out. Switch: "Move animations" on the Game features page.
{const add=[['Presentation','anim4','Move animations','Blocking, pass-rush moves (bull, swim, rip, spin), receiver releases, reaching for the ball and tackle reaches are animated instead of shown as yellow words.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\banim4\b/.test(c[2]))c[2]+=' anim4'}catch(e){}
const a4On=()=>typeof feat=='function'&&feat('anim4')&&G&&!G.drill;
// how long each move's label lasts (its timer counts down from this), so progress = 1 - timer/length
const A4D={bull:.7,swim:.7,rip:.7,spin:.7,anchor:.7,punch:.7,slide:.7,fake:.6,burst:.6,release:.6,truck:.6,hurdle:.6,'stiff arm':.6};
// words that are now animated, so they no longer float over the player's head
const A4H=new Set(['bull','swim','rip','spin','anchor','punch','slide','fake','burst','release','juke','truck','hurdle','stiff arm','over the top','one-handed!','high-pointed it!','great reach!','back shoulder!','over the shoulder!']);
const a4S=k=>k<=0?0:k>=1?1:k*k*(3-2*k);                       // smoothstep
const a4L=(a,b,k)=>a+(b-a)*k;
const a4P=(a,b,k)=>[a4L(a[0],b[0],k),a4L(a[1],b[1],k)];
const a4A=(a,b,k)=>[a4P(a[0],b[0],k),a4P(a[1],b[1],k)];       // blend one arm: [elbow, hand]
// play through key poses: K = [[time, arm], ...] for one arm, times 0..1
function a4K(K,k){if(k<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(k<=K[i][0]){const a=K[i-1],b=K[i];return a4A(a[1],b[1],a4S((k-a[0])/(b[0]-a[0])))}return K[K.length-1][1]}
function a4Prog(p){const d=A4D[p.mv]||.7;return clamp(1-(p.ml||0)/d,0,1)}
const a4Feet=(w,amp,wide,lift)=>[[wide+amp*Math.sin(w),lift*Math.max(0,Math.sin(w))],[-wide-amp*Math.sin(w),lift*Math.max(0,-Math.sin(w))]];
// ---------- the poses ----------
function a4Pose(s,p,t,line){const ph=G.phase,b=P&&P.b;if(ph!='play'||!P||p.fall||p.gone)return;
 const an=p.an&&p.an.t<p.an.d?p.an:null;if(an)return;                     // throws, catches, dives, kicks keep their own
 if(G.cel&&G.cel.p)return;
 const A=s.A,sp=Math.hypot(p.vx||0,p.vy||0),mv=p.ml>0?p.mv:null,k=mv?a4Prog(p):0,w=t*8.5+p.i*1.37,sn=Math.sin(w),car=b&&b.st=='carry'&&b.c===p;
 // ----- ball carrier: truck and hurdle (jukes, spins and stiff arms already move) -----
 if(car){
  if(p.trk>0){s.d=1.5;s.l=2.1;A[1]=[[1.5,6.5],[2.3,7.6]];A[0]=[[-.1,6.5],[.9,7]];s.ball=0}
  else if(p.hrd>0||(p.hrdL||0)>0){const lift=p.hrd>0?1:.4;s.F=[[1.4,1.8*lift],[-.7,1.2*lift]];s.d=.3;s.l=1.1;A[0]=[[1.3,8.2],[2.4,8.8]]}
  return}
 // ----- the line fight -----
 const o=p.eng;
 if(o){const dfn=p.s=='D',pop=(p.a4pop||0)>0?a4S(p.a4pop/.25):0;
  if(dfn){// rusher
   s.d=1.1;s.l=1.5;A[1]=[[1.7,7.2+.3*sn],[2.9,7.1+.35*sn]];A[0]=[[1.4,6.9-.3*sn],[2.6,6.8-.35*sn]];s.F=a4Feet(t*9+p.i,.5,1,.3);
   if(mv=='bull'){const dr=a4S(Math.min(1,k*2.2));s.d=a4L(1.1,2,dr);s.l=a4L(1.5,2.5,dr);A[1]=[[2,7],[3.6,7.2]];A[0]=[[1.8,6.8],[3.4,6.9]];s.F=a4Feet(t*17+p.i,.9,1.2,.45)}
   else if(mv=='swim'){A[0]=a4K([[0,[[1.4,6.9],[2.6,6.8]]],[.3,[[1.9,7.9],[3.3,7.2]]],[.6,[[1.6,7.4],[2.8,6.6]]],[1,[[.9,6.6],[1.4,5.6]]]],k);
    A[1]=a4K([[0,[[1.7,7.2],[2.9,7.1]]],[.3,[[.3,6.8],[-.5,6]]],[.62,[[1.2,9.8],[2.1,11.6]]],[1,[[1.9,8],[3.2,6.3]]]],k);s.l=a4L(1.2,2,a4S((k-.5)*2));s.d=1}
   else if(mv=='rip'){A[1]=a4K([[0,[[1.7,7.2],[2.9,7.1]]],[.3,[[.4,6],[1.1,4.7]]],[.65,[[1.7,6.8],[2.7,8.6]]],[1,[[1,8.9],[1.3,10.9]]]],k);A[0]=[[1.6,7],[2.8,6.8]];
    s.d=a4L(1.7,.9,a4S(k));s.l=a4L(1.2,2,a4S(k))}
   else if(mv=='spin'){A[1]=[[.7,7.4],[1.2,8.2]];A[0]=[[.5,7.2],[1,8]];s.d=.9;s.l=.6;s.F=a4Feet(t*14,.7,.8,.5)}}
  else{// blocker
   s.d=1.6;s.l=1.1;A[1]=[[1.5,7.5+.25*sn],[2.6,7.8+.2*sn]];A[0]=[[1.3,7.3-.25*sn],[2.4,7.5-.2*sn]];s.F=a4Feet(t*6+p.i,.35,1.3,.15);
   if(mv=='anchor'){const sk=a4S(Math.min(1,k*2.5));s.d=a4L(1.6,2.7,sk);s.l=a4L(1.1,.2,sk);s.F=[[1.8,0],[-1.9,0]];A[1]=[[1.9,7.2],[3.1,7.3]];A[0]=[[1.7,7],[2.9,7.1]]}
   else if(mv=='punch'){const e=Math.sin(Math.PI*Math.min(1,k*2));A[1]=[[1.6+.5*e,7.6],[2.4+1.5*e,7.8]];A[0]=[[1.4+.5*e,7.4],[2.2+1.5*e,7.6]];s.l=1+.7*e;s.d=1.4}
   else if(mv=='slide'){s.F=a4Feet(t*20,.8,1.1,.5);s.d=1.9;A[1]=[[1.3,7.4],[2.3,7.6]];A[0]=[[1.1,7.2],[2.1,7.4]]}}
  if(pop>0){A[1]=a4A(A[1],[[1.9,7.7],[3.4,7.9]],pop);A[0]=a4A(A[0],[[1.7,7.5],[3.2,7.7]],pop);s.l+=.5*pop}
  return}
 // ----- receivers' moves (before the catch) -----
 if(mv=='fake'){const sw=Math.sin(k*Math.PI*2);s.l=1.4*sw;s.d=.8+.7*Math.abs(sw);A[0]=[[-.9,6.3],[-1.6,5]];A[1]=[[1.7,6.3],[2.6,5]];return}
 if(mv=='burst'){s.l=Math.max(s.l,2);s.d=Math.max(s.d,.8);return}
 if(mv=='release'){A[1]=a4K([[0,[[1.4,8.2],[2.4,9.4]]],[.5,[[1.6,6.8],[2.9,6]]],[1,[[.6,6.4],[.2,5.2]]]],k);A[0]=a4K([[0,[[1.2,7.2],[2.2,7.6]]],[.35,[[1.2,8.3],[2.2,9.3]]],[.85,[[1.5,6.6],[2.7,5.8]]],[1,[[.4,6.8],[.6,5.6]]]],k);s.d=1;s.l=1.2;return}
 // ----- the ball in the air: receivers reach for it, defenders swat at it -----
 if(b&&b.st=='air'){const left=b.T-b.t,near=b.tgt===p||Math.hypot(p.x-b.tx,p.y-b.ty)<2.6;
  if(near&&left<.7){const r=a4S(1-left/.7);
   if(p.s==P.off[0].s){const hi=b.tgt===p&&P.def.some(d=>!d.fall&&Math.hypot(d.x-b.tx,d.y-b.ty)<1.3);
    const to=hi?[[[.4,10.8],[.8,13.2]],[[1,10.8],[1.4,13]]]:[[[1.3,8.6],[2.5,9.8]],[[1.5,8.8],[2.8,10]]];   // high point in traffic, hands out in front otherwise
    A[0]=a4A([[.4,6.9],[.8,5.6]],to[0],r);A[1]=a4A([[1,6.9],[1.4,5.6]],to[1],r);s.l=a4L(s.l,hi?.3:.9,r);s.ball=-1}
   else{A[1]=a4A([[1,7],[1.6,6]],[[1.3,9.9],[2.3,12]],r);A[0]=[[.6,7.4],[.3,6.3]];s.l=a4L(s.l,1.3,r);s.ball=-1}
   return}}
 // ----- defenders: pass rush, getting hands up, reaching for the tackle -----
 if(p.s!=P.off[0].s||(b&&b.st=='carry'&&b.c&&b.c.s!=p.s)){
  const c=b&&b.st=='carry'?b.c:null;
  if(c&&c.s!=p.s&&!(p.stun>0)&&!(p.bite>0)){const dd=dist(p,c);if(dd<2.6){const r=a4S((2.6-dd)/1.4);s.l=a4L(s.l,1.6,r);s.d=a4L(s.d,1.2,r);
    A[1]=a4A(A[1],[[1.9,6.4],[3.4,5.6]],r);A[0]=a4A(A[0],[[1.6,6],[3.1,5.1]],r);return}}
  if(p.rush&&b&&(b.st=='qb'||b.st=='pre')&&p.s=='D'){const q=P.off[0],dq=dist(p,q);
   if(dq<5&&(P.aim||(P.pump||0)>0)){A[1]=[[1,10.2],[1.4,12.6]];A[0]=[[.4,10.1],[.6,12.4]];s.l=.4;return}   // hands up to bat the pass
   if(sp>.6){A[1]=[[1.4,7.6+.25*sn],[2.4,8.2]];A[0]=[[1.1,7.3-.25*sn],[2.1,7.8]];s.l=Math.max(s.l,1.3);return}}}
 // ----- offensive linemen before contact: kick-step into the pass set -----
 if(line&&p.s==P.off[0].s&&!P.run&&!P.scr&&b&&(b.st=='qb'||b.st=='pre')&&sp<4){s.d=1.7;s.l=.5;s.F=a4Feet(t*7+p.i,.3,1.5,.2);A[1]=[[1.3,7.3],[2.2,7.7]];A[0]=[[1.1,7.1],[2,7.5]]}}
// The arm positions above are written as if the shoulder sat where it does standing up. Move them to where the shoulder
// really is (after crouching and leaning) and lengthen the reach, so the hands get out past the pads and read on screen.
function a4Rebase(s,line){const fe=line?1.4:1.25,fh=line?1.45:1.3;for(let j=0;j<2;j++){const N=[j?.7:-.5,8.3],S=[(j?.7:-.5)+s.l*.75,8.3-s.d],E=s.A[j][0],H=s.A[j][1],
 e=[S[0]+(E[0]-N[0])*fe,S[1]+(E[1]-N[1])*fe];s.A[j]=[e,[e[0]+(H[0]-E[0])*fh,e[1]+(H[1]-E[1])*fh]]}}
{const _po=pose;pose=function(p,t,line){const s=_po(p,t,line);try{if(a4On()&&s&&s.A){const b0=JSON.stringify(s.A);a4Pose(s,p,t,line);
 if(JSON.stringify(s.A)!==b0&&!(P&&P.b&&P.b.st=='carry'&&P.b.c===p))a4Rebase(s,line)}}catch(e){console.error(e)}return s}}
// ---------- body turns: the rusher's spin and the bull rush's lowered shoulder ----------
{const _sp=sprite;sprite=function(p,t){if(!a4On()||!P||G.phase!='play'||p.gone||p.fall||!(p.ml>0)||!p.eng&&p.mv!='spin'||p.jm)return _sp(p,t);
 const k=a4Prog(p),s=P2(p.x,p.y),fa=p.fa;let rot=0,sxk=1;
 if(p.mv=='spin'&&p.s=='D'){const a=k*Math.PI*2;sxk=.35+.65*Math.abs(Math.cos(a));if(Math.cos(a)<0)p.fa=fa+Math.PI}
 else if(p.mv=='bull'&&p.s=='D')rot=(Math.cos(fa)>=0?1:-1)*.16*Math.sin(Math.PI*k);
 else if(p.mv=='anchor'&&p.s=='O')rot=-(Math.cos(fa)>=0?1:-1)*.08*Math.sin(Math.PI*Math.min(1,k*1.4));
 else return _sp(p,t);
 X.save();X.translate(s[0],s[1]);X.rotate(rot);X.scale(sxk,1);X.translate(-s[0],-s[1]);try{return _sp(p,t)}finally{p.fa=fa;X.restore()}}}
// ---------- timing: the pop at first contact, and dust when linemen meet or someone gets free ----------
{const _st=step;step=function(dt){_st(dt);try{if(!a4On()||!P||G.phase!='play')return;
 P.off.concat(P.def).forEach(p=>{if(p.a4pop>0)p.a4pop-=dt;const e=p.eng||null;
  if(e&&p._a4e!==e){p.a4pop=.25;if(p.s=='O'&&typeof puff=='function')puff((p.x+e.x)/2,(p.y+e.y)/2,3,.6)}
  else if(!e&&p._a4e&&p.s=='D'&&!p.fall&&typeof puff=='function')puff(p.x,p.y,4,.9);
  p._a4e=e})}catch(e){console.error(e)}}}
{const _sn=snap;snap=function(...a){const r=_sn.apply(this,a);try{if(P)P.off.concat(P.def).forEach(p=>{p._a4e=null;p.a4pop=0})}catch(e){}return r}}
// ---------- the yellow words: hidden for anything that is now animated ----------
{const _lh=typeof lwHide=='function'?lwHide:()=>false;lwHide=function(p){try{if(a4On()&&p&&A4H.has(p.mv))return true}catch(e){}return _lh(p)}}
