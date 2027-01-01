'use strict';
// Gridiron Lab online: Player 2's screen is a normal game (online/football.html, after p2.js).
//
// The game only knows one "you": team U, whose offense goes left to right. The host is U, and Player 2 is the other
// team (C). So that Player 2 gets the normal game too (their own playbook, their team on the left, "Your ball"...), the
// host turns the whole picture around for them: gvFlip swaps the two teams and rotates the field half a turn, in place.
//   - 20 times a second the host turns the game around, takes the picture for Player 2 (gvState) and turns it back.
//   - When Player 2 does something (a play, a throw, a juke), the host turns the game around, runs the same function
//     your own button or key would run, and turns it back (gvAs). So every call follows the normal rules.
// What each side picks for itself (play calls, audibles left, formation, tempo, disguise, the defender they control,
// messages) is kept twice, once per side: GV_OWN. Player 2's half sits in GV.pv and is only in the game while the
// picture is turned around, so neither side's calls ever show up on, or change, the other side.
// The frame by frame part of the game runs the host's way round; there Player 2's stick moves their players (host
// section, below).
//
// On Player 2's page the game's own screen is used as it is. Only the functions at the end of a click or a key (snap,
// throwAt, applyPlay...) are replaced: they tell the host instead of changing anything there (guest section, below).

const GV={as:0,pv:null,g:null,q:[],sv:0,kick:0,tap:0,mvp:null,aim:null,arm:null,rc:null,base:'',lg:0,   // host
 own:typeof OPT!='undefined'?JSON.parse(JSON.stringify(OPT)):{},oi:0,tm:null,P:null,sig:'',pd:null,pull:0,aimT:0,aimS:0,mk:'',mt:0,mv:0};   // guest

// ---------- turning the game around ----------
const gvNum=v=>typeof v=='number'&&isFinite(v),gvSide=s=>s=='U'?'C':s=='C'?'U':s,gvTurn=a=>a>0?a-Math.PI:a+Math.PI;
const gvPt=v=>Array.isArray(v)&&gvNum(v[0])&&gvNum(v[1])?[120-v[0],53-v[1],...v.slice(2)]:v;
// Turn everything around that has a side, a place or a direction. Doing it twice changes nothing. With a log, gvUndo
// puts back exactly what was there. (P.pf, what kind of play it is, has no direction and stays as it is. The defense's
// call, P.dp, does: where its men start and their zones are real places across the field, read again at the snap.)
function gvFlip(log){
 if(!G)return;
 const men=new Set([...(P&&P.off||[]),...(P&&P.def||[])]),seen=new Set();
 const put=(o,k,v)=>{if(log)log.push([o,k,k in o,o[k]]);o[k]=v};
 const once=o=>!!o&&typeof o=='object'&&!Array.isArray(o)&&!men.has(o)&&!seen.has(o)&&!!seen.add(o);
 const each=(o,ks,f)=>{for(const k of ks)if(gvNum(o[k]))put(o,k,f(o[k]))};
 const X=(o,...k)=>each(o,k,v=>120-v),Y=(o,...k)=>each(o,k,v=>53-v),N=(o,...k)=>each(o,k,v=>v?-v:0),A=(o,...k)=>each(o,k,gvTurn);
 const S=(o,...ks)=>{for(const k of ks)if(o[k]=='U'||o[k]=='C')put(o,k,gvSide(o[k]))};
 // a place in any form: [x,y], a list of those, or {x,y}
 const R=(o,...ks)=>{for(const k of ks){const v=o[k];
  if(Array.isArray(v)){if(gvNum(v[0]))put(o,k,gvPt(v));else if(v.length&&Array.isArray(v[0]))put(o,k,v.map(gvPt))}
  else if(once(v)){X(v,'x');Y(v,'y')}}};
 const on=(o,f)=>{if(once(o))try{f(o)}catch(e){console.error(e)}};
 on(G,g=>{S(g,'poss','home','recv','dPoss','koPen');N(g,'dir','mom');X(g,'los','nl');
  for(const k of['sc','to','trkN'])if(Array.isArray(g[k])&&g[k].length==2)put(g,k,[g[k][1],g[k][0]]);
  if('adj' in g||'adjC' in g){const a=g.adj;put(g,'adj',g.adjC);put(g,'adjC',a)}
  on(g.wind,w=>N(w,'x','y'));on(g.flag,f=>{X(f,'x');Y(f,'y')});on(g.wk,w=>{S(w,'poss');N(w,'dir');X(w,'L')});
  if(g.stm){const s={};for(const k in g.stm)s[gvSide(k[0])+k.slice(1)]=g.stm[k];put(g,'stm',s)}
  if(g.opp){const o=g.opp;put(g,'opp',o._gv||{...o,n:gvTeam0(),_gv:o})}});
 if(!P)return;
 if(P.dp&&Array.isArray(P.dp.p))put(P,'dp',{...P.dp,p:P.dp.p.map(e=>{if(!Array.isArray(e))return e;const v=e.slice(),z=v[3];if(gvNum(v[1]))v[1]=53-v[1];
  if(Array.isArray(z)&&gvNum(z[1]))v[3]=[z[0],53-z[1],...z.slice(2)];return v})});
 on(P,p=>{X(p,'L');S(p,'rPoss');N(p,'rDir');R(p,'look','fl');
  on(p.b,b=>{X(b,'x','sx','tx');Y(b,'y','sy','ty');N(b,'vx','vy')});
  on(p.kf,f=>{X(f,'sx','tx');Y(f,'sy','ty');R(f,'spots');if(Array.isArray(f.lane))put(f,'lane',f.lane.map(y=>53-y))});
  on(p.kk,k=>{X(k,'kx','lx');Y(k,'ly');N(k,'lat','acc');R(k,'kmPos');on(k.net,n=>{X(n,'x');Y(n,'y')})});
  on(p.kg,g=>{X(g,'x');Y(g,'y')});on(p.stR,s=>{R(s,'c0','lw');S(s,'side');N(s,'d')});on(p.lastTgt,t=>R(t,'l'));
  on(p.paF,f=>{X(f,'mx');Y(f,'my');N(f,'side');R(f,'q')});on(p.fk,f=>N(f,'side'));on(p.bt,f=>N(f,'dir'));on(p.ct,f=>N(f,'dir'));
  on(p.jet,j=>{N(j,'dir');Y(j,'edge')});on(p.scx,s=>{R(s,'pts','spot');N(s,'side','out')});
  on(p.tk3,t=>{X(t,'x','x0');Y(t,'y','y0')})});
 men.forEach(p=>{try{S(p,'t');X(p,'x','sx','cx','dox');Y(p,'y','sy','cy','ly','doy');N(p,'vx','vy','svx','svy','dvx','dvy','saSide');A(p,'fa','ha','eyA');
  R(p,'fl','zone','zsv','olsv','ucpt','tg','route','mo');
  for(const k of['dvsv','wbsv'])if(Array.isArray(p[k])){const v=gvPt(p[k]);if(gvNum(v[2]))v[2]=gvTurn(v[2]);put(p,k,v)}
  if(Array.isArray(p.ld))put(p,'ld',p.ld.map(v=>v?-v:0));
  on(p.jm,j=>{N(j,'x','y');R(j,'tr')});on(p.c3,c=>{X(c,'x0','x1');Y(c,'y0','y1');N(c,'vx','vy')});on(p.tw3,t=>N(t,'dx','dy'));
  on(p.dv,d=>N(d,'ux','uy'));on(p.pull,q=>Y(q,'y'));
  on(p.fall,f=>{N(f,'vx','vy','ox','oy');on(f.a3,a=>{X(a,'x0');Y(a,'y0');N(a,'dx','dy','dvx','dvy')})})}catch(e){console.error(e)}})}
function gvUndo(log){for(let i=log.length-1;i>=0;i--){const[o,k,had,v]=log[i];if(had)o[k]=v;else delete o[k]}log.length=0}
// the host's own team name (its league number is 0; while the league is turned around, it sits at Player 2's number)
function gvTeam0(){const T=R&&R.lg&&R.lg.t,i=GV.lg&&G&&G.opp?G.opp.i:0;return(T&&T[i]&&T[i].n)||'CPU'}
// The league the same way: Player 2's team becomes number 0 ("your team") and its players come along. The host's own
// depth chart and scouting are left out, so the game lines Player 2's team up by itself.
function gvLeague(log){
 const i=G&&G.opp&&G.opp.i,T=R&&R.lg&&R.lg.t;if(!i||!T||!T[i]||!R.pl)return;
 const put=(o,k,v)=>{log.push([o,k,k in o,o[k]]);o[k]=v};
 const a=T[0];put(T,0,T[i]);put(T,i,a);
 for(const p of R.pl)if(p.tid===0)put(p,'tid',i);else if(p.tid===i)put(p,'tid',0);
 for(const k of['depth','dAuto','pst','dsc'])if(k in R){log.push([R,k,true,R[k]]);delete R[k]}}

// ---------- what each side keeps to itself ----------
const GV_OWN=['called','aud','form','tt','tempo','hurry','stPre','st4','lp','ldp','dsg','cdi','stc','stcN','rcall','pooch','fake','lastCall','lastDCall','lastDef',
 'pbOpen','pbF','pbD','msg','guess','sugC','dl','cdt','cot','otd','dtd','pl4rp'];
