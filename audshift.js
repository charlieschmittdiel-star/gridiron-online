'use strict';
// Audible shifts (football). When you audible at the line (change the play after it is called), the players no longer
// jump to their new spots: they shift over. Receivers, tight ends and backs jog across to the new formation, and the
// defenders who adjust to it (a corner following his man, a linebacker sliding over to the new strength) shuffle
// over too. With "Audibles stay in formation" on, an audible can now go to a similar formation (see pclock.js), so a
// tight end flexing out to make trips or a back splitting out wide walks out there in front of you.
// Like the run to the line (runin.js) it is only a picture: the players really are at their new spots the moment you
// audible, and snapping before they are set just finishes the shift.
// An audible costs time: COST seconds come off the play clock, and off the game clock when it is running.
// The defense cannot answer your audible by itself: after one, it stays exactly where it is (no shifting over with
// your receivers, no new call) unless the CPU spends a defensive audible of its own (a few per half).
// The audible itself is acted out too:
//  - the quarterback comes up out of his stance, cups his hands and yells the check down the line ("Kill! Kill!",
//    "Omaha!"...), then points it out and taps his helmet before he settles back in
//  - when the defense audibles back, the middle linebacker answers a beat later: he waves an arm over his head to get the defense's attention, calls
//    out what he sees ("Trips! Trips!", "Empty! Empty!"...) and points the defense over
// Both are only pictures, like the shift (the call has a speech bubble over each player for a moment).
// Wraps chg(), applyPlay(), applyDef(), matchFormation(), draw() and pose(); the original code stays as it was.
const AUDX={on:0,sh:null,an:null,
 OFF:3.4,DEF:3.1,          // shift speed in yards per second (a jog across, a defensive shuffle)
 MIN:.6,CAP:1.5,           // even a one-step shift takes this long; nobody takes longer than CAP (seconds)
 COST:4,                   // game seconds an audible takes
 DAUD:3};                  // defensive audibles the CPU gets each half
// an audible is a play change through chg() when a play was already called
{const _cg=chg;chg=function(fn,...a){const was=!!(G&&G.called&&G.phase=='pre'&&P);AUDX.on=was?1:0;AUDX.dc=false;let done=false;
  // the capture runs in pclock.js / tempo.js only look at what the play would be; the real call is the audible
  const f=was?(...x)=>{if(!AUD.cap&&!NHC.cap){done=true;if(G.poss=='U')P.dfrz=true}return fn(...x)}:fn;
  try{const r=_cg.call(this,f,...a);if(done)audxClock();return r}finally{AUDX.on=0}}}
function audxClock(){if(G.tut||G.prac||G.drill)return;const s=AUDX.COST;let took=false;
  if(feat('pclock')&&!pclAuto()){if(P.pcl==null){P.pcl=PCL_LEN;P.pcR=G.run}P.pcl=Math.max(0,P.pcl-s);took=true}
  if(G.run){const was=G.clk;G.clk=Math.max(0,was-s);took=true;
    if((G.q==2||G.q==4)&&!G['w'+G.q]&&was>120&&G.clk<=120){G['w'+G.q]=1;G.clk=120;G.run=false;if(feat('pclock')){P.pcl=PCL_LEN;P.pcR=false;P.pcF=0}G.msg='Audible! Two-minute warning. The clock is stopped.';ui();return}
    if(G.clk<=0){G.clk=0;P.over=1;P.ranoff=1;G.msg='Time runs out during the audible.';G.phase='post';G.pt=1.4;G.next='same';G.nl=P.L;ui();return}}
  G.msg='Audible!'+(took?` ${s} s off the clock.`:'')+(AUDX.dc?' The defense audibles too.':'');ui()}
