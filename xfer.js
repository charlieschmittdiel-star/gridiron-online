'use strict';
// Ball exchanges (football): handoffs, pitches and laterals are animated (the giver reaches out and the ball travels
// to the new carrier's hands instead of jumping there), and a Lateral button pitches the ball back to the nearest
// teammate behind you. Also: the yellow camera-view label fades away on the sideline view. Each part has its own switch.
{const add=[['Presentation','xfera','Handoff and lateral animations','On handoffs, pitches and laterals the giver reaches out and you see the ball travel into the new ball carrier\'s hands.'],
 ['On the field','lat','Lateral button','With the ball, press T (or the Lateral button) to pitch it back to the closest open teammate behind you. Watch out: a pitch to a man with a defender right on him can come loose.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
// where they show on the Game features page
const xfCat=(id,k)=>{try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k}catch(e){}};
xfCat('run','lat');

// ---------- the ball changing hands ----------
// Who has the ball right now (the QB before he throws or hands off, otherwise the carrier).
function xfHolder(){const b=P&&P.b;if(!b)return null;if(b.st=='carry')return b.c||null;if(b.st=='qb')return P.off[0]||null;return null}
// Start the exchange: a short handoff, or a pitch that floats a little when the two are further apart.
function xfStart(g,r){const D=dist(g,r),hand=D<2.4;P.bx={g,r,t:0,T:hand?.2:clamp(.14+D*.03,.2,.5),k:hand?'hand':'pitch',D,ball:{st:'air'}};
 if(!(g.an&&g.an.k=='hand'&&g.an.t<.1))g.an={k:hand?'hand':'xpitch',t:0,d:P.bx.T+.15}}
// A handoff on a designed run is shown at the mesh: when the ball carrier runs past the QB, the QB puts the ball in his
// belly and then carries out his fake (the play itself still works exactly as before). Option and RPO plays, where the
// QB may keep it, show the exchange when it really happens.
const xfMeshOK=()=>P&&P.run&&P.b.st=='qb'&&!(P.pf&&(P.pf.opt||P.pf.rpo||P.pf.flea||P.pf.hbp))&&!P.kr;
function xfMesh(){if(P.mesh||!xfMeshOK()||P.t<.12)return;const q=P.off[0],r=P.off[P.ho||5];if(!q||!r||r===q)return;
 if(dist(q,r)<1.9||((r.x-q.x)*G.dir>.3&&dist(q,r)<3.6)){P.mesh=r;P.meshAt=P.t;xfStart(q,r);P.bx.T=.2;P.bx.k='hand'}}
{const _st=step;step=function(dt){const on=feat('xfera')&&G&&G.phase=='play'&&P&&P.b;let h0=null;
 // on a designed run the QB drifts a step toward his back's path so they meet (looks only; the QB is out of the play)
 try{if(on&&!P.mesh&&xfMeshOK()){const q=P.off[0],r=P.off[P.ho||5];if(q&&r&&r!==q&&(P.qbDr||0)<2.2&&Math.abs(r.y-q.y)>.9){const st=Math.min(5*dt,2.2-(P.qbDr||0),Math.abs(r.y-q.y)-.9);q.y+=Math.sign(r.y-q.y)*st;P.qbDr=(P.qbDr||0)+st}}}catch(e){}
 try{if(on){h0=xfHolder();const L=P.xfLast;if(L&&h0&&h0!==L&&!P.over&&!(P.mesh&&h0===P.mesh))xfStart(L,h0)}}catch(e){}
 const r=_st(dt);
 try{const x=P&&P.bx;if(x){x.t+=dt;if(x.t>=x.T)P.bx=null}
  if(on&&G.phase=='play'&&P&&!P.over){const h1=xfHolder();if(h0&&h1&&h1!==h0&&!(P.mesh&&h1===P.mesh))xfStart(h0,h1);xfMesh();P.xfLast=xfHolder();const q=P.off[0];if(P.mesh&&q&&q.an&&q.an.k=='hand'&&q.an.t<.1&&P.t-P.meshAt>.25)q.an=null}else if(P)P.xfLast=null}catch(e){console.error(e)}return r}}
const xfLive=()=>{const x=P&&P.bx;return x&&G&&G.phase=='play'&&feat('xfera')&&x.t<x.T?x:null};
// poses: the giver reaches out, the new carrier holds his hands out for it (and doesn't have it until it gets there)
{const _po=pose;pose=function(p,t,line){const ps=_po(p,t,line);try{const x=xfLive();if(x&&ps&&ps.A){
  if(p===x.r){ps.A=[[[.7,7.4],[1.5,8.1]],[[1.1,7.1],[2.1,7.6]]];ps.ball=-1}
  else if(p===x.g){if(x.k=='hand'){ps.A[1]=[[1.6,6.6],[2.9,6.2]]}else{const k=x.t/x.T;ps.A=[[[.8,7.6],[1.9+k*.6,8.2]],[[1.1,7.3],[2.4+k*.6,7.8]]]}ps.ball=-1}}
  const m=P&&P.mesh;if(m&&G.phase=='play'&&P.b.st=='qb'&&feat('xfera')&&!(x&&x.t<x.T)){if(p===P.off[0])ps.ball=-1;else if(p===m){ps.A[1]=[[-.1,6.5],[.9,7]];ps.ball=1}}}catch(e){}return ps}}
// the ball in flight is drawn right after the new carrier (works in the sideline and player cameras)
function xfDraw(x,now){const k=Math.min(1,x.t/x.T),e=k*k*(3-2*k),g=x.g,r=x.r,bx=g.x+(r.x-g.x)*e,by=g.y+(r.y-g.y)*e,
 z=1.1+(x.k=='pitch'?Math.sin(Math.PI*k)*Math.min(1.6,.4+x.D*.12):Math.sin(Math.PI*k)*.15);const s=P2(bx,by,z),kk=scY(by);drawBall(s,kk,x.ball,now)}
{const _sp=sprite;sprite=function(p,t){const r=_sp(p,t);try{const x=xfLive();if(x&&p===x.r)xfDraw(x,t)}catch(e){}return r}}

// ---------- the lateral ----------
// A pitch backward (or straight across): to the closest teammate who is behind you and not blocking someone, preferring
// the one with nobody near him. It's a lateral, not a pass, so it can be done anywhere on the field.
const latMine=()=>{try{if(!G||!P||G.phase!='play'||P.over||!feat('lat')||G.poss!='U'||P.b.st!='carry')return null;if(typeof autoMode=='function'&&autoMode())return null;const c=P.b.c;if(!c||c.fall)return null;
 if(CAR()&&c!==careerMe())return null;if(!P.off.includes(c)&&!P.def.includes(c))return null;return c}catch(e){return null}};
function latTarget(c){const side=P.off.includes(c)?P.off:P.def,opp=side===P.off?P.def:P.off,fw=side===P.off?G.dir:-G.dir;let best=null,bs=1e9;
 side.forEach(t=>{if(t===c||t.fall||t.gone||t.eng||(t.stun||0)>.3)return;const dd=dist(t,c);if(dd<1.2||dd>14||(t.x-c.x)*fw>.3)return;
  const th=opp.filter(p=>!p.eng&&!p.fall&&dist(p,t)<3).length;const s=dd+th*3;if(s<bs){bs=s;best=t}});return best}
function latDo(){const c=latMine();if(!c)return;if((P.latCd||0)>P.t)return;const t=latTarget(c);if(!t){G.msg='Nobody behind you to pitch it to.';return}
 P.latCd=P.t+.4;const opp=P.off.includes(c)?P.def:P.off,close=opp.some(p=>!p.eng&&!p.fall&&dist(p,t)<1.2),far=dist(c,t)>9;
 if((close&&rnd()<.2)||(far&&rnd()<.05)){if(typeof looseStart=='function'){G.msg='The pitch is off target - LOOSE BALL!';looseStart(t,'lat');return}}
 P.b.c=t;P.rusher=t;if(typeof sRec=='function'&&!P.rec)sRec(t,'ra');t.jk=0;G.msg='LATERAL!';if(typeof sfx=='function')try{sfx('catch')}catch(e){}if(typeof xLog=='function'&&feat('pbp'))try{xLog(`Lateral to ${typeof xNm=='function'?xNm(t):t.pos}!`)}catch(e){}}
{const _h=hit;hit=function(k){if(k=='l'&&feat('lat')&&$('modal').hidden&&latMine()){latDo();return}return _h(k)}}
// the key (T on the recommended layout, L on the classic one; it can be changed on the Controls page)
if(typeof KA!='undefined'&&!KA.some(a=>a[0]=='lat')){const i=KA.findIndex(a=>a[0]=='slide');KA.splice(i<0?KA.length:i,0,['lat','car','Lateral (pitch it back)','l','t',['l']])}
if(typeof kbCss=='function'&&typeof kbEl!='undefined'){const _kc=kbCss;kbCss=function(...a){const r=_kc.apply(this,a);try{const ac=KA.find(x=>x[0]=='lat');if(kbEl&&ac)kbEl.textContent+=`\nbody.desk #mv[data-c="car"] [data-k="l"]::before{content:"${KN(kbBind(ac))}"}`}catch(e){}return r};try{kbCss()}catch(e){}}
// the on-screen button sits with the other moves while someone is there to take the pitch
{const _mb=moveBar;moveBar=function(...a){const r=_mb.apply(this,a);try{const el=$('mv');if(el){const b=el.querySelector('[data-k="l"]'),c=latMine(),ok=c&&latTarget(c);
  if(ok&&!b&&el.querySelector('button'))el.insertAdjacentHTML('beforeend','<button data-k="l">Lateral</button>');else if(!ok&&b)b.remove()}}catch(e){}return r}}
// the tip for the ball carrier mentions it
try{if(typeof TIPS=='object'&&TIPS.carry){const _c=TIPS.carry;TIPS.carry=()=>{const s=_c();if(!feat('lat')||(typeof TOUCH=='function'&&TOUCH()))return s;let k='T';try{k=KN(kbBind(KA.find(x=>x[0]=='lat')))}catch(e){}return s+` ${k} pitches it back (lateral).`}}}catch(e){}

// ---------- camera view label ----------
// "Sideline view · Tab to switch" used to stay on screen in the sideline view (its timer only ran in the player
// cameras). It now fades out after a couple of seconds in every view.
if(typeof pcLabel=='function'){let lt=0;const _pl=pcLabel;pcLabel=function(...a){const now=performance.now()/1000,dt=lt?Math.min(.1,now-lt):0;lt=now;try{if(typeof PC=='object'&&!PC.on&&PC.msgT>0)PC.msgT-=dt}catch(e){}return _pl.apply(this,a)}}
