'use strict';
// Racing wears your car much less (Neighborhood, N2). At the speedway every brush with the wall or another car dented
// your car as hard as a crash in town, so a few laps could break it down. Now hits during a race do about a quarter of
// the damage (a big crash still costs something, and the warnings and break-downs work as before). Driving around town
// is unchanged. Wraps hdCrash. Load it after race.js, race2.js and drift.js.
const RC3={k:.25};
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){try{if(HD&&HD.rc&&imp>100)imp=100+(imp-100)*RC3.k}catch(e){}return _cr.call(this,C,imp,...a)}}