function gvPv(){
 if(!GV.pv||GV.g!==G){GV.g=G;GV.pv={G:{aud:G.aud,called:0,tt:'n',hurry:0,pbOpen:true,msg:G.ch?'':gvTr(G.msg)||''},cd:null,sel:-1,df:null,aud0:G.aud};GV.arm=null;GV.aim=null;GV.rc=null}
 return GV.pv}
function gvSwap(){
 const v=GV.pv,g=v.G;
 for(const k of GV_OWN){const a=k in G,b=k in g,x=G[k],y=g[k];if(b)G[k]=y;else delete G[k];if(a)g[k]=x;else delete g[k]}
 let t=cd;cd=v.cd;v.cd=t;t=sel;sel=v.sel;v.sel=t;t=DFORCE;DFORCE=v.df;v.df=t}
// the defender each side controls must be one of the defense (after a turnover the defense is another eleven)
function gvCd(){
 const v=GV.pv;if(!v||!P||!P.def||!P.def.length)return;const b=P.b,at=b&&b.st=='carry'&&b.c?b.c:b||P.def[5];
 const near=()=>{const l=P.def.filter(p=>!p.fall&&!p.gone);return(l.length?l:P.def).reduce((a,p)=>dist(p,at)<dist(a,at)?p:a)};
 if(!P.def.includes(v.cd))v.cd=G.phase=='play'?near():P.def[v.G.cdi==null?5:v.G.cdi]||P.def[5];
 if(!P.def.includes(cd))cd=G.phase=='play'?near():P.def[G.cdi==null?5:G.cdi]||P.def[5]}
// the host lined up to kick: Player 2 sees their kick team come out, as you see the CPU's (stpre.js)
function gvSeeKick(){const s=G.poss=='U'&&G.stPre&&G.stPre.u?G.stPre:null,g=GV.pv.G;
 if(s&&P)g.st4={key:['C',G.down,Math.round((120-P.L)*10),G.ytg].join('|'),k:s.k,pooch:s.pooch,fake:0};else delete g.st4}

// ---------- messages, from the other side ----------
// A line written for "you" (one team), in the words of the other team's player. null: only for the player it was
// written for (what a play is about to do, a move, a menu tip), so the other side keeps the line they have.
const GV_MINE=/^(Screen!|Called it!|Guessed wrong|Trick play again|RPO|Read option|Fake (handoff|jet|reverse|punt!|field)|\d+ bit on|Nobody bit|Boot|Counter!|Jet sweep|Double pass|Flea flicker|Good read|Uh oh|Caught it! Follow|Run play:|Rush moves|Hot route|Audible|No audibles|Too loud|Normal tempo|No huddle: (after|you)|Chew clock: slow|Controlling|Now covering|Disguise|Throw:|Pump|Stiff arm|Hit stick|Swat|Time (it|the)|Hands up|Intercept|Diving|Dive|Missed the (dive|swat)|Stumbled|You kept|(Bull rush|Swim move|Rip move|Spin move)|Pressing|Nobody behind|(Punt|Pooch punt|Field goal) (team|unit)|Fair catch called|Pick |You already|They (snap|need)|Juke!|Hurdle!|Ran him over|Stiff-armed|(Jammed|Beaten) at the line|Already pressed|No receiver in reach|Recovering|Halfback pass|He (crashed|sat back)|Pulled it|Handed off right|(Perfect|Good) timing|Pooch punt:|Punt coming|Too far away|The play is called)/;
const GV_LINE=[
 [/^Timeout! .*/,nm=>nm+' called a timeout. The clock is stopped.'],
 [/^FUMBLE RECOVERY! Run it back!/,'They recovered the fumble - chase him down!'],[/^They recovered the fumble.*/,'FUMBLE RECOVERY! Run it back!'],
 [/You have the ball - run it back\./,'Chase down the returner.'],[/Chase down the returner\./,'You have the ball - run it back.'],
 [/^INTERCEPTION! Run it back!/,'Intercepted - chase him down!'],[/^Intercepted - chase him down!/,'INTERCEPTION! Run it back!'],
 [/^Fielded! Run it back\./,'He fields it. Chase him down!'],[/^He fields it\. Chase him down!/,'Fielded! Run it back.'],
 [/^Scooped it up! Run it back\./,'He picks it up. Chase him down!'],[/^He picks it up\. Chase him down!/,'Scooped it up! Run it back.'],
 // a question for one of them (gp2Ask in p2.js has the host's words for Player 2's)
 [/^Touchdown! Kick the extra point or go for two\?/,nm=>nm+' scores! Extra point or go for 2?'],[/^.* scores! Extra point or go for 2\?/,'Touchdown! Kick the extra point or go for two?'],
 [/^Kickoff\. Kick it deep, or try an onside kick\?/,nm=>nm+' kicks off. Deep, or an onside kick?'],[/^.* kicks off\. Deep, or an onside kick\?/,'Kickoff. Kick it deep, or try an onside kick?'],
 [/\bTake the touchback or return it\?/,nm=>nm+' decides: touchback or return.'],
 [/^Caught it! Run it back.*/,'They have it. Chase him down!'],[/^They have it\. Chase him down!/,'Caught it! Run it back.'],
 [/^Kickoff! Get under it.*/,'Kickoff! Cover it - get down the field.'],[/^Kickoff! Cover it.*/,'Kickoff! Get under it - press F for a fair catch.'],
 [/^Kickoff fielded in the end zone\..*/,'They fielded it in the end zone.'],
 [/^They are going for it!.*/,'You are going for it!'],[/^They punt into your block team\..*/,'You punt into their block team.'],
 [/^Punt return is set\..*/,'Their punt return unit is on the field.'],[/^FG block! Everyone rushes the kick\.$/,'They rush the kick!']];
function gvTr(s,nm){
 s=String(s==null?'':s);if(!s)return'';if(GV_MINE.test(s))return null;
 nm=nm||GOL.name||'the host';
 for(const[a,b]of GV_LINE)if(a.test(s))return s.replace(a,()=>typeof b=='function'?b(nm):b);
 return s.replace(/\bin your end\b|\bin their end\b|\byour (offense|defense)\b|\byour team\b|\bThey take over\b|\bYou take over\b|\bYou called\b|\bYou chew\b|\b(?:The )?CPU spikes\b|\b(?:the )?CPU called\b|\bby the CPU\b|\bthe CPU's\b|\bCPU (?=kickoff|punt)|\b(?:the )?CPU\b|\bYour (?=kickoff|punt)/gi,(m,a)=>{
  const l=m.toLowerCase();
  if(l=='in your end')return'in their end';if(l=='in their end')return'in your end';if(a)return nm+"'s "+a;if(l=='your team')return nm;
  if(l=='they take over')return'You take over';if(l=='you take over')return'They take over';if(l=='you called')return nm+' called';if(l=='you chew')return nm+' chews';
  if(l.endsWith('spikes'))return'You spike';if(l.endsWith('called'))return'You called';if(l=='by the cpu')return'by you';if(l=="the cpu's")return'your';
  if(l=='cpu ')return'Your ';if(l=='your ')return nm+"'s ";return'you'})}
// the play-by-play, one line at a time (it can be 400 lines long, and only the last one is new)
const GV_LOG=new Map();
function gvLog(s){if(typeof s!='string')return s;let t=GV_LOG.get(s);
 if(t==null){if(GV_LOG.size>1200)GV_LOG.clear();t=/\b(your|CPU)\b/i.test(s)?gvTr(s)||s:s;GV_LOG.set(s,t)}return t}
// something happened that both sides see: Player 2 gets the host's line, in their words
// (each side has its own line for a new down; what the game puts in front of it, like the walk to the ball, is for both)
const GV_DOWN=/\d & \d+\. Defense shows .*?costs an audible\.|[^\s.!][^.!]* has the ball\. Pick a defense(, then snap)?\./;
function gvShare(){
 if(!GV.pv)return;const s=String(G.msg||''),d=GV.base?GV_DOWN.exec(s):null;
 if(d){const p=s.slice(0,d.index).trim(),t=p?gvTr(p):'';GV.pv.G.msg=(t?t+' ':'')+GV.base;return}
 const t=gvTr(s);if(t!=null)GV.pv.G.msg=t}

// ---------- host: Player 2's picture ----------
// the guest who gets it: Player 2, from when a game with them starts until the next one
function gvSeat(){return GP2.id&&GOL.guests.has(GP2.id)&&G&&P&&G.opp&&(gp2Live()||(GV.pv&&GV.g===G))?GP2.id:null}
function gvState(){
 const v=gvPv(),log=[],put=(o,k,x)=>{log.push([o,k,k in o,o[k]]);o[k]=x};gvCd();gvSeeKick();
 // what the host is aiming at: Player 2 sees their QB look there, as with a CPU quarterback
 let look=null;try{if(P.aim&&G.poss=='U'&&G.phase=='play'&&P.b.st=='qb'){const t=aimT();look={x:120-t[0],y:53-t[1]}}}catch(e){}
 gvSwap();
 try{
  gvFlip(log);
  put(P,'aim',null);if(look)put(P,'look',look);
  const ch=G.ch,kk=P.kk,q=G.penQ;
  if(ch)put(G,'ch',ch.k=='p2'?{k:ch.w}:{k:'gvw'});   // a question for Player 2, or one the host is answering (gvw)
  if(q&&!q.p2)put(G,'penQ',null);
  if(P.rpoR&&P.rpoR.p2)put(P.rpoR,'dec',0);   // the read is theirs
  if(kk){put(kk,'u',!!kk.p2);if(!kk.p2)put(kk,'m2',null)}
  if(Array.isArray(G.pbp))put(G,'pbp',G.pbp.map(gvLog));
  const s=golState();for(const k of['G.pbOpen','G.pbF','G.pbD','P.aim'])s.m.delete(k);   // (menus and the aim are Player 2's own)
  return s}
 finally{gvUndo(log);gvSwap()}}
