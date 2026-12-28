'use strict';
// Sim a football game you already started. The pause menu gets two buttons:
//  - "Sim the rest of this game": from the score, clock and ball position you left it at. Your stats so far stay.
//  - "Sim to playoffs": the rest of this game, then every game left in the regular season (the same as on the home page).
// The rest is simmed drive by drive (about 10 a team in a full game, scoring as often as in simScore), overtime included.
// If more than half of the game was simmed you get the training points and career XP of a simmed game (endGame, G.simf).
// Not in practice, challenges, the tutorial or games against a friend. Wraps gameLobby.
// (a play that is running counts as not run: in career mode the coach can snap the ball while the menu is open)
const simlOK=()=>!!(G&&G.live&&!G.prac&&!G.chal&&!G.tut&&!G.olf&&G.phase!='over'&&!(typeof GP2!='undefined'&&(GP2.id||GP2.hold)));
const simlOnl=()=>typeof ONF!='undefined'&&!!ONF.on;
function simlDo(){if(!simlOK())return false;
 const QL=QLEN(),tot=4*QL,o=G.opp.i,e=(teamR(0)-teamR(o))/7,kk=P&&P.kk,ch=G.ch,nx=G.phase=='post'?G.next:'',from=`Q${Math.min(G.q,5)} ${G.sc[0]}-${G.sc[1]}`;
 const td=[0,0],fg=[0,0],add=(s,n)=>{G.sc[s]+=n;if(!s)return;const d=G.sc[1]-G.sc[0];if(d>(G.maxDef||0))G.maxDef=d};
 let s=G.poss=='U'?0:1,yd=clamp(((G.dir>0?110:10)-G.los)*G.dir,1,99);
 const swap=()=>{s=1-s;yd=75};
 // whatever was in the middle of happening
 if(G.two){if(rnd()<.48)add(s,2);swap()}
 else if(G.phase=='kick'&&kk&&kk.kind=='xp'||ch&&ch.k=='xp'||nx=='xp'){if(rnd()<.94)add(s,1);swap()}
 else if(G.phase=='kick'&&kk&&kk.kind=='fg'){if(rnd()<.75){add(s,3);fg[s]++}swap()}
 else if(G.phase=='kick'&&kk||nx=='kick'||nx=='safety')swap();
 else if(nx=='flip'){s=1-s;yd=clamp(((G.dir>0?10:110)-G.nl)*-G.dir,1,99)}
 else if(ch&&ch.a){s=ch.a[1]=='U'?1:0;yd=75}
 else if(nx=='same'&&G.nl!=null)yd=clamp(((G.dir>0?110:10)-G.nl)*G.dir,1,99);
 // one drive; k: how much of it there is time for
 const drive=(k,last)=>{const base=clamp(.24+(s?-e:e)*.055,.04,.6),near=clamp((75-yd)/75,0,1),pt=(base+(.8-base)*Math.pow(near,1.5))*k,pf=(.14+(yd<40?.4:0)*near)*k,r=rnd();
  if(r<pt){add(s,rnd()<.94?7:6);td[s]++}else if(r<pt+pf&&!(last&&G.sc[1-s]-G.sc[s]>3)){add(s,3);fg[s]++}swap()};
 const len=()=>tot/20*(.6+rnd()*.8);let left=G.ot?0:Math.max(0,(4-G.q)*QL+G.clk),used=left;
 while(left>0){const d=len();drive(clamp(left/d,0,1),left<=d);left-=d}
 // overtime: first score wins; in the playoffs it goes on until somebody does
 if(G.sc[0]==G.sc[1]){let t=G.ot?G.clk:QL*.75;if(!G.ot){s=rnd()<.5?0:1;yd=75}used+=t;G.ot=1;G.q=5;let n=0;
  while(G.sc[0]==G.sc[1]&&(t>0||G.po)&&n++<200){const d=len();drive(G.po?1:clamp(t/d,0,1));t-=d}}
 else if(!G.ot)G.q=4;
 const f=clamp(used/tot,0,1),won=G.sc[0]>G.sc[1];G.box=G.box||{};
 simStats(0,0,o,won,{f,td:td[0],fg:fg[0],box:G.box});simStats(o,0,0,G.sc[1]>G.sc[0],{f,td:td[1],fg:fg[1],box:G.box});
 G.simf=f;G.clk=0;G.ch=null;G.two=0;G.rp=null;G.flag=null;G.run=false;G.paused=0;(G.pbp=G.pbp||[]).push(`Simmed from ${from} to the final score, ${G.sc[0]}-${G.sc[1]}`);
 $('modal').hidden=1;finish();return true}
function simlGame(){if(!simlDo()&&!(G&&G.live))lobby()}
function simlSeason(){if(simlDo()&&!simlOnl()&&!R.lg.po&&R.stage==null&&!R.fired)simRest()}
{const _gl=gameLobby;gameLobby=function(...a){const r=_gl.apply(this,a);try{if(simlOK()){const m=$('modal'),gm=m.querySelector('.gmenu'),g=gm||m.querySelector('.grid');
  if(g&&!m.querySelector('[onclick="simlGame()"]')){const b=(f,ic,n,d)=>gm?`<button onclick="${f}"><em>${ic}</em>${n}<span>${d}</span></button>`:B(f,n);
   g.insertAdjacentHTML('beforeend',b('simlGame()','&#9193;','Sim the rest of this game','From the score you have now')+
    (!R.lg.po&&!simlOnl()&&R.lg.wk<R.lg.sched.length-1?b('simlSeason()','&#9197;','Sim to playoffs','Every game left this season'):''))}}}catch(e){console.error(e)}return r}}
