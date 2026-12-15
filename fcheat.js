'use strict';
// Gridiron Lab cheats (secret combos on the Settings page, see labcheat.js):
//  Infinite money: your career money (Neighborhood, perks, cars) and your team's cash never run out (kept at $999M).
//  Players better than 99: your player (career) or your whole roster (league) gets ratings of 115. Switching it off
//   puts the old ratings back.
//  Super fast cars: every Neighborhood car is about 2.6 times as fast.
// Wraps save and settingsUI, and the cars' top speed and acceleration.
LCH_REFRESH=()=>{const m=$('modal'),y=m?m.scrollTop:0;settingsUI();try{$('modal').scrollTop=y}catch(e){}};
LCH_PAGE=()=>{try{const m=$('modal');if(!m||m.hidden)return false;const h=m.querySelector('h1');return!!h&&/^Settings/.test(h.textContent)}catch(e){return false}};
function fcMoney(){if(!R)return;R.money=Math.max(R.money||0,999);if(R.fin&&typeof R.fin.cash=='number')R.fin.cash=Math.max(R.fin.cash,999)}
function fcSupList(){if(!R)return[];if(R.mode=='career'){const p=typeof meRow=='function'?meRow():null;return p?[p]:[]}return teamPl(0)}
function fcSup(){fcSupList().forEach(p=>{if(lchNeeds(p))lchBoost(p)})}
LCHEATS.push({id:'money',n:'Infinite money',seq:['U','U','D','D','L','R','L','R'],on:fcMoney,off(){}},
 {id:'sup',n:'Players better than 99',seq:['U','U','U','D','D','D'],on:fcSup,off(){R.pl.forEach(lchUnboost)}},
 {id:'cars',n:'Super fast cars',seq:['R','R','R','U','U'],on(){},off(){}});
// kept up before every save (new players join the boost, spent money comes back)
{const _sv=save;save=function(...a){try{if(lchOn('money'))fcMoney();if(lchOn('sup'))fcSup()}catch(e){}return _sv.apply(this,a)}}
if(typeof HD_CAR!='undefined')Object.values(HD_CAR).forEach(c=>['top','acc'].forEach(k=>{const v=c[k];Object.defineProperty(c,k,{get:()=>v*(lchOn('cars')?2.6:1),configurable:true,enumerable:true})}));
{const _st=settingsUI;settingsUI=function(...a){const r=_st.apply(this,a);try{const h=[...$('modal').querySelectorAll('h3')].find(x=>x.textContent=='Cheats');if(h)h.insertAdjacentHTML('afterend',lchList())}catch(e){}return r}}