// the league and the settings, from Player 2's side, and the two teams' jerseys as the host sees them
function gvCast(){
 const log=[],oi=G.opp.i,look=[oi,0].map(i=>({col:teamCol(i),stad:typeof stadType=='function'?stadType(i):undefined}));
 gvPv();gvLeague(log);let c;try{c=JSON.parse(JSON.stringify(golCast()))}finally{gvUndo(log)}
 // (a team without its own colors or stadium gets them by its number, and on Player 2's page the numbers are swapped)
 const T=c.R.lg&&c.R.lg.t;if(T)[0,oi].forEach((n,k)=>{if(T[n])for(const f in look[k])if(T[n][f]==null)T[n][f]=look[k][f]});
 c.me=1;c.oi=oi;c.tm={U:{...TEAM.C},C:{...TEAM.U}};return c}
// sounds, dust and banners noted for the guests: the same, on Player 2's side
function gvFx(n,a){a=a.slice();if(n=='puff'){a[0]=120-a[0];a[1]=53-a[1]}else if(n=='xBanner')a[2]=a[2]=='good'?'bad':a[2]=='bad'?'good':a[2];return a}
GOL_FXN.forEach(n=>{const f=globalThis[n];if(typeof f!='function')return;
 globalThis[n]=function(...a){if(GV.as){if(GV.q.length<40)GV.q.push([n,a]);return}return f.apply(this,a)}});

// ---------- host: doing something as Player 2 ----------
// Runs fn with the game turned around, so the game takes Player 2 for "you". Nothing of the host's screen changes
// while it runs (no ui, no saving); afterwards the host's side catches up.
function gvAs(fn){
 if(GV.as||!G||!P||!P.off)return fn();
 const v=gvPv(),P0=P,poss=G.poss,was=[G.phase,G.poss,G.to.join()].join('|'),lg=[],pts=R.pts;gvCd();gvSeeKick();
 // before the snap, a change on Player 2's offense never moves or re-calls the host's defense
 const D=poss=='C'&&G.phase=='pre'?P.def.map(p=>[p,p.x,p.y,p.sx,p.sy,p.fa,p.rush,p.cover,p.zone]):null,dp=P.dp,dpn=P.dpn;
 const f0={inp,ui,save,optSave,ach:typeof achGet=='function'?achGet:null};
 GV.as=1;gvLeague(lg);GV.lg=lg.length;gvSwap();gvFlip();{const t=LU;LU=LUc;LUc=t}
 inp=()=>{const s=gvStick();return[-s[0],-s[1],s[2]]};ui=()=>{};save=()=>{GV.sv=1};optSave=()=>{};if(f0.ach)achGet=()=>{};
 let r;
 try{r=fn()}catch(e){console.error(e)}
 finally{
  inp=f0.inp;ui=f0.ui;save=f0.save;optSave=f0.optSave;if(f0.ach)achGet=f0.ach;
  {const t=LU;LU=LUc;LUc=t}gvFlip();gvSwap();gvUndo(lg);GV.lg=0;R.pts=pts;GV.as=0}
 if(D&&P===P0&&G.phase=='pre'){D.forEach(([p,...a])=>{[p.x,p.y,p.sx,p.sy,p.fa,p.rush,p.cover,p.zone]=a});P.dp=dp;P.dpn=dpn}
 gvCd();
 if([G.phase,G.poss,G.to.join()].join('|')!==was){const t=gvTr(v.G.msg,gp2Nm());if(t!=null)G.msg=t}   // it happened to both sides
 const q=GV.q;GV.q=[];q.forEach(([n,a])=>{try{globalThis[n](...gvFx(n,a))}catch(e){}});
 gvArmed();
 if(GV.sv){GV.sv=0;try{save()}catch(e){}}try{ui()}catch(e){console.error(e)}
 return r}
// Player 2's offense moved: the host's defense lines up on it again, in the call the host has, as against the CPU.
// (Not after an audible: a defense only answers one with a new call. Same as for your own audibles.)
function gvRematch(){if(G.poss!='C'||G.phase!='pre'||P.dfrz||G.stc||!P.dp)return;const m=G.msg;
 try{matchFormation();if(feat('disg2')&&G.dsg&&G.dsg!='None')dsApply(G.dsg)}catch(e){console.error(e)}G.msg=m}
// Player 2 sent out a kicking team (or took it back): the host is told, as with the CPU. A fake looks the same.
function gvArmed(){
 const g=GV.pv.G,s=g.stPre&&g.stPre.u?g.stPre:null,k=s?s.k:G.poss=='C'&&g.fake?(g.fake=='punt'?'punt':'fg'):null,pre=G.phase=='pre'&&!G.ch,sig=k&&pre?k+(s?s.pooch:0):null;
 if(sig===GV.arm)return;const had=GV.arm;GV.arm=sig;if(!pre)return;
 if(sig){G.st4={key:stpKey(),k,pooch:0,fake:0};G.msg=`${gp2Nm()} is sending out the ${k=='fg'?'field goal':'punt'} team. Call your ${k=='fg'?'block':'return'}.`}
 else if(had){G.st4=null;G.msg=gp2Nm()+' brings the offense back out.'}}
// a click on one of the game's own buttons, for Player 2 (inside gvAs)
function gvClick(d){const b=document.createElement('button');for(const k in d)b.dataset[k]=d[k];b.style.display='none';
 $(d.a=='pooch'?'pb':'plays').appendChild(b);try{b.click()}finally{b.remove()}}

// ---------- host: a new down ----------
{const f=setup;setup=function(...a){const w=G&&G.wk,r=f.apply(this,a);try{if(gp2Live()&&!GV.as)gvDown(w)}catch(e){console.error(e)}return r}}
function gvDown(w){
 const v=gvPv(),g=v.G;
 Object.assign(g,{called:0,pbOpen:true,pooch:0});for(const k of['stPre','st4','stc','stcN','rcall','fake','guess'])delete g[k];
 v.sel=-1;v.df=null;v.cd=P.def[g.cdi==null?5:g.cdi];GV.arm=null;GV.aim=null;GV.rc=null;GV.mvp=null;GV.base='';
 if(G.phase!='pre'||G.ch){gvShare();return}
 const nm=GOL.name||'CPU';
 if(G.poss=='C'){   // Player 2's offense: the play they ran last, in their formation (setup in game.js does this for you)
  gvAs(()=>{applyPlay(allP()[G.lp]?G.lp:'Slants');if(G.form&&typeof fForm=='function')fForm();
   try{   // and their tempo's walk to the line (tempo.js)
    const o=w&&{q:w.q,dir:-w.dir,L:120-w.L,poss:gvSide(w.poss)};
    if(o&&tpOn()&&tpReal()&&tpMine()&&!G.two&&!P.kr&&o.poss=='U'&&o.q===G.q&&o.dir===G.dir&&G.drv>0){const t=tpGet(),y=Math.round(Math.abs(P.L-o.L));
     P.wk={t,y,s:Math.round(tpWalk(t,y))};if(t=='nh')P.nh={S:typeof audNow=='function'?audNow():null,F:G.form||null}}}catch(e){console.error(e)}});
  gvRematch();P.hint=gvHint();
  g.msg=`${G.down} & ${G.ytg}. Defense shows ${P.hint}. First play call is free; changing it costs an audible.`;
  if(/^CPU has the ball/.test(G.msg))G.msg=gp2Nm()+' has the ball. Pick a defense.'}
 else{   // their defense: the one they called last
  gvAs(()=>applyDef(DALL()[G.ldp]?G.ldp:'Cover 2 Zone'));gvSees();g.msg=nm+' has the ball. Pick a defense.'}
 GV.base=g.msg}
// what a defense looks like before the snap (setup in game.js), for the player on offense
function gvHint(){const L=P.L,D=P.def;return D.slice(4,7).filter(p=>Math.abs(p.x-L)<=2.5).length>=2?'linebackers crowding the line':Math.abs(D[7].x-L)<=3?'corners pressed up':Math.abs(D[9].x-L)>=15?'safeties sitting deep':'a standard look'}
function gvSees(){const was=P.hint,h=gvHint();P.hint=h;if(was&&GV.base)GV.base=GV.base.replace('Defense shows '+was,'Defense shows '+h);const m=G.poss=='U'?G:GV.pv.G;if(was&&typeof m.msg=='string')m.msg=m.msg.replace('Defense shows '+was,'Defense shows '+h)}
// the CPU never answers a formation with a new defense, or audibles, while a friend has that team
if(typeof fdAdjust=='function'){const f=fdAdjust;fdAdjust=function(...a){if(GV.as||gp2Live())return;return f.apply(this,a)}}
{const f=matchFormation;matchFormation=function(...a){if(GV.as&&G.poss=='U')return;return f.apply(this,a)}}
// the host's own calls: what Player 2 sees of the defense stays right
{const f=applyDef;applyDef=function(...a){const r=f.apply(this,a);try{if(!GV.as&&gp2Live()&&GV.pv&&G.poss=='C'&&G.phase=='pre')gvSees()}catch(e){}return r}}
// the host lines up to kick: Player 2's defense stays in its call (their return or block team comes out when they pick one)
if(typeof stpArm=='function'){const f=stpArm;stpArm=function(...a){
 if(GV.as||!gp2Live()||!P)return f.apply(this,a);const D=P.def.map(p=>[p,p.x,p.y,p.sx,p.sy,p.fa,p.rush,p.cover,p.zone]),r=f.apply(this,a);
 D.forEach(([p,...b])=>{[p.x,p.y,p.sx,p.sy,p.fa,p.rush,p.cover,p.zone]=b});
 try{const s=G.stPre;gvPv().G.msg=`${GOL.name||'The CPU'} is sending out the ${s&&s.k=='fg'?'field goal':'punt'} team. Call your ${s&&s.k=='fg'?'block':'return'}.`}catch(e){}return r}}

