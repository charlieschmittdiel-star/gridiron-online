'use strict';
// Upgrade your player (football career): one page for spending XP. Every rating (or rating group, with detailed
// ratings on) with its cost and how far it can still go, where XP comes from, and your X-factor. It sits in the
// sidebar as "Upgrade player", in a banner right under your name on the career home page, and the Neighborhood gym
// links to it (hdpup.js).
// The buttons use the game's own upgrade(k), dsCarUp(gk) and xfUnlock() (and everything wrapped around them: the
// potential caps, the potential range), so nothing about how an upgrade works changes here.
const PUP={msg:'',ok:0};
const pupOn=()=>CAR()&&!!R.me;
function pupNm(p){return{spd:'Speed',str:'Strength',awr:'Awareness',skl:{QB:'Accuracy',RB:'Hands',WR:'Hands',TE:'Hands',DL:'Pass rush',LB:'Tackling',CB:'Coverage',S:'Coverage'}[p.g]||'Skill'}}
const pupDS=()=>typeof DS2=='function'&&DS2()&&typeof dsGAvg=='function';
const pupCap=()=>(typeof potOn=='function'&&potOn())||(typeof fc2PR=='function'&&fc2PR());
// ---------- steep upgrade costs ----------
// Every point costs more than the last, and a lot more near the top: about 4 XP at 50, 20 at 70, 44 at 80, 95 at 90
// and 180 at 98 (it was 3 to 17). Detailed-rating groups use the same price for their 3 boosts. "Steep upgrade
// costs" on the Game features page switches back to the old prices.
{const add=[['Career','xpSteep','Steep upgrade costs','Each rating point costs more XP than the last, and a lot more near the top (about 20 XP at 70, 44 at 80, 95 at 90). Off: the old, flatter prices.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const pupSteep=()=>feat('xpSteep');
function pupCost(v){const o=upCost(v);return pupSteep()?Math.max(o,Math.round(3*Math.pow(1.08,v-45))):o}
// upgrade(k) and dsCarUp(gk) charge upCost; charge the difference first, and give it back if nothing was bought
function pupExtra(f,v,args){if(!pupSteep()||!pupOn())return f.apply(this,args);const extra=pupCost(v)-upCost(v);if(extra<=0)return f.apply(this,args);
 if((R.xp||0)<pupCost(v))return careerHub();R.xp-=extra;const x0=R.xp;let r;try{r=f.apply(this,args)}finally{if(R.xp===x0){R.xp+=extra;save();if(VW.page=='home')careerHub()}}return r}
{const _u=upgrade;upgrade=function(k,...a){const p=meRow();return pupExtra.call(this,_u,p&&p.sk?p.sk[k]:0,[k,...a])}}
if(typeof dsCarUp=='function'){const _d=dsCarUp;dsCarUp=function(gk,...a){const p=meRow();let v=0;try{if(p&&pupDS()){dsSync(p);v=dsGAvg(p,gk)}}catch(e){}return pupExtra.call(this,_d,v,[gk,...a])}}
// run one of the game's upgrade functions without it jumping back to the career home page
function pupQuiet(f){const was=careerHub;careerHub=function(){};try{f()}catch(e){console.error(e)}finally{careerHub=was}}
function pupDo(kind,k){if(!pupOn()||(G&&G.live))return;const p=meRow();if(!p)return;const nm=pupNm(p),o0=ovr(p),xp0=R.xp||0,b0=kind=='g'?0:p.sk[k];
 R.potMsg=null;R.dsLast=null;pupQuiet(()=>kind=='g'?dsCarUp(k):upgrade(k));
 const spent=xp0-(R.xp||0);let m;
 if(spent>0){m=kind=='g'?(R.dsLast||'Upgraded'):`${nm[k]} ${b0} → ${p.sk[k]}`;m+=` (−${spent} XP)`;const o1=ovr(p);if(o1>o0)m+=` · overall ${o0} → ${o1}`}
 else{const c=kind=='g'?pupCost(dsGAvg(p,k)):pupCost(p.sk[k]);m=R.potMsg||R.dsLast||(xp0<c?`Not enough XP yet: that one costs ${c}.`:'That one is maxed.')}
 R.potMsg=null;R.dsLast=null;PUP.msg=m;PUP.ok=spent>0?1:0;save();pupUI()}
function pupXF(){const x0=(R.xfU||[]).length;pupQuiet(()=>xfUnlock());const got=(R.xfU||[]).length>x0;PUP.msg=got?'X-factor unlocked and switched on.':'Not yet: check what it needs below.';PUP.ok=got?1:0;pupUI()}
function pupXFOn(on){const p=meRow(),x=p&&typeof XF!='undefined'&&XF[p.g];if(!x)return;R.xfOn=on?x[0]:null;save();PUP.msg='';pupUI()}
// ---------- the page ----------
function pupUI(){if(!pupOn())return careerHub();if(G&&G.live)return;VW.page='upg';const p=meRow();if(!p)return careerHub();
 try{if(pupDS())dsSync(p)}catch(e){}try{if(typeof fc2PR=='function'&&fc2PR())fc2Range()}catch(e){}
 const xp=R.xp||0,nm=pupNm(p),cap=pupCap(),msg=PUP.msg,ok=PUP.ok;PUP.msg='';
 const bar=(v,mx)=>`<div class="pupbar"><i style="width:${v}%"></i>${cap&&mx!=null?`<u style="left:${mx}%" title="potential ${mx}"></u>`:''}</div>`;
 let rows;
 if(pupDS())rows=POSG[p.g].map(gk=>{const av=dsGAvg(p,gk),c=pupCost(av),I=PSI[p.g],L=DGRP[gk][1].filter(s=>I[s]!=null),room=cap?dsRoom(p,gk)>0:av<99;
   const mx=cap?Math.round(L.reduce((a,s)=>a+p.dm[I[s]],0)/L.length):null;
   return`<div class="puprow"><div class="pupn"><b>${DGRP[gk][0]}</b><span class="small dim">${L.map(s=>`${DSN[s]} ${p.ds[I[s]]}`).join(' · ')}</span></div><div class="pupv"><b>${av}</b>${cap?`<span class="dim">/${mx}</span>`:''}</div>${bar(av,mx)}
    <div class="pupb">${room?B(`pupDo('g','${gk}')`,`Upgrade · ${c} XP`,xp>=c?'':'dim'):'<span class="dim">Maxed</span>'}</div></div>`}).join('');
 else rows=ST.map(k=>{const v=p.sk[k],c=pupCost(v),mx=p.mx[k],room=v<99&&(!cap||v<mx);
   return`<div class="puprow"><div class="pupn"><b>${nm[k]}</b></div><div class="pupv"><b>${v}</b>${cap?`<span class="dim">/${mx}</span>`:''}</div>${bar(v,mx)}
    <div class="pupb">${room?B(`pupDo('k','${k}')`,`+1 · ${c} XP`,xp>=c?'':'dim'):`<span class="dim">${v>=99?'Max':'At potential'}</span>`}</div></div>`}).join('');
 const how=pupDS()?'Each upgrade gives 3 random boosts to the ratings in that group.':'Each upgrade raises that rating by 1.';
 const pr=typeof fc2PR=='function'&&fc2PR()&&R.pr?` Your potential range is <b>${R.pr.lo}-${R.pr.hi}</b>.`:'';
 const rat=card(`Ratings · ${xp} XP to spend`,`<div class="puprows">${rows}</div><p class="small dim">${how} The higher a rating already is, the more XP the next point costs.${cap?` Upgrades stop at your potential (the line on each bar).${pr} Play well to raise it.`:''}</p>`);
 const T=[];T.push(`<li><b>Games:</b> 10 XP to play, +20 for a win, plus your stats. Simmed games give less.</li>`);
 if(typeof trOn=='function'&&trOn())T.push(`<li><b>Training:</b> drills between games (${trS().e} session${trS().e==1?'':'s'} left this week). ${B('trainUI()','Go to training')}</li>`);
 if(typeof feat=='function'&&feat('hood')&&typeof hoodUI=='function')T.push(`<li><b>Neighborhood gym:</b> a paid workout for +10 XP once a week. ${B('hoodUI()','Go to the Neighborhood')}</li>`);
 const earn=card('Earn more XP',`${R.lastXP?`<p class="good small">Last game: ${R.lastXP}</p>`:''}<ul class="pupl">${T.join('')}</ul>`);
 let xf='';if(typeof pxfCard=='function')xf=pxfCard(p,xp,nm);else if(feat('xf')&&typeof XF!='undefined'){const x=XF[p.g];if(x){const has=(R.xfU||[]).includes(x[0]),k=x[3]=='skl'?nm.skl.toLowerCase():{spd:'speed',str:'strength',awr:'awareness'}[x[3]],can=p.sk[x[3]]>=80&&xp>=40;
  xf=card('X-factor',`<div class="big">${x[1]}</div><p>${x[2]}</p>${has?`<p class="good">${R.xfOn==x[0]?'Active':'Unlocked, switched off'}</p>${B(`pupXFOn(${R.xfOn==x[0]?0:1})`,R.xfOn==x[0]?'Turn off':'Turn on')}`
   :`<p class="dim">Needs ${k} 80 (you have ${p.sk[x[3]]}) and 40 XP.</p>${B('pupXF()','Unlock · 40 XP',can?'go':'dim')}`}${feat('xfzone')?'<p class="small dim">In games it switches on after a hot streak.</p>':''}`)}}
 modal(`<div class="hdr"><h1>Upgrade your player</h1><p class="dim">${esc(p.n)} · ${p.g} · age ${p.age} · overall <b>${ovr(p)}</b></p></div>
 <div class="puptop"><div class="pupxp"><b>${xp}</b><span>XP to spend</span></div>${msg?`<p class="${ok?'good':'warn'} pupmsg">${esc(msg)}</p>`:''}</div>
 <div class="dash pupdash">${rat}${xf}${earn}</div><div class="btns" style="margin-top:12px">${B('careerHub()','Back to career home')}</div>`)}
// the Upgrade yourself card on the career home page shows the real prices
{const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!pupOn()||!pupSteep()||(G&&G.live))return r;const m=$('modal'),p=meRow();if(!m||!p)return r;const xp=R.xp||0;
  m.querySelectorAll('.dash section.cardx button[onclick]').forEach(b=>{const oc=b.getAttribute('onclick');let mm=oc.match(/^upgrade\('(\w+)'\)$/),c=null,t;
   if(mm&&/XP/.test(b.textContent)){c=pupCost(p.sk[mm[1]]);t=`+1 · ${c} XP`}else if((mm=oc.match(/^dsCarUp\('(\w+)'\)$/))&&/XP/.test(b.textContent)&&pupDS()){c=pupCost(dsGAvg(p,mm[1]));t=`Upgrade · ${c} XP`}
   if(c!=null){b.textContent=t;b.className=xp>=c?'':'dim'}})}catch(e){console.error(e)}return r}}
