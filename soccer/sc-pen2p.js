'use strict';
// Penalties for two (2-player couch mode, and the save rule online uses too): one shoots, the other is in goal, in a
// match and in a cup shootout.
//  - Player 1 has W A S D and Space, Player 2 the arrows and / (their shoot key). Each only moves their own man.
//  - Both look at the same screen, so nobody's choice is drawn: the shooter counts from the middle (one press: a side, two:
//    the corner, sc-set3.js's five spots), the keeper only sees that a pick was made. A pick in goal can't be changed.
//  - Without a pick the keeper goes where the stick or arrows are held when the ball is kicked, else he stays.
// It is always the FC-style penalty, also with that switch off: the old one only knows one person. In a career you still
// only shoot yourself when you are the taker, and your keeper is the computer's.
// Wraps penStart, penFC, penKey, penGo and penHUD. Loaded after sc-cam4.js (its A / D in the penalty camera).
const PEN2K={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',Slash:'Space'};
const pen2On=()=>!!(COUCH&&G&&G.ctl2&&!G.auto&&!G.drill&&!G.tut);
// a keeper somebody steers dives to side d (-1, 0, 1; in the pitch's y): is it a save? penGo picked a dive for a computer
// keeper, this settles it again (also called by online/cvsoccer.js)
function penSave(pn,d){
 const b=G.b,S=b.shot,gk=pn.gk,T=pn.T,ty=34+b.vy*T,tz=.1+b.vz*T-4.9*T*T,o=ty-34,hi=Math.max(0,tz-1.55);let goal=false;
 if(pn.on){if(d===0)goal=!(Math.abs(o)<1.05+(T>.5?.4:0)&&tz<2);
  else if(Math.sign(o)===d&&Math.abs(o)>=.6)goal=Math.abs(o)>1.7+(gk.p.sk.div||60)/100*1.3+Math.max(0,T-.38)*2.4-hi*1.1;
  else goal=!(Math.abs(o)<.7&&T>.55&&rnd()<.35)}
 pn.goal=goal;if(S){S.goal=goal;S.user3=0}   // (it is settled now, so the check at the line trusts it)
 gk.dive=d?{ty:pn.on&&!goal&&Math.sign(o)===d?ty:34+d*2.9,T:.42,t:0}:null}
{const _ps=penStart;penStart=function(...a){const r=_ps.apply(this,a);if(pen2On()&&G.pen&&!G.pen.fc)penFC(G.pen);return r}}
// pn.c2: two people; pn.kp: who is in goal (0 Player 1, 1 Player 2, null the computer)
{const _pf=penFC;penFC=function(pn){const r=_pf(pn);if(!pen2On())return r;const k=pn.e.t;
 pn.c2=1;pn.kp=pn.gk&&(pn.gk.t===1||!spCar())?pn.gk.t:null;pn.user=k===1||pn.user=='shoot'?'shoot':pn.kp!=null?'keep':null;
 if(pn.user=='shoot'){pn.s3i=2;pn.ay=34}if(k===1)G.ctl2=pn.e;return r}}
{const _pk=penKey;penKey=function(code,down){const pn=G.pen;if(!pn||!pn.c2)return _pk(code,down);
 const who=PEN2K[code]?1:0,c=PEN2K[code]||code;
 if(pn.user=='shoot'&&pn.e.t===who)return _pk(c,down);
 if(pn.kp!==who||!down||pn.st!='wait'||pn.dv!=null)return;
 const s=c4PenDir(),d=c=='KeyW'?-1:c=='KeyS'?1:c=='Space'?0:s&&c=='KeyA'?-s:s&&c=='KeyD'?s:null;
 if(d!=null){pn.dv=d;pn.early=pn.ru>0?0:1}}}
function pen2Held(who){
 if(who===0){const v=moveVec();return v&&Math.abs(v[1])>.5?Math.sign(v[1]):0}
 const v=p2Vec(),y=v?v[1]+v[0]*c4PenDir():0;return Math.abs(y)>.5?Math.sign(y):0}
{const _pg=penGo;penGo=function(){const pn=G.pen;if(!pn||!pn.c2||pn.st!='wait'||pn.kp==null)return _pg();
 if(pn.dv==null)pn.dv=pen2Held(pn.kp);const r=_pg();if(pn.user=='shoot'&&pn.st!='wait')penSave(pn,pn.dv);return r}}
{const _ph=penHUD;penHUD=function(){const pn=G&&G.pen;if(!pn||!pn.c2||!pn.user||pn.st!='wait')return _ph();
 const cam=c4PenDir(),by=G.so?182:124,K=w=>w?[cam?'← or →':'↑ or ↓','the / key']:[cam?'A or D':'W or S','Space'],L=[];CX.save();
 if(pn.user=='shoot'){const k=pn.e.t,gx=goalX(G.dir[k]);
  PEN3Y.forEach((y,i)=>{const q=P(gx,y,1),on=pn.kp==null&&i===pn.s3i;CX.strokeStyle=on?'#fb923c':'rgba(250,204,21,.7)';CX.lineWidth=on?3.5:2;CX.beginPath();CX.arc(q[0],q[1],on?11:6,0,7);CX.stroke()});
  if(pn.hold)spBar(pn.e,Math.min(1,pn.hold.t/PEN_PT),.93);
  L.push(`Player ${k+1} shoots: ${K(k)[0]} once for the side, twice for the corner · hold ${K(k)[1]} for power, let go`)}
 if(pn.kp!=null)L.push(`Player ${pn.kp+1} in goal: `+(pn.dv!=null?'ready ✓':`${K(pn.kp)[0]} to dive, ${K(pn.kp)[1]} to stay up`)+(pn.user=='shoot'?' · nobody sees what you pick':''));
 L.forEach((t,i)=>spBanner(t,by+i*34));CX.restore()}}
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;return _kh()+(COUCH&&feat('p2')?`<table class="t"><tr><th colspan="2">Penalties with two players</th></tr>${r('Player 1: pick a side, then hold to shoot (or stay up in goal)','W A S D, Space')}${r('Player 2: the same','Arrows, /')}</table>`:'')}}
