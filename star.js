'use strict';
// Halftime star graphics: a "Stars of the half" panel with a player card for each team's standout.
// One file for all three games; it works out which game it is in from the globals that exist.
(function(){
const F=typeof FEATS!='undefined'?FEATS:typeof HFEATS!='undefined'?HFEATS:null;
const GAME=typeof halfPick=='function'?'f':typeof halfUI=='function'?'h':typeof talkUI=='function'?'s':'';
if(!GAME)return;
if(F&&!F.some(f=>f[1]=='stars'))F.push([GAME=='f'?'On the field':GAME=='h'?'On the court':'On the pitch','stars','Halftime stars','A graphic at halftime showing each team\'s standout player and their numbers.']);
const on=()=>typeof feat=='function'?feat('stars'):true;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function css(){if(document.getElementById('starcss'))return;const s=document.createElement('style');s.id='starcss';
 s.textContent='.stars{margin:10px 0;padding:10px;border-radius:12px;background:linear-gradient(135deg,#0f172a,#1e293b);border:1px solid #facc15}.stars h3{margin:0 0 8px;color:#facc15;letter-spacing:.12em;text-transform:uppercase;font-size:13px;text-align:center}.stars .sr{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.stars .sc{flex:1 1 210px;max-width:300px;display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.07);border-left:5px solid var(--tc,#facc15);animation:starIn .6s ease-out both}.stars .sc:nth-child(2){animation-delay:.25s}.stars .av{flex:none;width:54px;height:54px;border-radius:50%;background:var(--tc,#475569);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;color:#fff;overflow:hidden;box-shadow:0 0 0 3px #facc15,0 0 14px rgba(250,204,21,.6)}.stars .av img{width:100%;height:100%;object-fit:cover;image-rendering:pixelated}.stars .nm{font-weight:800;font-size:15px;color:#fff}.stars .tm{font-size:11px;color:#94a3b8;margin-bottom:3px}.stars .ch{display:flex;gap:5px;flex-wrap:wrap}.stars .ch span{background:#facc15;color:#1e293b;border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700}.stars .st{color:#facc15;font-size:11px}@keyframes starIn{from{transform:translateX(-40px) scale(.9);opacity:0}to{transform:none;opacity:1}}';
 document.head.appendChild(s)}
function card(c){const ini=(c.name||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
 let face='';try{if(c.p&&typeof pface=='function')face=pface(c.p,54)||''}catch(e){}
 return`<div class="sc" style="--tc:${E(c.col||'#facc15')}"><div class="av">${face||E(ini)}</div><div><div class="st">★ STAR OF THE HALF</div><div class="nm">${E(c.name)}</div><div class="tm">${E(c.team)}${c.pos?' · '+E(c.pos):''}</div><div class="ch">${c.chips.map(x=>`<span>${E(x)}</span>`).join('')}</div></div></div>`}
function panel(cs){cs=cs.filter(Boolean);if(!cs.length)return'';css();return`<div class="stars"><h3>Stars of the half</h3><div class="sr">${cs.map(card).join('')}</div></div>`}
const col=t=>{const c=t&&(t.col||t.colors||t.c);return Array.isArray(c)?c[0]:typeof c=='string'?c:undefined};
// ---- football: best box score per team ----
function fStars(){if(typeof G=='undefined'||!G||!G.box||typeof R=='undefined')return'';
 const by={};R.pl.forEach(p=>by[p.id]=p);const best={};
 for(const id in G.box){const p=by[id];if(!p)continue;const s=G.box[id],v=k=>s[SI[k]]||0;
  const sc=v('py')/25+v('ptd')*4-v('pi')*3+v('ry')/10+v('rtd')*6+v('ty')/10+v('tt')*6+v('tk')*.8+v('sk')*4+v('in')*5+v('fgm')*3;
  if(sc>0&&(!best[p.tid]||sc>best[p.tid].sc))best[p.tid]={p,s,v,sc}}
 return panel(Object.keys(best).sort((a,b)=>best[b].sc-best[a].sc).slice(0,2).map(t=>{const b=best[t],v=b.v,ch=[];
  if(v('py')>0)ch.push(v('py')+' pass yds');if(v('ptd'))ch.push(v('ptd')+' pass TD');if(v('pi'))ch.push(v('pi')+' INT');
  if(v('ry')>0)ch.push(v('ry')+' rush yds');if(v('rtd'))ch.push(v('rtd')+' rush TD');
  if(v('tt'))ch.push(v('tt')+' rec TD');if(v('ty')>0)ch.push(v('ty')+' rec yds');
  if(v('tk'))ch.push(v('tk')+' tackles');if(v('sk'))ch.push(v('sk')+' sacks');if(v('in'))ch.push(v('in')+' INT');if(v('fgm'))ch.push(v('fgm')+' FG');
  const T=R.t[b.p.tid];return{p:b.p,name:b.p.n,team:T?T.n:'',pos:b.p.g,col:col(T),chips:ch.slice(0,4)}}))}
// ---- hoops: top scorer per team ----
function hStars(){try{const r=gameResult();return panel([0,1].map(k=>{const T=r.res.T[k],rows=T.ps.map((p,i)=>[p,T.box[i]]).sort((a,b)=>b[1][SI.pts]-a[1][SI.pts]);if(!rows.length)return null;const[p,b]=rows[0],t=R.t[k==0?r.a:r.b];
  return{p,name:p.n||p.ln,team:t?t.n:'',pos:p.pos,col:col(t),chips:[b[SI.pts]+' pts',(b[SI.orb]+b[SI.drb])+' reb',b[SI.ast]+' ast',...(b[SI.stl]?[b[SI.stl]+' stl']:[]),...(b[SI.blk]?[b[SI.blk]+' blk']:[])]}}))}catch(e){return''}}
// ---- soccer: best rated per team ----
function sStars(){try{const r=gameResult();return panel([0,1].map(k=>{const T=r.res.T[k],sc=b=>b[SI.g]*5+b[SI.a]*3+b[SI.sot]*.6+b[SI.tkl]*.4+b[SI.int]*.3+b[SI.sv]*.8+b[SI.pas]*.02,rows=T.ps.map((p,i)=>[p,T.box[i]]).sort((a,b)=>sc(b[1])-sc(a[1]));if(!rows.length)return null;const[p,b]=rows[0],t=R.t[k==0?r.a:r.b],ch=[];
  if(b[SI.g])ch.push(b[SI.g]+(b[SI.g]>1?' goals':' goal'));if(b[SI.a])ch.push(b[SI.a]+' assist'+(b[SI.a]>1?'s':''));if(b[SI.sh])ch.push(b[SI.sh]+' shots');if(b[SI.sv])ch.push(b[SI.sv]+' saves');if(b[SI.tkl])ch.push(b[SI.tkl]+' tackles');if(b[SI.pas])ch.push(b[SI.pas]+' passes');
  return{p,name:p.n||p.ln,team:t?t.n:'',pos:p.pos,col:col(t),chips:ch.slice(0,4)}}))}catch(e){return''}}
const mk={f:fStars,h:hStars,s:sStars}[GAME];
function inject(after){if(!on())return;try{const m=document.getElementById('modal');if(!m||m.hidden)return;if(m.querySelector('.stars'))return;const h=m.querySelector(after);if(!h)return;const html=mk();if(html)h.insertAdjacentHTML('afterend',html)}catch(e){}}
if(GAME=='f'){const _q=quarterOver;quarterOver=function(){const q=G.q,r=_q.apply(this,arguments);if(q==2&&G.q==3&&G.paused)inject('h1');return r}}
if(GAME=='h'){const _h=halfUI;halfUI=function(){const r=_h.apply(this,arguments);inject('h2');return r}}
if(GAME=='s'){const _t=talkUI;talkUI=function(){const r=_t.apply(this,arguments);inject('h2');return r}}
})();
