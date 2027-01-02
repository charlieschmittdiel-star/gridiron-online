'use strict';
// Kick-offs and new shooting / passing keys (Pitch Lab).
//  - Pass to kick off ("Pass to kick off", Rules & realism): when your team kicks off, your player stands on the centre
//    spot with the ball and can't dribble, shoot or do a skill move. You aim with WASD and pass (or play a through ball)
//    to get the match going, like a real kick-off. Everyone else waits in place until the ball is played, and the clock
//    doesn't run until then. The CPU already passes at its kick-offs.
//  - Shift shoots, Space passes ("Shift to shoot, Space to pass", Controls): Shift is now Shoot (hold for power; on
//    defense it's the slide tackle), Space is Pass (hold for a longer pass; on defense the standing tackle), and Sprint
//    moves to E. Penalties and free kicks follow: hold Shift to shoot them. Everything on screen shows the new keys.
//    Turn the switch off for the old keys (Space shoot, E pass, Shift sprint). Gamepad and touch buttons don't change.
// Wraps kickoff, userControls, teamAI, hStep, hKey, keysHTML and drawHUD, and adds its own key listener that runs
// before the game's. Load it after sc-move2.js.
{const add=[['On the pitch','kopass','Pass to kick off','At your kick-offs you have to pass to start the match: no dribbling off the centre spot. The clock starts when the ball is played.'],
 ['Controls','shiftsh','Shift to shoot, Space to pass','Shift shoots (or slide tackles), Space passes (or tackles), E sprints. Off: Space shoots, E passes, Shift sprints.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{[['rules','kopass'],['ctl','shiftsh']].forEach(([id,k])=>{const c=FCATS.find(x=>x[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
// ---------- pass to kick off ----------
{const _ko=kickoff;kickoff=function(k){const r=_ko(k);try{G.koHold=null;if(!feat('kopass')||!G||G.auto||G.drill||G.tut||k!==0||!G.dead)return r;const f=G.dead.fn;
  G.dead.fn=()=>{f();try{const e=G.b.own;if(e&&e.t===0&&!G.auto&&G.phase=='live'){G.koHold=e;G.ctl=e;e.vx=e.vy=0;e.fa=Math.atan2(0,G.dir[0]);say('Kick-off: pass to start',1.6)}}catch(err){console.error(err)}}}catch(err){console.error(err)}return r}}
const koOn=()=>!!(G&&G.koHold&&G.phase=='live'&&!G.auto);
function koCheck(){if(!G||!G.koHold)return false;if(G.b.own!==G.koHold||G.phase!='live'||G.auto){G.koHold=null;return false}return true}
{const _uc=userControls;userControls=function(e,dt){if(koCheck()&&e===G.koHold){const mv=moveVec();e.tx=0;e.ty=0;e.vx=0;e.vy=0;e.spr=false;if(mv)e.fa=Math.atan2(mv[1],mv[0]);G.ctlInput=!!mv;
  // keep the ball on the spot in front of him
  const b=G.b;b.x=e.x+Math.cos(e.fa)*.55;b.y=e.y+Math.sin(e.fa)*.55;return true}return _uc(e,dt)}}
// everyone else waits until the ball is played
{const _ta=teamAI;teamAI=function(e,dt){if(koCheck()&&e!==G.koHold){e.tx=0;e.ty=0;return}return _ta(e,dt)}}
{const _st=hStep;hStep=function(dt){const hold=koCheck()&&G.phase=='live',c0=G&&G.clk;const r=_st(dt);try{if(hold&&G&&G.clk>c0&&G.phase=='live')G.clk=c0}catch(err){}return r}}
// only passes start the match: no shot, finesse, skill move or arrow-key move while waiting
const KOBLOCK=new Set(['Space','KeyG','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
{const _hk=hKey;hKey=function(code,down){if(koCheck()&&KOBLOCK.has(code)&&!G.paused){if(down&&code=='Space')say('Pass it to kick off',1);return}return _hk(code,down)}}
{const _dh=drawHUD;drawHUD=function(){_dh();try{if(!koOn()||G.paused)return;const t='Kick-off: aim with WASD, E to pass';   // the key names are swapped below when Shift-to-shoot is on
  CX.font='700 15px system-ui';CX.textAlign='center';CX.textBaseline='middle';const w=CX.measureText(t).width+30;CX.fillStyle='rgba(15,23,42,.88)';CX.fillRect(VW/2-w/2,108,w,30);CX.fillStyle='#fde68a';CX.fillText(t,VW/2,123)}catch(err){}}}
// ---------- Shift shoots, Space passes, E sprints ----------
const SHMAP={ShiftLeft:'Space',ShiftRight:'Space',Space:'KeyE',KeyE:'ShiftLeft'};
const shOn=()=>feat('shiftsh')&&G&&!$('gamewrap').hidden&&!G.ctl2;
function shTarget(e){return e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)}
// (the access-code screen's own key blocker is added earlier, so it still runs first)
function shDown(e){try{const to=SHMAP[e.code];if(!to||!shOn()||shTarget(e)||!$('modal').hidden)return;
  e.stopImmediatePropagation();e.preventDefault();KEYS[to]=1;if(!e.repeat)hKey(to,true)}catch(err){console.error(err)}}
function shUp(e){try{const to=SHMAP[e.code];if(!to||!feat('shiftsh')||!G||G.ctl2)return;e.stopImmediatePropagation();KEYS[to]=0;if(!$('gamewrap').hidden)hKey(to,false)}catch(err){console.error(err)}}
addEventListener('keydown',shDown,true);addEventListener('keyup',shUp,true);
// the words on screen: swap the three key names everywhere they show (help, hints, controls page)
const SHW={Space:'Shift',Shift:'E',E:'Space'};
// (in couch mode these keys are off, so the words stay too)
const shOK=()=>feat('shiftsh')&&!(COUCH&&G&&G.ctl2);
const shText=s=>typeof s=='string'&&shOK()?s.replace(/\b(Space|Shift|E)\b/g,m=>SHW[m]):s;
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('shiftsh'))return h;return h.replace(/<kbd>([^<]*)<\/kbd>/g,(m,t)=>`<kbd>${shText(t)}</kbd>`).replace(/<td>([^<]*)<\/td>/g,(m,t)=>/\b(hold|Hold) (Space|E|Shift)\b/.test(t)?`<td>${shText(t)}</td>`:m)}}
{const _dh=drawHUD;drawHUD=function(){if(!feat('shiftsh')||!CX)return _dh();const ft=CX.fillText;CX.fillText=function(s,...a){return ft.call(this,shText(s),...a)};try{return _dh()}finally{CX.fillText=ft}}}
{const _dp=drawPlayer;drawPlayer=function(e){if(!feat('shiftsh')||!CX)return _dp(e);const ft=CX.fillText;CX.fillText=function(s,...a){return ft.call(this,/\b(Space|Shift)\b/.test(s)?shText(s):s,...a)};try{return _dp(e)}finally{CX.fillText=ft}}}
