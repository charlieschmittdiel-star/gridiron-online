'use strict';
// Career training drills on the real court (Hardwood Lab). Same players, court, shot meter, dribbling, layups and
// defense as a game; only the drill rules are new. The Training page, grades, XP, rating boosts, sponsors, the shop
// and storylines are in ../labcar.js; this file sets up CA (the basketball side of it) and plays the drills:
//  - Spot-up shooting: 15 threes from five spots around the arc, with the shot meter.
//  - Free throws: 10 in a row, with the free-throw meter.
//  - Layup lines: 40 seconds; drive in for layups and dunks, run back to the cone for the next ball.
//  - Cone dribble: weave through eight cones and over the finish line; knocking a cone over costs a second.
//  - Suicides: sprint to each line and back, against the clock. Pace yourself: sprinting tires you out.
//  - Lockdown: guard a good scorer one-on-one for five possessions. A miss, steal, block or a shot-clock call is a stop.
// This file wraps existing functions and leaves the originals alone. Load it after h-cats.js, before ../labcar.js.
const CA={sport:'hoops',cur:'$',pay:1,base:82,weekGames:3,winGoal:41,xpScale:1.2,term:{game:'game',games:'games',team:'team',field:'court'},
 me:()=>typeof me=='function'?me():null,save:()=>hSave(),news:t=>addNews(t,1),slen:()=>R.sched.length||82,po:()=>!!R.po,lastGame:()=>R.day>=R.sched.length-1,
 wins:()=>R.t[0].w||0,stat:k=>{const p=CA.me();return p?p.ss[SI[k]]||0:0},rname:k=>HN[k]||k,salTxt:v=>money(v),home:()=>careerHome(),
 goals(p){return({PG:[['ast',600,'assists'],['pts',1300,'points'],['stl',100,'steals']],SG:[['pts',1500,'points'],['tpm',170,'threes'],['stl',90,'steals']],SF:[['pts',1300,'points'],['tpm',120,'threes'],['drb',350,'defensive rebounds']],
  PF:[['drb',500,'defensive rebounds'],['pts',1200,'points'],['blk',70,'blocks']],C:[['drb',600,'defensive rebounds'],['blk',120,'blocks'],['pts',1000,'points']]})[p.pos]||[['pts',1200,'points']]},
 big(b){const v=k=>b[SI[k]]||0,reb=v('orb')+v('drb');return v('pts')>=25||(v('pts')>=12&&(reb>=10||v('ast')>=10))||v('stl')+v('blk')>=5},
 bigTxt:()=>'25 points, a double-double, or 5 steals and blocks',
 perf(b){const v=k=>b[SI[k]]||0;return(v('pts')+1.2*(v('orb')+v('drb'))+1.5*v('ast')+2*(v('stl')+v('blk'))-v('tov')-(v('fga')-v('fgm'))*.4)/14},
 xp:n=>addXP(n),
 brands:[['Skyline Sneakers','shoes'],['Hydro Rush','sports drink'],['Crunch Time Cereal','cereal'],['Velo Headphones','headphones'],['Summit Trucks','trucks'],['Iron Ridge Gyms','gyms'],
  ['Corner Slice Pizza','pizza'],['Dribble Games','video games'],['Harbor Insurance','insurance'],['Bolt Energy Bars','snacks'],['Northwind Watches','watches'],['Rimshot Apparel','clothing']],
 drills:{},startDrill:k=>hdStart(k)};
