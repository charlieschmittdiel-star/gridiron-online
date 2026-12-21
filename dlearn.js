'use strict';
// The defense learns what you like to do (football). tackle2.js already makes the CPU read your formation and the down
// and distance. This file adds your habits: it keeps count of what you really do from each kind of formation (run, short
// pass, medium pass, deep shot, scramble) and who you throw to, and calls the defense that fits.
//  - run a lot out of one look and it stacks the box against that look; throw deep and it plays Cover 4 or Cover 3;
//    live on quick passes and it squeezes them; scramble and it puts a spy on the QB; one favorite target gets extra help
//  - what you did lately counts most, so breaking the habit works: it takes a few plays to notice that too
//  - it starts each game with a little scouting from your earlier games in this save (R.dsc)
//  - a smarter CPU (higher difficulty) trusts what it has learned more; a Rookie CPU mostly ignores it
// It never looks at the play you called, only at how you line up and what you did before.
// Wraps fdRunP, fdScore, snap, throwAt, endPlay and setup. Load it after tackle2.js and the play files.
{const add=[['Smarter CPU','dlearn','Defense learns your habits','The CPU remembers what you like to do from each formation (run, quick passes, deep shots, scrambles, a favorite receiver) and calls its defense against it. Mix it up to keep it guessing. Smarter on higher difficulties.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{t2Cat('cpu','dlearn')}catch(e){}
const DLN={K:5,               // how many plays the CPU's first guess (formation and situation) is worth
 all:.35,                     // how much what you do from OTHER formations counts
 keep:.94,                    // each new play fades the old ones to this (so about the last 16 plays matter)
 keepR:.985,scout:4,          // the same for the scouting kept between games, and how many plays it is worth at kickoff
 zone:9};                     // how hard it leans when you go short or deep more than most
// how good each stock call is against short throws and deep throws (0-1, .5 = average)
const DL_ZN={'Cover 2 Zone':[.65,.4],'Man Free':[.55,.45],'Blitz':[.45,.2],'Cover 3':[.4,.65],'All Out':[.4,.05],'Cover 1':[.55,.55],'Cover 4':[.3,.9],'Tampa 2':[.6,.65],
 'Fire Zone':[.5,.45],'Corner Blitz':[.5,.35],'Goal Line D':[.5,.05],'Prevent':[.15,.95],'Spy Man':[.55,.5],'Nickel Blitz':[.55,.25],'Cover 2 Man':[.65,.7],'Run Blitz':[.4,.2]};
const DL_C=['r','s','m','d','q'];                     // run, short, medium, deep, scramble
const dlNew=()=>({r:0,s:0,m:0,d:0,q:0}),dlSum=c=>DL_C.reduce((a,k)=>a+(c[k]||0),0);
const dlOn=()=>feat('dlearn')&&feat('dread')&&G&&P&&P.off;
// the kind of formation, as a coach would call it (the QB's normal spot in this game is 4 yards back: that's the shotgun)
const dlForm=f=>{const q=P.off[0],qd=q?(P.L-q.sx)*G.dir:4;return f.empty?'empty':f.heavy?'heavy':f.trips?'trips':f.b>=2?'two backs':qd<3.7?'under center':f.deep?'pistol':'shotgun'};
// this game's notes; the first look at them copies in a light version of the scouting from earlier games
function dlG(){if(G.dl)return G.dl;const D=G.dl={f:{},all:dlNew(),n:{},t:{},tn:0,said:{}},S=G.live&&R&&R.dsc;
 if(S&&S.all){const k=DLN.scout/Math.max(DLN.scout,dlSum(S.all));DL_C.forEach(c=>D.all[c]=(+S.all[c]||0)*k);
  for(const b in S.f||{}){const kb=DLN.scout/Math.max(DLN.scout,dlSum(S.f[b])),o=D.f[b]=dlNew();DL_C.forEach(c=>o[c]=(+S.f[b][c]||0)*kb)}}return D}
function dlAdd(o,c,keep){DL_C.forEach(k=>o[k]=(o[k]||0)*keep);o[c]++}
function dlRec(c){if(P.dlDone||!P.dlF)return;P.dlDone=1;const D=dlG(),b=P.dlF;dlAdd(D.all,c,DLN.keep);dlAdd(D.f[b]=D.f[b]||dlNew(),c,DLN.keep);
 const n=D.n[b]=D.n[b]||dlNew();n[c]++;                                           // plain counts, for the message
 if(G.live&&!G.tut&&!G.prac&&!G.drill&&R){const S=R.dsc=R.dsc&&R.dsc.f?R.dsc:{f:{},all:dlNew()};dlAdd(S.all,c,DLN.keepR);dlAdd(S.f[b]=S.f[b]||dlNew(),c,DLN.keepR);
  [S.all,S.f[b]].forEach(o=>DL_C.forEach(k=>o[k]=Math.round(o[k]*100)/100))}}
// ---------- writing down what you did ----------
{const _sn=snap;snap=function(...a){try{if(dlOn()&&G.poss=='U'&&G.phase=='pre'&&!P.dlF)P.dlF=dlForm(fdRead())}catch(e){console.error(e)}return _sn.apply(this,a)}}
{const _ta=throwAt;throwAt=function(...a){const was=P&&P.b&&P.b.st;const r=_ta.apply(this,a);
  try{const b=P&&P.b;if(was=='qb'&&b.st=='air'&&dlOn()&&G.poss=='U'&&!P.kr&&!G.two&&!P.dlDone){const y=(b.tx-P.L)*G.dir;dlRec(y<8?'s':y<17?'m':'d');
    const i=b.tgt?P.off.indexOf(b.tgt):-1;if(i>0&&i<6){const D=dlG();for(const k in D.t)D.t[k]*=DLN.keep;D.tn=D.tn*DLN.keep+1;D.t[i]=(D.t[i]||0)+1}}}catch(e){console.error(e)}return r}}
{const _ep=endPlay;endPlay=function(k,...a){try{if(dlOn()&&!P.over&&G.poss=='U'&&G.phase=='play'&&!P.kr&&!P.kk&&!G.two&&!P.knl&&!P.spk&&!P.dlDone){
    if(k=='sack')P.dlDone=1;                                                       // a dropback, but no telling how deep
    else if(!P.run)dlRec('q');else dlRec('r')}}catch(e){console.error(e)}return _ep.call(this,k,...a)}}
// ---------- what it expects from this look ----------
function dlGuess(f,rp){const iq=IQ(),D=dlG(),F=D.f[dlForm(f)]||dlNew(),tr=.2+.8*iq,K=DLN.K*(Math.abs(rp-.45)>.28?1.8:1);   // (an obvious down says more than a habit does)
 const long=G.down>=3&&G.ytg>=8,sp=long?[.3,.4,.3]:G.ytg<=3?[.62,.26,.12]:[.5,.3,.2],n=k=>tr*((F[k]||0)+DLN.all*D.all[k]);
 const w={r:K*rp+n('r'),q:n('q')};['s','m','d'].forEach((k,i)=>w[k]=K*(1-rp)*sp[i]+n(k));const pass=w.s+w.m+w.d,t=pass+w.r+w.q;
 return{r:w.r/t,q:w.q/t,s:w.s/pass-sp[0],d:w.d/pass-sp[2]}}
{const _rp=fdRunP;fdRunP=function(f){const rp=_rp.call(this,f);try{if(dlOn()){const g=f.dl=dlGuess(f,rp);return clamp(g.r,.03,.94)}}catch(e){console.error(e)}return rp}}
{const _fs=fdScore;fdScore=function(n,f,rp,iq){let s=_fs.call(this,n,f,rp,iq);try{const g=f.dl;if(!g||s<-50||!dlOn())return s;
  const z=DL_ZN[n];if(z)s+=DLN.zone*(1-rp)*(g.s*(z[0]-.5)+g.d*(z[1]-.5));
  // a QB who runs: a spy, or zones that keep their eyes on him; man coverage turns its back
  const q=clamp((g.q-.08)*6,0,1.5)*iq;if(q>0)s+=q*(n=='Spy Man'?1.5:n=='Cover 3'||n=='Tampa 2'?.3:n=='Cover 2 Man'||n=='Man Free'||n=='All Out'?-.7:0);
  // one favorite target: a safety over a wide receiver, a robber or a middle dropper on the inside man, flat defenders on the back
  const D=dlG();if(D.tn>=4){let b=0,i=0;for(const k in D.t)if(D.t[k]>b){b=D.t[k];i=+k}const v=clamp((b/D.tn-.38)*4,0,1.2)*iq*(1-rp);
   if(v>0)s+=v*(({'1':{'Cover 2 Man':1,'Cover 4':.6,'Cover 2 Zone':.5},'2':{'Cover 2 Man':1,'Cover 4':.6,'Cover 2 Zone':.5},'5':{'Cover 2 Zone':1,'Tampa 2':.7,'Cover 1':.3}}[i]||{'Tampa 2':1,'Cover 1':.8,'Cover 2 Man':.4})[n]||0)}
 }catch(e){console.error(e)}return s}}
// ---------- a word when it has caught on (once a game for each habit) ----------
function dlNote(){const f=fdRead(),b=dlForm(f),n=dlG().n[b],D=dlG();if(!n)return'';const t=dlSum(n);if(t<6||IQ()<.4)return'';const pct=k=>Math.round(n[k]/t*100),
  look={empty:'with an empty backfield',heavy:'from a heavy look',trips:'from trips','two backs':'with two backs',shotgun:'from the shotgun',pistol:'from the pistol','under center':'from under center'}[b];
 const c=n.r/t>=.7?['r',`you run ${pct('r')}% of the time ${look}`]:n.d/t>=.4?['d',`you keep going deep ${look}`]:n.s/t>=.6?['s',`you live on quick passes ${look}`]:n.q/t>=.3?['q',`your QB likes to run ${look}`]:null;
 if(!c||D.said[b+c[0]])return'';D.said[b+c[0]]=1;return`The defense has noticed: ${c[1]}.`}
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);try{if(dlOn()&&G.poss=='U'&&G.live&&G.phase=='pre'&&!P.kr&&!P.kk&&!G.two&&(!CAR()||qbIsMe())){const m=dlNote();if(m){G.msg=m+' '+(G.msg||'');ui()}}}catch(e){console.error(e)}return r}}
