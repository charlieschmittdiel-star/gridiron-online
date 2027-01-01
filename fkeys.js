'use strict';
// Change the rest of the keys (Gridiron Lab). The moves (juke, spin, hit stick and the rest) could already be changed on
// the Controls page (keys.js). Now the other keys can too: moving (W A S D), Snap, the playbook, formation, hurry-up,
// the disguise, replay, timeout, the camera key and the number keys (plays, throwing to a receiver, shedding a block).
// A new "Moving, before the snap and passing" list sits under the moves on the Controls page, with a Change button on
// each row. The rows on that page that show those keys follow your changes too. The work is done by keymap.js (loaded
// first on the page); a key you pick here can't also be a move key, and the other way round, so the two lists never
// fight over a key. The Neighborhood keeps its own keys. Wraps ctlPage and kbSet. Load it last.
const FKM_ROWS=()=>[['KeyW',['Move up']],['KeyA',['Move left']],['KeyS',['Move down','Replay: slow motion']],['KeyD',['Move right']],
 ['Enter',['Snap','Kick: stop the meter','Replay: leave it']],['KeyB',['Open the playbook']],['KeyO',['Change formation (your QB)']],['KeyH',['Hurry-up / tempo']],
 ['KeyX',['Defensive disguise (before the snap)']],['KeyG',['Guess the play (defense, before the snap)']],['KeyP',['Watch the last play again','Replay: leave it']],['KeyY',['Call a timeout']],['Tab',['Change the camera (with the camera views on)']],
 ['Digit1',['Pick play 1','Throw to receiver 1','Bull rush (blocked pass rusher)']],['Digit2',['Pick play 2','Throw to receiver 2','Swim move (blocked pass rusher)']],
 ['Digit3',['Pick play 3','Throw to receiver 3','Rip move (blocked pass rusher)']],['Digit4',['Pick play 4','Throw to receiver 4','Spin move (blocked pass rusher)']],
 ['Digit5',['Pick play 5','Throw to receiver 5']]];
// keys.js key names ('r', ' ', 'shift', 'arrowup') -> key codes
const fkmCode=k=>k==' '?['Space']:k=='shift'?['ShiftLeft','ShiftRight']:k.startsWith('arrow')?['Arrow'+k[5].toUpperCase()+k.slice(6)]:/^[a-z]$/.test(k)?['Key'+k.toUpperCase()]:/^\d$/.test(k)?['Digit'+k]:[k];
function fkmMoveKeys(){const m=new Map();try{KA.forEach(a=>{const ks=[kbBind(a)];if(OPT.kbp!='classic')(a[5]||[]).forEach(k=>ks.push(k));ks.forEach(k=>fkmCode(k).forEach(c=>{if(!m.has(c))m.set(c,a)}))})}catch(e){}return m}
// a key a move uses is never switched off here (keys.js still needs it), and can't be picked for this list
RMK.keep=c=>fkmMoveKeys().has(c);
RMK.bad=(c,d)=>{const a=fkmMoveKeys().get(c);return a?`${rmkName(c)} is your "${a[2]}" key (in the lists above). Pick another key, or change that one first.`:''};
// while keys.js waits for a move key, or the Neighborhood is open, keys go straight through
RMK.skip=()=>{try{return !!KBW||!!(typeof HD!='undefined'&&HD&&HD.on)}catch(e){return false}};
RMK.rowName=d=>{const r=FKM_ROWS().find(x=>x[0]==d);return r?r[1][0]:rmkName(d)};
// a move can't take a key this list uses
{const _ks=kbSet;kbSet=function(id,k){try{const b=rmkB(),cs=fkmCode(k);for(const d in b)if(cs.includes(b[d])){RMK.msg=`${rmkName(b[d])} is your key for "${RMK.rowName(d)}" (in the list below). Pick another key for that move, or change that one first.`;return}RMK.msg=''}catch(e){}return _ks(id,k)}}
// the Controls page
{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{RMK.redraw=()=>{if(!$('modal').hidden)ctlPage()};const M=$('modal'),tb=M.querySelector('table.ctl');
  if(tb)tb.insertAdjacentHTML('afterend',`<div style="margin-top:14px">${rmkTable(FKM_ROWS(),{title:'Moving, before the snap and passing'})}</div>`)}catch(e){console.error(e)}return r}}
// the fixed rows show your keys (on load, so rows other files add to the page are covered too)
addEventListener('load',()=>{try{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{if(rmkHas())$('modal').querySelectorAll('table.ctl kbd').forEach(k=>{const t=k.textContent;if(t&&t!='press a key...')k.textContent=rmkTxt(t)})}catch(e){}return r}}catch(e){console.error(e)}});