// ---------- the drills ----------
const HXR=HX[1];
const SPOTS=[[HXR-1.5,3.2],[HXR-17.3,7.7],[HXR-24.5,25],[HXR-17.3,42.3],[HXR-1.5,46.8]];
const CONES=Array.from({length:8},(_,i)=>[22+i*6.6,i%2?31:19]);
const SUIL=[[19,'the free-throw line'],[4,'the baseline'],[47,'half court'],[4,'the baseline'],[75,'the far free-throw line'],[4,'the baseline'],[90,'the far baseline'],[4,'the baseline']];
CA.drills={
 spot:{n:'Spot-up shooting',cat:'skill',st:['thr','mid'],keys:'Hold Space, let go at the top of the meter',d:'Fifteen threes from five spots around the arc. Your partner feeds you the ball; catch, set your feet and shoot.',
  gtxt:'Gold 10 makes, Silver 7, Bronze 4',show:v=>`${v} of 15`,grade:D=>D.mk>=10?3:D.mk>=7?2:D.mk>=4?1:0,res:D=>D.mk},
 ft:{n:'Free throws',cat:'skill',st:['ft'],keys:'Hold Space, let go at the top of the meter',d:'Ten free throws in a row. Same routine every time.',
  gtxt:'Gold 9 makes, Silver 7, Bronze 5',show:v=>`${v} of 10`,grade:D=>D.mk>=9?3:D.mk>=7?2:D.mk>=5?1:0,res:D=>D.mk},
 lay:{n:'Layup lines',cat:'skill',st:['lay','dnk','acc'],keys:'WASD move, Shift sprint, Space near the rim',d:'Forty seconds. Drive in and finish at the rim, then run back to the cone at the top for the next ball. Layups and dunks only.',
  gtxt:'Gold 9 buckets, Silver 7, Bronze 5',show:v=>`${v} buckets`,grade:D=>D.mk>=9?3:D.mk>=7?2:D.mk>=5?1:0,res:D=>D.mk},
 cones:{n:'Cone dribble',cat:'ath',st:['han','spd','acc'],keys:'WASD move, Shift sprint',d:'Dribble round the eight cones on the side the arrow shows, then over the finish line. Every cone you knock over adds a second.',
  gtxt:'Gold under 12 s, Silver 14 s, Bronze 17 s',low:1,show:v=>`${v.toFixed(1)} s`,grade:D=>D.tm<=12?3:D.tm<=14?2:D.tm<=17?1:0,res:D=>Math.round(D.tm*10)/10},
 sui:{n:'Suicides',cat:'ath',st:['spd','sta','acc'],keys:'WASD move, Shift sprint (tires you out)',d:'Sprint to each line and back: free-throw line, half court, far free-throw line, far baseline. Sprinting the whole way leaves you gassed.',
  gtxt:'Gold under 31 s, Silver 34.5 s, Bronze 38 s',low:1,show:v=>`${v.toFixed(1)} s`,grade:D=>D.tm<=31?3:D.tm<=34.5?2:D.tm<=38?1:0,res:D=>Math.round(D.tm*10)/10},
 lock:{n:'Lockdown',cat:'def',st:['pd','stl','id'],keys:'WASD move, E steal, Space contest',d:'Guard one of the league\'s best scorers one-on-one for five possessions. A miss, a steal, a block or an 8-second call is a stop.',
  gtxt:'Gold 4 stops, Silver 3, Bronze 2',show:v=>`${v} of 5 stops`,grade:D=>D.st>=4?3:D.st>=3?2:D.st>=2?1:0,res:D=>D.st}};
