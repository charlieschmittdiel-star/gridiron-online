'use strict';
// B1: slow motion on your shots.
// When you start a shot the game eases down to SLOW.meter speed, so the meter fills slower on screen and the green
// window is easier to hit. On release it dips to SLOW.flight for the first part of the ball's flight, then eases
// back to full speed. Everything runs on the slowed clock: movement, AI, the game and shot clocks, the meter and
// the animations (the running legs are slowed in the drawing too). Only your own shots (not the CPU's, not
// "sim the rest", not replays), and it never lasts more than SLOW.max seconds in a row.
// Wraps hStep and meterStep (the runLoop calls both with a fixed 1/60 step) and drawPlayer.
{const add=[['On the court','slowmo','Slow-mo shots','The game slows down while you time your shot and while the ball is in the air, then speeds back up.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
// meter: speed while the meter fills; flight: speed right after release; flightK: share of the flight that stays slow;
// easeIn / easeOut: seconds to ease into and out of it; max: longest slow-mo stretch in real seconds
const SLOW={meter:.55,flight:.38,flightK:.55,easeIn:.12,easeOut:.3,max:2.2};
const SM={ts:1,tgt:1,run:0};
function smWant(){if(!feat('slowmo')||!G||G.auto||G.rp||G.viewer||G.paused||G.phase=='over')return 1;const me=G.ctl;if(!me)return 1;
 if(G.meter&&G.meter.e===me)return SLOW.meter;
 const b=G.b;if(b&&b.st=='shot'&&b.sh===me&&b.t<b.T*SLOW.flightK&&!b.blk)return SLOW.flight;
 return 1}
function smTick(dt){const w=smWant();SM.run=w<1?SM.run+dt:0;SM.tgt=SM.run>SLOW.max?1:w;const tau=SM.tgt<SM.ts?SLOW.easeIn:SLOW.easeOut;SM.ts+=(SM.tgt-SM.ts)*(1-Math.exp(-dt/tau));if(Math.abs(SM.ts-1)<.005&&SM.tgt===1)SM.ts=1;return SM.ts}
// hStep is the outer step: it reads the real time step, updates the time scale and runs the game on scaled time
{const _st=hStep;hStep=function(dt){if(!G||G.auto){SM.ts=1;return _st(dt)}const ts=smTick(dt);return _st(dt*ts)}}
{const _ms=meterStep;meterStep=function(dt){return _ms(dt*(G&&!G.auto?SM.ts:1))}}
// the running cycle in the drawing goes by frames, so slow it down by hand
{const _dp=drawPlayer;drawPlayer=function(e){if(SM.ts>=.999||!e)return _dp(e);const ph=e.ph||0;const r=_dp(e);if(e.ph!=null)e.ph=ph+(e.ph-ph)*SM.ts;return r}}
// a little cinematic touch: soft letterbox bars while it's slow
{const _dh=drawHUD;drawHUD=function(){if(SM.ts<.97&&G&&!G.rp){const a=(1-SM.ts)/(1-SLOW.flight),h=Math.round(Math.min(1,a)*VH*.045);CX.fillStyle='rgba(0,0,0,.55)';CX.fillRect(0,0,VW,h);CX.fillRect(0,VH-h,VW,h)}_dh()}}   // under the scoreboard
// a new game always starts at full speed
{const _ng=newGame;newGame=function(...a){SM.ts=1;SM.tgt=1;SM.run=0;return _ng.apply(this,a)}}
