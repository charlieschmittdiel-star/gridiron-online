'use strict';
// Change any key (Gridiron Lab, Hardwood Lab and Pitch Lab). This is the shared part; each game adds its own list of
// keys and puts the table on its Controls page (fkeys.js, hoops/h-keymap.js, soccer/sc-keymap.js).
//  - A change moves a key's whole job: if you put "Space" on J, J now does everything Space did, in every part of the
//    game, and Space does nothing (unless you give it a job too). Picking a key that already has a job swaps the two.
//  - How it works: this listener runs before every other key listener on the page (load this script right after
//    store.js). When you press a key you moved, it stops that key and sends the game the key it is standing in for, so
//    none of the game's own key code had to change. Changes are kept in the game's options (OPT.km: the game's key ->
//    the key you press), so each game has its own layout.
//  - Never changed: Esc (it always closes menus), Ctrl / Alt / Cmd (browser shortcuts), F1-F12. Gamepad and touch
//    buttons are not affected.
const RMK={syn:new WeakSet(),down:{},wait:null,eat:null,msg:'',rows:[],keep:null,skip:null,bad:null,redraw:null,txtOn:1};
const RMKNAME={Space:'Space',Enter:'Enter',Tab:'Tab',Backspace:'Backspace',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',
 ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',
 BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',CapsLock:'Caps Lock',NumpadEnter:'Num Enter',NumpadAdd:'Num +',
 NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .'};
const RMKKEY={Space:' ',Enter:'Enter',Tab:'Tab',Backspace:'Backspace',ShiftLeft:'Shift',ShiftRight:'Shift',ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',
 ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',
 Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`',Escape:'Escape'};
function rmkName(c){if(!c)return'';if(RMKNAME[c])return RMKNAME[c];let m=/^Key([A-Z])$/.exec(c);if(m)return m[1];m=/^Digit(\d)$/.exec(c);if(m)return m[1];
 m=/^Numpad(\d)$/.exec(c);if(m)return'Num '+m[1];return c}
function rmkKey(c){if(RMKKEY[c])return RMKKEY[c];let m=/^Key([A-Z])$/.exec(c);if(m)return m[1].toLowerCase();m=/^(?:Digit|Numpad)(\d)$/.exec(c);if(m)return m[1];return c}
// keys you can't pick
function rmkOK(c){return !!c&&!/^(Escape|Meta|OS|Control|Alt|F\d+|ContextMenu|Pause|PrintScreen|ScrollLock|NumLock|Power|Fn|Unidentified)/.test(c)}
const rmkB=()=>{try{return(typeof OPT!='undefined'&&OPT&&OPT.km&&typeof OPT.km=='object')?OPT.km:{}}catch(e){return{}}};
const rmkHas=()=>{const b=rmkB();for(const k in b)return true;return false};
// the key you press for a game key
const rmkPhys=d=>rmkB()[d]||d;
// what each key you press turns into: a game key, or null (a game key you moved away: it does nothing now)
function rmkMap(){const b=rmkB(),m={};for(const d in b)if(b[d]&&b[d]!==d)m[b[d]]=d;
 for(const d in b)if(!(d in m)&&!(RMK.keep&&RMK.keep(d)))m[d]=null;return m}
function rmkSave(){try{if(typeof optSave=='function')optSave()}catch(e){}}
function rmkSet(d,k){if(typeof OPT=='undefined')return;const b=OPT.km=OPT.km&&typeof OPT.km=='object'?OPT.km:{};const old=rmkPhys(d);
 if(k===old)return;
 // whoever pressed k so far gets this key's old key
 let other=null;for(const x in b)if(x!==d&&b[x]===k)other=x;
 if(!other&&!(k in b)&&k!==d&&RMK.rows.some(r=>r[0]===k))other=k;
 if(other)b[other]=old;b[d]=k;for(const x in b)if(b[x]===x||!b[x])delete b[x];rmkSave()}
function rmkReset(d){if(typeof OPT=='undefined'||!OPT.km)return;if(d==null)OPT.km={};else{const b=OPT.km,cur=b[d];delete b[d];
  // if another key was standing in for this one's key, it goes back too
  for(const x in b)if(b[x]===d)b[x]=cur&&cur!==x?cur:x;for(const x in b)if(b[x]===x)delete b[x]}rmkSave()}
function rmkAsk(d){RMK.wait={d};RMK.msg='';try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}if(RMK.redraw)RMK.redraw()}
function rmkRedo(){if(RMK.redraw)try{RMK.redraw()}catch(e){console.error(e)}}
// ---------- the listener (first on the page) ----------
const rmkSkipEv=e=>RMK.syn.has(e)||(typeof GSO!='undefined'&&GSO&&GSO.mine&&typeof GSO.mine.has=='function'&&GSO.mine.has(e));
function rmkEv(e){try{if(rmkSkipEv(e))return;const code=e.code;
 // the key you just picked: its key-up goes nowhere (so a Space or Enter can't click a button on the page)
 if(e.type=='keyup'&&RMK.eat&&RMK.eat===code){RMK.eat=null;e.preventDefault();e.stopImmediatePropagation();return}
 // waiting for the key you want
 if(RMK.wait){if(e.type=='keyup')return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;RMK.eat=code;const d=RMK.wait.d;
  if(code=='Escape'){RMK.wait=null;RMK.msg='';return rmkRedo()}
  if(!rmkOK(code)){RMK.msg=`${rmkName(code)||'That key'} can't be used. Pick another key.`;return rmkRedo()}
  const why=RMK.bad&&RMK.bad(code,d);if(why){RMK.msg=why;return rmkRedo()}
  rmkSet(d,code);RMK.wait=null;RMK.msg=`${RMK.rowName?RMK.rowName(d):rmkName(d)}: now ${rmkName(code)}.`;return rmkRedo()}
 if(!code||(RMK.skip&&RMK.skip()))return;
 let to;
 if(code in RMK.down){to=RMK.down[code];if(e.type=='keyup')delete RMK.down[code]}
 else{if(e.type!='keydown'||!rmkHas())return;if((e.ctrlKey||e.metaKey||e.altKey))return;const tg=e.target;if(tg&&tg.tagName&&/INPUT|SELECT|TEXTAREA/.test(tg.tagName))return;
  const m=rmkMap();if(!(code in m))return;to=m[code];RMK.down[code]=to}
 if(to===code)return;
 e.stopImmediatePropagation();const scroll=/^(Space|Arrow|Tab)/.test(code);
 if(to==null){if(scroll)e.preventDefault();return}
 const ev=new KeyboardEvent(e.type,{key:rmkKey(to),code:to,location:/Right$/.test(to)?2:/Left$/.test(to)&&/Shift/.test(to)?1:0,repeat:e.repeat,shiftKey:/Shift/.test(to)?e.type=='keydown':e.shiftKey,bubbles:true,cancelable:true});
 RMK.syn.add(ev);const tg=e.target&&e.target.isConnected&&e.target.dispatchEvent?e.target:document.body;
 if(!tg.dispatchEvent(ev)||scroll)e.preventDefault()}catch(err){console.error(err)}}
