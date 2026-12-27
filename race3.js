'use strict';
// Racing wears your car much less (Neighborhood, N2). At the speedway every brush with the wall or another car dented
// your car as hard as a crash in town, so a few laps could break it down. Now hits during a race do about a quarter of
// the damage (a big crash still costs something, and the warnings and break-downs work as before). Driving around town
// is unchanged. Wraps hdCrash. Load it after race.js, race2.js and drift.js.
const RC3={k:.25};
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){try{if(HD&&HD.rc&&imp>100)imp=100+(imp-100)*RC3.k}catch(e){}return _cr.call(this,C,imp,...a)}}
// The speedway is off the town map, so the town's road list does not cover it: without this the track drove like grass
// (most cars at 55% speed) and a full tank ran out after a lap or two. During a race the track counts as road and no
// gas is used. Driving around town is unchanged.
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car;if(!C||!HD.rc)return _cs.call(this,dt,...a);
  const gas=HCAR().gas,g=gas[C.id];HD_ROADS.push([SPW.x,SPW.y,SPW.w,SPW.h]);
  try{return _cs.call(this,dt,...a)}finally{HD_ROADS.pop();if(g===undefined)delete gas[C.id];else gas[C.id]=g}}}
