'use strict';
// The sound engine, shared by all three games, the Neighborhood and the street pages. No audio files: every sound is a
// short recipe below, turned into samples the first time it is needed and kept.
//
//   SND.play('name',{v,p,pan,at})   one shot: volume, pitch, left/right (-1..1), start delay in seconds
//   SND.loop('name','bus')          a steady sound (an engine, rain, crickets): h.set(volume,pitch,cutoff) every frame.
//                                   If the frames stop coming it fades out by itself, so nothing can get stuck on.
//   SND.via('crowd',fn)             runs older sound code (which plays straight to the speakers) through another slider
//
// Loudness: five sliders (everything, buttons and menus, game, crowd, Neighborhood), one setting for all the games. They sit
// in browser storage as "gdsnd"; sndui.js draws the sliders. Older sounds are routed through the same sliders.
// It never touches the games' dice (rnd) or Math.random, so replays and online play stay in step.
// Files: snd.js (this), sndui.js (buttons and menus), sndfb.js, hoops/h-snd.js, soccer/sc-snd.js (in the games),
// sndtown.js (the Neighborhood). Load snd.js after the games' own files.
const SND=(()=>{
 const KEY='gdsnd',DEF={all:85,ui:75,game:85,crowd:75,town:80,hov:1};
 const S={v:Object.assign({},DEF),ac:null,bus:{},buf:{},on:{},voices:0,via:'game',ready:0,log:null};
 try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o)for(const k in DEF)if(typeof o[k]=='number'&&isFinite(o[k]))S.v[k]=Math.max(0,Math.min(100,o[k]))}catch(e){}
 let seed=20240917;const rr=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const ft=k=>{try{return typeof feat!='function'||!!feat(k)}catch(e){return true}};
 const master=()=>ft('sound');

 // ---------- from a recipe to samples ----------
 // layers: ['s',start,length,f0,f1,vol,{w:wave,a:attack,c:decay,h:hold,vr,vd:vibrato,fm:[ratio,depth,decay],g:glide time}]  a tone
 //         (w: sin, tri, sq, saw or fat = a sine with overtones)
 //         ['n',start,length,'lp'|'bp'|'hp',f0,f1,q,vol,{a,c,h}]                                               filtered noise
 //         ['m',start,base,[[ratio,ring seconds,vol],...],vol]                                                 something struck
 const TAU=Math.PI*2;
 function wave(w,ph){const x=ph-Math.floor(ph);return w=='tri'?(x<.5?4*x-1:3-4*x):w=='sq'?(x<.5?.7:-.7):w=='saw'?2*x-1:w=='fat'?.72*Math.sin(TAU*x)+.36*Math.sin(TAU*2*x)+.24*Math.sin(TAU*3*x)+.14*Math.sin(TAU*5*x):Math.sin(TAU*x)}
 function synth(sr,rc){const n=Math.ceil(sr*rc.d),out=new Float32Array(n);
  for(const L of rc.l){const s0=Math.round(L[1]*sr);
   if(L[0]=='s'){const [,,len,f0,f1,vol]=L,o=L[6]||{},m=Math.min(n-s0,Math.round(len*sr)),a=(o.a==null?.0015:o.a)*sr,hd=(o.h||0)*sr,c=o.c==null?5:o.c,gl=(o.g||len)*sr,k=f1&&f1!=f0?Math.log(f1/f0)/gl:0;let ph=o.ph||0,mp=0;
    for(let i=0;i<m;i++){let f=f0*Math.exp(k*Math.min(i,gl));if(o.vd)f*=1+o.vd*Math.sin(TAU*o.vr*i/sr);let q=ph;
     if(o.fm){mp+=f*o.fm[0]/sr;q+=Math.sin(TAU*mp)*o.fm[1]/TAU*Math.exp(-(o.fm[2]==null?3:o.fm[2])*i/m)}ph+=f/sr;
     const e=i<a?i/a:i<a+hd?1:Math.exp(-c*(i-a-hd)/Math.max(1,m-a-hd)),t=m-i,fo=t<sr*.004?t/(sr*.004):1;out[s0+i]+=wave(o.w,q)*vol*e*fo}}
   else if(L[0]=='n'){const [,,len,type,f0,f1,q,vol]=L,o=L[8]||{},m=Math.min(n-s0,Math.round(len*sr)),a=(o.a==null?.001:o.a)*sr,hd=(o.h||0)*sr,c=o.c==null?5:o.c;let i1=0,i2=0,g=0,k=1/(q||.7),a1=0,a2=0,a3=0;
    for(let i=0;i<m;i++){if(i%16==0){const f=Math.min(sr*.45,f0*Math.pow((f1||f0)/f0,i/m));g=Math.tan(Math.PI*f/sr);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
     const x=rr()*2-1,v3=x-i2,v1=a1*i1+a2*v3,v2=i2+a2*i1+a3*v3;i1=2*v1-i1;i2=2*v2-i2;const y=type=='lp'?v2:type=='hp'?x-k*v1-v2:v1*k;
     const e=i<a?i/a:i<a+hd?1:Math.exp(-c*(i-a-hd)/Math.max(1,m-a-hd)),t=m-i,fo=t<sr*.004?t/(sr*.004):1;out[s0+i]+=y*vol*e*fo}}
   else if(L[0]=='m'){const [,,base,ps,vol]=L;for(const [r,ring,pv] of ps){const w=TAU*base*r/sr,m=Math.min(n-s0,Math.round(ring*sr*1.4)),dc=Math.exp(-5/(ring*sr));let e=1;
     for(let i=0;i<m;i++){out[s0+i]+=Math.sin(w*i)*pv*vol*e*(i<sr*.0006?i/(sr*.0006):1);e*=dc}}}}
  const dr=rc.dr||0;let pk=0;for(let i=0;i<n;i++){if(dr)out[i]=Math.tanh(out[i]*dr);const a=Math.abs(out[i]);if(a>pk)pk=a}
  const g=pk>0?(rc.pk||.85)/pk:0;for(let i=0;i<n;i++)out[i]*=g;
  if(rc.loop){// make it seamless: the tail is folded over the start
   const x=Math.round(Math.min(.25,rc.d*.2)*sr),m=n-x,r=new Float32Array(m);for(let i=0;i<m;i++)r[i]=i<x?out[i]*Math.sqrt(i/x)+out[m+i]*Math.sqrt(1-i/x):out[i];return r}
  return out}

 // ---------- the recipes ----------
 // d: seconds. v: loudness. r: random pitch wobble. rv: how much room. gap: shortest time between two of them (seconds).
 // The notes used by buttons all come from one chord (D, A, F sharp, E, B), so any two clicks in a row sound fine together.
 const D4=293.66,FS4=369.99,A4=440,D5=587.33,E5=659.26,FS5=739.99,A5=880,B5=987.77,D6=1174.66,FS6=1479.98,A6=1760;
 const wood=(t,f,v,ring)=>['m',t,f,[[1,ring||.05,1],[2.41,(ring||.05)*.55,.45],[4.2,(ring||.05)*.3,.2]],v];
 const pluck=(t,f,v,ring)=>['m',t,f,[[1,ring||.16,1],[2,(ring||.16)*.55,.32],[3.01,(ring||.16)*.3,.16],[5.4,.018,.12]],v];
 const bell=(t,f,v,ring)=>['m',t,f,[[1,ring||.5,1],[2.76,(ring||.5)*.6,.42],[5.4,(ring||.5)*.35,.25],[8.9,(ring||.5)*.2,.12]],v];
 // (a thud carries a few overtones, so phone and laptop speakers, which have no real bass, still play it)
 const thud=(t,f0,f1,len,v)=>['s',t,len,f0,f1,v,{w:'fat',c:5.5,a:.001}];
 const clk=(t,f,v,len)=>['n',t,len||.012,'bp',f,f,1.2,v,{c:6,a:.0004}];
 const RC={
  // ----- buttons and menus -----
  press:{d:.06,v:0.39,r:.03,l:[thud(0,210,120,.05,.8),clk(0,1500,.55,.01)]},
  hover:{d:.03,v:0.071,r:.05,gap:.045,l:[clk(0,3200,.7,.012),wood(0,1150,.4,.012)]},
  nav:{d:.14,v:0.53,r:.015,rv:.05,l:[wood(0,D5*.75,1,.05),clk(0,2600,.5,.014),['n',.004,.1,'bp',1800,3600,1,.3,{a:.02}]]},
  go:{d:.85,v:0.41,rv:.22,l:[thud(0,150,44,.3,1),clk(0,1900,.5,.02),['n',.02,.32,'bp',500,4200,1,.32,{a:.12,c:4}],pluck(.05,D5,.42,.34),pluck(.105,A5,.42,.36),pluck(.16,D6,.5,.5),bell(.16,D6*2,.1,.45)]},
  ok:{d:.34,v:0.28,r:.008,rv:.1,l:[wood(0,320,.55,.03),pluck(0,A5,.7,.12),pluck(.075,D6,.8,.2)]},
  back:{d:.28,v:0.35,r:.008,rv:.07,l:[wood(0,240,.6,.035),pluck(0,A5*.75,.55,.09),pluck(.065,D5*.75,.65,.16)]},
  on:{d:.2,v:0.35,r:.006,rv:.06,l:[clk(0,2300,.9,.012),wood(0,500,.7,.025),['s',.012,.12,D5,A5,.6,{g:.05,c:4}]]},
  off:{d:.2,v:0.34,r:.006,rv:.05,l:[clk(0,1700,.9,.012),wood(0,360,.7,.03),['s',.012,.12,A5*.75,D5*.75,.55,{g:.06,c:4}]]},
  pick:{d:.16,v:0.3,r:.01,rv:.06,l:[clk(0,3000,.45,.01),pluck(0,E5,.9,.12)]},
  open:{d:.22,v:0.38,r:.02,rv:.06,l:[['n',0,.15,'bp',1100,4600,.9,.8,{a:.04,c:4}],wood(.05,D5,.6,.04),clk(.05,3400,.3,.012)]},
  up:{d:.1,v:0.3,r:.01,l:[clk(0,2800,.5,.01),pluck(0,A5,.8,.06)]},
  down:{d:.1,v:0.32,r:.01,l:[clk(0,2200,.5,.01),pluck(0,E5*.75,.8,.07)]},
  sim:{d:.5,v:0.26,rv:.08,l:[0,.045,.09,.135,.18].map((t,i)=>pluck(t,[D5,E5,FS5,A5,B5][i],.45+i*.07,.06)).concat([['n',0,.4,'bp',700,5200,1.1,.42,{a:.16,c:3.4}],clk(.225,3400,.4,.014),pluck(.225,D6,.7,.18)])},
  deal:{d:.45,v:0.5,rv:.12,l:[['n',0,.07,'bp',2600,1200,.8,.5,{a:.03}],thud(.07,170,62,.16,1.1),['n',.07,.05,'lp',2400,900,.7,.8],pluck(.17,D5,.34,.14),pluck(.17,A5,.34,.2),pluck(.24,D6,.4,.22)]},
  money:{d:.75,v:0.27,rv:.12,l:[clk(0,1500,.7,.03),wood(0,300,.6,.03),['n',.05,.06,'hp',5200,7000,.8,.35],bell(.07,1975,.6,.34),bell(.13,2637,.75,.6),['n',.1,.14,'hp',6500,8500,.8,.16]]},
  coins:{d:.5,v:0.22,rv:.08,l:[0,.05,.085,.15,.21].map((t,i)=>bell(t,[2350,2790,2210,2960,2489][i],.5-i*.05,.12)).concat([clk(0,4200,.35,.02)])},
  train:{d:.8,v:0.27,rv:.18,l:[0,.06,.12,.18].map((t,i)=>pluck(t,[D5,FS5,A5,D6][i],.6,.2+i*.05)).concat([['n',.12,.45,'hp',5000,9000,.8,.12,{a:.1,c:3}],bell(.24,D6*2,.24,.5),thud(0,120,70,.12,.55)])},
  danger:{d:.4,v:0.63,l:[thud(0,140,58,.2,1),['n',0,.05,'lp',1300,500,.8,.7],['s',.0,.24,110,98,.32,{w:'saw',c:4}],['s',.0,.24,116.5,104,.32,{w:'saw',c:4}],thud(.12,120,48,.2,.8)],dr:1.4},
  nope:{d:.24,v:0.94,r:.01,l:[wood(0,170,.9,.05),clk(0,700,.5,.02),wood(.085,150,.9,.06),clk(.085,620,.5,.02)]},
  type:{d:.05,v:0.23,r:.09,gap:.02,l:[clk(0,2400,.8,.014),wood(0,780,.5,.014),thud(0,240,160,.02,.3)]},
  erase:{d:.05,v:0.27,r:.05,gap:.02,l:[clk(0,1600,.8,.016),wood(0,480,.6,.018)]},
  slide:{d:.035,v:0.33,gap:.022,l:[clk(0,2600,.6,.01),wood(0,900,.6,.012)]},
  grab:{d:.09,v:0.45,r:.02,l:[clk(0,1400,.7,.02),['s',0,.07,260,420,.6,{c:4}]]},
  drop:{d:.14,v:0.57,r:.02,l:[thud(0,230,110,.09,1),clk(0,1200,.7,.02),wood(.004,430,.4,.03)]},
  undo:{d:.3,v:0.17,rv:.06,l:[['n',0,.2,'bp',4200,900,1.2,.5,{a:.07,c:3.5}],['s',.02,.16,A5,D5*.75,.45,{c:3}],clk(.17,1800,.6,.014)]},
  shuffle:{d:.42,v:0.77,r:.02,l:Array.from({length:9},(_,i)=>clk(i*.03+i*i*.0011,2300+i*190,.55,.016)).concat([thud(.36,240,130,.05,.6),clk(.36,1500,.6,.016)])},
  tape:{d:.34,v:0.45,rv:.06,l:[clk(0,1300,.9,.02),wood(0,260,.6,.035),['s',.03,.24,240,1500,.2,{w:'saw',c:1.5,a:.04}],['n',.03,.24,'bp',900,4200,1.4,.35,{a:.06,c:2}],clk(.27,2400,.7,.014)]},
  travel:{d:1.0,v:0.5,rv:.25,l:[thud(0,130,42,.35,.9),['n',0,.8,'bp',260,2900,.8,.75,{a:.3,c:3}],['n',.1,.7,'lp',900,300,.7,.35,{a:.2,c:3}],pluck(.1,D5*.5,.3,.4),pluck(.18,A5*.5,.3,.45),pluck(.26,D5,.3,.5)]},
  pop:{d:.2,v:0.2,rv:.05,l:[['n',0,.13,'bp',700,2600,.9,.55,{a:.035,c:4}],['s',.01,.1,300,520,.5,{c:4,g:.06}]]},
  shut:{d:.16,v:0.13,l:[['n',0,.12,'bp',2300,700,.9,.55,{a:.02,c:4}],['s',0,.09,430,250,.4,{c:4}]]},
  toast:{d:.4,v:0.18,rv:.14,l:[pluck(0,FS5,.6,.18),pluck(.08,A5,.6,.25),clk(0,2600,.25,.01)]},
  good:{d:.6,v:0.26,rv:.18,l:[pluck(0,D5,.5,.18),pluck(.07,FS5,.5,.2),pluck(.14,A5,.65,.35),bell(.14,A6,.12,.4)]},
  bad:{d:.45,v:0.6,rv:.1,l:[pluck(0,FS4,.6,.2),pluck(.1,D4*.944,.75,.3),wood(0,180,.5,.05)]},
  ping:{d:.5,v:0.26,rv:.18,l:[bell(0,A5,.6,.3),bell(.11,D6,.6,.4)]},
  win:{d:2.1,v:0.53,rv:.3,l:[thud(0,120,46,.4,.9),['n',0,.25,'hp',3500,3000,.7,.18]].concat(...[[0,D5],[.13,D5],[.26,FS5],[.39,A5],[.62,D6]].map(([t,f],i)=>[['s',t,i==4?1.3:.18,f/2,0,.22,{w:'saw',a:.012,c:i==4?2.5:2}],['s',t,i==4?1.3:.18,f/2*1.006,0,.2,{w:'saw',a:.012,c:i==4?2.5:2}],pluck(t,f,.35,i==4?.9:.2)]),[['s',.62,1.3,D4*.75,0,.2,{w:'saw',a:.02,c:2.5}],['s',.62,1.3,FS4,0,.16,{w:'saw',a:.02,c:2.5}],['n',.62,.9,'hp',4200,3200,.7,.2,{c:4}],thud(.62,130,44,.45,1)]),dr:1.1},
  loss:{d:1.7,v:0.99,rv:.28,l:[[0,A4],[.24,FS4*.944],[.5,D4]].flatMap(([t,f],i)=>[['s',t,i==2?1.1:.3,f/2,f/2*.985,.3,{w:'tri',a:.02,c:2.6}],pluck(t,f,.4,i==2?.7:.25)]).concat([thud(.5,90,40,.5,.7)])},
  champ:{d:3.4,v:0.58,rv:.35,l:[[0,D5],[.16,D5],[.32,D5],[.48,FS5],[.8,E5],[.96,FS5],[1.12,A5],[1.5,D6]].flatMap(([t,f],i)=>{const e=i==7?1.8:.24;return[['s',t,e,f/2,0,.2,{w:'saw',a:.012,c:2.2}],['s',t,e,f/2*1.007,0,.18,{w:'saw',a:.012,c:2.2}],['s',t,e,f/2*.748,0,.12,{w:'saw',a:.012,c:2.2}],pluck(t,f,.3,i==7?1.1:.2)]}).concat([0,.48,.8,1.12,1.5].map(t=>thud(t,125,46,.35,.75)),[['n',1.5,1.5,'hp',4500,3200,.7,.24,{c:4}],['s',1.5,1.8,D4/2,0,.2,{w:'saw',a:.02,c:2}]]),dr:1.15},
  whoosh:{d:.36,v:0.19,r:.06,l:[['n',0,.34,'bp',420,1900,1,1,{a:.12,c:4}]]},
  stamp:{d:.3,v:0.96,rv:.1,l:[thud(0,190,70,.13,1),['n',0,.045,'lp',3000,900,.7,.9],['n',.03,.16,'bp',900,500,.8,.16]]},

  // ----- any game -----
  whistle:{d:.62,v:0.21,rv:.3,l:[['s',0,.55,2830,2790,.6,{a:.02,h:.36,c:4,vr:42,vd:.035}],['s',0,.55,3110,3080,.32,{a:.02,h:.36,c:4,vr:37,vd:.04}],['n',0,.55,'bp',3000,3000,5,.34,{a:.02,h:.36,c:4}]]},
  whistle2:{d:.24,v:0.17,rv:.3,l:[['s',0,.2,2850,2780,.6,{a:.012,h:.09,c:5,vr:44,vd:.035}],['s',0,.2,3130,3080,.3,{a:.012,h:.09,c:5,vr:39,vd:.04}],['n',0,.2,'bp',3000,3000,5,.34,{a:.012,h:.09,c:5}]]},
  buzzer:{d:1.15,v:0.48,rv:.35,l:[185,233,277,370].flatMap(f=>[['s',0,1.05,f,f,.24,{w:'saw',a:.012,h:.85,c:6}],['s',0,1.05,f*1.007,f*1.007,.2,{w:'sq',a:.012,h:.85,c:6}]]),dr:1.3},
  tick:{d:.06,v:0.43,l:[clk(0,3000,.6,.01),wood(0,1050,.8,.02)]},
  tock:{d:.08,v:0.52,l:[clk(0,2200,.6,.012),wood(0,700,.8,.03)]},
  beep:{d:.16,v:0.14,rv:.05,l:[['s',0,.13,A5,A5,.6,{w:'tri',a:.004,h:.07,c:5}]]},
  beep2:{d:.5,v:0.17,rv:.12,l:[['s',0,.42,A5*2,A5*2,.6,{w:'tri',a:.004,h:.24,c:5}],['s',0,.42,A5,A5,.3,{w:'sq',a:.004,h:.24,c:5}]]},
  step:{d:.09,v:0.38,r:.12,gap:.07,l:[thud(0,130,70,.05,.9),['n',0,.06,'bp',900,500,.8,.55]]},
  jump:{d:.22,v:0.34,r:.06,l:[['n',0,.2,'bp',500,1500,1,.7,{a:.05}],['s',0,.12,150,260,.4,{c:4}]]},
  land:{d:.2,v:0.63,r:.06,l:[thud(0,125,52,.13,1),['n',0,.07,'lp',1100,400,.7,.8]]},
  replayIn:{d:.7,v:0.59,rv:.2,l:[['n',0,.5,'bp',300,5200,1,.7,{a:.34,c:4}],['s',0,.5,90,900,.24,{w:'saw',a:.3,c:4}],thud(.42,150,48,.25,1),['n',.42,.2,'hp',3500,2500,.7,.22]]},
  replayOut:{d:.5,v:0.25,rv:.15,l:[['n',0,.42,'bp',4600,350,1,.75,{a:.03,c:3.4}],['s',0,.4,700,90,.2,{w:'saw',a:.02,c:3}]]},
  power:{d:1.0,v:0.41,rv:.25,l:[['s',0,.6,110,880,.3,{w:'saw',a:.2,c:2.5}],['s',0,.6,111.5,886,.26,{w:'saw',a:.2,c:2.5}],['n',.1,.6,'bp',700,6000,1.2,.4,{a:.3,c:3}],bell(.5,D6,.4,.45),bell(.55,FS6,.35,.42),thud(.5,140,46,.35,1)],dr:1.2},
  coin:{d:1.2,v:0.21,rv:.25,l:[bell(0,2900,.7,.5)].concat([.09,.17,.25,.33,.41,.49,.57].map((t,i)=>bell(t,2700+(i%2)*260,.2-.015*i,.1)),[bell(.78,3300,.45,.12),bell(.86,3150,.3,.1),bell(.92,3300,.22,.08),clk(.78,2600,.4,.02)])},

  // the crowd: a big cheer, a roar, a groan, an "ooh", and boos
  cheer:{d:2.3,v:0.24,r:.04,rv:.3,gap:.6,l:[['n',0,2.1,'bp',850,1250,.55,1,{a:.28,h:.35,c:3}],['n',.05,1.9,'bp',2100,2400,.8,.34,{a:.32,h:.3,c:3}]].concat(Array.from({length:30},(_,i)=>clk(.12+i*.062+(i*37%13)*.004,1500+(i*733)%1500,.2+(i%4)*.06,.03)))},
  roar:{d:3.4,v:0.43,r:.03,rv:.32,gap:1,l:[['n',0,3.2,'bp',760,1300,.5,1,{a:.2,h:.9,c:3}],['n',0,3,'bp',2000,2500,.7,.4,{a:.25,h:.8,c:3}],['n',0,2.8,'lp',380,420,.7,.6,{a:.2,h:.7,c:3}]].concat(Array.from({length:44},(_,i)=>clk(.2+i*.062+(i*41%17)*.004,1500+(i*911)%1700,.2+(i%5)*.06,.03)))},
  groan:{d:1.6,v:0.26,r:.05,rv:.25,gap:.6,l:[['n',0,1.4,'bp',820,360,2.2,1,{a:.14,h:.15,c:3}],['n',.03,1.3,'bp',1500,700,2.4,.4,{a:.16,h:.1,c:3}]]},
  ooh:{d:1.1,v:0.31,r:.05,rv:.25,gap:.6,l:[['n',0,.95,'bp',470,820,3,1,{a:.17,h:.15,c:3}],['n',.02,.9,'bp',950,1500,3,.5,{a:.19,h:.12,c:3}]]},
  boo:{d:2,v:0.36,r:.04,rv:.25,gap:1,l:[['n',0,1.8,'bp',330,310,3.2,1,{a:.35,h:.7,c:3}],['n',.05,1.7,'bp',680,620,3.5,.4,{a:.35,h:.6,c:3}]]},

  // ----- football -----
  juke:{d:.24,v:0.35,r:.08,l:[['n',0,.2,'bp',600,2300,1.1,.9,{a:.05}],['n',.01,.08,'bp',1500,700,.9,.6],thud(0,120,70,.06,.5)]},
  spin:{d:.42,v:0.22,r:.05,l:[['n',0,.2,'bp',500,2100,1.3,.8,{a:.08}],['n',.16,.24,'bp',2300,600,1.3,.8,{a:.08}]]},
  hurdle:{d:.38,v:0.41,r:.05,l:[thud(0,150,90,.07,.8),['n',.02,.34,'bp',420,2600,1,.9,{a:.16,c:4}]]},
  stiff:{d:.18,v:1.15,r:.06,l:[['n',0,.05,'bp',1700,900,1.2,1],thud(0,180,80,.1,.9),clk(0,2600,.4,.012)]},
  truck:{d:.4,v:1.15,r:.05,rv:.1,l:[thud(0,125,34,.3,1.1),['n',0,.16,'lp',1300,400,.7,.9],['n',0,.03,'bp',2300,1800,1.4,.8],['m',0,740,[[1,.05,.4],[1.52,.04,.3]],.7]],dr:1.5},
  dive:{d:.5,v:0.95,r:.05,l:[['n',0,.24,'bp',500,1700,1,.6,{a:.1}],thud(.2,140,55,.14,.9),['n',.2,.26,'bp',1300,600,.7,.55,{c:4}]]},
  helmet:{d:.22,v:0.6,r:.08,l:[['m',0,880,[[1,.06,1],[1.47,.05,.7],[2.63,.035,.5],[3.9,.02,.35]],.9],['n',0,.03,'bp',2600,2000,1.2,.9],thud(0,160,70,.09,.8)]},
  pads:{d:.4,v:0.99,r:.06,l:[0,.018,.04,.055,.09,.13].flatMap((t,i)=>[['n',t,.06,'bp',1500-i*110,700,1,.55-i*.05],thud(t,150-i*8,70,.07,.55-i*.05)])},
  ground:{d:.24,v:0.74,r:.08,l:[thud(0,170,70,.1,.9),['n',0,.12,'bp',900,480,.8,.6],thud(.1,190,90,.07,.4)]},
  swat:{d:.14,v:0.92,r:.06,l:[['n',0,.035,'bp',2100,1500,1.3,1],['n',.004,.08,'bp',900,600,1,.45],clk(0,3600,.4,.01)]},
  cleat:{d:.08,v:0.28,r:.14,gap:.09,l:[['n',0,.05,'bp',1150,600,.8,.9],thud(0,115,68,.045,.7)]},
  first:{d:.95,v:0.51,rv:.25,l:[[0,A4],[.11,A4],[.22,D5]].flatMap(([t,f],i)=>[['s',t,i==2?.6:.12,f,0,.24,{w:'saw',a:.01,c:2.6}],['s',t,i==2?.6:.12,f*1.007,0,.2,{w:'saw',a:.01,c:2.6}]]).concat([thud(.22,140,50,.25,.8),['n',.22,.2,'hp',2800,2400,.7,.16]]),dr:1.1},
  pickoff:{d:.9,v:0.74,rv:.25,l:[['s',0,.5,92,55,.4,{w:'saw',c:2.6}],['s',0,.5,98,58,.36,{w:'saw',c:2.6}],thud(0,130,38,.45,1),['n',0,.12,'lp',1600,500,.7,.6],bell(.12,B5,.18,.5),bell(.2,B5*.944,.16,.5)],dr:1.4},
  touchdown:{d:1.9,v:0.88,rv:.32,l:[thud(0,120,42,.4,1),['n',0,.2,'hp',3600,3000,.7,.16]].concat(...[[0,D5*.75,.13],[.14,D5*.75,.13],[.28,D5,.13],[.42,FS5,.24],[.68,D5,.12],[.82,A5,1]].map(([t,f,l])=>[['s',t,l,f/2,0,.3,{w:'saw',a:.012,h:l*.6,c:4}],['s',t,l,f/2*1.006,0,.26,{w:'saw',a:.012,h:l*.6,c:4}],['s',t,l,f,0,.16,{w:'saw',a:.014,h:l*.5,c:4}],pluck(t,f,.22,l*.6)])).concat([['n',.82,.7,'hp',5200,7000,.7,.12,{c:3}]])},
  callit:{d:.24,v:0.34,r:.01,l:[clk(0,2000,.8,.016),wood(0,400,.7,.035),pluck(.03,A4,.6,.1),pluck(.07,D5,.6,.12)]},
  set:{d:.14,v:0.36,r:.05,l:[wood(0,300,.8,.05),['n',0,.05,'bp',1200,800,1,.5]]},
  audible:{d:.4,v:0.28,rv:.1,l:[['s',0,.13,196,175,.5,{w:'saw',a:.01,c:3}],['s',.16,.17,220,185,.55,{w:'saw',a:.01,c:3}],['n',0,.13,'bp',1100,900,2,.3],['n',.16,.17,'bp',1250,950,2,.3]]},
  meter:{d:.09,v:0.43,l:[clk(0,2600,.6,.012),pluck(0,A5,.8,.05)]},
  sweet:{d:.5,v:0.25,rv:.15,l:[pluck(0,D6,.7,.16),pluck(.06,FS6,.7,.26),bell(.06,A6,.16,.35),clk(0,3400,.35,.01)]},
  twomin:{d:1.5,v:0.46,rv:.3,l:[0,.5].flatMap(t=>[bell(t,D5,.6,.7),bell(t,A5,.35,.6),thud(t,110,55,.25,.5)])},
  fumble:{d:.6,v:0.95,r:.03,l:[['n',0,.05,'bp',1900,1200,1.2,1],thud(0,190,90,.08,.8),thud(.16,210,110,.07,.6),thud(.29,220,120,.06,.45),thud(.39,230,130,.05,.3),['s',0,.35,420,180,.24,{c:3,vr:11,vd:.06}]]},

  // ----- basketball -----
  dribble:{d:.2,v:1.15,r:.045,gap:.12,l:[['m',0,92,[[1,.055,1],[1.9,.035,.5],[3.3,.02,.3]],1],['n',0,.018,'bp',1400,900,1,.5],['m',0,318,[[1,.05,.24],[2.05,.03,.12]],1]]},
  handle:{d:.2,v:1.15,r:.05,l:[['m',0,104,[[1,.05,1],[1.9,.03,.5]],1],['n',0,.02,'bp',1700,1000,1,.5],['n',.03,.15,'bp',700,2100,1.1,.35,{a:.04}]]},
  pass:{d:.2,v:0.23,r:.06,l:[clk(0,900,.8,.02),['n',.004,.17,'bp',600,1900,1.2,.6,{a:.05}]]},
  grip:{d:.1,v:0.58,r:.07,gap:.08,l:[['n',0,.035,'bp',1200,700,1.2,1],thud(0,200,120,.05,.6)]},
  release:{d:.18,v:0.15,r:.05,l:[['n',0,.15,'bp',900,2600,1,.7,{a:.03}],clk(0,1500,.4,.01)]},
  green:{d:.42,v:0.22,rv:.12,l:[pluck(0,B5,.5,.1),pluck(.05,FS6,.6,.22),bell(.05,A6*1.122,.12,.3)]},
  swish:{d:.42,v:0.59,r:.04,rv:.12,l:[['n',0,.09,'bp',2600,4300,.9,.7,{a:.02}],['n',.05,.28,'bp',4800,2200,.8,1,{a:.035,c:4}],['n',.06,.2,'hp',6500,5200,.7,.3,{a:.02}]]},
  rim:{d:.6,v:0.73,r:.05,rv:.12,l:[['m',0,392,[[1,.16,1],[1.72,.13,.75],[2.71,.1,.6],[4.36,.06,.4],[6.1,.04,.25]],1],['n',0,.02,'bp',2600,1800,1,.6],thud(0,150,90,.07,.6)]},
  glass:{d:.3,v:1.13,r:.04,rv:.1,l:[['m',0,176,[[1,.09,1],[2.32,.06,.5],[3.9,.04,.3],[7.2,.025,.2]],1],['n',0,.02,'bp',1800,1200,.9,.6]]},
  dunk:{d:1.0,v:0.86,rv:.25,l:[thud(0,120,34,.35,1.15),['n',0,.1,'lp',1800,500,.7,.9],['m',.01,310,[[1,.4,.6],[1.72,.32,.5],[2.71,.24,.4],[4.36,.14,.3]],.8]].concat([.09,.16,.22,.29,.35].map((t,i)=>['m',t,430+i*14,[[1,.07,.35-.05*i],[1.9,.05,.2-.03*i]],1]),[['n',.05,.3,'bp',4600,2100,.8,.4,{a:.03}]]),dr:1.4},
  block:{d:.3,v:1.15,r:.05,rv:.12,l:[['n',0,.04,'bp',1900,1300,1.2,1.1],thud(0,190,66,.16,1),clk(0,3400,.5,.012),['n',.02,.2,'bp',900,2200,1,.3,{a:.03}]],dr:1.3},
  steal:{d:.26,v:0.5,r:.05,l:[['n',0,.03,'bp',2200,1600,1.3,1],['n',.03,.18,'bp',800,2600,1.2,.5,{a:.03}],pluck(.05,A5,.3,.12)]},
  squeak:{d:.15,v:0.06,r:.14,gap:.35,l:[['s',0,.11,1750,2950,.5,{a:.012,c:2.6,vr:70,vd:.03}],['s',0,.11,2650,4300,.22,{a:.012,c:2.6}],['n',0,.09,'bp',3200,4600,3,.22,{a:.01}]]},
  net:{d:.3,v:0.21,r:.05,l:[['n',0,.26,'bp',3600,1900,.9,1,{a:.03,c:4}]]},
  three:{d:.75,v:0.54,rv:.22,l:[[0,A5],[.08,B5],[.16,D6]].flatMap(([t,f],i)=>[pluck(t,f,.55,i==2?.4:.12),['s',t,i==2?.4:.1,f/2,0,.14,{w:'saw',a:.008,c:3}]]).concat([thud(.16,140,50,.22,.8)])},
  ankles:{d:.6,v:0.57,rv:.15,l:[['s',0,.13,1900,3300,.4,{a:.01,c:2,vr:80,vd:.04}],['n',.08,.22,'bp',500,2200,1.2,.6,{a:.05}],thud(.26,130,55,.15,1),['n',.26,.12,'bp',900,500,.8,.5]]},
  organ:{d:2.35,v:0.12,rv:.3,l:[[0,.2,D5],[.24,.2,FS5],[.48,.2,A5],[.72,.34,D6],[1.12,.2,A5],[1.36,.7,D6]].flatMap(([t,l,f])=>[['s',t,l,f/2,0,.35,{a:.012,h:l*.7,c:5}],['s',t,l,f,0,.3,{a:.012,h:l*.7,c:5}],['s',t,l,f*1.5,0,.14,{a:.012,h:l*.7,c:5}],['s',t,l,f*2,0,.12,{a:.012,h:l*.7,c:5}]])},
  defense:{d:1.5,v:0.88,rv:.3,l:[0,.38].flatMap(t=>[['n',t,.26,'bp',520,430,3.2,1,{a:.05,h:.08,c:4}],['n',t,.26,'bp',1650,1400,4,.4,{a:.05,h:.08,c:4}],['s',t,.26,185,160,.22,{w:'saw',a:.05,h:.08,c:4}]]).concat([.78,1.0].flatMap(t=>[['n',t,.06,'hp',1700,1500,.7,.6],thud(t,170,75,.12,.9)]))},

  // ----- soccer -----
  kick:{d:.16,v:0.84,r:.06,l:[thud(0,190,85,.075,1),['n',0,.03,'bp',1300,800,1,.8]]},
  shot:{d:.32,v:1.12,r:.04,rv:.1,l:[thud(0,185,52,.16,1.1),['n',0,.045,'bp',1500,900,1,1],['n',.02,.26,'bp',500,1900,1,.4,{a:.07}]],dr:1.3},
  post:{d:1.3,v:0.59,rv:.25,l:[['m',0,466,[[1,.7,1],[2.76,.45,.55],[5.4,.28,.35],[8.93,.15,.2]],1],['n',0,.02,'bp',2600,1800,1,.6],thud(0,170,80,.08,.7)]},
  save:{d:.24,v:1.1,r:.05,l:[['n',0,.05,'bp',1100,700,1.1,1],thud(0,200,85,.1,.9),clk(0,2400,.4,.012),['n',.05,.16,'bp',900,500,.7,.3]]},
  slidet:{d:.5,v:0.36,r:.06,l:[['n',0,.42,'bp',1900,650,.7,.9,{a:.05,c:3}],thud(.05,120,60,.12,.6)]},
  header:{d:.15,v:1.15,r:.06,l:[['m',0,215,[[1,.05,1],[2.2,.03,.5]],1],['n',0,.025,'bp',1300,900,1,.7]]},
  touch:{d:.09,v:0.45,r:.1,gap:.07,l:[thud(0,210,120,.045,.9),['n',0,.02,'bp',1200,800,1,.6]]},
  goalnet:{d:.7,v:0.35,rv:.15,l:[['n',0,.55,'bp',2900,1300,.7,1,{a:.03,c:4}],thud(0,150,60,.12,.6)]},
  card:{d:.4,v:0.33,rv:.12,l:[['n',0,.06,'bp',2600,3600,1,.6,{a:.01}],pluck(.05,FS5*.944,.6,.12),pluck(.15,D5*.944,.7,.24)]},
  airhorn:{d:1.05,v:0.19,rv:.35,l:[[0,.16],[.2,.16],[.4,.6]].flatMap(([t,l])=>[466,470,587,698].map(f=>['s',t,l,f,f*.99,.24,{w:'saw',a:.01,h:l*.75,c:5}])),dr:1.3},

  // ----- the Neighborhood -----
  tstep:{d:.09,v:0.35,r:.12,gap:.12,l:[['n',0,.03,'bp',1500,900,.9,.8],thud(0,150,85,.045,.8),['n',.012,.05,'bp',2600,1800,.8,.18]]},
  gstep:{d:.12,v:0.12,r:.14,gap:.12,l:[['n',0,.1,'bp',2300,1200,.7,.8,{a:.012}],thud(0,105,65,.05,.6)]},
  sstep:{d:.15,v:0.11,r:.12,gap:.12,l:[['n',0,.13,'bp',1250,700,1.4,.9,{a:.02}],['n',.03,.08,'hp',3600,2600,.8,.22]]},
  wstep:{d:.1,v:0.49,r:.1,gap:.12,l:[wood(0,165,.9,.035),['n',0,.03,'bp',1100,800,1,.5]]},
  door:{d:.6,v:0.72,rv:.15,l:[clk(0,2400,.8,.014),clk(.05,1700,.7,.016),['s',.08,.26,310,430,.1,{w:'saw',a:.06,c:2,vr:23,vd:.05}],thud(.38,120,55,.14,1),['n',.38,.06,'lp',1400,500,.8,.7],['m',.02,2093,[[1,.3,.16],[2.76,.16,.08]],1]]},
  doorout:{d:.4,v:0.88,rv:.12,l:[clk(0,2000,.8,.014),['n',.02,.15,'bp',500,1200,.9,.3,{a:.05}],thud(.18,125,52,.15,1),['n',.18,.06,'lp',1500,500,.8,.8]]},
  shopbell:{d:.9,v:0.19,rv:.18,l:[bell(0,2093,.6,.4),bell(.13,2637,.6,.55),bell(.19,2093,.25,.3),clk(0,1700,.5,.02)]},
  carin:{d:.62,v:1.09,rv:.08,l:[clk(0,1900,.8,.02),['n',.02,.12,'bp',600,1000,.9,.3,{a:.04}],thud(.3,140,52,.13,1.1),['n',.3,.05,'lp',1700,600,.7,.9]]},
  ignite:{d:1.05,v:0.48,rv:.08,l:[0,.13,.26,.39].map(t=>['s',t,.12,150,118,.4,{w:'saw',a:.015,c:2.4,vr:46,vd:.16}]).concat([['s',.5,.5,52,88,.6,{w:'saw',a:.04,c:3}],['n',.5,.45,'lp',900,320,.8,.6,{a:.03,c:3}]]),dr:1.4},
  horn:{d:.6,v:0.24,rv:.18,l:[392,494].flatMap(f=>[['s',0,.45,f,f,.34,{w:'saw',a:.012,h:.33,c:6}],['s',0,.45,f*1.004,f*1.004,.26,{w:'sq',a:.012,h:.33,c:6}]])},
  bump:{d:.3,v:1.12,r:.08,rv:.08,l:[thud(0,130,50,.15,1),['n',0,.09,'lp',1600,500,.7,1],['m',0,520,[[1,.06,.35],[1.7,.05,.25]],1]]},
  crash:{d:1.1,v:0.8,r:.05,rv:.2,l:[thud(0,110,32,.35,1.1),['n',0,.3,'lp',2800,500,.7,1],['m',0,340,[[1,.18,.5],[1.43,.15,.45],[2.27,.12,.4],[3.61,.08,.3]],1],['n',.05,.6,'hp',4200,6000,.8,.4,{a:.01,c:4}]].concat([.12,.2,.27,.36,.5].map((t,i)=>bell(t,2600+i*430,.14,.12))),dr:1.5},
  boom:{d:2.0,v:1.15,rv:.35,l:[thud(0,95,22,1,1.3),['n',0,1.5,'lp',1700,110,.7,1.2,{c:4.4}],['n',0,.2,'bp',2400,700,.7,.7],['n',.25,1.2,'bp',1300,400,.7,.25,{a:.1,c:3}]],dr:1.8},
  siren:{d:1.5,v:0.077,rv:.25,l:[['s',0,.75,620,1240,.4,{w:'tri',a:.03,h:.68,c:6}],['s',.74,.74,1240,620,.4,{w:'tri',a:.01,h:.68,c:6}]]},
  whoop:{d:.42,v:0.12,rv:.2,l:[['s',0,.36,560,1500,.5,{w:'tri',a:.02,h:.22,c:6}],['s',0,.36,563,1508,.26,{w:'sq',a:.02,h:.22,c:6}]]},
  fame:{d:.9,v:0.22,rv:.3,l:[A5,D6,FS6,A6].map((f,i)=>bell(i*.055,f,.4,.3+i*.07)).concat([['n',0,.6,'hp',6500,9500,.8,.1,{a:.2,c:3}]])},
  bark:{d:.42,v:0.29,r:.06,rv:.15,l:[0,.2].flatMap(t=>[['s',t,.13,420,250,.5,{w:'saw',a:.012,c:3,vr:55,vd:.08}],['n',t,.12,'bp',1050,700,1.8,.6,{a:.01,c:3.4}]])},
  eat:{d:.6,v:0.43,r:.05,l:[0,.15,.31].flatMap(t=>[['n',t,.075,'bp',2100,1200,1,.9,{a:.006}],['n',t+.03,.05,'bp',900,700,1.2,.5]])},
  spray:{d:.7,v:0.17,l:[clk(0,1500,.6,.02),clk(.07,1700,.5,.02),['n',.14,.5,'hp',3600,4300,.8,.8,{a:.03,h:.32,c:5}]]},
  wrench:{d:.8,v:0.34,rv:.12,l:[0,.055,.11,.165,.22].map(t=>clk(t,3100,.6,.014)).concat([['m',.4,1240,[[1,.18,.7],[2.76,.11,.4],[5.4,.06,.2]],1],clk(.4,2300,.7,.02),['m',.56,1310,[[1,.18,.6],[2.76,.11,.35]],1]])},
  pour:{d:1.1,v:0.16,l:[['n',0,1,'bp',620,1250,2.4,1,{a:.1,h:.65,c:5}],['n',0,1,'hp',4200,4600,.8,.12,{a:.1,h:.65,c:5}],clk(0,1500,.6,.02),clk(1.0,1200,.8,.03)]},
  lift:{d:.8,v:0.62,rv:.15,l:[['m',0,310,[[1,.22,.8],[1.83,.17,.6],[2.94,.11,.4]],1],thud(0,120,50,.13,1),['m',.42,318,[[1,.22,.7],[1.83,.17,.5]],1],thud(.42,125,52,.13,.9)]},
  place:{d:.2,v:1.15,r:.04,l:[thud(0,150,62,.12,1),wood(0,240,.6,.05),['n',0,.03,'bp',1300,900,1,.5]]},
  splash:{d:.8,v:0.26,r:.06,rv:.12,l:[['n',0,.55,'bp',900,2600,.7,1,{a:.03,c:4}],['n',.1,.55,'hp',3600,5200,.8,.3,{a:.05,c:3.5}],thud(0,140,60,.12,.6)]},
  boost:{d:.8,v:0.28,rv:.12,l:[['n',0,.7,'bp',600,3600,.8,1,{a:.06,h:.2,c:4}],['s',0,.6,150,520,.2,{w:'saw',a:.05,c:2.4}]]},
  chat:{d:.26,v:0.17,r:.1,l:[0,.075,.14].map((t,i)=>['s',t,.06,[330,415,370][i],[370,390,310][i],.6,{w:'tri',a:.008,c:3}])},
  map:{d:.3,v:0.22,l:[['n',0,.1,'bp',2300,4200,.8,.8,{a:.02}],['n',.09,.14,'bp',3600,1700,.8,.8,{a:.02}],clk(.2,1500,.4,.016)]},
  flag:{d:.7,v:0.28,rv:.2,l:[pluck(0,A5,.5,.12),pluck(.09,A5,.5,.12),pluck(.18,D6,.7,.4),['n',.18,.35,'bp',900,2600,.9,.25,{a:.08}]]},
  thunder:{d:2.6,v:0.38,rv:.4,l:[['n',0,2.4,'lp',420,70,.7,1.2,{a:.05,c:3.2}],['n',.02,.3,'bp',1300,400,.7,.35],['n',.5,1.6,'lp',240,60,.7,.7,{a:.2,c:3}]]},
  bird:{d:.5,v:0.024,r:.18,rv:.35,l:[0,.12,.21].map((t,i)=>['s',t,.08,[3300,3900,3500][i],[4300,3300,4600][i],.6,{a:.012,c:3}])},
  bird2:{d:.7,v:0.031,r:.12,rv:.35,l:[0,.1,.2,.3,.4].map((t,i)=>['s',t,.06,4600-i*120,4100-i*120,.6,{a:.01,c:3}])},
  gull:{d:.95,v:0.024,r:.08,rv:.4,l:[0,.3,.56].map((t,i)=>['s',t,.26,1250-i*60,880-i*40,.55-i*.1,{w:'tri',a:.03,c:2.2,vr:17,vd:.02}])},
  busk:{d:2.1,v:0.16,rv:.2,gap:1.6,l:[[0,D4],[0,A4],[.25,FS4],[.5,A4],[.75,D5],[1,B5/2],[1,D5],[1.25,A4],[1.5,FS4],[1.5,D4]].map(([t,f],i)=>['m',t,f,[[1,.5,1],[2,.3,.45],[3,.18,.25],[4,.1,.14]],.42-(i%3)*.05])},
  shutter:{d:.24,v:0.67,rv:.1,l:[clk(0,2600,.9,.014),wood(0,620,.5,.02),['n',.03,.09,'bp',3800,2600,1.4,.35,{a:.01}],clk(.13,1900,.9,.016),wood(.13,480,.5,.024)]},
  crow:{d:.4,v:0.027,r:.1,rv:.4,l:[['s',0,.3,820,640,.5,{w:'saw',a:.03,c:2.4,vr:60,vd:.05}],['n',0,.3,'bp',1500,1200,2,.4,{a:.03,c:2.4}]]},

  // ----- steady sounds -----
  L_engine:{d:1.2,loop:1,v:0.24,l:'engine'},
  L_skid:{d:1.1,loop:1,v:0.14,l:[['n',0,1.1,'bp',1500,1500,5,.9,{a:0,h:1.1}],['n',0,1.1,'bp',2350,2350,7,.6,{a:0,h:1.1}],['s',0,1.1,1480,1500,.24,{w:'saw',a:0,h:1.1,vr:29,vd:.03}]]},
  L_wind:{d:4,loop:1,v:0.09,l:[['n',0,4,'bp',420,560,.9,1,{a:0,h:4}],['n',0,4,'bp',560,380,1.6,.7,{a:0,h:4}]]},
  L_road:{d:2,loop:1,v:0.1,l:[['n',0,2,'lp',520,520,.7,1,{a:0,h:2}],['n',0,2,'bp',1500,1500,.7,.2,{a:0,h:2}]]},
  L_city:{d:4,loop:1,v:0.097,l:[['n',0,4,'lp',210,240,.7,1,{a:0,h:4}],['n',0,4,'bp',520,430,.8,.22,{a:0,h:4}],['s',0,4,58,58,.05,{a:0,h:4}]]},
  L_rain:{d:3,loop:1,v:0.1,l:[['n',0,3,'hp',2600,2600,.7,.6,{a:0,h:3}],['n',0,3,'bp',900,900,.7,.35,{a:0,h:3}]].concat(Array.from({length:44},(_,i)=>clk(.03+i*.066,2600+(i*937)%3400,.5,.012)))},
  L_waves:{d:7,loop:1,v:0.069,l:[['n',0,3.6,'bp',420,1300,.6,.9,{a:1.8,c:2.6}],['n',3.2,3.7,'bp',380,1150,.6,.9,{a:1.9,c:2.4}],['n',0,7,'lp',260,260,.7,.35,{a:0,h:7}]]},
  L_fire:{d:2.4,loop:1,v:0.27,l:[['n',0,2.4,'lp',600,520,.7,.8,{a:0,h:2.4}]].concat(Array.from({length:26},(_,i)=>clk(.05+i*.088+(i*37%11)*.004,1500+(i*733)%2600,.3+(i%5)*.1,.014)))}};
 // an engine: one firing after another through a pipe that rings, a little uneven like the real thing
 function engine(sr){const f=55,fires=66,n=Math.round(sr*fires/f),o=new Float32Array(n);
  const amp=[1,.86,.94,.8],res=[[118,14,1],[245,10,.62],[520,8,.34],[1150,6,.13]],st=res.map(()=>[0,0]);let pk=0;
  for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){const k=i*f/sr,c=Math.floor(k),x=k-c,a=amp[c%4],e=x<.05?x/.05:Math.exp(-(x-.05)*9);let inp=e*a*.8+(rr()*2-1)*e*.22,y=inp*.25;
    res.forEach(([fr,q,g],j)=>{const w=TAU*fr/sr,r=Math.exp(-w/(2*q)*1.6),s=st[j],v=inp*(1-r)+2*r*Math.cos(w)*s[0]-r*r*s[1];s[1]=s[0];s[0]=v;y+=v*g*1.8});o[i]=y}
  let dc=0;for(let i=0;i<n;i++)dc+=o[i];dc/=n;for(let i=0;i<n;i++){o[i]=Math.tanh((o[i]-dc)*1.6);pk=Math.max(pk,Math.abs(o[i]))}for(let i=0;i<n;i++)o[i]*=.8/pk;return o}
 function render(sr,name){const rc=RC[name];if(!rc)return null;return rc.l=='engine'?engine(sr):synth(sr,rc)}

 // ---------- the speakers ----------
 const curve=x=>Math.pow(x/100,1.6);
 function bus(k){return S.bus[k]||null}
 function build(ac){const G=v=>{const g=ac.createGain();g.gain.value=v;return g},out=G(curve(S.v.all)),lim=ac.createDynamicsCompressor(),real=ac.destination;
  lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.12;out.connect(lim);lim.connect(real);S.bus.out=out;
  ['ui','game','crowd','town'].forEach(k=>{const g=G(curve(S.v[k]));g.connect(out);S.bus[k]=g});
  // a small room: a short burst of fading noise that everything can be sent into
  const n=Math.round(ac.sampleRate*.9),ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,3.2)*(i<ac.sampleRate*.008?.15:1);lp+=((rr()*2-1)-lp)*(.55-.4*i/n);d[i]=lp*e}}
  ['ui','game','crowd','town'].forEach(k=>{const c=ac.createConvolver();c.buffer=ir;c.connect(S.bus[k]);S.bus[k+'R']=c});
  // older sounds plug straight into the speakers (AC.destination): hand them a slider instead
  try{Object.defineProperty(ac,'destination',{configurable:true,get:()=>S.bus[S.via]||S.bus.game})}catch(e){}
  try{if(typeof XCG!='undefined'&&XCG){XCG.disconnect();XCG.connect(S.bus.crowd)}}catch(e){}}
 function ctx(){if(S.ac)return S.ac;if(!master())return null;let ac=null;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
  try{if(typeof AC!='undefined'){if(!AC){if(typeof sInit=='function')sInit();if(!AC&&typeof sInit!='function')AC=new A()}ac=AC}else ac=new A()}catch(e){return null}
  if(!ac)return null;S.ac=ac;try{build(ac)}catch(e){console.error(e)}return ac}
 function wake(){const ac=ctx();if(ac&&ac.state!='running'&&ac.state!='closed')try{const p=ac.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
 ['pointerdown','touchend','keydown'].forEach(t=>addEventListener(t,wake,{capture:true,passive:true}));
 function buf(name){if(S.buf[name])return S.buf[name];const ac=S.ac,a=render(ac.sampleRate,name);if(!a)return null;const b=ac.createBuffer(1,a.length,ac.sampleRate);b.getChannelData(0).set(a);return S.buf[name]=b}
 const PRE='press hover nav go ok back on off pick open up down sim deal money train nope type pop toast'.split(' ');
 function warm(list){const q=(list||PRE).slice(),go=()=>{if(!S.ac||!q.length)return;try{buf(q.shift())}catch(e){}setTimeout(go,8)};setTimeout(go,60)}
 function play(name,o){o=o||{};const rc=RC[name];if(!rc||!master())return null;if(S.log){S.log.push(name);if(S.log.length>400)S.log.shift()}const ac=ctx();if(!ac||ac.state=='closed')return null;
  const now=ac.currentTime,at=o.at||0;if(!o.force&&now+at-(S.on[name]||-9)<(rc.gap||.025))return null;S.on[name]=now+at;if(S.voices>44)return null;
  try{const b=buf(name),s=ac.createBufferSource(),g=ac.createGain(),k=o.bus||'game',t=now+at;s.buffer=b;s.playbackRate.value=(o.p||1)*(rc.r?1+(rr()*2-1)*rc.r:1);g.gain.value=(rc.v==null?.5:rc.v)*(o.v==null?1:o.v);s.connect(g);let e=g;
   if(o.pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,o.pan));g.connect(p);e=p}
   e.connect(S.bus[k]||S.bus.game);const rv=o.rv==null?rc.rv:o.rv;if(rv){const w=ac.createGain();w.gain.value=rv;e.connect(w);w.connect(S.bus[k+'R']||S.bus.gameR)}
   S.voices++;s.onended=()=>{S.voices--;try{g.disconnect();e.disconnect()}catch(x){}};s.start(t);return s}catch(e){return null}}
 function loop(name,k){const h={name,n:null,off:0};
  h.set=(v,p,cut)=>{const ac=ctx();if(!ac)return h;if(!(v>.0005)||!master()){if(!h.n)return h;v=0}
   try{const t=ac.currentTime;if(!h.n){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf(name);s.loop=true;f.type='lowpass';f.frequency.value=cut||18000;g.gain.value=0;s.connect(f);f.connect(g);g.connect(S.bus[k||'town']||S.bus.game);s.start(t,rr()*s.buffer.duration*.8);h.n={s,f,g}}
    const N=h.n,x=v*(RC[name].v||.5);N.g.gain.cancelScheduledValues(t);N.g.gain.setTargetAtTime(x,t,.06);N.g.gain.setTargetAtTime(0,t+.45,.12);
    if(p)N.s.playbackRate.setTargetAtTime(p,t,.05);if(cut)N.f.frequency.setTargetAtTime(cut,t,.06);
    if(v>.0005)h.off=0;else if(!h.off)h.off=t;else if(t-h.off>1.5)h.stop()}catch(e){}return h};
  h.stop=()=>{if(!h.n)return;try{h.n.s.stop();h.n.g.disconnect()}catch(e){}h.n=null;h.off=0};return h}
 function via(k,fn){const w=S.via;S.via=k;try{return fn()}finally{S.via=w}}
 function vol(k,x){if(x==null)return S.v[k];S.v[k]=Math.max(0,Math.min(100,Math.round(x)));try{localStorage.setItem(KEY,JSON.stringify(S.v))}catch(e){}
  if(S.ac){const g=k=='all'?S.bus.out:S.bus[k];if(g)g.gain.setTargetAtTime(curve(S.v[k]),S.ac.currentTime,.02)}return S.v[k]}
 // another tab, or the game behind the Neighborhood, moved a slider
 addEventListener('storage',e=>{if(e.key!=KEY||!e.newValue)return;try{const o=JSON.parse(e.newValue);for(const k in DEF)if(typeof o[k]=='number'&&o[k]!==S.v[k]){S.v[k]=o[k];if(S.ac){const g=k=='all'?S.bus.out:S.bus[k];if(g)g.gain.setTargetAtTime(curve(o[k]),S.ac.currentTime,.02)}}}catch(x){}});
 return{play,loop,via,vol,wake,ctx,warm,render,RC,DEF,ft,master,bus,rr,state:S}})();