// after your audible the defense is stuck where it is: no sliding over with your receivers, no new call on its own.
// Calling a defense (applyDef: the CPU's audible, or player 2's pick) is an audible of its own, so that one moves them.
{const _mf=matchFormation;matchFormation=function(...a){if(P&&P.dfrz&&G.poss=='U')return;return _mf.apply(this,a)}}
{const _fa=fdAdjust;fdAdjust=function(...a){if(P&&P.dfrz)return;return _fa.apply(this,a)}}
{const _ad=applyDef;applyDef=function(...a){const f=P&&P.dfrz;if(f)P.dfrz=false;try{return _ad.apply(this,a)}finally{if(f)P.dfrz=true}}}
// the CPU defense sometimes checks to a new call of its own (smarter on harder settings); true if anyone moved
function audxDefAud(){if(G.poss!='U'||!P.dp||(typeof p2on=='function'&&p2on()))return false;
  const half=G.q<=2?1:G.q<=4?2:3;if(G.daudH!==half){G.daudH=half;G.daud=AUDX.DAUD}
  if(G.daud<1||rnd()>=.15+.4*IQ())return false;
  let n=null;try{n=fdPick()}catch(e){console.error(e)}if(!n||!DPRE[n])n=P.dpn;
  const at=P.def.map(p=>[p.x,p.y]);applyDef(n);
  if(!P.def.some((p,i)=>Math.hypot(p.x-at[i][0],p.y-at[i][1])>=.35))return false;
  G.daud--;fdHint();return true}
// note where everyone stood, let the play change, and shift whoever moved
{const _ap=applyPlay;applyPlay=function(n,...a){
  const live=AUDX.on&&G&&P&&P.off&&P.def&&G.phase=='pre'&&!G.ch&&n!==P.name;
  const old=live?audxSnap():null;
  const r=_ap.call(this,n,...a);
  if(old&&P.name===n)try{AUDX.dc=audxDefAud();audxStart(old);audxAct(n)}catch(e){console.error(e)}
  return r}}
function audxSnap(){const m=new Map();P.off.concat(P.def).forEach(p=>{
  // a player still shifting from an earlier audible starts from where he is drawn now
  const e=AUDX.sh&&AUDX.sh.P===P&&AUDX.sh.list.find(q=>q.p===p);
  if(e){const f=audxFrac(e);m.set(p,[e.x0+(e.x1-e.x0)*f,e.y0+(e.y1-e.y0)*f])}else m.set(p,[p.x,p.y])});return m}
function audxStart(old){const list=[];
 old.forEach((o,p)=>{const dx=p.x-o[0],dy=p.y-o[1],dist=Math.hypot(dx,dy);if(dist<.35)return;
  const sp=Math.min(dist/AUDX.MIN,Math.max((p.s=='O'?AUDX.OFF:AUDX.DEF)*(.94+((p.i*7)%5)*.03),dist/AUDX.CAP));
  // the offense goes on the quarterback's call, the defense reacts a beat later
  const delay=(p.s=='O'?.25:.45)+((p.i*3)%4)*.03;
  list.push({p,x0:o[0],y0:o[1],x1:p.x,y1:p.y,dist,sp,delay})});
 AUDX.sh=list.length?{P,t:0,last:0,list}:null}
const audxFrac=e=>{const s=AUDX.sh;return s?Math.max(0,Math.min(1,(s.t-e.delay)*e.sp/e.dist)):1};
// draw everyone partway there; positions, speed and facing are changed only while the picture is drawn
{const _dr=draw;draw=function(...a){const s=AUDX.sh;
  if(!s){const r=_dr.apply(this,a);audxBubbles();return r}
  if(!G||!P||s.P!==P||G.phase!='pre'||G.ch){AUDX.sh=null;return _dr.apply(this,a)}
  const now=performance.now()/1000,still=G.paused||!$('modal').hidden;
  if(!still)s.t+=Math.min(.05,s.last?now-s.last:0);s.last=now;
  const sv=[];let live=0;
  s.list.forEach(e=>{const p=e.p,f=audxFrac(e);if(f>=1||p.x!==e.x1||p.y!==e.y1)return;live++;
   sv.push([p,p.x,p.y,p.vx,p.vy]);
   const moving=s.t>=e.delay;
   p.x=e.x0+(e.x1-e.x0)*f;p.y=e.y0+(e.y1-e.y0)*f;
   p.vx=moving?(e.x1-e.x0)/e.dist*e.sp:0;p.vy=moving?(e.y1-e.y0)/e.dist*e.sp:0;p.rin=moving?1:0});
  if(!live&&s.t>2.5){AUDX.sh=null;const r=_dr.apply(this,a);audxBubbles();return r}
  try{const r=_dr.apply(this,a);audxBubbles();return r}
  finally{sv.forEach(([p,x,y,vx,vy])=>{p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.rin=0})}}}
