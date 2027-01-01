'use strict';
// Gridiron Lab (football): finding your way around the big playbook.
//  * Cards come in groups with a heading (quick passes, deep shots, screens, inside runs... blitzes, run stoppers).
//  * Three menus narrow it down: the kind of play, what it is good for (by tag), and the formation.
//  * A star on a card keeps it in the Favorites tab ('gdfav' in the browser's storage).
//  * In couch mode Player 2 picks from one grouped menu.
//  * A strip at the bottom tells you about the play under the mouse, or the one you have called: what it is for, and the
//    quarterback's reads (reads.js).
// What is picked here (PB6) is only about what you see, so it isn't part of the game's state.
// Wraps pbHTML. Load it after plays3.js, st3.js, plays6.js, def6.js and reads.js.
{const add=[['Playbook','pbook6','Playbook groups and filters','The playbook is sorted into groups, with menus for the kind of play, the situation and the formation, favorites, and a strip that explains each play.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{pclCat('book','pbook6')}catch(e){}
const PB6={o:{k:'',t:'',f:''},d:{k:'',t:'',f:''},hov:'',cur:'',u:1};
let PB6V={o:[],d:[]};try{const v=JSON.parse(lsGet('gdfav'));if(v&&Array.isArray(v.o)&&Array.isArray(v.d))PB6V=v}catch(e){}
const pb6S=u=>u?'o':'d',pb6All=u=>u?allP():DALL();

// the formation a play lines up in: its own name for it, or what it looks like
function pb6Form(pl){if(pl.form)return pl.form;const p=pl.p,wide=[1,2,3,4,5].filter(i=>Math.abs(p[i][1]-26.5)>9),l=wide.filter(i=>p[i][1]<26.5).length,r=wide.length-l,gun=p[0][0]<=-4,back=p[5][0]<=-2.2&&Math.abs(p[5][1]-26.5)<9;
 if(!back)return'Empty';if(!wide.length||p[1][1]>18&&p[2][1]<40)return'Goal line';
 if(Math.max(l,r)>=3)return p[2][1]-p[4][1]<3?'Bunch right':l>r?'Trips left':'Trips right';return l>1&&r<2?'Twins':gun?(p[5][0]<=-6?'Pistol':'Shotgun'):p[5][0]<=-7?'Deep back':'Singleback'}
function pb6Kind(u,pl,n){return u?p6Kind(pl,n):d6Kind(pl,n)}
const pb6DForm=pl=>{const r=pl.p.filter(e=>e[2]=='r').length;return r<=3?'3 rush':r==4?'4 rush':r==5?'5 rush':'6 or more rush'};

// ---------- the strip ----------
function pb6Info(u,n){const pl=pb6All(u)[n];if(!pl)return'';const K=u?P6K:D6K,own=u?CP[n]:DCP[n],d=qrInfo(n,u)||(own?'Your own '+(u?'play.':'defense.'):'');
 let b='';if(u){const l=feat('reads')?qrList(n,1):[];b=pl.run&&pl.rpo?l.slice(0,1).map(x=>`<span class="pb6r"><i style="background:${x[4]}">Throw</i>${x[2]} <small>${x[3]}</small></span>`).join(''):l.map(x=>`<span class="pb6r"><i style="background:${x[4]}">${x[1]}</i>${x[2]} <small>${x[3]}</small></span>`).join('')}
 else{const deep=pl.p.filter(e=>e[2]=='z'&&e[3][0]>=12).length,man=pl.p.filter(e=>e[2]=='m').length,spy=pl.p.some(e=>e[2]=='s');b=[pb6DForm(pl),deep?deep+' deep':'nobody deep',man?man+' in man':'',spy?'a spy on the quarterback':''].filter(Boolean).map(x=>`<span class="pb6r">${x}</span>`).join('')}
 return`<div class="pb6n"><b>${esc(n)}</b><small>${K[pb6Kind(u,pl,n)]||''}${u?' · '+pb6Form(pl):''}</small></div><div class="pb6d">${esc(d)}</div>${b?`<div class="pb6rs">${b}</div>`:''}`}
function pb6Show(n){const e=$('pb6i');if(!e||PB6.hov===n)return;PB6.hov=n;e.innerHTML=pb6Info(PB6.u,n||PB6.cur)}
{const pb=$('pb');if(pb){const over=e=>{const c=e.target.closest&&e.target.closest('[data-p],[data-d]');pb6Show(c?c.dataset.p||c.dataset.d:'')};pb.addEventListener('pointerover',e=>{if(e.pointerType!='touch')over(e)});pb.addEventListener('focusin',over);pb.addEventListener('pointerleave',()=>pb6Show(''))}}

// ---------- the menus and the star ----------
function pb6Set(u,k,v){PB6[pb6S(u)][k]=v;const e=$('pb');if(e)e.scrollTop=0;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();ui()}
function pb6Clear(u){PB6[pb6S(u)]={k:'',t:'',f:''};ui()}
function pb6Star(ev,u,el){ev.stopPropagation();ev.preventDefault();const c=el.closest('.card'),n=c&&(c.dataset.p||c.dataset.d),a=PB6V[pb6S(u)];if(!n)return;const i=a.indexOf(n);if(i<0)a.push(n);else a.splice(i,1);lsSet('gdfav',JSON.stringify(PB6V));ui()}
const pb6Sel=(u,k,lab,opts)=>{const v=PB6[pb6S(u)][k];return`<select class="${v?'on':''}" aria-label="${lab}" onclick="event.stopPropagation()" onchange="pb6Set(${u?1:0},'${k}',this.value)"><option value="">${lab}</option>${opts.map(([a,t])=>`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(t)}</option>`).join('')}</select>`};

{const _pb=pbHTML;pbHTML=function(u){if(!feat('pbook6')||!G||!P||!feat('coach2'))return _pb.call(this,u);u=!!u;const fk=u?'pbF':'pbD',fav=G[fk]=='fav',had=G[fk];let h;
 if(fav)G[fk]='all';try{h=_pb.call(this,u)}finally{if(fav)G[fk]=had}
 try{const box=document.createElement('div');box.innerHTML=h;const cards=box.querySelector('.cards'),tabs=box.querySelector('.p3tabs');if(!cards||!tabs)return h;
  const all=pb6All(u),K=u?P6K:D6K,S=PB6[pb6S(u)],F=PB6V[pb6S(u)],nm=c=>c.getAttribute(u?'data-p':'data-d'),form=n=>u?pb6Form(all[n]):pb6DForm(all[n]),tag=n=>u?offTags(n):defTags(n);
  let list=[...cards.children].filter(c=>c.classList.contains('card')),plays=list.filter(c=>all[nm(c)]),other=list.filter(c=>!all[nm(c)]);
  if(fav){plays=plays.filter(c=>F.includes(nm(c)));other=[]}
  const info=new Map(plays.map(c=>{const n=nm(c);return[c,[pb6Kind(u,all[n],n),form(n),tag(n)]]}));
  // the menus offer what is in this tab
  const uniq=a=>[...new Set(a)],ks=Object.keys(K).filter(k=>plays.some(c=>info.get(c)[0]==k)),fs_=uniq(plays.map(c=>info.get(c)[1])).sort(),ts=(u?OTAGS:DTAGS).filter(t=>t!='Base'&&plays.some(c=>info.get(c)[2].includes(t)));
  const k=ks.includes(S.k)?S.k:'',f=fs_.includes(S.f)?S.f:'',t=ts.includes(S.t)?S.t:'';
  if(k||f||t){plays=plays.filter(c=>{const i=info.get(c);return(!k||i[0]==k)&&(!f||i[1]==f)&&(!t||i[2].includes(t))});other=[]}
  const sug=G[fk]=='sug',touch=typeof TOUCH=='function'&&TOUCH();cards.textContent='';
  if(!sug)plays.sort((a,b)=>ks.indexOf(info.get(a)[0])-ks.indexOf(info.get(b)[0]));
  let last='';plays.forEach(c=>{const g=info.get(c)[0];if(!sug&&g!=last){last=g;cards.insertAdjacentHTML('beforeend',`<div class="pb6h">${K[g]} <small>${plays.filter(x=>info.get(x)[0]==g).length}</small></div>`)}cards.appendChild(c)});
  if(other.length){if(plays.length&&!sug)cards.insertAdjacentHTML('beforeend',`<div class="pb6h">Special teams</div>`);other.forEach(c=>cards.appendChild(c))}
  if(!plays.length&&!other.length)cards.innerHTML=`<p class="small dim pb6e">${fav&&!F.length?'Tap the star on a card to keep it here.':'Nothing fits all of that.'}</p>`;
  [...cards.querySelectorAll('.card')].forEach((c,i)=>{const kb=c.querySelector('kbd'),n=nm(c);if(kb)kb.remove();if(i<9&&!touch)c.insertAdjacentHTML('afterbegin',`<kbd>${i+1}</kbd>`);
   if(all[n]){const on=F.includes(n);c.insertAdjacentHTML('beforeend',`<span class="pb6s ${on?'on':''}" title="${on?'Take it out of your favorites':'Keep it in your favorites'}" onclick="pb6Star(event,${u?1:0},this)">${on?'&#9733;':'&#9734;'}</span>`);
    const sp=c.querySelector('span');if(sp&&sp.lastChild&&sp.textContent.includes(' (run)'))sp.innerHTML=sp.innerHTML.replace(' (run)','')}});
  tabs.insertAdjacentHTML('beforeend',`<button class="${fav?'on':''}" onclick="event.stopPropagation();G.${fk}='fav';ui()">Favorites</button>`);
  tabs.insertAdjacentHTML('afterend',`<div class="pb6m">${pb6Sel(u,'k','Any kind',ks.map(x=>[x,K[x]]))}${pb6Sel(u,'t','Good for anything',ts.map(x=>[x,x]))}${pb6Sel(u,'f',u?'Any formation':'Any pass rush',fs_.map(x=>[x,x]))}${k||f||t?`<button onclick="event.stopPropagation();pb6Clear(${u?1:0})">Clear</button>`:''}<small>${plays.length} ${u?(plays.length==1?'play':'plays'):(plays.length==1?'defense':'defenses')}</small></div>`);
  PB6.u=u;PB6.cur=(u?P.name:P.dpn)||'';const n=PB6.hov&&all[PB6.hov]?PB6.hov:PB6.cur;box.insertAdjacentHTML('beforeend',`<div id="pb6i">${pb6Info(u,n)}</div>`);box.classList.add('pb6');h=box.innerHTML}catch(e){console.error(e)}return h}}
// couch mode: Player 2's plays were a button each, which covers the field with a book this size. One menu, in groups.
// (The .p2l around it is what online/p2.js takes away when Player 2 is on another computer.)
function pb6P2(n){if(!G||G.phase!='pre'||!n)return;if(G.poss=='C'){G.p2off=n;applyPlay(n)}else{G.p2def=n;applyDef(n)}ui()}
function pb6Couch(){const pl=$('plays'),b=pl?[...pl.querySelectorAll('.p2b[data-p2]')]:[];if(b.length<40)return;const u=G.poss=='U',all=pb6All(!u),K=u?D6K:P6K,cur=u?P.dpn:P.name,g={};
 b.forEach(x=>{const n=x.dataset.p2,k=pb6Kind(!u,all[n],n);(g[k]=g[k]||[]).push(n);x.remove()});const l=pl.querySelector('.p2l');if(!l)return;
 l.insertAdjacentHTML('beforeend',` <select class="pb6p2" aria-label="Player 2's call" onclick="event.stopPropagation()" onchange="this.blur();pb6P2(this.value)">${Object.keys(K).filter(k=>g[k]).map(k=>`<optgroup label="${K[k]}">${g[k].map(n=>`<option ${n==cur?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>`)}
// closing the book forgets what the mouse was on
{const _ui=ui;ui=function(...a){if(G&&!G.pbOpen)PB6.hov='';const r=_ui.apply(this,a);try{pb6Couch()}catch(e){console.error(e)}const e=$('pb');if(e)e.classList.toggle('pb6',!!(feat('pbook6')&&feat('coach2')));return r}}
{const s=document.createElement('style');s.textContent=`#pb.pb6{padding-bottom:0}#pb.pb6 .p3c{padding:6px 10px;gap:12px}#pb.pb6 .p3c .p3ci{font-size:22px}#pb.pb6 .p3c .p3cn{display:inline-block;margin-right:10px}#pb.pb6 .p3c .p3cw,#pb.pb6 .p3c .p3ca{display:inline-block;margin:0 10px 0 0}#pb.pb6 .p3c .p3go{padding:8px 16px}
.pb6m{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 8px}.pb6m select{font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid #ffffff2e;background:#1a2438;color:#fff;max-width:46vw}.pb6m select.on{border-color:#ffd84d;color:#ffd84d}.pb6m button{padding:5px 12px;font-size:13px}.pb6m small{color:#9fb0cc;margin-left:auto}
html body #pb.pb6 .cards{grid-template-columns:repeat(auto-fill,minmax(142px,1fr))}html body #pb.pb6 .card svg{width:100%;height:auto;aspect-ratio:112/80}#pb.pb6 .card.on .p3t{color:#0b1410cc}
#pb .pb6h{grid-column:1/-1;font-weight:700;font-size:15px;color:#fff;margin:8px 0 0;padding-bottom:3px;border-bottom:1px solid #ffffff24}#pb .pb6h:first-child{margin-top:0}#pb .pb6h small{color:#9fb0cc;font-weight:500;margin-left:4px}#pb .pb6e{grid-column:1/-1}
.pb6p2{font:600 14px sans-serif;padding:7px 8px;border-radius:8px;border:1px solid #f87171;background:#fecaca;color:#3b0a0a;max-width:60vw}
.card .pb6s{position:absolute;top:0;right:0;padding:4px 7px 8px 12px;font-size:17px;line-height:1;color:#ffffff8c;pointer-events:auto!important;cursor:pointer}.card .pb6s:hover{color:#fff}.card .pb6s.on{color:#ffd84d}
#pb6i{position:sticky;bottom:0;z-index:2;margin:10px -10px 0;padding:8px 14px 10px;background:#0d1524;border-top:1px solid #ffffff24;display:flex;flex-wrap:wrap;gap:3px 16px;align-items:baseline;font-size:13px;min-height:42px;color:#e5ecf8}
#pb6i .pb6n b{font-size:16px;margin-right:8px}#pb6i .pb6n small{color:#9fb0cc}#pb6i .pb6d{flex:1 1 260px}#pb6i .pb6rs{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 14px}.pb6r i{font:800 11px/17px sans-serif;color:#0b1410;border-radius:9px;padding:1px 7px;margin-right:5px}.pb6r small{color:#9fb0cc}
/* a phone: the cards get the room */
@media (max-height:520px){html body #pb.pb6{max-height:calc(100vh - 66px);bottom:8px}}
@media (max-width:520px){#pb.pb6 .p3tabs{display:flex;flex-wrap:nowrap;overflow-x:auto}#pb.pb6 .p3tabs button{flex:none}#pb.pb6 .pb6m{flex-wrap:nowrap}#pb.pb6 .pb6m select{min-width:0;flex:1 1 0}}
@media (max-height:520px),(max-width:520px){#pb.pb6>h3,#pb.pb6>.pbh{margin:0}#pb.pb6 .p3c{padding:3px 8px;margin:0 0 6px;gap:8px}#pb.pb6 .p3c .p3ci,#pb.pb6 .p3c .p3ca,#pb.pb6 .p3c .p3cw,#pb.pb6 .p3c small{display:none}#pb.pb6 .p3c .p3cn{font-size:17px}#pb.pb6 .p3c .p3go{padding:5px 14px;font-size:14px}#pb.pb6 .p3tabs button{padding:5px 10px;font-size:13px}#pb.pb6 .pb6m{margin-bottom:5px}#pb.pb6 .pb6m select{padding:4px 6px}html body #pb.pb6 .cards{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}
#pb6i{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;min-height:0;padding:4px 10px 5px;margin-top:6px;gap:10px;font-size:12px}#pb6i .pb6d,#pb6i .pb6n small{display:none}#pb6i .pb6n b{font-size:14px;margin:0}#pb6i .pb6rs{flex:none;flex-wrap:nowrap;gap:8px}#pb .pb6h{font-size:13px;margin-top:4px}}`;document.head.appendChild(s)}
