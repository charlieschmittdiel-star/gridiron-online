'use strict';
// Substitutions as a lineup diagram: the five on the court stand on a half-court, the bench sits next to it, and every player
// has a stamina bar below him. Tap a player on the court, then the bench player who takes his spot (or the other way round).
// The screen pops up by itself at a dead ball when a change is recommended (tired, foul trouble, hurt, fouled out), and
// "Substitutions" in the pause menu opens the same screen. It replaces the old table screen (subUI / subDo in h-ui.js).
// Turn "Automatic substitutions" on in Settings and the coach makes the changes instead of the pop-up.

let SUBSEL=null,SUBPOP=false;
// where each lineup slot sits on the diagram: [left %, top %]
const SUBSPOT=[[50,80],[84,62],[16,62],[68,24],[32,24]];
const subMenuOn=()=>!!(G&&G.bench&&G.bench[0]&&G.bench[0].length&&!G.auto&&!G.drill&&!G.street&&!G.tutor&&!G.rp&&!G.viewer&&!(typeof CAREER=='function'&&CAREER()));
const subPl=id=>R.pl.find(p=>p.id===id);
const subStR=id=>G.st[id]!=null?G.st[id]:100;
const subPf=id=>G.bx[id]?G.bx[id][SI.pf]:0;
const subOut=p=>!p||p.inj>0||subPf(p.id)>=6;                 // can't come in
const subBench=()=>G.bench[0].map(subPl).filter(Boolean);
const subKey=()=>G.q*1e5+(G.ql-G.clk);                         // grows all game long, used for the "don't nag" timer
function subWhy(e){const id=e.p.id,pf=subPf(id);
 if(e.hurt)return'Hurt';if(e.fouledOut||pf>=6)return'Fouled out';
 if(G.q<=3&&pf>=G.q+2)return'Foul trouble';
 if(feat('fatigue')&&subStR(id)<52)return'Tired';return''}
function subMsg(e){const n=esc(e.p.ln||e.p.n),w=subWhy(e);
 return w=='Hurt'?`${n} is hurt`:w=='Fouled out'?`${n} fouled out`:w=='Foul trouble'?`${n} is in foul trouble (${subPf(e.p.id)} fouls)`:`${n} is tired (${subSt(e.p.id)}%)`}
const subSt=id=>Math.round(subStR(id));
// healthy bench players, the best fit for his spot first
function subCands(e,strict){return subBench().filter(p=>!subOut(p)&&(!strict||subStR(p.id)>72)).sort((a,b)=>fitSc(b,e)-fitSc(a,e))}
function subNeeds(){return onT(0).filter(e=>subWhy(e)&&subCands(e,!(e.hurt||e.fouledOut||subPf(e.p.id)>=6)).length)}

// put a bench player in for a man on the court (same moves the old subDo made)
function subSwap(outId,inId){const inP=subPl(inId),e=onT(0).find(x=>x.p.id===outId);if(!inP||!e||subOut(inP)||!G.bench[0].includes(inId))return false;
 G.bench[0]=G.bench[0].filter(id=>id!==inId).concat([outId]);const ne=mkEnt(inP,0,e.i);ne.x=e.x;ne.y=e.y;ne.fa=e.fa;G.ent[G.ent.indexOf(e)]=ne;
 if(G.b.h===e)G.b.h=ne;if(G.ctl===e)G.ctl=(typeof CAREER=='function'&&CAREER())?null:ne;if(G.ft&&G.ft.e===e)G.ft.e=ne;if(G.b.tgt===e)G.b.tgt=ne;if(G.b.to===e)G.b.to=ne;if(G.b.sh===e)G.b.sh=ne;
 assignMen();return true}

function subTok(p,where,e,best){const id=p.id,st=subSt(id),pf=subPf(id),bad=where=='bench'&&subOut(p),why=e?subWhy(e):'',me=R.t[G.tm[0]],col=me&&me.col||['#334155','#fff'];
 const tag=bad?(p.inj>0?'Hurt':'Out'):why?why:best?'Best fit':'';
 const cls=['sbt',SUBSEL===id?'sel':'',bad?'dis':'',why?'need':'',best?'best':''].join(' ');
 const pos=where=='court'?`style="left:${SUBSPOT[e.i%5][0]}%;top:${SUBSPOT[e.i%5][1]}%"`:'';
 return`<div class="${cls}" ${pos} ${bad?'':`onclick="subPick(${id})"`}>${tag?`<em class="sbtag${best&&!why&&!bad?' g':''}">${tag}</em>`:''}
  <b class="sbj" style="background:${col[0]};color:${col[1]}">${esc(String(p.num!=null?p.num:''))}</b><span class="sbl">${esc(p.ln||p.n)}</span>
  <span class="sbm">${p.pos} ${ovrPill(ovr(p))}${pf?` <small>${pf}PF</small>`:''}</span>
  <i class="sbar"><em style="width:${st}%;background:${st>60?'#4ade80':st>35?'#fbbf24':'#f87171'}"></em><span>${st}%</span></i></div>`}

