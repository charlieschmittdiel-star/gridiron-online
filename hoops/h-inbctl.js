'use strict';
// You throw your own inbounds (Hardwood Lab, B10; franchise and college, not career). When your team inbounds the
// ball you control the inbounder once he reaches the line:
//  - W/A/S/D picks who to throw it to (the ringed teammate; with nothing held it rings the best open man),
//  - E or Space throws it to him, Q lobs it, 1-5 throws to that position,
//  - your teammates work to get open while you look. You have 5 seconds; after that he throws it to the best open
//    man for you (no violation).
// The control then goes to whoever catches it. In career mode (and when the computer plays your team) inbounds are
// automatic as before. Switch: "Throw your own inbounds" (Controls). Needs "Real inbounds".
// Wraps inbThrow, inbReceiver, hKey, userControls and drawHUD. Load it after h-oob.js.
{const add=[['Controls','inbctl','Throw your own inbounds','Franchise and college: on your inbounds you control the inbounder. W/A/S/D picks the teammate, E or Space throws, Q lobs, 1-5 throws to that position. 5 seconds, then he throws it for you.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='ctl');if(c&&!c[2].split(' ').includes('inbctl'))c[2]+=' inbctl'}catch(e){}
const IC={limit:5};
// is this inbound yours to throw?
function icMine(){const b=G&&G.b;return !!(b&&b.st=='inb'&&b.k===0&&b.at&&feat('inbctl')&&typeof inbOK=='function'&&inbOK()&&!G.auto&&!(typeof CAREER=='function'&&CAREER())&&G.phase=='live')}
// the teammate you're pointing at (or the best open man)
function icPick(b){const e=b.e,T=onT(0).filter(r=>r!==e&&!r.fouledOut&&!r.off);if(!T.length)return null;const mv=moveVec();
 if(mv){let best=null,bs=-1e9;T.forEach(r=>{const dx=r.x-e.x,dy=r.y-e.y,d=Math.hypot(dx,dy)||1,c=(dx*mv[0]+dy*mv[1])/d;const s=c*10-d*.04+Math.min(openness(r),8)*.15;if(s>bs){bs=s;best=r}});if(best)return best}
 return b.pick&&T.includes(b.pick)?b.pick:inbReceiver(b)}
{const _ir=inbReceiver;inbReceiver=function(b){if(b&&b.icTo&&!b.icTo.off&&!b.icTo.fouledOut)return b.icTo;return _ir(b)}}
{const _it=inbThrow;inbThrow=function(){const b=G&&G.b;try{if(b&&b.st=='inb'&&b.at&&!b.icTo&&icMine()){b.ict=(b.ict||0);if(b.ict<IC.limit)return false;   // waiting for you
    b.icTo=inbReceiver(b);say('5 seconds: he throws it in',1)}}catch(err){console.error(err)}
  const to=b&&b.icTo,lob=b&&b.icLob,e=b&&b.e;let r;
  if(lob&&to&&e){G.b={st:'held',h:e,x:e.x,y:e.y,z:3};passTo(e,to,true);if(G.b.st=='pass'){G.b.inb=1;G.asst=null;onT(1).forEach(d=>{if(rnd()<.8)d.cd.ic=G.b.T+.2})}r=true}else r=_it();
  try{if(r&&to&&!G.auto&&!(typeof CAREER=='function'&&CAREER()))G.ctl=to}catch(err){}return r}}
function icThrow(r,lob){const b=G.b;if(!icMine()||!r)return;b.icTo=r;b.icLob=!!lob;b.w=99;inbThrow()}
{const _hk=hKey;hKey=function(code,down){try{if(icMine()){const b=G.b;
   if(!down)return;if(code=='KeyE'||code=='Space'){icThrow(b.pick||icPick(b),false);return}if(code=='KeyQ'){icThrow(b.pick||icPick(b),true);return}
   if(/^Digit[1-5]$/.test(code)){const pos=POS[+code[5]-1],r=onT(0).find(x=>x!==b.e&&!x.off&&(typeof ppOf=='function'?ppOf(x):x.p.pos)==pos);if(r)icThrow(r,false);return}
   if(code=='Tab'||code=='KeyF'||code=='KeyR')return}}catch(err){console.error(err)}return _hk(code,down)}}
// the inbounder stands on the line; W/A/S/D only points at a teammate
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{if(icMine()){const b=G.b;b.ict=(b.ict||0)+dt;b.pick=icPick(b);G.ctl=b.e}}catch(err){console.error(err)}return r}}
{const _dh=drawHUD;drawHUD=function(){_dh();try{if(!icMine()||G.paused||G.rp)return;const b=G.b,r=b.pick;CX.save();
  if(r){const q=P(r.x,r.y,0),rx=Math.max(12,S*1.4);CX.strokeStyle='#38bdf8';CX.lineWidth=3;CX.beginPath();CX.ellipse(q[0],q[1],rx,rx*.45,0,0,7);CX.stroke();
   const e=b.e,a=P(e.x,e.y,4);CX.setLineDash([6,5]);CX.strokeStyle='rgba(56,189,248,.6)';CX.lineWidth=2;CX.beginPath();CX.moveTo(a[0],a[1]);const c=P(r.x,r.y,4);CX.lineTo(c[0],c[1]);CX.stroke();CX.setLineDash([])}
  const left=Math.max(0,IC.limit-(b.ict||0)),t=`Inbound · W/A/S/D pick a man · E or Space throw · Q lob · 1-5 position · ${left.toFixed(1)}s`;
  CX.font='700 13px system-ui';CX.textAlign='center';CX.textBaseline='middle';const w=Math.min(VW-20,CX.measureText(t).width+26);CX.fillStyle='rgba(15,23,42,.88)';CX.fillRect(VW/2-w/2,VH-112,w,26);
  CX.fillStyle=left<1.5?'#fca5a5':'#fde68a';CX.fillText(t,VW/2,VH-99,VW-30);CX.restore()}catch(err){}}}
