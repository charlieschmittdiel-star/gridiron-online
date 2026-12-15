'use strict';
// Shared by all three games: the sliders on the Settings page (timing speed, foul calls...) and the Sandbox mode
// switch. Each game's own file decides what the sliders change; this file only draws them and saves the values.
// Slider values live in OPT (this browser, all saves); Sandbox mode lives in the save itself (R.sbx), so it only
// applies to the league or career you turned it on in.
function ltNum(k,d){const v=OPT[k];return v==null||isNaN(+v)?d:+v}
function ltPct(v){return Math.round(v*100)+'%'}
// a slider row: key in OPT, label, range, default, a short help line, and optional words for the low / high ends
function ltSlider(key,label,min,max,step,def,help,ends){const v=ltNum(key,def);
 return`<div class="lt-row"><div class="lt-top"><b>${label}</b><span id="lt_${key}">${ltPct(v)}</span></div>
 <div class="lt-rng">${ends?`<small>${ends[0]}</small>`:''}<input type="range" min="${min}" max="${max}" step="${step}" value="${v}" oninput="ltSet('${key}',this.value)">${ends?`<small>${ends[1]}</small>`:''}</div>
 ${help?`<small class="lt-help">${help}</small>`:''}<button class="lt-rst" onclick="ltSet('${key}',${def});this.parentNode.querySelector('input').value=${def}">Reset</button></div>`}
function ltSet(k,v){OPT[k]=+v;try{optSave()}catch(e){}const s=document.getElementById('lt_'+k);if(s)s.textContent=ltPct(+v)}
// Sandbox mode: one switch per save
const ltSbx=()=>{try{return!!(R&&R.sbx)}catch(e){return false}};
function ltSbxSet(on,save){if(!R)return;R.sbx=on?1:0;try{save()}catch(e){}}
function ltSbxHTML(saveFn,what){return`<label class="lt-sbx"><input type="checkbox" ${ltSbx()?'checked':''} onchange="ltSbxSet(this.checked,${saveFn})"><span><b>Sandbox mode (cheat)</b><small>${what}</small></span></label>`}
(()=>{if(document.getElementById('ltcss'))return;const s=document.createElement('style');s.id='ltcss';s.textContent=`
.lt-card{margin-top:10px}.lt-row{position:relative;padding:8px 0;border-bottom:1px solid rgba(148,163,184,.18)}.lt-row:last-child{border-bottom:0}
.lt-top{display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding-right:64px}.lt-top span{font-weight:800;color:#fde047}
.lt-rng{display:flex;align-items:center;gap:8px;margin-top:4px}.lt-rng input{flex:1;min-width:0;width:auto}.lt-rng small{opacity:.7;white-space:nowrap}
.lt-help{display:block;opacity:.75;margin-top:3px}.lt-rst{position:absolute;right:0;top:6px;padding:2px 8px;font-size:12px}
.lt-sbx{display:flex;gap:10px;align-items:flex-start;padding:8px 0}.lt-sbx small{display:block;opacity:.75}`;document.head.appendChild(s)})();
