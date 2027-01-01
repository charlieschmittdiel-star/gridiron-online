'use strict';
// Gridiron Lab (football): the big playbook, defense. About 60 extra calls: zone shells, man coverage, blitzes, fronts that
// really line up differently (3-4, Bear, wide ends, five on the line), and calls for the goal line and the last minutes.
// Comes with plays6.js (the same switch). Load it right after that file. Wraps matchFormation, cpuDef and fdPick.
//
// A defense is one line in D6DEF:  name: [the eleven jobs, tags, what it is for]
//  The jobs are for DE DT DT DE, LB LB LB, CB CB, S S (players 0-10), each:  job@depth,spot
//   r rush   st rush with a stunt   s spy the quarterback   m3 man on receiver 3   z7:19 zone 7 yards deep at 19 (z15:9:8: 8 yards wide)
//   @depth         how deep he lines up (left out: the usual spot)
//   @depth,spot    ... and he stays at that spot. Without a spot he goes where the offense's formation puts him (matchFormation)
// Pressure, as measured: each of the five linemen takes one rusher in order across the line, so five rushers are all blocked
// unless they come wide (an end inside, a linebacker outside him), and with six the third one across is free. Close to the
// line he gets there before anybody can throw (Double A with its linebackers at 1.3 yards sacked him 79% of the time).
// Extra rushers don't stop runs as such: the two inside gaps do, and men 3 to 6 yards deep who can come up.
// The CPU picks from the book it always had and then often swaps the call for one of these that does the same job (d6Cousin).

