'use strict';
// Playoff bracket (Hardwood Lab, B20). The Playoffs page showed only this round's series as a flat grid. Now:
//  - During the playoffs: the whole bracket, both conferences feeding the Finals in the middle, every round with its
//    series score, the winner in bold and the loser faded, seeds next to each team, your team highlighted, rounds
//    still to come shown as TBD.
//  - During the season: the projected bracket "if the playoffs started today", seeded from the current standings
//    (top 8 in each conference), on the Playoffs page and under the standings.
// Rounds are kept as they finish, so a bracket shows every result from playoffs started after this update (for a
// save already in the middle of the playoffs, earlier rounds show the matchups without their scores).
// Works for college too (Sweet 16 to the title game). Wraps poAdvance, poUI and standUI. Load it after h-fran.js
// and h-hl.js.
{const _pa=poAdvance;poAdvance=function(){try{const P=R.po;if(P&&P.ser&&P.ser.every(serDone)){P.hist=P.hist||[];P.hist[P.rd]=P.ser.map(s=>({a:s.a,b:s.b,w:s.w.slice()}))}}catch(err){console.error(err)}return _pa()}}
const brMk=s=>[[s[0],s[7]],[s[3],s[4]],[s[2],s[5]],[s[1],s[6]]];
const brConf=c=>typeof CONFN=='function'?CONFN()[c]:['East','West'][c];
// all four rounds: arrays of {a,b,w} (w null when the score isn't known), a/b null for TBD
function brRounds(proj){const P=R.po,seedsArr=proj?[seeds(0).slice(0,8),seeds(1).slice(0,8)]:P.seeds,rounds=[];
 const r0=seedsArr[0].length>=8&&seedsArr[1].length>=8?brMk(seedsArr[0]).concat(brMk(seedsArr[1])).map(([a,b])=>({a,b,w:null})):[];
 const win=s=>{if(!s||s.a==null||s.b==null)return null;if(s.w&&(s.w[0]||s.w[1])){const need=Math.ceil(((P&&P.best)||5)/2);if(s.w[0]>=need)return s.a;if(s.w[1]>=need)return s.b}return s.adv!=null?s.adv:null};
 for(let r=0;r<4;r++){let L=null;
  if(!proj&&P){if(P.hist&&P.hist[r])L=P.hist[r];else if(r===P.rd&&P.champ==null)L=P.ser;else if(r===P.rd&&P.champ!=null&&P.ser&&P.ser.length===1)L=P.ser}
  if(!L){if(r===0)L=r0;else{const prev=rounds[r-1]||[],n=Math.max(1,prev.length/2);L=[];for(let i=0;i<n;i++){const A=prev[i*2],B=prev[i*2+1];L.push({a:win(A),b:win(B),w:null})}}}
  rounds.push(L.map(s=>({a:s.a,b:s.b,w:s.w?s.w.slice():null})))}
 // a round in the past without scores: mark who went through, from the next round
 for(let r=0;r<3;r++){const next=rounds[r+1],alive=new Set();next.forEach(s=>{if(s.a!=null)alive.add(s.a);if(s.b!=null)alive.add(s.b)});rounds[r].forEach(s=>{if(!s.w&&(alive.has(s.a)||alive.has(s.b)))s.adv=alive.has(s.a)?s.a:s.b})}
 return{rounds,seedsArr}}
function brBox(s,seedsArr,proj){const need=Math.ceil(((R.po&&R.po.best)||5)/2);
 const row=(t,i)=>{if(t==null)return`<div class="brt tbd"><span class="brs"></span><span>TBD</span><b></b></div>`;const T=R.t[t],sd=(seedsArr[0].indexOf(t)+1)||(seedsArr[1].indexOf(t)+1)||'';
  const w=s.w?s.w[i]:null,won=s.w?w>=need:s.adv===t,lost=s.w?s.w[1-i]>=need:(s.adv!=null&&s.adv!==t);
  return`<div class="brt${won?' win':''}${lost?' out':''}${t===0?' me':''}"><span class="brs">${sd}</span><span>${esc(T.ab)}</span><b>${w!=null&&!proj?w:won&&!proj?'W':''}</b></div>`};
 return`<div class="brm">${row(s.a,0)}${row(s.b,1)}</div>`}
function brHTML(proj){try{const P=R.po;if(!proj&&!P)return'';const {rounds,seedsArr}=brRounds(proj);if(!rounds[0].length)return'';
 const names=typeof RDN!='undefined'?RDN:['Round 1','Round 2','Conference finals','Finals'];
 const col=(L,title)=>`<div class="brc"><div class="brh">${esc(title)}</div><div class="brl">${L.map(s=>brBox(s,seedsArr,proj)).join('')}</div></div>`;
 const half=(r,c)=>{const L=rounds[r],n=L.length/2;return r<3?L.slice(c*n,(c+1)*n):L};
 const cols=[col(half(0,0),names[0]),col(half(1,0),names[1]),col(half(2,0),names[2]),col(rounds[3],names[3]),col(half(2,1),names[2]),col(half(1,1),names[1]),col(half(0,1),names[0])];
 const champ=P&&P.champ!=null&&!proj?`<p class="brchamp">Champions: <b>${esc(R.t[P.champ].n)}</b></p>`:'';
 return`<div class="card"><h3>${proj?'Projected playoff bracket':'Playoff bracket'}</h3><p class="small">${proj?`If the playoffs started today: the top 8 in each conference by record.${feat('playin')?' (Seeds 7 to 10 play in first.)':''}`:`${esc(brConf(0))} on the left, ${esc(brConf(1))} on the right.`}</p>
  ${champ}<div class="brwrap"><div class="brg">${cols.join('')}</div></div></div>`}catch(err){console.error(err);return''}}
// styles (kept here so the bracket works without touching hoops.css)
try{const st=document.createElement('style');st.textContent=`.brwrap{overflow-x:auto}.brg{display:grid;grid-template-columns:repeat(7,minmax(92px,1fr));gap:6px;min-width:680px}
.brc{display:flex;flex-direction:column}.brh{font:700 11px system-ui;color:#94a3b8;text-align:center;margin-bottom:4px;min-height:26px}
.brl{display:flex;flex-direction:column;justify-content:space-around;flex:1;gap:6px}.brm{background:#0f172a;border:1px solid #1e293b;border-radius:7px;padding:3px 6px}
.brt{display:flex;gap:6px;align-items:center;font:600 12px system-ui;padding:1px 0}.brt span:nth-child(2){flex:1}.brt.win{font-weight:800;color:#fde68a}.brt.out{opacity:.45}
.brt.me span:nth-child(2){color:#fb923c}.brt.tbd{color:#64748b}.brs{font:700 10px system-ui;color:#64748b;min-width:12px}.brchamp{font-size:15px}`;document.head.appendChild(st)}catch(e){}
{const _pu=poUI;poUI=function(){const r=_pu();try{const m=document.querySelector('.main')||$('mainpg');if(!m)return r;const html=R.po?brHTML(false):(R.sched&&R.sched.length?brHTML(true):'');
   if(!html)return r;if(R.po){const old=m.querySelector('.bracket');const card=old&&old.closest('.card');if(card)card.outerHTML=html;else m.insertAdjacentHTML('beforeend',html)}else m.insertAdjacentHTML('beforeend',html)}catch(err){console.error(err)}return r}}
{const _su=standUI;standUI=function(){const r=_su();try{if(R.po||!(R.sched&&R.sched.length))return r;const m=document.querySelector('.main')||$('mainpg');if(m)m.insertAdjacentHTML('beforeend',brHTML(true))}catch(err){console.error(err)}return r}}
