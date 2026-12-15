'use strict';
// Real shooting percentages (Hardwood Lab). Over the years a lot of files each added their own penalty for a
// contested shot (the base chance, hands up, rim protection, height and vertical, traits, custom players...) and two
// of them each rolled their own block at the rim. Stacked together, played games ended up with layups going in about
// 40% of the time and almost a quarter of them blocked, while open mid-range shots and threes went in more than real
// ones. Lots of missed bunnies, lots of rebounds.
// Now each shot's chance is lined up with real numbers for its kind and how closely it's guarded, keeping everything
// that makes one shot better than another (the shooter's ratings, your release, moves, traits, tired legs...):
//   NBA (2023-24 averages):          at the rim ~63%, dunks ~90%, 5-14 ft ~44%, long twos ~42%, threes ~36%,
//                                    about 47% from the field overall; ~9% of shots at the rim blocked, ~1% of jumpers.
//   College (the lower college rim stays on top, so younger, lower-rated teams land near college averages):
//                                    ~44% from the field, ~34% from three, layups ~58-60%.
// Wide-open shots go in more than contested ones, as before, just not by stacked-up amounts. Blocks at the rim come
// down to real rates (both block rolls are still there, just with real odds).
// Your own shots: a GOOD release now gives you the real average for that shot (it used to land below what the CPU
// got); PERFECT is better than average, early or late is worse. A green release at the top of your jump still flies
// true. Sim the rest of the game shoots the same percentages as a game you play. Drills are unchanged.
// Switch: "Real shooting percentages" (Rules & realism). Wraps makeProb and shoot. Load it after every other file
// that wraps makeProb or shoot.
{const add=[['Rules & realism','realpct','Real shooting percentages','Shots go in at real NBA rates (college at college rates): about 63% at the rim, 44% in close, 42% from mid-range, 36% from three. Blocks at the rim come down to real rates. A good release on your shot gives you the real average.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='rules');if(c&&!c[2].split(' ').includes('realpct'))c[2]+=' realpct'}catch(e){}
const RP={
 cd:[1.5,3.25,5,7],                 // distance to the closest defender (ft) where each column below applies (in between: blended)
 off:{rim:[.15,.10,-.04,-.07],      // added to the make chance for each kind of shot (measured against 2,000+ CPU shots)
      dunk:[.12,.10,0,0],
      close:[-.055,-.065,-.06,-.065],
      mid:[-.04,-.05,-.06,-.095],
      three:[-.055,-.05,-.06,-.085]},
 col:{rim:-.17,dunk:-.03,close:-.06,mid:-.04,three:.01},   // extra for college games (on top of the lower college rim)
 blkK:.58,                          // defenders' block rating counts this much while a shot is going up
 userGood:.04,                      // your own shot: cancels the penalty a GOOD release used to leave you with
 maxD:30                            // heaves from further out are left alone
};
const rpOn=()=>feat('realpct')&&G&&!G.drill&&!G.tut&&!G.tutor;
let RP_IN=0;   // only while a shot is really going up: the CPU's choice of shot still looks at the old numbers, so it takes the same shots
function rpOff(typ,cd){const a=RP.off[typ];if(!a)return 0;const c=RP.cd;if(!(cd>c[0]))return a[0];for(let i=1;i<c.length;i++)if(cd<=c[i]){const t=(cd-c[i-1])/(c[i]-c[i-1]);return a[i-1]+(a[i]-a[i-1])*t}return a[a.length-1]}
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);try{if(!RP_IN||!rpOn()||!r||!e||!e.p||!info||info.d>RP.maxD)return r;
   const p0=r.p;let p=p0+rpOff(r.typ,r.cd==null?99:r.cd);
   if(typeof colRim=='function'&&colRim())p+=RP.col[r.typ]||0;
   // "Sim the rest" gets a smaller share of the tune-up boost (h-tune.js); give it the rest so it shoots the same
   if(G.auto&&typeof tuneOn=='function'&&tuneOn()&&typeof TUNE!='undefined')p+=(1-TUNE.autoK)*(TUNE.shotK+(r.cd>=6?TUNE.openK:0));
   // your own shot (h-pace.js takes some off it): a good release is the real average
   if(typeof PACE!='undefined'&&feat('shot3')&&!G.auto&&e.t===0&&e===G.ctl&&info.d<=40)p+=RP.userGood;
   // a green release at the top of the jump flies true (h-shot3.js): never take that away
   if(feat('jumprel')&&e.relG==='perfect')p=Math.max(p,p0);
   r.p=clamp(p,.02,.98)}catch(err){console.error(err)}return r}}
{const _s=shoot;shoot=function(e,q){if(!rpOn()||!e||!G.ent)return _s.apply(this,arguments);const sv=[];
  try{onT(opp(e.t)).forEach(d=>{const sk=d.p&&d.p.sk;if(sk&&sk.blk!=null){sv.push([sk,sk.blk]);sk.blk*=RP.blkK}});RP_IN++;return _s.apply(this,arguments)}
  finally{RP_IN--;sv.forEach(([sk,v])=>{sk.blk=v})}}}