const D6T={B:'Base',R:'Run stop',S:'Short yardage',P:'Pass defense',L:'3rd and long',b:'Blitz',G:'Goal line',V:'Prevent',2:'2-minute',Y:'Spy',Z:'Red zone'};
if(typeof DTAGS!='undefined'&&!DTAGS.includes('Red zone'))DTAGS.push('Red zone');
const D6DEF={
 // --- zone ---
 'Cover 2 Sink':['r r r r z7:18 z9:26.5 z7:35 z9:8@5 z9:45@5 z17:15 z17:38','PL','The corners sink under the deep outs. Gives up the flat on purpose.'],
 'Cover 2 Invert':['r r r r z7:18 z8:26.5 z7:35 z16:9@7 z16:44@7 z5:10@8 z5:43@8','PB','Corners bail deep, safeties come down into the flats. Looks like something else.'],
 'Trap 2':['r r r r z7:19 z8:26.5 z7:34 z4:10@4 z4:43@4 z16:14@12 z16:39@12','PB','The corners sit on the quick outs and wait for a mistake.'],
 'Cover 3 Sky':['r r r r z6:17 z7:26.5 z6:36 z15:9@7 z15:44@7 z4:40@6,37 z15:26.5@13,26.5','BR','Three deep, and a safety down by the line to help with the run.'],
 'Cover 3 Cloud':['r r r r z7:19 z7:26.5 z7:34 z5:8@4 z15:44@8 z15:10@12,14 z15:26.5@13,30','PB','The left corner squats in the flat with a safety over the top of him.'],
 'Cover 3 Buzz':['r r r r z4:10 z7:26.5 z7:36 z15:9@7 z15:44@7 z8:20@10,19 z15:26.5@13,26.5','PB','A safety drops into the middle late. Takes away the slant and the dig.'],
 'Cover 3 Press':['r r r r z6:17 z7:26.5 z6:36 z15:9@2 z15:44@2 z6:40@9 z15:26.5@14,26.5','PB','It looks like man. It is three deep.'],
 'Cover 4 Quarters':['r r r r z7:16 z7:26.5 z7:37 z15:9:8@7 z15:44:8@7 z12:20:8@10 z12:33:8@10','BP','Four across the back, and the safeties still come up for the run.'],
 'Cover 4 Flat':['r r r r z4:11 z8:26.5 z4:42 z15:9:8@6 z15:44:8@6 z14:20:8@11 z14:33:8@11','P2','Four deep with the flats covered. The middle is the soft spot.'],
 'Cover 6':['r r r r z6:13 z7:26.5 z7:35 z15:9:8@7 z5:45@5 z15:21:9@12 z16:39:10@13','PBL','Quarters on the left, Cover 2 on the right.'],
 'Cover 8':['r r r r z7:18 z7:26.5 z6:40 z5:8@5 z15:44:8@7 z16:14:10@13 z15:32:9@12','PBL','Cover 2 on the left, quarters on the right.'],
 'Tampa 2 Deep':['r r r r z7:18 z17:26.5:9@5 z7:35 z6:8@5 z6:45@5 z19:13:10@15 z19:40:10@15','PL2','The middle linebacker runs all the way down the seam.'],
 'Robber Zone':['r r r r z6:18 z6:27 z6:36 z16:9@7 z16:44@7 z10:26.5:8@9,26.5 z17:26.5:11@15,26.5','PL','A safety lurks at 10 yards and steals the dig.'],
 'Drop 8 Zone':['r r r z6:12@1 z7:19 z7:26.5 z7:34 z6:45@5 z15:8:9@7 z16:20:9 z16:35:9','PL2','Three rush and eight drop. There is nowhere to throw, and plenty of time to look.'],
 'Drop 8 Cover 4':['r r r z8:38@1 z8:15 z9:23 z9:31 z15:9:8@8 z15:44:8@8 z16:20:8@13 z16:33:8@13','PL2','Three rush, four deep, four under.'],
 // --- man ---
 'Cover 1 Robber':['r r r r m5 z7:26.5 m4 m1@3 m2@3 m3@7 z11:26.5:9@11,26.5','BP','Man across the board with a safety sitting in the middle waiting for a crosser.'],
 'Cover 1 Press':['r r r r m5 z7:26.5 m4 m1@1.4 m2@1.4 m3@5 z16:26.5:12@14,26.5','PB','Corners right in their faces.'],
 'Cover 1 Off':['r r r r m5 z7:26.5 m4 m1@8 m2@8 m3@9 z17:26.5:12@15,26.5','BP','Man coverage with a cushion. Nobody gets behind it, the hitch is there.'],
 'Cover 1 Double':['r r r r m5 m4 m3 m1@2 m2@3 m1@10 z16:30:12@14','PL','Two men on their best receiver on the left. The rest is man to man.'],
 'Two Man Press':['r r r r m5 m4 m3 m1@1.4 m2@1.4 z17:14:10@14 z17:39:10@14','PL','Press man underneath with two safeties deep.'],
 'Two Man Spy':['r r r s@1 m5 m4 m3 m1@2 m2@2 z17:14:10@14 z17:39:10@14','YPL','Two deep, man underneath, and an end who never takes his eyes off the quarterback.'],
 'Man Drop 8':['r r r z6:26.5@1 m5 z7:22 m4 m1@3 m2@3 m3@6 z16:26.5:12@15,26.5','PL','Three rush, two men rob the middle.'],
 'Dime Man':['r r r r m5 z9:26.5@6 m4@5 m1@3 m2@3 m3@6 m4@8','PL','Everybody has a man, and the middle linebacker drops under the crossers.'],
 'Quarters Man':['r r r r m5 z6:26.5 m4 m1@6 m2@6 m3@10 z14:33:10@12','PB','Man on the outside, a safety over the tight end.'],
 // --- blitzes ---
 'Mike Blitz':['r@1,20.5 r@1,24 r@1,29 r@1,32.5 m5 r@1.5,26.5 m4 m1@4 m2@4 m3@8 z16:26.5:12@14,26.5','bB','The middle linebacker comes straight up the gut.'],
 'Will Blitz':['r r r r r@1.9,20 m5 m4 m1@4 m2@4 m3@8 z16:26.5:12@14,26.5','bB','The weak side linebacker comes off the left edge.'],
 'Sam Blitz':['r r r r m5 z7:26.5 r@1.5,35.8 m1@4 m2@4 m3@8 m4@9','bR','The strong side linebacker comes off the right edge.'],
 'Double A Blitz':['r r@1,23.8 r@1,29.2 r r@2,25.8 r@2,27.2 m5 m1@3 m2@3 m3@7 m4@9','bL','Two linebackers in the face of the center. Somebody gets a free run.'],
 'Double A Bluff':['r@1,20 r@1,23.3 r@1,29.7 r@1,33 z8:20@1.3,25.6 z8:33@1.3,27.4 z6:38 z15:9@7 z15:44@7 z7:13@8 z15:26.5@14,26.5','PL','Looks like the whole house is coming, and then they drop.'],
 'Cross Dog Blitz':['r r@1,24.8 r@1,28.2 r r@2.6,28.5 r@2.6,24.5 m5 m1@3 m2@3 m3@7 m4@9','bL','Two linebackers cross on the way in.'],
 'Edge Blitz Lt':['r@1,22.5 r r r r@1.6,18.3 m5 m4 m1@4 m2@4 m3@8 z16:26.5:12@14,26.5','bB','One extra rusher around the left end.'],
 'Edge Blitz Rt':['r r r r@1,30.5 m5 z7:26.5 r@1.2,35.3 m1@4 m2@4 m3@8 z16:26.5:12@14,26.5','bB','One extra rusher around the right end.'],
 'Both Edges Blitz':['r@1,22.5 r r r@1,30.5 r@1.3,18 m5 r@1.3,35.5 m1@3 m2@3 m3@7 m4@9','bL','Both edges at once. Keep the quarterback in there.'],
 'Safety Blitz Lt':['r r r r m5 z7:26.5 m4 m1@4 m2@4 r@4,18 z16:26.5:12@14,26.5','bR','The left safety creeps down and comes.'],
 'Safety Blitz Rt':['r r r r m5 z7:26.5 m4 m1@4 m2@4 z16:26.5:12@14,26.5 r@4,35','bR','The right safety creeps down and comes.'],
 'Slot Blitz':['r r r r m5 z7:26.5 r@3 m1@4 m2@4 m3@7 m4@9','bL','The man over the slot leaves him and goes for the quarterback.'],
 'Corner Blitz Rt':['r r r r m5 z16:26.5:12 m4 m1@3 r@2 m3@7 m2@12','bR','The right corner comes off the edge, the safety takes his man.'],
 'Overload Blitz Lt':['r@1,20.5 r@1,24.3 r@1,27.5 r r@1.8,18 r@1.9,22.5 m5 m1@3 m2@3 m3@7 z15:30:12@13,28','bL','More rushers on the left than they have blockers.'],
 'Overload Blitz Rt':['r r@1,25.5 r@1,28.7 r@1,32.5 m5 r@1.3,30.5 r@1.3,35.2 m1@3 m2@3 z15:23:12@13,25 m4@9','bL','More rushers on the right than they have blockers.'],
 'Zone Blitz Lt':['r r r z5:38@1 r@2,18.5 r@3,25 z7:30 z15:9@7 z15:44@7 z7:20@9 z15:26.5@14,26.5','bL','The blitz comes from the left and the right end drops under the slant.'],
 'Zone Blitz Rt':['z5:15@1 r r r z7:23 r@3,28 r@2,34.5 z15:9@7 z15:44@7 z15:26.5@14,26.5 z7:34@9','bL','The blitz comes from the right and the left end drops out.'],
 'Fire Zone Mike':['r r r z5:39@1 z7:17 r@2.5,26.5 r@2.5,32 z15:9@7 z15:44@7 z7:27@9,24 z15:26.5@14,28','bB','Five come, three deep, three under. Safe for a blitz.'],
 'Sim Pressure':['r r r z6:36@1 z6:17 r@1.5,24.6 z7:28@1.5,28.4 z15:9@7 z15:44@7 z7:19@9 z15:26.5@14,26.5','PL','Only four come. They just aren\'t the four you think.'],
 'Zero Blitz':['r r r r r@1.6,25.6 r@1.6,27.4 m5 m1@1.5 m2@1.5 m3@5 m4@6','bSZ','Six come and nobody is deep. Hit him now or chase it.'],
 'Engage Eight':['r@1,20 r@1,23.8 r@1,29.2 r@1,33 r@1.5,17 r@1.5,26.5 r@1.5,36 m1@2 m2@2 r@2.5,25 m3@4','bGS','Eight men at the quarterback. All or nothing.'],
 // --- four rushers, with a trick up front ---
 'Tackle Twist':['r st st r z7:19 z7:26.5 z7:34 z15:9@7 z15:44@7 z6:36@9 z15:26.5@13,26.5','BP','The two tackles loop around each other. Cover 3 behind it.'],
 'End Stunts':['st r r st z7:19 z9:26.5 z7:34 z5:8@5 z5:45@5 z16:15 z16:38','PL','Both ends loop inside. Cover 2 behind it.'],
 'Stunt Man':['st r st r m5 z7:26.5 m4 m1@3 m2@3 m3@7 z16:26.5:12@14,26.5','PL','Loops up front and man coverage behind them.'],
 // --- fronts ---
 '3-4 Cover 3':['r@1,22 r@1,26.5 r@1,31 r@1.2,35.5 z6:16@1.5,18 z7:23@4,24.5 z7:30@4,28.7 z15:9@7 z15:44@7 z6:38@9 z15:26.5@13,26.5','PB','Three big men, four linebackers, three deep.'],
 '3-4 Man':['r@1,22 r@1,26.5 r@1,31 r@1.2,35.5 m5@4,23.5 z7:26.5@4,28 m4 m1@3 m2@3 m3@7 z16:26.5:12@14,26.5','BP','The 3-4 front with man coverage.'],
 '3-4 Blitz':['r@1,22 r@1,26.5 r@1,31 r@1.2,35 r@1.4,18 m5 m4 m1@3 m2@3 m3@7 z16:26.5:12@14,26.5','bL','Both outside men come off the edge.'],
 'Wide Nine':['r@1,18.5 r@1,24.3 r@1,28.7 r@1,34.5 z7:19 z7:26.5 z7:34 z5:8@5 z5:45@5 z16:15 z16:38','PL','The ends line up way outside and sprint. The middle is open to run.'],
 'Bear Front':['r@1,19.5 r@1,24.3 r@1,28.7 r@1,33.5 m5@4,22.5 z4:26.5@3,26.5 m4@4,31 m1@4 m2@4 m3@7 z8:28:9@7,29','RS','A lineman over every gap and a linebacker right behind them. Nobody runs up the middle.'],
 '4-6 Run Stop':['r r r r r@1.9,24.3 r@1.9,28.7 m5@4 m1@3 m2@3 m3@6 m4@7','RS','Both inside linebackers shoot the gaps and both safeties come down. Made to kill the run.'],
 '5-2 Run Stop':['r@1,20.5 r@1,24 r@1,29 r@1,32.5 m5@3.5 r@1.4,26.5 m4@3.5 m1@4 m2@4 m3@6 z13:26.5:12@11,26.5','RS','Five on the line, two right behind them.'],
 'Run Fill Zone':['r r r r z4:19@4 z4:26.5@3.5 z4:34@4 z14:9@6 z14:44@6 z4:36@6,34 z13:26.5:12@11,26.5','RB','Linebackers step up first and ask questions later. Play action hurts.'],
 'Contain':['r@1,18.8 r r r@1,34.2 z5:15 s@4,26.5 z5:38 z15:9@7 z15:44@7 z7:20@9 z15:26.5@13,26.5','YB','Wide ends and a spy. He stays in the pocket.'],
 'Spy Zone':['r r r r z7:18 s@5 z7:35 z15:9@7 z15:44@7 z7:38@9 z15:26.5@14,26.5','YP','Three deep, and one man with nothing to do but watch the quarterback.'],
 // --- red zone, goal line ---
 'Red Zone 2':['r r r r z5:18@3 z7:26.5@4 z5:35@3 z4:8@3 z4:45@3 z9:16:7@8 z9:37:7@8','ZP','Everything is shorter down here, so the whole shell moves up.'],
 'Red Zone 4':['r r r r z4:14@3 z5:26.5@3 z4:39@3 z8:9:6@5 z8:44:6@5 z8:20:6@7 z8:33:6@7','ZP','Four across the goal line.'],
 'Red Zone Man':['r r r r m5@3 z5:26.5@3 m4@3 m1@1.5 m2@1.5 m3@4 z8:26.5:9@8,26.5','ZB','Press man with help in the middle.'],
 'Goal Line Blitz':['r r r r r@1.6,25.6 r@1.6,27.4 r@1.6,34.5 m1@2 m2@2 m5@3.5 m4@4','GSb','Seven men into the gaps.'],
 'Goal Line Zone':['r@.8,20.5 r@.8,24.3 r@.8,28.7 r@.8,32.5 z2:18@2 z3:26.5@2.5 z2:35@2 z4:9:5@3 z4:44:5@3 z4:20:5@4 z4:33:5@4','GZ','For when they line up big and throw it anyway.'],
 // --- the end of a half ---
 'Sideline Prevent':['r r r z9:26.5@1 z8:14@8 z12:26.5@9 z8:39@8 z9:4:7@9 z9:49:7@9 z22:16:12@20 z22:37:12@20','V2','Guards the sidelines so the clock keeps running. Let them have the middle.'],
 'Prevent Three':['r r r r z9:16@7 z10:26.5@8 z9:37@7 z20:9:9@14 z20:44:9@14 z11:30:8@12 z24:26.5:13@22,26.5','V2','Three very deep, four underneath, and still a real pass rush.'],
 'Hail Mary D':['r r r z12:26.5@1 z24:20:8@18 z26:26.5:8@20 z24:33:8@18 z26:10:9@20 z26:43:9@20 z32:20:10@28 z32:33:10@28','V','Everybody back. Knock it down.']};