// ---------- host: the snap and the kicks ----------
// Everything the snap decides (which guard pulls, which way a fake goes, who bites, the penalties, the clock) is worked
// out from the offense's side: yours is, so Player 2's is too, a snap after their motion included.
function gvOffSnap(fn){const P0=P,c=G.stc;gvAs(fn);if(P===P0&&G.phase=='play'&&!P.kr&&!P.kk){gvLearn(G,c);if(typeof dgStart=='function')dgStart()}}
// both coaches keep count of what the other offense runs (plays3.js), and hear that a kicking down became a real play
const GV_GO={pr:'Your punt return unit is on the field.',ps:'Your Punt Safe team is in a Cover 3.',fgb:'Your block team is on the field.'};
function gvLearn(g,c){try{g.cot=g.cot||{};const k=sitKey(),h=g.cot[k]=g.cot[k]||{r:0,p:0};if(P.run)h.r++;else h.p++;if(GV_GO[c])g.msg='They are going for it! '+GV_GO[c]}catch(e){}}
function gvSnap(){
 if(G.phase!='pre'||G.ch||G.poss!='C')return;const g=gvPv().G,s=g.stPre&&g.stPre.u?g.stPre:null,fake=g.fake;g.pbOpen=false;
 if(s){delete g.stPre;G.st4=null;GV.arm=null;return gvKick(()=>{if(s.pooch)G.pooch=1;if(s.k=='fg')doFG();else doPunt()})}
 G.st4=null;P.rtGo=1;GP2.snapping=1;try{snap()}finally{GP2.snapping=0}
 if(G.phase!='play'){if(G.phase!='motion')gvShare();return}
 if(fake)G.msg=`FAKE ${fake=='punt'?'PUNT':'FIELD GOAL'} by ${gp2Nm()}!`;
 // the reads are Player 2's: the CPU doesn't make them
 P.rpoDone=1;if(P.rpoR){P.rpoR.dec=1;P.rpoR.p2=1}   // (p2: their screen shows the ring on him, gvState)
 const S=P.scx,f=P.pf||{},n=S&&S.kind=='screen'&&S.tg&&S.tg[0]?P.off.indexOf(S.tg[0]):0;
 g.msg=P.trkR?TRK_MSG:n>0?`Screen! Throw to #${n} (pull toward him, tap him or press ${n}). Blockers are going to the lane.`
  :P.rpoR&&P.rpoR.d?`RPO: watch the ringed ${P.rpoR.d.pos}. He crashes on the run? Pull it and throw. He sits? Let the back have it.`
  :f.rpo?'RPO: pull back on the field (or press 1-5) before the handoff to keep it and throw, or let him run.'
  :f.opt?'Read option: watch the end. Press Space to keep it with the QB, or do nothing to hand off.'
  :!feat('plays5')?'':f.boot?(f.tb?'Boot throwback! Roll out, then look back across the field.':'Bootleg! Fake the handoff and roll out.')
  :f.ctr?'Counter! The back goes one way, then cuts back.':f.fj?'Fake jet! The sweep is a decoy.':''}
// What the game tells the player with the ball while a play develops (only ever the host: field2.js, trick.js, pe.js,
// plays4.js). [it happened, their line, 1: the host sees it too]. Compared before and after each step.
const GV_TIPS=[
 [()=>P.fleaDone&&P.b.st=='qb',()=>'Flea flicker! Pitched back to the QB - throw it deep!'],
 [()=>P.hbDone&&P.b.st=='qb',()=>'Halfback pass! Throw it!'],
 [()=>P.wrpDone&&P.b.st=='qb'&&P.off[0].pos!='QB',()=>'Double pass! Your receiver has it - throw it!'],
 [()=>P.revDone&&P.b.st=='carry'&&P.pf&&P.b.c===P.off[P.pf.rev],()=>'REVERSE! He has it going the other way!',1],
 [()=>P.hklDone&&P.b.st=='carry'&&P.pf&&P.pf.hkl&&P.b.c===P.off[P.pf.hkl[1]],()=>'HOOK AND LATERAL!',1],
 [()=>P.jet&&P.jet.ht!=null,()=>'Jet sweep! Get to the edge.'],
 [()=>P.paF&&P.paF.mesh,()=>'Fake handoff...'],
 [()=>P.paF&&P.paF.done,()=>P.paF.bit.length?`${P.paF.bit.length} bit on the fake! Throw it.`:'Nobody bit. Throw it anyway!'],
 [()=>P.rpoX&&P.rpoR,()=>P.rpoR.crash?'Good read! He crashed - throw it!':'Uh oh, he sat in the lane. Careful where you throw.'],
 [()=>P.scx&&P.scx.kind=='screen'&&P.scx.run,()=>'Caught it! Follow your blockers.']];
const gvTips=()=>G&&P&&P.off&&P.b&&G.poss=='C'&&G.phase=='play'&&!P.over&&!P.kr?GV_TIPS.map(t=>!!t[0]()):null;
// a kick by Player 2: the game gives it the kick meter (kUser), and their taps stop it, not the host's
function gvKick(fn){GV.kick=1;try{fn()}finally{GV.kick=0}if(P&&P.kk&&G.phase=='kick')P.kk.p2=1;if(GV.pv)GV.pv.G.msg=''}
{const f=kUser;kUser=function(...a){return GV.kick?true:f.apply(this,a)}}
{const f=kickTap;kickTap=function(...a){
 if(GOL.role=='guest'){if(gvMine())gvTapKick();return}
 if(GOL.role=='host'&&P&&P.kk&&P.kk.p2&&!GV.tap)return;return f.apply(this,a)}}
// their tap: at the value they saw (their picture is a moment behind, and a kick is all about timing)
function gvTap(m){
 const kk=P&&P.kk;if(G.phase!='kick'||!kk||!kk.p2)return;const v=+m.v,ok=isFinite(v),e=kk.m2;
 const pow=()=>{if(ok)kk.pow=clamp(v,0,1)},acc=()=>{if(ok)kk.acc=clamp(-v,-1,1)},go=()=>{GV.tap=1;try{kickTap()}finally{GV.tap=0}};
 if(e){if(m.ph=='pow'){if(!e.done&&e.ph=='pow'){pow();go()}else if(!e.done&&e.ph=='acc'&&e.at<.6)pow()}
  else if(m.ph=='acc'){if(!e.done&&e.ph=='acc'){e.at=Math.max(e.at,.13);acc();go()}else if(e.done&&(kk.st=='snap'||kk.st=='plant'))acc()}return}
 if(m.ph=='pow'&&kk.st=='pow'){pow();go()}else if(m.ph=='acc'&&kk.st=='acc'){kk.at=Math.max(kk.at||0,.16);acc();go()}}
// the host doesn't see Player 2's meter
{const f=kDraw;kDraw=function(...a){const kk=P&&P.kk;if(GOL.role!='host'||!kk||!kk.p2)return f.apply(this,a);
 const u=kk.u,m=kk.m2;kk.u=false;kk.m2=null;try{return f.apply(this,a)}finally{kk.u=u;kk.m2=m}}}
// the host kicks: the return or block Player 2 called (stplays.js and st3.js do this for you against the CPU)
{const f=kickStart;kickStart=function(kind,...a){const g=!GV.as&&gp2Live()&&G.poss=='U'?gvPv().G:null,stc=g&&g.stc,rc=g&&g.rcall,r=f.call(this,kind,...a);
 try{const kk=P&&P.kk;if(g&&kk&&G.phase=='kick'){
  if(stc&&feat('stplays')){kk.stc=stc;if(kind=='punt'&&(stc=='pr'||stc=='fgb'))P.prc=1}
  if(kind=='punt'){GV.rc=rc||null;const pl=rc&&SR_ALL()[rc];if(pl&&pl.fc)kk.fcCall=1}
  g.msg=stc=='fgb'&&kind=='fg'?'FG block! Everyone rushes the kick.':kind=='punt'?(rc&&!kk.fcCall?rc+' is set. Field it and follow the lane.':'Punt! F calls a fair catch.'):''}}catch(e){console.error(e)}return r}}
if(typeof stCpuRet=='function'){const f=stCpuRet;stCpuRet=function(recv,kind,...a){
 if(kind=='punt'&&recv=='C'&&gp2Live()){const n=GV.rc;GV.rc=null;return n}   // (none called: none, like yours)
 return f.call(this,recv,kind,...a)}}
// penalties: when the host's team fouled, Player 2 chooses (the CPU used to)
{const f=penChoice;penChoice=function(pn,...a){const r=f.call(this,pn,...a);
 return!GV.as&&gp2Live()&&(pn.s=='D')!=(G.poss=='U')?'ask':r}}
{const f=penAsk;penAsk=function(pn,...a){const p2=!GV.as&&gp2Live()&&(pn.s=='D')!=(G.poss=='U'),r=f.call(this,pn,...a);
 if(p2&&G.penQ){G.penQ.p2=1;GP2.askT=performance.now()+GP2_ASK_MS;gvShare();try{ui()}catch(e){}}return r}}
