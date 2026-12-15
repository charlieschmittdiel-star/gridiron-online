'use strict';
// Career pack for Hardwood Lab and Pitch Lab, the same ideas as the football career:
//  - Training: a few sessions a week for drills you play on the real court or pitch (each game file defines its own
//    drills in CA.drills and plays them; this file runs the Training page, grades, XP and rating boosts).
//    Bronze, Silver or Gold give XP and a chance at +1 in a rating the drill trains, never past your potential.
//  - Fame & sponsors: fame (the fans number your career already has), brand deals that pay money (with a season goal
//    and events you have to show up for), a shop where that money buys trainers and coaches, and storylines that play
//    out over a few games (a rival calling you out, a super agent, going viral, a hometown foundation, sponsor
//    trouble, an injury comeback, a veteran mentor, a contract year).
// Shared by hoops/ and soccer/. Each game sets up CA (the adapter) in its own drill file, which loads first and calls
// lcWeek after every game and lcSeasonEnd before a new season. All brands and people are made up.
{const add=[['Career','drills','Training drills','Between games, practice on the real court or pitch: drills for shooting, finishing, handles, fitness and defense. Good grades give XP and can raise the ratings the drill trains.'],
 ['Career','brands','Brand deals and money','Sponsors offer deals as you get famous. They pay money (with a season goal and events), and money buys trainers and coaches that help your training.'],
 ['Career','arcs','Career storylines','Stories that play out over a few games: a rival calling you out, a super agent, going viral, an injury comeback, sponsor trouble...']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c)['drills','brands','arcs'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const lcOn=()=>typeof CAREER=='function'&&CAREER()&&!!R&&!!R.car&&!!CA.me();
const GRN=['No grade','Bronze','Silver','Gold'],GRC=['#94a3b8','#d08b4c','#cbd5e1','#ffd14a'];
const M$=v=>{const a=Math.abs(v),s=v<0?'-':'';if(a<.0005)return CA.cur+'0';return a<1?`${s}${CA.cur}${Math.round(a*1000)}K`:`${s}${CA.cur}${(Math.round(a*100)/100).toFixed(a<10?2:1)}M`};
function LF(){const C=R.car;if(!C.life||typeof C.life!='object')C.life={};const L=C.life;L.deals=L.deals||[];L.offers=L.offers||[];L.perk=L.perk||{};L.done=L.done||[];L.earn=L.earn||0;L.wk=L.wk||0;L.cash=L.cash||0;if(L.app===undefined)L.app=null;return L}
const fame=()=>clamp(Math.round(R.car.fans||0),0,100);
function fameAdd(v){R.car.fans=clamp((R.car.fans||0)+v,0,100)}
const FAMEN=f=>f>=80?'Superstar':f>=60?'Star':f>=40?'Rising star':f>=20?'Local favorite':'Unknown';
function cash(v){const L=LF();L.cash=Math.round((L.cash+v)*1000)/1000}
const lcCard=(t,b,c)=>`<div class="card ${c||''}"><h3>${t}</h3>${b}</div>`;
// ================= training =================
function lcS(){const C=R.car;if(!C.trn||typeof C.trn!='object')C.trn={};const s=C.trn;if(s.e==null)s.e=lcMax();s.pb=s.pb||{};s.gr=s.gr||{};s.n=s.n||0;s.g=s.g||0;return s}
function lcMax(){return 2+lifePerk('sess')}
function lifePerk(k,drill){if(!feat('brands')||!R||!R.car||!R.car.life)return 0;const P0=R.car.life.perk||{};
 if(k=='sess')return(P0.trainer?1:0)+(P0.trainer2?1:0);
 if(k=='xp'){const d=CA.drills[drill];if(!d)return 0;let m=0;if(P0.skill&&d.cat=='skill')m+=.5;if(P0.gym&&d.cat=='ath')m+=.5;if(P0.dcoach&&d.cat=='def')m+=.5;return m}return 0}
function lcBoost(keys){const p=CA.me(),c=keys.filter(k=>p.sk[k]!=null&&p.sk[k]<Math.min(99,p.mx&&p.mx[k]!=null?p.mx[k]:99));if(!c.length)return'';const k=c[rnd()*c.length|0];p.sk[k]++;return`+1 ${CA.rname(k).toLowerCase()}`}
function lcFinish(k,g,v,log,sim){const p=CA.me(),df=CA.drills[k],s=lcS();if(!p||!df)return CA.home();
 const mult=(sim?.5:1)*(1+lifePerk('xp',k)),xp=Math.round([3,8,14,22][g]*CA.xpScale*mult);CA.xp(xp);
 const got=rnd()<[.08,.25,.55,1][g]*(sim?.5:1)?lcBoost(df.st):'';s.e=Math.max(0,s.e-1);s.n++;
 let pb='';if(!sim&&v!=null){const o=s.pb[k];if(o==null||(df.low?v<o:v>o)){if(o!=null)pb='New personal best!';s.pb[k]=v}}
 if(g>(s.gr[k]||0)){if(g==3&&!sim)CA.news(`${p.n} aced the ${df.n.toLowerCase()} in practice.`);s.gr[k]=g}
 s.last={k,g,xp,got,v,sim:!!sim};try{lifeAfterDrill(k,g)}catch(e){}CA.save();
 lcTrainUI();modal(`<h2>${df.n}: <span style="color:${GRC[g]}">${GRN[g]}</span></h2>${sim?'<p class="small">Quick sim: half the XP and a smaller chance at a rating.</p>':''}
 ${v!=null&&!sim?`<p style="font-size:30px;font-weight:800;margin:4px 0">${df.show(v)}${pb?` <span class="w" style="font-size:18px">${pb}</span>`:''}</p>`:''}
 <p><b>+${xp} XP</b>${got?` · <b class="w">${got}</b>`:''}</p>${(log||[]).length?`<ul class="small">${log.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:''}
 <p class="small">Grades: ${df.gtxt}</p><p class="small">${s.e} training session${s.e==1?'':'s'} left this week.</p>
 <div class="row">${s.e>0&&!p.inj?B(`closeModal();lcGo('${k}')`,'Run it again','big'):''}${B('closeModal();lcTrainUI()','Back to training')}${B('closeModal();CA.home()','Career home')}</div>`)}
function lcGo(k){const p=CA.me(),s=lcS(),df=CA.drills[k];if(!lcOn()||!df)return;if(p.inj)return lcTrainUI('You are injured. Rest up first.');if(s.e<1)return lcTrainUI('No training sessions left this week. A new week starts after your next games.');CA.startDrill(k)}
// quick sim: the grade comes from your ratings, with some luck
function lcSim(k){const p=CA.me(),s=lcS(),df=CA.drills[k];if(!lcOn()||!df)return;if(p.inj)return lcTrainUI('You are injured. Rest up first.');if(s.e<1)return lcTrainUI('No training sessions left this week.');
 const a=df.st.reduce((x,st)=>x+(p.sk[st]||50),0)/df.st.length+(rnd()-.5)*16;lcFinish(k,a>=80?3:a>=67?2:a>=55?1:0,null,[],1)}
function lcTrainUI(note){if(!lcOn())return CA.home();PAGE='train';const p=CA.me(),s=lcS();if(!feat('drills'))return shell(`<div class="head"><h1>Training</h1><p>Training drills are switched off on the Game features page.</p></div>`);
 const dots=Array.from({length:Math.max(s.e,lcMax())},(_,i)=>`<i style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:4px;vertical-align:middle;background:${i<s.e?'var(--gold,#facc15)':'#33415588'}"></i>`).join(''),ok=s.e>0&&!p.inj;
 const cardOf=k=>{const df=CA.drills[k],gr=s.gr[k]||0,pb=s.pb[k],rt=df.st.map(st=>`${CA.rname(st)} ${p.sk[st]}`).join(' · ');
  return lcCard(df.n,`<p>${df.d}</p><p class="small">Trains: ${rt}</p><p class="small">${gr?`Best grade: <b style="color:${GRC[gr]}">${GRN[gr]}</b>`:'Not done yet'}${pb!=null?` · Best: ${df.show(pb)}`:''}</p><p class="small">Controls: ${df.keys}</p>
  <div class="row">${ok?B(`lcGo('${k}')`,'Run the drill','big')+B(`lcSim('${k}')`,'Quick sim'):''}</div>`)};
 shell(`${note?`<div class="card hot"><p>${esc(note)}</p></div>`:''}<div class="head"><h1>Training</h1><p>Practice on the ${CA.term.field} between ${CA.term.games}. You get ${lcMax()} sessions a week; a new week starts after ${CA.weekGames>1?`every ${CA.weekGames} ${CA.term.games}`:`every ${CA.term.game}`}. Bronze, Silver or Gold give XP, and the better the grade, the better the chance to raise a rating the drill trains (up to your potential).</p><p>Sessions left: ${dots} <b>${s.e}</b>${p.inj?' · <b class="l">Injured: no training</b>':''}</p></div>
 <div class="grid3">${Object.keys(CA.drills).map(cardOf).join('')}</div>`)}
// ================= the shop =================
const PERKS=[['trainer','Personal trainer','+1 training session every week.',.6],['trainer2','Elite trainer','Another +1 training session every week.',2,'trainer'],
 ['skill','Skills coach','+50% XP from the skill drills.',.8],['gym','Home gym','+50% XP from the fitness drills.',.8],['dcoach','Defensive coach','+50% XP from the defense drills.',.8],
 ['film','Film room','+20% XP from every game.',1.2],['rehab','Recovery center','Injuries heal faster.',1.5],['agent','Sports agent','Better brand offers (+15% pay) and room for a 4th deal.',.4]];
function perkBuy(k){const P0=PERKS.find(x=>x[0]==k),L=LF();if(!P0||L.perk[k]||(P0[4]&&!L.perk[P0[4]]))return lcLifeUI();if(L.cash<P0[3]*CA.pay)return lcLifeUI('Not enough money yet.');
 cash(-P0[3]*CA.pay);L.perk[k]=R.season;if(k=='trainer'||k=='trainer2')lcS().e++;CA.news(`${CA.me().n} hires a ${P0[1].toLowerCase()}.`);CA.save();lcLifeUI(`${P0[1]}: done.`)}
// ================= brand deals =================
const TIERS=[['Local',0,.15,.4,.6],['Regional',25,.6,1.2,.8],['National',50,2,4,1],['Cover star',80,5,8,1.15]];   // name, fame needed, pay low/high a season, goal size
const lcGoalN=v=>v>=100?Math.round(v/10)*10:Math.max(1,Math.round(v));
function dealVal(d){return d.gk=='w'?CA.wins():CA.stat(d.gk)}
function mkOffer(){const f=fame(),ok=TIERS.map((t,i)=>i).filter(i=>f>=TIERS[i][1]),ti=ok[Math.min(ok.length-1,Math.floor(rnd()*(ok.length+.6)))],T=TIERS[ti],L=LF(),used=new Set(L.deals.concat(L.offers).map(d=>d.b));
 const free=CA.brands.filter(b=>!used.has(b[0]));if(!free.length)return null;const br=free[rnd()*free.length|0],ag=L.perk.agent?1.15:1;
 const pay=Math.round((T[2]+rnd()*(T[3]-T[2]))*ag*CA.pay*100)/100,opts=CA.goals(CA.me()).concat([['w',CA.winGoal,`${CA.term.team} wins`]]),o=opts[rnd()*opts.length|0],sc=CA.slen()/CA.base;
 return{b:br[0],what:br[1],t:ti,pay,yrs:1+(rnd()*3|0),gk:o[0],gn:o[2],gv:lcGoalN(o[1]*T[4]*sc),bon:Math.round(pay*.5*100)/100,until:L.wk+4,trust:70}}
function dealTake(i){const L=LF(),o=L.offers[i];if(!o)return lcLifeUI();const max=L.perk.agent?4:3;if(L.deals.length>=max)return lcLifeUI(`You can have ${max} deals at once. Let one go first.`);
 L.offers.splice(i,1);o.s0=R.season;o.app=4;L.deals.push(o);const sb=Math.round(o.pay*.25*100)/100;cash(sb);L.earn+=sb;fameAdd(1+o.t);CA.news(`${CA.me().n} signs a deal with ${o.b}.`);CA.save();lcLifeUI(`Signed with ${o.b}. Signing bonus ${M$(sb)}.`)}
function dealNo(i){const L=LF();L.offers.splice(i,1);CA.save();lcLifeUI()}
function dealDrop(i){const L=LF(),d=L.deals[i];if(!d)return lcLifeUI();if(!confirm(`End your deal with ${d.b}? You lose the rest of the pay.`))return;L.deals.splice(i,1);CA.save();lcLifeUI(`You ended the ${d.b} deal.`)}
// sponsor events: every few games a sponsor wants a commercial shoot or an appearance. Doing it uses a training session.
const APPK=['commercial shoot','photo shoot','store opening','charity event','fan meet-and-greet','social media video','kids camp'];
function appDo(go){const L=LF(),a=L.app;if(!a)return lcLifeUI();const d=L.deals.find(x=>x.b==a.b);L.app=null;
 if(d){if(go){const s=lcS();if(s.e<1){L.app=a;return lcLifeUI(`You need a free training session for that. Play your next ${CA.term.game} first.`)}s.e--;d.trust=Math.min(100,d.trust+10);fameAdd(2);const v=.05*(d.t+1)*CA.pay;cash(v);L.earn+=v}
  else{d.trust-=35;if(d.trust<=0){L.deals=L.deals.filter(x=>x!==d);CA.news(`${d.b} drops ${CA.me().n} after he skipped their events.`)}}}CA.save();lcLifeUI(go?`Done. ${a.b} is happy.`:`You skipped the ${a.b} ${a.k}.`)}
// ================= storylines =================
// Each storyline is a few steps. A step asks you to choose, waits a few games, or gives you a goal for your next game(s).
// fx: fame, money, xp, sk (+1 to a rating), sess (training sessions), plus a few special ones
const lcName=()=>pick(FN)+' '+pick(LN),lcTeam=()=>R.t[1+(rnd()*(R.t.length-1)|0)].n;
const ARCS={
 rival:{n:'The rival',ok:()=>true,init(A){A.nm=lcName();A.tm=lcTeam()},
  st:{0:{t:A=>`${A.nm} of ${A.tm} says on a podcast that you are "overrated" and only play because of the hype.`,ch:[['Fire back on social media',{fame:4},'hot'],['Say nothing and let your play talk',{xp:12},'cool']]},
   hot:{t:A=>`The clip blew up. Now everyone is watching: have a big ${CA.term.game} next time out (${CA.bigTxt()}).`,goal:1,win:['You backed it up. %n has gone quiet.',{fame:7,xp:30}],lose:['You talked big and played small. The internet is not kind.',{fame:-7}]},
   cool:{t:A=>`Reporters keep asking about ${A.nm}. Answer on the ${CA.term.field}: have a big ${CA.term.game} in one of your next two (${CA.bigTxt()}).`,goal:2,win:['Your play did the talking. Even %n gave you credit.',{fame:5,xp:35}],lose:['No answer yet, but you kept your cool. Fans respect that.',{fame:1}]}}},
 agent:{n:'The super agent',ok:()=>!LF().perk.agent,init(A){A.nm='Vic '+pick(LN)},
  st:{0:{t:A=>`Super agent ${A.nm} wants to represent you. He promises much bigger brand deals, but he takes a cut and likes to make noise.`,ch:[['Sign with him (free Sports agent perk; he keeps 10% of brand money)',{agent:1},'wait'],['Keep doing it yourself',{xp:10},null]]},
   wait:{wait:4,next:'hold'},
   hold:{t:A=>`${A.nm} says you are underpaid. He wants you to sit out the next ${CA.term.game} until the ${CA.term.team} gives you a raise.`,ch:[['Sit out one game: a raise, but fans and teammates are annoyed',{hold:1,fame:-6},null],['Tell him no and fire him',{fame:2,fire:1},null]]}}},
 viral:{n:'Going viral',ok:A=>!!(A&&A.big),init(){},
  st:{0:{t:()=>`A clip of your last ${CA.term.game} is everywhere online. A clothing company wants to make "${CA.me().n}" shirts.`,ch:[[`Cash in on a shirt line (+${M$(.8*CA.pay)})`,{money:.8,fame:4},null],['Stay humble and thank your teammates',{xp:22,fame:2},null]]}}},
 charity:{n:'Hometown hero',ok:()=>LF().cash>=1*CA.pay,init(A){A.tw=['Riverbend','Oak Hollow','Millbrook','Cedar Falls','Port Allen'][rnd()*5|0]},
  st:{0:{t:A=>`Your hometown, ${A.tw}, needs a new youth ${CA.term.field}. You could start a foundation to build it (${M$(1*CA.pay)}).`,ch:[['Start the foundation (fans love it)',{money:-1,fame:10},'wait'],['Not right now',{},null]]},
   wait:{wait:3,next:'open'},open:{t:A=>`The new ${CA.term.field} in ${A.tw} opens. The kids want you there.`,ch:[['Go to the opening (uses a training session)',{sess:-1,fame:5,xp:18},null],['Send a video',{fame:1},null]]}}},
 scandal:{n:'Sponsor trouble',ok:()=>LF().deals.length>0,init(A){const d=LF().deals[rnd()*LF().deals.length|0];A.b=d.b},
  st:{0:{t:A=>`${A.b}, one of your sponsors, is in the news for a scandal. Reporters want to know if you still stand with them.`,ch:[['Drop them (lose the deal, fans approve)',{dropB:1,fame:3},null],['Stand by them (keep the money, take some heat)',{fame:-6,risk:1},null]]}}},
 comeback:{n:'The comeback',ok:()=>(CA.me()||{}).inj>=3,init(){},
  st:{0:{t:()=>`You are hurt for ${(CA.me()||{}).inj} ${CA.term.games}. The doctors give you two rehab plans.`,ch:[['Aggressive rehab: back sooner, small chance of a setback',{rehab:1},'back'],['Careful rehab: full time off, study film meanwhile (+25 XP)',{xp:25},'back']]},
   back:{waitInj:1,next:'game'},game:{t:()=>`You're back. Show everyone you are the same player: have a big ${CA.term.game} in one of your first three back (${CA.bigTxt()}).`,goal:3,win:['What a comeback! The league is talking about you again.',{fame:8,xp:35}],lose:['It takes time to get back to full speed.',{}]}}},
 mentor:{n:'The veteran',ok:()=>(CA.me()||{}).age<=24&&feat('drills'),init(A){A.nm=lcName()},
  st:{0:{t:A=>`${A.nm}, a veteran on your ${CA.term.team}, offers to work with you after practice. His challenge: get a Gold grade in any training drill within your next ${CA.weekGames>1?6:3} ${CA.term.games}.`,ch:[['Accept the challenge',{},'gold'],['Thanks, but I have my own routine',{},null]]},
   gold:{t:()=>'Get a Gold grade in any training drill (Training page).',goalDrill:CA.weekGames>1?6:3,win:['%n is impressed. He shares his secrets.',{xp:40,sk:1}],lose:['Not this time. %n says to keep at it.',{xp:5}]}}},
 contract:{n:'Contract year',ok:()=>{const p=CA.me();return p&&p.exp<=R.season&&!CA.po()},init(){},
  st:{0:{t:()=>`It's the last year of your contract. The ${CA.term.team} offers an extension now: ${CA.salTxt(Math.round(CA.me().sal*1.15*10)/10)} a year through season ${R.season+3}.`,ch:[['Sign it now (safe)',{ext:1},null],['Bet on yourself',{},'bet']]},
   bet:{t:()=>`Betting on yourself: have 3 big ${CA.term.games} before the season ends (${CA.bigTxt()}).`,goalN:3,win:[`You won your bet. Clubs are lining up, and a sponsor sends a ${M$(1.5*CA.pay)} bonus.`,{money:1.5,fame:6}],lose:['The bet did not pay off this time.',{fame:-2}]}}}};
function arcFx(A,fx){const p=CA.me(),L=LF();if(!fx)return'';const out=[];
 if(fx.fame){fameAdd(fx.fame);out.push(`fame ${fx.fame>0?'+':''}${fx.fame}`)}if(fx.money){const v=fx.money*CA.pay;cash(v);out.push(`${v>0?'+':''}${M$(v)}`)}
 if(fx.xp){CA.xp(Math.round(fx.xp*CA.xpScale));out.push(`+${Math.round(fx.xp*CA.xpScale)} XP`)}if(fx.sk&&p){const ks=Object.keys(p.sk);const got=lcBoost(ks.sort(()=>rnd()-.5).slice(0,4));if(got)out.push(got)}
 if(fx.sess){const s=lcS();s.e=Math.max(0,s.e+fx.sess)}
 if(fx.agent){L.perk.agent=R.season;L.agentCut=1;out.push('Sports agent perk')}if(fx.fire){L.agentCut=0}
 if(fx.hold&&p){p.inj=Math.max(p.inj||0,1);p.sal=Math.round(p.sal*1.3*10)/10;p.exp=Math.max(p.exp,R.season+2);CA.news(`${p.n} sits out a ${CA.term.game} in a contract dispute, then gets a raise to ${CA.salTxt(p.sal)}.`);out.push(`raise to ${CA.salTxt(p.sal)}`)}
 if(fx.ext&&p){p.sal=Math.round(p.sal*1.15*10)/10;p.exp=R.season+3;CA.news(`${p.n} signs an extension through season ${p.exp}.`);out.push('extension signed')}
 if(fx.dropB){L.deals=L.deals.filter(d=>d.b!==A.b)}if(fx.risk&&rnd()<.35){const o=L.deals.filter(d=>d.b!==A.b);if(o.length){const d=o[rnd()*o.length|0];L.deals=L.deals.filter(x=>x!==d);out.push(`${d.b} ended your deal`)}}
 if(fx.rehab&&p&&p.inj>1){p.inj=Math.ceil(p.inj/2);A.setback=rnd()<.2}return out.join(', ')}
function arcStart(id){const L=LF(),a=ARCS[id];const A={id,st:'0',w:0};a.init(A);L.arc=A;L.done.push(id);if(L.done.length>12)L.done.shift()}
const arcStep=A=>ARCS[A.id]&&ARCS[A.id].st[A.st];
function arcGo(A,next){if(next==null){LF().arc=null;return}A.st=next;const s=arcStep(A);A.w=s.wait||0;A.left=s.goal||s.goalDrill||0;A.n=0}
function arcPick(i){const L=LF(),A=L.arc;if(!A)return lcLifeUI();const s=arcStep(A);if(!s||!s.ch||!s.ch[i])return lcLifeUI();const c=s.ch[i],r=arcFx(A,c[1]);L.lastArc=`${ARCS[A.id].n}: ${c[0]}${r?' ('+r+')':''}`;arcGo(A,c[2]);CA.save();
 if(PAGE=='life')lcLifeUI();else CA.home()}
function arcEnd(A,win){const s=arcStep(A),e=win?s.win:s.lose,L=LF(),txt=e[0].replace(/%n/g,A.nm||''),r=arcFx(A,e[1]);L.lastArc=`${ARCS[A.id].n}: ${txt}${r?' ('+r+')':''}`;CA.news(`${CA.me().n}: ${txt}`);L.arc=null}
function arcGame(line,ctx){const L=LF();let A=L.arc;const big=!!line&&CA.big(line);
 if(A){const st=arcStep(A),p=CA.me();if(!st){L.arc=null;return}
  if(st.goal){if(!line)return;if(big)arcEnd(A,1);else if(--A.left<=0)arcEnd(A,0)}
  else if(st.goalN){if(big)A.n=(A.n||0)+1;if(A.n>=st.goalN)arcEnd(A,1);else if(ctx.last)arcEnd(A,0)}
  else if(st.goalDrill){if(--A.left<=0)arcEnd(A,0)}
  else if(st.wait){if(--A.w<=0)arcGo(A,st.next)}
  else if(st.waitInj){if(A.setback&&p&&p.inj==1){p.inj+=3;A.setback=0;CA.news(`${p.n} has a setback in rehab.`)}else if(p&&!p.inj)arcGo(A,st.next)}
  return}
 if(!feat('arcs')||L.wk<3||rnd()>.22/Math.sqrt(CA.weekGames))return;const ids=Object.keys(ARCS).filter(k=>!L.done.slice(-5).includes(k)&&ARCS[k].ok({big}));
 const pr=ids.includes('comeback')?['comeback']:ids.includes('contract')&&rnd()<.5?['contract']:ids.includes('viral')&&big?['viral']:ids;if(pr.length)arcStart(pr[rnd()*pr.length|0])}
function lifeAfterDrill(k,g){const L=R.car.life,A=L&&L.arc;if(!A||!feat('arcs'))return;const s=arcStep(A);if(s&&s.goalDrill&&g==3)arcEnd(A,1)}
// ================= after every game (played or simmed) =================
// line: the player's box score line for that game (or null if he did not play), won: did his team win, sim: simmed
function lcWeek(line,won,sim){if(!lcOn())return;const L=LF(),p=CA.me(),s=lcS(),po=CA.po();L.wk++;
 // a new training week
 s.g++;if(s.g>=CA.weekGames){s.g=0;s.e=lcMax()}
 if(line){const pf=CA.perf(line),w=CA.weekGames>1?.5:1;fameAdd((clamp((pf-1)*1.6,-1,3.5)*(sim?.6:1)+(won?.4:0)-(fame()>40?.35:0))*w)}
 if(feat('brands')){const cut=L.agentCut?.9:1;L.deals.forEach(d=>{if(!po){const v=Math.round(d.pay/CA.slen()*cut*1000)/1000;cash(v);L.earn+=v}d.app=(d.app||4)-1/CA.weekGames;
   if(d.app<=0&&!L.app){d.app=4+(rnd()*2|0);L.app={b:d.b,k:APPK[rnd()*APPK.length|0]}}});
  L.offers=L.offers.filter(o=>o.until>=L.wk);const ch=(.1+fame()/260)/CA.weekGames;if(L.offers.length<3&&rnd()<ch){const o=mkOffer();if(o){o.until=L.wk+4*CA.weekGames;L.offers.push(o);L.newOff=1}}
  if(L.perk.rehab&&p.inj>0&&rnd()<.5/CA.weekGames+.15)p.inj--}
 if(feat('arcs'))try{arcGame(line,{last:po||CA.lastGame()})}catch(e){console.error(e)}}
// film room: more XP from games
function lcGameXP(x){return feat('brands')&&R.car&&R.car.life&&R.car.life.perk&&R.car.life.perk.film?x*1.2:x}
// ================= the end of a season: sponsor goals (call before the season's stats are cleared) =================
function lcSeasonEnd(){if(!lcOn()||!feat('brands'))return;const L=LF(),p=CA.me(),msg=[];
 L.deals.forEach(d=>{const v=dealVal(d);if(v>=d.gv){cash(d.bon);L.earn+=d.bon;fameAdd(2);msg.push(`${d.b} goal met (${v} ${d.gn}): +${M$(d.bon)} bonus`)}else msg.push(`${d.b} goal missed (${v} of ${d.gv} ${d.gn})`);d.yrs--});
 const gone=L.deals.filter(d=>d.yrs<=0);L.deals=L.deals.filter(d=>d.yrs>0);gone.forEach(d=>msg.push(`The ${d.b} deal is over.`));
 L.season=msg;if(msg.length)CA.news(`${p.n}'s sponsors: ${msg.join('; ')}.`);const s=lcS();s.e=lcMax()+2;CA.save()}
// ================= the Fame & sponsors page =================
function lcLifeUI(note){if(!lcOn())return CA.home();PAGE='life';const L=LF(),f=fame();L.newOff=0;
 if(!feat('brands')&&!feat('arcs'))return shell(`<div class="head"><h1>Fame & sponsors</h1><p>Brand deals and storylines are switched off on the Game features page.</p></div>`);
 const max=L.perk.agent?4:3,arc=L.arc&&feat('arcs')?arcCard(L.arc):'';
 let h=`<div class="grid3"><div class="card"><h3>Money</h3><p style="font-size:30px;font-weight:800;margin:0">${M$(L.cash)}</p><p class="small">From sponsors and events (your ${CA.term.team} salary is separate). Earned from sponsors so far: ${M$(L.earn)}.</p></div>
  <div class="card"><h3>Fame</h3><p style="font-size:30px;font-weight:800;margin:0">${f} <small style="font-size:16px">${FAMEN(f)}</small></p><p class="small">Grows with big ${CA.term.games}, wins, awards and good choices. More fame brings bigger sponsors.</p></div>
  <div class="card"><h3>Sponsors</h3><p style="font-size:30px;font-weight:800;margin:0">${L.deals.length} <small style="font-size:16px">of ${max}</small></p><p class="small">${L.offers.length} offer${L.offers.length==1?'':'s'} waiting.</p></div></div>`+arc;
 if(feat('brands')){
  if(L.app)h+=lcCard('Sponsor event',`<p>${esc(L.app.b)} wants you for a ${L.app.k}.</p><div class="row">${B('appDo(1)','Do it (uses a training session)','big')}${B('appDo(0)','Skip it (they won\'t like it)')}</div>`,'hot');
  h+=lcCard(`Your deals (${L.deals.length} of ${max})`,L.deals.length?`<table class="t"><tr><th>Brand</th><th>Pay</th><th>Season goal</th><th></th></tr>${L.deals.map((d,i)=>`<tr><td><b>${esc(d.b)}</b><br><span class="small">${TIERS[d.t][0]} · ${d.yrs} season${d.yrs==1?'':'s'} left${d.trust<50?' · <span class="l">unhappy</span>':''}</span></td><td>${M$(d.pay)}/season</td><td class="small">${d.gv} ${d.gn}: <b>${dealVal(d)}</b> so far<br>bonus ${M$(d.bon)}</td><td>${B(`dealDrop(${i})`,'End','xs')}</td></tr>`).join('')}</table>`:'<p>No sponsors yet. Offers come in as you get more famous.</p>');
  h+=lcCard('Offers',L.offers.length?L.offers.map((o,i)=>`<div style="padding:8px 0;border-bottom:1px solid #ffffff14"><p><b>${esc(o.b)}</b> <span class="small">(${o.what}, ${TIERS[o.t][0].toLowerCase()})</span><br>${M$(o.pay)} a season for ${o.yrs} season${o.yrs==1?'':'s'}, plus ${M$(o.bon)} if you get ${o.gv} ${o.gn} in a season. They will want you at an event every few weeks.</p><div class="row">${B(`dealTake(${i})`,'Sign','big')}${B(`dealNo(${i})`,'No thanks')}</div></div>`).join('')+`<p class="small">Offers go away after a few weeks.</p>`:`<p>No offers right now. Play well, win and keep your fame up.</p>`);
  h+=lcCard('Spend your money',`<p class="small">Each is a one-time purchase and lasts your whole career.</p><table class="t">${PERKS.map(k=>{const own=L.perk[k[0]],need=k[4]&&!L.perk[k[4]],c=k[3]*CA.pay;return`<tr><td><b>${k[1]}</b><br><span class="small">${k[2]}</span></td><td>${M$(c)}</td><td>${own?'<b class="w">Owned</b>':need?'<span class="small">Needs a personal trainer first</span>':B(`perkBuy('${k[0]}')`,'Buy',L.cash>=c?'':'off')}</td></tr>`}).join('')}</table>`)}
 if(L.season&&L.season.length)h+=lcCard('Last season\'s sponsor goals',L.season.map(m=>`<p class="small">${esc(m)}</p>`).join(''));
 if(L.lastArc)h+=lcCard('Latest story',`<p>${esc(L.lastArc)}</p>`);
 shell(`${note?`<div class="card hot"><p>${esc(note)}</p></div>`:''}<div class="head"><h1>Fame & sponsors</h1><p>Sponsors, money and the stories around your career.</p></div>${h}`)}
function arcCard(A){const a=ARCS[A.id],s=arcStep(A);if(!s)return'';let b='';
 if(s.ch)b=`<p>${esc(s.t(A))}</p><div class="row">${s.ch.map((c,i)=>B(`arcPick(${i})`,esc(c[0]),i?'':'big')).join('')}</div>`;
 else if(s.goal||s.goalN||s.goalDrill)b=`<p>${esc(s.t(A))}</p><p class="small">${s.goalN?`${A.n||0} of ${s.goalN} so far`:`${A.left} ${CA.term.game}${A.left==1?'':'s'} left`}</p>`;
 else b=`<p>To be continued...</p>`;return lcCard(`Storyline: ${a.n}`,b,'hot')}
// ================= the career home page and the menu =================
{const _ch=careerHome;careerHome=function(...a){const r=_ch.apply(this,a);try{if(!lcOn()||(G&&G.live))return r;const m=$('mainpg');if(!m)return r;const p=CA.me();let h='';
 if(feat('drills')){const s=lcS(),l=s.last&&CA.drills[s.last.k]?`<p class="small">Last: ${CA.drills[s.last.k].n}, <b style="color:${GRC[s.last.g]}">${GRN[s.last.g]}</b> (+${s.last.xp} XP${s.last.got?', '+s.last.got:''})</p>`:'';
  h+=lcCard(`Training · ${s.e} session${s.e==1?'':'s'} left`,`${p.inj?'<p class="l">You are injured. No training until you are healthy.</p>':`<p>Run drills on the ${CA.term.field} to earn XP and raise your ratings.</p>`}${l}<div class="row">${B('lcTrainUI()','Go to training','big')}</div>`)}
 if(feat('brands')||feat('arcs')){const L=LF(),f=fame(),n=(feat('brands')?L.offers.length+(L.app?1:0):0),A=L.arc&&feat('arcs')?L.arc:null,s=A&&arcStep(A);
  if(A&&s&&s.ch)h=arcCard(A)+h;
  h+=lcCard('Fame & sponsors',`<p><b>${M$(L.cash)}</b> money · fame <b>${f}</b> (${FAMEN(f)}) · ${L.deals.length} sponsor${L.deals.length==1?'':'s'}</p>${n?`<p class="w">${n} thing${n==1?'':'s'} waiting for you (offers or a sponsor event)</p>`:''}${L.lastArc?`<p class="small">${esc(L.lastArc)}</p>`:''}<div class="row">${B('lcLifeUI()','Fame & sponsors')}</div>`)}
 if(!h)return r;const g=m.querySelector('.grid3');const wrap=`<div class="cols">${h}</div>`;if(g)g.insertAdjacentHTML('beforebegin',wrap);else m.insertAdjacentHTML('beforeend',wrap)}catch(e){console.error(e)}return r}}
(()=>{const add=[['train','Training','lcTrainUI()'],['life','Fame & sponsors','lcLifeUI()']];add.reverse().forEach(n=>{if(!NAV.some(x=>x[0]==n[0]))NAV.splice(1,0,n)});
 if(typeof NAVC!='undefined')['train','life'].forEach(k=>{if(!NAVC.includes(k))NAVC.splice(1,0,k)})})();
{const _ok=navOK;navOK=function(k){if(k=='train')return lcOn()&&feat('drills');if(k=='life')return lcOn()&&(feat('brands')||feat('arcs'));return _ok(k)}}
