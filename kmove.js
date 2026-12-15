'use strict';
// Move during kickoffs and punts (football), one switch on the Game features page.
//  - Receiving a kickoff or a punt: while the ball is in the air you steer the returner with WASD. Let go of the keys
//    and he runs under the ball on his own, exactly like before. A yellow ring on the grass shows where it comes down.
//  - If your returner is not under the ball when it lands, it bounces loose: run to it to pick it up (or let go of the
//    keys and he goes for it). If a coverage man reaches it first, the ball is downed right there.
//  - Kicking off or punting: once the ball is snapped (punts) or kicked (kickoffs) you control a coverage man.
//    Space switches to the coverage man nearest the ball. You keep the same player when the return starts.
// Wraps step(), kickTick(), kickTap(), kReturn(), drawField() and pcField(); the original code stays as it was.
{const add=[['On the field','kmove','Move during kickoffs and punts','On by default. While a kickoff or punt is in the air you control a player. Receiving: steer the returner under the ball with WASD (let go and he runs there by himself; a yellow ring shows where it lands). If he is not under it, it bounces loose and he has to pick it up, and the coverage can down it first. Kicking: you run down with a coverage man, and Space switches to the one nearest the ball.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=FCATS.find(c=>c[0]=='kick');if(c&&!c[2].split(' ').includes('kmove'))c[2]+=' kmove'}catch(e){}}
const KM_R=2.6;               // how close (yards) the returner must be to catch the ball cleanly
const KM_COV=[1,3,2,4,6,7,8,9,10,5];
// can you move during kicks right now? (not in two-player games, not while the CPU plays your unit, not in drills)
function kmOK(){try{return feat('kmove')&&G&&G.live&&P&&!G.drill&&$('modal').hidden&&!(typeof p2on=='function'&&p2on())&&!(typeof autoMode=='function'&&autoMode())}catch(e){return false}}
const kmMine=p=>!!p&&(!CAR()||p.pid===R.me);
// the player you steer while a kickoff is in the air
function kmKoWho(f){if(!f||G.phase!='play')return null;if(G.poss=='U')return kmMine(f.ret)?f.ret:null;if(CAR())return null;return cd&&P.def.includes(cd)?cd:null}
// the player you steer during a punt (kick phase): the returner when the CPU punts, a coverage man when you punt
function kmPuntWho(kk){if(!kk||kk.kind!='punt'||G.phase!='kick'||kk.blk||!['snap','plant','fly'].includes(kk.st))return null;
 if(G.poss=='C'){if(kk.stc=='fgb')return null;const r=P.def[9];return kmMine(r)?r:null}
 if(CAR())return null;if(kk.kmGi==null)kk.kmGi=1;return P.off[kk.kmGi]||null}
// the auto-run already moved him this frame: put him back (spot, facing, stamina) before your input moves him
const kmSave=p=>[p.x,p.y,p.fa,p.stm,p.vx,p.vy],kmLoad=(p,s)=>{p.x=s[0];p.y=s[1];p.fa=s[2];p.stm=s[3];p.vx=s[4];p.vy=s[5]};
const kmIn=()=>{try{return inp()}catch(e){return[0,0,0]}};

// ---------- kickoffs: steer while the ball is up, then catch it or go get it ----------
{const _st=step;step=function(dt,...a){
 if(P&&P.kg&&G.phase=='play'&&!P.over){try{return kmGround(dt)}catch(e){console.error(e);kmGrab()}return}
 const f=P&&P.kf;let who=null,pre=null,iv=null;
 try{if(f&&kmOK()){who=kmKoWho(f);if(who){pre=kmSave(who);iv=kmIn();if(iv[2])f.kmS=1;
   if(who===f.ret&&f.kmS&&f.t+dt>=f.T&&Math.hypot(pre[0]-f.tx,pre[1]-f.ty)>KM_R+1)f.fc=0}}}catch(e){who=null}   // no fair catch on a ball you're not under
 const P0=P,r=_st(dt,...a);
 try{if(!who||P!==P0||G.phase!='play'||P.over)return r;
  const sp=who===f.ret?.95:1.05;
  if(P.kf===f){if(iv[2]){kmLoad(who,pre);mv(who,who.x+iv[0]*5,who.y+iv[1]*5,who.spd*sp,dt)}return r}
  // the ball came down this frame
  if(who!==f.ret||!f.kmS)return r;
  kmLoad(who,pre);if(iv[2])mv(who,who.x+iv[0]*5,who.y+iv[1]*5,who.spd*sp,dt);else mv(who,f.tx,f.ty,who.spd*.9,dt);
  if(Math.hypot(who.x-f.tx,who.y-f.ty)<=KM_R){const b=P.b;if(b&&b.st=='carry'&&b.c===who){b.x=who.x;b.y=who.y}}
  else kmLoose(who,f.tx,f.ty)}catch(e){console.error(e)}return r}}
// the ball is on the ground: whoever gets there first
function kmLoose(ret,x,y){P.b={st:'kick',x,y,z:.2};P.kg={x,y,ret,t:0};P.t=0;if(P.stR)P.stR.t0=null;
 G.msg='It bounces loose! Get to the ball before the coverage does.';ui()}
function kmGround(dt){const g=P.kg,r=g.ret,O=P.off,D=P.def,d=G.dir,b=P.b;g.t+=dt;
 const iv=kmOK()&&kmMine(r)?kmIn():[0,0,0];
 if(iv[2])mv(r,r.x+iv[0]*5,r.y+iv[1]*5,r.spd*.95,dt);else mv(r,g.x,g.y,r.spd*.95,dt);
 b.x=g.x;b.y=g.y;b.z=.15+(g.t<.7?Math.abs(Math.sin(g.t*11))*.9*(1-g.t/.7):0);
 // blockers get in the way of the nearest coverage man; a blocked man slows right down
 const held=new Set();O.forEach(o=>{if(o===r||o.gone)return;let t=null,bd=12;D.forEach(p=>{const e=dist(o,p);if(e<bd&&!held.has(p)){bd=e;t=p}});
  if(!t){o.vx=o.vy=0;return}const k=Math.hypot(g.x-t.x,g.y-t.y)||1;mv(o,t.x+(g.x-t.x)/k*1.1,t.y+(g.y-t.y)/k*1.1,o.spd,dt);if(dist(o,t)<1.5)held.add(t)});
 D.forEach(p=>{if(p.ksafe){mv(p,g.x+d*12,26.5,p.spd*.6,dt);return}mv(p,g.x,g.y,p.spd*.92*(held.has(p)?.25:1),dt)});
 if(Math.hypot(r.x-g.x,r.y-g.y)<1.3)return kmGrab();
 const cov=D.find(p=>!p.ksafe&&Math.hypot(p.x-g.x,p.y-g.y)<1);if(cov)return kmDowned(g.x);
 if(g.t>8)kmGrab()}
function kmGrab(){const g=P.kg;if(!g)return;const r=g.ret;P.kg=null;r.x=g.x;r.y=g.y;P.b={st:'carry',c:r,x:r.x,y:r.y};P.t=0;
 G.msg=G.poss=='U'?'Scooped it up! Run it back.':'He picks it up. Chase him down!';ui()}
function kmDowned(x){const g=P.kg;P.kg=null;const d=G.dir,own=d>0?10:110;endPlay('tackle',x);
 try{if((x-own)*d>0&&P.over)G.msg=`Downed by the coverage at the ${Math.round(Math.abs(G.nl-own))}.`;ui()}catch(e){}}

// ---------- punts: steer in the kick phase ----------
{const _kt=kickTick;kickTick=function(dt,...a){const kk=P&&P.kk,P0=P;let who=null,pre=null,iv=null;
 try{if(kk&&kmOK()){who=kmPuntWho(kk);if(who){pre=kmSave(who);iv=kmIn();if(G.poss=='C'&&cd!==who&&P.def.includes(who))cd=who;
   if(kk.st=='fly'&&!kk.kmHint){kk.kmHint=1;G.msg=G.poss=='C'?'Punt is up! WASD to get under it'+(typeof fcAvail=='function'&&fcAvail()?' · F for a fair catch':'')+'.':'Punt is up! Run down and cover it · Space switches player.';ui()}}}}catch(e){who=null}
 const r=_kt(dt,...a);
 try{if(!who||P!==P0||G.phase!='kick')return r;
  if(iv[2]){kk.kmS=1;kmLoad(who,pre);mv(who,who.x+iv[0]*5,who.y+iv[1]*5,who.spd*(G.poss=='C'?.95:1.02),dt)}
  if(G.poss=='C'){kk.kmPos=[who.x,who.y];
   // a fair catch only counts if you are under the ball
   if(kk.st=='fly'&&kk.kmS&&kk.fcCall&&kk.lx!=null&&kk.t+dt>=kk.T&&Math.hypot(who.x-kk.lx,who.y-kk.ly)>KM_R+1){kk.fcCall=0;G.msg='Too far away to fair-catch it!'}}}catch(e){console.error(e)}return r}}
// Space (or a click) switches coverage men once the punt is snapped
{const _tp=kickTap;kickTap=function(...a){try{const kk=P&&P.kk;if(kk&&G.phase=='kick'&&G.poss=='U'&&kmPuntWho(kk)&&kmOK()){kmNext(kk);return}}catch(e){}return _tp(...a)}}
function kmNext(kk){const d=G.dir,fl=kk.st=='fly'&&kk.lx!=null,tx=fl?kk.lx:P.L+d*40,ty=fl?kk.ly:26.5,cur=kk.kmGi;let best=null,bd=1e9;
 KM_COV.forEach(i=>{const p=P.off[i];if(!p||i===cur)return;const e=Math.hypot(p.x-tx,p.y-ty);if(e<bd){bd=e;best=i}});if(best==null)return;kk.kmGi=best;kk.kmS=1;
 G.msg=`Now covering with the ${P.off[best].pos||'gunner'}.`;ui()}
// the return starts: your returner keeps his spot (and may have to go get the ball); your coverage man stays yours
{const _kr=kReturn;kReturn=function(lx,ly,hang){const kk=P&&P.kk,u=G.poss=='U';let pos=null,gi=null;
 try{if(kk&&kk.kmS&&kmOK()){if(!u&&kk.kmPos)pos=kk.kmPos.slice();if(u&&kk.kmGi!=null)gi=kk.kmGi}}catch(e){}
 const r=_kr(lx,ly,hang);
 try{if(G.phase!='play'||!P.kr||P.over)return r;
  if(pos){const ret=P.b.st=='carry'?P.b.c:P.off[5];if(!ret)return r;ret.x=ret.sx=clamp(pos[0],.5,119.5);ret.y=ret.sy=clamp(pos[1],.5,52.8);ret.vx=ret.vy=0;
   if(Math.hypot(ret.x-lx,ret.y-ly)>KM_R){kmLoose(ret,lx,ly);G.msg='The punt bounces loose! Get to the ball before the coverage does.'}else{P.b.x=ret.x;P.b.y=ret.y}}
  if(gi!=null){const i=feat('kfly')?(gi==5?0:gi==0?5:gi):gi;if(P.def[i])cd=P.def[i]}}catch(e){console.error(e)}return r}}

// ---------- the rings on the grass: the player you control, and where the ball comes down ----------
function kmMarks(){if(!G||!P||!kmOK())return;let me=null,land=null;const kk=P.kk,f=P.kf;
 if(P.kg){me=P.kg.ret;land=[P.kg.x,P.kg.y]}
 else if(f&&G.phase=='play'){me=kmKoWho(f);if(G.poss=='U')land=[f.tx,f.ty]}
 else if(kk&&G.phase=='kick'){me=kmPuntWho(kk);if(G.poss=='C'&&kk.st=='fly'&&kk.lx!=null&&kk.fo>=1)land=[kk.lx,kk.ly]}
 if(land){const t=performance.now()/1000,r=1.1+.25*Math.sin(t*6);gring(land[0],land[1],r,'#ffd84d',2.5);gring(land[0],land[1],r*.45,'#ffd84d',1.5)}
 if(me&&!(me===cd&&G.poss=='C')){gring(me.x,me.y,1.6,'#ffd84d',3);gring(me.x,me.y,1.95,'#ffffff',1.5)}}
{const _df=drawField;drawField=function(...a){const r=_df.apply(this,a);try{kmMarks()}catch(e){}return r}}
if(typeof pcField=='function'){const _pf=pcField;pcField=function(...a){const r=_pf.apply(this,a);try{kmMarks()}catch(e){}return r}}
// the Controls page lists the kick keys
addEventListener('load',()=>{try{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{if(!feat('kmove'))return r;const t=[...document.querySelectorAll('#modal table td')].find(x=>x.textContent=='Pause / lobby');
 if(t){const n=t.parentElement.children.length,pad='<td></td>'.repeat(Math.max(0,n-2));t.parentElement.insertAdjacentHTML('afterend',`<tr><td>Steer during a kickoff or punt (returner or coverage man)</td><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td>${pad}</tr><tr><td>Switch coverage man while your punt is up</td><td><kbd>Space</kbd></td>${pad}</tr>`)}}catch(e){}return r};try{$('hlp').onclick=()=>ctlPage()}catch(e){}}catch(e){}});
