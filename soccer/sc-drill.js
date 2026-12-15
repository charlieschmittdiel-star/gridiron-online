'use strict';
// Career training drills on the real pitch (Pitch Lab). Same players, pitch, keepers, shooting (hold for power, aim with
// the direction keys), passing, dribbling and tackling as a match; only the drill rules are new. The Training page,
// grades, XP, rating boosts, sponsors, the shop and storylines are in ../labcar.js; this file sets up CA (the soccer
// side of it) and plays the drills:
//  - Finishing: ten chances from around the box against a real keeper.
//  - Penalties: five from the spot.
//  - Passing: three teammates; pass to the one who lights up, he plays it back first time. 40 seconds.
//  - Dribble slalom: round eight cones and over the line with the ball at your feet. Knocking a cone over costs a second.
//  - Shuttle runs: 5, 10, 15, 20 and 25 metres and back. Pace yourself: sprinting tires you out.
//  - One-on-one defending: stop a tricky winger running at your goal, five times. A tackle, a save, a miss or holding
//    him up for 9 seconds is a stop.
// This file wraps existing functions and leaves the originals alone. Load it after sc-tv.js and sc-cats.js, before ../labcar.js.
const CA={sport:'soccer',cur:'€',pay:1,base:38,weekGames:1,winGoal:19,xpScale:2,term:{game:'match',games:'matches',team:'club',field:'pitch'},
 me:()=>typeof me=='function'?me():null,save:()=>hSave(),news:t=>addNews(t,1),slen:()=>R.sched.length||38,po:()=>false,lastGame:()=>R.day>=R.sched.length-1,
 wins:()=>R.t[0].w||0,stat:k=>{const p=CA.me();return p?p.ss[SI[k]]||0:0},rname:k=>SN[k]||k,salTxt:v=>money(v),home:()=>careerHome(),
 goals(p){return({ST:[['g',20,'goals'],['sot',55,'shots on target']],WG:[['g',10,'goals'],['a',10,'assists']],CM:[['a',9,'assists'],['pac',1400,'completed passes']],
  FB:[['tkl',65,'tackles'],['a',5,'assists']],CB:[['tkl',60,'tackles'],['int',90,'interceptions']]})[p.pos]||[['g',8,'goals']]},
 big(b){const v=k=>b[SI[k]]||0;return v('g')>=2||v('g')+v('a')>=2||v('rat')>=8.4},
 bigTxt:()=>'2 goals or assists, or a match rating of 8.4',
 perf(b){const v=k=>b[SI[k]]||0;return(v('rat')-5.6)/1.2+v('g')*.6+v('a')*.4},
 xp:n=>addXP(n),
 brands:[['Strikeforce Boots','boots'],['Hydro Rush','sports drink'],['Crunch Time Cereal','cereal'],['Velo Headphones','headphones'],['Alpine Motors','cars'],['Iron Ridge Gyms','gyms'],
  ['Bella Napoli Pizza','pizza'],['Pitchside Games','video games'],['Harbor Insurance','insurance'],['Bolt Energy Bars','snacks'],['Northwind Watches','watches'],['Terrace Apparel','clothing']],
 drills:{},startDrill:k=>sdStart(k)};
