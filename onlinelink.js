'use strict';
// The way into Online franchise (online/franchise.html, see online/README.md): a league where friends each run a team.
//  - the Online button at the top of the sidebar. On the online pages the same button says Offline and goes back
//  - "Online franchise" in the list of saves (Settings > Saves), next to Leagues and Careers. Those leagues live in the
//    same browser storage as the other save slots, under online:CODE, and only the online page opens them.
// Online and offline are separate: nothing online touches an offline save. Its switch is on the Game features page.
// Wraps shellHTML() and slotFill(); the originals stay as they were.
{const a=['Presentation','online','Online button','Shows the Online button at the top of the sidebar and your online leagues in your saves: make a league, give friends the join code, and everybody runs a team.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
const OLPAGE=/\/online\/[^/]*$/.test(location.pathname),   // the online pages run this same bundle: there the button goes back
 OLMATCH=OLPAGE&&/[?&]match=/.test(location.search);        // a league game in its frame: no button
const ONLL=`<button class="ni onl" onclick="olSwitch()" style="color:#93c5fd;border:1px solid #93c5fd66;text-align:center;margin:0 0 4px">${OLPAGE?'Offline':'Online'}</button>`;
const olShow=()=>!OLMATCH&&(OLPAGE||feat('online'));
// the switch. Out of an open league it asks first and leaves it properly (onfLeave in online/onf.js)
function olSwitch(){if(!OLPAGE)return olOpen();
 if(typeof ONF!='undefined'&&ONF.on)return onfLeave(1);
 if(typeof GOL!='undefined'&&GOL.role&&!confirm('Go offline? You leave the online room.'))return;
 try{if(typeof saveFlush=='function')saveFlush()}catch(e){}location.href=new URL('index.html',document.baseURI).href}
{const _sh=shellHTML;shellHTML=function(...a){const r=_sh.apply(this,a);try{if(olShow()&&typeof r=='string'&&!r.includes('class="ni onl"'))return r.replace(/<div class="brand">[\s\S]*?<\/span><\/div><\/div>/,m=>m+ONLL)}catch(e){}return r}}
// the first screen can be drawn before this file loads, so add the button to it once the page is ready
addEventListener('load',()=>{try{const s=document.querySelector('.side');if(olShow()&&s&&!s.querySelector('.onl')){const p=s.querySelector('.brand');if(p)p.insertAdjacentHTML('afterend',ONLL)}}catch(e){}});

// the online leagues saved in this browser, newest first: [{code, when, info:{team, season, rec, who:[names]}}]
async function olList(){const db=await slotDB(),r=IDBKeyRange.bound('online:','online:\uffff');
 return new Promise((ok,no)=>{const o=[],q=db.transaction('slots','readonly').objectStore('slots').openCursor(r);
  q.onsuccess=()=>{const c=q.result;if(!c)return ok(o.sort((a,b)=>b.when-a.when));const v=c.value,m=String(c.key).slice(7);if(v&&v.data&&v.info&&/^[A-Z0-9]{4}$/.test(m))o.push({code:m,when:v.when||0,info:v.info});c.continue()};q.onerror=()=>no(q.error)})}
async function olRemove(c){if(!confirm('Delete online league '+c+'? This cannot be undone.'))return;try{await mlDel('online:'+c)}catch(e){}slotFill()}
// leaving for the online page from the saves list: not in the middle of a game
function olOpen(q){if(G&&G.live){alert('Finish or leave the current game first.');return}try{if(typeof saveFlush=='function')saveFlush()}catch(e){}location.href='online/franchise.html'+(q||'')}
if(!OLPAGE){const _sf=slotFill;slotFill=async function(...a){const r=await _sf.apply(this,a);try{const box=$('slotbox'),t=box&&box.querySelector('table');if(!t||!feat('online'))return r;
 const L=await olList();if(!t.isConnected)return r;const b=t.tBodies[0]||t;b.querySelectorAll('.olr').forEach(x=>x.remove());
 b.insertAdjacentHTML('beforeend',`<tr class="olr"><td colspan="4"><b>Online franchise (you and your friends each run a team)</b></td></tr>`+
  L.map(x=>`<tr class="olr"><td><b>${x.code}</b></td><td>${esc(x.info.team)}${x.info.who&&x.info.who.length?` <span class="dim small">with ${esc(x.info.who.join(', '))}</span>`:''}</td><td class="small">Season ${esc(x.info.season)} · ${esc(x.info.rec)}</td><td>${B(`olOpen('?host=${x.code}')`,'Open this league')}${B(`olRemove('${x.code}')`,'Delete')}</td></tr>`).join('')+
  `<tr class="olr"><td></td><td colspan="2" class="dim">${L.length?'':'None yet'}</td><td>${B("olOpen('?new=1')",'Start an online franchise')}${B('olOpen()','Join with a code')}</td></tr>`)}catch(e){console.error(e)}return r}}