// runin.js gives a moving player (p.rin) running legs; when it is off, give the shifting players a shuffle of their own
if(typeof RIN_SPD=='undefined'){const _ps=pose;pose=function(p,t,line){const o=_ps.apply(this,arguments);
  try{if(p&&p.rin&&o&&o.F){const sp=Math.hypot(p.vx||0,p.vy||0),w=t*(5+Math.min(sp,9)*.95)+p.i*1.7,amp=Math.min(1,sp/7);
    for(let j=0;j<2;j++){const a=w+j*Math.PI;o.F[j]=[Math.sin(a)*(1.2+amp),Math.max(0,Math.cos(a))*(.8+1.1*amp)]}o.d=Math.abs(Math.sin(w))*.32*amp}}catch(e){}
  return o}}

// ---------- the quarterback and the middle linebacker act out the audible ----------
const AUDX_QB=['Kill! Kill!','Omaha! Omaha!','Alert! Alert!','Check! Check!','Black 19! Black 19!','Red 80! Red 80!','Mike is 52!','Opposite! Opposite!'];
const audxHash=t=>{let h=7;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;return h};
function audxAct(n){const q=P.off[0],lb=P.def[5];if(!q)return;
 let lt='Check! Check!';try{if(typeof audNow=='function'&&typeof audName=='function'){const f=audName(audNow());lt=/trips/.test(f)?'Trips! Trips!':/empty/.test(f)?'Empty! Empty!':/4-wide/.test(f)?'Four wide! Nickel!':/2-back|heavy/.test(f)?'Two backs! Load up!':lt}}catch(e){}
 // a new line every time, never the same one twice in a row
 const k=audxHash(n+(G.aud||0)+(G.down||0)),prev=AUDX.an&&AUDX.an.qt;let qt=AUDX_QB[k%AUDX_QB.length];if(qt===prev)qt=AUDX_QB[(k+1)%AUDX_QB.length];
 AUDX.an={P,t0:performance.now()/1000,q,lb:AUDX.dc&&lb&&!lb.gone?lb:null,qt,lt}}
const audxT=()=>{const a=AUDX.an;if(!a)return -1;if(!G||!P||a.P!==P||G.phase!='pre'||G.ch){AUDX.an=null;return -1}const t=performance.now()/1000-a.t0;if(t>2.2){AUDX.an=null;return -1}return t};
const audxE=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)));   // 0 to 1 between two times
{const _ps=pose;pose=function(p,t,line){const o=_ps.apply(this,arguments);
  try{const a=AUDX.an;if(!a||!o||!o.A||(p!==a.q&&p!==a.lb))return o;const tt=audxT();if(tt<0)return o;
   if(p===a.q)audxQB(o,tt);else audxLB(o,tt)}catch(e){}
  return o}}
// pose coordinates: x forward (the way he faces), y up; a hand at about 10 is at his helmet, 13 is straight up
function audxQB(o,t){if(t>1.75)return;const out=1-audxE(1.45,1.75,t),up=audxE(0,.18,t)*out;
 o.d=o.d*(1-up);o.l=o.l*(1-up)-.1*up;
 if(t<.18||t>1.45){// coming up and settling back: hands drift to the chest
  o.A[0]=[[1,7.6],[1.5,8.2]];o.A[1]=[[1.1,7.6],[1.6,8.3]];return}
 if(t<.8){// hands cupped at the facemask, yelling down the line (a little bob on each word)
  const b=Math.abs(Math.sin(t*11))*.25;o.A[0]=[[1.4,8.3+b],[1.3,9.8+b]];o.A[1]=[[1.5,8.4+b],[1.4,9.9+b]];o.l=-.15;return}
 // pointing the play out (the arm pumps twice) and tapping his helmet
 const pm=Math.abs(Math.sin((t-.8)*9.5));o.A[1]=[[1.8,8.7+pm*.4],[3.3+pm*.3,9.1+pm*.9]];o.A[0]=[[1.3,9.5],[.6,10.8+Math.abs(Math.sin(t*15))*.3]]}