// ---------- setting up a drill on the real court ----------
function hdEnt(p,k){const e=mkEnt(p,k,0);G.bx[p.id]=G.bx[p.id]||newSS();G.st[p.id]=100;return e}
function hdStart(k){const p=me(),df=CA.drills[k];if(!p||!df)return;
 // the practice partner: a teammate (a top scorer from another team for Lockdown)
 const mates=teamPl(0).filter(q=>q.id!==p.id&&!q.inj);let pal=mates.sort((a,b)=>POS.indexOf(b.pos)-POS.indexOf(a.pos))[0];let other=0;
 if(k=='lock'){const pool=R.pl.filter(q=>q.tid>0&&!q.inj&&(q.pos=='SG'||q.pos=='SF'||q.pos=='PG')).sort((a,b)=>(b.sk.thr+b.sk.han+b.sk.mid+b.sk.lay)-(a.sk.thr+a.sk.han+a.sk.mid+a.sk.lay));pal=pick(pool.slice(0,12))||pal;other=pal.tid}
 if(!pal)pal=R.pl.find(q=>q.id!==p.id);
 newGame(0,other||1,{qlen:12});G.drill={k,t:0,mk:0,n:0,st:0,tm:0,log:[],i:0,pause:0,next:null,msg:''};G.diff=R.diff;G.auto=0;G.intro=0;G.lt=null;G.paused=false;G.tm=[0,other||0];G.home=0;
 const e=hdEnt(p,0),q=hdEnt(pal,1);G.ent=[e,q];e.man=q;q.man=e;G.bench=[[],[]];G.dir=[1,-1];G.poss=0;G.phase='live';G.shot=99;G.clk=720;G.ctl=e;G.ctl2=null;
 const D=G.drill;D.me=e;D.pal=q;HDRL[k].init(D);
 $('ui').hidden=true;$('gamewrap').hidden=false;closeModal();hResize();runLoop()}