addEventListener('keydown',rmkEv,true);addEventListener('keyup',rmkEv,true);
addEventListener('blur',()=>{RMK.down={}});
// ---------- reading a game's own controls table to see what each key does ----------
// codes in the key column of a controls row ("W A S D", "Q or Tab", "hold Right Shift", "1-5, or click him", "↑ ↓ ← →")
function rmkParse(t){const out=[];const add=c=>{if(!out.includes(c))out.push(c)};let s=' '+String(t).replace(/\([^)]*\)/g,' ')+' ';
 const rep=(re,f)=>{s=s.replace(re,(...a)=>{f(...a);return' '})};
 rep(/Right Shift|R Shift/g,()=>add('ShiftRight'));rep(/Left Shift/g,()=>add('ShiftLeft'));rep(/\bShift\b/g,()=>add('ShiftLeft'));
 rep(/\bSpace\b/g,()=>add('Space'));rep(/\bTab\b/g,()=>add('Tab'));rep(/\bEnter\b/g,()=>add('Enter'));rep(/\bEsc(ape)?\b/g,()=>0);
 rep(/\bWASD\b/g,()=>['KeyW','KeyA','KeyS','KeyD'].forEach(add));
 rep(/\b[Aa]ny arrow\b|\barrows\b|\b[Aa]rrow (toward|away|ahead)[a-z ]*/g,()=>['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].forEach(add));
 rep(/↑/g,()=>add('ArrowUp'));rep(/↓/g,()=>add('ArrowDown'));rep(/←/g,()=>add('ArrowLeft'));rep(/→/g,()=>add('ArrowRight'));
 rep(/\b(\d)\s*-\s*(\d)\b/g,(m,a,b)=>{for(let i=+a;i<=+b;i++)add('Digit'+i)});
 rep(/(^|[\s,·/(])([A-Z])(?=$|[\s,·/)])/g,(m,p,l)=>add('Key'+l));rep(/(^|[\s,·/(])(\d)(?=$|[\s,·/)])/g,(m,p,d)=>add('Digit'+d));
 return out}
const rmkShort=l=>String(l).replace(/\s*\([^)]*\)/g,'').split(/[.:;]\s/)[0].trim();
// rows from a controls table: [[code, [what it does...]], ...], moving keys first
function rmkFromHTML(html,skip){const d=document.createElement('div');d.innerHTML=html;const map=new Map();let sec='';
 d.querySelectorAll('tr').forEach(tr=>{const th=tr.querySelector('th');if(th){sec=th.textContent.trim();return}
  const td=tr.querySelectorAll('td');if(td.length<2)return;const lab=td[0].textContent.trim(),keys=td[1].textContent.trim();
  if(!lab||/^Gamepad|^Controller/i.test(lab)||(skip&&skip.test(sec)))return;
  rmkParse(keys).forEach(c=>{if(!map.has(c))map.set(c,[]);const L=map.get(c),D={KeyW:' up',KeyA:' left',KeyS:' down',KeyD:' right'},t=rmkShort(lab)+(/^Move$/.test(rmkShort(lab))&&D[c]?D[c]:'');if(t&&!L.includes(t))L.push(t)})});
 const order=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 const rows=[...map.entries()].filter(([c])=>rmkOK(c));rows.sort((a,b)=>{const ia=order.indexOf(a[0]),ib=order.indexOf(b[0]);return(ia<0?99:ia)-(ib<0?99:ib)});return rows}
