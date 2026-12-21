'use strict';
// Referees with personalities, for all three games (Gridiron Lab, Hardwood Lab, Pitch Lab) and the Neighborhood's
// pickup games. Every game gets its own referee (the crew chief in basketball), and who that is changes how the game
// is called and what gets said:
//   By the book   calls everything (about 45% more flags and fouls), a few more cards
//   Let 'em play  swallows the whistle (about half the calls) and tells you so: "Play on!"
//   The Showman   a normal amount of calls, made as loudly as possible
//   Short fuse    quick with the whistle, and in soccer much quicker with a card
//   The Rookie    all over the place: tight for a few minutes, then lets everything go, then tight again
//   The Veteran   calm and a little loose, fewer cards
// League games draw from a crew of pro referees; street basketball and street soccer in the Neighborhood are reffed by
// whoever is around (the guy from next door, the rec center coach, an 11-year-old...). Street football has no fouls
// to call, so it has no referee. The referee is introduced when the game starts, every call comes with a line of the
// referee's own, and in basketball and soccer the referee you see keeps the same look every time they work your game.
// Each game's rules hooks are at the bottom; a game only uses the part for its own engine.
// Everything that changes a call uses the game's own dice (rnd) inside the game step, and the lines are picked without
// dice, so replays and online games stay in step. "Referee personalities" on the Game features page turns it off.
const REFKIT=(function(){
 const T={
  book:{tag:'By the book',k:1.45,card:1.3,blurb:'calls everything',
   intro:['Rules are rules.','I call what I see, and I see everything.','Read the rule book? I wrote the rule book.'],
   call:['That is textbook.','The rule book is very clear.','No discussion.','I saw it from here.','Rule 12, section 2. Look it up.'],none:[]},
  play:{tag:"Let 'em play",k:.55,card:.6,blurb:'lets a lot go',
   intro:['Let the players decide it.','If you hear my whistle, you earned it.','I am not here to be noticed.'],
   call:["Okay, even I can't let that go.",'Had to call that one.','That one was too much.','Fine. FINE. Foul.'],
   none:['Play on!','Let them play!','Nothing there, keep going.','I saw it. Play on.','Too small to call.']},
  show:{tag:'The Showman',k:1.05,card:1.1,blurb:'puts on a show',
   intro:['Ladies and gentlemen... it is GAME TIME!','Your official tonight is... ME!','Lights, camera, whistle!'],
   call:['Oh, you KNOW that is a foul!','STOP. RIGHT. THERE.','Not in MY house!','And the crowd goes wild... for my call!','Freeze! That is going on my highlight reel.'],
   none:['Not tonight, my friend!']},
  hot:{tag:'Short fuse',k:1.2,card:1.8,blurb:'has a quick whistle and a short temper',
   intro:["Don't test me today.",'First one to talk back sits down.','I am in a mood. Play clean.'],
   call:["Don't even look at me.",'Keep it up and see what happens.','I said ENOUGH!','Walk away. Now.','Not one word.'],none:[]},
  rook:{tag:'The Rookie',k:1,v:.55,card:1,blurb:'is a little all over the place',
   intro:['First big game! No pressure. Ha. Ha.','Okay. Whistle, cards, coin... got everything.','Hi! Big fan. I mean... play ball!'],
   call:['Uh... foul! I think. Yes. Foul!','That was... yep. That was a foul.','Sorry! Rules!','Did I blow that? I blew that. Foul!'],
   none:['Was that...? No. Play on!','Um. Keep going!','I... did not see that. Play on.']},
  vet:{tag:'The Veteran',k:.85,card:.7,blurb:'is calm and has seen it all',
   intro:['Thirty years. Seen it all.','Play clean and you will not hear from me.','Same as always: hustle, no nonsense.'],
   call:['Seen that a thousand times.','Easy call.','Come on, son.','Right in front of me.','Not today.'],none:['Good, clean play.','Fine. Play on.']}};
 // [name, a few words about who they are, personality, look]
 const PRO=[['Hal Grimsby','','book',3],['Earl Monroe','','play',11],['Dez Delacroix','','show',7],['Rita Vance','','hot',14],['Toby Pickett','','rook',2],
  ['Walt Okonkwo','','vet',9],['Marisol Ortega','','book',16],['Gus Halvorsen','','play',5],['Lou Bettencourt','','show',18],['Dale Rourke','','hot',1],
  ['Kenji Sato','','vet',12],['Benny Ruiz','','rook',19]];
 const HOOD=[['Mr. Pruitt','from next door','book',4],['Big Dre','from the barbershop','play',10],['DJ Kaz','with the speaker','show',6],['Auntie Bev','from her porch','hot',15],
  ['Lil Marcus','(age 11)','rook',8],['Coach Ray','from the rec center','vet',13]];
 const list=h=>h?HOOD:PRO;
 // the referee for a game: r is a dice roll from the game (0 to 1)
 function pick(r,hood){const L=list(hood);return{i:Math.min(L.length-1,Math.floor((r||0)*L.length)),h:hood?1:0}}
 function get(s){if(!s||s.i==null)return null;const e=list(s.h)[s.i];if(!e)return null;const t=T[e[2]];return{name:e[0],about:e[1],ty:e[2],look:e[3],...t,hood:!!s.h,
  last:e[0].split(' ').pop(),short:s.h?e[0]:'Ref '+e[0].split(' ').pop()}}
 // how strict the referee is right now: a rookie swings from tight to loose every couple of minutes of game time
 function mult(R,seg){if(!R)return 1;if(!R.v)return R.k;const x=Math.sin((seg||0)*2.39+R.look*1.7);return Math.max(.35,R.k*(1+R.v*x))}
 // one of the referee's lines, picked without dice (n: how many lines the referee has said this game)
 function line(R,kind,n){const a=R&&R[kind];if(!a||!a.length)return'';return a[Math.abs(((n||0)*7+R.look*3))%a.length]}
 function intro(R){if(!R)return'';const who=R.hood?`Today's ref: ${R.name}${R.about?' '+R.about:''}`:`Referee: ${R.name} (${R.tag})`;
  return`${who}, who ${R.blurb}: "${line(R,'intro',R.look)}"`}
 return{T,PRO,HOOD,pick,get,mult,line,intro}})();