// the partner tosses you the ball (a short arc into your hands)
function hdToss(D){const e=D.me,q=D.pal,d=Math.max(4,dist(e,q)),T=clamp(d/32,.35,1);G.b={st:'loose',x:q.x,y:q.y,z:4.5,vx:(e.x-q.x)/T,vy:(e.y-q.y)/T,vz:16*T-.5/T,t:0,tgt:e};G.poss=0;G.phase='live'}
function hdHold(e){G.b={st:'held',h:e,x:e.x,y:e.y,z:3};G.poss=0;G.lastTouch=0;G.phase='live';G.asst=null}
function hdLater(D,t,fn){D.pause=t;D.next=fn}
function hdSay(D,s,t){D.msg=s;D.msgT=t||1.6}
const HDRL={
 spot:{init(D){D.i=0;D.shots=0;const[x,y]=SPOTS[0];hdPlace(D.me,x,y);hdPlace(D.pal,HXR-4,25);hdLater(D,.6,()=>hdToss(D));hdSay(D,'Corner three. Catch and shoot!')},
  ai(D,e,dt){if(e===D.pal){const b=G.b;if(b.st=='loose'&&!b.tgt)return seek(e,b.x,b.y,.9);seek(e,HXR-4,25+(D.me.y-25)*.25,.6)}},
  shot(D,e,make,b){D.shots++;const three=b.pts==3;if(make&&three)D.mk++;if(!three)hdSay(D,'Stay behind the line!');D.log.push(`${['Left corner','Left wing','Top','Right wing','Right corner'][D.i]}: ${make&&three?'make':'miss'}`);
   const done=D.shots>=15;if(D.shots%3==0)D.i++;hdLater(D,done?1.2:.8,()=>{if(done)return hdDone();const[x,y]=SPOTS[D.i];hdPlace(D.me,x,y);hdPlace(D.pal,HXR-4,25);hdToss(D);if(D.shots%3==0)hdSay(D,['Left corner','Left wing','Top of the key','Right wing','Right corner'][D.i])})}},
 ft:{init(D){hdPlace(D.me,HXR-15,25);hdPlace(D.pal,HXR-3,30);hdLater(D,.4,()=>{ftStart(D.me,10);D.f=G.ft;hdPlace(D.pal,HXR-7,32)});hdSay(D,'Ten free throws')},
  step(D){const f=D.f;if(!f)return;D.mk=f.made;if(f.k>=f.n&&!G.ft&&!D.end){D.end=1;D.log.push(`${f.made} of 10`);hdLater(D,1,hdDone)}}},
 lay:{init(D){D.left=40;D.ready=0;hdPlace(D.me,HXR-24,25);hdPlace(D.pal,HXR-3,18);hdLater(D,.5,()=>{hdToss(D);D.go=1});hdSay(D,'Go! Layups and dunks only')},
  ai(D,e,dt){if(e!==D.pal)return;const b=G.b;if((b.st=='loose'||b.st=='net')&&!b.tgt)return seek(e,b.x,b.y,1);seek(e,HXR-3,18,.6)},
  step(D,dt){if(D.go&&D.pause<=0)D.left-=dt;if(D.left<=0&&!D.end){D.end=1;D.log.push(`${D.mk} buckets in 40 seconds`);G.b={st:'dead',x:HXR,y:25,z:0};return hdLater(D,1,hdDone)}
   // back at the cone with no ball: the next one comes
   const e=D.me,b=G.b;if(D.wait&&Math.hypot(e.x-(HXR-24),e.y-25)<3.2){D.wait=0;hdToss(D)}
   if(D.wait&&b.st=='loose'&&dist(D.pal,b)<2.2){G.b={st:'held',h:D.pal,x:D.pal.x,y:D.pal.y,z:3}}},
  shot(D,e,make,b){const rim=b.typ=='rim'||b.typ=='dunk';if(make&&rim)D.mk++;else if(!rim)hdSay(D,'Layups and dunks only!');D.wait=1;if(!rim||!make)hdSay(D,'Back to the cone',1)}},
 cones:{init(D){D.i=0;D.hit={};D.go=0;hdPlace(D.me,14,25);hdPlace(D.pal,12,3);hdHold(D.me);hdSay(D,'Round the cones, over the finish line. Go!');D.go=1},
  step(D,dt){if(!D.go||D.end)return;D.tm+=dt;const e=D.me;
   // knocking a cone over
   CONES.forEach((c,j)=>{if(!D.hit[j]&&Math.hypot(e.x-c[0],e.y-c[1])<1.25){D.hit[j]=1;D.tm+=1;G.ev.push('whistle');hdSay(D,'Knocked a cone! +1 s',1)}});
   // the next cone counts once you are past it, on its outside
   if(D.i<CONES.length){const c=CONES[D.i],side=c[1]>25?1:-1;if(e.x>c[0]&&(e.y-c[1])*side>0){D.i++;G.ev.push('bounce')}else if(e.x>c[0]+2&&(e.y-c[1])*side<=0){hdSay(D,'Go round the cone on the arrow side',1)}}
   if(D.i>=CONES.length&&e.x>CONES[7][0]+8){D.end=1;D.log.push(`${Object.keys(D.hit).length} cone${Object.keys(D.hit).length==1?'':'s'} knocked over`);hdLater(D,1,hdDone)}
   if(G.b.st!='held'){hdHold(e)}}},
 sui:{init(D){D.i=0;D.go=0;hdPlace(D.me,4,25);hdPlace(D.pal,47,2);G.b={st:'dead',x:47,y:1,z:0};hdSay(D,'Sprint to the free-throw line!');D.go=1},
  step(D,dt){if(!D.go||D.end)return;D.tm+=dt;const e=D.me,L=SUIL[D.i],fwd=D.i%2==0;if(fwd?e.x>=L[0]:e.x<=L[0]){D.i++;G.ev.push('bounce');if(D.i>=SUIL.length){D.end=1;D.log.push(`Energy left: ${Math.round(G.st[e.p.id])}%`);return hdLater(D,1,hdDone)}hdSay(D,`Now ${SUIL[D.i][1]}!`,1.2)}}},
 lock:{init(D){D.rep=0;hdRep(D)},
  ai(D,e,dt){const b=G.b;if(e===D.me)return defAI(e,dt);if(b.st=='held'&&b.h===e)return handlerAI(e,dt);if(b.st=='loose')return seek(e,b.x,b.y,1)},
  step(D,dt){if(D.pause>0||D.end)return;const b=G.b,q=D.pal;if(b.st=='held'||b.st=='pass')G.shot-=dt;
   if(b.st=='shot')D.sh=1;
   const stop=why=>{D.st++;D.log.push(`Stop: ${why}`);hdSay(D,`Stop! ${why}`);hdNextRep(D)},score=why=>{D.log.push(`Scored: ${why}`);hdSay(D,why);hdNextRep(D)};
   if(G.phase=='ft')return score('fouled');if(G.phase=='dead'){return D.fouled?score('fouled'):stop('turnover')}
   if(b.st=='held'&&b.h===D.me)return stop('steal');if(b.st=='loose'&&D.sh)return stop('block');if(b.st=='loose'&&b.stl)return stop('steal');
   if(b.st=='held'&&b.h===q&&(q.x<0||q.x>CW||q.y<0||q.y>CH))return stop('out of bounds');if(G.shot<=0&&b.st!='shot')return stop('8-second call')},
  shot(D,e,make,b){if(make){D.log.push(b.foul?'Scored: and one':'Scored');hdSay(D,'Bucket.');return hdNextRep(D)}D.st++;D.log.push('Stop: missed shot');hdSay(D,'Stop! Missed shot');hdNextRep(D)}}};
