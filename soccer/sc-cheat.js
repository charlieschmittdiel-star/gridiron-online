'use strict';
// Pitch Lab cheats (secret combos on the Settings page, see ../labcheat.js):
//  Infinite money: your transfer money (manager) and your career money stay at 999M.
//  Players better than 99: your player (career) or your whole squad (manager) gets ratings of 115. Switching it off
//   puts the old ratings back.
// (The fast cars code is for the football Neighborhood; soccer has no cars.)
// Wraps hSave and setUI.
LCH_REFRESH=()=>setUI();
LCH_PAGE=()=>typeof PAGE!='undefined'&&PAGE=='set'&&!!R&&!$('ui').hidden;
const scCar=()=>typeof CAREER=='function'&&CAREER()&&R&&R.car;
function scMoney(){if(!R)return;if(typeof R.cash=='number')R.cash=Math.max(R.cash,999);if(scCar()&&typeof LF=='function'){const L=LF();L.cash=Math.max(L.cash||0,999)}}
function scSupList(){if(!R)return[];if(scCar()){const p=typeof me=='function'?me():null;return p?[p]:[]}return teamPl(0)}
function scSup(){scSupList().forEach(p=>{if(lchNeeds(p))lchBoost(p)})}
LCHEATS.push({id:'money',n:'Infinite money',seq:['U','U','D','D','L','R','L','R'],on:scMoney,off(){}},
 {id:'sup',n:'Players better than 99',seq:['U','U','U','D','D','D'],on:scSup,off(){R.pl.forEach(lchUnboost)}});
{const _hs=hSave;hSave=function(...a){try{if(lchOn('money'))scMoney();if(lchOn('sup'))scSup()}catch(e){}return _hs.apply(this,a)}}
{const _su=setUI;setUI=function(){_su();try{const h=[...document.querySelectorAll('.lt-card h3')].find(x=>x.textContent=='Cheats');if(h)h.insertAdjacentHTML('afterend',lchList())}catch(e){}}}
