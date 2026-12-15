'use strict';
// Street basketball on the REAL Hardwood Lab engine. The Neighborhood's pickup game opens hoops/street.html in a frame;
// this file (loaded last on that page only) skips the menus, builds a 2 on 2 from what the Neighborhood sends and plays it
// on the real court: the same dribbling, shot meter, steals, blocks, rebounds, fouls and shot clock as a league game.
// Your ratings come from your career (a basketball career sends its full ratings; a football or soccer career sends
// speed / strength / awareness / skill, which are mapped onto the basketball ratings). The crew's level sets how good
// the other team is and its style picks their play call. Nothing here is saved: the league on this page only exists
// for this one game. It is a HALF COURT game: both teams shoot at the same basket, every dead ball is checked at the top
// of the key, and after a steal or a defensive rebound you have to take it back past the three-point line before you can
// score. First to 11 points (twos and threes), or the leader when the clock runs out; a tie plays on.
// Messages: this page tells its parent {street:1,t:'ready'}; the parent answers {street:1,t:'go',...}; when the game
// ends this page sends {street:1,t:'done',us,them,forfeit,lines}.
(function(){
if(!/street\.html/.test(location.pathname))return;
const ST={to:11,qlen:6,on:0};
const GUARD=['han','pas','thr','spd','stl','acc','vis','drb','mid','ft'],BIG=['str','id','blk','orb','post','dnk','vert'];
// a whole player at one level (guards are better at guard things, bigs at big things)
function stLevel(q,r,type){Object.keys(q.sk).forEach(k=>{let v=r+(rnd()-.5)*10;if(type=='g'){if(GUARD.includes(k))v+=6;if(BIG.includes(k))v-=6}else{if(BIG.includes(k))v+=6;if(GUARD.includes(k))v-=6}q.sk[k]=clamp(Math.round(v),25,97)});
 q.ht=type=='g'?clamp(q.ht,72,78):Math.max(q.ht,80)}
// the user's own player: full basketball ratings if the career has them, else the four-rating version
function stMe(q,m){if(m.hd=='L'||m.hd=='R')q.hd=m.hd;const set=(ks,v)=>ks.forEach(k=>{if(k in q.sk)q.sk[k]=clamp(Math.round(v+(rnd()-.5)*6),25,97)});
 if(m.fsk&&typeof m.fsk=='object'){Object.keys(q.sk).forEach(k=>{if(typeof m.fsk[k]=='number')q.sk[k]=clamp(Math.round(m.fsk[k]),20,99)});if(m.ht>0)q.ht=m.ht;return}
 const s=m.sk||{spd:60,str:60,awr:60,skl:60};set(['spd','acc','vert','sta'],s.spd);set(['str','id','post','orb'],s.str);set(['hiq','vis','pd','stl','blk','pas'],s.awr);set(['han','drb','lay','mid','thr','ft','dnk'],s.skl)}
const stName=(q,n)=>{n=String(n||'You').slice(0,24);const i=n.indexOf(' ');q.n=n;q.fn=i>0?n.slice(0,i):n;q.ln=i>0?n.slice(i+1):''};
// the crew's play call, from its style
const CALL={motion:{o:'motion',d:'man'},iso:{o:'iso',d:'tight'},pnr:{o:'pnr',d:'switch'}};
function stBuild(m){OPT.mode='franchise';OPT.inj=0;OPT.inj2=0;                       // (a career or college save on this device must not leak into this one-off league; nothing here is saved)
 const iq=+m.iq||.7,dIdx=iq<.55?0:iq<.75?1:iq<.9?2:3,r=clamp(+m.crew.r||60,35,95);
 newLeague({name:m.team||'Your Crew',slen:20,qlen:ST.qlen/1,diff:dIdx});
 const T0=R.t[0],T1=R.t[1];T0.n=m.team||'Your Crew';T0.ab='YOU';T0.col=[m.col||'#2563eb',m.col2||'#1e3a8a'];
 T1.n=m.crew.n||'The Crew';T1.ab=(String(T1.n).replace(/[^A-Za-z]/g,'').slice(0,3)||'CRW').toUpperCase();T1.col=['#9ca3af','#111827'];
 newGame(0,1,{qlen:ST.qlen});G.diff=dIdx;G.auto=0;
 const E0=G.ent.filter(e=>e.t==0),E1=G.ent.filter(e=>e.t==1),isG=!POS.includes(m.pos)||['PG','SG','SF'].includes(m.pos),mine=E0.find(e=>e.p.pos==(isG?(POS.includes(m.pos)?m.pos:'PG'):'PF'))||E0[0],
  mate=E0.find(e=>e!==mine&&e.p.pos==(isG?'C':'PG'))||E0.find(e=>e!==mine),o1=E1.find(e=>e.p.pos=='PG')||E1[0],o2=E1.find(e=>e!==o1&&e.p.pos=='C')||E1.find(e=>e!==o1);
 const keep=[mine,mate,o1,o2];G.ent.slice().forEach(e=>{if(!keep.includes(e))G.ent.splice(G.ent.indexOf(e),1)});
 mine.i=0;mate.i=1;o1.i=0;o2.i=1;
 stLevel(mate.p,r,isG?'b':'g');stLevel(o1.p,r,'g');stLevel(o2.p,r,'b');
 stMe(mine.p,m);stName(mine.p,m.name||'You');
 G.bench=[[],[]];G.rot=[[mine.p.id,mate.p.id],[o1.p.id,o2.p.id]];
 assignMen();
 G.street={to:ST.to,fin:0,call:CALL[m.sty]||CALL.motion,me:mine};
 if(G.calls)G.calls[1]=Object.assign({},G.street.call);
 // half court: both teams attack the right basket (the left half is out of play)
 G.dir=[1,1];const hx=hoopX(1);G.ent.forEach(e=>{e.x=hx-(e.t?20:30)-e.i*2;e.y=e.i?36:14;e.vx=e.vy=0;e.z=0});
 G.street.clr=-1;G.street.lp=0;giveBall(0,'top');return G}
// ---------- the end ----------
function stLines(){const t=G.ent.filter(e=>e.t==0),sum=k=>t.reduce((a,e)=>a+((G.bx[e.p.id]||[])[SI[k]]||0),0),p=sum('pts'),s=sum('stl'),b=sum('blk');
 return[p?`Your crew scored ${p}.`:'',s?`Steals: ${s}.`:'',b?`Blocks: ${b}.`:''].filter(Boolean)}
function stFin(forfeit){const S=G&&G.street;if(!S||S.fin)return;S.fin=1;const us=G.sc[0],them=G.sc[1],lines=stLines();
 if(!forfeit){say(us>them?'You win!':'Final',3);setTimeout(()=>{if(G){G.phase='over';G.live=0;G.shown=1}},900)}
 setTimeout(()=>{try{parent.postMessage({street:1,t:'done',us,them,forfeit:!!forfeit,lines},'*')}catch(e){}},forfeit?0:2600)}
function stQuit(){closeModal();stFin(true)}
window.stQuit=stQuit;
// nobody fouls out or leaves hurt: there is no bench to bring on, and a missing player would stop the inbounds
{const _fo=foulOn;foulOn=function(d,...a){if(G&&G.street&&G.bx[d.p.id]&&G.bx[d.p.id][SI.pf]>=5)G.bx[d.p.id][SI.pf]=4;return _fo.call(this,d,...a)}}
{const _hs=hStep;hStep=function(...a){if(G&&G.street)G.ent.forEach(e=>{e.fouledOut=0;e.hurt=0});const r=_hs.apply(this,a);try{if(G&&G.street&&!G.street.fin&&(G.sc[0]>=G.street.to||G.sc[1]>=G.street.to))stFin()}catch(e){console.error(e)}return r}}
{const _eq=endQuarter;endQuarter=function(...a){if(!G||!G.street||G.street.fin)return _eq.apply(this,a);if(G.sc[0]!=G.sc[1])return stFin();G.clk=60;say('Overtime: next basket wins it',2.2);G.ev.push('whistle')}}
{const _cc=cpuCall;cpuCall=function(k,...a){if(G&&G.street&&k===1&&G.calls){G.calls[1]=Object.assign({},G.street.call);return}return _cc.call(this,k,...a)}}
// ---------- half court rules ----------
// every dead ball (a score, a whistle, out of bounds) is checked at the top of the key, with the defender in front
{const _gb=giveBall;giveBall=function(k,where,...a){if(!G||!G.street)return _gb.call(this,k,where,...a);
  const r=_gb.call(this,k,'top',...a);try{const S=G.street,s=G.dir[k],hx=hoopX(s),b=G.b;S.clr=-1;S.lp=k;
   if(b.st=='held'&&b.h){const h=b.h;h.x=hx-s*26;h.y=25;h.vx=h.vy=0;b.x=h.x;b.y=h.y;
    if(h.man){h.man.x=h.x+s*4.5;h.man.y=25;h.man.vx=h.man.vy=0}
    onT(k).forEach(e=>{if(e!==h&&Math.abs(e.x-hx)<12&&Math.abs(e.y-25)<9){e.y=e.y<25?8:42}})}}catch(e){console.error(e)}return r}}
// a steal or a defensive rebound: the new offense has to take it back past the three-point line first
{const _cp=changePoss;changePoss=function(k,...a){const was=G&&G.poss;const r=_cp.call(this,k,...a);
  try{if(G&&G.street&&k!==was){const S=G.street;S.clr=k;S.lp=k;const b=G.b;
   if(b.st=='held'&&b.h&&b.h.t===k&&shotInfo(b.h,b.h.x,b.h.y).three)S.clr=-1;else if(k===0)say('Take it back past the arc!',1.8)}}catch(e){console.error(e)}return r}}
// a basket before taking it back doesn't count: the other team checks it up top
{const _sl=shotLand;shotLand=function(...a){const b=G&&G.b;if(!G||!G.street||!b||!b.make||!b.sh||G.street.clr!==b.sh.t)return _sl.apply(this,a);
  const e=b.sh,k=e.t,pts=b.pts;b.foul=null;const r=_sl.apply(this,a);
  G.sc[k]-=pts;bx(e,'pts',-pts);bx(e,'fgm',-1);if(pts==3)bx(e,'tpm',-1);if(b.ast)bx(b.ast,'ast',-1);
  say("No basket: you didn't take it back",2.2);G.ev.push('whistle');return r}}
// CPU ball handlers (the crew and your teammate) take it back before they look for a shot
{const _h=handlerAI;handlerAI=function(e,dt,...a){const S=G&&G.street;if(!S||S.clr!==e.t||G.phase!='live')return _h.call(this,e,dt,...a);
  const s=G.dir[e.t],hx=hoopX(s);let ux=(e.x-hx)*s,uy=e.y-25;const d=Math.hypot(ux,uy)||1;ux/=d;uy/=d;
  if(ux>-.35){ux=-.72;uy=(uy<0?-1:1)*.7}
  seek(e,hx+s*ux*27,clamp(25+uy*27,4,46),.95)}}
// (and the crew never lets a shot go before taking it back, whatever move it was in the middle of)
{const _s=shoot;shoot=function(e,...a){const S=G&&G.street;if(S&&e&&S.clr===e.t&&!userE(e)){if(e.act&&(e.act.k=='lay'||e.act.k=='dunk'))e.act=null;e.drv=0;return}return _s.call(this,e,...a)}}
// each step: notice when the ball is taken back, and the half-court line is out of bounds for the ball handler
{const _hs=hStep;hStep=function(...a){const r=_hs.apply(this,a);try{const S=G&&G.street;if(!S||S.fin||G.phase!='live')return r;const b=G.b;G.bc=0;
  if(b.st=='held'&&b.h){const h=b.h;
   if(S.clr===h.t&&h.t===G.poss&&shotInfo(h,h.x,h.y).three){S.clr=-1;if(h.t===0)say('Cleared',1)}
   if((h.x-47)*G.dir[h.t]<-1)turnover(h,'Over the half-court line')}}catch(e){console.error(e)}return r}}
{const _eu=endUI;endUI=function(...a){if(G&&G.street)return;return _eu.apply(this,a)}}
{const _gm=gameMenu;gameMenu=function(...a){if(!G||!G.street)return _gm.apply(this,a);if(G.street.fin)return;G.paused=true;
 modal(`<h2>Paused</h2><p>${G.sc[0]} - ${G.sc[1]} · first to ${G.street.to}</p><div class="row">${B("closeModal();G.paused=false",'Back to the game','big')}${B('stQuit()','Leave the game (counts as a loss)')}</div>`)}}
// ---------- nothing from this page is ever saved ----------
hSave=function(){};
// ---------- start ----------
function stGo(m){if(ST.on)return;ST.on=1;try{window.focus()}catch(e){}stBuild(m);$('ui').hidden=true;$('gamewrap').hidden=false;closeModal();hResize();
 let first=true;try{first=!localStorage.getItem('hoops_street_tip');localStorage.setItem('hoops_street_tip','1')}catch(e){}
 if(first){G.paused=true;modal(`<h2>Street basketball</h2>${keysHTML()}<p class="small">2 on 2, half court, on the real court. First to ${ST.to} points, or whoever leads when the clock runs out. Every dead ball is checked at the top. After a steal or a defensive rebound, take it back past the three-point line before you score. Esc pauses.</p>${B("closeModal();G.paused=false",'Play','big')}`)}
 else say(`Your ball. First to ${ST.to}.`,2.4);
 runLoop()}
{const _hi=hInit;hInit=function(...a){const hl=hLoad,su=startUI;hLoad=()=>false;startUI=()=>{};try{_hi.apply(this,a)}finally{hLoad=hl;startUI=su}
 try{parent.postMessage({street:1,t:'ready'},'*')}catch(e){}}}
addEventListener('message',e=>{const m=e.data;if(!m||!m.street||e.source!==parent)return;if(m.t=='go'){try{stGo(m)}catch(x){console.error(x);try{parent.postMessage({street:1,t:'fail',msg:String(x&&x.message||x)},'*')}catch(y){}}}});
})();
