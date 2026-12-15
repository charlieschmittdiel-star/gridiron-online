'use strict';
// Pickup football (3 on 3 on the real field), tightened up:
//  - Shorter sidelines that everyone actually stays inside. The street field was marked by cones at 12 and 41, but
//    the CPU's routes (an out route from 18 went to 11, and receivers kept running after their route) and ball
//    carriers ran straight past them. Now the field is 15 to 38 with chalk sidelines; routes, coverage, CPU throws
//    and CPU runners all stay inside, and you (or your runner) stepping out ends the play.
//  - Each crew plays its own way (see smini2.js for the text on the crew list):
//    Oak Ave Kids: quick game (slants, ins and curls, the ball out fast). Park Regulars: their QB scrambles when
//    nobody is open. Old College Guys: deep shots and a safety who plays deep against you.
// This file wraps trRoute, trFollow, throwAt, sfCover, drawField and SFDEF's rep and tick (sfb.js) and leaves the
// originals alone. Load it after sfb.js and smini2.js.
const SFB2={y0:15,y1:38};
const sf2On=()=>{const D=G&&G.drill;return!!(D&&D.street)};
const SF2STY=['quick','scramble','deep'];
const SF2SET={quick:['slant','in','curl'],scramble:['slant','curl','post','out','in'],deep:['go','post','curl','go'],mine:['slant','out','go','curl','post','in']};
{const _tr=trRoute;trRoute=function(n,L,y0,s,...a){const r=_tr.call(this,n,L,y0,s,...a);if(!sf2On())return r;return r.map(([x,y])=>[Math.min(x,SF_GOAL+2),clamp(y,SFB2.y0+1.5,SFB2.y1-1.5)])}}
{const _tf=trFollow;trFollow=function(w,dt,k,...a){if(!sf2On()||!w.route||w.ri==null||w.ri<w.route.length)return _tf.call(this,w,dt,k,...a);mv(w,w.x+4,clamp(w.y,SFB2.y0+2,SFB2.y1-2),w.spd*(k||1)*.85,dt)}}
{const _ta=throwAt;throwAt=function(tx,ty,...a){if(sf2On()&&G.drill.poss!='U'){ty=clamp(ty,SFB2.y0+1,SFB2.y1-1);tx=Math.min(tx,SF_GOAL+3)}return _ta.call(this,tx,ty,...a)}}
{const _sc=sfCover;sfCover=function(c,w,dt,...a){const D=G&&G.drill;if(D&&D.street&&D.deep===c&&P.b.st=='qb'){mv(c,Math.max(D.los+12,w.x+5),clamp((D.w[0].y+D.w[1].y)/2,SFB2.y0+3,SFB2.y1-3),c.spd*.8,dt);face(c,Math.PI,4,dt);return}return _sc.call(this,c,w,dt,...a)}}
{const _rp=SFDEF.rep;SFDEF.rep=function(D,...a){const r=_rp.call(this,D,...a);try{if(!D.street||D.over)return r;const u=D.poss=='U',sty=SF2STY[D.crew&&D.crew.i]||'scramble',set=SF2SET[u?'mine':sty];
  D.sty=sty;D.scr=0;D.w.forEach((w,i)=>{w.route=trRoute(set[(rnd()*set.length)|0],D.los,w.y,i?-1:1);w.ri=0});
  if(!u)D.tt=sty=='quick'?1.1+rnd()*.7:sty=='deep'?2.2+rnd()*1:1.6+rnd()*1.2;D.deep=u&&sty=='deep'?D.c[1]:null;
  if(D.cones&&D.cones.some(c=>c[1]==12)){D.cones=[];for(let x=60;x<=110;x+=10)D.cones.push([x,SFB2.y0],[x,SFB2.y1])}}catch(e){console.error(e)}return r}}
{const _tk=SFDEF.tick;SFDEF.tick=function(D,dt,...a){if(!D.street)return _tk.call(this,D,dt,...a);const b=P.b;
  if(b.st=='air'&&b.T&&b.t+dt>=b.T&&(b.ty<SFB2.y0||b.ty>SFB2.y1)){b.st='dead';return sfPlayEnd(D,'inc')}
  if(D.poss!='U'&&D.sty=='scramble'&&b.st=='qb'&&D.pt>D.tt-.5&&!D.scr){const open=D.w.map(w=>Math.min(...D.c.filter(c=>!c.fall).map(c=>dist(c,w)),9));if(Math.max(...open)<2.2){D.scr=1;P.b={st:'carry',c:D.q,x:D.q.x,y:D.q.y};D.msg='Their QB scrambles!'}}
  const r=_tk.call(this,D,dt,...a);if(G.drill!==D||D.over||D.st!='go')return r;
  const me=D.me,bb=P.b;[D.q,...D.w,D.r,...D.c].forEach(p=>{if(!p||p.park||p===me)return;p.y=clamp(p.y,SFB2.y0+.6,SFB2.y1-.6)});
  if(bb.st=='carry'&&bb.c===me&&(me.y<SFB2.y0||me.y>SFB2.y1))return sfPlayEnd(D,'out',me.x);
  if(bb.st=='qb'&&D.poss=='U'&&(D.q.y<SFB2.y0||D.q.y>SFB2.y1)){P.aim=null;return sfPlayEnd(D,'out',D.q.x)}return r}}
{const _df=drawField;drawField=function(...a){const r=_df.apply(this,a);try{if(sf2On()&&typeof gline=='function'){X.save();X.strokeStyle='#ffffffd9';X.lineWidth=4;gline(55,SFB2.y0,SF_GOAL+10,SFB2.y0);gline(55,SFB2.y1,SF_GOAL+10,SFB2.y1);X.restore()}}catch(e){}return r}}