const GXR=PL;   // you always attack the goal on the right in a drill
const FSPOTS=[[PL-11,34],[PL-13,28],[PL-13,40],[PL-16,34],[PL-9,27],[PL-9,41],[PL-19,31],[PL-17,38],[PL-14,34],[PL-20,36]];
const SCONES=Array.from({length:8},(_,i)=>[32+i*5.2,i%2?36:32]);
const SHUT=[57.5,52.5,62.5,52.5,67.5,52.5,72.5,52.5,77.5,52.5];
const PSPOTS=[[60,18],[70,34],[60,50]];
CA.drills={
 fin:{n:'Finishing',cat:'skill',st:['fin','lng'],keys:'Hold Space for power (let go early to place it), aim with W/S',d:'Ten chances from around the box against a real keeper. Take a touch if you want, but you have four seconds.',
  gtxt:'Gold 6 goals, Silver 4, Bronze 2',show:v=>`${v} of 10`,grade:D=>D.mk>=6?3:D.mk>=4?2:D.mk>=2?1:0,res:D=>D.mk},
 pen:{n:'Penalties',cat:'skill',st:['fin','ctl'],keys:'Hold Space and let go in the green, W/S picks a side',d:'Five penalties against the keeper. He guesses a side; pick your corner and strike it clean.',
  gtxt:'Gold 5 goals, Silver 4, Bronze 3',show:v=>`${v} of 5`,grade:D=>D.mk>=5?3:D.mk>=4?2:D.mk>=3?1:0,res:D=>D.mk},
 pass:{n:'Passing',cat:'skill',st:['shp','vis','ctl'],keys:'Push toward the lit teammate and press E',d:'Three teammates. Pass to the one who lights up; he plays it straight back. Forty seconds: how many can you hit?',
  gtxt:'Gold 12 passes, Silver 9, Bronze 6',show:v=>`${v} passes`,grade:D=>D.mk>=12?3:D.mk>=9?2:D.mk>=6?1:0,res:D=>D.mk},
 drib:{n:'Dribble slalom',cat:'ath',st:['dri','agi','ctl'],keys:'WASD move, Shift sprint (bigger touches)',d:'Round the eight cones on the side the marker shows, then over the line, ball at your feet. Every cone you knock over adds a second.',
  gtxt:'Gold under 14.5 s, Silver 17 s, Bronze 20 s',low:1,show:v=>`${v.toFixed(1)} s`,grade:D=>D.tm<=14.5?3:D.tm<=17?2:D.tm<=20?1:0,res:D=>Math.round(D.tm*10)/10},
 shut:{n:'Shuttle runs',cat:'ath',st:['spd','acc','sta'],keys:'WASD move, Shift sprint (tires you out)',d:'From the halfway line to the 5, 10, 15, 20 and 25 metre lines and back each time. Sprinting all the way leaves you gassed.',
  gtxt:'Gold under 32 s, Silver 35 s, Bronze 39 s',low:1,show:v=>`${v.toFixed(1)} s`,grade:D=>D.tm<=32?3:D.tm<=35?2:D.tm<=39?1:0,res:D=>Math.round(D.tm*10)/10},
 def:{n:'One-on-one defending',cat:'def',st:['tkl','mrk','str'],keys:'WASD move, E tackle, Space slide, Z jockey',d:'A tricky winger runs at your goal, five times. Win the ball, block his shot, force him to shoot from outside the box or hold him up for eight seconds. A shot from inside the box is not a stop.',
  gtxt:'Gold 4 stops, Silver 2, Bronze 1',show:v=>`${v} of 5 stops`,grade:D=>D.st>=4?3:D.st>=2?2:D.st>=1?1:0,res:D=>D.st}};
// ---------- setting up a drill on the real pitch ----------
function sdEnt(p,k,pos){const e=mkEnt(p,k,0,[pos||p.pos,.5,.5]);G.bx[p.id]=G.bx[p.id]||newSS();G.st[p.id]=100;return e}
function sdStart(k){const p=me(),df=CA.drills[k];if(!p||!df)return;
 // the other side: your club's backup keeper (finishing, penalties) or a tricky winger from another club (defending)
 const opp=k=='def'?pickAtt():(k=='fin'||k=='pen')?sdOurGK():null,oppT=k=='def'&&opp?opp.tid:1;
 newGame(0,oppT,{hlen:45});G.drill={k,t:0,mk:0,n:0,st:0,tm:0,log:[],i:0,pause:0,next:null,msg:'',opp};G.diff=R.diff;G.auto=0;G.intro=0;G.lt=null;G.night=false;G.paused=false;G.home=0;
 G.dead=null;G.pen=null;G.waitSub=0;G.ff=0;G.phase='live';G.dir=[1,-1];G.clk=10;G.cel=null;G.hype=0;if(k!='def')G.tm=[0,0];
 const D=G.drill,e=sdEnt(p,0);D.me=e;G.ent=[e];G.ctl=e;
 SDRL[k].init(D);G.b.own=null;
 $('ui').hidden=true;$('gamewrap').hidden=false;closeModal();hResize();runLoop()}