function gvPen(acc){const q=G.penQ;if(!q||!q.p2||G.phase!='pen')return;GP2.askT=0;
 penDecide(acc==null?penAcceptBetter(q.pn,q.k,q.x):!!acc);gvShare();try{ui()}catch(e){}}

// ---------- host: halftime and the game plan ----------
// You pick one part of your team to play a step faster, at halftime and before the game (field2.js, more.js), and so does
// Player 2, on their own screen. The game waits until both have picked: at most GP2_ASK_MS once your own menu is closed.
function gvHalfAsk(w){GV.half={w,g:G,until:performance.now()+GP2_ASK_MS};netSend({t:'half',w},GP2.id)}
function gvHalf(k){const h=GV.half;if(!h)return;GV.half=null;if(!G||G!==h.g)return;netSend({t:'half'},GP2.id);
 if(Object.hasOwn(ADJ,String(k)))G.adjC=k;else if(!G.adjC&&(h.w=='half'||G.adj))G.adjC=adjAny()}
{const f=quarterOver;quarterOver=function(...a){const q=G.q,r=f.apply(this,a);if(!GV.as&&gp2Live()&&q==2&&G.q==3){
 const v=gvPv();v.G.aud=v.aud0=G.aud;if(feat('half')&&!G.chal)gvHalfAsk('half')}return r}}   // (new audibles for both)
{const f=mIntro;mIntro=function(...a){const r=f.apply(this,a);if(gp2Live()&&feat('plan')&&!G.gvpl){G.gvpl=1;gvHalfAsk('plan')}return r}}
{const f=gameTick;gameTick=function(...a){const h=GV.half;if(h){const now=performance.now();
 if(!gp2Live()||G!==h.g||now>h.until)gvHalf(null);else if(!$('modal').hidden)h.until=now+GP2_ASK_MS;else return}return f.apply(this,a)}}

// ---------- host: while the ball is live ----------
// Player 2's stick, the host's way round (it arrives as they see it: right is their own offense's way)
function gvStick(){
 const v=GV.pv,f=GV.as?DFORCE:v&&v.df,now=performance.now();if(f&&f.v&&now<f.u)return[-f.v[0],-f.v[1],1];
 if(GP2.id&&now-GP2.t<1000){const m=Math.hypot(GP2.x,GP2.y);if(m>.2)return[-GP2.x/m,-GP2.y/m,1]}return[0,0,0]}
// couch mode's own Player 2 (the keys I J K L, and always the defender nearest the ball) is not used online
{const f=fP2Def;fP2Def=function(...a){return gp2Live()?null:f.apply(this,a)}}
// their quarterback and ball carrier: moved as yours are (step in game.js)
{const f=cpuQB;cpuQB=function(dt,...a){const q=P.off[0];if(!gp2Live()||GV.as||q.t!='C')return f.call(this,dt,...a);
 const s=gvStick();if(s[2])mv(q,q.x+s[0]*5,q.y+s[1]*5,q.spd*.95,dt);else q.vx=q.vy=0}}   // (as yours, game.js; their screen guesses from it where he is)
{const f=cpuRun;cpuRun=function(c,dt,...a){if(!gp2Live()||GV.as||!c||c.t!='C')return f.call(this,c,dt,...a);
 const s=gvStick();if(s[2])mv(c,c.x+s[0]*5,c.y+s[1]*5,c.spd*.95*(c.jk>0?1.15:1),dt);else c.vx=c.vy=0}}
{const f=xCpuSlide;xCpuSlide=function(...a){if(gp2Live()&&G.poss=='C')return;return f.apply(this,a)}}
// their defender: when the game moves him this frame and the stick is held, he goes where the stick points instead
{const f=mv;mv=function(p,tx,ty,sp,dt,...a){const m=GV.mvp;if(!m||p!==m.p||GV.as)return f.call(this,p,tx,ty,sp,dt,...a);
 // (a play that reads him or fakes him out puts him back where he was and moves him itself, the host's man too: plays4.js)
 if(m.n++)return p.x===m.x0&&p.y===m.y0?f.call(this,p,tx,ty,sp,dt,...a):undefined;return f.call(this,p,p.x+m.x*5,p.y+m.y*5,p.spd*m.k,dt)}}
// your own defender is left alone by the things the game does for the others, and so is Player 2's: the game asks ctlD
// (data.js) before it dives for him, picks his pursuit angle, jumps a pass, sends him after the QB or marks him for a block
const gvMan=()=>gp2Live()&&!GV.as&&G&&G.poss=='U'&&GV.pv&&P&&P.def&&P.def.includes(GV.pv.cd)?GV.pv.cd:null;
// a fumble: you get your man nearest the ball, and so does Player 2
{const f=looseStart;looseStart=function(...a){const r=f.apply(this,a);
 if(gp2Live()&&G.poss=='U'&&P.b&&P.b.st=='loose')gvPv().cd=P.def.filter(p=>!p.fall).reduce((m,p)=>!m||dist(p,P.b)<dist(m,P.b)?p:m,null)||GV.pv.cd;return r}}
// holding on to the ball (Shift)
if(typeof mSecure=='function'){const f=mSecure;mSecure=function(p,...a){return gp2Live()&&!GV.as&&p&&p.t=='C'?!!GP2.sh&&feat('secure'):f.call(this,p,...a)}}
{const f=step;step=function(dt,...a){if(!gp2Live()||GV.as||!P||!P.off)return f.call(this,dt,...a);
 let k=null,t=null;const P0=P;try{k=gvBefore(dt);t=gvTips()}catch(e){console.error(e)}
 try{return f.call(this,dt,...a)}finally{GV.mvp=null;try{gvAfter(dt,k);const u=t&&P===P0?gvTips():null;
  if(u)u.forEach((on,i)=>{if(on&&!t[i]){const m=GV_TIPS[i][1]();gvPv().G.msg=m;if(GV_TIPS[i][2])G.msg=m}})}catch(e){console.error(e)}}}}
function gvBefore(dt){
 gvPv();gvCd();const b=P.b,s=gvStick(),v=GV.pv,O=P.off,q=O[0];
 if(P.kf&&G.poss=='C'){P.kf.cpuD=1;P.koDec=1}   // fair catch, and the knee in the end zone: Player 2's call
 let me=null;
 if(b.st=='loose')me=G.poss=='U'?v.cd:P.lctl;else if(G.poss=='U')me=v.cd;
 if(me&&s[2]&&!me.fall&&!me.gone&&!me.eng&&!(me.dvd>0)){const df=v.df&&performance.now()<v.df.u?v.df.s||1:1;GV.mvp={p:me,x:s[0],y:s[1],k:b.st=='loose'?1:1.05*(me.hs>0?1.4:1)*df,n:0,x0:me.x,y0:me.y}}
 if(G.poss!='C'||P.kr||!q)return null;
 const at=GV.aim&&performance.now()-GV.aim.t<700&&b.st=='qb'?GV.aim:null;
 // he looks where Player 2 aims, or where he runs
 if(b.st=='qb'&&!P.run)P.look=at?{x:at.x,y:at.y}:s[2]&&P.t>=.9?{x:q.x+s[0]*10,y:q.y+s[1]*10}:null;
 return{q,x:q.x,y:q.y,s,at,bt:P.bt&&b.st=='qb'&&P.t>.9&&(s[2]||at)}}
function gvAfter(dt,k){
 const v=GV.pv;gvCd();if(!k||!P||G.phase!='play'||P.over)return gvKnee(dt);const q=k.q,b=P.b;
 if(b.st!='qb'||P.off[0]!==q)return;
 if(k.bt){q.x=k.x;q.y=k.y;if(k.s[2])mv(q,q.x+k.s[0]*5,q.y+k.s[1]*5,q.spd*.95,dt)}   // rolling out: the stick takes over
 if(k.at&&P.t<1.05&&P.dropping!==false){const d=G.dir>0?0:Math.PI;let a=Math.atan2(k.at.y-q.y,k.at.x-q.x)-d;a=Math.atan2(Math.sin(a),Math.cos(a));q.fa=d+clamp(a,-1.3,1.3)}}
// a kickoff caught in the end zone: backing up takes a knee (tw.js, for you), and so does standing still (k3Kneel, ko3.js)
function gvKnee(dt){
 if(!P||!P.koEZ||!P.kr||G.poss!='C'||G.phase!='play'||P.over||!feat('ko2'))return;const c=P.b.st=='carry'?P.b.c:null;if(!c||c.t!='C')return;
 const d=G.dir,s=gvStick();P.koDec=1;if((c.x-(d>0?10:110))*d>=0)return;
 if(s[2]){if(P.t>.15&&s[0]*d<-.5)koKneel(c);else P.k3still=-9;return}
 if(typeof k3Kneel=='function'&&K3_ON()&&!(P.k3still<0)&&(P.k3still=(P.k3still||0)+dt)>.9)koKneel(c)}
// a pass comes down near a Player 2 defender who timed an intercept or a swat: decided from their side
for(const n of['resolve','tipEnd']){const f=globalThis[n];if(typeof f!='function')continue;
 globalThis[n]=function(...a){const c=gp2Live()&&!GV.as&&G.poss=='U'&&GV.pv?GV.pv.cd:null;
  if(c&&P.def.includes(c)&&(c.hawk>0||c.swat>0))return gvAs(()=>f.apply(this,a));return f.apply(this,a)}}
