'use strict';
// Change any key (Hardwood Lab). The Controls page now starts with "Your keys": every key the game uses right now
// (read from the controls list below it, so new moves and switches show up by themselves), what it does, and a Change
// button. The corner legend in a game shows your keys. The work is done by ../keymap.js (loaded first on the page).
// Wraps keysUI and legend. Load it last.
const HKM_MORE=[['KeyP',['Pause']],['KeyY',['Instant replay (and leave it)']],['KeyH',['Hide / show the corner legend']]];
function hkmRows(){let rows=[];try{rows=rmkFromHTML(keysHTML(),/combo/i)}catch(e){console.error(e)}
 HKM_MORE.forEach(([c,w])=>{if(!rows.some(x=>x[0]==c))rows.push([c,w.slice()])});return rows}
RMK.rowName=d=>{const r=RMK.rows.find(x=>x[0]==d);return r?rmkShort(r[1][0]||rmkName(d)):rmkName(d)};
{const _ku=keysUI;keysUI=function(...a){const r=_ku.apply(this,a);try{RMK.redraw=()=>{if(PAGE=='keys')keysUI()};const h=document.querySelector('#ui .main .head')||document.querySelector('#ui .head');
  if(h)h.insertAdjacentHTML('afterend',`<div class="card" id="rmkcard">${rmkTable(hkmRows(),{title:'Your keys'})}</div><div class="card"><p class="small">The list below shows the standard keys. Any key you changed above does the same jobs from its new key.</p></div>`)}catch(e){console.error(e)}return r}}
// the corner legend in a game uses your keys
if(typeof legend=='function'){const _lg=legend;legend=function(...a){if(!rmkHas()||!CX)return _lg.apply(this,a);const ft=CX.fillText;CX.fillText=function(s,...b){return ft.call(this,rmkTxt(s),...b)};try{return _lg.apply(this,a)}finally{CX.fillText=ft}}}
