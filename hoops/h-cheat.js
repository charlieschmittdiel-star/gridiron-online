'use strict';
// Hardwood Lab cheats (secret combos on the Settings page, see ../labcheat.js):
//  Infinite money: your team's cash (franchise) and your career money stay at $999M.
//  Players better than 99: your player (career) or your whole roster (franchise) gets ratings of 115. Switching it
//   off puts the old ratings back.
// (The fast cars code is for the football Neighborhood; basketball has no cars.)
// Wraps hSave and setUI.
LCH_REFRESH=()=>setUI();
LCH_PAGE=()=>typeof PAGE!='undefined'&&PAGE=='set'&&!!R&&!$('ui').hidden;
const hcCar=()=>typeof CAREER=='function'&&CAREER()&&R&&R.car;
function hcMoney(){if(!R)return;if(typeof R.cash=='number'||R.fran)R.cash=Math.max(R.cash||0,999);if(hcCar()&&typeof LF=='function'){const L=LF();L.cash=Math.max(L.cash||0,999)}}
function hcSupList(){if(!R)return[];if(hcCar()){const p=typeof me=='function'?me():null;return p?[p]:[]}return teamPl(0)}
function hcSup(){hcSupList().forEach(p=>{if(lchNeeds(p))lchBoost(p)})}
LCHEATS.push({id:'money',n:'Infinite money',seq:['U','U','D','D','L','R','L','R'],on:hcMoney,off(){}},
 {id:'sup',n:'Players better than 99',seq:['U','U','U','D','D','D'],on:hcSup,off(){R.pl.forEach(lchUnboost)}});
{const _hs=hSave;hSave=function(...a){try{if(lchOn('money'))hcMoney();if(lchOn('sup'))hcSup()}catch(e){}return _hs.apply(this,a)}}
{const _su=setUI;setUI=function(){_su();try{const h=[...document.querySelectorAll('.lt-card h3')].find(x=>x.textContent=='Cheats');if(h)h.insertAdjacentHTML('afterend',lchList())}catch(e){}}}