// ---------- the table on the Controls page ----------
// rows: [[game key, what it does (text or list)], ...]; each game hands its own and calls rmkTable() where it wants it
function rmkTable(rows,opt){opt=opt||{};RMK.rows=rows;const b=rmkB(),esc2=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 // keys you changed that the game doesn't list right now (a switch turned off) stay on the list so you can put them back
 for(const d in b)if(!rows.some(r=>r[0]===d))rows.push([d,['(not used with your current switches)']]);
 const tr=rows.map(([d,what])=>{const w=RMK.wait&&RMK.wait.d===d,cur=rmkPhys(d),ch=cur!==d,L=Array.isArray(what)?what:[what];
  const txt=L.slice(0,6).join(' · ')+(L.length>6?` · and ${L.length-6} more`:'');
  return`<tr class="${ch?'rmkch':''}"><td>${esc2(txt)}</td><td style="white-space:nowrap"><kbd>${w?'press a key...':esc2(rmkName(cur))}</kbd>${ch?` <small class="dim">(was ${esc2(rmkName(d))})</small>`:''}</td><td style="white-space:nowrap"><button class="rmkb" onclick="rmkAsk('${d}')">${w?'Waiting... (Esc cancels)':'Change'}</button>${ch?` <button class="rmkb" onclick="rmkReset('${d}');rmkRedo()">Undo</button>`:''}</td></tr>`}).join('');
 return`<div class="rmkw">${opt.title?`<h3>${opt.title}</h3>`:''}<p class="small">Click <b>Change</b>, then press the key you want. The new key takes over everything the old one did; if it already had a job, the two keys swap. Esc can't be changed.</p>
  ${RMK.msg?`<p class="small" style="color:#fde047"><b>${esc2(RMK.msg)}</b></p>`:''}
  <table class="t ctl rmkt"><tr><th>What it does</th><th>Your key</th><th></th></tr>${tr}</table>
  <p>${rmkHas()?`<button class="rmkb" onclick="if(confirm('Put every key back the way it was?')){rmkReset();rmkRedo()}">Put every key back</button>`:'<span class="small dim">You are using the standard keys.</span>'}</p></div>`}
// key names in on-screen hints follow your changes ("Space", "E · Q", "W A S D", "hold Right Shift", ...)
function rmkTxt(s){if(typeof s!='string'||!RMK.txtOn||!rmkHas())return s;const b=rmkB(),nm=c=>c in b?rmkName(b[c]):null;
 return s.replace(/Right Shift|R Shift|Left Shift|\bShift\b|\bSpace\b|\bTab\b|\bEnter\b|\bWASD\b|\bW A S D\b|(?<![A-Za-z])[A-Z](?![A-Za-z])|(?<![\w-])\d(?![\w-])/g,m=>{
  if(m=='WASD'||m=='W A S D'){const L=['KeyW','KeyA','KeyS','KeyD'];if(!L.some(c=>c in b))return m;return L.map(c=>rmkName(rmkPhys(c))).join(m=='WASD'?'':' ')}
  const c=m=='Right Shift'||m=='R Shift'?'ShiftRight':m=='Left Shift'||m=='Shift'?'ShiftLeft':m=='Space'?'Space':m=='Tab'?'Tab':m=='Enter'?'Enter':/^\d$/.test(m)?'Digit'+m:'Key'+m;
  const n=nm(c);return n==null?m:n})}
// a quick stylesheet for the table
{const s=document.createElement('style');s.textContent='.rmkt{width:100%;max-width:100%}.rmkt td{vertical-align:middle}.rmkt td:first-child{white-space:normal!important;width:100%}.rmkw{overflow-x:auto}.rmkt tr.rmkch td{background:rgba(250,204,21,.08)}.rmkb{padding:3px 10px;margin:1px 2px;font-size:12px}.rmkt kbd{white-space:nowrap}';(document.head||document.documentElement).appendChild(s)}
