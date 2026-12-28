'use strict';
// Sounds for every button, tab, switch, slider, text box and pop-up, in all three games and the Neighborhood.
//
// Buttons that do the same kind of thing always make the same sound. The kinds ("families") are:
//   nav     another page from the side menu        go      the big one: play the game, start, tip off
//   ok      save, continue, confirm                back    close, cancel, no thanks, leave
//   on/off  switches and check boxes               pick    choose one of several (tabs, teams, difficulty)
//   open    look at a player, team or box score    travel  off to another game or the Neighborhood
//   deal    sign, trade, hire, draft               money   buy and spend            coins   sell and collect
//   train   upgrade, unlock, train                 sim     sim and advance          shuffle auto-set, random
//   undo    take it back                           danger  delete, release, reset   nope    you can't do that
//   up/down move something up or down a list       tape    replays and highlights
// How a button is sorted: first by the function it runs (UIS_FN), then by what it says (UIS_TXT), then by where it is.
// A new button needs nothing: it falls into a family by its words. To force one, put data-snd="family" on it, or add
// its function to UIS_FN.
// Every press also gets a soft "thock" on the way down, so a click feels like a real key: down, then the answer.
// If the click turns out not to work ("Not enough money yet."), the family sound is swapped for the "nope" knock.
// Switches: "Button and menu sounds" (uisnd). Sliders: Settings, the pause menu, and the speaker in the side menu.
{const F=typeof HFEATS!='undefined'?HFEATS:typeof FEATS!='undefined'?FEATS:null;
 if(F){const add=[['Presentation','uisnd','Button and menu sounds','Every button, switch, slider and pop-up makes a sound, and buttons that do the same thing sound the same. Needs Sound on.'],
   ['Presentation','gsnd','More game sounds','Many more sounds while you play: moves, footsteps, the ball, big moments. Needs Sound on.'],
   ['Presentation','townsnd','Neighborhood sounds','Footsteps, engines, doors, shops, sirens, weather and birds around town. Needs Sound on.']];
  add.forEach(a=>{if(F.some(f=>f[1]==a[1]))return;const i=F.findIndex(f=>f[1]=='sound2'),j=i<0?F.findIndex(f=>f[1]=='sound'):i;F.splice(j<0?F.length:j+1,0,a)});
  try{const c=FCATS.find(x=>x[0]=='tv');if(c)['uisnd','gsnd','townsnd'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}}}
const UIS=(()=>{
 const FN={},set=(fam,list)=>list.split(/\s+/).forEach(f=>{if(f)FN[f]=fam});
 set('go','startGame playGame playNext mStartPlay newLeagueGo careerStart collegeGo c3Start cupPlay glbStart onfStart lcGo trGo drill pracGo chStart tutStart tutGo hdStreetGo mcStart careerGo rcStart hdGymGo');
 set('travel','hoodUI townOpen olGo hoopHref socHref hoodClose onfPlayQuit exitGo hsGo hsOut');
 set('sim','simGame simGameUI simDaysUI simRest simlGame simlSeason ssGo simSeriesUI poDayUI poAllUI faDay cpuDraftUntilUser draftRun cupSimMine lcSim trSim careerOffseason careerOff windowDay simToSub faEnd faFinish autoDraft');
 set('deal','signFA faPick resign draftPick makePick doTrade tradeDo offerYes negOffer dealTake hire hireC hireStaff takeJob mcPick mcTake carSign buyUI renewDone holdPay onfT3Go acadPromote endHold recAct offerDo offerAns careerToPros');
 set('money','hdBuyCar hdBuyGear hdBuyWear hdBuyMeal hdPerkBuy hdFans perkBuy prBuy prUp stadUp acadUp buyUpg finTix finBud hdUpgGo staffUp');
 set('coins','hdSell hsSellIt sellUI prSell prCollect');
 set('train','trn pupDo upgrade carUp dsCarUp dsTrain lsBuy ssBuy pupXF pxfUnlock xfUnlock xfTake cmBuyLvl campGo trainGo scoutTrip scoutP');
 set('danger','rel relUI releaseUI toFA acadRelease dealDrop hlDel mlRemove slotDel slotRemove lsDel olRemove onfDel onfKick peDel pdDel sxDel resetUI retireUI retireGo stQuit crQuit exitAsk lvAsk lvGo');
 set('back','closeModal hdPanClose closeLobby hdQuit sdQuit tutQuit tutEnd tptNo tnrNo offerNo dealNo pp$cancel subClose lcTrainUI mcBack mcStay rcMenu ppBack');
 set('shuffle','rotAuto pdAll mcReroll onfRand kbPreset featAll');
 set('undo','undoSim undoGo peUndo pdUndo sxUndo rmkReset unkeep cusReset ltSet');
 set('tape','playHL hlWatch hlPlay recapUI pePrev pdPrev startReplay rpStart onfWatch');
 set('ok','peSave pdSave sxSave fdSave teamSave exportSave peDone pdDone sxDone cusDone resignDone leaveDone winFinish tutSkip useCoach shareCard onfCopy onfChatGo onfSend onfJoinGo tutStep slotGo rcPause doneGame tipOK peNew pdNew sxNew');
 set('pick','depthUI newsUI');set('open','tradeFix cusUI fdUI svSpace pp playerUI teamUI boxUI liveBox pick2 scoutUI acadView ovUI coachUI edRatings shotChartsHTML pbpHTML keysHTML shotMapSVG');
 set('pick','fcPick optSet hdWear hdEquip hdRideSet peRoute peTr peType peTag pdJob pdTag pdFm deStunt deSpy sxJob sxKT edRoute edTag cusSet cusMode cmSet subPick subDo pickP trPk trTog tmPick halfPick giveTalk hsTab hsTake rcTrack ccSetPI pxfSet pressAns evAns xfPick peOpen pdOpen sxOpen');
 set('coin','coin');set('callit','mToss tptYes tnrYes callTO');set('whoosh','peFlip pdFlip sxFlip hsTurn');set('drop','hsStore edAdd');set('map','prMark');
 set('eat','hdBuyMeal');set('pour','hdFill');set('wrench','hdFix');set('lift','hdGymSess');set('spray','hsPaint');
 const TXT=[['undo',/^(\W*undo|put (it|every key) back|restore|reset to)/i],
  ['danger',/^(delete|release|retire|reset|start (it )?over|remove|clear|end\b|give their team)/i],
  ['go',/^\W*(play\b(?! ?book)|start\b|kick ?off\b(?! )|let.?s (play|go)|tip ?off|run (it|the drill)|rematch|go to camp|try again|shoot\b|continue the offseason)/i],
  ['sim',/^\W*((quick )?sim\b|advance|next (day|week)|go to my next pick|skip to)/i],
  ['back',/^\W*(close|back\b|cancel|leave|quit|exit|no\b|not now|skip|decline|turn (it |them )?down|let it run|keep going|wait, not yet|never ?mind|drive on|keep the)/i],
  ['deal',/^\W*(sign\b|re-?sign|make the|propose|accept|hire|draft\b|take (over|the job)|pay him|promote|offer\b|counter)/i],
  ['money',/^\W*(buy\b|renovate|build\b|add \d)/i],['coins',/^\W*(sell\b|collect)/i],
  ['train',/^\W*(upgrade|train\b|unlock|level \d|work out|\+\d)/i],
  ['shuffle',/^\W*(auto|random|shuffle|pick the best|recommended|classic layout|all on|all off)/i],
  ['tape',/^\W*(watch|instant replay|replay|preview|highlights?$)/i],
  ['open',/^\W*(storage space|trade for|look (at|up)|view|see|details|more\b)/i],
  ['up',/^[▲＋+↑]$/],['down',/^[▼−\-↓]$/],
  ['ok',/^\W*(save|apply|use it|ok\b|okay|got it|continue|confirm|yes\b|send|copy|done\b|set\b|submit|join|create|open\b|resume|agree|export|import|download|unlock|enter)/i]];
 const words=el=>{let t=el.dataset&&el.dataset.sndt;if(t!=null)return t;t=(el.getAttribute('aria-label')||el.textContent||el.value||'').replace(/\s+/g,' ').trim().slice(0,60);return t};
 const HIT='button,a[href],a[onclick],summary,select,input,textarea,[onclick],[role="button"],[data-p],[data-d],[data-e],[data-de],[data-st],.rbar.can';
 // keys and buttons that steer a player while the game runs: the game itself answers those
 const RAW='#act,#mv,#stick,#tch,#tbtn button.act,#dctl button,#snap,canvas,.nosnd';
 const isOn=el=>el.classList.contains('on')||el.getAttribute('aria-pressed')=='true';
 function fam(el){if(!el||el.closest(RAW))return null;const ds=el.dataset||{};if(ds.snd&&!ds.sndv)return ds.snd=='none'?null:ds.snd;
  if(el.disabled||el.getAttribute('aria-disabled')=='true'||(el.classList.contains('off')&&el.tagName=='BUTTON'))return'nope';
  const tag=el.tagName,t=words(el),oc=el.getAttribute('onclick')||'';
  if(tag=='INPUT'||tag=='SELECT'||tag=='TEXTAREA')return null;
  if(tag=='SUMMARY'){const d=el.parentElement;return d&&d.open?'shut':'open'}
  if(el.classList.contains('tg')||/^(on|off)$/i.test(t)&&/opt|feat|tog/i.test(oc))return isOn(el)||/^on$/i.test(t)&&!el.classList.contains('tg')?'off':'on';
  if(/featAll\((0|false)/.test(oc))return'off';if(/featAll\((1|true)/.test(oc))return'on';
  const fns=(oc.match(/[A-Za-z_$][\w$]*(?=\s*\()/g)||[]).filter(f=>f!='if'&&f!='esc'&&f!='confirm'&&f!='find'),side=el.classList.contains('ni')&&el.closest('.side');
  if(tag=='A'){const h=el.getAttribute('href')||'';if(/index\.html|online\/|town\//.test(h)||/this\.href/.test(oc))return'travel'}
  if(side){const f=FN[fns[0]];return f=='travel'?'travel':el.classList.contains('hot')||f=='go'?'go':'nav'}
  if(el.closest('#top,#gtop'))return/^\W*(lobby|menu|leave|exit|quit)/i.test(t)?'back':'open';
  if(el.closest('#plays,#pb')&&(ds.p||ds.d||ds.st))return'callit';if(ds.p&&/^(g|circle|path|rect)$/i.test(tag))return'grab';if(ds.e||ds.de)return'pick';if(ds.a=='pb')return'open';
  // a setting written straight into the button (sort by age, 4 minute quarters, a game plan)
  if(/^\s*[\w$.]+(\[[^\]]*\])*\s*=[^=]/.test(oc)&&/^\s*(VW\.(sort|dg|f)\w*|R\.(plan|diff|qlen|tempo)\w*|G\.plan)/.test(oc))return'pick';
  if(/^(rot|d)[mM]ove$|^dmove$/.test(fns[0]||''))return/-\s*1/.test(oc)?'up':'down';
  if(fns[0]=='rcGo'||/^[◀▶‹›←→]$/.test(t))return/^[▶›→]/.test(t)?'up':'down';
  if(/finTix|finBud/.test(fns[0]||''))return/raise|\+/i.test(t)?'up':'down';
  // answers to an offer: yes and no are different sounds even when one function handles both
  if(/^(offerAns|offerDo|onfTrAns|onfSend|recAct|closeModal|appDo|evWallet|dealTake)$/.test(fns[0]||'')||!fns.length||!FN[fns[0]]){for(const[f,re]of TXT)if(re.test(t))return f}
  for(const f of fns)if(FN[f])return FN[f];
  if(tag=='A')return'open';
  if(el.closest('.fcbar,.seg,.tabs,.pills')||el.classList.contains('on'))return'pick';
  if(/UI\(|standings|lobby|editor|staff|History|statsUI/i.test(oc))return el.classList.contains('big')||el.classList.contains('go')?'ok':'nav';
  if(el.classList.contains('danger'))return'danger';if(el.classList.contains('big')||el.classList.contains('go'))return'ok';
  return tag=='TR'||tag=='TD'?'open':'pick'}

 const on=()=>SND.ft('uisnd')&&SND.master();
 const play=(n,o)=>on()?SND.play(n,Object.assign({bus:'ui'},o)):null;
 const NEG=/not enough|can.?t|cannot|no (room|money|points|cap|substitutions|timeouts|more)|too (many|much|late|expensive)|already|is full|fail|reject|refus|turned (you|it) down|says? no|said no|only once|over the cap|won.?t|must |need(s)? |first\.$|not (yet|now|allowed)|doesn.?t work|wants more/i,
  POS=/bought|signed|unlocked|accepted|agreed|saved|\bwon\b|upgraded|\+\d|level|hired|deal done|re-signed|promoted|drafted|complete|sold|repaired|record/i;
 const read=t=>NEG.test(t)?'nope':POS.test(t)?'good':'toast';
 let pend=null,last=0,lastFam='',shutT=0;
 // a click: decide what kind it is before the game reacts (the page may be redrawn), play it after
 function answer(f){pend={f,res:null,n:null};const m=typeof lastMsg!='undefined'?lastMsg:null,q=pend;last=performance.now();lastFam=f;
  setTimeout(()=>{let k=q.f;if(m!=null&&typeof lastMsg!='undefined'&&lastMsg!==m&&NEG.test(String(lastMsg)))q.res='nope';
   if(q.res=='nope')k='nope';if(k){play(k);buzzTap(k)}if(q.res=='good'&&!/go|money|train|deal|coins|ok/.test(k))play('good',{at:.05,v:.7});if(pend===q)pend=null},0)}
 // something happened as an answer to the click (a toast, a note in a shop)
 function result(t){const r=read(String(t||''));if(pend){pend.res=pend.res||r;return}play(r=='nope'?'bad':r)}
 function buzzTap(k){try{if(matchMedia('(pointer:coarse)').matches&&navigator.vibrate&&SND.ft('vib'))navigator.vibrate(k=='go'?[12,30,18]:k=='nope'||k=='danger'?[14,40,14]:8)}catch(e){}}
 const hitOf=e=>{const t=e.target;return t&&t.closest?t.closest(HIT):null};
 addEventListener('pointerdown',e=>{const el=hitOf(e);if(!el||e.button>0||el.closest(RAW))return;
  if(el.disabled||el.getAttribute('aria-disabled')=='true'){play('nope');return}
  if(el.tagName=='INPUT'&&!/checkbox|radio|button|submit|range/.test(el.type)||el.tagName=='TEXTAREA')return play('press',{v:.6});play('press')},true);
 addEventListener('click',e=>{const el=hitOf(e);if(!el)return;
  if(!e.isTrusted&&!e.detail&&!UIS.test)return; // (a click made by the game itself)
  const f=fam(el);if(f)answer(f)},true);
 // switches, lists and choices answer when they change, so a click on their label counts once
 addEventListener('change',e=>{const el=e.target;if(!el||!el.tagName)return;if(el.dataset&&el.dataset.sndv)return;
  if(el.type=='checkbox')answer(el.checked?'on':'off');else if(el.type=='radio'||el.tagName=='SELECT')answer('pick');else if(el.type=='file')answer('ok')},true);
 addEventListener('input',e=>{const el=e.target;if(!el||!el.tagName)return;
  if(el.type=='range'){const a=+el.min||0,b=+el.max||100;play('slide',{p:.8+.7*((+el.value-a)/((b-a)||1))});return}
  if(el.tagName=='TEXTAREA'||el.tagName=='INPUT'&&!/checkbox|radio|color|file/.test(el.type))play(/^delete/.test(e.inputType||'')?'erase':'type')},true);
 // a very quiet tick as the mouse moves onto a button (never on touch screens)
 let hov=null,mx=-1,my=-1;
 addEventListener('pointerover',e=>{if(e.pointerType!='mouse'||!SND.vol('hov'))return;const el=hitOf(e);if(el===hov)return;hov=el;
  // (the page was redrawn under a mouse that did not move: no tick)
  const still=e.clientX===mx&&e.clientY===my;mx=e.clientX;my=e.clientY;if(still)return;if(!el||e.buttons||el.disabled||el.closest(RAW)||/^(INPUT|TEXTAREA)$/.test(el.tagName))return;play('hover')},true);
 addEventListener('focusin',e=>{const el=hitOf(e);try{if(el&&el.matches(':focus-visible')&&performance.now()-last>120&&el.tagName!='INPUT')play('hover',{v:1.6})}catch(x){}},true);
 // picking something up and putting it down (depth chart, play designers)
 let drag=null;
 addEventListener('dragstart',()=>play('grab'),true);addEventListener('drop',()=>play('drop'),true);
 addEventListener('pointerdown',e=>{const t=e.target;if(!t||!t.closest||!t.closest('svg,[data-drag],.hsgrab')||t.closest('button,a'))return;let c='';try{c=getComputedStyle(t).cursor}catch(x){}
  if(/grab|move/.test(c)){drag=[e.clientX,e.clientY];play('grab')}},true);
 addEventListener('pointerup',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)play('drop');drag=null},true);
 // pop-ups opening and closing (when a click did not already say so)
 function watch(){const m=document.getElementById('modal');if(!m||typeof MutationObserver!='function')return;let was=m.hidden;
  new MutationObserver(()=>{if(m.hidden===was)return;was=m.hidden;const near=performance.now()-last<140;if(!was)play('pop',{v:near?.5:1});else if(!near&&performance.now()-shutT>150){shutT=performance.now();play('shut')}}).observe(m,{attributes:true,attributeFilter:['hidden']})}
 watch();
 // toasts say whether it worked
 if(typeof toast=='function'){const _t=toast;toast=function(s,...a){try{result(s)}catch(e){}return _t.call(this,s,...a)}}

 // ---------- the sliders ----------
 const ROWS=[['all','Everything'],['ui','Buttons and menus'],['game','Game'],['crowd','Crowd'],['town','Neighborhood']],TRY={all:'ok',ui:'pick',game:'whistle2',crowd:'airhorn',town:'horn'};
 const row=([k,n])=>`<label class="sndr"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${SND.vol(k)}" data-sndv="${k}" aria-label="${n} volume" style="--v:${SND.vol(k)}%"><b>${SND.vol(k)}</b></label>`;
 function panel(small){return`<div class="sndbox${small?' sm':''}">${(small?ROWS.slice(0,4):ROWS).map(row).join('')}<label class="sndh"><input type="checkbox" data-sndv="hov" ${SND.vol('hov')?'checked':''}> Tick when the mouse moves over a button</label></div>`}
 function sync(k){document.querySelectorAll(`input[type=range][data-sndv="${k}"]`).forEach(i=>{i.value=SND.vol(k);i.style.setProperty('--v',SND.vol(k)+'%');const b=i.parentElement&&i.parentElement.querySelector('b');if(b)b.textContent=SND.vol(k)});
  document.querySelectorAll('.sndmute').forEach(b=>b.classList.toggle('mute',!SND.vol('all')))}
 addEventListener('input',e=>{const k=e.target&&e.target.dataset&&e.target.dataset.sndv;if(!k||e.target.type!='range')return;SND.vol(k,+e.target.value);sync(k)},true);
 addEventListener('change',e=>{const el=e.target,k=el&&el.dataset&&el.dataset.sndv;if(!k)return;if(el.type=='checkbox'){SND.vol('hov',el.checked?1:0);play(el.checked?'on':'off')}else SND.play(TRY[k],{bus:k=='all'?'ui':k,force:1})},true);
 let pre=0;function mute(){const v=SND.vol('all');if(v){pre=v;play('off');setTimeout(()=>{SND.vol('all',0);sync('all')},90)}else{SND.vol('all',pre||SND.DEF.all);sync('all');play('on')}}
 return{fam,play,result,panel,mute,sync,set,on,busy:()=>!!pend,FN,TXT,HIT,test:0}})();
{const css=document.createElement('style');css.textContent=`.sndbox{display:grid;gap:10px;max-width:520px}.sndr{display:grid!important;grid-template-columns:150px 1fr 34px;gap:12px;align-items:center;margin:0!important;cursor:pointer}.sndr b{text-align:right;font-variant-numeric:tabular-nums}
.sndr input[type=range]{width:100%;margin:0;accent-color:#ffd14a}.sndh{display:flex!important;gap:9px;align-items:center;font-size:14px;opacity:.85;margin:2px 0 0!important;cursor:pointer}.sndbox.sm{margin-top:12px}@media(max-width:560px){.sndr{grid-template-columns:104px 1fr 30px;gap:8px}}`;document.head.appendChild(css)}
// ---------- where the sliders show up ----------
// football: Settings and the pause menu
if(typeof settingsUI=='function'){const _s=settingsUI;settingsUI=function(...a){const r=_s.apply(this,a);try{const h=[...$('modal').querySelectorAll('h3')].find(x=>/^Difficulty/.test(x.textContent));if(h&&!$('modal').querySelector('.sndbox'))h.insertAdjacentHTML('beforebegin','<h3>Sound</h3>'+UIS.panel())}catch(e){console.error(e)}return r}}
if(typeof gameLobby=='function'){const _g=gameLobby;gameLobby=function(...a){const r=_g.apply(this,a);try{const m=$('modal'),g=m.querySelector('.gmenu,.grid');if(g&&!m.querySelector('.sndbox'))g.insertAdjacentHTML('afterend',`<details class="snddet"><summary>Sound volume</summary>${UIS.panel(1)}</details>`)}catch(e){console.error(e)}return r}}
// basketball and soccer: Settings and the pause menu
if(typeof setUI=='function'){const _s=setUI;setUI=function(...a){const r=_s.apply(this,a);try{const h=document.querySelector('#mainpg .head');if(h&&!document.querySelector('#mainpg .sndbox'))h.insertAdjacentHTML('afterend',`<div class="card"><h3>Sound</h3>${UIS.panel()}</div>`)}catch(e){console.error(e)}return r}}
if(typeof gameMenu=='function'){const _g=gameMenu;gameMenu=function(...a){const r=_g.apply(this,a);try{const m=$('modal'),b=m.querySelector('.mbox'),x=b&&b.querySelector('.mclose');if(b&&!m.hidden&&/^Paused/.test((b.querySelector('h2')||{}).textContent||'')&&!b.querySelector('.sndbox')){const h=`<details class="snddet"><summary>Sound volume</summary>${UIS.panel(1)}</details>`;if(x)x.insertAdjacentHTML('beforebegin',h);else b.insertAdjacentHTML('beforeend',h)}}catch(e){console.error(e)}return r}}
// the Neighborhood page (a frame on top of basketball or soccer) gets the switches too
if(typeof tlInit=='function'){const _t=tlInit;tlInit=function(...a){const r=_t.apply(this,a);try{['sound','uisnd','townsnd'].forEach(k=>{r.feat[k]=feat(k)?1:0});r.ui4=!!document.body.classList.contains('ui4')}catch(e){}return r}}
// have the everyday sounds ready before the first click needs them
addEventListener('pointerdown',()=>SND.warm(),{once:true});addEventListener('keydown',()=>SND.warm(),{once:true});
