'use strict';
// Tactics board and coaching (Pitch Lab). Switch: "Tactics board and coaching" (Tactics & coaching).
// The Tactics screen (in a match from the pause menu, at half time, and the Tactics page between matches) now has:
//  - Formation: pick any formation, during a match too. Your players move to the new spots straight away (the best
//    man for each spot), and it stays your formation for the next matches.
//  - The board: your eleven on a pitch, as dots with their numbers and names. Drag a dot to move that player's spot
//    (it becomes your Custom formation; his role follows where you put him). Click a dot to pick him.
//  - Team instructions: defensive line (deep / normal / high) and tempo (patient / normal / quick), on top of the
//    mentality, pressing, width and passing you already had.
//  - Player instructions for the picked player: attacking runs (stay back / balanced / get forward), defending (hold
//    position / normal / press high), position (stay wide / normal / come inside) and shooting (look to pass / normal /
//    shoot on sight). Markers on the board show who has instructions.
//  - Set pieces and captain: who takes your corners, free kicks and penalties (or "Best player" to let the game choose),
//    and your captain (he wears the armband, and while he's on the pitch your team tires a little slower).
// In a player career none of this is yours to set: the manager picks the tactics.
// Wraps tacHTML, tacUI, talkUI, planUI, tacMod, homeSpot, teamAI, carrierAI, a3ShotOK, spTaker, penStart, hStep and
// drawPlayer, and leaves the originals alone. Load it after sc-ai4.js.
{const add=[['Tactics','coach2','Tactics board and coaching','A pitch board with draggable players, formation changes during matches, defensive line and tempo, instructions for each player, set-piece takers and a captain.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='book');if(c&&!/\bcoach2\b/.test(c[2]))c[2]+=' coach2'}catch(e){}
const ccOK=()=>feat('coach2')&&typeof R!='undefined'&&!!R&&!(typeof CAREER=='function'&&CAREER());
function CC(){R.coach=R.coach||{};const c=R.coach;c.line=c.line||'norm';c.tempo=c.tempo||'norm';c.pi=c.pi||{};c.sp=c.sp||{};if(c.cap===undefined)c.cap=null;return c}
const CC_LINE={deep:['Deep',-7],norm:['Normal',0],high:['High',7]},CC_TEMPO={slow:['Patient',.85],norm:['Normal',1],fast:['Quick',1.15]};
const CC_PI={run:['Attacking runs',{back:'Stay back',bal:'Balanced',fwd:'Get forward'},'bal'],def:['Defending',{hold:'Hold position',norm:'Normal',press:'Press high'},'norm'],
 wid:['Position',{wide:'Stay wide',norm:'Normal',in:'Come inside'},'norm'],sh:['Shooting',{pass:'Look to pass',norm:'Normal',shoot:'Shoot on sight'},'norm']};
const ccPI=id=>{if(!ccOK())return null;const p=CC().pi[id];return p||null},ccGet=(id,k)=>{const p=ccPI(id);return p&&p[k]||CC_PI[k][2]};
let CCSEL=null,CCCTX='page';
// ---------- who stands where ----------
function ccRows(){// [{p, pos, hx, hy, e}] in slot order
 if(CCCTX=='match'&&G&&G.ent){const E=onT(0).filter(e=>!e.off).sort((a,c)=>a.i-c.i);return E.map(e=>({p:e.p,pos:e.pos,hx:e.hx,hy:e.hy,e,i:e.i}))}
 const lu=lineup(0);return lu.xi.map((p,i)=>({p,pos:lu.slots[i][0],hx:lu.slots[i][1],hy:lu.slots[i][2],e:null,i}))}
function ccSlots(){const F=FORMS[R.t[0].form||'4-4-2']||FORMS['4-4-2'];return F.map(a=>a.slice())}
// a formation picked from the list: in a match, the best man for each new spot moves there now
function ccForm(f){if(!FORMS[f])return;R.t[0].form=f;const F=FORMS[f];
 if(CCCTX=='match'&&G&&G.ent){const E=onT(0).filter(e=>!e.off),gk=E.find(e=>e.pos=='GK'),rest=E.filter(e=>e!==gk),used=new Set();G.slots[0]=F.map(a=>a.slice());
  if(gk){gk.i=0;gk.hx=F[0][1];gk.hy=F[0][2]}
  for(let i=1;i<F.length;i++){const pos=F[i][0];let best=null,bs=-1e9;rest.forEach(e=>{if(used.has(e))return;const v=fitFor(e.p,pos)-Math.abs(e.hy-F[i][2])*3;if(v>bs){bs=v;best=e}});if(!best)continue;used.add(best);best.i=i;best.pos=pos;best.hx=F[i][1];best.hy=F[i][2]}
  const ids=[];for(let i=0;i<F.length;i++){const e=E.find(x=>x.i===i&&used.has(x)||(i===0&&x===gk));ids.push(e?e.p.id:null)}R.xi=R.xi||{};R.xi[0]=ids.every(x=>x!=null)&&ids.length===11?ids:null;say(`Formation: ${f}`,1.2)}
 else{R.xi=R.xi||{};R.xi[0]=null}hSave();ccRender()}
// a dot dragged on the board: that player's spot moves, and the shape becomes the Custom formation
function ccMove(i,hx,hy){const F=ccSlots(),rows=ccRows();const pos=fdRole(hx,hy);F[i]=[pos,+hx.toFixed(3),+hy.toFixed(3)];R.cform=F.map(a=>[a[0],a[1],a[2]]);R.t[0].form='Custom';
 R.xi=R.xi||{};if(rows.length===11){const ids=[];rows.forEach(r=>{ids[r.i]=r.p.id});R.xi[0]=ids.every(x=>x!=null)?ids:null}
 if(CCCTX=='match'&&G&&G.ent){G.slots[0]=F.map(a=>a.slice());onT(0).forEach(e=>{if(e.off)return;const s=F[e.i];if(!s)return;e.hx=s[1];e.hy=s[2];if(e.pos!='GK')e.pos=s[0]})}hSave()}
// ---------- the board and the menus ----------
const ccSel=(val,O,on)=>`<select onchange="${on}">${Object.keys(O).map(k=>`<option value="${k}" ${val==k?'selected':''}>${Array.isArray(O[k])?O[k][0]:O[k]}</option>`).join('')}</select>`;
function ccBoard(rows){const W=520,H=330,X=hx=>18+hx/.8*(W-36),Y=hy=>12+hy*(H-24),c=CC(),col=R.t[0].col;
 return`<svg id="ccsvg" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:640px;touch-action:none;user-select:none;background:repeating-linear-gradient(90deg,#166534 0 52px,#15803d 52px 104px);border-radius:10px">
 <rect x="18" y="12" width="${W-36}" height="${H-24}" fill="none" stroke="#ffffffaa" stroke-width="2"/><line x1="${W/2+57}" y1="12" x2="${W/2+57}" y2="${H-12}" stroke="#ffffff55" stroke-width="2"/>
 <circle cx="${W/2+57}" cy="${H/2}" r="38" fill="none" stroke="#ffffff55" stroke-width="2"/><rect x="18" y="${H/2-72}" width="66" height="144" fill="none" stroke="#ffffffaa" stroke-width="2"/><rect x="18" y="${H/2-34}" width="24" height="68" fill="none" stroke="#ffffff88" stroke-width="2"/>
 <text x="${W-24}" y="${H-18}" fill="#ffffffaa" font-size="12" text-anchor="end">attack &#8594;</text>
 ${rows.map(r=>{const pi=c.pi[r.p.id]||{},mk=[pi.run=='fwd'?'↑':pi.run=='back'?'↓':'',pi.def=='press'?'P':pi.def=='hold'?'H':'',pi.wid=='wide'?'W':pi.wid=='in'?'I':'',pi.sh=='shoot'?'S':pi.sh=='pass'?'p':''].join(''),gk=r.pos=='GK',sel=CCSEL===r.p.id;
  return`<g id="ccd${r.i}" data-i="${r.i}" data-id="${r.p.id}" transform="translate(${X(r.hx)},${Y(r.hy)})" style="cursor:${gk?'pointer':'grab'}">${sel?'<circle r="19" fill="none" stroke="#facc15" stroke-width="3"/>':''}
  <circle r="14" fill="${gk?'#a3e635':col[0]}" stroke="#fff" stroke-width="2"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="${gk?'#111':col[1]}" style="pointer-events:none">${r.p.num}</text>
  <text y="26" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" style="pointer-events:none;paint-order:stroke;stroke:#0008;stroke-width:3px">${esc(r.p.ln)} · ${r.pos}</text>
  ${c.cap===r.p.id?'<circle cx="-12" cy="-12" r="6" fill="#facc15"/><text x="-12" y="-9" text-anchor="middle" font-size="8" font-weight="900" fill="#111" style="pointer-events:none">C</text>':''}
  ${mk?`<text x="13" y="-11" font-size="10" font-weight="900" fill="#fde047" style="pointer-events:none;paint-order:stroke;stroke:#000a;stroke-width:3px">${mk}</text>`:''}</g>`}).join('')}</svg>`}
function ccHTML(){if(!ccOK())return'';const c=CC(),rows=ccRows(),selR=rows.find(r=>r.p.id===CCSEL),pick=(k,name)=>`<label>${name} <select onchange="ccSetSP('${k}',this.value)"><option value="">Best player</option>${rows.filter(r=>r.pos!='GK').map(r=>`<option value="${r.p.id}" ${c.sp[k]===r.p.id?'selected':''}>${r.p.num} ${esc(r.p.ln)}</option>`).join('')}</select></label>`;
 return`<h3>Formation and players</h3><div class="row"><label>Formation ${ccSel(R.t[0].form||'4-4-2',Object.fromEntries(Object.keys(FORMS).filter(f=>f!='Custom'||R.cform).map(f=>[f,f])),'ccForm(this.value)')}</label></div>
 ${ccBoard(rows)}<p class="small">Drag a player to move his spot (it saves as your Custom formation). Click a player for his instructions. Markers: ↑ gets forward, ↓ stays back, P presses, H holds position, W stays wide, I comes inside, S shoots on sight, p looks to pass.</p>
 ${selR?`<div class="card"><b>${selR.p.num} ${esc(selR.p.n)}</b> (${selR.pos})<div class="row">${Object.keys(CC_PI).map(k=>`<label>${CC_PI[k][0]} ${ccSel(ccGet(selR.p.id,k),CC_PI[k][1],`ccSetPI(${selR.p.id},'${k}',this.value)`)}</label>`).join('')}</div>${B(`ccSetPI(${selR.p.id},null)`,'Clear his instructions','xs')}</div>`:''}
 <h3>Team instructions</h3><div class="row"><label>Defensive line ${ccSel(c.line,CC_LINE,"CC().line=this.value;hSave()")}</label><label>Tempo ${ccSel(c.tempo,CC_TEMPO,"CC().tempo=this.value;hSave()")}</label></div>
 <h3>Set pieces and captain</h3><div class="row">${pick('corner','Corners')}${pick('fk','Free kicks')}${pick('pen','Penalties')}<label>Captain <select onchange="CC().cap=this.value?+this.value:null;hSave();ccRender()"><option value="">None</option>${rows.map(r=>`<option value="${r.p.id}" ${c.cap===r.p.id?'selected':''}>${r.p.num} ${esc(r.p.ln)}</option>`).join('')}</select></label></div>`}
function ccSetPI(id,k,v){const c=CC();if(k==null){delete c.pi[id]}else{const p=c.pi[id]=c.pi[id]||{};if(v===CC_PI[k][2])delete p[k];else p[k]=v;if(!Object.keys(p).length)delete c.pi[id]}hSave();ccRender()}
function ccSetSP(k,v){CC().sp[k]=v?+v:null;hSave()}
function ccRender(){const box=$('ccbox');if(!box)return;box.innerHTML=ccHTML();ccBind()}
function ccBind(){const sv=$('ccsvg');if(!sv)return;const W=520,H=330,X=hx=>18+hx/.8*(W-36),Y=hy=>12+hy*(H-24);let drag=null;
 const pt=e=>{const r=sv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
 sv.addEventListener('pointerdown',e=>{const g=e.target.closest('g[data-i]');if(!g)return;const [x,y]=pt(e);drag={i:+g.dataset.i,id:+g.dataset.id,g,x0:x,y0:y,moved:false,gk:ccRows().find(r=>r.i==+g.dataset.i).pos=='GK'};try{sv.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault()});
 sv.addEventListener('pointermove',e=>{if(!drag||drag.gk)return;const [x,y]=pt(e);if(!drag.moved&&Math.hypot(x-drag.x0,y-drag.y0)<5)return;drag.moved=true;
  const hx=clamp((x-18)/(W-36)*.8,.1,.76),hy=clamp((y-12)/(H-24),.04,.96);drag.hx=hx;drag.hy=hy;drag.g.setAttribute('transform',`translate(${X(hx)},${Y(hy)})`);
  const t=drag.g.querySelectorAll('text')[1];if(t){const r=ccRows().find(r=>r.i==drag.i);t.textContent=`${r?r.p.ln:''} · ${fdRole(hx,hy)}`}});
 const up=()=>{if(!drag)return;const d=drag;drag=null;if(d.moved&&d.hx!=null){ccMove(d.i,d.hx,d.hy);CCSEL=d.id;ccRender()}else{CCSEL=CCSEL===d.id?null:d.id;ccRender()}};
 sv.addEventListener('pointerup',up);sv.addEventListener('pointercancel',()=>{drag=null})}
// in a match: the pause-menu Tactics screen and the half-time talk
{const _th=tacHTML;tacHTML=function(){const h=_th();if(!ccOK()||!h)return h;CCCTX='match';return h+`<div id="ccbox">${ccHTML()}</div>`}}
{const _tu=tacUI;tacUI=function(){const r=_tu();try{if(ccOK())ccBind()}catch(e){console.error(e)}return r}}
{const _tk=talkUI;talkUI=function(){const r=_tk();try{if(ccOK())ccBind()}catch(e){console.error(e)}return r}}
// between matches: the Tactics page
{const _pu=planUI;planUI=function(){const r=_pu();try{if(!ccOK())return r;CCCTX='page';const m=document.querySelector('.main .card')||document.querySelector('.main');if(m){m.insertAdjacentHTML('afterend',`<div class="card" id="ccbox">${ccHTML()}</div>`);ccBind()}}catch(e){console.error(e)}return r}}
// ---------- what the instructions do on the pitch (your team only) ----------
const ccTeam=k=>k===0&&ccOK()&&G&&!G.tut&&!G.drill;
{const _tm=tacMod;tacMod=function(k){const t=_tm(k);try{if(!ccTeam(k))return t;const c=CC(),o=Object.assign({},t);o.line=(o.line||0)+CC_LINE[c.line][1];o.tempo=(o.tempo||1)*CC_TEMPO[c.tempo][1];
  const e=G._ccCar;if(e&&e.t===0){const sh=ccGet(e.p.id,'sh');if(sh=='shoot')o.shoot=(o.shoot||1)*1.6;else if(sh=='pass')o.shoot=(o.shoot||1)*.55}return o}catch(err){return t}}}
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);try{if(!ccTeam(e.t)||e.pos=='GK'||!ccPI(e.p.id))return r;const k=e.t,s=G.dir[k],own=goalX(-s),c=G.b.own,att=!!(c&&c.t===k);let X=(r[0]-own)*s,Y=r[1];
  const run=ccGet(e.p.id,'run'),wid=ccGet(e.p.id,'wid');if(run=='back')X-=att?12:4;else if(run=='fwd')X+=att?10:6;X=clamp(X,4,98);
  if(wid=='wide')Y=34+Math.sign(Y-34||1)*Math.max(Math.abs(Y-34)*1.3,22);else if(wid=='in')Y=34+(Y-34)*.55;return[own+s*X,clamp(Y,2,PW-2)]}catch(err){return r}}}
{const _ta=teamAI;teamAI=function(e,dt){try{if(ccTeam(e.t)&&e.pos!='GK'&&G.phase=='live'&&!(e===G.ctl&&!G.auto)&&ccPI(e.p.id)){const b=G.b,c=b.own,k=e.t,s=G.dir[k],own=goalX(-s);
   if(b.own!==e&&!(b.to===e&&!c)){
    const run=ccGet(e.p.id,'run'),def=ccGet(e.p.id,'def');
    if(c&&c.t===k){// attacking
     if(run=='back'){e.run=0;const [hx,hy]=homeSpot(e);return seek(e,hx,hy,.85)}
     if(run=='fwd'&&!(e.run>0)&&!(e.cd.run>0)&&(c.x-own)*s>35&&rnd()<dt*.6){e.run=1.6;e.cd.run=3.5}}
    else if(c&&c.t!==k){// defending
     const D=onT(k).filter(x=>!x.off&&x.pos!='GK').sort((a,x)=>dist(a,c)-dist(x,c));
     if(def=='press'&&D[0]!==e&&dist(e,c)<16){return seek(e,c.x+(own-c.x)*.12,c.y+(34-c.y)*.12,1.05)}
     if(def=='hold'&&D[0]!==e&&dist(e,c)>5){const [hx,hy]=homeSpot(e);return seek(e,hx,hy,.95)}}}}}catch(err){console.error(err)}return _ta(e,dt)}}
{const _ca=carrierAI;carrierAI=function(e,dt){G._ccCar=e;try{return _ca(e,dt)}finally{G._ccCar=null}}}
if(typeof a3ShotOK=='function'){const _ok=a3ShotOK;a3ShotOK=function(e){try{if(ccTeam(e.t)){const sh=ccGet(e.p.id,'sh'),d=shotQuality(e).d;if(sh=='shoot'&&d<28)return true;if(sh=='pass'&&d>12)return false}}catch(err){}return _ok(e)}}
// set-piece takers
if(typeof spTaker=='function'){const _sp=spTaker;spTaker=function(kind,k,x,y){try{if(ccTeam(k)&&(kind=='corner'||kind=='fk')){const id=CC().sp[kind];const e=id&&onT(0).find(x=>!x.off&&x.p.id===id);if(e)return e}}catch(err){}return _sp(kind,k,x,y)}}
{const _ps=penStart;penStart=function(v){const r=_ps(v);try{const P=G&&G.pen;if(P&&v&&ccTeam(v.t)){const id=CC().sp.pen,e=id&&onT(0).find(x=>!x.off&&x.p.id===id);
   if(e&&e!==P.e&&e.pos!='GK'){const o=P.e,ox=o.x,oy=o.y;o.x=e.x;o.y=e.y;e.x=ox;e.y=oy;P.e=e;if(G.ctl===o)G.ctl=e}}}catch(err){console.error(err)}return r}}
// the captain: tiredness builds a little slower for the team while he's on the pitch, and he wears the armband
{const _st=hStep;hStep=function(dt){let before=null;try{if(ccTeam(0)&&G.phase=='live'&&CC().cap!=null&&onT(0).some(e=>!e.off&&e.p.id===CC().cap)){before={};onT(0).forEach(e=>{before[e.p.id]=G.st[e.p.id]})}}catch(err){}
  const r=_st(dt);try{if(before)for(const id in before){const a=before[id],b=G.st[id];if(a!=null&&b!=null&&b<a)G.st[id]=b+(a-b)*.08}}catch(err){}return r}}
{const _dp=drawPlayer;drawPlayer=function(e){_dp(e);try{if(!ccTeam(e.t)||G.auto||CC().cap!==e.p.id)return;const [gx,gy]=P(e.x,e.y,0),h=1.8*S*HZ,w=S*.6,x=gx+w*.55,y=gy-h*.72;CX.fillStyle='#facc15';CX.fillRect(x-w*.18,y-w*.14,w*.36,w*.28);
  if(S>14){CX.fillStyle='#111';CX.font=`900 ${Math.max(7,Math.round(w*.26))}px system-ui`;CX.textAlign='center';CX.textBaseline='middle';CX.fillText('C',x,y+.5)}}catch(err){}}}