// guessing the play (dguess.js): Player 2's defense goes by their guess (up on their screen is down on the host's), they
// are told how it went, and somebody only watching has nothing to guess
if(typeof dgCall=='function'){
 {const f=dgCall;dgCall=function(...a){if(!gp2Live()||G.poss!='U')return f.apply(this,a);const g=gvPv().G.guess||'';return g=='u'?'d':g=='d'?'u':g}}
 {const f=dgSay;dgSay=function(t,...a){if(gp2Live()&&G.poss=='U')gvPv().G.msg=t;else f.call(this,t,...a)}}
 {const f=dgHand;dgHand=function(p,...a){return!!(GV.mvp&&GV.mvp.p===p)||f.call(this,p,...a)}}
 {const f=dgOK;dgOK=function(...a){return(GOL.role!='guest'||gvMine())&&f.apply(this,a)}}}
// lines that come up while the game runs belong to both sides
{const f=gameTick;gameTick=function(...a){
 if(!gp2Live())return f.apply(this,a);const v=gvPv(),m=G.msg,g=G;if(G.aud>v.aud0)v.G.aud=G.aud;v.aud0=G.aud;   // (new audibles at halftime)
 try{return f.apply(this,a)}finally{if(G===g&&GV.pv===v){if(G.msg!==m)gvShare()}}}}
for(const n of['snap','callTO']){const f=globalThis[n];globalThis[n]=function(...a){
 const ph=G&&G.phase,to=G&&G.to&&G.to.join(),r=f.apply(this,a);try{if(!GV.as&&gp2Live()&&(G.phase!==ph||G.to.join()!==to)){gvPv();gvShare();if(G.phase=='play'&&GV_MINE.test(G.msg||''))GV.pv.G.msg='';
  if(n=='snap'&&ph!='play'&&G.phase=='play'&&G.poss=='U'&&!P.kr&&!P.kk)gvLearn(GV.pv.G,GV.pv.G.stc)}}catch(e){}return r}}
// the host's own screen has no trace of couch mode's Player 2 (field2.js): its "I J K L" sign is for one keyboard
// (its play buttons are taken out in gp2HostUI, p2.js)
{const f=draw;draw=function(...a){if(GOL.role!='host'||!GP2.id||!OPT.p2||!G||G.phase!='pre')return f.apply(this,a);
 OPT.p2=0;try{return f.apply(this,a)}finally{if(GP2.was)OPT.p2=1}}}

// ---------- host: what Player 2 sends (golP2HostMsg in p2.js) ----------
// the buttons they can press, and the keys of the game that do something in a play or before the snap
const GV_A=new Set(['to','to0','punt','fg','pooch','fakep','fakefg','tt','form','hurry','dsg','sug','spike','kneel']),GV_ASK={xp:'xp',two:'xp',deep:'ko',onside:'ko'};
const GV_KEY=/^([acdefghioqrstvxz1-5 ]|l|dshl|dshr|dshu|dshd|dbp|pump|dg[pmudt0])$/;
function gvMsg(m){
 const off=G.poss=='C',pre=G.phase=='pre'&&!G.ch,play=G.phase=='play'&&!P.over,num=(v,a,b)=>{v=+v;return isFinite(v)?clamp(v,a,b):null};
 const has=(o,k)=>typeof k=='string'&&!!o&&Object.hasOwn(o,k);
 const may=a=>a=='spike'?G.run&&G.down<4:/^fake/.test(a)?G.down==4&&!G.two&&!gvPv().G.fake:/^(punt|pooch|fg)$/.test(a)?!G.two:true;   // (as the game's own buttons)
 const call=(n,o)=>{   // a play, a defense, or a kick from the playbook, by name
  if(!pre||typeof n!='string'||n.length>40)return;
  if(n[0]=='§'){if(off&&GV_A.has(n.slice(1))&&may(n.slice(1)))gvAs(()=>pickPlay(n,true));return}
  if(off){if(!has(allP(),n))return;gvAs(()=>o?gvClick({p:n}):pickPlay(n,true));gvRematch();gvSees()}
  else{if(!has(DALL(),n)&&!(typeof stDefName=='function'&&stDefName(n))&&!(typeof STD=='object'&&has(STD,n)))return;gvAs(()=>o?gvClick({d:n}):pickPlay(n,false));gvSees()}
  try{ui()}catch(e){}};
 if(m.t=='snap')return gvSnap();
 if(m.t=='play')return call(m.n,0);
 if(m.t=='btn'){const d=m.d&&typeof m.d=='object'?m.d:{},a=d.a;
  if(d.p!=null)return off?call(d.p,1):0;if(d.d!=null)return off?0:call(d.d,1);
  if(d.tm!=null){if(pre&&off&&['n','nh','cc'].includes(d.tm))gvAs(()=>gvClick({tm:d.tm}));return}
  if(a=='penacc'||a=='pendec')return gvPen(a=='penacc');
  if(has(GV_ASK,a)){if(G.ch&&G.ch.k=='p2'&&G.ch.w==GV_ASK[a])gp2Answer(a);return}
  if(!pre||!GV_A.has(a)||!may(a)||(!off&&!['to','to0','dsg','sug'].includes(a)))return;
  gvAs(()=>a=='to'?(typeof tobCan=='function'&&tobCan()?tobCall():callTO(0)):gvClick({a}));gvRematch();gvSees();try{ui()}catch(e){}return}
 if(m.t=='key'){const k=String(m.k);if(!GV_KEY.test(k)||!(pre||play))return;
  gvAs(()=>k=='pump'?pump():hit(k));if(pre){gvRematch();gvSees();try{ui()}catch(e){}}return}
 if(m.t=='aim'){const x=num(m.x,0,120),y=num(m.y,0,53);GV.aim=m.x==null||x==null||y==null?null:{x:120-x,y:53-y,t:performance.now()};return}
 if(m.t=='throw'){const x=num(m.x,1,119),y=num(m.y,1,52);if(play&&off&&x!=null&&y!=null)gvAs(()=>throwAt(x,y));GV.aim=null;return}
 if(m.t=='hot'){const i=m.i|0;if(pre&&off&&i>=1&&i<=5&&!P.moDone)gvAs(()=>hotRoute(i));return}
 if(m.t=='cd'){const i=m.i|0,v=gvPv();if(!off&&P.def[i]&&(G.phase=='pre'||play)){v.cd=P.def[i];if(G.phase=='pre')v.G.cdi=i}return}
 if(m.t=='rpo'){if(play&&off)gvAs(()=>{if(rpoWindow())rpoPull()});return}
 if(m.t=='fc')return gvAs(()=>{if(fcAvail())fcToggle();else if(kofcUser())P.kf.fc=!P.kf.fc});
 if(m.t=='ktap')return gvTap(m)}

// ---------- guest: the game's own screen, played on the host ----------
// playing right now (not in the lobby, and not only watching)
const gvMine=()=>!!(gp2Mine()&&GP2.act);
// The settings: the rules are the host's, how it looks and plays on this page is yours (keys, camera, text, extras).
function gvOwn(){
 const own=new Set(['kbp','km','kb','dassign','gspd','fcat','cam','txs','pcpos','lefty','txt','stk','mthrow','cb','vib','autobk']);
 try{FEATS.forEach(f=>{if(f[0]=='Presentation'||f[0]=='Help')own.add(f[1])})}catch(e){}
 return own}
function gvOpt(o){gvOwn().forEach(k=>{if(Object.hasOwn(GV.own,k))o[k]=GV.own[k];else delete o[k]});o.p2=0;return o}
// a new cast (watch.js): Player 2's own side of the league, or the host's as it is
function gvCastIn(m){
 if(GV.tm)gvOwn().forEach(k=>{if(Object.hasOwn(OPT,k))GV.own[k]=OPT[k];else delete GV.own[k]});   // (what you changed on this page, like a key)
 GV.oi=m.me?m.oi|0:0;GV.tm=m.me&&m.tm?m.tm:null;if(m.me&&m.OPT)gvOpt(m.OPT);GV.sig=''}
{const f=uniforms;uniforms=function(...a){const r=f.apply(this,a);
 if(GOL.role=='guest'&&GV.tm&&String(OPT.cb)!='1')for(const s of['U','C'])if(GV.tm[s]&&TEAM[s])Object.assign(TEAM[s],GV.tm[s]);return r}}
// The host's page is in two-player mode, this one isn't (its keyboard has one player). What that changes on the screen is
// the same here: the play clock shows on defense too, and nobody steers a player while a kick is in the air (no ring).
if(typeof pclShow=='function'){const f=pclShow;pclShow=function(...a){if(GOL.role!='guest')return f.apply(this,a);
 const o=OPT.p2;OPT.p2=1;try{return f.apply(this,a)}finally{OPT.p2=o}}}
if(typeof kmOK=='function'){const f=kmOK;kmOK=function(...a){return GOL.role=='guest'?false:f.apply(this,a)}}
// the league as the host numbers it (the lobby talks about teams by number)
function gvTeams(T){if(GOL.role!='guest'||!GV.oi||!T[GV.oi])return T;const a=T.slice();a[0]=T[GV.oi];a[GV.oi]=T[0];return a}

// ---------- guest: the same stadium ----------
// Some of a stadium's looks are picked by the home team's league number (who sits where, the stripes, the shade of the
// grass), and on this page the two teams have swapped numbers. gvReal runs fn with the host's numbers.
let GVR=0;
function gvReal(fn){
 const T=R&&R.lg&&R.lg.t,i=GV.oi;if(GVR||GOL.role!='guest'||!i||!G||!T||!T[i])return fn();
 const g=G,h=g.home,a=T[0],b=T[i];GVR=1;T[0]=b;T[i]=a;g.home=gvSide(h);
 try{return fn()}finally{T[0]=a;T[i]=b;g.home=h;GVR=0}}
