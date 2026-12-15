'use strict';
// Lefties and righties (Gridiron Lab and the Neighborhood). Every player is left-handed or right-handed: about 1 in 8
// is a lefty. Players made before this update get theirs from their id (so it never changes between visits); the
// player you create for a career picks his own (the new "Hand" choice on the career page).
//  Looks: the QB throws, pump fakes and holds the ball with his throwing hand, ball carriers tuck it in that arm,
//    linemen put that hand down, and kickers and punters swing their own foot, whichever way the player faces (a
//    righty facing left throws with his far arm, a lefty with his near one).
//  Play: a QB who throws across his body on the run (a righty rolling left, a lefty rolling right) is less accurate.
//    Rolling toward his throwing hand is the same as before.
//  The player page shows "Left-handed" or "Right-handed" (kickers and punters: "-footed").
//  The Neighborhood: your player wears his watch on the other wrist, the corner box says which hand he is, and street
//    basketball and street soccer get your hand (and foot) too.
// Switch: "Lefties and righties" (Rules & realism). Off: everyone plays and looks the way they did before.
// Wraps pose, throwAt, pp, careerCreate, careerStart, hdLook, hdPerson, hdHudX and rsgOpen (only the ones that exist on
// the page). Load it after realstreet.js; the town page (town/index.html) loads it last too.
const HDL={pct:12,acr:.35};
// which hand: 'L' or 'R' (a soccer player's stronger foot counts when he has one)
function hdOf(p){if(!p)return'R';if(p.hd=='L'||p.hd=='R')return p.hd;if(p.ft=='L'||p.ft=='R')return p.ft;const id=+p.id||0;if(!id)return'R';
 let h=Math.imul(id,2654435761)>>>0;h^=h>>>13;h=Math.imul(h,1274126177)>>>0;h=(h^(h>>>16))>>>0;return h%100<HDL.pct?'L':'R'}
