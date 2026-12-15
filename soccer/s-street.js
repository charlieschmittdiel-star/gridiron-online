'use strict';
// Street soccer on the REAL Pitch Lab engine. The Neighborhood's pickup game opens soccer/street.html in a frame; this
// file skips the menus, builds a 2 v 2 (no keepers) from what the Neighborhood sends and plays it in a street cage
// (s-cage.js): small goals, the ball plays off the walls, no throw-ins, corners or offside. The same dribbling, passing,
// shots, tackles and fouls as a league match. Your ratings come from your career (a soccer career sends its full ratings; a football or
// basketball career sends speed / strength / awareness / skill, mapped onto the soccer ratings). The crew's level sets
// how good the other team is and its style picks their tactics. Nothing here is saved. First to 3 goals, or whoever is
// ahead after two short halves (a tie is a tie).
// Messages: this page tells its parent {street:1,t:'ready'}; the parent answers {street:1,t:'go',...}; when the match
// ends this page sends {street:1,t:'done',us,them,forfeit,lines}.
(function(){
if(!/street\.html/.test(location.pathname))return;
const ST={to:3,hlen:2,on:0};
const GK_K=['div','han','pos','kic'],S5=[['CM',.34,.36],['ST',.6,.64]];
function stLevel(q,r,gk){Object.keys(q.sk).forEach(k=>{const isGk=GK_K.includes(k);let v;if(gk)v=isGk?r+8+(rnd()-.5)*8:(k=='kic'?r:32+rnd()*12);else v=isGk?18+rnd()*10:r+(rnd()-.5)*10;q.sk[k]=clamp(Math.round(v),15,97)})}
function stMe(q,m){if(m.hd=='L'||m.hd=='R')q.ft=m.hd;const set=(ks,v)=>ks.forEach(k=>{if(k in q.sk)q.sk[k]=clamp(Math.round(v+(rnd()-.5)*6),25,97)});
 if(m.fsk&&typeof m.fsk=='object'){Object.keys(q.sk).forEach(k=>{if(typeof m.fsk[k]=='number')q.sk[k]=clamp(Math.round(m.fsk[k]),15,99)});return}
 const s=m.sk||{spd:60,str:60,awr:60,skl:60};set(['spd','acc','agi','sta'],s.spd);set(['str','hd','tkl'],s.str);set(['vis','mrk','int','lpa'],s.awr);set(['dri','ctl','fin','shp','lng','crs'],s.skl)}
const stName=(q,n)=>{n=String(n||'You').slice(0,24);const i=n.indexOf(' ');q.n=n;q.fn=i>0?n.slice(0,i):n;q.ln=i>0?n.slice(i+1):n};
// the crew's tactics, from its style
const TAC={direct:{m:'att',p:'mid',w:'wide',s:'direct'},walls:{m:'def',p:'low',w:'narrow',s:'mix'},poss:{m:'bal',p:'high',w:'norm',s:'short'}};
const POSMAP={ST:'ST',WG:'ST',CF:'ST',CM:'CM',DM:'CM',AM:'CM',CB:'CM',FB:'CM',GK:'CM'};
function stBuild(m){OPT.mode='franchise';OPT.inj=0;OPT.inj2=0;                       // (a career or college save on this device must not leak into this one-off league; nothing here is saved)
 const iq=+m.iq||.7,dIdx=iq<.55?0:iq<.75?1:iq<.9?2:3,r=clamp(+m.crew.r||60,35,95);
 newLeague({name:m.team||'Your Crew',diff:dIdx,hlen:ST.hlen});
 const T0=R.t[0],T1=R.t[1];T0.n=m.team||'Your Crew';T0.ab='YOU';T0.col=[m.col||'#2563eb',m.col2||'#1e3a8a'];
 T1.n=m.crew.n||'The Crew';T1.ab=(String(T1.n).replace(/[^A-Za-z]/g,'').slice(0,3)||'CRW').toUpperCase();T1.col=['#9ca3af','#111827'];
 newGame(0,1,{hlen:ST.hlen});G.diff=dIdx;G.auto=0;
 const want=POSMAP[m.pos]||'CM',mineI=Math.max(0,S5.findIndex(s=>s[0]==want)),me={ent:null};
 for(const k of[0,1]){const es=G.ent.filter(e=>e.t==k),out=es.filter(e=>e.pos!='GK'),keep=[out.find(e=>e.pos=='CM')||out[0],out.find(e=>e.pos=='ST')||out[1]];
  es.forEach(e=>{if(!keep.includes(e))G.ent.splice(G.ent.indexOf(e),1)});
  keep.forEach((e,i)=>{e.i=i;e.pos=S5[i][0];e.hx=S5[i][1];e.hy=S5[i][2];e.p.pos=e.pos;stLevel(e.p,r,false)});
  G.slots[k]=S5.map(s=>s.slice());G.bench[k]=[];if(k==0){me.ent=keep[mineI]}}
 stMe(me.ent.p,m);stName(me.ent.p,m.name||'You');
 G.street={to:ST.to,fin:0,tac:TAC[m.sty]||TAC.poss,me:me.ent};
 if(G.tac)G.tac[1]=Object.assign({},G.street.tac);
 G.cage=typeof CAGE=='object'?Object.assign({},CAGE):null;
 kickoff(0);if(!G.ctl||G.ctl.t!==0){G.ctl=me.ent}
 return G}
// ---------- the end ----------
function stLines(){const t=G.ent.filter(e=>e.t==0),sum=k=>t.reduce((a,e)=>a+((G.bx[e.p.id]||[])[SI[k]]||0),0),g=sum('g'),a=sum('a'),tk=sum('tkl'),sv=sum('sv');
 return[g?`Your crew scored ${g}.`:'',a?`Assists: ${a}.`:'',tk?`Tackles: ${tk}.`:'',sv?`Saves: ${sv}.`:''].filter(Boolean)}
function stFin(forfeit){const S=G&&G.street;if(!S||S.fin)return;S.fin=1;const us=G.sc[0],them=G.sc[1],lines=stLines();
 if(!forfeit){say(us>them?'You win!':us<them?'Full time':'Full time: a tie',3);setTimeout(()=>{if(G){G.phase='over';G.live=0;G.shown=1}},1300)}
 setTimeout(()=>{try{parent.postMessage({street:1,t:'done',us,them,forfeit:!!forfeit,lines},'*')}catch(e){}},forfeit?0:3000)}
function stQuit(){closeModal();stFin(true)}
window.stQuit=stQuit;
{const _hs=hStep;hStep=function(...a){const r=_hs.apply(this,a);try{const S=G&&G.street;if(S&&!S.fin&&(G.sc[0]>=S.to||G.sc[1]>=S.to||G.phase=='over'))stFin()}catch(e){console.error(e)}return r}}
{const _ct=cpuTac;cpuTac=function(k,...a){if(G&&G.street&&k===1&&G.tac){G.tac[1]=Object.assign({},G.street.tac);return}return _ct.call(this,k,...a)}}
{const _eu=endUI;endUI=function(...a){if(G&&G.street)return;return _eu.apply(this,a)}}
{const _gm=gameMenu;gameMenu=function(...a){if(!G||!G.street)return _gm.apply(this,a);if(G.street.fin)return;G.paused=true;
 modal(`<h2>Paused</h2><p>${G.sc[0]} - ${G.sc[1]} · first to ${G.street.to} goals</p><div class="row">${B("closeModal();G.paused=false",'Back to the match','big')}${B('stQuit()','Leave the match (counts as a loss)')}</div>`)}}
// ---------- nothing from this page is ever saved ----------
hSave=function(){};
// ---------- start ----------
function stGo(m){if(ST.on)return;ST.on=1;try{window.focus()}catch(e){}stBuild(m);$('ui').hidden=true;$('gamewrap').hidden=false;closeModal();hResize();
 let first=true;try{first=!localStorage.getItem('soccer_street_tip');localStorage.setItem('soccer_street_tip','1')}catch(e){}
 if(first){G.paused=true;modal(`<h2>Street soccer</h2>${keysHTML()}<p class="small">2 on 2 in a street cage: no keepers, small goals, and the ball plays off the walls (no throw-ins or corners). First to ${ST.to} goals, or whoever is ahead after two short halves. Esc pauses.</p>${B("closeModal();G.paused=false",'Kick off','big')}`)}
 else say(`Kick off. First to ${ST.to}.`,2.4);
 runLoop()}
{const _hi=hInit;hInit=function(...a){const hl=hLoad,su=startUI;hLoad=()=>false;startUI=()=>{};try{_hi.apply(this,a)}finally{hLoad=hl;startUI=su}
 try{parent.postMessage({street:1,t:'ready'},'*')}catch(e){}}}
addEventListener('message',e=>{const m=e.data;if(!m||!m.street||e.source!==parent)return;if(m.t=='go'){try{stGo(m)}catch(x){console.error(x);try{parent.postMessage({street:1,t:'fail',msg:String(x&&x.message||x)},'*')}catch(y){}}}});
})();
