'use strict';
// Hardwood Lab and Pitch Lab: from the pause menu, sim the game you started and every game after it (the season, or the
// series in the basketball playoffs). The game itself is simmed by simRest() as before; when it ends, its result is saved
// and the home page's own sim does the rest. Not in street games, drills, the tutorial or online. Wraps gameMenu and endUI.
const ssOK=()=>!!(G&&G.phase!='over'&&!G.street&&!G.drill&&!G.tutor&&!G.tut&&!G.viewer&&!G.rp&&!G.olf&&!(typeof CRT!='undefined'&&CRT.on)&&!R.stage);
const ssPO=()=>!!R.po&&typeof simSeriesUI=='function';
function ssGo(){if(!ssOK())return;G.simNext=1;simRest()}
{const _gm=gameMenu;gameMenu=function(...a){const r=_gm.apply(this,a);try{const e=ssOK()&&$('modal').querySelector('.row'),b=e&&e.querySelector('[onclick^="simRest"]');
  if(b&&!e.querySelector('[onclick="ssGo()"]')&&(ssPO()||R.day<R.sched.length-1))b.insertAdjacentHTML('afterend',B('ssGo()',ssPO()?'Sim the rest of the series':typeof simSeriesUI=='function'?'Sim to the playoffs':'Sim to the end of the season'))}catch(e){console.error(e)}return r}}
{const _eu=endUI;endUI=function(...a){const r=_eu.apply(this,a);if(!G||!G.simNext||G.phase!='over')return r;
  G.simNext=0;const po=ssPO();doneGame();if(G||R.stage||R.fired)return r;
  if(po){if(poUserSeries())simSeriesUI()}else if(!R.po)simDaysUI(999);return r}}