const hdlOn=()=>typeof feat!='function'||feat('lefties');
const hdlFoot=p=>p&&(p.g=='K'||p.g=='P');
const hdlWord=p=>(hdOf(p)=='L'?'Left':'Right')+(hdlFoot(p)?'-footed':'-handed');
function hdlTag(p){const L=hdOf(p)=='L';return`<small class="hdtag" title="${hdlFoot(p)?'Which foot he kicks with':'Which hand he throws with'}" style="font-size:.5em;font-weight:600;padding:2px 8px;border-radius:9px;margin-left:8px;vertical-align:middle;background:${L?'#f59e0b33':'#ffffff1a'}">${hdlWord(p)}</small>`}
try{if(typeof FEATS!='undefined'&&Array.isArray(FEATS)){const add=[['On the field','lefties','Lefties and righties','Every player is left-handed or right-handed. It shows in how he throws, carries and kicks, and a QB throwing across his body on the run is less accurate.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}}catch(e){}
try{const c=typeof FCATS!='undefined'&&FCATS.find(x=>x[0]=='rules');if(c&&!c[2].split(' ').includes('lefties'))c[2]+=' lefties'}catch(e){}
// the roster player behind a player on the field
const hdlRec=e=>{if(!e||!e.pid||typeof R=='undefined'||!R||!R.pl)return null;return typeof mRec=='function'?mRec(e.pid):R.pl.find(q=>q.id===e.pid)||null};
// ---------- the look: mirror the arms and legs ----------
// In the drawings, arm 1 is the throwing / carrying arm and leg 0 the kicking leg. Seen from the side that is his right
// arm when he faces right and his left arm when he faces left; from behind arm 1 is his right arm, from the front his
// left one. Legs: leg 0 is his right leg from the side facing right and from the front.
if(typeof pose=='function'){const _po=pose;pose=function(p,t,line){const s=_po.apply(this,arguments);try{
  if(!s||!s.A||!hdlOn()||!p||!p.pid)return s;const rec=hdlRec(p);if(!rec)return s;
  const right=hdOf(rec)=='R',f=Math.cos(p.fa||0)>=0?1:-1,v=(typeof feat=='function'&&feat('model2')&&p._vw)||'side';
  const armR=v=='side'?f>0:v=='back',legR=v=='side'?f>0:v=='front',sa=right!==armR,sf=right!==legR&&s.F&&!s.F.kneel;if(!sa&&!sf)return s;
  const o=Object.assign({},s);if(sa){o.A=[s.A[1],s.A[0]];if(s.ball===0||s.ball===1)o.ball=1-s.ball}if(sf)o.F=[s.F[1],s.F[0]];return o}catch(e){return s}}}
// ---------- the play: throwing across the body ----------
if(typeof throwAt=='function'){const _ta=throwAt;throwAt=function(tx,ty,...a){try{
  if(hdlOn()&&typeof P!='undefined'&&P&&P.b&&P.b.st=='qb'&&!P.scr&&!P.run&&P.off&&P.off[0]){const q=P.off[0],rec=hdlRec(q),sp=Math.hypot(q.vx||0,q.vy||0);
   if(sp>2.5){const dx=tx-q.x,dy=ty-q.y,dd=Math.hypot(dx,dy)||1,lat=(dx*q.vy-dy*q.vx)/dd/sp,side=lat*(hdOf(rec)=='R'?1:-1);
    // side < 0: he's running toward his other hand while he throws
    if(side<-HDL.acr){const k=Math.min(1,(-side-HDL.acr)/.45)*Math.min(1,sp/7);tx+=(rnd()-.5)*dd/11*k;ty+=(rnd()-.5)*dd/11*k}}}}catch(e){}
  return _ta.call(this,tx,ty,...a)}}
// ---------- the player page ----------
if(typeof pp=='function'){const _pp=pp;pp=function(id,...a){const r=_pp.call(this,id,...a);try{const p=R.pl.find(q=>q.id==id),m=$('modal'),h=m&&m.querySelector('h1');
  if(p&&h&&!h.querySelector('.hdtag'))h.insertAdjacentHTML('beforeend',hdlTag(p))}catch(e){}return r}}
// ---------- the career page: pick your hand ----------
if(typeof careerCreate=='function'){const _cc=careerCreate;careerCreate=function(...a){const r=_cc.apply(this,a);try{const s=$('cs');if(s&&!$('chd')){const at=s.closest('p')||s;
  at.insertAdjacentHTML('afterend',`<p>Hand <select id="chd"><option value="R">Right-handed</option><option value="L">Left-handed</option></select></p>`)}}catch(e){}return r}}
if(typeof careerStart=='function'&&typeof careerCreate=='function'){const _cs=careerStart;careerStart=function(...a){let v=null;try{const s=$('chd');v=s&&s.value}catch(e){}
  const r=_cs.apply(this,a);try{if((v=='L'||v=='R')&&R&&R.me){const p=R.pl.find(q=>q.id===R.me);if(p){p.hd=v;if(typeof save=='function')save()}}}catch(e){}return r}}
// ---------- the Neighborhood ----------
if(typeof hdLook=='function'){const _hl=hdLook;hdLook=function(...a){const o=_hl.apply(this,a);try{if(o&&typeof meRow=='function')o.hd=hdOf(meRow())}catch(e){}return o}}
// a watch on the wrist of the other hand (top-down: the right hand is the one at +12, the left at -12)
if(typeof hdPerson=='function'){const _hp=hdPerson;hdPerson=function(g,x,y,a,ph,o,...r){const res=_hp.call(this,g,x,y,a,ph,o,...r);try{
  if(o&&o.hd&&hdlOn()){const sw=Math.sin(ph)*5,wx=o.hd=='R'?-sw*.7:sw*.7,wy=o.hd=='R'?-12:12,in_=wy>0?-1:1;
   g.save();g.translate(x,y);g.scale(1.2,1.2);g.rotate(a);g.fillStyle='#111827';g.fillRect(wx-1.6,wy+in_*3.2-1.6,3.2,3.2);g.fillStyle='#e5e7eb';g.fillRect(wx-.8,wy+in_*3.2-.8,1.6,1.6);g.restore()}}catch(e){}return res}}
if(typeof hdHudX=='function'){const _hx=hdHudX;hdHudX=function(...a){const s=_hx.apply(this,a)||'';try{if(!hdlOn()||typeof meRow!='function')return s;const p=meRow();if(!p)return s;
  return`<span class="small">${hdOf(p)=='L'?'Lefty':'Righty'}</span>`+s}catch(e){return s}}}
// street basketball and street soccer: send your hand along
if(typeof rsgOpen=='function'){const _ro=rsgOpen;rsgOpen=function(...a){const r=_ro.apply(this,a);try{if(r&&RSG&&RSG.pay&&hdlOn()&&typeof meRow=='function')RSG.pay.hd=hdOf(meRow())}catch(e){}return r}}