const SUBCOURT=`<svg viewBox="0 0 100 72" preserveAspectRatio="none" fill="none" stroke="#ffffffcc" stroke-width=".6"><rect x="0.3" y="3" width="99.4" height="68.7" stroke="#ffffff88"/>
 <rect x="34" y="3" width="32" height="38"/><path d="M38 41A12 12 0 0 1 62 41"/><path d="M38 41A12 12 0 0 0 62 41" stroke-dasharray="1.6 1.6"/>
 <path d="M6 3V31.4A47.5 47.5 0 0 0 94 31.4V3"/><path d="M42 13.5A8 8 0 0 0 58 13.5"/><line x1="44" y1="11" x2="56" y2="11" stroke-width="1"/><circle cx="50" cy="13.5" r="2" stroke="#fb923c" stroke-width=".8"/></svg>`;

function subDraw(){if(!G)return;const on=onT(0).slice().sort((a,b)=>a.i-b.i),bench=subBench(),need=on.filter(e=>subWhy(e));
 const selE=SUBSEL!=null?on.find(e=>e.p.id===SUBSEL):null,selB=SUBSEL!=null&&!selE?subPl(SUBSEL):null,best=selE&&subCands(selE,false)[0];
 const hint=selE?`Now tap the bench player who takes ${esc(selE.p.ln||selE.p.n)}'s spot.`:selB?`Now tap the player on the court ${esc(selB.ln||selB.n)} replaces.`:'Tap a player on the court, then the bench player who replaces him. A bench player can go first too. Tap again to cancel.';
 const head=SUBPOP?`<h2>Coach: time for a change</h2><p>${need.length?need.map(subMsg).join(' · '):'The lineup looks fine now.'}</p>`:`<h2>Substitutions</h2>`;
 const sc=$('modal').scrollTop;
 modal(`${head}<p class="small">${hint} The bar under each player is his stamina.</p><div class="sbwrap">
  <div><div class="sbcourt">${SUBCOURT}${on.map(e=>subTok(e.p,'court',e)).join('')}</div></div>
  <div><h3>Bench</h3><div class="sbbench">${bench.length?bench.map(p=>subTok(p,'bench',null,best&&best.id===p.id)).join(''):'<p class="small">Nobody on the bench.</p>'}</div></div></div>`);
 const mc=$('modal').querySelector('.mclose');if(mc)mc.innerHTML=B('subClose()','Back to the game','big');
 $('modal').onclick=e=>{if(e.target===$('modal'))subClose()};$('modal').scrollTop=sc}

// the pause menu button
function subUI(){SUBPOP=false;subDraw()}
function subPick(id){if(!G)return;const p=subPl(id);if(!p)return;const c=x=>onT(0).some(e=>e.p.id===x);
 if(!c(id)&&subOut(p))return;
 if(SUBSEL===id)SUBSEL=null;
 else if(SUBSEL!=null&&c(SUBSEL)!==c(id)){const o=c(id)?id:SUBSEL,i=c(id)?SUBSEL:id;subSwap(o,i);SUBSEL=null}
 else SUBSEL=id;
 subDraw()}
function subClose(){SUBSEL=null;SUBPOP=false;closeModal();if(G&&G.phase!='over')G.paused=false}

// the pop-up: at a dead ball, if somebody needs a rest, a replacement is ready, and he hasn't been asked about lately
function subAsk(){if(!subMenuOn()||!G.live||G.phase!='dead'||G.paused||!$('modal').hidden||$('gamewrap').hidden||R.autoSub===true)return;
 const k=subKey();if(G.subNext!=null&&k<G.subNext)return;
 if(!subNeeds().length)return;
 G.subNext=k+Math.max(20,G.ql*.2);G.paused=true;SUBSEL=null;SUBPOP=true;subDraw()}
{const _db=deadBall;deadBall=function(t,fn){const r=_db(t,fn);try{subAsk()}catch(e){}return r}}

// your team only changes by itself when "Automatic substitutions" is on; players who fouled out or got hurt are always replaced
{const _s=subs;subs=function(force){if(!subMenuOn()||R.autoSub===true)return _s(force);
 const keep=R.autoSub;R.autoSub=false;try{_s(false)}finally{R.autoSub=keep}
 onT(0).filter(e=>e.fouledOut||e.hurt).forEach(e=>{const c=subCands(e,false)[0];if(c)subSwap(e.p.id,c.id)})}}
