'use strict';
// The player camera stays on (football), one switch on the Game features page.
// With the third-person or first-person camera turned on, the game used to fall back to the sideline view for
// kickoffs, punts, field goals, extra points (and the moments after them) and for replays. Now it stays on:
//  - During a kick the camera rides with the player you control: the kicker or punter, the returner, or the
//    coverage man you are steering (see kmove.js). On a CPU kick you watch from the defender you control.
//  - Replays start in the player camera and follow the ball carrier. C (Replay controls) still cycles the replay
//    cameras: Player cam, Sideline, Close-up, Tight.
// Training drills keep their own camera, and so does the career flying camera while your unit is on the bench.
// Wraps pcWant(), pcFocus(), pcHeading(), xRecStart(), rpDraw(), rpAct() and rpUI(); the original code stays as it was.
{const add=[['Presentation','pcstay','Player camera stays on for kicks and replays','On by default. With the third-person or first-person camera on, the game no longer jumps back to the sideline view for kickoffs, punts, field goals, extra points or replays. During a kick the camera rides with the player you control (kicker, returner or coverage man). Replays start in the player camera, and C still switches the replay camera.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=FCATS.find(c=>c[0]=='cam');if(c&&!c[2].split(' ').includes('pcstay'))c[2]=c[2].replace('pctrans','pctrans pcstay')}catch(e){}}
const pc4On=()=>feat('pcstay')&&pcView()!='s';
// ---------- when the player camera draws ----------
{const _pw=pcWant;pcWant=function(...a){if(!feat('pcstay'))return _pw.apply(this,a);try{return pc4Want()}catch(e){return false}}}
function pc4Want(){if(pcView()=='s'||!G||!P||!P.b||!P.off||!P.def)return false;
 if(G.drill)return false;                                      // training drills frame themselves
 if(typeof fcOn=='function'&&fcOn())return false;              // career: your unit is off the field, flying camera
 if(G.rp)return !!G.rp.pc;                                     // replays: when the replay camera is the player camera
 const ph=G.phase;return ph=='pre'||ph=='motion'||ph=='play'||ph=='post'||ph=='kick'}
// ---------- who the camera rides with during kicks and replays ----------
{const _pf=pcFocus;pcFocus=function(...a){try{if(feat('pcstay')){const f=pc4Focus();if(f&&P.off.concat(P.def).includes(f))return f}}catch(e){}return _pf.apply(this,a)}}
function pc4Focus(){const b=P.b,kk=P.kk,f=P.kf;
 if(G.rp){if(b.st=='carry'&&b.c)return b.c;if(P.kr)return P.off[5];if(kk)return kk.kind=='punt'?(G.rp.P.rPoss=='C'?P.def[9]:P.off[0]):P.off[5];return P.off[0]}
 if(P.kg)return P.kg.ret;
 if(f&&G.phase=='play'&&b.st!='carry'){if(G.poss=='U')return f.ret;return cd}
 if(kk&&(G.phase=='kick'||(G.phase=='post'&&b.st!='carry'))){
  if(G.poss=='U'){if(kk.kind=='punt'){const m=typeof kmPuntWho=='function'&&G.phase=='kick'&&kmOK()?kmPuntWho(kk):null;return m||P.off[kk.kmGi!=null?kk.kmGi:0]}return P.off[5]}
  if(kk.kind=='punt'&&!kk.blk&&kk.stc!='fgb')return P.def[9];return cd}
 return null}
// third person, fielding a kick: the camera eases back (and up a little) so the spot where the ball comes down stays
// in view, even when it lands behind your returner. It is an offset added after pcUpdate() and taken off before the
// next one, so the camera's own smoothing is untouched.
const PC4={c:null,w:0,ox:0,oy:0,oz:0,t:0};
function pc4Land(){try{const kk=P.kk,f=P.kf;if(P.kg)return[P.kg.x,P.kg.y];if(f&&G.phase=='play'&&G.poss=='U'&&P.b.st!='carry')return[f.tx,f.ty];
 if(kk&&kk.kind=='punt'&&G.phase=='kick'&&G.poss=='C'&&kk.st=='fly'&&kk.lx!=null)return[kk.lx,kk.ly]}catch(e){}return null}
{const _pu=pcUpdate;pcUpdate=function(...a){if(PC.c&&PC.c===PC4.c){PC.c.x-=PC4.ox;PC.c.y-=PC4.oy;PC.c.z-=PC4.oz}
 const r=_pu.apply(this,a);
 try{const now=performance.now()/1000,dt=Math.min(.1,PC4.t?now-PC4.t:1/60);PC4.t=now;let want=0;
  if(feat('pcstay')&&pcView()=='3'&&PC.c&&PC.focus){const L=pc4Land();if(L){const h=PC.c.h,f=PC.focus,ahead=(L[0]-f.x)*Math.cos(h)+(L[1]-f.y)*Math.sin(h);want=clamp(5-ahead,0,24)}}
  PC4.w+=(want-PC4.w)*(1-Math.exp(-dt*3));if(PC4.w<.01)PC4.w=0;
  if(PC.c){const h=PC.c.h;PC4.ox=-Math.cos(h)*PC4.w;PC4.oy=-Math.sin(h)*PC4.w;PC4.oz=PC4.w*.18;PC.c.x+=PC4.ox;PC.c.y+=PC4.oy;PC.c.z+=PC4.oz;PC4.c=PC.c}else PC4.c=null}catch(e){PC4.c=null}
 return r}}
// in a replay the camera faces the way the replayed play went (the team with the ball may have changed since)
{const _ph=pcHeading;pcHeading=function(f,...a){try{const r=G.rp;if(r&&r.pc&&r.P&&r.P.rDir){const d=r.P.rDir,b=P.b;let fw=f.s=='O'?d:-d;
  if(b.st=='carry'&&b.c===f&&P.kr&&f.vx)fw=Math.abs(f.vx)>.5?Math.sign(f.vx):fw;return fw>0?0:Math.PI}}catch(e){}return _ph.apply(this,[f,...a])}}
{const _rs=xRecStart;xRecStart=function(...a){const r=_rs.apply(this,a);try{if(P){P.rDir=G.dir;P.rPoss=G.poss}}catch(e){}return r}}
// ---------- replays ----------
{const _rd=rpDraw;rpDraw=function(dt,dr){const r=G.rp;try{if(r){if(r.pc==null)r.pc=pc4On()?1:0;if(r.pc&&!pc4On())r.pc=0;if(r.pc)r.cam=0}}catch(e){}return _rd(dt,dr)}}
if(typeof rpAct=='function'){const _ra=rpAct;rpAct=function(k,...a){const r=G&&G.rp;try{if(r&&k=='cam'&&pc4On()&&typeof RPC!='undefined'){r.man=1;
  if(r.pc){r.pc=0;r.cam=0;PC.c=null;return}if(r.cam>=RPC.length-1){r.pc=1;r.cam=0;PC.c=null;return}}}catch(e){}return _ra(k,...a)}}
if(typeof rpUI=='function'){const _ru=rpUI;rpUI=function(...a){const r=G&&G.rp;if(!r||!r.pc||typeof RPC=='undefined')return _ru.apply(this,a);const s=RPC[0];RPC[0]='Player';try{return _ru.apply(this,a)}finally{RPC[0]=s}}}
