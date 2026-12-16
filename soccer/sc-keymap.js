'use strict';
// Change any key (Pitch Lab). The Controls tab now starts with "Your keys": every key the game uses right now (read
// from the controls list under it, so the "Shift to shoot" switch, arrow moves, set pieces and the rest show up by
// themselves), what it does, and a Change button: click it and press the key you want. The control hints strip in a
// match shows your keys. The work is done by ../keymap.js (loaded first on the page), which runs before the
// "Shift to shoot" keys (sc-ctl2.js / sc-ctl3.js), so a key you pick stands in for the key the list shows.
// Wraps keysUI and k3Items. Load it last.
const SKM_MORE=[['KeyP',['Pause / menu']],['KeyY',['Instant replay (and leave it)']],['KeyH',['Hide / show the control hints']]];
function skmRows(){let rows=[];try{rows=rmkFromHTML(keysHTML(),/^Corner plays/i)}catch(e){console.error(e)}
 SKM_MORE.forEach(([c,w])=>{if(!rows.some(x=>x[0]==c))rows.push([c,w.slice()])});
 // corner plays (manager) are the number keys
 try{if(feat('cplay')&&typeof CPLAYS!='undefined')CPLAYS.forEach((c,i)=>{const code='Digit'+(i+1);const t='Corner play: '+(c[1]||i+1);const r=rows.find(x=>x[0]==code);if(r)r[1].push(t);else rows.push([code,[t]])})}catch(e){}
 return rows}
RMK.rowName=d=>{const r=RMK.rows.find(x=>x[0]==d);return r?rmkShort(r[1][0]||rmkName(d)):rmkName(d)};
{const _ku=keysUI;keysUI=function(...a){const r=_ku.apply(this,a);try{RMK.redraw=()=>{if(PAGE=='keys')keysUI()};const h=document.querySelector('#ui .main .head')||document.querySelector('#ui .head');
  if(h)h.insertAdjacentHTML('afterend',`<div class="card" id="rmkcard">${rmkTable(skmRows(),{title:'Your keys'})}</div><div class="card"><p class="small">The list below shows the standard keys. Any key you changed above does the same jobs from its new key.</p></div>`)}catch(e){console.error(e)}return r}}
// the control hints strip in a match uses your keys
if(typeof k3Items=='function'){const _k3=k3Items;k3Items=function(...a){const it=_k3.apply(this,a);if(!it||!rmkHas())return it;try{return it.map(x=>[rmkTxt(x[0]),x[1]])}catch(e){return it}}}