// ---------- on the career home page, right under your name ----------
function pupCan(p){const xp=R.xp||0,cap=pupCap();if(pupDS())return POSG[p.g].map(gk=>{const av=dsGAvg(p,gk);return{c:pupCost(av),ok:cap?dsRoom(p,gk)>0:av<99}}).filter(x=>x.ok);
 return ST.map(k=>({c:pupCost(p.sk[k]),ok:p.sk[k]<99&&(!cap||p.sk[k]<p.mx[k])})).filter(x=>x.ok)}
{const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!pupOn()||(G&&G.live))return r;const m=$('modal'),p=meRow();if(!m||!p||m.querySelector('.pupban'))return r;
  const at=m.querySelector('.hdr')||m.querySelector('.dash');if(!at)return r;const xp=R.xp||0,L=pupCan(p),n=L.filter(x=>x.c<=xp).length,lo=L.length?Math.min(...L.map(x=>x.c)):0;
  const sub=!L.length?'Every rating is at its potential. Play well to raise it.':n?`You can afford <b>${n}</b> upgrade${n==1?'':'s'} right now.`:`Next upgrade: <b>${lo} XP</b> (${lo-xp} more to go).`;
  const h=`<div class="pupban ${n?'hot':''}"><div class="pupbi">⬆</div><div class="pupbt"><b>Upgrade your player</b><span><b class="pupbx">${xp} XP</b> to spend · ${sub}</span></div>${B('pupUI()',n?'Upgrade now':'Open','go')}</div>`;
  at.insertAdjacentHTML(at.classList.contains('hdr')?'afterend':'beforebegin',h)}catch(e){console.error(e)}return r}}
