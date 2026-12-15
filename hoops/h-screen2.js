'use strict';
// Real screens (Hardwood Lab). Switch: "Real screens" (Moves & movement).
// Screens now work like in real basketball:
//  - Setting it: the screener runs to the on-ball defender and plants himself right at that defender's hip, on the
//    side the ball handler will go (usually toward the middle). He stops dead and stays set (a "SCREEN" tag shows over
//    him). A screener who is still moving doesn't count.
//  - The screen is a wall: defenders can't run through the set screener. The man guarding the player being screened
//    who runs into it gets hung up for a moment (longer against a big, strong screener), so the ball handler comes off
//    it open. Sharper defenders (higher difficulty) sometimes see it coming and fight over the top, which is slower. This works on you too: if you are the defender, you get stopped and slowed.
//  - Using it: dribble right past the screener's shoulder. The CPU handler does this by itself.
//  - After the screen: the screener rolls to the rim (pick and roll) or, if he can shoot threes, pops out to the
//    three-point line (pick and pop), and he's someone to pass to.
//  - Off-ball screens: the CPU (and your teammates) also set screens away from the ball, freeing a shooter, who then
//    curls toward the ball for a pass.
// How to call one: press F with the ball (as before): your best screener comes to set a ball screen for you.
// Press F again while a screen is being set to cancel it. The other team sets screens on its own, and defenders
// still switch on screens when they read it (Smarter AI).
// Wraps offAI, handlerAI, defAI, moveAll, hStep, callScreen, userControls, drawPlayer and keysHTML. Load it near the end.
{const add=[['On the court','scr2','Real screens','Screeners plant at the defender\'s hip and stand set; defenders can\'t run through them and get hung up; the screener rolls or pops after; off-ball screens free shooters. F calls one.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='move');if(c&&!/\bscr2\b/.test(c[2]))c[2]+=' scr2'}catch(e){}
const SC2={wall:2.5,goT:2.6,setT:1.7,hang:.6,offRate:.22};
const sc2On=()=>feat('scr2')&&feat('screens')&&G&&G.phase=='live'&&!G.drill;
const sc2User=e=>G&&!G.auto&&(e===G.ctl||(G.ctl2&&e===G.ctl2));
// start a screen: sc screens for the teammate f (the ball handler or an off-ball man)
function sc2Start(sc,f){if(!sc||!f||sc===f||sc.t!==f.t)return false;const d=onT(opp(f.t)).find(x=>x.man===f)||onT(opp(f.t)).slice().sort((a,c)=>dist(a,f)-dist(c,f))[0];if(!d)return false;
 sc.scr2={ph:'go',t:0,f,d,ball:G.b.st=='held'&&G.b.h===f,hit:0};sc.scr=SC2.goT+SC2.setT;sc.roll=0;return true}
// the spot: at the defender's hip, on the side the man being freed will go (toward the middle of the floor)
function sc2Spot(S){const f=S.f,d=S.d,ux=d.x-f.x,uy=d.y-f.y,l=Math.hypot(ux,uy)||1,nx=-uy/l,ny=ux/l,side=Math.sign((25-d.y)*ny+(hoopX(G.dir[f.t])-d.x)*nx*.2)||1;
 return[d.x+nx*side*1.7-ux/l*.3,d.y+ny*side*1.7-uy/l*.3]}
function sc2End(sc,roll){const S=sc.scr2;sc.scr2=null;sc.scr=0;if(!roll)return;const s=G.dir[sc.t],hx=hoopX(s);
 if((sc.p.sk.thr||50)>=70&&S&&S.ball){sc.pop={x:hx-s*23.5*Math.cos(.6),y:25+(sc.y<25?-1:1)*14,t:1.8}}else sc.roll=1.6}
// ---------- the screener, the man he frees, and the CPU ball handler ----------
{const _o=offAI;offAI=function(e,dt){try{if(sc2On()){const b=G.b,S=e.scr2;
   // the base game asked for a screen (your F, or the CPU's pick and roll): turn it into a real one
   if(!S&&e.scr>0&&!e._scrConv&&b.st=='held'&&b.h.t===e.t&&b.h!==e){e._scrConv=1;sc2Start(e,b.h)}
   if(e.scr2&&!sc2User(e)){const S2=e.scr2;S2.t+=dt;if(!G.ent.includes(S2.d)||!G.ent.includes(S2.f)||b.st=='shot'||b.st=='loose'||(b.st=='held'&&b.h.t!==e.t)||(S2.ball&&!(b.st=='held'&&b.h===S2.f))){sc2End(e,b.st=='held'&&b.h.t===e.t);return}
    if(S2.ph=='go'){const [x,y]=sc2Spot(S2);if(Math.hypot(x-e.x,y-e.y)<.8){S2.ph='set';S2.t=0;S2.x=x;S2.y=y;e.tx=e.ty=0;e.vx*=.2;e.vy*=.2;return}if(S2.t>SC2.goT){sc2End(e,false);return}return seek(e,x,y,1.1)}
    if(S2.ph=='set'){e.tx=0;e.ty=0;e.vx=0;e.vy=0;
     // he's been used (the man came past him) or it's been long enough: roll or pop
     const used=dist(S2.f,e)<3.2&&S2.hit;if(S2.t>SC2.setT||(used&&S2.t>.35)){sc2End(e,true)}return}}
   // rolling or popping after a screen
   if(e.pop&&e.pop.t>0&&!sc2User(e)){e.pop.t-=dt;if(b.st=='held'&&b.h.t===e.t&&b.h!==e)return seek(e,e.pop.x,e.pop.y,1);e.pop=null}
   if(!e.scr2)e._scrConv=e.scr>0?e._scrConv:0;
   // the man being freed off the ball: wait, then curl off the screen toward the ball
   if(!sc2User(e)&&!(b.st=='held'&&b.h===e)){const sc=onT(e.t).find(x=>x.scr2&&x.scr2.f===e&&!x.scr2.ball);if(sc){const S3=sc.scr2,s=G.dir[e.t],hx=hoopX(s);
     if(S3.ph=='go')return seek(e,e.x,e.y,.2);
     const cx=hx-s*15,cy=25+(e.y<25?-5:5);e.cut=Math.max(e.cut||0,.6);return seek(e,cx,cy,1.1)}}}}catch(err){console.error(err)}return _o(e,dt)}}
{const _h=handlerAI;handlerAI=function(e,dt){try{if(sc2On()&&!sc2User(e)){const sc=onT(e.t).find(x=>x.scr2&&x.scr2.f===e&&x.scr2.ball);
   if(sc){const S=sc.scr2;if(S.ph=='go'){e.tx=e.vx*.3;e.ty=e.vy*.3;return}
    // come off the screen: run right past the screener's shoulder, away from the defender
    if(S.ph=='set'&&!S.came){const ax=sc.x-S.d.x,ay=sc.y-S.d.y,l=Math.hypot(ax,ay)||1,s=G.dir[e.t],hx=hoopX(s);const tx=sc.x+ax/l*2.4+(hx-sc.x)*.12,ty=sc.y+ay/l*2.4+(25-sc.y)*.12;if(Math.hypot(tx-e.x,ty-e.y)<1.6){S.came=1;e.drv=Math.max(e.drv||0,.9)}else return seek(e,tx,ty,1)}}}}catch(err){console.error(err)}return _h(e,dt)}}
// CPU teams (and your teammates) also screen away from the ball now and then
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{if(!sc2On()||G.b.st!='held')return r;const h=G.b.h,k=h.t,s=G.dir[k],hx=hoopX(s);if(onT(k).some(x=>x.scr2))return r;
  if(Math.abs(h.x-hx)>34||rnd()>=dt*SC2.offRate*IQ(k))return r;
  const bigs=onT(k).filter(x=>x!==h&&!sc2User(x)&&(x.p.pos=='C'||x.p.pos=='PF')),wings=onT(k).filter(x=>x!==h&&!sc2User(x)&&(x.p.pos=='SG'||x.p.pos=='SF'||x.p.pos=='PG')&&x.man&&dist(x.man,x)<6);
  if(!bigs.length||!wings.length)return r;const w=wings.sort((a,c)=>(c.p.sk.thr+c.p.sk.mid)-(a.p.sk.thr+a.p.sk.mid))[0],sc=bigs.sort((a,c)=>dist(a,w)-dist(c,w))[0];if(dist(sc,w)<22)sc2Start(sc,w)}catch(err){console.error(err)}return r}}
// your F: call a real ball screen (F again cancels it)
{const _cs=callScreen;callScreen=function(){try{if(sc2On()&&G.poss===0&&G.b.st=='held'){const h=G.b.h,on=onT(0).find(x=>x.scr2);if(on){sc2End(on,false);say('Screen called off',.8);return}
   const c=onT(0).filter(x=>x!==h&&!sc2User(x)).sort((a,c2)=>((POS.indexOf(c2.p.pos)-POS.indexOf(a.p.pos))*3+(dist(a,h)-dist(c2,h))*.12))[0];if(c&&sc2Start(c,h)){c._scrConv=1;say(`${c.p.ln} comes to set a screen`,1)}return}}catch(err){console.error(err)}return _cs()}}
// ---------- the screen is a wall ----------
{const _ma=moveAll;moveAll=function(dt,slow){const r=_ma(dt,slow);try{if(!sc2On())return r;G.ent.forEach(sc=>{const S=sc.scr2;if(!S||S.ph!='set')return;
   onT(opp(sc.t)).forEach(d=>{const dx=d.x-sc.x,dy=d.y-sc.y,l=Math.hypot(dx,dy)||.01;if(l>=SC2.wall)return;
    // push him back out to the screener's edge and take away the part of his run that goes into the screener
    const ux=dx/l,uy=dy/l;d.x=sc.x+ux*SC2.wall;d.y=sc.y+uy*SC2.wall;const vin=d.vx*-ux+d.vy*-uy;if(vin>0){d.vx+=ux*vin;d.vy+=uy*vin}
    if(d===S.d||d.man===S.f){if(!S.hit){S.hit=1;G.ev.push('screen');const str=((sc.p.sk.str||sc.p.sk.reb||60)+(sc.p.wt||220)/4)/2;const hang=SC2.hang*clamp(str/70,.7,1.4);
      if(sc2User(d)){d.stun=Math.max(d.stun||0,hang*.6);say('Screened!',.8)}else{d.bite=Math.max(d.bite||0,hang);d.stun=Math.max(d.stun||0,hang*.5)}}d.vx*=.5;d.vy*=.5}})})}catch(err){console.error(err)}return r}}
// a defender guarding the man being screened tries to fight around it (over the top), not through it
{const _d=defAI;defAI=function(e,dt){const r=_d(e,dt);try{if(!sc2On()||sc2User(e))return r;const sc=onT(opp(e.t)).find(x=>x.scr2&&x.scr2.ph=='set'&&(x.scr2.d===e||e.man===x.scr2.f)&&dist(x,e)<4.5);
  if(sc&&!(e.bite>0)){const S=sc.scr2,f=S.f,ax=e.x-sc.x,ay=e.y-sc.y,l=Math.hypot(ax,ay)||1,tx=e.tx||0,ty=e.ty||0,into=(tx*-ax+ty*-ay)/l;
   // most defenders run into it; a sharp one sees it coming (once per screen) and goes over the top, which is slower
   if(S.read==null)S.read=rnd()<.12+.3*IQ(e.t)?1:0;
   if(into>0&&S.read){const px=-ay/l,py=ax/l,sgn=Math.sign((f.x-e.x)*px+(f.y-e.y)*py)||1,v=Math.hypot(tx,ty);e.tx=px*sgn*v*.6;e.ty=py*sgn*v*.6}}}catch(err){}return r}}
// ---------- what you see ----------
{const _dp=drawPlayer;drawPlayer=function(e){_dp(e);try{const S=e.scr2;if(!S||!sc2On()||G.auto&&!G.viewer)return;const [gx,gy]=P(e.x,e.y,0),h=ftOf(e.p)*S_()*HZ;
  CX.save();CX.font='800 11px system-ui';CX.textAlign='center';CX.textBaseline='middle';const t=S.ph=='set'?'SCREEN':'SCREEN →',w=CX.measureText(t).width+10,y=gy-h-26;
  CX.fillStyle=S.ph=='set'?'rgba(250,204,21,.92)':'rgba(15,23,42,.8)';CX.fillRect(gx-w/2,y-8,w,16);CX.fillStyle=S.ph=='set'?'#111':'#fde68a';CX.fillText(t,gx,y);
  if(S.ph=='set'){CX.strokeStyle='rgba(250,204,21,.8)';CX.lineWidth=2;CX.beginPath();CX.ellipse(gx,gy,S_()*1.4,S_()*.55,0,0,7);CX.stroke()}CX.restore()}catch(err){}}}
const S_=()=>typeof S=='number'?S:10;
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('scr2'))return h;return h+'<p class="small">Screens: press F with the ball and your best screener comes to set a screen at your defender\'s hip. Wait for the yellow SCREEN tag, then dribble right past his shoulder. F again calls it off.</p>'}}
