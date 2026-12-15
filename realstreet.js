'use strict';
// Street basketball and street soccer on the REAL game engines. The pickup games in the Neighborhood used to be small
// top-down copies (smini.js); now the park opens the real Hardwood Lab court (hoops/street.html) or the real Pitch Lab
// pitch (soccer/street.html) in a frame on top of the map, plays a half-court 2 on 2 or a street soccer game there with your career ratings
// and the crew's level, and takes the result back: the same money, fame, record and news as before (street.js). There is
// no setting to turn on and nothing to switch to; it simply happens when you start the game. If the real game cannot
// load for any reason, the old top-down version opens instead. Pickup football is not touched.
// This file wraps smStart and leaves the originals alone. Load it after smini2.js. It works in the football game's
// Neighborhood and in the town frame of Hardwood Lab and Pitch Lab (town/index.html).
const RSGPG={hoops:'hoops/street.html',soc:'soccer/street.html'};
let RSG=null;
const rsgBase=()=>/\/town\/[^/]*$/.test(location.pathname)?'../':'';
// a basketball career playing street basketball (or a soccer career playing street soccer) brings its full ratings
const rsgSame=s=>typeof TOWN!='undefined'&&((TOWN.sport=='hoops'&&s=='hoops')||(TOWN.sport=='soccer'&&s=='soc'));
{const _ss=smStart;
 smStart=function(s,c,...a){if(!RSGPG[s]||!HD||RSG||!c)return _ss.call(this,s,c,...a);
  try{if(rsgOpen(s,c,()=>_ss.call(this,s,c,...a)))return}catch(e){console.error(e);rsgClose()}
  return _ss.call(this,s,c,...a)}}
function rsgOpen(s,c,old){
 HD.pan='mini';for(const k in HDK)HDK[k]=0;
 const p=meRow()||{},sk=p.sk||{spd:60,str:60,awr:60,skl:60},tc=teamCol(0)||['#2563eb','#1e3a8a'],same=rsgSame(s);
 let src=rsgBase()+RSGPG[s];
 // (a copy opened from a folder asks for the access code on every page; hand it over like the football game does)
 if(location.protocol=='file:'){try{const d=localStorage.getItem('gddev'),k=localStorage.getItem('gdlic');if(d&&k)src+='?d='+encodeURIComponent(d)+'&k='+encodeURIComponent(k)}catch(e){}}
 const el=document.createElement('div');el.id='rsw';el.style.cssText='position:fixed;inset:0;z-index:2147482000;background:#0b1410';
 el.innerHTML='<div id="rsload" style="color:#fff;font:16px \'Trebuchet MS\',sans-serif;padding:24px">Opening the '+(s=='hoops'?'court':'pitch')+'...</div>';
 const fr=document.createElement('iframe');fr.src=src;fr.title='Street game';fr.style.cssText='border:0;width:100%;height:100%;display:block;position:absolute;inset:0';el.appendChild(fr);
 (document.getElementById('hood')||document.body).appendChild(el);
 const sty=((typeof SM2STY!='undefined'&&SM2STY[s])||[])[c.i]||null;
 RSG={s,c,fr,el,old,ready:0,done:0,
  pay:{street:1,t:'go',name:p.n||'You',pos:same?(p.pos||p.g||null):null,sk,fsk:same&&p.fsk?p.fsk:null,ht:same?(+p.ht||0):0,col:tc[0],col2:tc[1]||'#ffffff',team:(typeof TOWN!='undefined'&&TOWN.st&&TOWN.st.team)||'Your Crew',
   iq:typeof smIQ=='function'?smIQ():.7,sty,crew:{n:c.n,r:c.r}}};
 // no answer in time (the page is missing or blocked): play the old top-down game instead
 RSG.timer=setTimeout(()=>{if(RSG&&!RSG.ready)rsgAbort()},8000);
 fr.addEventListener('load',()=>{try{fr.contentWindow.focus()}catch(e){}});
 return true}
function rsgClose(){const R0=RSG;RSG=null;if(!R0)return;clearTimeout(R0.timer);if(R0.el)R0.el.remove();for(const k in HDK)HDK[k]=0;if(HD)HD.pan=null;try{window.focus()}catch(e){}}
function rsgAbort(){const R0=RSG;if(!R0)return;rsgClose();try{if(HD)R0.old()}catch(e){console.error(e)}}
addEventListener('message',e=>{const m=e.data;if(!RSG||!m||!m.street||e.source!==RSG.fr.contentWindow)return;
 try{if(m.t=='ready'){if(RSG.ready)return;RSG.ready=1;clearTimeout(RSG.timer);RSG.fr.contentWindow.postMessage(RSG.pay,'*');const l=document.getElementById('rsload');if(l)l.remove();return}
  if(m.t=='fail'){rsgAbort();return}
  if(m.t=='done'){if(RSG.done)return;RSG.done=1;const c=RSG.c;rsgClose();hdStreetDone(c,Math.max(0,+m.us||0),Math.max(0,+m.them||0),!!m.forfeit,Array.isArray(m.lines)?m.lines.slice(0,5).map(String):[])}}
 catch(x){console.error(x)}});
// the new rules, in the crew list on the map
SG.hoops.fmt='2 on 2 half court on the real Hardwood Lab court: the real dribbling, shot meter, steals, blocks, rebounds, fouls and shot clock. Checked up top after every dead ball; take it back past the arc after a steal or a defensive rebound. First to 11 points (twos and threes), or the leader when the clock runs out.';
SGKEYS.hoops='The same controls as a Hardwood Lab game (shown when you start). Esc pauses and lets you leave.';
SG.soc.fmt='2 on 2 in a street cage with the real Pitch Lab passing, shooting, tackles and fouls: no keepers, small goals, and the ball plays off the walls (no throw-ins or corners). First to 3 goals, or whoever is ahead after two short halves.';
SGKEYS.soc='The same controls as a Pitch Lab match (shown when you start). Esc pauses and lets you leave.';