const gvNo=i=>GOL.role=='guest'&&GV.oi?i===0?GV.oi:i===GV.oi?0:i:i;
for(const n of['buildStands','pcsBuild','mTurf','fLv']){const f=globalThis[n];if(typeof f=='function')globalThis[n]=function(...a){return gvReal(()=>f.apply(this,a))}}
// what the host's stadium upgrades add (the ribbon and video boards, the banners: field2.js): in the host's colors,
// and with the host's points first, as on the host's screen
for(const n of['fRibbon','fStadium']){const f=globalThis[n];if(typeof f=='function')globalThis[n]=function(...a){
 if(GVR||GOL.role!='guest'||!GV.oi||!G)return f.apply(this,a);const g=G,sc=g.sc,u=TEAM.U,c=TEAM.C;TEAM.U=c;TEAM.C=u;if(sc)g.sc=[sc[1],sc[0]];
 try{return gvReal(()=>f.apply(this,a))}finally{TEAM.U=u;TEAM.C=c;g.sc=sc}}}
if(typeof stadBuild=='function'){const f=stadBuild;stadBuild=function(t,i,...a){const n=gvNo(i);return gvReal(()=>f.call(this,t,n,...a))}}
// The stripes in the end zones (more.js, drawField: straight at your end, straight or slanted by number at theirs). Here
// the host's end is on the right, so when theirs is slanted the two ends trade. (Between its clip and its restore, every
// second point is the far end of a stripe: 10 yards lower when it is slanted.)
{const f=drawField;drawField=function(...a){
 if(GOL.role!='guest'||!GV.oi||hsh(GV.oi)%2==0)return f.apply(this,a);
 const C2=CanvasRenderingContext2D.prototype,p=P2;let n=0,on=0,y0=null;
 X.clip=function(...c){on=1;n++;y0=null;return C2.clip.apply(this,c)};X.restore=function(){on=0;return C2.restore.call(this)};
 P2=function(x,y,...z){if(on){if(y0==null)y0=y;else{y=n==1?y0+10:y0;y0=null}}return p(x,y,...z)};
 try{return f.apply(this,a)}finally{delete X.clip;delete X.restore;P2=p}}}

// the end of every click and key: tell the host
const gvPre=()=>G&&P&&G.phase=='pre'&&!G.ch;
const gvOver=(n,f)=>{const g=globalThis[n];if(typeof g!='function')return;globalThis[n]=function(...a){return GOL.role=='guest'?gvMine()?f(a,g,this):undefined:g.apply(this,a)}};
gvOver('snap',()=>{if(gvPre()&&G.poss=='U')gp2Send({t:'snap'})});
gvOver('throwAt',([x,y])=>{P.aim=null;gp2Send({t:'throw',x:golR2(x),y:golR2(y)})});
gvOver('throwTo',([r])=>{const i=P.off.indexOf(r);if(i>0&&i<=5)gp2Send({t:'key',k:String(i)})});
gvOver('pump',(a,g,t)=>P.scx&&P.scx.up?g.apply(t,a):gp2Send({t:'key',k:'pump'}));   // (a tap on the screen man throws it to him)
gvOver('hotRoute',([i])=>gp2Send({t:'hot',i}));
gvOver('rpoPull',()=>gp2Send({t:'rpo'}));
gvOver('fcToggle',()=>gp2Send({t:'fc'}));
for(const n of['callTO','tobCall','tnrCall'])gvOver(n,()=>{gp2Send({t:'btn',d:{a:'to'}})});
gvOver('pickPlay',([n])=>{gp2Send({t:'play',n});G.pbOpen=false;ui()});
for(const n of['applyPlay','applyDef','rpStart','suggest','fForm','setup','startKick'])gvOver(n,()=>{});
gvOver('lobby',()=>{if(G&&G.phase!='play')gvMenu()});gvOver('closeLobby',()=>{if($('modal').querySelector('[data-gvh]'))gp2Send({t:'half',k:0});$('modal').hidden=true;ui()});
gvOver('hit',([k],g,t)=>{
 if(!$('modal').hidden){if(k=='escape')closeLobby();return}
 if(k=='escape'){if($('tip')&&$('tip').style.display=='block')return tipOK();if(G&&G.phase!='play')gvMenu();return}   // (as offline)
 if(k=='p'||!G||!P||G.phase=='replay')return;
 if(G.phase=='kick'){if(k==' '||k=='enter')kickTap();return}
 if(G.phase=='pre'){
  if(G.ch){if(k=='1'||k=='2'){const b=$('plays').querySelectorAll('button')[+k-1];if(b)b.click()}return}
  if(k=='enter')return snap();if(k=='b'){G.pbOpen=!G.pbOpen;return ui()}
  if(/^[1-9]$/.test(k)){const n=pbOrder(G.poss=='U')[+k-1];if(n)pickPlay(n,G.poss=='U');return}}
 if(GV_KEY.test(k))gp2Send({t:'key',k})});
// the stick is read by the game itself (keys, touch stick, controller, and the camera you use)
function gvStickOut(){if(!gvMine())return[0,0];try{const s=inp();return s[2]?[golR2(s[0]),golR2(s[1])]:[0,0]}catch(e){return[0,0]}}
// a tap on the kick meter: what it showed
function gvTapKick(){const kk=P&&P.kk;if(!kk||!kk.u||G.phase!='kick')return;const m=kk.m2,ph=m?(m.done?'':m.ph):kk.st;
 if(ph=='pow'||ph=='acc')gp2Send({t:'ktap',ph,v:golR2(ph=='pow'?kk.pow:kk.acc)})}
// Clicks on the game's buttons come here first (the little script in football.html). Menus open and close here; a call
// goes to the host.
function golClickFirst(e){
 if(!gvMine()||!e.target||!e.target.closest||e.target.closest('.pb6s'))return;   // (.pb6s: the star on a playbook card, this screen's own)
 const sn=e.target.closest('#snap'),b=sn||e.target.closest('#plays button,#pb button,#pb [data-p],#pb [data-d]');if(!b)return;const d={...b.dataset};
 if(sn){e.stopImmediatePropagation();snap();return}
 if(d.a=='pb'||d.a=='dassign'||b.hasAttribute('onclick'))return;   // the playbook's own tabs, and what is drawn on this screen
 if(!['p','d','a','tm','st'].some(k=>k in d))return;
 e.stopImmediatePropagation();e.preventDefault();gp2Send({t:'btn',d:{p:d.p,d:d.d,a:d.a,tm:d.tm}});
 if(G&&(d.p!=null||d.d!=null||['punt','fg','pooch','fakep','fakefg'].includes(d.a))){G.pbOpen=false;try{ui()}catch(x){}}}
// Keys, before the game sees them (watch.js golKeyFirst): true lets the key through to the game
function golP2Key(e){
 if(!gvMine())return false;if(e.type=='keyup')return true;if(G&&G.phase=='replay')return false;
 if(e.type=='keydown'&&!e.repeat&&e.key.toLowerCase()=='f'&&$('modal').hidden&&(kofcUser()||fcAvail())){gp2Send({t:'fc'});return false}
 return true}
// the game's menu with only some of its buttons (and the sound volume; the league games use it too: match.js)
function gvTrim(keep){const m=$('modal');
 m.querySelectorAll('button').forEach(b=>{if(!keep.test(b.getAttribute('onclick')||'')&&!b.closest('.snddet'))b.remove()});
 m.querySelectorAll('.dash>*').forEach(c=>{if(/^\s*Training points/.test(c.textContent))c.remove()})}
