'use strict';
// Sandbox mode for Gridiron Lab (a cheat, switched on in Settings for one save): every trade you propose is accepted
// (CPU teams don't ask for more value and the salary cap doesn't block it), and the cap doesn't stop you re-signing
// or signing anyone either. Roster sizes still count, and the trade deadline still applies.
// Wraps tradeEval, payroll, resign, signFA, negOffer, holdPay, offerDo, rosterIssues and settingsUI.
{const _te=tradeEval;tradeEval=function(tr){const r=_te(tr);if(r.ok||!ltSbx())return r;if(/Pick players|players \(max|roster would be too big/.test(r.msg))return r;return Object.assign({},r,{ok:true,msg:'Sandbox mode: they accept this trade.'})}}
// the cap check is the first time each of these looks at your payroll: in Sandbox mode that one look sees an empty payroll
let SBXN=0;{const _pr=payroll;payroll=function(t){if(SBXN>0&&(t==null||t===0)){SBXN--;return 0}return _pr(t)}}
function sbxNoCap(fn){if(!ltSbx()||!R)return fn();SBXN=1;try{return fn()}finally{SBXN=0}}
['resign','signFA','negOffer','holdPay','offerDo'].forEach(n=>{const f=window[n];if(typeof f!='function')return;window[n]=function(...a){return sbxNoCap(()=>f.apply(this,a))}});
// being over the cap doesn't hold up your games in Sandbox mode
{const _ri=rosterIssues;rosterIssues=function(){const a=_ri();return ltSbx()?a.filter(x=>!/salary cap/.test(x)):a}}
{const _st=settingsUI;settingsUI=function(...a){const r=_st.apply(this,a);try{const m=$('modal'),h=[...m.querySelectorAll('h3')].find(x=>/^Your save/.test(x.textContent));
  const html=`<h3>Cheats</h3>${ltSbxHTML('save','Every trade you propose is accepted and the salary cap doesn\'t block trades or signings. Roster limits and the trade deadline still apply. Only for this save.')}`;
  if(h)h.insertAdjacentHTML('beforebegin',html);else(m.firstElementChild||m).insertAdjacentHTML('beforeend',html)}catch(e){}return r}}
