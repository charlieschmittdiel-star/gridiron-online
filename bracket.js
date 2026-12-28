'use strict';
// Playoff bracket (football).
//  - A "Playoff bracket" page (sidebar, a button on Standings and one on the Home page's division card).
//  - During the playoffs it is the real bracket: every round's winners (and the score of your own game) stay on it,
//    the round being played now is outlined, and rounds that haven't happened yet show TBD.
//  - The rest of the season it is a projected bracket: the seeds if the season ended today (same rules as the
//    Standings page: 4 division winners and 3 wild cards a conference, #1 seed gets a bye).
// The league code only keeps who is still alive, so this wraps stepRound / poRound to record each round's games in
// R.lg.po.br. Saves from before this file show the finished rounds without results.
// Load it after every other football file.
{const i=NAVF.findIndex(x=>x[0]=='stand');NAVF.splice(i<0?NAVF.length:i+1,0,['bracket','bracketUI()','Playoff bracket']);
 const j=NAVC.findIndex(x=>x[0]=='stand');NAVC.splice(j<0?NAVC.length:j+1,0,['bracket','bracketUI()','Playoff bracket'])}

// ---------- record every playoff game as the rounds are played ----------
let BRK_SC=null;
{const _sr=stepRound;stepRound=function(ur){const po=R.lg.po,rd=po.rd,before=po.al.map(L=>L.slice()),sc=BRK_SC;BRK_SC=null;
  const r=_sr.apply(this,arguments);
  try{const gm=[];
   if(rd==3)gm.push({c:-1,a:before[0][0],b:before[1][0],w:po.champ});
   else before.forEach((L,c)=>pairs(L,rd).forEach(m=>gm.push({c,a:m[0],b:m[1],w:po.al[c].includes(m[0])?m[0]:m[1]})));
   if(sc)gm.forEach(g=>{if(g.a===0||g.b===0)g.sc=g.a===0?[sc[0],sc[1]]:[sc[1],sc[0]]});
   (po.br=po.br||{})[rd]=gm}catch(e){console.error(e)}
  return r}}
{const _pr=poRound;poRound=function(w,sc){BRK_SC=sc||null;try{return _pr.apply(this,arguments)}finally{BRK_SC=null}}}

// ---------- what the bracket holds ----------
// seed order of a conference: the real seeds once the playoffs have started, otherwise the seeds right now
function brkSeeds(c){const po=R.lg.po,T=R.lg.t;
 return po?Object.keys(po.sd).map(Number).filter(t=>T[t].c==c).sort((a,b)=>po.sd[a]-po.sd[b]):seeds(c)}
const brkTbd=n=>Array.from({length:n},()=>({a:null,b:null,w:null}));
// the games of one conference in one round: [{a,b,w,sc,cur}] (a, b = team numbers, null = not decided yet, w = winner)
function brkGames(c,r,S){const po=R.lg.po;
 const bye=()=>[{a:S[0],b:null,w:null},{a:null,b:null,w:null}];
 if(!po)return r==0?pairs(S,0).map(m=>({a:m[0],b:m[1],w:null})):r==1?bye():brkTbd(1);
 if(po.br&&po.br[r])return po.br[r].filter(g=>g.c==c);
 if(r<po.rd)return r==0?pairs(S,0).map(m=>({a:m[0],b:m[1],w:null})):brkTbd(r==1?2:1);   // an old save: the result was not kept
 if(r==po.rd)return pairs(po.al[c],r).map(m=>({a:m[0],b:m[1],w:null,cur:1}));
 return r==1?bye():brkTbd(1)}
function brkFinal(){const po=R.lg.po;if(!po)return{a:null,b:null,w:null};
 if(po.br&&po.br[3])return po.br[3][0];
 if(po.rd==3)return{a:po.al[0][0],b:po.al[1][0],w:null,cur:1};
 return{a:null,b:null,w:po.rd>3?po.champ:null}}

