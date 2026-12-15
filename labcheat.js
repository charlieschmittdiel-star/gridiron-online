'use strict';
// Secret cheat codes, shared by all three games. On the Settings page, enter a combo with the arrow keys, or swipe
// it on a touch screen (a quick swipe up = up, and so on). Enter the same combo again to switch that cheat off.
// Each game lists its cheats in LCHEATS (id, name, combo, and what to do when it goes on / off) and says when the
// Settings page is open with LCH_PAGE. Cheats are stored in the save (R.cht), so they only apply to that save.
// The combos (shown nowhere in the game; they're in the notes for the owner):
//   Infinite money          up up down down left right left right
//   Players better than 99  up up up down down down
//   Super fast cars         right right right up up        (football Neighborhood)
const LCHEATS=[];let LCH_PAGE=()=>false,LCH_REFRESH=()=>{};
const LCH={seq:[],t:0};
const lchOn=id=>{try{return!!(R&&R.cht&&R.cht[id])}catch(e){return false}};
function lchMsg(t){let d=document.getElementById('lchm');if(!d){d=document.createElement('div');d.id='lchm';document.body.appendChild(d);
  const s=document.createElement('style');s.textContent='#lchm{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:200;background:#0f172af2;color:#fde047;border:2px solid #fde047;border-radius:12px;padding:10px 18px;font:800 15px system-ui,sans-serif;box-shadow:0 8px 30px #000a;pointer-events:none;transition:opacity .3s}';document.head.appendChild(s)}
 d.textContent=t;d.style.opacity=1;clearTimeout(d._t);d._t=setTimeout(()=>{d.style.opacity=0},2200)}
function lchToggle(c){if(!R)return;R.cht=R.cht||{};const on=!R.cht[c.id];if(on)R.cht[c.id]=1;else delete R.cht[c.id];try{on?c.on():c.off()}catch(e){console.error(e)}
 lchMsg(`${on?'Cheat on':'Cheat off'}: ${c.n}`);try{(typeof hSave=='function'?hSave:save)()}catch(e){}try{const y=scrollY;LCH_REFRESH();scrollTo(0,y)}catch(e){}}
function lchPush(d){let page=false;try{page=LCH_PAGE()}catch(e){}if(!page||!R)return false;const now=Date.now();if(now-LCH.t>3000)LCH.seq=[];LCH.t=now;LCH.seq.push(d);if(LCH.seq.length>12)LCH.seq.shift();
 const s=LCH.seq.join('');for(const c of LCHEATS){const k=c.seq.join('');if(s.endsWith(k)){LCH.seq=[];lchToggle(c);break}}return true}
addEventListener('keydown',e=>{const m={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R'}[e.key];if(!m||e.repeat)return;const tg=e.target&&e.target.tagName;if(tg=='INPUT'||tg=='SELECT'||tg=='TEXTAREA')return;
 if(lchPush(m))e.preventDefault()},true);
{let s0=null;addEventListener('touchstart',e=>{const t=e.touches[0];s0=t&&e.touches.length==1?{x:t.clientX,y:t.clientY,t:Date.now()}:null},{passive:true,capture:true});
 addEventListener('touchend',e=>{if(!s0)return;const t=e.changedTouches[0],dx=t.clientX-s0.x,dy=t.clientY-s0.y,dt=Date.now()-s0.t;s0=null;if(dt>600||Math.max(Math.abs(dx),Math.abs(dy))<45)return;
  lchPush(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'))},{passive:true,capture:true})}
// helpers the games share: money that never runs out, and ratings above 99
const LCH_SUP=115;
const lchCopy=o=>o==null?o:Array.isArray(o)?o.slice():typeof o=='object'?Object.assign({},o):o;
const lchUp=o=>{if(!o)return o;if(Array.isArray(o))return o.map(v=>typeof v=='number'?Math.max(v,LCH_SUP):v);Object.keys(o).forEach(k=>{if(typeof o[k]=='number'&&o[k]<LCH_SUP)o[k]=LCH_SUP});return o};
// every rating (and the ceiling it can grow to) goes to LCH_SUP; the old values are kept on the player to put back.
// Football's detailed ratings (ds) are raised too and the four main ratings worked out from them, so its rating
// sync doesn't pull them back to 99.
function lchBoost(p){if(!p||!p.sk)return;if(!p.cht0)p.cht0={sk:lchCopy(p.sk),mx:lchCopy(p.mx),ds:lchCopy(p.ds),dm:lchCopy(p.dm),_s:lchCopy(p._s)};
 lchUp(p.sk);if(p.mx&&typeof p.mx=='object')lchUp(p.mx);if(Array.isArray(p.ds)){p.ds=lchUp(p.ds);if(Array.isArray(p.dm))p.dm=lchUp(p.dm);if(typeof dsPush=='function')try{dsPush(p)}catch(e){}}}
function lchUnboost(p){if(!p||!p.cht0)return;const c=p.cht0;['sk','mx','ds','dm','_s'].forEach(k=>{if(c[k]!==undefined&&c[k]!==null)p[k]=lchCopy(c[k])});delete p.cht0}
const lchNeeds=p=>!p.cht0||Object.values(p.sk).some(v=>typeof v=='number'&&v<LCH_SUP-1);
// a line on the Settings page listing the cheats that are on (so you know how to switch them off)
function lchList(){const on=LCHEATS.filter(c=>lchOn(c.id));return on.length?`<p class="small" style="color:#fde047">Cheats on: ${on.map(c=>c.n).join(', ')}. Enter the same combo again to switch one off.</p>`:''}
