'use strict';
// The Neighborhood gym links to the Upgrade your player page (pup.js in football, labpup.js in basketball and
// soccer). In football it closes the Neighborhood and opens the page; in the town frame of Hardwood Lab and Pitch Lab
// it closes the town and asks the game to open its page (townlink.js passes 'upg' to townClose, labpup.js answers).
// Load it after hood.js (football page and town/index.html).
function hdUpgGo(){if(typeof TOWN!='undefined'&&typeof townSend=='function')return townSend('close',{to:'upg'});
 if(typeof pupUI!='function')return;hoodClose();pupUI()}
{const _g=hdGym;hdGym=function(...a){const r=_g.apply(this,a);try{if(!HD||HD.pan!='gym')return r;const b=document.querySelector('#hdpan .hdpb');if(!b||b.querySelector('.hdupg'))return r;
  const xp=typeof TOWN!='undefined'?'':` You have <b>${R.xp||0} XP</b>.`;
  b.insertAdjacentHTML('afterbegin',`<h3>Your ratings</h3>`+hdRow('Upgrade your player',`Spend XP on your ratings and X-factor.${xp} Leaves the Neighborhood.`,'',hdBtn('hdUpgGo()','Open the upgrade page'),'hdupg'))}catch(e){console.error(e)}return r}}