// ---------- the switch (each game has its own feature list) ----------
{const L=typeof FEATS!='undefined'?FEATS:typeof HFEATS!='undefined'?HFEATS:null;
 if(L&&!L.some(f=>f[1]=='refs2')){const sec=typeof FEATS!='undefined'?'On the field':L[0][0];let i=-1;L.forEach((f,j)=>{if(f[0]==sec)i=j});
  L.splice(i<0?L.length:i+1,0,[sec,'refs2','Referee personalities','Every game has its own referee: by the book, let \'em play, a showman, a short fuse, a rookie or a veteran. They are introduced at the start, every call comes with a line of their own, and their personality changes how many fouls or flags get called (and in soccer, how quick he is with a card). In the Neighborhood whoever is around refs the pickup game.'])}
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='rules');if(c&&!c[2].split(' ').includes('refs2'))c[2]+=' refs2'}catch(e){}}
const REFX={said:new WeakSet(),pnq:new WeakSet(),none:null,q:null};
const refOn=()=>{try{return typeof feat=='function'&&feat('refs2')&&!!G&&!G.drill&&!G.tut&&!G.prac}catch(e){return false}};
const refNow=()=>{try{const s=G&&G.refP;if(!s)return null;if(REFX.cs!==s){REFX.cs=s;REFX.cr=REFKIT.get(s)}return REFX.cr}catch(e){return null}};
const refSay=(R,kind)=>{if(!R)return'';const n=G.refN=(G.refN||0)+1,t=REFKIT.line(R,kind,n);return t?`${R.short}: "${t}"`:''};
const refJoin=(m,q)=>(m||'')+(/[.!?)"]$/.test(m||'')?' ':' · ')+q;
const refStreet=()=>/street\.html/.test(location.pathname);

// ================= football (Gridiron Lab) =================
if(typeof penRoll=='function'&&typeof penApply=='function'&&typeof newGame=='function'){
 // a referee for every game
 {const _ng=newGame;newGame=function(...a){const r=_ng.apply(this,a);try{if(G){G.refP=REFKIT.pick(rnd(),false);G.refN=0;
    if(refOn()&&typeof xLog=='function')try{xLog(REFKIT.intro(refNow()))}catch(e){}}}catch(e){console.error(e)}return r}}
 // the introduction: the TV graphic in the corner once the pregame popups are closed (the message bar without it)
 {const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&G.live&&!REFX.said.has(G)&&refOn()&&$('modal').hidden&&G.phase!='over'&&G.phase!='replay'){REFX.said.add(G);refIntroFB()}}catch(e){}return r}}
 function refIntroFB(){const R=refNow();if(!R)return;const e=$('lt');
  if(e&&feat('lower')&&!(typeof CAR=='function'&&CAR()&&typeof autoMode=='function'&&autoMode())){const esc2=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
   e.style.setProperty('--lc','#f8fafc');e.innerHTML=`<i>TONIGHT'S REFEREE</i><b>${esc2(R.name)}</b><span>${esc2(R.tag)}: ${esc2(R.blurb)}</span><em>"${esc2(REFKIT.line(R,'intro',R.look))}"</em>`;e.className='show';try{ltT=6}catch(x){}}
  else G.msg=`${G.msg||''} ${REFKIT.intro(R)}`.trim()}
 // strict refs throw more flags, loose ones swallow some (and say so when the play is over)
 const refSeg=()=>(G.q||1)*20+Math.floor((G.clk||0)/60);
 {const _pr=penRoll;penRoll=function(k,x){let pn=_pr(k,x);try{const R=refNow();if(!R||!refOn())return pn;const m=REFKIT.mult(R,refSeg());
   if(pn&&m<1&&rnd()>=m){REFX.none={P,pn};return null}
   if(!pn&&m>1&&rnd()<m-1)pn=_pr(k,x)}catch(e){console.error(e)}return pn}}
 {const _ep=endPlay;endPlay=function(...a){const r=_ep.apply(this,a);try{const n=REFX.none;if(n&&n.P===P&&P.over){REFX.none=null;const R=refNow(),q=refSay(R,'none');
    if(q)G.msg=`${G.msg} (No flag on the ${n.pn.n.toLowerCase()}. ${q})`}}catch(e){console.error(e)}return r}}
 // pre-snap: loose refs let some false starts and offsides go; strict ones catch a few more (never the play clock)
 const preN=/^(False start|Offside)$/;
 {const _pa=penApply;penApply=function(pn,...a){try{const R=refNow();if(R&&refOn()&&pn&&!REFX.pnq.has(pn)){
    if(preN.test(pn.n)&&G.phase=='play'&&P&&!P.over){const m=REFKIT.mult(R,refSeg());if(m<1&&rnd()>=m){REFX.pnq.add(pn);return}}
    REFX.pnq.add(pn);const r=_pa.call(this,pn,...a);const q=refSay(R,'call');if(q)G.msg=refJoin(G.msg,q);return r}}catch(e){console.error(e)}return _pa.call(this,pn,...a)}}
 {const _pk=penAsk;if(typeof penAsk=='function')penAsk=function(pn,...a){const r=_pk.call(this,pn,...a);try{const R=refNow();if(R&&refOn()&&pn&&!REFX.pnq.has(pn)){REFX.pnq.add(pn);const q=refSay(R,'call');if(q){G.msg=refJoin(G.msg,q);try{$('hint').textContent=G.msg}catch(e){}}}}catch(e){console.error(e)}return r}}
 {const _sn=snap;snap=function(...a){const was=G&&G.phase;const r=_sn.apply(this,a);try{const R=refNow();
   if(R&&refOn()&&was!='play'&&G.phase=='play'&&P.b.st=='qb'&&feat('pen')&&!G.two&&!P.kr&&!P.knl&&!P.spk){const m=REFKIT.mult(R,refSeg());
    if(m>1){const x=rnd();if(x<(m-1)*.009)penApply({s:'O',n:'False start',y:5});else if(x<(m-1)*.016)penApply({s:'D',n:'Offside',y:5})}}}catch(e){console.error(e)}return r}}
}

