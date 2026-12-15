'use strict';
// Lefties and righties (Pitch Lab). Every player already had a stronger foot (p.ft, about 1 in 4 is left-footed) and
// shot with it in the animations. Now it matters in play too, and you pick it for your career player.
//  Play: a shot or pass struck on the run toward the side of his stronger foot has to come off his weaker foot (a
//    right-footer running up the pitch and hitting it hard to his right, a left-footer to his left). Weak-foot
//    shots count his finishing and long shots 12 lower, weak-foot passes and crosses count his passing 12 lower.
//    Standing still or hitting it across his body (the usual way) is the same as before.
//  Looks: a weak-foot kick is drawn with the weaker foot.
//  The career page has a "Stronger foot" choice, and street soccer in the Neighborhood brings your career player's.
// Switch: "Lefties and righties" (Rules & realism). Off: weak-foot kicks play the way they did before.
// Wraps shoot, passTo, anKick, careerCreateHTML and careerGo. Load it after sc-anim.js and sc-car.js.
// soccer/street.html loads it too.
const SL={w:12,sp:2.5,lat:.5};
function hdOf(p){return p&&p.ft=='L'?'L':'R'}
{const add=[['On the pitch','lefties','Lefties and righties','A shot or pass on the run toward the side of his stronger foot has to come off his weaker foot, and is less accurate.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='rules');if(c&&!c[2].split(' ').includes('lefties'))c[2]+=' lefties'}catch(e){}
const slOn=()=>feat('lefties');
// is a kick from e toward (tx,ty) on his weaker foot? (y grows down the screen, so + is to his right)
function slWeak(e,tx,ty){if(!e||!e.p)return false;const sp=Math.hypot(e.vx||0,e.vy||0);if(sp<SL.sp)return false;const kx=tx-e.x,ky=ty-e.y,kl=Math.hypot(kx,ky);if(kl<.5)return false;
 const lat=(e.vx*ky-e.vy*kx)/(sp*kl);return hdOf(e.p)=='R'?lat>SL.lat:lat<-SL.lat}
// run fn with some ratings lowered for the kick, then put them back
function slWith(e,ks,fn){const d=[];try{ks.forEach(k=>{if(typeof e.p.sk[k]=='number'){e.p.sk[k]-=SL.w;d.push(k)}})}catch(x){}try{return fn()}finally{d.forEach(k=>e.p.sk[k]+=SL.w)}}
{const _sh=shoot;shoot=function(e,power,aimY,...a){let wk=false;try{if(slOn()&&G&&G.b&&G.b.own===e){const s=G.dir[e.t];wk=slWeak(e,goalX(s),aimY!=null?aimY:34)}}catch(x){}
  if(!wk)return _sh.call(this,e,power,aimY,...a);const r=slWith(e,['fin','lng'],()=>_sh.call(this,e,power,aimY,...a));try{e.slAct=e.act}catch(x){}return r}}
{const _pt=passTo;passTo=function(e,r,lead,kind,...a){let wk=false;try{if(slOn()&&G&&G.b&&G.b.own===e&&r)wk=slWeak(e,r.x,r.y)}catch(x){}
  if(!wk)return _pt.call(this,e,r,lead,kind,...a);const res=slWith(e,['shp','lpa','crs'],()=>_pt.call(this,e,r,lead,kind,...a));try{e.slAct=e.act}catch(x){}return res}}
// the drawing: a weak-foot kick swings the other leg
if(typeof anKick=='function'){const _ak=anKick;anKick=function(e,t,big){if(!e||!e.p||!e.slAct||e.slAct!==e.act||!slOn())return _ak.apply(this,arguments);
  const ft=e.p.ft;e.p.ft=ft=='L'?'R':'L';try{return _ak.apply(this,arguments)}finally{e.p.ft=ft}}}
// ---------- the career page: pick your stronger foot ----------
if(typeof careerCreateHTML=='function'){const _cc=careerCreateHTML;careerCreateHTML=function(...a){const h=_cc.apply(this,a);try{if(h.includes('id="chd"'))return h;
  return h.replace('<label>Shirt number',`<label>Stronger foot <select id="chd"><option value="R">Right</option><option value="L">Left</option></select></label><label>Shirt number`)}catch(e){return h}}}
if(typeof careerGo=='function'){const _cg=careerGo;careerGo=function(...a){let v=null;try{const s=$('chd');v=s&&s.value}catch(e){}
  const r=_cg.apply(this,a);try{if((v=='L'||v=='R')&&R&&R.car){const p=R.pl.find(q=>q.id===R.car.id);if(p){p.ft=v;hSave()}}}catch(e){}return r}}
