'use strict';
// The sport-specific parts of the Neighborhood in Hardwood Lab and Pitch Lab, and starting it up. Runs after all the
// Neighborhood files (see t-shim.js). Game-day gear and meals boost basketball or soccer ratings here; the game
// itself applies the boosts during your real games (../townlink.js), and pays your paycheck and car bills after each
// game.
const TP={hoops:{
  gear:{sh1:['feet','Court shoes',.06,{spd:1,acc:1}],sh2:['feet','Signature shoes',.6,{spd:2,vert:1}],wb1:['hands','Wristbands',.04,{han:1,stl:1}],wb2:['hands','Grip tape gloves',.07,{han:2}],
   sl1:['arm','Shooting sleeve',.08,{thr:1,mid:1}],sl2:['arm','Compression sleeve',.05,{lay:1,str:1}],hb1:['head','Headband',.05,{ft:2,thr:1}],hb2:['head','Sport goggles',.45,{vis:1,pas:1,mid:1}],
   bd1:['body','Compression shirt',.04,{sta:2}],bd2:['body','Pro knee pads',.55,{pd:1,id:1,drb:1}]},
  slots:{feet:'Shoes',hands:'Hands',arm:'Arm sleeve',head:'Head',body:'Body'},ic:'🏀',sports:'Pro Shop Hoops',
  perkAt:{gym:['trainer','trainer2','gym','rehab'],sports:['skill','dcoach','film'],agency:['agent']}},
 soccer:{
  gear:{bt1:['feet','Speed boots',.06,{spd:1,acc:1}],bt2:['feet','Pro boots',.6,{fin:2,ctl:1}],gl1:['hands','Keeper gloves',.07,{han:2,div:1}],
   cp1:['arm','Captain\'s armband',.05,{vis:1,mrk:1}],cp2:['arm','Compression sleeve',.05,{str:1,sta:1}],hb1:['head','Headband',.05,{hd:2}],hb2:['head','Training cap',.3,{lng:1,shp:1}],
   bd1:['body','Shin pads',.04,{tkl:1,str:1}],bd2:['body','GPS vest',.5,{sta:2,agi:1}]},
  slots:{feet:'Boots',hands:'Gloves',arm:'Arm',head:'Head',body:'Body'},ic:'⚽',sports:'Pro Shop Football',
  perkAt:{gym:['trainer','trainer2','gym','rehab'],sports:['skill','dcoach','film'],agency:['agent']}}};
const TPS=TP[TOWN.sport]||TP.hoops;
// game-day gear and meals with this sport's ratings
Object.keys(HD_GEAR).forEach(k=>delete HD_GEAR[k]);Object.assign(HD_GEAR,TPS.gear);
Object.keys(HD_SLOTG).forEach(k=>delete HD_SLOTG[k]);Object.assign(HD_SLOTG,TPS.slots);
{const swap=b=>{const o={};for(const k in b)o[k=='pow'?'str':k]=b[k];return o};Object.keys(HD_MEAL).forEach(k=>{HD_MEAL[k][2]=swap(HD_MEAL[k][2])});
 if(HD_MEAL.pan)HD_MEAL.pan[3]='Carbs for the fourth quarter.'.replace('fourth quarter',TOWN.sport=='soccer'?'second half':'fourth quarter')}
Object.keys(HD_PERKAT).forEach(k=>delete HD_PERKAT[k]);Object.assign(HD_PERKAT,TPS.perkAt);
{const b=HDBLD.find(x=>x.k=='sports');if(b){b.ic=TPS.ic;b.n=TPS.sports}}
// pickup football in this town is the top-down mini game (smini2.js); basketball and soccer as in football's town
SG.fb.fmt='3 on 3, top-down, attacking the same end zone. Four possessions each, touchdowns only, four downs to score. Their rusher counts to 3.';
SGKEYS.fb='On offense you are the QB: 1 or 2 throws to that receiver (E to the open one), or run with WASD past the line. On defense you cover a receiver: E dives at the ball or the carrier. Esc quits.';
{const _go=hdStreetGo;hdStreetGo=function(s,i,...a){if(s!='fb')return _go.call(this,s,i,...a);const c=sgCrew(s,i),h=HDS(),r=sgRec(s,i),p=meRow();
  if(!sgOn()||!HD||r.w===h.wk||fame()<c.fame||(p&&p.inj))return HD&&hdStreet(SG[s].zone);SGNOW=c;hdPanClose();smStart('fb',c)}}
// ---------- what the game needs to know after any change ----------
function townPre(){const h=R.hood;if(!h)return;
 // this town's prices for the things billed after each game, and the boosts for your next real game
 let upk=0,ins=0;const cars=h.cars||{};if(feat('cars'))Object.keys(cars).forEach(id=>{const K=HD_CAR[id];if(!K)return;upk+=K.p*HD_UPK;if(feat('carDmg')&&h.ins&&h.ins[id])ins+=K.p*HD_INS});
 h.upk=upk;h.insG=ins;const K=typeof hdRide=='function'?hdRide():null;h.rideF=K&&K.fame?K.fame:0;h.rideN=K?K.n:'';
 const s={};if(feat('shops'))Object.keys(h.eq||{}).forEach(sl=>{const g=HD_GEAR[h.eq[sl]];if(g&&h.own&&h.own[h.eq[sl]])for(const k in g[3])s[k]=Math.min(3,(s[k]||0)+g[3][k])});h.boost=s;
 h.mealB=h.meal&&HD_MEAL[h.meal]?HD_MEAL[h.meal][2]:null;h.mealN=h.meal&&HD_MEAL[h.meal]?HD_MEAL[h.meal][0]:'';h.payWk=hdPayWk();
 if(typeof prPre=='function')prPre(h)}
// ---------- start ----------
function townInit(m){HD_CUR=m.cur||'$';DSN=m.rnames||{};PERKS.length=0;(m.perks||[]).forEach(p=>PERKS.push(p));
 R={mode:'career',me:m.p.id,pl:[m.p],pos:m.p.pos,money:m.money,fans:m.fame,hood:m.hood||{},season:m.season,stage:m.stage?1:0,slen:m.slen,col:m.col,iq:m.iq,
  lg:{po:!!m.po,wk:m.wk||0,t:[{n:m.team,col:m.col}]},life:{perk:Object.assign({},m.life&&m.life.perk),deals:(m.life&&m.life.deals)||[],offers:(m.life&&m.life.offers)||[]},trn:{e:0},xp:0,news:[]};
 const w=$('twwait');if(w)w.remove();if(m.ui3)document.body.classList.add('ui3');document.title=m.title||'Neighborhood';
 hoodUI();setTimeout(()=>{try{window.focus()}catch(e){}},50)}
addEventListener('pointerdown',()=>{try{window.focus()}catch(e){}});
try{parent.postMessage({town:1,t:'ready'},'*')}catch(e){}
