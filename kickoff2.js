'use strict';
// Gridiron Lab: quicker, cleaner kickoffs (F2).
// - Kickoffs (start of each half, after scores, after the coin toss) go right away: no kick menu and no return menu.
//   Your coach calls the kick (deep, or a squib to kill a late clock) and your return (the coach's pick); the CPU
//   calls its own. The ball flies, the returner catches it, and the play ends where he's tackled.
// - The only time you're asked is when an onside kick makes sense: you're behind late. Then you get the quick kick menu
//   with Onside on it.
// - Fair catch on a kickoff: ball at the 35 (or where he caught it, if that's further). Touchbacks (a kneel in the end
//   zone, or tackled in there) also go to the 35.
// Loaded after kick.js, special.js, st3.js, stpre.js, tw.js, pass3.js and pclock.js. Wraps startKick, endPlay,
// koKneel and kofcEnd; the original code stays as it was.
// Switch: set KO2_ON to 0 to bring the kick and return menus back.
const KO2_ON=1,KO2_TB=35;
const ko2Late=kt=>{try{const lead=kt=='U'?G.sc[0]-G.sc[1]:G.sc[1]-G.sc[0];return typeof koLate=='function'?koLate(lead):(G.q>=4&&lead<0&&G.clk<=150)}catch(e){return false}};
if(KO2_ON){
 {const _sk=startKick;startKick=function(kind,kt,...a){try{
   if(kind=='ko'&&G&&G.live&&!G.stKO&&!G.ch&&typeof stMenuOK=='function'&&stMenuOK()&&!(kt=='U'&&ko2Late('U'))){
    G.stKO=1;
    if(kt=='U'){const s=typeof stKickSug=='function'?stKickSug('U'):null;G.kcKO=s&&s.n!='Onside'&&typeof SK_ALL=='function'&&SK_ALL()[s.n]?s.n:'Deep'}
    else{const s=typeof stRetSug=='function'?stRetSug('U','ko'):null;G.rcKO=s&&typeof SR_ALL=='function'&&SR_ALL()[s.n]?s.n:null}}
  }catch(e){console.error(e)}
  const r=_sk.call(this,kind,kt,...a);try{if(kind=='ko'&&G&&G.ch&&G.ch.k=='kc'){G.msg="You're behind late. Kick it deep, or roll the dice with an onside kick?";ui()}}catch(e){}return r}}
 // touchbacks on kickoffs come out to the 35
 {const _ep=endPlay;endPlay=function(k,x){const ko=P&&!P.over&&P.kr&&P.krK=='ko'&&k!='td',d=G&&G.dir,own=d>0?10:110;const r=_ep(k,x);
  try{if(ko&&P.over&&G.next=='same'&&/touchback/i.test(G.msg||'')){G.nl=clamp(own+d*KO2_TB,11,109);G.msg=G.msg.replace(/\b2[05]\b/,String(KO2_TB))}}catch(e){console.error(e)}return r}}
 if(typeof koKneel=='function'){const _kn=koKneel;koKneel=function(c){const r=_kn(c);try{if(P&&P.krK=='ko'){const d=G.dir,own=d>0?10:110;G.nl=clamp(own+d*KO2_TB,11,109);G.msg=`Kneel in the end zone: touchback, ball at the ${KO2_TB}.`}}catch(e){}return r}}
 // fair catch on a kickoff: ball at the 35, or the catch spot if that's better
 kofcEnd=function(r){const d=G.dir,own=d>0?10:110,x=(r.x-own)*d<KO2_TB?own+d*KO2_TB:r.x;P.fcK=1;endPlay('tackle',x);
  const yl=Math.round(Math.abs(G.nl-own));G.msg=`Fair catch. Ball at the ${yl}.`;if(typeof xLog=='function'&&feat('pbp'))xLog(G.msg);ui()};
 // the fair catch button's tip says where the ball goes now
 if(typeof FEATS!='undefined')FEATS.forEach(f=>{if(f[1]=='kofc'||f[1]=='fcbtn')f[3]=String(f[3]).replace(/inside your 25 puts the ball at the 25/,'puts the ball at the 35')});
}