function sdGK(D,k,p){const g=sdEnt(p,k,'GK');g.pos='GK';G.ent.push(g);return g}
function sdPlace(e,x,y){e.x=x;e.y=y;e.vx=e.vy=0;e.act=null;e.stun=0;e.dive=null;e.cd={}}
function sdBall(x,y){Object.assign(G.b,{x,y,z:0,vx:0,vy:0,vz:0,own:null,lt:null,kind:null,shot:null,to:null,from:null,offside:null,t:0})}
function sdGive(e){sdBall(e.x+.6,e.y);give(e);G.phase='live'}
function sdLater(D,t,fn){D.pause=t;D.next=fn}
function sdSay(D,s,t){D.msg=s;D.msgT=t||1.6}
// a keeper for the other side and one for yours
const sdOurGK=()=>{const k=teamPl(0).filter(q=>q.pos=='GK'&&!q.inj).sort((a,b)=>ovr(a)-ovr(b));return k[0]||sdTheirGK()};
const sdTheirGK=()=>R.pl.filter(q=>q.tid>0&&q.pos=='GK'&&!q.inj).sort((a,b)=>(b.sk.div+b.sk.pos)-(a.sk.div+a.sk.pos))[(rnd()*8)|0];
const SDRL={
 fin:{init(D){D.gk=sdGK(D,1,D.opp||R.pl.find(q=>q.pos=='GK'&&q.tid>0));D.rep=0;sdRep(D)},
  ai(D,e,dt){if(e===D.gk)return gkAI(e,dt)},
  step(D,dt){const b=G.b;if(D.res)return;if(b.kind=='shot'||D.shot){D.shot=1;D.wait=(D.wait||0)+dt;if(D.wait>2.4)return sdOut(D,'Saved or off target',0)}
   else if(b.own===D.me){D.left-=dt;if(D.left<=0)return sdOut(D,'Too slow!',0)}else if(b.own===D.gk)return sdOut(D,'The keeper has it',0);else if(!b.own&&!D.shot){D.loose=(D.loose||0)+dt;if(D.loose>1.5)return sdOut(D,'Lost it',0)}},
  goal(D){sdOut(D,'GOAL!',1)},out(D){sdOut(D,D.shot?'Missed':'Out of play',0)},save(D){sdOut(D,'Saved!',0)}},
 pen:{init(D){D.gk=sdGK(D,1,D.opp||R.pl.find(q=>q.pos=='GK'&&q.tid>0));D.rep=0;sdPen(D)},
  ai(D,e,dt){if(e===D.gk&&!(G.phase=='pen'))return gkAI(e,dt)},
  step(D,dt){if(D.res||G.phase=='pen')return;D.wait=(D.wait||0)+dt;if(D.wait>2.2)sdOut(D,'Saved!',0)},
  goal(D){sdOut(D,'GOAL!',1)},out(D){sdOut(D,'Missed',0)},save(D){sdOut(D,'Saved!',0)}},
 pass:{init(D){D.left=40;D.go=0;D.mates=PSPOTS.map((s,i)=>{const q=teamPl(0).filter(x=>x.id!==D.me.p.id&&x.pos!='GK')[i]||R.pl.find(x=>x.tid===0&&x.id!==D.me.p.id);const m=sdEnt(q,0);sdPlace(m,s[0],s[1]);m.spot=s;G.ent.push(m);return m});
   sdPlace(D.me,48,34);D.tgt=1;sdGive(D.me);D.go=1;sdSay(D,'Pass to the lit teammate!')},
  ai(D,e,dt){if(e===D.me)return;const b=G.b;if(b.own===e){e.retT=(e.retT==null?.3:e.retT)-dt;seek(e,e.x,e.y,.2);if(e.retT<=0){e.retT=null;passTo(e,D.me,.5);G.ctl=D.me}return}
   if(!b.own&&b.to===e)return seek(e,b.x+b.vx*.25,b.y+b.vy*.25,1);seek(e,e.spot[0],e.spot[1],.6)},
  step(D,dt){if(D.go)D.left-=dt;if(D.left<=0&&!D.res){D.res=1;D.log.push(`${D.mk} good passes in 40 seconds`);sdBall(G.b.x,G.b.y);return sdLater(D,1,sdDone)}
   const b=G.b;if(b.own===D.me&&!b.to){}if(!b.own&&b.from===D.me&&b.to&&!D.counted){D.counted=1;if(b.to===D.mates[D.tgt]){D.mk++;G.ev.push('touch');let n;do n=(rnd()*3)|0;while(n===D.tgt);D.tgt=n}else sdSay(D,'Wrong man!',1)}
   if(b.own===D.me)D.counted=0;
   // a pass that runs away: the coach rolls you a new ball
   if(!b.own&&Math.hypot(b.vx,b.vy)<.4&&!D.mates.concat([D.me]).some(m=>dist(m,b)<1.5)){D.lost=(D.lost||0)+dt;if(D.lost>.8){D.lost=0;sdGive(D.me)}}else D.lost=0}},
 drib:{init(D){D.i=0;D.hit={};sdPlace(D.me,24,34);sdGive(D.me);D.go=1;sdSay(D,'Round the cones and over the line. Go!')},
  step(D,dt){if(!D.go||D.res)return;D.tm+=dt;const e=D.me,b=G.b;
   SCONES.forEach((c,j)=>{if(!D.hit[j]&&(Math.hypot(e.x-c[0],e.y-c[1])<.55||Math.hypot(b.x-c[0],b.y-c[1])<.35)){D.hit[j]=1;D.tm+=1;G.ev.push('whistle');sdSay(D,'Knocked a cone! +1 s',1)}});
   if(D.i<SCONES.length){const c=SCONES[D.i],side=c[1]>34?1:-1;if(e.x>c[0]&&(e.y-c[1])*side>0){D.i++;G.ev.push('touch')}else if(e.x>c[0]+1.5&&(e.y-c[1])*side<=0)sdSay(D,'Go round the cone on the marker side',1)}
   if(D.i>=SCONES.length&&e.x>SCONES[7][0]+6&&b.own===e){D.res=1;D.log.push(`${Object.keys(D.hit).length} cone${Object.keys(D.hit).length==1?'':'s'} knocked over`);return sdLater(D,1,sdDone)}
   if(D.i>=SCONES.length&&e.x>SCONES[7][0]+6&&b.own!==e)sdSay(D,'Bring the ball with you!',1)},
  out(D){sdGive(D.me);sdSay(D,'Keep it in play!',1)}},
 shut:{init(D){D.i=0;sdPlace(D.me,52.5,34);sdBall(52.5,66);D.go=1;sdSay(D,'Sprint to the 5 metre line!')},
  step(D,dt){if(!D.go||D.res)return;D.tm+=dt;const e=D.me,L=SHUT[D.i],fwd=D.i%2==0;if(fwd?e.x>=L:e.x<=L){D.i++;G.ev.push('touch');if(D.i>=SHUT.length){D.res=1;D.log.push(`Energy left: ${Math.round(G.st[e.p.id])}%`);return sdLater(D,1,sdDone)}
    sdSay(D,D.i%2?'Back to halfway!':`Now the ${[5,10,15,20,25][D.i/2]} metre line!`,1.2)}}},
 def:{init(D){D.rep=0;D.att=sdEnt(D.opp||pickAtt(),1,'WG');G.ent.push(D.att);const kp=teamPl(0).filter(x=>x.pos=='GK'&&!x.inj).sort((a,b)=>ovr(b)-ovr(a))[0];if(kp){D.gk=sdGK(D,0,kp)}sdDef(D)},
  ai(D,e,dt){if(e===D.gk)return gkAI(e,dt);if(e===D.att){const b=G.b;if(b.own===e){
     // he runs at you and only shoots once he is in a good spot (no hopeful long shots)
     const s=G.dir[1],q=shotQuality(e);e.cd.dec=(e.cd.dec||0)-dt;if(e.cd.dec<=0){e.cd.dec=.22+rnd()*.2;if((q.d<17&&q.xg>.09)||q.d<11){D.inBox=e.x<16.5&&e.y>13.85&&e.y<54.15;return shoot(e,.7+rnd()*.25)}}dribble(e,dt,(e.x-goalX(-s))*s);return}
    if(!b.own)return seek(e,b.x+b.vx*.3,b.y+b.vy*.3,1);return}
   if(e===D.me){const a=D.att;const own=0,ux=own-a.x,uy=34-a.y,l=Math.hypot(ux,uy)||1;seek(e,a.x+ux/l*1.6,a.y+uy/l*1.6,.85)}},
  step(D,dt){if(D.res)return;const b=G.b;D.left-=dt;if(b.kind=='shot'&&b.shot&&!D.shot){D.shot=1;if(b.shot.blocked===D.me)return sdOut(D,'Stop! Shot blocked',0,1)}if(D.shot){D.wait=(D.wait||0)+dt;if(D.wait>2.4)return D.inBox?sdOut(D,'He got a shot away',0,0):sdOut(D,'Stop! You forced a long shot',0,1)}
   if(b.own===D.me||(D.gk&&b.own===D.gk&&!D.shot))return sdOut(D,'Stop! You won the ball',0,1);
   if(!b.own&&b.lt===D.me&&!D.shot){D.loose=(D.loose||0)+dt;if(D.loose>.9)return sdOut(D,'Stop! Tackled',0,1)}else D.loose=0;
   if(D.left<=0&&!D.shot)return sdOut(D,'Stop! You held him up',0,1)},
  goal(D){sdOut(D,'He scored',0,0)},out(D){sdOut(D,D.shot?(D.inBox?'He got a shot away':'Stop! You forced a long shot'):'Stop! Ball out',0,D.shot&&D.inBox?0:1)},save(D){D.inBox?sdOut(D,'He got a shot away',0,0):sdOut(D,'Stop! You forced a long shot',0,1)},foul(D){sdOut(D,'Foul. That counts as a goal',0,0)}}};
