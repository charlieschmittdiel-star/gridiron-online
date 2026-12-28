'use strict';
// The Neighborhood in Hardwood Lab (basketball) and Pitch Lab (soccer): the same town as the football career (shops,
// cars, street pickup games, the speedway, traffic, events), using your career money.
// The town itself is the football game's Neighborhood running in its own page (town/index.html), opened in a frame on
// top of the game: this file sends it your career and takes back every change (money, fame, XP, training sessions,
// perks bought in the shops, news). Your Neighborhood save lives in your career save (R.car.hood).
// Like football, it also:
//  - pays a weekly take-home slice of your salary (10%, spread over the season) after every game, into your money,
//  - bills car upkeep and insurance after every game, and your ride adds a little fame,
//  - pays you what your businesses made after every game,
//  - makes your game-day gear and your pregame meal count in your real games (never in drills), +3 at most per rating.
// Shared by hoops/ and soccer/. Load it after ../labcar.js. It wraps lcWeek, careerHome, navOK, hStep and hSave and
// leaves the originals alone.
{const add=[['Career','town','Neighborhood','Between games, walk and drive around a town: shops, food, a gym, a car dealer, street pickup games, a speedway and more, using your career money. You also get a weekly take-home slice of your salary.'],
 ['Career','twCars','Neighborhood: cars','Buy cars and drive them around the Neighborhood. Cars cost upkeep after each game and driving uses gas.'],
 ['Career','twDmg','Neighborhood: car damage','Crashes dent your car; fix it at the body shop. Insurance pays out if an insured car is destroyed.'],
 ['Career','twStreet','Neighborhood: pickup games','Street basketball, soccer and football in the park for money and fame.'],
 ['Career','twTraffic','Neighborhood: traffic','Other cars on the streets.'],['Career','twDrift','Neighborhood: drifting','Hold Space and steer at speed to slide your car.'],
 ['Career','twRace','Neighborhood: speedway','Race your car at the Lakeside Speedway for prize money.'],['Career','twTow','Neighborhood: tow truck','A tow truck hauls away wrecks and brings broken-down cars to the body shop.'],
 ['Career','twHouse','Neighborhood: walk-in house','Go inside your house, walk around and design it: furniture, paint and floors.'],['Career','twProp','Neighborhood: property','Buy better houses and businesses. Businesses pay you after every game.'],
 ['Career','twCops','Neighborhood: police','Patrol cars pull you over for speeding (or a hard crash in front of them) and fine you. Needs traffic.'],
 ['Career','twFast','Neighborhood: speeding fame','Speeding around town earns you fame. Crashing costs you some.'],
 ['Career','twEv','Neighborhood: events','Random things happen around town: fans, a lost dog, deliveries, a footrace...'],
 ['Career','twMaps','Neighborhood: every city its own map','Your team\'s city gets its own streets, water, skyline and landmarks, and so does everybody else\'s. Off: Gridiron City for everyone.'],
 ['Career','twAway','Neighborhood: away games','When your next game is on the road, the Neighborhood is the other team\'s city. Off: you stay home.'],
 ['Career','twHeli','Neighborhood: helicopters','Rent or buy a helicopter at a helipad, land on rooftops, or take the skyline tour.'],
 ['Career','twGolf','Neighborhood: golf','A golf club in every city: 18 holes, carts, a driving range and weekly tournaments.'],
 ['Career','twBox','Neighborhood: boxing','A boxing gym in every city: train, spar and climb twelve fighters to the world title, in first or third person.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c)['town','twCars','twDmg','twStreet','twTraffic','twDrift','twRace','twTow','twCops','twFast','twEv','twHouse','twProp','twMaps','twAway','twHeli','twGolf','twBox'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const TL={take:.10,fr:null,ok:0,B:null};
const tlOn=()=>typeof lcOn=='function'&&lcOn()&&feat('town');
function TLH(){const C=R.car;if(!C.hood||typeof C.hood!='object')C.hood={};const h=C.hood;if(!Array.isArray(h.log))h.log=[];h.wk=h.wk||0;return h}
const tlC=v=>Math.round(v*1000)/1000;                // (the basketball and soccer careers count money in $1K steps)
const tlPayWk=()=>{const p=CA.me();return p?tlC(p.sal*TL.take/CA.slen()):0};
const tlWk=()=>CA.po()?'Playoffs':`${CA.term.game[0].toUpperCase()}${CA.term.game.slice(1)} ${(R.day||0)+1}`;
function tlPush(t,v){const h=TLH();h.log.unshift({s:R.season,w:tlWk(),t,v:tlC(v),b:tlC(LF().cash)});if(h.log.length>80)h.log.length=80}
function tlSync(){const h=TLH(),m=LF().cash;if(h.bal==null){h.bal=m;return}const d=tlC(m-h.bal);if(Math.abs(d)>=.005)tlPush('Sponsors, events and stories',d);h.bal=m}
function tlPay(t,v){tlSync();cash(v);TLH().bal=LF().cash;tlPush(t,v)}
// ---------- after every game (played or simmed) ----------
{const _w=lcWeek;lcWeek=function(...a){const r=_w.apply(this,a);try{if(!tlOn())return r;const h=TLH();h.wk++;tlSync();
  if(!CA.po()&&!R.stage){const v=tlPayWk();if(v>0)tlPay('Paycheck (take-home)',v)}
  if(h.meal)h.meal=null;
  if(feat('twCars')&&h.upk>0){h.due=(+h.due||0)+h.upk;const bill=Math.floor(h.due*100+1e-6)/100;if(bill>=.01){tlPay(`Car upkeep`,-bill);h.due=Math.max(0,h.due-bill)}}
  if(feat('twCars')&&feat('twDmg')&&h.insG>0){h.insDue=(+h.insDue||0)+h.insG;const bill=Math.floor(h.insDue*100+1e-6)/100;if(bill>=.01){tlPay(`Car insurance`,-bill);h.insDue=Math.max(0,h.insDue-bill)}}
  // your businesses (../property.js): h.pr.g has what each makes in an average game, before fame
  if(feat('twProp')&&h.pr&&h.pr.g){const s=h.pr,ids=Object.keys(s.g);if(ids.length){let sum=0;ids.forEach(id=>{const v=(+s.g[id].g||0)*(1+.3*fame()/100)*(.65+.7*Math.random());if(s.own&&s.own[id])s.own[id].e=(+s.own[id].e||0)+v;sum+=v});
   s.due=(+s.due||0)+sum;s.last={wk:h.wk,v:sum};const v=Math.floor(s.due*1000+1e-6)/1000;if(v>=.001){tlPay(ids.length==1?`Business: ${s.g[ids[0]].n}`:`Your ${ids.length} businesses`,v);s.due=Math.max(0,s.due-v)}}}
  if(feat('twCars')&&h.rideF)fameAdd(h.rideF)}catch(e){console.error(e)}return r}}
// ---------- game-day gear and the pregame meal, in real games only ----------
function tlBoostP(){if(!tlOn()||!G||!G.live||G.drill||G.tut||G.auto||G.viewer||G.prac||G.chal)return null;const h=R.car.hood;if(!h)return null;const b={},add=o=>{if(o&&typeof o=='object')for(const k in o)b[k]=Math.min(3,(b[k]||0)+(+o[k]||0))};
 add(h.boost);if(h.meal)add(h.mealB);if(!Object.keys(b).length)return null;const p=CA.me();return p&&p.sk?{p,b}:null}
function tlOff(){const B=TL.B;if(!B)return;for(const k in B.d)B.p.sk[k]-=B.d[k];TL.B=null}
{const _st=hStep;hStep=function(...a){const q=tlBoostP();if(!q||TL.B)return _st.apply(this,a);const d={};for(const k in q.b){const s=q.p.sk[k];if(typeof s!='number')continue;const n=Math.min(99,s+q.b[k]);d[k]=n-s;q.p.sk[k]=n}TL.B={p:q.p,d};
  try{return _st.apply(this,a)}finally{tlOff()}}}
// (a save in the middle of a step never keeps the boosts)
{const _hs=hSave;hSave=function(...a){const B=TL.B;if(!B)return _hs.apply(this,a);for(const k in B.d)B.p.sk[k]-=B.d[k];try{return _hs.apply(this,a)}finally{for(const k in B.d)B.p.sk[k]+=B.d[k]}}}
// ---------- opening the town ----------
function tlInit(){const p=CA.me(),L=LF(),T=R.t[0],sk=p.sk||{},avg=(...k)=>Math.round(k.reduce((s,x)=>s+(sk[x]||50),0)/k.length),hoops=CA.sport=='hoops';
 const csk=hoops?{spd:sk.spd||60,str:sk.str||60,awr:avg('vis','hiq','pd'),skl:avg('han','mid','lay','thr')}:{spd:sk.spd||60,str:sk.str||60,awr:avg('vis','pos','mrk'),skl:avg('dri','ctl','fin','shp')};
 const col=(T.col||['#2563eb','#1e3a8a']).slice();while(col.length<3)col.push('#ffffff');
 return{town:1,t:'init',sport:CA.sport,cur:CA.cur,money:L.cash,fame:fame(),hood:JSON.parse(JSON.stringify(TLH())),p:{id:p.id,n:p.n,sal:p.sal,inj:p.inj||0,pos:p.pos,g:p.pos,sk:csk,fsk:Object.assign({},sk),ht:p.ht||0,hd:typeof hdOf=='function'?hdOf(p):(p.ft||p.hd||'R')},
  team:T.n,col,season:R.season,stage:!!R.stage,po:CA.po(),wk:R.day||0,slen:CA.slen(),iq:typeof IQ=='function'?IQ(1):.7,life:{perk:L.perk,deals:L.deals,offers:L.offers},perks:PERKS,
  rnames:typeof HN!='undefined'?HN:typeof SN!='undefined'?SN:{},ui3:!!(document.body&&document.body.classList.contains('ui3')),title:`${CA.sport=='hoops'?'Hardwood':'Pitch'} Lab · Neighborhood`,
  feat:{hood:1,shops:1,cars:feat('twCars')?1:0,carDmg:feat('twDmg')?1:0,street:feat('twStreet')?1:0,traffic:feat('twTraffic')?1:0,drift:feat('twDrift')?1:0,race:feat('twRace')?1:0,tow:feat('twTow')?1:0,police:feat('twCops')?1:0,speedfame:feat('twFast')?1:0,hoodEv:feat('twEv')?1:0,hoodHouse:feat('twHouse')?1:0,hoodProp:feat('twProp')?1:0,cityMaps:feat('twMaps')?1:0,awayTrip:feat('twAway')?1:0,helis:feat('twHeli')?1:0,golf:feat('twGolf')?1:0,boxing:feat('twBox')?1:0},...tlNext()}}
// your next game: who, and whose city it's in (cityplan.js makes the map from it)
function tlGame(){if(R.stage)return null;try{if(CA.sport=='soccer'&&feat('cup')&&R.cup&&R.cup.pend&&cupDue()){const t=cupMine();if(t)return[t[0]===0?t[1]:t[0],t[0]===0,1]}
  if(R.po){const s=typeof poUserSeries=='function'?poUserSeries():null;if(!s||R.po.champ!=null)return null;const h=(s.w[0]+s.w[1])%2==0?s.a:s.b;return[s.a===0?s.b:s.a,h===0]}
  const g=nextGame();return g?[g[0]===0?g[1]:g[0],g[0]===0]:null}catch(e){console.error(e);return null}}
function tlNext(){const g=tlGame(),p=CA.me();if(!g)return{nonext:'No game right now. The gate is locked.'};if(p&&(p.inj||p.ban>0))return{nonext:p.inj?`You're hurt. The trainer won't let you through.`:'You\'re suspended. The guard shakes their head.'};return{next:`Next: ${g[1]?'against':'at'} ${CA.sport=='hoops'?'the ':''}${R.t[g[0]].n}.`}}
function tlCity(){if(!feat('twMaps'))return'';const g=tlGame(),own=R.t[0],o=g&&R.t[g[0]],aw=!!(g&&!g[1]&&feat('twAway')),q={city:aw?o.n:own.n,away:aw?1:0,own:own.n,opp:o?o.n:'',col:((aw?o:own).col||[]).slice(0,3).join(',')};return Object.keys(q).map(k=>`&${k}=${encodeURIComponent(q[k])}`).join('')}
function tlApply(m){const L=LF();if(typeof m.money=='number'&&isFinite(m.money))L.cash=Math.round(m.money*1000)/1000;if(typeof m.fame=='number'&&isFinite(m.fame))R.car.fans=clamp(m.fame,0,100);
 if(m.hood&&typeof m.hood=='object')R.car.hood=m.hood;if(m.xp>0)CA.xp(Math.round(m.xp));if(m.sess>0)lcS().e+=m.sess;
 if(m.perk&&typeof m.perk=='object')Object.keys(m.perk).forEach(k=>{if(PERKS.some(x=>x[0]==k)&&!L.perk[k])L.perk[k]=m.perk[k]});
 (m.news||[]).forEach(t=>CA.news(String(t)));CA.save()}
function townOpen(){if(!tlOn()||$('townov'))return;try{closeModal()}catch(e){}TLH();tlSync();
 const ov=document.createElement('div');ov.id='townov';ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#2d5a27';
 const fr=document.createElement('iframe');fr.src=`../town/index.html?sport=${CA.sport}${tlCity()}`;fr.title='Neighborhood';fr.style.cssText='border:0;width:100%;height:100%;display:block';
 ov.appendChild(fr);document.body.appendChild(ov);TL.fr=fr;TL.ok=0;fr.addEventListener('load',()=>{try{fr.contentWindow.focus()}catch(e){}})}
function townClose(to){const ov=$('townov');if(ov)ov.remove();TL.fr=null;TL.ok=0;if(to=='play'){const g=tlGame();if(g)return g[2]?cupPlay():playGame()}if(to=='life'&&typeof lcLifeUI=='function')lcLifeUI();else CA.home()}
addEventListener('message',e=>{const fr=TL.fr,m=e.data;if(!fr||!m||!m.town||e.source!==fr.contentWindow)return;
 try{if(m.t=='ready'){TL.ok=1;fr.contentWindow.postMessage(tlInit(),'*');return}if(m.t=='save'||m.t=='close')tlApply(m);if(m.t=='close')townClose(m.to)}catch(x){console.error(x)}});
// ---------- the career home page and the menu ----------
{const _ch=careerHome;careerHome=function(...a){const r=_ch.apply(this,a);try{if(!tlOn()||(G&&G.live))return r;const m=$('mainpg');if(!m)return r;const h=TLH(),l=h.log[0];
 const g=feat('twMaps')&&feat('twAway')&&tlGame(),aw=g&&!g[1];
 const html=lcCard('Neighborhood',`<p>${aw?`Your next ${CA.term.game} is away at ${CA.sport=='hoops'?'the ':''}<b>${esc(R.t[g[0]].n)}</b>, so you're in their city: the team hotel, their streets and their landmarks.`:'Walk and drive around town: shops, food, the gym, cars, pickup games and the speedway.'}</p><p><b>${M$(LF().cash)}</b> money · paycheck <b>${M$(tlPayWk())}</b> a ${CA.term.game}${h.rideN&&feat('twCars')?` · your ride: <b>${esc(h.rideN)}</b>`:''}</p>${l?`<p class="small">Last: ${esc(l.t)} ${l.v>0?'+':''}${M$(l.v)}</p>`:''}<div class="row">${B('townOpen()','Go to the Neighborhood','big')}</div>`);
 const cols=m.querySelector('.cols');if(cols)cols.insertAdjacentHTML('beforeend',html);else{const g=m.querySelector('.grid3');if(g)g.insertAdjacentHTML('beforebegin',`<div class="cols">${html}</div>`);else m.insertAdjacentHTML('beforeend',html)}}catch(e){console.error(e)}return r}}
(()=>{const n=['town','Neighborhood','townOpen()'];if(!NAV.some(x=>x[0]=='town')){const i=NAV.findIndex(x=>x[0]=='life');NAV.splice(i<0?1:i+1,0,n)}
 if(typeof NAVC!='undefined'&&!NAVC.includes('town')){const i=NAVC.indexOf('life');NAVC.splice(i<0?1:i+1,0,'town')}})();
{const _ok=navOK;navOK=function(k,...a){if(k=='town')return tlOn();return _ok.call(this,k,...a)}}
