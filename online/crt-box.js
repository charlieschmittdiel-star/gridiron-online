'use strict';
// Hardwood Lab and Pitch Lab online: keeps the online leagues apart from your offline ones. Loaded before the game, on
// hoops-league.html / soccer-league.html and on hoops.html / soccer.html. It does nothing on the last two unless they
// run a league game (?match=1 inside the league page, cmatch.js).
//
// The game loads and saves "the current league" by itself. Here everything it keeps under those names (saves and the
// feature switches) lives in memory and never reaches the browser's storage. The switches start as yours, minus career
// and college mode and a few features that only make sense for one person (CRT_OFF).
const CRT_OFF=GOL_SPORT=='soccer'?['academy','undo','slots','tut2','tips']:['allstar','playin','treq','owner','undo','slots','autobk','tut2','tips'];
const CRT_IN=(function(){try{return new URLSearchParams(location.search).get('match')&&parent!==window&&parent.CRLM||null}catch(e){return null}})();
if(/-league\.html$/.test(location.pathname)||CRT_IN)(function(){
 let ls=null;try{ls=window.localStorage}catch(e){return}
 const box=new Map(),pre=GOL_SPORT+'_',mine=k=>k.startsWith(pre+'save')||k.startsWith(pre+'meta')||k==pre+'opt';
 const S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;let o={};
 try{o=JSON.parse(g.call(ls,pre+'opt'))||{}}catch(e){}
 if(typeof o!='object')o={};delete o.mode;o.slot=1;o.p2=0;CRT_OFF.forEach(k=>{o[k]=0});box.set(pre+'opt',JSON.stringify(o));
 if(CRT_IN&&CRT_IN.save)box.set(pre+'save',CRT_IN.save);
 S.getItem=function(k){k=String(k);if(this===ls&&mine(k))return box.has(k)?box.get(k):null;return g.call(this,k)};
 S.setItem=function(k,v){k=String(k);if(this===ls&&mine(k)){box.set(k,String(v));return}return s.call(this,k,v)};
 S.removeItem=function(k){k=String(k);if(this===ls&&mine(k)){box.delete(k);return}return r.call(this,k)}})();
