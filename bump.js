'use strict';
// Player collisions (football): players can't run through or stand inside each other. Every frame, two players who
// overlap get nudged apart a little (linemen and stronger players get moved less, the ball carrier keeps his line).
// A blocker locked up with his man, a tackle in progress, players on the ground and the tush push pile are left alone,
// so blocking, tackling and piles work like before. Loaded late: it wraps step and kickTick.
{const add=[['On the field','bump','Player collisions','Players bump into each other instead of running through or standing inside one another. Blocks, tackles and piles work like before.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='rules');if(c&&!c[2].split(' ').includes('bump'))c[2]+=' bump'}catch(e){}}
const BUMP_R=.85,BUMP_K=.55;               // closest two players can get (yards), and how much of the overlap is fixed per frame
const BUMP_BIG=/^(LT|LG|C|RG|RT|OL|DT|DE|DL)$/;
function bumpW(p,c){const str=(p.sk&&p.sk.str)||60;return(BUMP_BIG.test(p.pos||'')?1.7:/^(TE|LB|FB)$/.test(p.pos||'')?1.25:1)*(.7+str/200)*(p===c?2:1)}
function bumpSkip(a,b,c){if(a.fall||b.fall||a.gone||b.gone)return true;
 if(a.eng===b||b.eng===a||a.help===b||b.help===a||a.helper===b||b.helper===a)return true;
 const q=typeof pe2Push=='function'?pe2Push():null;if(q&&(a.tush||b.tush||a===q||b===q))return true;   // the tush push pile
 return false}
function bumpSep(){if(typeof feat!='function'||!feat('bump')||!G||!P||(G.phase!='play'&&G.phase!='kick')||P.over)return;
 const A=P.off.concat(P.def),n=A.length,c=P.b&&P.b.st=='carry'?P.b.c:null;
 for(let i=0;i<n;i++){const a=A[i];for(let j=i+1;j<n;j++){const b=A[j];let dx=b.x-a.x,dy=b.y-a.y;if(dx>BUMP_R||dx<-BUMP_R||dy>BUMP_R||dy<-BUMP_R)continue;
  let d=Math.hypot(dx,dy);if(d>=BUMP_R||bumpSkip(a,b,c))continue;
  if(d<1e-3){dx=(i&1?1:-1)*.01;dy=(j&1?1:-1)*.01;d=Math.hypot(dx,dy)}
  const wa=bumpW(a,c),wb=bumpW(b,c),s=(BUMP_R-d)*BUMP_K/d,fa=wb/(wa+wb),fb=wa/(wa+wb);
  a.x=clamp(a.x-dx*s*fa,.5,119.5);a.y=clamp(a.y-dy*s*fa,.4,52.6);b.x=clamp(b.x+dx*s*fb,.5,119.5);b.y=clamp(b.y+dy*s*fb,.4,52.6)}}
 if(c&&P.b.st=='carry'){P.b.x=c.x;P.b.y=c.y}}
{const _st=step;step=function(...a){const r=_st.apply(this,a);try{bumpSep()}catch(e){console.error(e)}return r}}
{const _kt=kickTick;kickTick=function(...a){const r=_kt.apply(this,a);try{bumpSep()}catch(e){console.error(e)}return r}}
