'use strict';
// Lefties and righties (Hardwood Lab). Every player is left-handed or right-handed: about 1 in 8 is a lefty. Players
// made before this update get theirs from their id (so it never changes); the player you create for a career picks his
// own (the new "Hand" choice on the career page). Street games in the Neighborhood bring your career player's hand.
//  Looks (Players 2.0): he picks the ball up and starts every dribble in his strong hand, a crossover or behind-the-back
//    moves it to the other hand and it stays there (h-hands.js), and jump shots, floaters, layups and one-hand dunks go
//    up with his strong hand (a lefty's layup also drives the other knee).
//  Play: shots on the move going to his weak hand (a righty driving left, a lefty driving right) go in less often,
//    layups most of all; layups going to his strong hand are a little easier. The ball in his weak hand is easier to
//    steal (his handle counts 7 lower for a reach).
//  The player page says "Left-handed" or "Right-handed".
// Switch: "Lefties and righties" (Rules & realism). Off: everyone plays and looks the way they did before.
// Wraps hStep, m3BallDX, poseOf, makeProb, stealTry, playerUI, careerCreateHTML, careerGo and careerGoCollege.
// Load it after h-hands.js and h-hl.js. hoops/street.html loads it too.
const HL={pct:12,weakHan:7,lat:.4,last:null};
function hdOf(p){if(!p)return'R';if(p.hd=='L'||p.hd=='R')return p.hd;const id=+p.id||0;if(!id)return'R';
 let h=Math.imul(id,2654435761)>>>0;h^=h>>>13;h=Math.imul(h,1274126177)>>>0;h=(h^(h>>>16))>>>0;return h%100<HL.pct?'L':'R'}
{const add=[['On the court','lefties','Lefties and righties','Every player is left-handed or right-handed. He dribbles and shoots with his strong hand, shots going to his weak hand are harder, and the ball in his weak hand is easier to steal.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='rules');if(c&&!c[2].split(' ').includes('lefties'))c[2]+=' lefties'}catch(e){}
const hlOn=()=>feat('lefties');
// ---------- which hand the ball is in ----------
// e.bhA: 'L' or 'R', the hand the ball is in. A new ball handler starts in his strong hand; a crossover (or a
// behind-the-back) moves it across.
function hlTrack(){const b=G&&G.b;if(!b)return;const h=b.st=='held'?b.h:null;
 if(h!==HL.last){if(h){h.bhA=hdOf(h.p);h._hlAct=h.act;h._hlFrom=h.bhA}HL.last=h}
 if(!h)return;const k=h.act&&h.act.k;if(k=='cross'&&h.act!==h._hlAct){h._hlAct=h.act;h._hlFrom=h.bhA;h.bhA=h.bhA=='R'?'L':'R'}}
{const _st=hStep;hStep=function(...a){const r=_st.apply(this,a);try{if(hlOn())hlTrack()}catch(e){}return r}}
// the drawing: h-hands.js keeps e.bh (1 = the hand on the side he faces). Set it from the real hand each time, so
// turning around keeps the ball in the same hand, and h-hands.js doesn't swap it a second time on a crossover.
{const _bd=m3BallDX;m3BallDX=function(e){try{if(e&&hlOn()&&G&&G.b&&G.b.st=='held'&&G.b.h===e){if(!e.bhA)e.bhA=hdOf(e.p);
   const face=Math.cos(e.fa||0)>=0?1:-1,LD=face>0?'R':'L',rel=A=>A===LD?1:-1;
   e._bhA=e.act;e.bh=rel(e.bhA);if(e.act&&e.act.k=='cross'&&e.act===e._hlAct)e._bhS=rel(e._hlFrom||e.bhA)}}catch(err){}return _bd(e)}}
// shots, layups and one-hand dunks with the strong hand: swap the two arms' jobs (each keeps its place next to its own
// shoulder), and for a layup the knee drive too
{const _po=poseOf;poseOf=function(e,o){const P0=_po.apply(this,arguments);try{if(!P0||!P0.hand||!e||!e.p||!o||!hlOn())return P0;
   const k=e.act&&e.act.k,b=G&&G.b,myShot=b&&b.sh===e&&b.st=='shot',lay=k=='lay'||(myShot&&b.typ=='rim'&&e.act&&e.act.t<.9),dk=k=='dunk'||(e.dk&&(e.z||0)>.5);
   if(!(k=='shot'||lay||dk)||(e.dk&&e.dk.hang>0))return P0;
   const face=o.face,LD=face>0?'R':'L',OF=face>0?'L':'R';if(hdOf(e.p)===LD)return P0;
   const sh=2*face*.1*o.H*(o.wf||1),a=P0.hand[LD],c=P0.hand[OF];if(!a||!c)return P0;
   P0.hand[OF]=[a[0]-sh,a[1]];P0.hand[LD]=[c[0]+sh,c[1]];if(P0.eb){const t=P0.eb[LD];P0.eb[LD]=P0.eb[OF];P0.eb[OF]=t}if(P0.flick===LD)P0.flick=OF;
   if(lay&&P0.foot&&P0.foot[LD]&&P0.foot[OF]){const t=P0.foot[LD];P0.foot[LD]=P0.foot[OF];P0.foot[OF]=t}}catch(err){}return P0}}
// ---------- play ----------
// moving across the line to the hoop: which way, compared with his strong hand (+1 = toward it, -1 = toward his weak hand)
function hlSide(e,hx){const sp=Math.hypot(e.vx||0,e.vy||0);if(sp<4||hx==null)return 0;let fx=hx-e.x,fy=25-e.y;const fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;
 return(fx*e.vy-fy*e.vx)/sp*(hdOf(e.p)=='R'?1:-1)}
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp.apply(this,arguments);try{if(!hlOn()||!r||!e||!e.p||r.typ=='dunk')return r;
   const s=hlSide(e,info&&info.hx);if(s<-HL.lat){const k=Math.min(1,.5+(-s-HL.lat)/.4);r.p=clamp(r.p-(r.typ=='rim'?.06:.035)*k,.02,.97);r.weak=1}
   else if(s>HL.lat&&r.typ=='rim')r.p=clamp(r.p+.015,.02,.97)}catch(err){}return r}}
{const _sr=stealTry;stealTry=function(d,...a){let h=null,dn=0;try{const b=G&&G.b;h=b&&b.st=='held'?b.h:null;if(hlOn()&&h&&h.p&&h.p.sk&&h.bhA&&h.bhA!==hdOf(h.p)){dn=HL.weakHan;h.p.sk.han-=dn}}catch(e){}
  try{return _sr.call(this,d,...a)}finally{if(dn)h.p.sk.han+=dn}}}
// ---------- the player page and the career page ----------
{const _pu=playerUI;playerUI=function(id,...a){const r=_pu.call(this,id,...a);try{const p=R.pl.find(q=>q.id===id),m=$('modal'),el=m&&m.querySelector('.ph p');
   if(p&&el&&!el.querySelector('.hdtag'))el.insertAdjacentHTML('beforeend',` · <span class="hdtag"${hdOf(p)=='L'?' style="color:#fbbf24"':''}>${hdOf(p)=='L'?'Left':'Right'}-handed</span>`)}catch(e){}return r}}
if(typeof careerCreateHTML=='function'){const _cc=careerCreateHTML;careerCreateHTML=function(...a){const h=_cc.apply(this,a);try{if(h.includes('id="chd"'))return h;
  return h.replace('<label>Number',`<label>Hand <select id="chd"><option value="R">Right-handed</option><option value="L">Left-handed</option></select></label><label>Number`)}catch(e){return h}}}
['careerGo','careerGoCollege'].forEach(n=>{const f=window[n];if(typeof f!='function')return;window[n]=function(...a){let v=null;try{const s=$('chd');v=s&&s.value}catch(e){}
  const r=f.apply(this,a);try{if((v=='L'||v=='R')&&R&&R.car){const p=R.pl.find(q=>q.id===R.car.id);if(p){p.hd=v;hSave()}}}catch(e){}return r}});
