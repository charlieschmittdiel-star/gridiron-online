'use strict';
// A street crew that plays like people do (street soccer only, N12). The cage game used the league AI, which plays it
// straight. Now the other crew uses what works in a 2 v 2 cage with no keepers, the way a good human player would:
//  On the ball:
//   - it shoots as soon as it sees a clear line to the goal (no keepers: from distance too),
//   - against a defender in its way it picks the right skill move: a drag-back when you lunge in, a feint to the open
//     side when you stand square, a knock-on past you when it's quicker than you,
//   - when you're beaten or off balance (stunned after a missed tackle) it drives straight at goal.
//  Without the ball:
//   - its nearest man jockeys you: goal-side, a step off, matching your moves, instead of diving in,
//   - it tackles when you give it a chance: a heavy touch (the ball off your foot), when you turn your back to goal,
//     when you stand still on the ball, or right after you've been knocked off balance,
//   - the other man drops between you and the goal when he's the last one back.
// Better crews do all of it more often and more sharply. League matches are unchanged.
// Wraps carrierAI and teamAI. Load it on street.html after s-cage.js.
(function(){
if(!/street\.html/.test(location.pathname))return;
const SH={look:3.4,shotD:24,laneW:1.2,step:1.6,tk:3.2};
const shOn=e=>!!(G&&G.street&&G.phase=='live'&&!G.auto&&e&&e.t===1);
const shIQ=()=>{try{return clamp(IQ(1),.3,1)}catch(e){return .7}};
// is the line from p to the goal mouth clear of the other team?
function shLane(e){const s=G.dir[e.t],gx=goalX(s),ty=clamp(e.y,GY0+.6,GY1-.6),dx=gx-e.x,dy=ty-e.y,L=Math.hypot(dx,dy)||1;
 return !G.ent.some(o=>{if(o.off||o.t===e.t)return false;const t=((o.x-e.x)*dx+(o.y-e.y)*dy)/(L*L);if(t<=0||t>=1)return false;return Math.hypot(e.x+dx*t-o.x,e.y+dy*t-o.y)<SH.laneW})}
// a CPU move through the same skill moves you have (they read G.ctl, so point it at him for the moment)
function shSkill(e,code){const c=G.ctl;G.ctl=e;try{return skMove(code)}catch(err){return false}finally{G.ctl=c}}
{const _ca=carrierAI;carrierAI=function(e,dt){try{if(shOn(e)&&G.b.own===e){const iq=shIQ(),s=G.dir[e.t],gx=goalX(s),dG=Math.hypot(gx-e.x,34-e.y);
   // a clear look at goal: hit it
   if(dG<SH.shotD&&shLane(e)&&rnd()<dt*(2+iq*4)){e.cd.dec=0;return shoot(e,dG>14?.9:.78)}
   const D=onT(0).filter(o=>!o.off&&dist(o,e)<SH.look&&((o.x-e.x)*s>-.5)).sort((a,c)=>dist(a,e)-dist(c,e))[0];
   if(D){// he's beaten or off balance: go at goal
    if(D.stun>0){const dx=gx-e.x,dy=34-e.y,l=Math.hypot(dx,dy)||1,v=topSpd(e)*1.05;e.tx=dx/l*v;e.ty=dy/l*v;e.fa=Math.atan2(dy,dx);return}
    if(!((e.cd.am||0)>0)&&rnd()<dt*(.8+iq*2.2)){const dv=Math.hypot(D.vx||0,D.vy||0),inward=dv>.1?(((e.x-D.x)*(D.vx||0)+(e.y-D.y)*(D.vy||0))/(dist(e,D)||1))/dv:0;
     // aim him toward goal first so the move goes the right way
     e.fa=Math.atan2(34-e.y,gx-e.x);let code;
     if(dv>4&&inward>.6)code='ArrowDown';                                      // you're lunging: drag it back
     else if((e.p.sk.spd||60)>(D.p.sk.spd||60)+4&&Math.abs(D.y-e.y)>.6)code='ArrowUp';   // quicker, and there's room past you: knock it on
     else{const fx=Math.cos(e.fa),fy=Math.sin(e.fa),side=(-fy*(D.x-e.x)+fx*(D.y-e.y))>0?'ArrowLeft':'ArrowRight';code=side}  // feint away from your side
     if(shSkill(e,code))return}}}}catch(err){console.error(err)}return _ca(e,dt)}}
{const _ta=teamAI;teamAI=function(e,dt){try{if(shOn(e)){const h=G.b.own;if(h&&h.t===0){const iq=shIQ(),s=G.dir[e.t],own=goalX(-s);
    const near=onT(1).filter(o=>!o.off).sort((a,c)=>dist(a,h)-dist(c,h)),dd=dist(e,h);
    if(near[0]===e){// jockey: goal-side, a step off
     const gx=own,ux=gx-h.x,uy=34-h.y,l=Math.hypot(ux,uy)||1,tx=h.x+ux/l*SH.step+(h.vx||0)*.15,ty=h.y+uy/l*SH.step+(h.vy||0)*.15;seek(e,tx,ty,1.05);e.fa=Math.atan2(h.y-e.y,h.x-e.x);
     // a chance: ball off his foot, back turned to goal, or he's off balance
     const fx=Math.cos(h.fa||0),fy=Math.sin(h.fa||0),back=(fx*(own-h.x)+fy*(34-h.y))/l>.35,still=Math.hypot(h.vx||0,h.vy||0)<1.5;e._shIdle=still?(e._shIdle||0)+dt:0;const chance=h.stun>0||back||(e._shLoose>0)||e._shIdle>.9;
     if(dd<1.6&&chance&&rnd()<dt*SH.tk*(.5+iq))tackle(e,false);return}
    // the other man: drop between the ball and goal if he's the last one back
    const others=onT(1).filter(o=>!o.off&&o!==e);if(others.every(o=>(o.x-own)*s>(e.x-own)*s)){const tx=own+s*Math.min(10,Math.abs(h.x-own)*.45),ty=34+(h.y-34)*.4;return seek(e,tx,ty,.95)}}
   // a loose ball off your foot (a knock-on or a heavy touch) right next to him: that's his chance
   if(!G.b.own&&G.b.from&&G.b.from.t===0&&dist(e,G.b)<3)e._shLoose=.4}}catch(err){console.error(err)}
  if(e&&e._shLoose>0)e._shLoose-=dt;return _ta(e,dt)}}
})();