// ---------- the sidebar link ----------
(()=>{if(NAVC.some(x=>x[0]=='upg'))return;const i=NAVC.findIndex(x=>x[0]=='train'),j=i<0?NAVC.findIndex(x=>x[0]=='play'):i;NAVC.splice(j<0?1:j+1,0,['upg','pupUI()','Upgrade player'])})();
// ---------- looks ----------
(()=>{const s=document.createElement('style');s.textContent=`
.puptop{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:4px 0 12px}
.pupxp{display:flex;align-items:baseline;gap:8px;background:#0f1d15;border:1px solid #ffffff1a;border-radius:10px;padding:8px 14px}
.pupxp b{font-weight:800;font-size:28px;color:#facc15}.pupxp span{color:#9fc7ad;font-size:13px}
.pupmsg{margin:0;font-weight:700}
.pupdash{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}.pupdash>.cardx:first-child{grid-column:1/-1}
.puprows{display:grid;gap:8px}
.puprow{display:grid;grid-template-columns:minmax(120px,1.3fr) 64px minmax(80px,2fr) auto;align-items:center;gap:10px;padding:6px 8px;border-radius:8px;background:#ffffff08}
.pupn{display:flex;flex-direction:column}.pupv{text-align:right;font-variant-numeric:tabular-nums}.pupv b{font-size:18px}
.pupbar{position:relative;height:10px;border-radius:5px;background:#0f1d15}
.pupbar i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#22c55e,#facc15)}
.pupbar u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff;border-radius:1px;opacity:.85}
.pupb button{white-space:nowrap}
.pupban{display:flex;align-items:center;gap:14px;margin:0 0 14px;padding:10px 14px;border-radius:10px;background:linear-gradient(90deg,#1d3a2a,#18291f);border:1px solid #ffffff1f}
.pupban.hot{border-color:#facc15aa;box-shadow:0 0 0 1px #facc1544,0 4px 16px #facc1522}
.pupbi{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:800 20px sans-serif;background:#facc15;color:#14211a;flex:none}
.pupbt{flex:1;display:flex;flex-direction:column;gap:2px}.pupbt>b{font-weight:800;font-size:17px}.pupbt span{font-size:13.5px;opacity:.9}.pupbx{color:#facc15}
.pupban button{flex:none}
.pupl{margin:4px 0;padding-left:18px}.pupl li{margin:6px 0}.pupl button{margin-left:6px}
@media (max-width:640px){.puprow{grid-template-columns:1fr 54px;}.puprow .pupbar{grid-column:1/-1}.puprow .pupb{grid-column:1/-1}}`;document.head.appendChild(s)})();