function pickAtt(){const L=R.pl.filter(q=>q.tid>0&&!q.inj&&(q.pos=='WG'||q.pos=='ST')).sort((a,b)=>(b.sk.dri+b.sk.agi+b.sk.spd)-(a.sk.dri+a.sk.agi+a.sk.spd));return L[Math.min(L.length-1,25+((rnd()*40)|0))]}
// one rep of a drill is over: count it, then set up the next one
function sdOut(D,msg,goal,stop){if(D.res)return;D.res=1;if(goal)D.mk++;if(stop)D.st++;sdSay(D,msg,1.3);D.log.push(msg);G.phase='live';G.dead=null;
 const k=D.k,last=(k=='fin'&&D.rep>=10)||(k=='pen'&&D.rep>=5)||(k=='def'&&D.rep>=5);sdLater(D,1.3,()=>{if(last)return sdDone();if(k=='fin')sdRep(D);else if(k=='pen')sdPen(D);else if(k=='def')sdDef(D)})}
function sdRep(D){const s=FSPOTS[D.rep%FSPOTS.length];D.rep++;D.res=0;D.shot=0;D.wait=0;D.loose=0;D.left=4;sdPlace(D.me,s[0]-.6,s[1]);D.me.fa=0;sdPlace(D.gk,PL-.8,34);sdGive(D.me);G.meter=null;sdSay(D,`Chance ${D.rep} of 10`,1)}
function sdPen(D){D.rep++;D.res=0;D.wait=0;sdPlace(D.gk,PL,34);penStart(D.me);G.ctl=D.me;sdSay(D,`Penalty ${D.rep} of 5`,1)}
function sdDef(D){D.rep++;D.res=0;D.shot=0;D.inBox=0;D.wait=0;D.loose=0;D.left=8;const y=34+(rnd()<.5?-1:1)*(4+rnd()*8),a=D.att;sdPlace(a,36,y);a.fa=Math.PI;sdPlace(D.me,27,34+(y-34)*.5);if(D.gk)sdPlace(D.gk,1.5,34);sdGive(a);a.cd.dec=.5;sdSay(D,`Attack ${D.rep} of 5`,1)}
// ---------- the drill step (instead of the match step) ----------
function sdStep(dt){const D=G.drill;if(!D||D.fin)return;dt=Math.min(dt,.05);D.t+=dt;G.msgT-=dt;if(D.msgT>0)D.msgT-=dt;const H=SDRL[D.k];
 if(D.pause>0){D.pause-=dt;moveAll(dt,true);if(!G.b.own)ballStep(dt);if(D.pause<=0&&D.next){const f=D.next;D.next=null;f()}return}
 if(G.phase=='pen'){penStep(dt);return}
 if(G.phase=='dead'){G.phase='live';G.dead=null}
 G.ctl=D.me;G.ent.forEach(e=>{if(e.off)return;e.tx=0;e.ty=0;for(const c in e.cd)if(c!='dec'&&typeof e.cd[c]=='number')e.cd[c]-=dt;if(e.stun>0)e.stun-=dt;if(e===G.ctl&&userControls(e,dt))return;if(H.ai)H.ai(D,e,dt)});
 if(D.k=='shut'||D.k=='drib'||D.k=='pass'){const e=D.me,id=e.p.id,sp=Math.hypot(e.vx,e.vy);G.st[id]=clamp((G.st[id]==null?100:G.st[id])-(e.spr?(D.k=='shut'?4.4:2.4)*(1.3-e.p.sk.sta/120):sp>3?-1.5:-4)*dt,0,100)}
 moveAll(dt);ballStep(dt);G.ctl=D.me;if(H.step)H.step(D,dt)}
{const _st=hStep;hStep=function(dt){if(G&&G.drill)return sdStep(dt);return _st(dt)}}
{const _ts=topSpd;topSpd=function(e){const v=_ts(e);if(G&&G.drill&&e===G.drill.me&&G.drill.k!='def'){const st=G.st[e.p.id];return v*(.62+.38*Math.min(1,(st==null?100:st)/60))}return v}}
{const _as=autoSwitch;autoSwitch=function(dt){if(G&&G.drill)return;return _as(dt)}}
// goals, the ball going out and whistles end a rep instead of restarting play
{const _sc=scored;scored=function(k,e){if(!G||!G.drill)return _sc(k,e);G.ev.push('goal');G.netT=1;G.netSide=G.b.x>52.5?1:0;const H=SDRL[G.drill.k];if(H.goal&&k===(G.drill.k=='def'?1:0))return H.goal(G.drill);if(H.out)return H.out(G.drill)}}
{const _oo=outOfPlay;outOfPlay=function(){if(!G||!G.drill)return _oo();const b=G.b;if(b.x<0||b.x>PL){const leftGoal=b.x<0,k=leftGoal?1:0;if(b.y>GY0&&b.y<GY1&&b.z<GH&&(b.kind=='shot'||b.lt))return scored(k,b.lt)}
  const H=SDRL[G.drill.k];if(H.out)return H.out(G.drill);sdBall(clamp(b.x,1,PL-1),clamp(b.y,1,PW-1))}}
{const _rs=restart;restart=function(kind,k,x,y){if(!G||!G.drill)return _rs(kind,k,x,y);const D=G.drill,H=SDRL[D.k];G.phase='live';G.dead=null;if(kind=='corner'&&H.save&&D.shot!==0)return H.save(D);if(kind=='corner'||kind=='gk')return H.out?H.out(D):null;if(kind=='fk'&&H.foul)return H.foul(D);if(H.out)return H.out(D)}}
{const _fo=foul;foul=function(d,v,hard){if(!G||!G.drill)return _fo(d,v,hard);G.ev.push('whistle');const H=SDRL[G.drill.k];if(H.foul)H.foul(G.drill);return true}}
// the penalty drill uses the real penalty, but a miss or a save does not give a corner
{const _ps=penStart;penStart=function(v){const r=_ps(v);if(G&&G.drill){G.ent.forEach(o=>{if(o!==G.pen.e&&o!==G.pen.gk){o.x=PL-22;o.y=20}})}return r}}
function sdDone(){const D=G&&G.drill;if(!D||D.fin)return;D.fin=1;const k=D.k,df=CA.drills[k];let g=0,v=null;try{D.tm=D.tm||0;g=df.grade(D);v=df.res(D)}catch(e){console.error(e)}setTimeout(()=>{sdEnd();lcFinish(k,g,v,D.log.slice(-6),0)},0)}
function sdEnd(){G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;$('gamewrap').hidden=true;closeModal()}
function sdQuit(){if(G&&G.drill)G.drill.fin=1;setTimeout(()=>{sdEnd();lcTrainUI('Drill stopped. No session used.')},0)}
{const _gm=gameMenu;gameMenu=function(){if(!G||!G.drill)return _gm();G.paused=true;const df=CA.drills[G.drill.k];modal(`<h2>${df.n}</h2><p>${df.d}</p><p class="small">Controls: ${df.keys}</p><div class="row">${B("closeModal();G.paused=false",'Keep going','big')}${B('sdQuit()','Quit the drill (no session used)')}</div>`)}}
{const _eu=endUI;endUI=function(){if(G&&G.drill)return;return _eu()}}
// no shooting in the running drills, and no shooting or long balls in the passing drill
{const _hk=hKey;hKey=function(code,down){const D=G&&G.drill;if(D&&(D.k=='shut'||(D.k=='drib'&&code!='KeyF')||D.k=='pass')&&(code=='Space'||code=='KeyQ'||code=='KeyR'||code=='KeyT'||code=='KeyZ'))return;if(D&&D.k=='shut'&&(code=='KeyE'||code=='KeyF'))return;return _hk(code,down)}}
// ---------- drawing: cones, lines and zones on the grass, and the drill board instead of the scoreboard ----------
function sdCone(x,y,col){const a=P(x-.28,y,0),b=P(x+.28,y,0),t=P(x,y,.7);CX.fillStyle=col||'#f97316';CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.lineTo(t[0],t[1]);CX.closePath();CX.fill();
 const m1=P(x-.16,y,.28),m2=P(x+.16,y,.28),m3=P(x+.1,y,.42),m4=P(x-.1,y,.42);CX.fillStyle='rgba(255,255,255,.9)';CX.beginPath();CX.moveTo(m1[0],m1[1]);CX.lineTo(m2[0],m2[1]);CX.lineTo(m3[0],m3[1]);CX.lineTo(m4[0],m4[1]);CX.closePath();CX.fill()}
