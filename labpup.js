'use strict';
// Upgrade your player (Hardwood Lab and Pitch Lab careers): a full page in the sidebar instead of the small upgrade
// popup, also in a banner right under your name on the career home page. Your level and XP, every rating group with
// its ratings, your potential and an upgrade button, where XP comes from, and your X-factors. The game's own
// carUp(gk) does the upgrading; the old "Upgrade my player" button (carUpUI) now opens this page. The Neighborhood
// gym links here too (hdpup.js asks townlink.js to close the town with 'upg'). Shared by hoops/ and soccer/; load
// it after ../townlink.js and the sport's career file.
const lpG=()=>CA.sport=='hoops'?HG:SG;
const lpOn=()=>CAREER()&&!!R&&!!R.car&&!!me();
const lpPer=()=>CA.sport=='hoops'?2:1, lpXFev=()=>CA.sport=='hoops'?3:4;   // points per level, X-factor every N levels (h-car.js / sc-car.js)
// ---------- steep level costs ----------
// Each level needs a lot more XP than the one before: basketball 100+40×level+15×level², soccer 160+60×level+25×level²
// (level 10 now needs 2000 XP in basketball, was 500; 3260 in soccer, was 760). "Steep upgrade costs" on the Game
// features page switches back to the old, flatter curve.
{const add=[['Career','xpSteep','Steep upgrade costs','Each level needs a lot more XP than the last (level 10 needs about four times as much as before). Off: the old, flatter curve.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c&&!c[2].split(' ').includes('xpSteep'))c[2]+=' xpSteep'}catch(e){}
{const _ln=lvlNeed;lvlNeed=function(l,...a){const b=_ln.call(this,l,...a);if(!feat('xpSteep'))return b;const L=Math.max(0,+l||0);return Math.round(b+L*L*(CA.sport=='hoops'?15:25))}}
function lpUI(){if(!lpOn())return homeUI();if(G&&G.live)return;PAGE='upg';closeModal();const p=me(),C=R.car,need=lvlNeed(C.lvl),GR=lpG();
 const gks=Object.keys(GR).filter(g=>g!='gk'||p.pos=='GK');
 const grp=gk=>{const ks=GR[gk][1],av=Math.round(ks.reduce((a,k)=>a+p.sk[k],0)/ks.length),room=hRoom(p,gk)>0;
  return`<div class="lpgrp"><div class="lpgh"><b>${GR[gk][0]}</b><span class="lpav">${av}</span>${room?B(`carUp('${gk}')`,'Upgrade · 1 point',C.pts?'':'off'):'<span class="small dim">At potential</span>'}</div>
  ${ks.map(k=>`<div class="lprt"><span>${esc(CA.rname(k))}</span><i><em style="width:${p.sk[k]}%"></em><u style="left:${p.mx[k]}%"></u></i><b>${p.sk[k]}</b><small>/${p.mx[k]}</small></div>`).join('')}</div>`};
 const nxf=lpXFev()-C.lvl%lpXFev(),XK=Object.keys(XF);
 const xfh=feat('xf')?lcCard(`X-factors · ${C.xf.length} of ${XK.length}`,`${C.xf.length?C.xf.map(k=>`<p><b>${XF[k][0]}</b>: <span class="small">${XF[k][1]}</span></p>`).join(''):'<p class="small">None yet.</p>'}
  ${C.xf.length<XK.length?`<details class="lpxl"><summary>${XK.length-C.xf.length} more you can choose from</summary>${XK.filter(k=>!C.xf.includes(k)).map(k=>`<p class="small"><b>${XF[k][0]}</b>: ${XF[k][1]}</p>`).join('')}</details>`:''}
  ${C.pendingXF?`<p class="w">A new X-factor is waiting.</p>${B('xfPick()','Pick your X-factor','big')}`:C.xf.length<XK.length?`<p class="small">You pick a new one every ${lpXFev()} levels: next at level ${C.lvl+nxf}.</p>`:'<p class="small">You have them all.</p>'}`):'';
 const T=[`<li><b>${CA.term.games[0].toUpperCase()+CA.term.games.slice(1)}:</b> XP for playing, winning and your stats. Simmed ${CA.term.games} give less.</li>`];
 if(typeof lcOn=='function'&&lcOn()&&feat('drills'))T.push(`<li><b>Training:</b> drills between ${CA.term.games} (${lcS().e} session${lcS().e==1?'':'s'} left). ${B('lcTrainUI()','Go to training','xs')}</li>`);
 if(typeof tlOn=='function'&&tlOn())T.push(`<li><b>Neighborhood gym:</b> a paid workout for +10 XP once a week. ${B('townOpen()','Go to the Neighborhood','xs')}</li>`);
 shell(`<div class="head ph lphead"><div>${feat('faces')&&typeof faceSVG=='function'?faceSVG(p,64):''}</div><div style="flex:1"><h1>Upgrade your player</h1><p>${esc(p.n)} · ${esc(CA.sport=='hoops'?POSN[p.pos]:(typeof CPOS!='undefined'&&CPOS[p.pos])||p.pos)} · ${p.age} years</p></div><div class="ov">${ovrPill(ovr(p))}<small> overall</small></div></div>
 <div class="grid3 lptop">${lcCard(`Level ${C.lvl}`,`<div class="lpxp"><em style="width:${Math.min(100,C.xp/need*100)}%"></em></div><p class="small">${Math.round(C.xp)} / ${need} XP to level ${C.lvl+1}. Each level gives ${lpPer()} upgrade point${lpPer()>1?'s':''}.</p>`)}
  ${lcCard('Upgrade points',`<div class="lppts"><b>${C.pts}</b><span>to spend</span></div><p class="small">Each point gives 3 random boosts inside one group, up to your potential (the white line).</p>`)}
  ${lcCard('Earn more XP',`<ul class="lpl">${T.join('')}</ul>`)}</div>
 <div class="lpgrps">${gks.map(grp).join('')}</div>${xfh}<p>${B('careerHome()','Back to career home')}</p>`)}
// the old upgrade popup opens the page; upgrading from the page stays on it
{const _cu=carUpUI;carUpUI=function(...a){if(lpOn())return lpUI();return _cu.apply(this,a)}}
// ---------- on the career home page, right under your name ----------
{const _ch=careerHome;careerHome=function(...a){const r=_ch.apply(this,a);try{if(!lpOn()||(G&&G.live))return r;const m=$('mainpg');if(!m||m.querySelector('.lpban'))return r;
  const C=R.car,p=me(),need=lvlNeed(C.lvl),room=Object.keys(lpG()).filter(g=>g!='gk'||p.pos=='GK').some(g=>hRoom(p,g)>0);
  const sub=C.pendingXF&&feat('xf')?'A new X-factor is waiting for you.':C.pts&&room?`You have <b>${C.pts}</b> upgrade point${C.pts==1?'':'s'} to spend.`:!room?'Every group is at your potential.':`Level ${C.lvl}: <b>${Math.round(C.xp)} / ${need} XP</b> to the next point${lpPer()>1?'s':''}.`;
  const hot=(C.pts&&room)||(C.pendingXF&&feat('xf'));
  const h=`<div class="lpban ${hot?'hot':''}"><div class="lpbi">⬆</div><div class="lpbt"><b>Upgrade your player</b><span>${sub}</span><div class="lpxp"><em style="width:${Math.min(100,C.xp/need*100)}%"></em></div></div>${B('lpUI()',hot?'Upgrade now':'Open','big')}</div>`;
  const hd=m.querySelector('.head');if(hd)hd.insertAdjacentHTML('afterend',h);else m.insertAdjacentHTML('afterbegin',h)}catch(e){console.error(e)}return r}}
// ---------- the sidebar ----------
(()=>{if(!NAV.some(x=>x[0]=='upg')){const i=NAV.findIndex(x=>x[0]=='home');NAV.splice(i+1,0,['upg','Upgrade player','lpUI()'])}if(!NAVC.includes('upg')){const i=NAVC.indexOf('home');NAVC.splice(i+1,0,'upg')}})();
{const _ok=navOK;navOK=function(k,...a){if(k=='upg')return lpOn();return _ok.call(this,k,...a)}}
// ---------- from the Neighborhood gym ----------
{const _tc=townClose;townClose=function(to,...a){if(to=='upg'&&lpOn()){const r=_tc.call(this,'home',...a);try{lpUI()}catch(e){console.error(e)}return r}return _tc.call(this,to,...a)}}
// ---------- looks ----------
(()=>{const s=document.createElement('style');s.textContent=`
.lphead{display:flex;gap:14px;align-items:center}
.lpxl{margin:6px 0}.lpxl summary{cursor:pointer;font-size:13px;opacity:.85}.lpxl p{margin:4px 0 4px 10px}
.lpban{display:flex;align-items:center;gap:14px;margin:0 0 14px;padding:10px 16px;border-radius:12px;background:linear-gradient(90deg,#1e293b,#111a2e);border:1px solid #334155}
.lpban.hot{border-color:#facc15aa;box-shadow:0 0 0 1px #facc1544,0 4px 16px #facc1522}
.lpbi{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 20px sans-serif;background:#facc15;color:#0f172a;flex:none}
.lpbt{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.lpbt>b{font-size:17px}.lpbt span{font-size:13.5px;color:#cbd5e1}.lpbt .lpxp{max-width:360px;height:6px;margin:4px 0 0}
.lpban button{flex:none}
.lpxp{height:12px;border-radius:6px;background:#1e293b;overflow:hidden;margin:6px 0}.lpxp em{display:block;height:100%;background:linear-gradient(90deg,#f97316,#facc15)}
.lppts{display:flex;align-items:baseline;gap:8px}.lppts b{font-size:30px;color:#facc15}.lppts span{color:#94a3b8}
.lpl{margin:4px 0;padding-left:18px}.lpl li{margin:6px 0}.lpl button{margin-left:6px}
.lpgrps{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px;margin:0 0 14px}
.lpgrp{background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:10px 12px}
.lpgh{display:flex;align-items:center;gap:10px;margin-bottom:6px}.lpgh b{flex:1;font-size:15px}.lpav{font:800 18px sans-serif;color:#facc15}
.lpgh button.off{opacity:.45}
.lprt{display:grid;grid-template-columns:110px 1fr 26px 30px;align-items:center;gap:6px;font-size:12.5px;margin:4px 0}
.lprt i{height:8px;background:#1e293b;border-radius:4px;position:relative}.lprt em{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#22c55e,#facc15)}
.lprt u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;opacity:.8}.lprt b{text-align:right}.lprt small{color:#64748b}`;document.head.appendChild(s)})();
