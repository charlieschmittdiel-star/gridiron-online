'use strict';
// A lower rim for college (Hardwood Lab, B11). College games were far too low scoring: the young rosters are rated
// lower, so they missed everything at a pro rim. Now the college game plays like a lower hoop: finishes at the rim
// and dunks go in a lot more, short and mid-range shots are easier and threes a little easier, in the games you play
// and in the simulated ones (so the scores, box scores and season stats all go up together). Pro games are unchanged.
// The rim is still drawn at the same height. Switch: "Lower college rim" (Rules & realism).
// Wraps makeProb and simAdj. Load it after h-hl.js and h-fran.js.
{const add=[['Rules & realism','colrim','Lower college rim','College games play like a lower hoop: easier layups, dunks and shots (more in close, a little from three), in played and simulated games, for much higher scores.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='rules');if(c&&!c[2].split(' ').includes('colrim'))c[2]+=' colrim'}catch(e){}
// how much easier each kind of shot gets (added to the chance it goes in)
const COLRIM={dunk:.08,rim:.12,close:.09,mid:.06,three:.035,sim:.075};
const colRim=()=>feat('colrim')&&typeof COLLEGE=='function'&&COLLEGE()&&!(G&&(G.street||G.drill||G.tut));
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);try{if(colRim()&&r&&COLRIM[r.typ]!=null)r.p=clamp(r.p+COLRIM[r.typ],.03,.98)}catch(err){}return r}}
{const _sa=simAdj;simAdj=function(o,d){const a=_sa(o,d);try{if(feat('colrim')&&typeof COLLEGE=='function'&&COLLEGE())return a+COLRIM.sim}catch(err){}return a}}