const D6NAMES=Object.keys(D6DEF);
function d6Mk(s){const hold=[],p=s[0].split(' ').map((w,i)=>{const[j,at]=w.split('@'),[dx,y]=at?at.split(',').map(Number):[];if(y!=null)hold.push(i);
  const a=j=='r'?['r']:j=='st'?['r','st']:j=='s'?['s']:j[0]=='m'?['m',+j[1]]:(([d,yy,r])=>r?['z',[d,yy],r]:['z',[d,yy]])(j.slice(1).split(':').map(Number));
  return[dx==null||isNaN(dx)?DX0[i]:dx,y==null?(a[0]=='z'&&i>6?a[1][1]:FDY[i]):y,...a]});return hold.length?{p,hold}:{p}}
function d6Load(){const on=feat('plays6');for(const n of D6NAMES){if(on)DPRE[n]=d6Mk(D6DEF[n]);else delete DPRE[n]}}
for(const n of D6NAMES)P3DTAGS[n]=[...D6DEF[n][1]].map(c=>D6T[c]).filter(Boolean);
d6Load();{const _ot=optT;optT=function(k){_ot(k);if(k=='plays6')d6Load()}}

// The men with a spot of their own stay there (everyone else lines up by the offense's formation), and so does their zone.
{const _mf=matchFormation;matchFormation=function(...a){const r=_mf.apply(this,a);try{const dp=P&&P.dp;if(!dp||!dp.hold||dp.fm===0||P.dfrz&&G.poss=='U')return r;const o=DALL()[P.dpn];
  dp.hold.forEach(i=>{const e=dp.p[i],q=P.def[i];if(!e||!q)return;q.x=q.sx=P.L+G.dir*Math.max(e[0],.5);q.y=q.sy=clamp(e[1],1.5,51.5);if(e[2]=='z'&&o&&o.p[i]&&o.p[i][2]=='z')e[3]=o.p[i][3].slice()})}catch(e){console.error(e)}return r}}

