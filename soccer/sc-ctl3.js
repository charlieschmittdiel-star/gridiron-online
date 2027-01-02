'use strict';
// Keys, control hints and full time (Pitch Lab), Dec 9 list.
//  - Right Shift shoots, Left Shift sprints. With "Shift to shoot" on (the default): Right Shift = shoot (slide tackle
//    on defense), Space = pass (tackle on defense), Left Shift = sprint, and E also passes. With it off you keep the old
//    keys, except that Right Shift also shoots and only Left Shift sprints.
//  - Control hints ("Control hints", Controls): a strip of key caps at the bottom right that shows what each key does
//    right now: with the ball, without it, while a pass is on its way to you, when a teammate has it in career mode,
//    at kick-offs, set pieces and penalties. It replaces the small grey line of keys. Press H in a match to hide or
//    show it (or use the switch).
//  - Full time: the result screen can no longer be lost. Its Close button is gone, the Menu button and Esc bring the
//    result back instead of the pause menu, it comes back by itself if anything else closes it, and Continue always
//    takes you back to the club, even if saving the result hits a problem.
// Wraps hKey, gameMenu, endUI, doneGame, drawHUD and keysHTML, and adds a key listener. Load it last.
{const add=[['Controls','hints2','Control hints','A strip at the bottom of the screen showing what each key does right now: with the ball, without it, when a pass is coming, at set pieces and penalties. H hides or shows it in a match.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='ctl');if(c&&!c[2].split(' ').includes('hints2'))c[2]+=' hints2'}catch(e){}
const K3FT=CanvasRenderingContext2D.prototype.fillText;
// ---------- Right Shift shoots, Left Shift sprints ----------
try{delete SHMAP.ShiftLeft;delete SHMAP.KeyE;SHMAP.ShiftRight='Space';SHMAP.Space='KeyE';SHW.Space='Right Shift';SHW.Shift='Left Shift';SHW.E='Space';
 const f=HFEATS.find(x=>x[1]=='shiftsh');if(f)f[3]='Right Shift shoots (or slide tackles), Space passes (or tackles), Left Shift sprints. Off: Space shoots, E passes, Left Shift sprints (Right Shift still shoots).';
 const g=HFEATS.find(x=>x[1]=='sprint');if(g)g[3]='Hold Left Shift to sprint. It tires your player.'}catch(e){console.error(e)}
// with the old keys, Right Shift shoots too (and no longer sprints)
function k3Down(e){try{if(e.code!='ShiftRight'||feat('shiftsh')||!G||G.ctl2||$('gamewrap').hidden||!$('modal').hidden)return;if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  e.stopImmediatePropagation();e.preventDefault();KEYS.Space=1;if(!e.repeat)hKey('Space',true)}catch(err){console.error(err)}}
function k3Up(e){try{if(e.code!='ShiftRight'||feat('shiftsh')||!G||G.ctl2)return;e.stopImmediatePropagation();KEYS.Space=0;if(!$('gamewrap').hidden)hKey('Space',false)}catch(err){console.error(err)}}
addEventListener('keydown',k3Down,true);addEventListener('keyup',k3Up,true);
// ---------- control hints ----------
const k3On=()=>feat('hints2')&&!(G&&G._k3h);
function k3Items(){if(!G||G.auto||G.paused||G.rp||G.viewer||!G.live||G.intro>0||G.waitSub||G.drill||G.tut)return null;const K=keyNames3(),b=G.b,e=G.ctl;
 const car=typeof CAREER=='function'&&CAREER(),me=car&&typeof myEnt=='function'?myEnt():null;
 if(G.phase=='pen'){const pn=G.pen;if(!pn||pn.c2)return null;   // (two people: sc-pen2p.js says both their keys)
  if(pn.fc){if(pn.user=='shoot')return feat('pen3')?[['W/S','pick a spot'],['hold '+K.shs,'power, let go to shoot']]:[['hold W/S','aim'],['hold '+K.shs,'power, let go to shoot']];if(pn.user=='keep')return[['W / S','dive (after the run-up)'],[K.shs,'stay up']];return null}
  if(pn.e&&pn.e.t===0)return[['hold '+K.shs,'power'],['W/S','side']];return null}
 if(G.sp&&G.phase=='dead'){const sp=G.sp;if(!sp.placed)return null;
  if(sp.user){if(sp.s3){const g=(sp.s3.tg[sp.s3.i]||{}).k=='goal';return[['W A S D','pick target'],['Tab','next target'],[K.pas,sp.kind=='throw'?'throw':g?'low shot':'pass'],['R',sp.kind=='throw'?'long throw':g?'curler':'cross'],['Q',g?'low driven shot':'driven'],...(spCanShoot(sp)?[[K.shs,'shoot (hold = harder)']]:[])]}
   return[['W A S D','move target'],[K.pas,'to the ringed man'],['R','cross / long'],['Q','driven'],...(spCanShoot(sp)?[['hold '+K.shs,'shoot']]:[])]}
  if(car&&me&&sp.k===0&&sp.e!==me)return[['W A S D','find space'],['Q / Tab','call for it']];
  if(sp.k===1)return car?[['W A S D','move']]:[['W A S D','move'],['Q / Tab','switch man']];return null}
 if(G.phase!='live')return null;
 if(typeof koCheck=='function'&&koCheck())return[['W A S D','aim'],[K.pas,'pass to kick off'],['Q','through ball']];
 if(!e)return null;const mine=b.own===e,P=G.p3pre;
 if(P&&P.e===e)return[[P.down?'keep holding':'let go',P.down?'charge carries on':'fires on the first touch'],[K.shs,'shot'],[K.pas,'pass'],['Q','through'],['R','cross']];
 if(mine)return[['W A S D','move'],[K.shs,'shoot (hold = harder)'],[K.pas,'pass (hold = further)'],['Q','through ball'],['R','cross'],['F','skill'],[K.sp,'sprint']];
 if(!b.own&&typeof p3Coming=='function'&&feat('pre3')&&p3Coming(e))return[['coming to you',''],['hold '+K.shs,'charge a shot'],['hold '+K.pas,'charge a pass'],['R','cross'],[K.sp,'sprint']];
 if(b.own&&b.own.t===e.t&&b.own!==e)return car?[['Q / Tab','call for the ball'],['W A S D','find space'],[K.sp,'sprint']]:null;
 if(b.own&&b.own.t!==e.t)return[[K.pas,'tackle'],[K.shs,'slide'],...(car?[]:[['Q / Tab','switch']]),['Z','jockey'],[K.sp,'sprint'],...(car?[]:[['F','press']])];
 return[['W A S D','move'],[K.sp,'sprint'],...(car?[]:[['Q / Tab','switch']])]}
function k3Bar(items){if(!items||!items.length||VW<640)return;CX.save();CX.textBaseline='middle';const kf='800 12px system-ui',lf='600 12px system-ui',H=22,gapI=12,maxW=Math.min(VW*.62,VW/2-110);
 const parts=items.map(([k,l])=>{CX.font=kf;const kw=k?CX.measureText(k).width+12:0;CX.font=lf;const lw=l?CX.measureText(l).width:0;return{k,l,kw,lw,w:kw+(k&&l?6:0)+lw}});
 const rows=[[]];let rw=0;parts.forEach(p=>{if(rw&&rw+gapI+p.w>maxW){rows.push([]);rw=0}rows[rows.length-1].push(p);rw+=(rw?gapI:0)+p.w});
 rows.push([{k:'H',l:'hide hints',kw:0,lw:0,w:0,tiny:1}]);
 let y=VH-16-(rows.length-1)*(H+4);rows.forEach(row=>{if(row[0]&&row[0].tiny){CX.font='600 10px system-ui';CX.textAlign='right';CX.fillStyle='rgba(203,213,225,.6)';K3FT.call(CX,'H: hide these hints',VW-14,y);return}
  const tw=row.reduce((s,p,i)=>s+p.w+(i?gapI:0),0);let x=VW-14-tw;CX.fillStyle='rgba(15,23,42,.72)';CX.fillRect(x-8,y-H/2-2,tw+16,H+4);
  row.forEach(p=>{if(p.k){CX.fillStyle='#e2e8f0';CX.fillRect(x,y-9,p.kw,18);CX.fillStyle='#0f172a';CX.font=kf;CX.textAlign='center';K3FT.call(CX,p.k,x+p.kw/2,y+.5);x+=p.kw+(p.l?6:0)}
   if(p.l){CX.fillStyle='#f1f5f9';CX.font=lf;CX.textAlign='left';K3FT.call(CX,p.l,x,y+.5);x+=p.lw}x+=gapI});y+=H+4});CX.restore()}
// the old grey line of keys (and the career "call for the ball" line) step aside while the hints are up
const K3OLD=/P pause|· controls|call for the ball/;
{const _dh=drawHUD;drawHUD=function(){const show=k3On()&&CX&&G&&!G.auto&&!(typeof HIDEHELP!='undefined'&&HIDEHELP&&feat('touch')&&$('tch')&&!$('tch').hidden);
  if(!show)return _dh();const ft=CX.fillText,kh=OPT.keyhint;CX.fillText=function(s,...a){if(typeof s=='string'&&K3OLD.test(s))return;return ft.call(this,s,...a)};
  OPT.keyhint=0;   // the little one-off reminders over your player: the strip covers them
  try{_dh()}finally{CX.fillText=ft;if(kh===undefined)delete OPT.keyhint;else OPT.keyhint=kh}try{k3Bar(k3Items())}catch(err){console.error(err)}}}
{const _hk=hKey;hKey=function(code,down){if(code=='KeyH'&&G&&G.live&&!G.paused){if(down){if(!feat('hints2')){OPT.hints2=1;optSave();G._k3h=0}else G._k3h=!G._k3h;say(k3On()?'Control hints on':'Control hints hidden (H)',1)}return}return _hk(code,down)}}
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;const K=keyNames3();let x='';
  x+=r('Shoot (hold for power)',K.sh)+r('Pass',K.pa+(K.pa=='Space'?' or E':''))+r('Sprint',K.sp);
  if(feat('pre3'))x+=r('Charge a shot or pass before the ball reaches you (let go early for a first-time hit)','hold '+K.sh+' / '+K.pa);
  if(feat('call3')&&typeof CAREER=='function'&&CAREER())x+=r('Career: call for the ball','Q or Tab');
  if(feat('sp3')&&feat('spaim'))x+=r('Set pieces: pick a target','W A S D or Tab')+r('Set pieces: pass / cross / driven','Space · R · Q'.replace('Space',K.pa))+r('Direct free kick: shoot (tap = placed, hold = harder)',K.sh);
  if(feat('pen3')&&feat('pen2'))x+=r('Penalty: pick a spot, then hold for power','W/S, hold '+K.sh);
  if(feat('hints2'))x+=r('Hide or show the control hints','H');
  return _kh()+`<table class="t"><tr><th colspan="2">Key changes</th></tr>${x}</table>`}}
// ---------- full time ----------
function k3EndOK(){return !!(G&&G.phase=='over'&&!G.drill&&!G.tut&&!G.rp&&!G.viewer&&!$('gamewrap').hidden)}
function k3Fallback(){try{modal(`<h2>Full time</h2><p>${esc(R.t[G.tm[0]].ab)} ${G.sc[0]} - ${G.sc[1]} ${esc(R.t[G.tm[1]].ab)}</p>${B('doneGame()','Continue','big')}`);$('modal').onclick=null;const x=$('modal').querySelector('.mclose');if(x)x.remove()}catch(err){console.error(err)}}
{const _eu=endUI;endUI=function(){if(!G)return;let r;try{r=_eu()}catch(err){console.error(err)}
  try{if(G&&G.phase=='over'&&!G.drill){const M=$('modal'),has=M&&!M.hidden&&[...M.querySelectorAll('button')].some(b=>/Continue/.test(b.textContent));if(!has)k3Fallback();const x=$('modal').querySelector('.mclose');if(x)x.remove();$('modal').onclick=null;G._k3end=1}}catch(err){console.error(err)}return r}}
// the Menu button or Esc after full time brings the result back instead of the pause menu
{const _gm=gameMenu;gameMenu=function(){if(k3EndOK()&&G.shown){endUI();return}return _gm()}}
// if anything closes the result screen, put it back
setInterval(()=>{try{if(!k3EndOK()||!G.shown)return;const M=$('modal');if(M.hidden){G._k3w=(G._k3w||0)+1;if(G._k3w>=2){G._k3w=0;endUI()}}else G._k3w=0}catch(err){}},600);
// Continue always gets you back to the club
{const _dg=doneGame;doneGame=function(){try{return _dg()}catch(err){console.error(err);try{G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;closeModal();homeUI()}catch(e2){console.error(e2)}}}}
