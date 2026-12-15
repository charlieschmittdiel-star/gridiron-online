'use strict';
// You can always leave a game (Hardwood Lab). Before this you could get stuck on the court with no way out:
//  - every pop-up gets a Close button, the end-of-game screen too. Closing it (or pressing Esc or Menu after the final
//    buzzer, which swapped it for the pause menu) left you on a finished court: the result screen never came back,
//    and "Sim the rest of the game" does nothing once the game is over.
//  - the pause menu had no way to leave a game, only to sim it to the end and sit through the result.
// Now:
//  - Menu / Esc after the final buzzer (or during a highlight after it) brings back the result screen with Continue.
//  - the result screen has no Close button and doesn't close by tapping outside it: Continue is the way out.
//  - if the result screen is gone anyway while the game is over, it comes back by itself after a moment.
//  - the pause menu has "Leave the game": the rest of the game is simmed straight away (the result counts, as in
//    Sim the rest) and you go back to the menu. If the sim can't reach the end, the game is ended where it is, so
//    leaving never hangs.
//  - Close on the pause menu (or tapping outside it) un-pauses, the same as Back to the game.
//  - if saving the result fails for any reason, you still get back to the menu.
// Street basketball, drills and the tutorial keep their own menus (they already have a Quit button).
// Always on (a fix). Wraps gameMenu, endUI and doneGame. Load it last.
const lvOwn=()=>!!(G&&(G.street||G.drill||G.tutor));
function lvEnd(){if(!G)return;try{if(G.rp){G.rp=null}}catch(e){}G.paused=false;G.shown=1;endUI()}
{const _gm=gameMenu;gameMenu=function(...a){if(!G||lvOwn())return _gm.apply(this,a);
  if(G.phase=='over')return lvEnd();
  const r=_gm.apply(this,a);
  try{const m=$('modal'),row=m.querySelector('.row');if(row&&!row.querySelector('.lvbtn')){row.insertAdjacentHTML('beforeend',B('lvAsk()','Leave the game'));const b=row.lastElementChild;if(b)b.classList.add('lvbtn')}
   const mc=m.querySelector('.mclose');if(mc)mc.innerHTML=B('closeModal();if(G)G.paused=false','Close');
   m.onclick=e=>{if(e.target===m){closeModal();if(G)G.paused=false}}}catch(e){console.error(e)}
  return r}}
function lvAsk(){if(!G)return;G.paused=true;
 modal(`<h2>Leave the game?</h2><p>The rest of this game is simmed right now and the result counts, then you go back to the menu.</p><div class="row">${B('lvGo()','Leave the game','big')}${B('gameMenu()','Back')}</div>`)}
function lvGo(){if(!G||G.phase=='over')return lvEnd();const g=G;g.leave=1;g.auto=1;g.ctl=null;g.ctl2=null;g.rp=null;g.paused=false;g.shown=1;
 modal('<h2>Leaving...</h2><p>Simming the rest of the game.</p>');const m=$('modal');m.onclick=null;const mc=m.querySelector('.mclose');if(mc)mc.remove();
 let tot=0;const go=()=>{if(G!==g)return;let n=0;try{while(G===g&&g.phase!='over'&&n++<4000){if(g.paused)g.paused=false;hStep(1/30)}}catch(e){console.error(e);tot=1e9}
  tot+=n;if(G!==g)return;if(g.phase!='over'&&tot<300000)return setTimeout(go,0);
  if(g.phase!='over'){g.phase='over';g.live=0}
  g.shown=1;lvDone()};
 setTimeout(go,0)}
function lvDone(){try{doneGame()}catch(e){console.error(e);lvHome()}}
function lvHome(){try{G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;closeModal()}catch(e){}try{afterSim()}catch(e){console.error(e)}try{homeUI()}catch(e){console.error(e)}}
// the result screen: Continue is the only way out
{const _eu=endUI;endUI=function(...a){const r=_eu.apply(this,a);
  try{if(G&&!lvOwn()&&G.phase=='over'){if(G.leave)return lvDone();const m=$('modal');if(!m.hidden&&m.querySelector('[onclick*="doneGame"]')){const mc=m.querySelector('.mclose');if(mc)mc.remove();m.onclick=null}}}catch(e){console.error(e)}
  return r}}
// saving the result can't leave you on the court
{const _dg=doneGame;doneGame=function(...a){try{return _dg.apply(this,a)}catch(e){console.error(e);if(G)lvHome()}}}
// safety net: a finished game with nothing on screen brings the result screen back
setInterval(()=>{try{if(!G||lvOwn()||G.phase!='over'||!G.shown||G.leave||G.rp||G.viewer)return;const w=$('gamewrap');if(!w||w.hidden||!$('modal').hidden){G.lvT=0;return}
 G.lvT=(G.lvT||0)+1;if(G.lvT>=2){G.lvT=0;endUI()}}catch(e){}},1000);
