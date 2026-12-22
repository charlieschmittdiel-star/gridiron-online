'use strict';
// Gridiron Lab online: keeps online play and offline play apart. Load this BEFORE the game (index.bundle.js).
//
// The online pages run the normal game, and the normal game loads and saves "the current save" by itself. On these pages
// that save must never be your offline league or career, so everything the game keeps under those names lives in memory
// here (ONBOX) and never reaches the browser's storage. Shared things (playbooks, controls, sound and picture settings,
// the access code, achievements) still use the real storage, so they are the same online and offline.
//
//  - online/franchise.html: a league you host is handed over in sessionStorage ('onfHand', see onf.js), so the game
//    starts up with it exactly as it starts up with an offline save (including bringing older saves up to date).
//  - online/football.html?match=1 (a game between two players, inside franchise.html): the league page hands over the
//    league as it is now (ONFM.save).
const ONBOX=new Map(),onBoxed=k=>/^gd3|^gdhl_gd3|^gdslot_|^gdmode$|^gdnew$/.test(k);
function onBox(){
 let ls=null;try{ls=window.localStorage}catch(e){return}
 const S=Storage.prototype,g=S.getItem,s=S.setItem,r=S.removeItem;
 S.getItem=function(k){k=String(k);if(this===ls&&onBoxed(k))return ONBOX.has(k)?ONBOX.get(k):null;return g.call(this,k)};
 S.setItem=function(k,v){k=String(k);if(this===ls&&onBoxed(k)){ONBOX.set(k,String(v));return}return s.call(this,k,v)};
 S.removeItem=function(k){k=String(k);if(this===ls&&onBoxed(k)){ONBOX.delete(k);return}return r.call(this,k)}}
if(!/football\.html$/.test(location.pathname)||new URLSearchParams(location.search).get('match'))onBox();   // (football.html by itself: only the tests)
// the league handed over by onf.js: {code, when, z (the save, packed or plain)}
let ONHAND=null;
(function(){
 const q=new URLSearchParams(location.search);
 try{if(q.get('match')&&parent!==window&&parent.ONFM&&parent.ONFM.save){ONBOX.set('gd3',parent.ONFM.save);return}}catch(e){}
 const c=(q.get('host')||'').toUpperCase();if(!c)return;
 try{const h=JSON.parse(sessionStorage.getItem('onfHand'));if(h&&h.code===c&&h.z){ONHAND=h;ONBOX.set('gd3',h.z)}}catch(e){}
})();
// In an online league the other human teams use their own depth charts too (offline only your team has one).
// Called after the game has loaded, on both pages. R.onf.seats is explained in onf-sync.js.
function onDepth(){
 const _d=depthOrder;depthOrder=function(tid,g){const a=_d(tid,g),s=tid&&R&&R.onf&&R.onf.seats&&R.onf.seats[tid],dp=s&&s.dp;
  if(!dp||!dp.depth||!dp.depth[g]||!dp.depth[g].length||(dp.dAuto&&dp.dAuto[g]))return a;
  const ix=dp.depth[g],at=p=>{const i=ix.indexOf(p.id);return i<0?999:i};
  return a.slice().sort((x,y)=>(x.inj>0)-(y.inj>0)||at(x)-at(y)||ovr(y)-ovr(x))}}