// ---------- what kind of defense is it? ----------
const D6K={zone:'Zone coverage',man:'Man coverage',blitz:'Blitzes',run:'Run stoppers',goal:'Goal line and red zone',late:'Prevent'};
function d6Kind(pl,n){const t=defTags(n);if(t.includes('Prevent'))return'late';if(t[0]=='Goal line'||t[0]=='Red zone')return'goal';const ru=pl.p.filter(e=>e[2]=='r').length;
 if(t[0]=='Run stop')return'run';if(ru>=5)return t.includes('Goal line')?'goal':'blitz';return pl.p.some(e=>e[2]=='m')?'man':'zone'}
// ---------- the CPU ----------
// a call with the same job: as many rushers (give or take one), the same kind of coverage
function d6Cousin(n){const pl=DPRE[n];if(!pl||D6DEF[n])return n;const ru=p=>p.p.filter(e=>e[2]=='r').length,k=d6Kind(pl,n),r0=ru(pl),t=defTags(n),gl=((G.dir>0?110:10)-P.L)*G.dir;
 const red=gl<=15&&(k=='zone'||k=='man'),c=D6NAMES.filter(x=>DPRE[x]).map(x=>{const q=DPRE[x],kx=d6Kind(q,x),u=defTags(x);if(kx=='late'&&/Hail/.test(x)&&!(G.clk<=12&&(G.q==2||G.q>=4)))return null;
   if(red&&kx=='goal'&&u[0]=='Red zone')return[x,4];if(kx!=k||Math.abs(ru(q)-r0)>1)return null;return[x,1+u.filter(z=>t.includes(z)).length]}).filter(Boolean);
 if(!c.length)return n;let r=rnd()*c.reduce((s,x)=>s+x[1],0);for(const[x,w]of c)if((r-=w)<=0)return x;return n}
function d6Swap(fn){if(P6HIDE||!feat('plays6')||!G||!P)return fn();let n=p6Hidden(DPRE,D6NAMES,fn);try{if(DPRE[n]&&rnd()<P6SWAP)n=d6Cousin(n)}catch(e){console.error(e)}return n}
{const _cd=cpuDef;cpuDef=function(...a){return d6Swap(()=>_cd.apply(this,a))}}
{const _fp=fdPick;fdPick=function(...a){return d6Swap(()=>_fp.apply(this,a))}}