// ================= basketball (Hardwood Lab, and street basketball in the Neighborhood) =================
if(typeof foulOn=='function'&&typeof hStep=='function'&&typeof newGame=='function'){
 {const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{const s=REFKIT.pick(rnd(),refStreet()),R=REFKIT.get(s);g.refP=s;g.refN=0;
    // the crew chief looks the same every time they work your game
    if(R&&g.refSeed!=null)g.refSeed=900+R.look*331}catch(e){console.error(e)}return g}}
 const refSeg=()=>(G.q||1)*20+Math.floor((G.clk||0)/60);
 // every foul in the game is scaled by one tuning number (hFoulK, h-hand.js): the referee scales it too
 if(typeof ltNum=='function'){const _ln=ltNum;ltNum=function(k,d){const v=_ln(k,d);if(k!=='hFoulK')return v;try{const R=refNow();if(R&&refOn())return v*REFKIT.mult(R,refSeg())}catch(e){}return v}}
 // the referee's line goes on the end of whatever the call says (added once the step that made the call is over)
 {const _fo=foulOn;foulOn=function(...a){const r=_fo.apply(this,a);try{const R=refNow();if(R&&refOn()&&!REFX.q){const g=G;REFX.q=1;
    queueMicrotask(()=>{REFX.q=null;try{if(G!==g||!G.msg)return;const q=refSay(R,'call');if(q){G.msg=refJoin(G.msg,q);G.msgT=Math.max(G.msgT||0,2.6)}}catch(e){}})}}catch(e){}return r}}
 {const _hs=hStep;hStep=function(...a){const r=_hs.apply(this,a);try{if(G&&G.live&&!REFX.said.has(G)&&refOn()&&G.phase=='live'&&!(G.msgT>.4)){REFX.said.add(G);const R=refNow();if(R)say(REFKIT.intro(R),4)}}catch(e){}return r}}
}

