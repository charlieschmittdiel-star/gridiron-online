'use strict';
// Timeout on a big no-huddle play (football). Builds on tempo.js (Tempo: no huddle and chew clock).
//  - After a big gain in no huddle (15+ yards, TPT.big), your offense hurries to the line and that walk-up time comes
//    off the game clock. Before it does, a box asks: take a timeout (the clock stays where it is and you get a fresh
//    play clock) or keep going (the time comes off like before). It only asks when the game clock is running, the
//    walk-up would actually cost time, and you have a timeout left.
//  - You can't call two timeouts in a row: the box is not offered on the play after one you called (button or box),
//    and once you have called a timeout before a snap the Timeout button won't call a second one for that same play.
//  - Every timeout (yours or the CPU's) shows TIMEOUT in the middle of the screen, where the old play-result chip used to go.
// Wraps tpApply, callTO, setup, ui and draw. The number is in TPT.
{const a=['On the field','tpto','Timeout on a big no-huddle play','After a big gain in no huddle, a box lets you take a timeout before the walk-up time comes off the clock. Every timeout shows TIMEOUT in the middle of the screen, and you can\'t call two in a row.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
try{if(typeof pclCat=='function')pclCat('rules','tpto')}catch(e){}
const TPT={big:15};   // yards gained that count as a big play

// the TIMEOUT banner: the same chip the play results used in the middle of the field (the game's own chip and the
// play summary card only show after a play, so this one is its own element), raised above the open playbook
let tptbOK=false;
function tptBanner(t,s){const w=$('wrap');if(!w)return;
 if(!tptbOK){tptbOK=true;w.insertAdjacentHTML('beforeend','<div id="tptb"><div class="t"></div><div class="s"></div></div>');
  const st=document.createElement('style');st.textContent=`#tptb{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:6;text-align:center;pointer-events:none;opacity:0;font-family:"Trebuchet MS",sans-serif}
#tptb .t{font:900 46px "Trebuchet MS",sans-serif;letter-spacing:2px;color:#fff;padding:6px 30px;background:#334155e6;border-radius:6px;transform:skewX(-8deg);text-shadow:0 3px 0 #0008;white-space:nowrap}
#tptb .s{display:inline-block;margin-top:6px;font:700 15px "Trebuchet MS",sans-serif;color:#fff;background:#000b;padding:4px 14px;border-radius:12px}#tptb .s:empty{display:none}
#tptb.show{animation:tptIn 1.7s ease-out forwards}
@keyframes tptIn{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}22%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
@media (pointer:coarse){#tptb .t{font-size:32px}}
html body.ui3 #tptb .t{font-family:var(--disp);font-style:italic;font-weight:800;letter-spacing:1px}`;document.head.appendChild(st)}
 const e=$('tptb');e.className='';void e.offsetWidth;e.querySelector('.t').textContent=t;e.querySelector('.s').textContent=s||'';e.className='show'}

// G.tpTO: a timeout of yours was called on this play. G.tpPrevTO: one was called on the play before.
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);try{if(G){G.tpPrevTO=G.tpTO?1:0;G.tpTO=0}}catch(e){console.error(e)}return r}}
{const _ct=callTO;callTO=function(s){
  try{if(feat('tpto')&&s===0&&G&&G.live&&!G.tut&&G.tpTO&&G.phase=='pre'){G.msg='You already called a timeout. You can\'t call two in a row.';ui();return false}}catch(e){console.error(e)}
  const r=_ct.apply(this,arguments);
  try{if(r&&G&&G.live&&!G.tut){if(s===0)G.tpTO=1;if(feat('tpto'))tptBanner('TIMEOUT',`${s?G.opp.n:R.lg.t[0].n} · ${G.to[s]} left`)}}catch(e){console.error(e)}
  return r}}

// ---------- the box, before the walk-up time comes off the clock ----------
const tptOffer=k=>feat('tpto')&&typeof tpOn=='function'&&tpOn()&&tpReal()&&tpMine()&&k.t=='nh'&&k.y>=TPT.big&&k.s>0
 &&G.run&&typeof RTC=='function'&&RTC()&&G.to[0]>0&&!G.tpPrevTO&&!G.tpTO;
