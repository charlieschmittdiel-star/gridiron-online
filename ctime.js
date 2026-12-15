'use strict';
// Timed catches in career mode.
// When you are a receiver (WR, TE or RB) in a player career and a pass is in the air to you, press Space (or the
// Catch button on a touch screen) as the ball gets to you:
//  PERFECT (right as it arrives): a much surer catch, and you can stretch a little farther for a ball thrown a bit off
//  GOOD (a moment early or late): a surer catch
//  EARLY / LATE (well off): you fight the ball and it's harder to hang on to
//  Not pressing at all: the catch works exactly as before.
// A bar at the top of the screen shows the ball coming in, with the green zone where it arrives.
// Wraps CR (the catch rating), resolve, hit, moveBar and draw. All numbers are in CTM.
{const add=[['Career','ctime','Timed catches','In a player career as a receiver, press Space (or Catch) as the ball arrives. Perfect timing makes the catch much surer and lets you reach a little farther; badly mistimed makes it harder.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const CTM={perfect:.07,good:.17,   // seconds from the moment the ball arrives
 bonus:{perfect:45,good:15,bad:-20},   // change to the catch rating while the catch is decided
 reach:{perfect:3.4,good:2.9},        // yards: how far off a throw you can still get to with this timing (normally 2.4)
 txt:{perfect:['PERFECT CATCH TIMING','#4ade80'],good:['GOOD TIMING','#a3e635'],early:['TOO EARLY','#fb923c'],late:['TOO LATE','#fb923c']}};
const ctOn=()=>feat('ctime')&&typeof CAR=='function'&&CAR()&&!!P&&G&&G.poss=='U'&&!(typeof autoMode=='function'&&autoMode());
// the pass in the air to you, if there is one
function ctMine(){if(!ctOn())return null;const me=careerMe(),b=P.b;if(!me||me===P.off[0]||!P.off.includes(me))return null;return b.st=='air'&&b.tgt===me?{me,b}:null}
let CTG=null;   // the grade being used while the catch is decided
function ctGrade(c){if(!c)return null;const d=c.t-c.T;if(Math.abs(d)<CTM.perfect)return'perfect';if(Math.abs(d)<CTM.good)return'good';return d<0?'early':'late'}
function catchPress(){const m=ctMine();if(!m)return false;const b=m.b;if(b.ctc)return true;   // one try per pass
 b.ctc={t:b.t,T:b.T};const g=ctGrade(b.ctc);b.ctc.g=g;P.ctFx={txt:CTM.txt[g][0],col:CTM.txt[g][1],end:performance.now()+1200};return true}
// the catch rating: better or worse while this catch is decided
{const _cr=CR;CR=function(r,tight){const v=_cr(r,tight);if(!CTG||!r||!P||r!==P.b.tgt)return v;const k=CTG=='perfect'||CTG=='good'?CTM.bonus[CTG]:CTM.bonus.bad;return v+k}}
// jump balls on deep throws: good timing helps you win the leap too (the jump rating, or skill on old saves)
{const _fs=fs;fs=function(p,k){const v=_fs(p,k);if(!CTG||!p||!P||p!==P.b.tgt||k!='jmp')return v;return v+(CTG=='perfect'?28:CTG=='good'?12:-12)}}
{const _rs=resolve;resolve=function(...a){const b=P&&P.b,r=b&&b.tgt;if(!CTG||!r||!r.sk||DS2())return _rs.apply(this,a);const sk=r.sk;r.sk=Object.assign({},sk,{skl:(sk.skl||60)+(CTG=='perfect'?40:CTG=='good'?18:-18)});try{return _rs.apply(this,a)}finally{r.sk=sk}}}
{const _rs=resolve;resolve=function(...a){const b=P&&P.b;if(!b||b.st!='air'||!b.ctc||!ctOn())return _rs.apply(this,a);
  const r=b.tgt,me=careerMe();if(!r||r!==me)return _rs.apply(this,a);const g=b.ctc.g,l={x:b.tx,y:b.ty},rd=dist(r,l);let sv=null;
  // a well-timed grab can reach a ball thrown a little off
  const reach=CTM.reach[g];if(reach&&rd>2.4&&rd<reach){sv=[r.x,r.y];const k=(rd-2.2)/rd;r.x+=(l.x-r.x)*k;r.y+=(l.y-r.y)*k}
  CTG=g;let out;try{out=_rs.apply(this,a)}finally{CTG=null}
  const caught=P.b.st=='carry'&&P.b.c===r;if(sv&&!caught){r.x=sv[0];r.y=sv[1]}
  if(caught&&(g=='perfect'||g=='good'))G.msg=g=='perfect'?'Perfect timing! Secured it.':'Good timing. Caught it.';
  else if(!caught&&(g=='early'||g=='late')&&!/INTERCEPT|Picked/i.test(G.msg||''))G.msg=`Mistimed the catch (${g})`;
  return out}}
// Space (and the Catch button) in the receiver controls
{const _h=hit;hit=function(k){if((k==' '||k=='catchk')&&$('modal').hidden&&catchPress())return;if(k=='catchk')return;return _h(k)}}
if(typeof KA!='undefined'&&!KA.some(a=>a[0]=='catch'))KA.push(['catch','wr','Catch (time it as the ball arrives)',' ',' ']);
// a Catch button on the touch move bar while you're running a route
if(typeof moveBar=='function'){const _mb=moveBar;moveBar=function(...a){const r=_mb.apply(this,a);try{const el=$('mv');if(el&&feat('ctime')&&typeof CAR=='function'&&CAR()){const wr=el.querySelector('[data-k="z"]')&&el.querySelector('[data-k="c"]')&&!el.querySelector('[data-k="v"]')&&G.poss=='U'&&P.b.st!='carry'&&P.b.st!='qb';
   const has=el.querySelector('[data-k="catchk"]');if(wr&&!has)el.insertAdjacentHTML('afterbegin','<button data-k="catchk" style="border-color:#22c55e">Catch</button>');else if(!wr&&has)has.remove()}}catch(e){}return r}}
// ---------- the timing bar ----------
function ctDraw(){const m=ctMine(),fx=P&&P.ctFx;if(fx)fx.t=(fx.end-performance.now())/1000;if(!m&&!(fx&&fx.t>0))return;const ks=typeof KS=='number'?KS:1,cw=X.canvas.width/ks;X.save();X.setTransform(ks,0,0,ks,0,0);
 const w=Math.min(320,cw*.5),x=cw/2-w/2,y=58;
 if(m){const b=m.b,T=b.T||1,k=Math.min(1.15,b.t/T),X0=v=>x+w*Math.min(1,v/1.15);X.fillStyle='rgba(15,23,42,.85)';X.fillRect(x-8,y-18,w+16,36);
  X.fillStyle='#e2e8f0';X.font='800 11px system-ui,sans-serif';X.textAlign='center';X.textBaseline='middle';X.fillText(b.ctc?'CATCH':'CATCH: press Space / Catch as it arrives',cw/2,y-9);
  X.fillStyle='#334155';X.fillRect(x,y,w,6);const gw=CTM.good/T,pw=CTM.perfect/T;X.fillStyle='rgba(163,230,53,.6)';X.fillRect(X0(1-gw),y,X0(1+gw)-X0(1-gw),6);X.fillStyle='#22c55e';X.fillRect(X0(1-pw),y,X0(1+pw)-X0(1-pw),6);
  X.fillStyle='#8b5a2b';X.beginPath();X.ellipse(X0(k),y+3,6,4,0,0,7);X.fill();if(b.ctc){X.fillStyle='#fff';X.fillRect(X0(b.ctc.t/T)-1,y-3,2,12)}}
 if(fx&&fx.t>0){X.globalAlpha=Math.min(1,fx.t*2);X.font='900 16px system-ui,sans-serif';X.textAlign='center';X.textBaseline='middle';const tw=X.measureText(fx.txt).width+18;X.fillStyle='rgba(15,23,42,.85)';X.fillRect(cw/2-tw/2,y+14,tw,24);X.fillStyle=fx.col;X.fillText(fx.txt,cw/2,y+26)}
 X.restore()}
{const _dr=draw;draw=function(){_dr();try{if(feat('ctime')&&P&&G&&typeof CAR=='function'&&CAR())ctDraw()}catch(e){}}}