// ---------- drawing it ----------
let brkC=false;function brkCss(){if(brkC)return;brkC=true;const s=document.createElement('style');s.textContent=`
.brk-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:8px;margin-bottom:6px}
.brk-conf{display:flex;gap:10px;align-items:stretch;min-width:max-content}
.brk-col{width:128px;display:flex;flex-direction:column}
.brk-rd{font:700 12px var(--disp,Arial Narrow,sans-serif);text-transform:uppercase;letter-spacing:1.2px;color:var(--mut,#93a4ba);text-align:center;padding:2px 0 6px}
.brk-body{flex:1;display:flex;flex-direction:column;justify-content:space-around;gap:8px}
.brk-g{background:var(--n2,#1b2d46);border:1px solid var(--line,#ffffff22);border-radius:6px;overflow:hidden}
.brk-g.cur{border-color:var(--gold,#ffd14a);box-shadow:0 0 0 1px var(--gold,#ffd14a)}
.brk-g.bye{border-style:dashed}
.brk-t{display:flex;align-items:center;gap:6px;padding:5px 7px;font-size:13px;min-height:28px;box-sizing:border-box}
.brk-t+.brk-t{border-top:1px solid var(--line,#ffffff22)}
.brk-t .sd{width:14px;text-align:right;font-size:11px;color:var(--mut,#93a4ba);flex:none}
.brk-t a,.brk-t .nm,html body.ui3 .brk-t a{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:inherit;font-weight:inherit}
.brk-t .sc{flex:none;font-variant-numeric:tabular-nums}
.brk-t.me a,html body.ui3 .brk-t.me a{color:var(--gold,#ffd14a)}
.brk-t.win{background:#5ee08f1f;font-weight:700}
.brk-t.lose{opacity:.5}
.brk-t.tbd{color:var(--mut,#93a4ba);font-style:italic}
.brk-sb{max-width:200px;margin:4px auto 0}
.brk-champ{text-align:center;margin:10px 0 0;font:800 italic 22px var(--disp,Arial Narrow,sans-serif);color:var(--gold,#ffd14a)}
`;document.head.appendChild(s)}
function brkTeam(t,sm,o){o=o||{};
 if(t==null)return`<div class="brk-t tbd"><span class="sd"></span><span class="nm">TBD</span></div>`;
 const n=R.lg.t[t].n.split(' ').pop();
 return`<div class="brk-t${t===0?' me':''}${o.win?' win':''}${o.lose?' lose':''}"><span class="sd">${sm[t]!=null?sm[t]+1:''}</span><a href="#" onclick="rosterUI(${t});return false">${esc(n)}</a>${o.right!=null?`<b class="sc">${o.right}</b>`:''}</div>`}
function brkCard(g,sm,bye){
 if(bye)return`<div class="brk-g bye">${brkTeam(g.a,sm,{right:'bye'})}</div>`;
 const side=k=>{const t=k?g.b:g.a,won=g.w!=null&&t!=null&&g.w===t,lost=g.w!=null&&t!=null&&g.w!==t;
  return brkTeam(t,sm,{win:won,lose:lost,right:g.sc&&t!=null?g.sc[k]:won?'&#10003;':null})};
 return`<div class="brk-g${g.cur?' cur':''}">${side(0)}${side(1)}</div>`}
function brkConf(c,sm){const S=brkSeeds(c),po=R.lg.po,names=RD.slice(0,3);
 const cols=names.map((nm,r)=>{let gs=brkGames(c,r,S);
  // the #1 seed's bye shows in the first column and the Divisional column starts with that team
  let cards=gs.map((g,k)=>brkCard(g,sm,false)).join('');
  if(r==0)cards=brkCard({a:S[0]},sm,true)+cards;
  return`<div class="brk-col"><div class="brk-rd">${nm}</div><div class="brk-body">${cards}</div></div>`}).join('');
 return`<h3>${c?'Second':'First'} conference</h3><div class="brk-scroll"><div class="brk-conf">${cols}</div></div>`}
function bracketUI(){VW.page='bracket';VW.ppBack=null;brkCss();
 const lg=R.lg,po=lg.po,T=lg.t,me=T[0],sm={};
 [0,1].forEach(c=>brkSeeds(c).forEach((t,k)=>sm[t]=k));
 let title,note;
 if(po){title=`Season ${R.season} playoffs`;
  if(po.rd>3)note=`Champion: <b>${esc(T[po.champ].n)}</b>${po.champ==0?' - that is you!':''}`;
  else{const inIt=sm[0]!=null,alive=po.al.some(L=>L.includes(0));
   note=`Now: ${RD[po.rd]}. `+(!inIt?'You missed the playoffs.':alive?`You are the #${sm[0]+1} seed.`:'You have been eliminated.')}}
 else{title='Projected playoff bracket';
  const conf=T.map((_,i)=>i).filter(i=>T[i].c==me.c).sort(cmp),rk=conf.indexOf(0)+1;
  note=`If the season ended today. Week ${Math.min(lg.wk+1,lg.sched.length)} of ${lg.sched.length}. `+(sm[0]!=null?`You would be the #${sm[0]+1} seed.`:`You are ${nth(rk)} in your conference, outside the playoff picture.`)+` Seeds change with every game.`}
 const fin=brkFinal(),w=fin.w;
 modal(`${nav()}<h1>${title}</h1><p class="small">${note}</p>
 <div class="grid">${B('standings()','Standings')}</div>
 ${brkConf(0,sm)}${brkConf(1,sm)}
 <h3>Super Bowl</h3><div class="brk-sb">${brkCard(fin,sm,false)}</div>${w!=null?`<div class="brk-champ">&#127942; ${esc(T[w].n)}</div>`:''}`)}

// ---------- ways in ----------
{const _st=standings;standings=function(...a){const r=_st.apply(this,a);
  try{const h=$('modal').querySelector('h1');if(h)h.insertAdjacentHTML('afterend',`<div class="grid">${B('bracketUI()','Playoff bracket')}</div>`)}catch(e){console.error(e)}return r}}
{const _dh=dashHome;dashHome=function(...a){const r=_dh.apply(this,a);
  try{$('modal').querySelectorAll('button[onclick="standings()"]:not(.ni)').forEach(b=>b.insertAdjacentHTML('afterend',B('bracketUI()','Playoff bracket')))}catch(e){console.error(e)}return r}}