function tptAsk(k){G.paused=1;const n=G.to[0];
 modal(`<h1>Big play!</h1><p>${k.y} yards. In no huddle your offense hurries to the line, and that takes about ${k.s} seconds off the game clock.</p>
 <p class="small">Take a timeout and the clock stops before that time comes off, and you get a fresh play clock. You have ${n} timeout${n>1?'s':''} left.</p>
 <div class="grid"><button class="big" onclick="tptYes()">Timeout (${n} left)</button><button onclick="tptNo()">Keep going</button></div>`)}
function tptNo(){$('modal').hidden=1;G.paused=0;ui()}
function tptYes(){const k=P&&P.wk;$('modal').hidden=1;G.paused=0;
 if(!k||!callTO(0))return ui();   // callTO stops the clock, uses the timeout and shows the banner
 k.done=1;try{if(feat('pclock')){P.pcl=PCL_LEN;P.pcR=false;P.pcF=0}}catch(e){}
 G.msg='Timeout! The clock is stopped, so no time comes off for the walk-up, and you get a fresh play clock.';ui()}
{const _ta=tpApply;tpApply=function(){const k=P&&P.wk;
  try{if(k&&!k.done&&!k.asked&&G&&G.phase=='pre'&&!G.ch&&$('modal').hidden&&!G.paused&&tptOffer(k)){k.asked=1;tptAsk(k);return}}catch(e){console.error(e)}
  return _ta.apply(this,arguments)}}

// ---------- a timeout with no time off the clock ----------
// The normal Timeout button stops the clock where it is now. This second one is for calling it the moment the last play
// ended: the walk-up, the seconds spent picking a play and the play clock target (tempo.js) all go back on the clock.
// And when the walk-up alone would run out the half, the box asks first. Switch: "Timeout with no runoff".
{const a=['On the field','tonr','Timeout with no runoff','A second timeout button, "No runoff timeout", puts the game clock back to where it was when the last play ended. If getting to the line would run out the clock, a box offers the timeout first.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
try{if(typeof pclCat=='function')pclCat('rules','tonr')}catch(e){}
// the clock as the last play left it
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);try{if(G&&P&&G.run)P.eop={q:G.q,clk:G.clk,w:G['w'+G.q]}}catch(e){console.error(e)}return r}}
const tnrCan=()=>feat('tonr')&&tobCan()&&!G.tpTO&&P.eop&&P.eop.q===G.q&&P.eop.clk-G.clk>=1;
function tnrCall(){const s=P&&P.eop;if(!s)return false;
 const was={clk:G.clk,run:G.run,w:G['w'+G.q]};G.clk=s.clk;G['w'+G.q]=s.w;G.run=true;
 if(!callTO(0)){G.clk=was.clk;G.run=was.run;G['w'+G.q]=was.w;return false}
 if(P.wk)P.wk.done=1;
 G.msg='Timeout! No time came off the clock since the last play, and you get a fresh play clock.';ui();return true}
function tnrShow(){const pl=$('plays');if(!pl)return;let el=pl.querySelector('[data-a="to0"]');if(!tnrCan()){if(el)el.remove();return}
 if(!el)pl.insertAdjacentHTML('beforeend','<button data-a="to0" title="Timeout as of the end of the last play">No runoff timeout</button>')}
$('plays').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a="to0"]');if(b&&tnrCan())tnrCall()},true);
{const _ui=ui;ui=function(...a){const r=_ui.apply(this,a);try{if(G&&P)tnrShow()}catch(e){}return r}}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&P)tnrShow()}catch(e){}return r}}
// the walk-up would end the half before you could press anything
function tnrAsk(){G.paused=1;
 modal(`<h1>Clock running out</h1><p>Getting to the line would use up the rest of the clock.</p>
 <div class="grid"><button class="big" onclick="tnrYes()">Timeout, no runoff (${G.to[0]} left)</button><button onclick="tnrNo()">Let it run</button></div>`)}
function tnrNo(){$('modal').hidden=1;G.paused=0;ui()}
function tnrYes(){$('modal').hidden=1;G.paused=0;if(!tnrCall())ui()}
{const _ta=tpApply;tpApply=function(){const k=P&&P.wk;
  try{if(k&&!k.done&&!k.ending&&G&&G.phase=='pre'&&!G.ch&&$('modal').hidden&&!G.paused&&feat('tonr')&&G.run&&typeof RTC=='function'&&RTC()&&k.s>=G.clk&&G.clk>0&&G.to[0]>0&&!G.tpTO){k.ending=1;tnrAsk();return}}catch(e){console.error(e)}
  return _ta.apply(this,arguments)}}