function hdRep(D){const e=D.me,q=D.pal,hx=HX[0];D.rep++;D.sh=0;D.fouled=0;hdPlace(q,hx+27,25+(rnd()-.5)*10);hdPlace(e,hx+21,q.y+(25-q.y)*.3);q.fa=Math.PI;e.fa=0;
 G.b={st:'held',h:q,x:q.x,y:q.y,z:3};G.poss=1;G.phase='live';G.shot=8;G.ft=null;G.dead=null;G.tf=[0,0];G.lastTouch=1;q.drv=0;q.back=0;q.cd={};e.cd={};hdSay(D,`Possession ${D.rep} of 5`,1.2)}
function hdNextRep(D){if(D.end)return;G.b={st:'dead',x:G.b.x,y:G.b.y,z:0};G.phase='live';G.ft=null;G.dead=null;if(D.rep>=5){D.end=1;return hdLater(D,1.2,hdDone)}hdLater(D,1.2,()=>hdRep(D))}
function hdPlace(e,x,y){e.x=x;e.y=y;e.vx=e.vy=0;e.z=0;e.vz=0;e.act=null}
// ---------- the drill step (instead of the game step) ----------
function hdStep(dt){const D=G.drill;if(!D||D.fin)return;dt=Math.min(dt,.05);D.t+=dt;G.msgT-=dt;if(D.msgT>0)D.msgT-=dt;const H=HDRL[D.k];
 if(D.pause>0){D.pause-=dt;moveAll(dt,true);if(G.b.st=='loose'||G.b.st=='net'||G.b.st=='shot')ballStep(dt);if(D.pause<=0&&D.next){const f=D.next;D.next=null;f()}return}
 if(G.phase=='ft'&&D.k=='ft'){ftStep(dt);moveAll(dt,true);if(H.step)H.step(D,dt);return}
 G.ent.forEach(e=>{e.tx=0;e.ty=0;e.cd.st=(e.cd.st||0)-dt;if(e.stun>0)e.stun-=dt;if(e===G.ctl&&userControls(e,dt))return;if(H.ai)H.ai(D,e,dt)});
 // energy in the running drills: sprinting drains it fast, jogging or standing gets it back, and a tired player is slower
 if(D.k=='sui'||D.k=='cones'||D.k=='lay'){const e=D.me,id=e.p.id,sp=Math.hypot(e.vx,e.vy);G.st[id]=clamp((G.st[id]==null?100:G.st[id])-(e.spr?(D.k=='sui'?4.2:2.4)*(1.3-e.p.sk.sta/120):sp>4?-1.5:-4)*dt,0,100)}
 moveAll(dt);ballStep(dt);if(H.step)H.step(D,dt)}
{const _st=hStep;hStep=function(dt){if(G&&G.drill)return hdStep(dt);return _st(dt)}}
{const _ts=topSpd;topSpd=function(e){const v=_ts(e);if(G&&G.drill&&e===G.drill.me&&G.drill.k!='lock'){const st=G.st[e.p.id];return v*(.62+.38*Math.min(1,(st==null?100:st)/60))}return v}}
// no shooting in the dribbling and running drills
{const _hk=hKey;hKey=function(code,down){if(G&&G.drill&&(G.drill.k=='cones'||G.drill.k=='sui')&&(code=='Space'||code=='KeyE'||code=='KeyQ'))return;return _hk(code,down)}}
// a shot in a drill: made or missed, no score or stats
{const _sl=shotLand;shotLand=function(){if(!G||!G.drill)return _sl();const D=G.drill,b=G.b,e=b.sh,H=HDRL[D.k];
  if(b.blk){return}const make=b.make&&!(D.k=='lock'&&false);
  if(make){G.ev.push(b.pts==3?'three':b.typ=='dunk'?'dunk':'score');b.st='net';b.t=0;b.x=b.hx;b.y=25;b.z=9.5}else{G.ev.push('rim');missBounce(b,e.t,b.sx,b.sy);G.b.tgt=null}
  if(D.k=='lock'&&b.foul&&!make){D.fouled=1;D.log.push('Scored: fouled on the shot');hdSay(D,'Foul. That counts as a bucket.');return hdNextRep(D)}
  if(H.shot)H.shot(D,e,make,b)}}
