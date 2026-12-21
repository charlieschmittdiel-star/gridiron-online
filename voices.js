'use strict';
// Varied announcers: three commentators with different voices, pitch and pace, and a bank of lines for each moment.
// Works with the existing "Commentary voice" switch (still off by default) and adds "Varied announcers" under it.
(function(){
const GAME=typeof fSay=='function'?'f':typeof voice=='function'?'h':typeof speak=='function'?'s':'';
if(!GAME)return;
const F=typeof FEATS!='undefined'?FEATS:typeof HFEATS!='undefined'?HFEATS:null;
if(F&&!F.some(f=>f[1]=='voices'))F.push([GAME=='f'?'Presentation':'Presentation','voices','Varied announcers','Three commentators with different voices and a lot more lines, instead of one voice repeating itself. Needs Commentary voice on.']);
const on=()=>typeof feat=='function'?feat('voices'):true;
const pk=a=>a[Math.random()*a.length|0];
// commentators: the caller does most of the talking, the analyst adds the reaction, the hype guy shows up on big moments
const PERS={
 call:{n:'Play-by-play',rate:1.08,pitch:1,want:/male|david|daniel|alex|james|google us english|mark/i,not:/female|zira|samantha|susan|karen/i},
 ana:{n:'Analyst',rate:.95,pitch:.78,want:/uk|british|daniel|george|male|fred|oliver/i,not:/female|zira|samantha|susan|karen/i},
 hype:{n:'Hype',rate:1.22,pitch:1.28,want:/female|zira|samantha|karen|susan|google uk english female|victoria/i,not:/^$/}};
let V=[];const load=()=>{try{V=(speechSynthesis.getVoices()||[]).filter(v=>/^en/i.test(v.lang))}catch(e){V=[]}};
try{if(globalThis.speechSynthesis){load();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',load)}}catch(e){}
const chosen={};
function voiceFor(k){if(!V.length)return null;if(chosen[k]&&V.includes(chosen[k]))return chosen[k];const P=PERS[k],used=Object.values(chosen);
 let c=V.filter(v=>P.want.test(v.name+' '+v.lang)&&!P.not.test(v.name)&&!used.includes(v));if(!c.length)c=V.filter(v=>!used.includes(v));if(!c.length)c=V;return chosen[k]=c[0]}
function say(t,k){if(!globalThis.speechSynthesis||!t)return;try{speechSynthesis.cancel();const P=PERS[k]||PERS.call,u=new SpeechSynthesisUtterance(t);u.rate=P.rate;u.pitch=P.pitch;const v=voiceFor(k);if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
// say a main line, and sometimes a short reaction from the analyst right after it
function two(main,who,react,chance){say(main,who);if(react&&Math.random()<(chance==null?.35:chance)){try{const P=PERS.ana,u=new SpeechSynthesisUtterance(pk(react));u.rate=P.rate;u.pitch=P.pitch;const v=voiceFor('ana');if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}}
const REACT=['That changes things.','You can\'t teach that.','Big moment right there.','Well, that\'s the difference.','Absolutely.','The crowd loves it.','They needed that.'];
if(GAME=='f'){
 const FB={td:['Touchdown!','He\'s in! Touchdown!','Six points on the board!','Into the end zone! Touchdown!','Light the fireworks!'],
  pick:['Picked off!','Intercepted!','Right to the defender! Interception!','What a read, intercepted!'],
  fg:['It\'s good!','Through the uprights!','Kick is good!','Right down the middle!'],
  sack:['Sacked!','He\'s buried!','Brought down behind the line!','Great pressure, sack!'],
  fum:['Fumble!','The ball is loose!','Ball is out! Fumble!'],
  blk:['Blocked!','Gets a hand on it, blocked!'],big:['Look at him go!','Breaks free!','Big gain!','He\'s gone!']};
 const _f=fSay;fSay=function(t){if(!on())return _f(t);if(typeof feat=='function'&&!feat('voice')||!t)return;
  const k=/PICK SIX|INTERCEPT/i.test(t)?'pick':/TOUCHDOWN/i.test(t)?'td':/FIELD GOAL IS GOOD/i.test(t)?'fg':/SACK/i.test(t)?'sack':/FUMBLE/i.test(t)?'fum':/BLOCKED/i.test(t)?'blk':'big';
  const open=pk(FB[k]),who=k=='td'||k=='pick'?'hype':'call',tail=Math.random()<.6?' '+t:'';
  two(open+tail,who,REACT,k=='big'?.2:.4)}}
if(GAME=='h'){
 const HB={dunk:['Throws it down!','What a slam!','Boom!','Hammered home!','Oh, he took off!','Posterized!'],
  buzz:['At the buzzer! Bang!','Buzzer beater! Good!','Season on the line, and it\'s good!','Game over!'],
  three:['From downtown!','Bang!','Splash!','Cold-blooded from deep!','Nothing but net!','Drains the three!'],
  blk:['Rejected!','Get that out of here!','Not in my house!','Swatted away!'],other:['What a play!']};
 const cls=t=>/buzzer/i.test(t)?'buzz':/slam|down|boom/i.test(t)?'dunk':/downtown|bang|splash/i.test(t)?'three':/reject|out of here/i.test(t)?'blk':'other';
 let at=0;const _v=voice;voice=function(t){if(!on())return _v(t);if(!feat('voice')||!window.speechSynthesis||Date.now()-at<3000)return;at=Date.now();
  const k=cls(t);two(pk(HB[k]),k=='dunk'||k=='buzz'?'hype':'call',REACT,.3)}}
if(GAME=='s'){
 const SB={goal:n=>[`Goal! ${n}!`,`${n} scores!`,`It's in! ${n}!`,`What a finish from ${n}!`,`${n}! Beautiful goal!`,`Back of the net! ${n}!`],
  own:['Own goal! Oh no!','Into his own net!','That\'s a cruel one, an own goal.'],
  save:['What a save!','Kept out!','Great stop from the keeper!','Denied!'],
  miss:['So close!','Just wide!','Off the post!','He should have scored there.'],
  ft:['Full time.','That\'s the final whistle.','The whistle goes. Full time.']};
 const _s=speak;speak=function(t){if(!on())return _s(t);if(!feat('voice')||!t)return;
  const g=/^Goal! (.+)!$/.exec(t);
  if(g)return two(pk(SB.goal(g[1])),'hype',REACT,.4);
  if(/^Own goal/.test(t))return two(pk(SB.own),'call',REACT,.5);
  if(/^Full time/.test(t))return two(t.replace(/^Full time\.?/,pk(SB.ft)),'call',null);
  return say(t,'call')};
 // reactions the game never spoke before: saves and near misses
 let at=0;const _e=ev2voice;ev2voice=function(ev){_e(ev);if(!on()||!feat('voice')||!G||G.auto||G.viewer||Date.now()-at<6000)return;
  if(ev.includes('save')&&Math.random()<.6){at=Date.now();say(pk(SB.save),'call')}
  else if(ev.includes('shot')&&G.b&&G.b.shot&&!G.b.shot.goal&&!G.b.shot.onT&&Math.random()<.25){at=Date.now();say(pk(SB.miss),'ana')}}}
})();