// the Lobby button (and Esc) on Player 2's page: the game's own menu (the score, the team stats, the latest plays, the
// sound), without what belongs to the host's league and settings
function gvMenu(){
 if(!G||!P||!G.opp)return;const lg=document.body.classList.contains('golm'),m=$('modal');let g=null;
 try{gameLobby();
  gvTrim(/^closeLobby\(/);g=m.querySelector('.gmenu,.grid')}catch(e){console.error(e)}
 if(!g){m.innerHTML='<div class="pg"><h1>Paused</h1><div class="grid"><button class="big" onclick="closeLobby()">Back to the game</button></div></div>';g=m.querySelector('.grid')}
 const add=(id,ic,n,d,f)=>{const b=document.createElement('button');b.id=id;b.innerHTML=g.classList.contains('gmenu')?`<em>${ic}</em>${n}<span>${d}</span>`:n;b.onclick=f;g.appendChild(b)};
 add('gvctl','&#127918;','Controls','All the keys',()=>ctlPage());
 if(!lg){add('gvwatch','&#128065;','Just watch','The CPU plays your team',()=>{closeLobby();netSend({t:'p2',on:0})});add('gvleave','&#10006;','Leave the room','Back to your own game',()=>golLeave('left'))}
 m.hidden=false}
// Between plays the game stands still while you have a menu open. Player 2's page says when it has one, and the host's
// game waits (P on the host's page plays on, and so does the game itself after GV_PZMAX).
const GV_PZMAX=90000;
function gvPz(on){GV.pz=on&&gp2Live()?performance.now():0}
function gvPlayOn(){GV.pz=0;netSend({t:'pzx'},GP2.id)}
function gvHeld(){
 if(!GV.pz)return false;if(!gp2Live()||!G||!G.live){GV.pz=0;return false}
 if(performance.now()-GV.pz>GV_PZMAX){gvPlayOn();return false}return G.phase=='pre'}
{const f=gameTick;gameTick=function(...a){if(!gvHeld())return f.apply(this,a)}}
{const f=snap;snap=function(...a){if(!gvHeld()||GV.as)return f.apply(this,a)}}
{const f=hit;hit=function(k,...a){if(k!='escape'&&$('modal').hidden&&gvHeld()){if(k=='p')gvPlayOn();return}return f.call(this,k,...a)}}
// their halftime adjustment or game plan (gvHalfAsk)
function gvHalfUI(w){const M=$('modal'),up=!M.hidden&&!!M.querySelector('[data-gvh]');if(!w){if(up)M.hidden=true;return}if(!gp2Mine()||!G)return;
 modal(`<h1 data-gvh="1">${w=='half'?'Halftime':'Game plan'}</h1><p>${w=='half'&&G.sc?G.sc[0]+'-'+G.sc[1]+'. Pick one adjustment for the second half.':'Pick what your team works on for this game.'}</p><div class="grid">${Object.keys(ADJ).map(k=>`<button class="big" onclick="halfPick('${k}')">${ADJ[k][0]}<br><small>${ADJ[k][1]}</small></button>`).join('')}</div>`)}
gvOver('halfPick',([k])=>{$('modal').hidden=true;gp2Send({t:'half',k})});
{const f=golP2GuestMsg;golP2GuestMsg=function(m){if(m.t=='half')return gvHalfUI(m.w);return f(m)}}
{const f=golP2GuestMsg;golP2GuestMsg=function(m){if(m.t=='pzx'){GV.pzS=0;GV.pzI=1;return}return f(m)}}   // (the host plays on)
setInterval(()=>{
 // the panel's pill steps aside while one of the game's own menus is open in a game
 const mo=!!GOL.role&&!!GOL.mini&&!!G&&!!G.live&&!$('modal').hidden;if(mo!==GV.mo){GV.mo=mo;document.body.classList.toggle('golmo',mo)}
 if(GOL.role=='host'){const o=$('golov'),t=!$('modal').hidden?'':GV.half?gp2Nm()+' is picking '+(GV.half.w=='half'?'a halftime adjustment...':'a game plan...'):gvHeld()?gp2Nm()+' is in the menu... (P: play on)':'';if(o&&o._t!==t&&(t||o._t)){o._t=t;o.textContent=t;o.style.display=t?'':'none'}return}
 const w=gvMine()&&G&&G.live&&!$('modal').hidden?1:0;if(!w)GV.pzI=0;if(!gvMine()){GV.pzS=0;return}
 if(!GV.pzI&&w!==(GV.pzS||0)){GV.pzS=w;gp2Send({t:'pz',on:w})}},100);
// the first-time tips: yours to see and to put away (this page saves nothing else)
{const set=Storage.prototype.setItem,f=tipOK;tipOK=function(...a){
  if(GOL.role!='guest')return f.apply(this,a);const S=Storage.prototype,n=S.setItem;S.setItem=set;try{return f.apply(this,a)}finally{S.setItem=n}};
 const b=$('tip')&&$('tip').querySelector('button');if(b)b.onclick=()=>tipOK()}
// after the game drew its buttons: the few things that are different with a friend on the other side
{const f=ui;ui=function(...a){if(GOL.role=='guest'&&(!gvMine()||!G||!P||!P.off||!P.off.length||!G.opp))return;
 const r=f.apply(this,a);try{if(GOL.role=='guest')gvUI()}catch(e){console.error(e)}return r}}
function gvUI(){
 const sn=$('snap'),pl=$('plays'),host=(GOL.host||'The host').slice(0,12);
 if(G.ch&&G.ch.k=='gvw'){pl.innerHTML=`<span class="gvw">Waiting for ${golEsc(host)}...</span>`;$('hint').textContent=G.msg||`${GOL.host||'The host'} is deciding...`}
 if(G.phase=='pen'&&!G.penQ){showEl('pre',1,'flex');showEl('hint',1);showEl('snap',0);showEl('pb',0);$('hint').textContent=G.msg||'';pl.innerHTML=`<span class="gvw">${golEsc(host)} decides on the penalty...</span>`}
 if(pl)pl.querySelectorAll('[data-a]').forEach(b=>{const k=b.dataset.a;if(!GV_A.has(k)&&!Object.hasOwn(GV_ASK,k)&&!['pb','dassign','penacc','pendec','tempo'].includes(k)&&b.dataset.tm==null)b.remove()});
 if(sn&&G.phase=='pre'&&!G.ch){const d=G.poss!='U',t=d?host+' snaps':'Snap';sn.disabled=d;if(d||/ snaps$/.test(sn.textContent))sn.textContent=t}}
// each frame, after what the host sent is in (golGuestTick, watch.js)
{const f=golGuestTick;golGuestTick=function(...a){
 const was=gvMine()&&P&&P.off&&P.off.length?{P,ph:G&&G.phase,name:P.name,called:G&&G.called,at:P.off.map(p=>[p.x,p.y]),snap:typeof audxSnap=='function'&&AUDX&&G&&G.phase=='pre'?audxSnap():null}:null;
 const r=f.apply(this,a);try{if(gvMine()&&G&&P&&P.off&&P.off.length&&G.opp)gvTick(was,performance.now())}catch(e){console.error(e)}return r}}
function gvTick(was,now){
 if(P!==GV.P){GV.P=P;GV.pull=0;if(G.phase=='pre'){G.pbOpen=true;gvRunIn(was)}}
 else if(was&&was.P===P&&G.phase=='pre'&&P.name!==was.name&&G.poss=='U'){   // a new play: the walk-up is over, and an audible moves them (audshift.js)
  try{RIN=null;if(was.called&&was.snap&&feat('audx')!==false){audxStart(was.snap);audxAct(P.name)}}catch(e){}}
 if(G.phase!='pre')G.pbOpen=false;
 // you pulled back to snap it: the same pull keeps aiming when the ball gets there
 if(GV.pd&&GV.pull&&!P.aim&&userQB())P.aim={a:GV.pd.a,c:GV.pd.c};
 gvMeter(now);
 const s=JSON.stringify([G.phase,G.poss,G.ch,G.called,G.aud,G.form,G.tt,G.hurry,G.tempo,G.down,G.ytg,G.q,G.run,G.to,G.fake,G.stPre&&G.stPre.k,G.stPre&&G.stPre.pooch,G.st4,G.stc,G.stcN,G.rcall,G.dsg,!!G.penQ,G.live,G.two,
  P.name,P.dpn,P.run,P.hint,P.moDone,P.kr,G.phase=='pre'||G.phase=='pen'?G.msg:0]);
 if(s!==GV.sig){GV.sig=s;ui()}
 try{tipCheck()}catch(e){}
 // the host turns the quarterback toward where you aim
 const t=P.aim&&userQB()?aimT():null;if(t?now-GV.aimT>60:GV.aimS){GV.aimT=now;GV.aimS=t?1:0;gp2Send(t?{t:'aim',x:golR2(t[0]),y:golR2(t[1])}:{t:'aim'})}}
// your offense runs up to the line while you pick a play (runin.js does this in setup, which doesn't run here)
function gvRunIn(was){
 RIN=null;if(!was||!P.wk||G.poss!='U'||!feat('runin')||was.at.length!==P.off.length)return;const base=RIN_SPD[P.wk.t]||RIN_SPD.n;
 const list=P.off.map((p,i)=>{const o=was.at[i],d=Math.hypot(p.x-o[0],p.y-o[1]);return{p,x0:o[0],y0:o[1],dist:d,sp:Math.max(base*(.93+((i*7)%5)*.035),d/RIN_CAP)}}).filter(e=>e.dist>.8);
 if(list.length)RIN={t:0,last:0,list}}
// the kick meter moves on by itself between the host's updates, so it is as smooth as in your own game
function gvMeter(now){
 const kk=P.kk,m=kk&&kk.m2;if(!kk||!kk.u||G.phase!='kick'||(m&&m.done))return;
 const at=m?(m.ph=='pow'?m.pt:m.at):kk.t,key=(m?m.ph:kk.st)+at;if(key!==GV.mk){GV.mk=key;GV.mt=now;GV.mv=+at||0}
 const t=GV.mv+Math.min(.12,(now-GV.mt)/1000);
 if(m){if(m.ph=='pow')kk.pow=1-Math.abs((t/(fgPowPer(kk)/2))%2-1);else kk.acc=-Math.sin((m.a0+t)*fgNeedle(kk))}
 else if(kk.st=='pow')kk.pow=1-Math.abs((t/.8)%2-1);else if(kk.st=='acc')kk.acc=-Math.sin(t*kAccW(kk))}
// the pointer: a pull that started before the snap, and a tap on a defender
C.addEventListener('pointerdown',e=>{if(!gvMine())return;const p=wp(e);GV.pd={a:p,c:p};GV.pull=gvPre()&&G.poss=='U'&&!P.run?1:0;
 if(G.poss!='U'&&P&&P.def&&(G.phase=='pre'||G.phase=='play')){const i=P.def.indexOf(cd);if(i>=0)gp2Send({t:'cd',i})}});
C.addEventListener('pointermove',e=>{if(GV.pd)GV.pd.c=wp(e)});
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{GV.pd=null;GV.pull=0});
requestAnimationFrame(gp2Frame);   // (p2.js)