function audxLB(o,t){if(t<.3||t>2)return;const out=1-audxE(1.75,2,t);
 o.d=Math.max(.3,o.d*.5);
 if(t<.95){// one arm waving over his head: listen up
  const w=Math.sin((t-.3)*13);o.A[1]=[[.8,10.1],[.8+w*1.1*out,12.3*out+8*(1-out)]];o.A[0]=[[1.1,7.1],[1.6,6.3]];return}
 // both arms pointing the defense over, one after the other
 const s1=Math.sin((t-.95)*8);o.A[1]=[[1.8,8.6],[3.4,8.8+Math.max(0,s1)*.8]];o.A[0]=[[1.6,8.3],[3.1,8.1+Math.max(0,-s1)*.8]];o.l=.25*out}
// the speech bubbles, drawn over the field right after the players
function audxBubbles(){const a=AUDX.an;if(!a)return;const t=audxT();if(t<0)return;
 let ks=typeof KS=='number'?KS:1;X.save();try{X.setTransform(ks,0,0,ks,0,0);
  const fp=typeof PC=='object'&&PC.on&&typeof pcView=='function'&&pcView()=='1'?PC.focus:null;
  const r1=t>.08&&t<1.5&&a.q!==fp?audxBubble(a.q,a.qt,Math.min(1,(t-.08)*6,(1.5-t)*5),'#fff8dc'):null;
  if(a.lb&&t>.4&&t<1.9&&a.lb!==fp)audxBubble(a.lb,a.lt,Math.min(1,(t-.4)*6,(1.9-t)*5),'#e0f2fe',r1)}finally{X.restore()}}
// av: a bubble already drawn; this one goes above it if they would overlap (the sideline view lines them up)
function audxBubble(p,txt,al,bg,av){if(!p||al<=0)return null;
 let s;if(typeof PC=='object'&&PC.on&&PC.c){const v=pcCS(p.x,p.y,2.75);if(v[2]<1)return;s=pcSP(v)}else s=P2(p.x,p.y,2.75);if(!s||s[0]<-60||s[0]>W+60||s[1]<-20||s[1]>H+20)return;
 X.globalAlpha=al;X.font='bold 12px "Trebuchet MS",sans-serif';const w=X.measureText(txt).width+14,h=20,x=Math.round(s[0]-w/2);let y=Math.round(s[1]-h-8),tail=7;
 if(av&&x<av.x+av.w&&x+w>av.x&&y<av.y+av.h+2&&y+h>av.y-2){const ny=av.y-h-6;tail+=y-ny;y=ny}
 X.fillStyle='rgba(0,0,0,.35)';X.fillRect(x+2,y+2,w,h);X.fillStyle=bg;X.strokeStyle='#111827';X.lineWidth=1.5;
 X.beginPath();X.moveTo(x+4,y);X.lineTo(x+w-4,y);X.quadraticCurveTo(x+w,y,x+w,y+4);X.lineTo(x+w,y+h-4);X.quadraticCurveTo(x+w,y+h,x+w-4,y+h);
 X.lineTo(s[0]+5,y+h);X.lineTo(s[0],y+h+tail);X.lineTo(s[0]-3,y+h);X.lineTo(x+4,y+h);X.quadraticCurveTo(x,y+h,x,y+h-4);X.lineTo(x,y+4);X.quadraticCurveTo(x,y,x+4,y);X.closePath();X.fill();X.stroke();
 X.fillStyle='#111827';X.textAlign='center';X.textBaseline='middle';X.fillText(txt,s[0],y+h/2+1);X.textAlign='left';X.textBaseline='alphabetic';X.globalAlpha=1;return{x,y,w,h}}