function sdRing(x,y,r,col,w){CX.beginPath();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,q=P(x+Math.cos(a)*r,y+Math.sin(a)*r,0);i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1])}CX.strokeStyle=col;CX.lineWidth=w||3;CX.stroke()}
function sdMarks(){const D=G.drill,k=D.k,t=performance.now()/1000,pulse=`rgba(250,204,21,${.7+.3*Math.sin(t*6)})`;
 if(k=='drib'){SCONES.forEach((c,j)=>{if(D.hit[j]){const q=P(c[0],c[1],0);CX.fillStyle='#f97316';CX.beginPath();CX.ellipse(q[0],q[1],S*.35,S*.12,0,0,7);CX.fill();return}sdCone(c[0],c[1]);
   if(j===D.i){const side=c[1]>34?1:-1,a=P(c[0],c[1]+side*1.4,0);CX.fillStyle=pulse;CX.beginPath();CX.arc(a[0],a[1],Math.max(4,S*.22),0,7);CX.fill()}});
  const f1=P(SCONES[7][0]+6,24,0),f2=P(SCONES[7][0]+6,44,0);CX.strokeStyle='#facc15';CX.lineWidth=4;CX.setLineDash([10,8]);CX.beginPath();CX.moveTo(f1[0],f1[1]);CX.lineTo(f2[0],f2[1]);CX.stroke();CX.setLineDash([])}
 if(k=='shut'){[57.5,62.5,67.5,72.5,77.5].forEach((x,j)=>{sdCone(x,30);sdCone(x,38)});if(D.i<SHUT.length){const x=SHUT[D.i],a=P(x,28,0),b=P(x,40,0);CX.strokeStyle=pulse;CX.lineWidth=6;CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.stroke()}}
 if(k=='pass'&&D.mates){D.mates.forEach((m,i)=>sdRing(m.spot[0],m.spot[1],2.4,i===D.tgt?pulse:'rgba(255,255,255,.35)',i===D.tgt?5:2));sdRing(48,34,2,'rgba(255,255,255,.25)',2)}
 if(k=='fin'&&D.rep){const s=FSPOTS[(D.rep-1)%FSPOTS.length];sdRing(s[0],s[1],1,'rgba(255,255,255,.35)',2)}}
{const _dp=drawPitch;drawPitch=function(){_dp();if(G&&G.drill)try{sdMarks()}catch(e){console.error(e)}}}
function sdHUD(){const D=G.drill,df=CA.drills[D.k],cx=VW/2;CX.save();CX.textBaseline='middle';CX.textAlign='center';const font=(w,s)=>`${w} ${s}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;
 let big='';if(D.k=='fin')big=`${D.mk} goals  ·  chance ${D.rep} of 10${D.left>0&&!D.shot&&!D.res?`  ·  ${D.left.toFixed(1)} s`:''}`;else if(D.k=='pen')big=`${D.mk} goals  ·  penalty ${D.rep} of 5`;else if(D.k=='pass')big=`${D.mk} passes  ·  ${Math.max(0,D.left).toFixed(1)} s`;
 else if(D.k=='drib')big=`${D.tm.toFixed(1)} s  ·  cone ${Math.min(8,D.i+1)} of 8`;else if(D.k=='shut')big=`${D.tm.toFixed(1)} s  ·  run ${Math.min(10,D.i+1)} of 10`;else if(D.k=='def')big=`${D.st} stops  ·  attack ${D.rep} of 5${!D.res&&!D.shot?`  ·  ${Math.max(0,D.left).toFixed(1)} s`:''}`;
 CX.font=font(800,17);const w=Math.max(300,CX.measureText(big).width+60);CX.fillStyle='rgba(13,24,40,.92)';CX.fillRect(cx-w/2,10,w,58);CX.fillStyle='#18a35a';CX.fillRect(cx-w/2,10,w,4);
 CX.fillStyle='#ffd14a';CX.font=font(700,14);CX.fillText(('TRAINING · '+df.n).toUpperCase(),cx,27);CX.fillStyle='#fff';CX.font=font(800,22);CX.fillText(big,cx,50);
 if(D.msg&&D.msgT>0){CX.globalAlpha=Math.min(1,D.msgT*2);CX.font=font(800,24);const m=CX.measureText(D.msg).width+40;CX.fillStyle='rgba(13,24,40,.85)';CX.fillRect(cx-m/2,80,m,40);CX.fillStyle='#fde68a';CX.fillText(D.msg,cx,101);CX.globalAlpha=1}
 const e=D.me;if(e&&(D.k=='shut'||D.k=='drib'||D.k=='pass')){const st=G.st[e.p.id]||0;CX.fillStyle='rgba(13,24,40,.85)';CX.fillRect(14,VH-44,220,30);CX.fillStyle='#e2e8f0';CX.font=font(700,13);CX.textAlign='left';CX.fillText('ENERGY',22,VH-29);CX.fillStyle='#334155';CX.fillRect(80,VH-34,140,9);CX.fillStyle=st>60?'#4ade80':st>35?'#fbbf24':'#f87171';CX.fillRect(80,VH-34,140*st/100,9)}
 CX.textAlign='right';CX.font=font(600,13);CX.fillStyle='rgba(226,232,240,.85)';CX.fillText(df.keys+' · Esc menu',VW-12,VH-18);
 // the shot or penalty power bar over your player
 const mt=G.meter,lm=G.lastMeter&&G.lastMeter.t>0?G.lastMeter:null,pm=G.pen&&G.pen.meter;if((mt||lm||pm)&&e){const[gx,gy]=P(e.x,e.y,0),s1=typeof tvF=='function'&&PROJ===tvProj?TV.S*tvF(e.y):S,h=1.8*s1*HZ,bx0=gx-32,by0=gy-h-30,v=mt?Math.min(1.3,mt.t/MT):pm?Math.min(1.3,pm.t/.75):lm.v;
  CX.fillStyle='rgba(13,24,40,.9)';CX.fillRect(bx0-2,by0-2,68,13);if(pm||!feat('fcpower')){const ctr=pm?.9:.85;CX.fillStyle='rgba(74,222,128,.6)';CX.fillRect(bx0+64*(ctr-.1)/1.3,by0,64*.2/1.3,9)}
  CX.fillStyle=lm&&!mt&&!pm?(lm.good?'#4ade80':'#fde68a'):'#fff';CX.fillRect(bx0,by0,64*Math.min(1,v/1.3),9)}
 if(G.paused){CX.fillStyle='rgba(2,6,23,.55)';CX.fillRect(0,0,VW,VH)}CX.restore()}
{const _dh=drawHUD;drawHUD=function(){if(G&&G.drill){try{sdHUD()}catch(e){console.error(e)}return}return _dh()}}
// practice: an empty stadium, with no referee, linesmen or benches
{const _hd=hDraw;hDraw=function(){if(!G||!G.drill)return _hd();const o1=OPT.side2,o2=OPT.crowd;OPT.side2=0;OPT.crowd=0;try{return _hd()}finally{if(o1===undefined)delete OPT.side2;else OPT.side2=o1;if(o2===undefined)delete OPT.crowd;else OPT.crowd=o2}}}
// ---------- career hooks: a week of training after each match, sponsor goals at the end of the season ----------
{const _rg=recGame;recGame=function(a,b,res,played){_rg(a,b,res,played);try{if(!lcOn()||(a!==0&&b!==0))return;const m=res.T.findIndex(S=>S.t===0),S=res.T[m];if(!S)return;const i=S.ps.findIndex(q=>q.id===R.car.id),won=res.sc[m]>res.sc[1-m];
  const line=i>=0&&S.box[i][SI.gp]?S.box[i]:null;lcWeek(line,won,!played)}catch(e){console.error(e)}}}
{const _mx=matchXP;matchXP=function(b,won,drew){return lcGameXP(_mx(b,won,drew))}}
{const _ns=newSeason;newSeason=function(...a){try{lcSeasonEnd()}catch(e){console.error(e)}return _ns.apply(this,a)}}