// practice shots: no pressure and nobody guarding you (except in Lockdown)
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(G&&G.drill&&G.drill.k!='lock'&&e===G.drill.me)r.p=clamp(r.p+.1,.03,.97);return r}}
// in Lockdown, a whistle on you is a foul (the scorer goes to the line)
{const _fo=foulOn;foulOn=function(d,v){if(G&&G.drill){G.drill.fouled=1;return}return _fo(d,v)}}
// finish after the current frame, so nothing else in this frame runs without a game
function hdDone(){const D=G&&G.drill;if(!D||D.fin)return;D.fin=1;const k=D.k,df=CA.drills[k];let g=0,v=null;try{D.tm=D.tm||0;g=df.grade(D);v=df.res(D)}catch(e){console.error(e)}setTimeout(()=>{hdEnd();lcFinish(k,g,v,D.log.slice(-6),0)},0)}
function hdEnd(){G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;$('gamewrap').hidden=true;closeModal()}
function hdQuit(){if(G&&G.drill)G.drill.fin=1;setTimeout(()=>{hdEnd();lcTrainUI('Drill stopped. No session used.')},0)}
{const _gm=gameMenu;gameMenu=function(){if(!G||!G.drill)return _gm();G.paused=true;modal(`<h2>${CA.drills[G.drill.k].n}</h2><p>${CA.drills[G.drill.k].d}</p><p class="small">Controls: ${CA.drills[G.drill.k].keys}</p><div class="row">${B("closeModal();G.paused=false",'Keep going','big')}${B('hdQuit()','Quit the drill (no session used)')}</div>`)}}
{const _eu=endUI;endUI=function(){if(G&&G.drill)return;return _eu()}}
// ---------- drawing: cones, spots and lines on the floor, and the drill board instead of the scoreboard ----------
function hdCone(x,y,col){const a=P(x-.55,y,0),b=P(x+.55,y,0),t=P(x,y,1.5);CX.fillStyle=col||'#f97316';CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.lineTo(t[0],t[1]);CX.closePath();CX.fill();CX.fillStyle='rgba(255,255,255,.85)';const m1=P(x-.3,y,.6),m2=P(x+.3,y,.6),m3=P(x+.18,y,.9),m4=P(x-.18,y,.9);CX.beginPath();CX.moveTo(m1[0],m1[1]);CX.lineTo(m2[0],m2[1]);CX.lineTo(m3[0],m3[1]);CX.lineTo(m4[0],m4[1]);CX.closePath();CX.fill()}
function hdRing(x,y,r,col,w){CX.beginPath();for(let i=0;i<=28;i++){const a=i/28*Math.PI*2,q=P(x+Math.cos(a)*r,y+Math.sin(a)*r,0);i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1])}CX.strokeStyle=col;CX.lineWidth=w||3;CX.stroke()}
function hdMarks(){const D=G.drill,k=D.k,t=performance.now()/1000;
 if(k=='spot')SPOTS.forEach((s,i)=>hdRing(s[0],s[1],1.6,i==D.i?`rgba(250,204,21,${.65+.3*Math.sin(t*5)})`:'rgba(255,255,255,.35)',i==D.i?4:2));
 if(k=='lay'){hdRing(HXR-24,25,2.6,D.wait?`rgba(250,204,21,${.65+.3*Math.sin(t*5)})`:'rgba(255,255,255,.4)',D.wait?4:2);hdCone(HXR-24,25,'#facc15')}
 if(k=='cones'){CONES.forEach((c,j)=>{if(D.hit[j]){const q=P(c[0],c[1],0);CX.fillStyle='#f97316';CX.beginPath();CX.ellipse(q[0],q[1],S*.7,S*.25,0,0,7);CX.fill();return}hdCone(c[0],c[1]);
   if(j===D.i){const side=c[1]>25?1:-1,a=P(c[0],c[1]+side*2.2,0);CX.fillStyle=`rgba(250,204,21,${.7+.3*Math.sin(t*6)})`;CX.beginPath();CX.arc(a[0],a[1],Math.max(4,S*.35),0,7);CX.fill()}});
  const f1=P(CONES[7][0]+8,4,0),f2=P(CONES[7][0]+8,46,0);CX.strokeStyle='#facc15';CX.lineWidth=4;CX.setLineDash([10,8]);CX.beginPath();CX.moveTo(f1[0],f1[1]);CX.lineTo(f2[0],f2[1]);CX.stroke();CX.setLineDash([])}
 if(k=='sui'&&D.i<SUIL.length){const x=SUIL[D.i][0],a=P(x,0,0),b=P(x,CH,0);CX.strokeStyle=`rgba(250,204,21,${.7+.3*Math.sin(t*6)})`;CX.lineWidth=6;CX.beginPath();CX.moveTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.stroke()}}
{const _dc=drawCourt;drawCourt=function(){_dc();if(G&&G.drill)try{hdMarks()}catch(e){console.error(e)}}}
function hdHUD(){const D=G.drill,df=CA.drills[D.k],cx=VW/2;CX.save();CX.textBaseline='middle';CX.textAlign='center';
 const font=(w,s)=>`${w} ${s}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;
 let big='';if(D.k=='spot')big=`${D.mk} / ${D.shots}  ·  ${15-D.shots} left`;else if(D.k=='ft'){const f=D.f;big=f?`${f.made} / ${f.k}  ·  ${10-f.k} left`:'10 free throws'}else if(D.k=='lay')big=`${D.mk} buckets  ·  ${Math.max(0,D.left).toFixed(1)} s`;
 else if(D.k=='cones')big=`${D.tm.toFixed(1)} s  ·  cone ${Math.min(8,D.i+1)} of 8`;else if(D.k=='sui')big=`${D.tm.toFixed(1)} s  ·  line ${Math.min(8,D.i+1)} of 8`;else if(D.k=='lock')big=`${D.st} stops  ·  possession ${D.rep} of 5`;
 CX.font=font(800,17);const w=Math.max(300,CX.measureText(big).width+60);CX.fillStyle='rgba(13,24,40,.92)';CX.fillRect(cx-w/2,10,w,58);CX.fillStyle='#e8642a';CX.fillRect(cx-w/2,10,w,4);
 CX.fillStyle='#ffd14a';CX.font=font(700,14);CX.fillText(('TRAINING · '+df.n).toUpperCase(),cx,27);CX.fillStyle='#fff';CX.font=font(800,22);CX.fillText(big,cx,50);
 if(D.msg&&D.msgT>0){CX.globalAlpha=Math.min(1,D.msgT*2);CX.font=font(800,24);const m=CX.measureText(D.msg).width+40;CX.fillStyle='rgba(13,24,40,.85)';CX.fillRect(cx-m/2,80,m,40);CX.fillStyle='#fde68a';CX.fillText(D.msg,cx,101);CX.globalAlpha=1}
 // energy bar for the running drills
 const e=D.me;if(e&&(D.k=='sui'||D.k=='cones'||D.k=='lay')){const st=G.st[e.p.id]||0;CX.fillStyle='rgba(13,24,40,.85)';CX.fillRect(14,VH-44,220,30);CX.fillStyle='#e2e8f0';CX.font=font(700,13);CX.textAlign='left';CX.fillText('ENERGY',22,VH-29);CX.fillStyle='#334155';CX.fillRect(80,VH-34,140,9);CX.fillStyle=st>60?'#4ade80':st>35?'#fbbf24':'#f87171';CX.fillRect(80,VH-34,140*st/100,9)}
 CX.textAlign='right';CX.font=font(600,13);CX.fillStyle='rgba(226,232,240,.85)';CX.fillText(df.keys+' · Esc menu',VW-12,VH-18);
 // shot meter over your player
 const mt=G.meter,lm=G.lastMeter&&G.lastMeter.t>0?G.lastMeter:null,fm=G.ft&&G.ft.meter;if((mt||lm||fm)&&e){const[gx,gy]=P(e.x,e.y,0),bx0=gx-34,by0=gy-S*9-24,v=mt?mt.t/MT:fm?fm.t/MT:lm.v,wn=meterWin(e.p,mt?mt.k:fm?'ft':'thr');
  CX.fillStyle='rgba(13,24,40,.9)';CX.fillRect(bx0-3,by0-3,74,16);CX.fillStyle='rgba(74,222,128,.65)';CX.fillRect(bx0+68*(.93-wn)/1.3,by0,68*wn*2/1.3,10);CX.fillStyle=lm&&!mt&&!fm?(lm.q>.05?'#4ade80':lm.q>0?'#fde68a':'#f87171'):'#fff';CX.fillRect(bx0,by0,68*Math.min(1.3,v)/1.3,10)}
 if(G.paused){CX.fillStyle='rgba(2,6,23,.55)';CX.fillRect(0,0,VW,VH)}CX.restore()}
{const _dh=drawHUD;drawHUD=function(){if(G&&G.drill){try{hdHUD()}catch(e){console.error(e)}return}return _dh()}}
// ---------- career hooks: a week of training after games, sponsor goals at the end of the season ----------
{const _rg=recGame;recGame=function(a,b,res,played){_rg(a,b,res,played);try{if(!lcOn()||(a!==0&&b!==0))return;const k=a===0?0:1,S=res.T[k],i=S.ps.findIndex(p=>p.id===R.car.id),won=res.sc[k]>res.sc[1-k];
  const line=i>=0&&S.box[i][SI.min]>0?S.box[i]:null;lcWeek(line,won,!played)}catch(e){console.error(e)}}}
{const _gx=gameXP;gameXP=function(b,won){return lcGameXP(_gx(b,won))}}
{const _ns=newSeason;newSeason=function(...a){try{lcSeasonEnd()}catch(e){console.error(e)}return _ns.apply(this,a)}}
// practice: an empty arena, with no referees, benches or coaches
{const _hd=hDraw;hDraw=function(){if(!G||!G.drill)return _hd();const o1=OPT.side2,o2=OPT.crowd;OPT.side2=0;OPT.crowd=0;try{return _hd()}finally{if(o1===undefined)delete OPT.side2;else OPT.side2=o1;if(o2===undefined)delete OPT.crowd;else OPT.crowd=o2}}}