// ================= soccer (Pitch Lab, and street soccer in the Neighborhood) =================
if(typeof tackle=='function'&&typeof foul=='function'&&typeof foulOn!='function'&&typeof hStep=='function'){
 {const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{const s=REFKIT.pick(rnd(),refStreet()),R=REFKIT.get(s);g.refP=s;g.refN=0;if(R)g.refLook=R.look}catch(e){console.error(e)}return g}}
 const refSeg=()=>(G.half||1)*40+Math.floor((G.clk||0)/45);
 // a loose referee waves play on; a strict one blows for more of the tackles that go in
 {const _tk=tackle;tackle=function(d,slide){try{const R=refNow(),b=G&&G.b,h=b&&b.own;
   if(R&&refOn()&&feat('fouls')&&h&&h.t!==d.t&&!((d.cd.tk||0)>0)){const m=REFKIT.mult(R,refSeg());
    if(m>1&&dist(d,h)<=(slide?2.6:1.6)&&rnd()<(m-1)*(slide?.3:.16)*(1.25-d.p.sk.tkl/100)*1.25){d.cd.tk=slide?1.4:.7;d.act={k:slide?'slide':'tackle',t:0};return foul(d,h,slide)}}}catch(e){console.error(e)}
  return _tk(d,slide)}}
 {const _f=foul;foul=function(d,v,hard){const R=refNow();if(!R||!refOn())return _f(d,v,hard);
  try{const m=REFKIT.mult(R,refSeg());if(m<1&&rnd()>=m){const q=refSay(R,'none');say(q||'Play on!',1.6);v.cd.beat=.6;d.stun=hard?1:.45;return false}}catch(e){console.error(e)}
  // a lenient one sees a hard tackle as an ordinary foul now and then (fewer cards, almost never a red)
  try{if(R.card<1&&hard&&rnd()>=R.card)hard=false}catch(e){}
  const cards=G.cards[d.p.id]||0,r=_f(d,v,hard);
  try{// a card-happy referee reaches for the pocket more often
   if(R.card>1&&!d.off&&(G.cards[d.p.id]||0)===cards&&rnd()<(R.card-1)*(hard?.32:.12)){const c=G.cards[d.p.id]=cards+1;bx(d,'yc');
    if(c>=2){bx(d,'rc');say(`Second yellow! ${d.p.ln} is sent off`,2.2);sendOff(d)}else say(`Yellow card: ${d.p.ln}`,1.8)}
   const q=refSay(R,'call');if(q){G.msg=refJoin(G.msg,q);G.msgT=Math.max(G.msgT||0,2.6)}}catch(e){console.error(e)}
  return r}}
 {const _hs=hStep;hStep=function(...a){const r=_hs.apply(this,a);try{if(G&&G.live&&!REFX.said.has(G)&&refOn()&&!(G.msgT>.4)){REFX.said.add(G);const R=refNow();if(R)say(REFKIT.intro(R),4)}}catch(e){}return r}}
}
