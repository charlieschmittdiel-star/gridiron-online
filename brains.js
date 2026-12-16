'use strict';
// People with brains (Neighborhood). Everyone walking around town used to pace up and down one stretch of sidewalk.
// Now each person has a name, a personality and needs that grow over time (hunger, energy, fun, fitness, friends,
// shopping). When one gets big enough they pick a goal and make a plan to get it done:
//   goal                          how they do it
//   🍔 eat                         walk to the Corner Diner (or grab a snack at the Fuel Stop), go in, come out full
//   🏋️ work out                    walk to Northside Gym and train inside
//   🛍️ shop                        Threadline Clothing, Pro Shop Sports or Miller Motors
//   🏠 go home and rest            walk to their own house and go inside (also where they run after a near miss)
//   🏀⚽🏈 play                     go to a pickup court or field and run around in it
//   🌳 hang out                    find a spot in the park and enjoy it
//   💬 catch up with a friend      walk to someone they know (who might be walking somewhere too) and chat
//   ⭐ meet you                    fans (when you're famous) come over to say hi, then go about their day
//   🚶 take a walk                 when nothing else is pressing
// Routes follow the sidewalks (a map of them is built from the walking paths), cutting across lawns only from a
// sidewalk to a door. Before stepping into a street they look both ways and wait for cars, and traffic stops for
// someone crossing. People also live in Eastgate (inside the Highway 1 loop): they go to the mall, the Dome,
// Hex Hall, Triangle Plaza and the benches. Walk up to someone to see their name and what they're doing; doors
// tell you who's inside. Game features: "Neighborhood people" switches it off (back to pacing a sidewalk).
// Wraps hdNpcs, hdStep, hdEnter, hdCarDraw and tfAhead. Load after areas.js.
{const add=[['Career','hoodBrain','Neighborhood people','People in the Neighborhood have their own needs and goals: they eat at the diner, work out, shop, go home, play pickup, hang out in the park, meet up with friends, and (when you\'re famous) come say hi. They look both ways before crossing.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const brOn=()=>typeof feat!='function'||feat('hoodBrain');
const BR_NAMES=['Maya','Leo','Priya','Sam','Jonah','Ava','Marcus','Lena','Omar','Rosa','Theo','Nina','Dev','Grace','Hugo','Ivy','Malik','June','Felix','Zoe','Ray','Hana','Cole','Lucy','Andre','Mei','Diego','Tess','Ken','Ruby','Eli','Nora','Jamal','Iris','Gabe','Sofia','Wes','Kira','Paul','Alma','Rico','Bea'];
const BR_G={eat:['🍔','hungry'],gym:['🏋️','time to train'],shop:['🛍️','wants something new'],home:['🏠','tired, heading home'],play:['🏀','up for a pickup game'],park:['🌳','enjoying the park'],
 chat:['💬','catching up with'],fan:['⭐','wants to meet you'],walk:['🚶','out for a walk'],show:['🎟️','going to a show'],art:['🏛️','into sports history'],skate:['🛹','skating the plaza'],bench:['🪑','taking a break']};
// ---------- the sidewalk map: points joined by walkable lines ----------
function brClear(a,b,rad){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/8));for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;if(hdSolid(x,y,rad||5))return false}return true}
function brNet(segs){const S=segs.map(s=>({a:[s[0],s[1]],b:[s[2],s[3]],pts:[]})),nodes=[],node=(x,y)=>{for(let i=0;i<nodes.length;i++)if(Math.abs(nodes[i][0]-x)<3&&Math.abs(nodes[i][1]-y)<3)return i;nodes.push([x,y]);return nodes.length-1};
 const proj=(s,x,y)=>{const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],l2=dx*dx+dy*dy||1,u=clamp(((x-s.a[0])*dx+(y-s.a[1])*dy)/l2,0,1);return[s.a[0]+dx*u,s.a[1]+dy*u,u]};
 S.forEach(s=>s.pts.push([0,node(s.a[0],s.a[1])],[1,node(s.b[0],s.b[1])]));
 // where two lines cross
 for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const p=S[i],q=S[j],r=[p.b[0]-p.a[0],p.b[1]-p.a[1]],s=[q.b[0]-q.a[0],q.b[1]-q.a[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)continue;
  const qp=[q.a[0]-p.a[0],q.a[1]-p.a[1]],t=(qp[0]*s[1]-qp[1]*s[0])/den,u=(qp[0]*r[1]-qp[1]*r[0])/den;if(t<-.001||t>1.001||u<-.001||u>1.001)continue;const k=node(p.a[0]+r[0]*t,p.a[1]+r[1]*t);p.pts.push([t,k]);q.pts.push([u,k])}
 // a line ending at (or a short street-crossing away from) another line joins it
 const bridges=[];S.forEach((s,i)=>[s.a,s.b].forEach(E=>{let best=null;S.forEach((t,j)=>{if(j===i)return;const p=proj(t,E[0],E[1]),d=Math.hypot(p[0]-E[0],p[1]-E[1]);if(d<90&&(!best||d<best.d))best={d,t,p}});
  if(!best)return;const k=node(best.p[0],best.p[1]);best.t.pts.push([best.p[2],k]);const e=node(E[0],E[1]);if(k!==e)bridges.push([e,k])}));
 const adj=nodes.map(()=>[]),edges=[],link=(a,b)=>{if(a===b||adj[a].some(q=>q[0]===b))return;if(!brClear(nodes[a],nodes[b],4))return;const d=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);adj[a].push([b,d]);adj[b].push([a,d]);edges.push([a,b])};
 S.forEach(s=>{s.pts.sort((x,y)=>x[0]-y[0]);for(let i=1;i<s.pts.length;i++)link(s.pts[i-1][1],s.pts[i][1])});bridges.forEach(([a,b])=>link(a,b));
 return{nodes,adj,edges,cache:new Map()}}
// from a point to the nearest line it can walk to (straight, or round a corner); cached for doors
function brLeg(p,q){if(brClear(p,q))return[q];const c1=[q[0],p[1]],c2=[p[0],q[1]];if(brClear(p,c1)&&brClear(c1,q))return[c1,q];if(brClear(p,c2)&&brClear(c2,q))return[c2,q];return null}
function brAttach(N,p,keep){const key=keep?Math.round(p[0])+','+Math.round(p[1]):null;if(key&&N.cache.has(key))return N.cache.get(key);
 const c=N.edges.map(([a,b])=>{const A=N.nodes[a],B=N.nodes[b],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy||1,u=clamp(((p[0]-A[0])*dx+(p[1]-A[1])*dy)/l2,0,1),x=A[0]+dx*u,y=A[1]+dy*u;return{a,b,pt:[x,y],d:Math.hypot(p[0]-x,p[1]-y),da:Math.sqrt(l2)*u,db:Math.sqrt(l2)*(1-u)}}).sort((x,y)=>x.d-y.d);
 let r=null;for(let i=0;i<Math.min(6,c.length);i++){if(c[i].d>420)break;const L=c[i].d<2?[]:brLeg(c[i].pt,p);if(L){r=Object.assign(c[i],{leg:L});break}}if(key)N.cache.set(key,r);return r}
// a route of points from p to t along the sidewalks (or null)
function brRoute(N,p,t,keepT){const A=brAttach(N,p),B=brAttach(N,t,keepT);if(!A||!B)return null;
 const back=(A.leg.length?[...A.leg].reverse().slice(1).concat([A.pt]):[A.pt]),tail=B.leg.slice();   // A.leg runs pt -> p; we need p -> pt
 if((A.a===B.a&&A.b===B.b)||(A.a===B.b&&A.b===B.a))return back.concat([B.pt],tail);
 const n=N.nodes.length,dist=new Array(n).fill(1e12),prev=new Array(n).fill(-1),done=new Array(n).fill(0);dist[A.a]=A.da;dist[A.b]=A.db;
 for(;;){let u=-1,bd=1e12;for(let i=0;i<n;i++)if(!done[i]&&dist[i]<bd){bd=dist[i];u=i}if(u<0)break;done[u]=1;if(done[B.a]&&done[B.b])break;for(const[v,d]of N.adj[u])if(dist[u]+d<dist[v]){dist[v]=dist[u]+d;prev[v]=u}}
 const ea=dist[B.a]+B.da,eb=dist[B.b]+B.db;let k=ea<eb?B.a:B.b;if(Math.min(ea,eb)>=1e12)return null;const path=[];while(k>=0){path.unshift(N.nodes[k]);k=prev[k]}
 return back.concat(path,[B.pt],tail)}
// ---------- the town's sidewalks and the places people go ----------
let BRW=null;
function brWorld(){if(BRW)return BRW;const town=brNet(HDNPCW),B=k=>HDBLD.find(b=>b.k==k),door=b=>b?hdDoor(b):null,W={town,eg:null,spots:{town:{},eg:{}}};
 const T=W.spots.town,add=(k,n,p,g)=>{if(p&&brAttach(town,p,1))(T[g]=T[g]||[]).push({k,n,p})};
 add('diner','Corner Diner',door(B('diner')),'eat');add('gas','the Fuel Stop',door(B('gas')),'eat');add('gym','Northside Gym',door(B('gym')),'gym');
 add('clothes','Threadline Clothing',door(B('clothes')),'shop');add('sports','Pro Shop Sports',door(B('sports')),'shop');add('cars','Miller Motors',door(B('cars')),'shop');
 W.homes=HDHOUSE.map((h,i)=>({k:'house'+i,n:'home',p:[h.x+h.w/2,h.y+h.h+12]})).filter(o=>brAttach(town,o.p,1));
 // spots in the park and at the pickup courts (not on a road, not in anything solid)
 const R0=arR(31337),pick=(x,y,w,h,n,g,lbl)=>{let c=0,t=0;while(c<n&&t++<400){const p=[x+R0()*w,y+R0()*h];if(hdSolid(p[0],p[1],12)||brRoad(p[0],p[1])||!brAttach(town,p,1))continue;(T[g]=T[g]||[]).push({k:g+c,n:lbl,p,x,y,w,h});c++}};
 if(typeof EV_PARK!='undefined')pick(EV_PARK.x,EV_PARK.y,EV_PARK.w,EV_PARK.h,8,'park','the park');
 (typeof HDZONE!='undefined'?HDZONE:[]).forEach(z=>pick(z.x+20,z.y+20,z.w-40,z.h-40,2,'play',z.n.replace(/^Pickup /,'the ')+' '+(z.k=='court'?'court':'field')));
 // Eastgate, inside the Highway 1 loop (its own sidewalks; the highway keeps people in)
 if(typeof AR_WALK!='undefined'){const segs=AR_WALK.filter(w=>!(w[0]==5960&&w[2]==5960)).concat([[5960,1254,5960,1330],[5960,1330,6170,1330],[5640,1720,6170,1720]]);W.eg=brNet(segs);
  const E=W.spots.eg,ad=(k,n,p,g)=>{if(brAttach(W.eg,p,1))(E[g]=E[g]||[]).push({k,n,p})},P=k=>PLACES.find(q=>q.k==k);
  ad('pl_mall','Eastgate Mall',P('mall').door,'shop');ad('pl_mall','the mall food court',P('mall').door,'eat');ad('pl_dome','The Dome',P('dome').door,'show');ad('pl_hex','Hex Hall',P('hex').door,'art');
  [[5880,1560],[6060,1560],[5980,1730]].forEach((p,i)=>ad('plaza'+i,'Triangle Plaza',p,'skate'));(typeof AR_BENCH!='undefined'?AR_BENCH:[]).forEach((b,i)=>ad('bench'+i,'a bench',[b[0],b[1]-16],'bench'))}
 BRW=W;return W}
// ---------- one person's brain ----------
const BR_NEED=['hunger','tired','fun','fit','social','shop'];
function brMake(n,i,net){const R=arR(1000+i*7919),tr={food:.5+R(),fit:.3+R()*1.1,shop:.3+R(),social:.4+R(),fan:.2+R()*1.1,park:.4+R()*.8};
 const nd={};BR_NEED.forEach(k=>nd[k]=R()*65);return{i,name:BR_NAMES[i%BR_NAMES.length],net,tr,nd,x:n.x,y:n.y,a:0,goal:null,path:null,pi:0,act:null,hid:0,wait:0,mem:{},home:null,think:R()*3}}
function brNet0(br){const W=brWorld();return br.net=='eg'?W.eg:W.town}
function brSpots(br,g){const W=brWorld();return(W.spots[br.net]||{})[g]||[]}
// what to do next: each goal scores by how big its need is, times how much this person cares about it
function brChoose(n,br){const nd=br.nd,tr=br.tr,f=fame(),me=HD.me,first=(meRow()||{n:''}).n.split(' ')[0],opts=[];
 const go=(k,score,spot,o)=>{if(spot)opts.push(Object.assign({k,score:score+Math.random()*12,spot},o||{}))},one=a=>a.length?a[(Math.random()*a.length)|0]:null,near=a=>a.slice().sort((x,y)=>Math.hypot(x.p[0]-br.x,x.p[1]-br.y)-Math.hypot(y.p[0]-br.x,y.p[1]-br.y))[Math.random()<.7?0:Math.min(1,a.length-1)]||null;
 if(br.net=='town'){
  const eat=brSpots(br,'eat');go('eat',nd.hunger*tr.food,eat.length?(Math.random()<.75?eat[0]:one(eat)):null,{dur:12+Math.random()*8});
  go('gym',nd.fit*tr.fit,one(brSpots(br,'gym')),{dur:15+Math.random()*10});go('shop',nd.shop*tr.shop,one(brSpots(br,'shop')),{dur:10+Math.random()*8});
  if(br.home)go('home',nd.tired+(br.mem.shaken?300:0),br.home,{dur:20+Math.random()*15});
  go('play',nd.fun*tr.fit*.9,one(brSpots(br,'play')),{dur:15+Math.random()*10});go('park',(nd.fun*.6+nd.social*.3)*tr.park,near(brSpots(br,'park')),{dur:12+Math.random()*10});
  // a fan who spots you (you're walking around and famous) comes over
  if(f>=25&&!HD.drive&&!HD.pan&&Math.hypot(me.x-br.x,me.y-br.y)<650&&(!br.mem.metT||HD.t-br.mem.metT>150)&&!HD.npc.some(q=>q.br&&q.br.goal&&q.br.goal.k=='fan'))go('fan',(25+f*.6)*tr.fan,{n:first||'you',p:[me.x,me.y],live:'me'},{dur:3})}
 else{go('eat',nd.hunger*tr.food,one(brSpots(br,'eat')),{dur:12+Math.random()*8});go('shop',nd.shop*tr.shop,one(brSpots(br,'shop')),{dur:10+Math.random()*8});
  go('show',nd.fun*.8,one(brSpots(br,'show')),{dur:14+Math.random()*10});go('art',nd.fun*.5+20*tr.park,one(brSpots(br,'art')),{dur:10+Math.random()*8});
  go('skate',nd.fun*tr.fit*.7,one(brSpots(br,'skate')),{dur:8+Math.random()*8});go('bench',nd.tired+(br.mem.shaken?300:0),near(brSpots(br,'bench')),{dur:12+Math.random()*10})}
 // a friend to catch up with: someone on the same sidewalks who isn't busy
 if(nd.social>30){const fr=HD.npc.filter(q=>q!==n&&q.br&&q.br.net==br.net&&!q.br.hid&&!q.ev&&!q.br.chatW&&Math.hypot(q.x-br.x,q.y-br.y)<900);
  const q=fr.length?fr[(Math.random()*fr.length)|0]:null;if(q)go('chat',nd.social*tr.social,{n:q.br.name,p:[q.x,q.y],live:q},{dur:7+Math.random()*3})}
 // nothing pressing: a walk to somewhere on the sidewalks
 const N=brNet0(br),nn=N.nodes[(Math.random()*N.nodes.length)|0];if(nn)go('walk',18,{n:'a walk',p:nn},{dur:0});
 opts.sort((a,b)=>b.score-a.score);
 for(const o of opts){const path=brRoute(N,[br.x,br.y],o.spot.p,!o.spot.live);if(path){br.goal=o;br.path=path;br.pi=0;br.act=null;br.reT=0;return true}}
 br.goal=null;br.path=null;br.think=2;return false}
// what doing it does to the needs
function brDone(br,k){const nd=br.nd,dn=(q,v)=>nd[q]=clamp(nd[q]+v,0,100);
 ({eat:()=>{nd.hunger=0;dn('tired',-10)},gym:()=>{nd.fit=0;dn('tired',15);dn('hunger',15)},shop:()=>{nd.shop=0;dn('fun',-15)},home:()=>{nd.tired=0;br.mem.shaken=0},
  play:()=>{nd.fun=0;dn('fit',-40);dn('tired',12);dn('hunger',10)},park:()=>{dn('fun',-55);dn('social',-15);dn('tired',-10)},chat:()=>{nd.social=0;dn('fun',-15)},
  fan:()=>{dn('fun',-40);nd.social=Math.max(0,nd.social-30)},walk:()=>{dn('fun',-12)},show:()=>{nd.fun=0},art:()=>{dn('fun',-45)},skate:()=>{dn('fun',-50);dn('fit',-20)},bench:()=>{nd.tired=0;br.mem.shaken=0}}[k]||(()=>{}))()}
const BR_CHAT=[['Did you see the game?','What a finish!'],['Heading to the diner?','Always.'],['Nice day out.','Sure is.'],['How\'s the family?','All good, thanks!'],['Going to the gym later?','Maybe tomorrow...'],['Love the new jacket.','Thanks! Threadline.']];
// one step of one person
function brStep(n,dt,near){const br=n.br,nd=br.nd,tr=br.tr;
 nd.hunger=Math.min(100,nd.hunger+dt*.55*(.5+tr.food*.5));nd.tired=Math.min(100,nd.tired+dt*.3);nd.fun=Math.min(100,nd.fun+dt*.45);nd.fit=Math.min(100,nd.fit+dt*.35*tr.fit);nd.social=Math.min(100,nd.social+dt*.4*tr.social);nd.shop=Math.min(100,nd.shop+dt*.25*tr.shop);
 if(n.say==='Hey! Watch it!'&&n.sayT>1.6&&!br.mem.shaken){br.mem.shaken=1;br.goal=null;br.path=null;br.act=null;br.hid=0;br.think=0}
 if(n.ev){br.hid=0;return}                                                    // something's happening with you (npcev.js): stay put
 // chatting (someone came over to talk to this person)
 if(br.chatW){const q=br.chatW;br.chatT-=dt;n.stop=Math.max(n.stop,.15);if(q&&q.br){br.a=Math.atan2(q.y-br.y,q.x-br.x)}if(br.chatT<=0||!q||!q.br||q.br.goal==null||q.br.goal.k!='chat'){br.chatW=null}return}
 // doing the goal (inside a building, or standing / running about at a spot)
 if(br.act){const A=br.act,G=br.goal;A.t-=dt;
  if(A.k=='in'){br.hid=1}
  else if(A.k=='roam'){const z=G.spot;if(!A.to||Math.hypot(A.to[0]-br.x,A.to[1]-br.y)<4||A.tt<=0){A.tt=2+Math.random()*2;for(let i=0;i<8;i++){const p=[z.x+Math.random()*z.w,z.y+Math.random()*z.h];if(!hdSolid(p[0],p[1],10)&&!brRoad(p[0],p[1])&&brClear([br.x,br.y],p)){A.to=p;break}}}
   A.tt-=dt;if(A.to){const dx=A.to[0]-br.x,dy=A.to[1]-br.y,d=Math.hypot(dx,dy),v=Math.min(d,n.sp*1.7*dt);if(d>1){br.x+=dx/d*v;br.y+=dy/d*v;br.a=Math.atan2(dy,dx);n.ph+=dt*14}}}
  else if(A.k=='chat'){const q=G.spot.live;n.stop=Math.max(n.stop,.15);if(q&&q.br){br.a=Math.atan2(q.y-br.y,q.x-br.x);q.br.chatW=n;q.br.chatT=Math.max(q.br.chatT||0,.3)}
   A.lt-=dt;if(A.lt<=0&&near){A.lt=2.1;const L=A.lines,j=A.j++;if(j<L.length*2){const who=j%2?q:n;if(who){who.say=L[j>>1][j%2];who.sayT=1.9}}}}
  else n.stop=Math.max(n.stop,.15);
  if(A.t<=0){if(br.hid){br.hid=0;br.x=G.spot.p[0];br.y=G.spot.p[1]}brDone(br,G.k);if(G.k=='chat'&&G.spot.live&&G.spot.live.br){brDone(G.spot.live.br,'chat');G.spot.live.br.chatW=null}br.goal=null;br.act=null;br.think=.5+Math.random()*2}
  return}
 if(!br.goal){if((br.think-=dt)<=0)brChoose(n,br);if(!br.goal){n.stop=Math.max(n.stop,.15);return}}
 const G=br.goal;
 // a moving target (a friend, or you): re-plan every couple of seconds; give up after a while
 if(G.spot.live){G.age=(G.age||0)+dt;const L=G.spot.live,lx=L==='me'?HD.me.x:L.x,ly=L==='me'?HD.me.y:L.y;
  if(G.age>45||(L==='me'&&(HD.drive||HD.pan))||(L!=='me'&&(!L.br||L.br.hid||L.ev))){br.goal=null;br.path=null;br.think=1;return}
  const d=Math.hypot(lx-br.x,ly-br.y);
  if(d<(L==='me'?46:30)){br.path=null;
   if(L==='me'){const f=fame(),first=(meRow()||{n:''}).n.split(' ')[0];n.say=[`${first}! I'm your biggest fan!`,`It's really you! Have a great game!`,`Can I get a picture? ...Thanks, ${first}!`,`Big fan! Go get 'em this week!`][(Math.random()*4)|0];n.sayT=2.8;n.stop=Math.max(n.stop,2.6);n.cool=20;br.mem.metT=HD.t;brDone(br,'fan');br.goal=null;br.think=2.5;return}
   br.act={k:'chat',t:G.dur,lt:.2,j:0,lines:[BR_CHAT[(Math.random()*BR_CHAT.length)|0],brFan2()].filter(Boolean)};br.a=Math.atan2(ly-br.y,lx-br.x);return}
  if((br.reT=(br.reT||0)-dt)<=0){br.reT=2;const p=brRoute(brNet0(br),[br.x,br.y],[lx,ly]);if(p){br.path=p;br.pi=0}}}
 // walking the plan
 const P=br.path;if(!P||br.pi>=P.length){if(G.spot.live)return;
  const s=G.spot;br.x=s.p[0];br.y=s.p[1];if(G.k=='walk'){brDone(br,'walk');br.goal=null;br.think=1+Math.random()*3;return}
  br.act={k:/^(eat|gym|shop|home|show|art)$/.test(G.k)?'in':s.w?'roam':'stand',t:G.dur};if(br.act.k=='in'){br.hid=1;br.inN=s.n}return}
 if(n.stop>0){if(near&&brRoad(br.x,br.y)&&!n.ev)n.stop=0;else return}           // never stand about in the street
 const to=P[br.pi],dx=to[0]-br.x,dy=to[1]-br.y,d=Math.hypot(dx,dy),sp=n.sp*(G.k=='fan'?1.5:G.k=='home'&&br.mem.shaken?1.9:1);
 // look both ways: about to step into a street with a car coming? wait (but not forever)
 if(near&&d>0){const ax=br.x+dx/d*26,ay=br.y+dy/d*26;if(!brRoad(br.x,br.y)&&brRoad(ax,ay)){const car=brCarNear(ax,ay);if(car&&br.wait<7){br.wait+=dt;n.stop=Math.max(n.stop,.12);br.a=Math.atan2(car.y-br.y,car.x-br.x);return}}else br.wait=0}
 if(d<=sp*dt+.5){br.x=to[0];br.y=to[1];br.pi++}else{br.x+=dx/d*sp*dt;br.y+=dy/d*sp*dt;br.a=Math.atan2(dy,dx)}}
function brFan2(){const p=meRow&&meRow(),f=fame();if(!p||f<30)return null;const first=p.n.split(' ')[0];return[`Is that ${first} over there?`,`No way! Go say hi!`]}
// "in the street" = close to where cars drive (a grid made once from the traffic lanes; the road shapes include sidewalks)
let BR_ST=null;const BR_C=12;
function brRoad(x,y){if(!BR_ST){const W=Math.ceil(HDW/BR_C),H=Math.ceil(HDH/BR_C),g=new Uint8Array(W*H),R=24;
  const mark=(x,y)=>{for(let i=Math.floor((x-R)/BR_C);i<=Math.floor((x+R)/BR_C);i++)for(let j=Math.floor((y-R)/BR_C);j<=Math.floor((y+R)/BR_C);j++){if(i<0||j<0||i>=W||j>=H)continue;const cx=(i+.5)*BR_C,cy=(j+.5)*BR_C;if(Math.hypot(cx-x,cy-y)<=R)g[j*W+i]=1}};
  (typeof TF_LANES!='undefined'?TF_LANES:[]).forEach(L=>{const P=L.p||[];for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/8));for(let s=0;s<=n;s++)mark(a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n)}});
  BR_ST={g,W,H}}
 const i=Math.floor(x/BR_C),j=Math.floor(y/BR_C);return i>=0&&j>=0&&i<BR_ST.W&&j<BR_ST.H&&BR_ST.g[j*BR_ST.W+i]===1}
function brCarNear(x,y){let best=null;const ck=(o,v)=>{if(Math.abs(v)<25)return;const d=Math.hypot(o.x-x,o.y-y),dir=Math.sign(v),come=((x-o.x)*Math.cos(o.a)+(y-o.y)*Math.sin(o.a))*dir>0;if(d<170&&(come||d<60)&&(!best||d<best.d))best={d,x:o.x,y:o.y}};
 (HD.tf||[]).forEach(t=>{if(!t.gone)ck(t,t.v)});if(HD.drive&&HD.car)ck(HD.car,HD.car.v);return best}
// ---------- hooking it in ----------
// everyone gets a brain; and a few people who live in Eastgate
{const _np=hdNpcs;hdNpcs=function(...a){const out=_np.apply(this,a);try{if(!brOn())return out;const W=brWorld();
  out.forEach((n,i)=>{n.br=brMake(n,i,'town');n.w0=n.w;const h=W.homes.length?W.homes[(i*7)%W.homes.length]:null;n.br.home=h});
  if(W.eg&&W.eg.nodes.length){const cols=['#f97316','#0ea5e9','#a855f7','#22c55e','#e11d48','#eab308'],sk=['#f2d0b1','#e0ac85','#c68863','#a86b4a','#8a5536','#6b3f26'],hr=['#1f1a17','#3b2414','#a16b2c','#d9b25c','#7a7a7a'];
   for(let k=0;k<6;k++){const p=W.eg.nodes[(k*5+3)%W.eg.nodes.length],i=out.length,n={w:[p[0],p[1],p[0]+.001,p[1]],f:0,d:1,sp:45+Math.random()*30,x:p[0],y:p[1],a:0,ph:Math.random()*6,stop:0,say:'',sayT:0,cool:3+Math.random()*6,
     o:{shirt:cols[k],skin:sk[(Math.random()*sk.length)|0],hair:hr[(Math.random()*hr.length)|0],hat:Math.random()<.3?'cap':null,hatC:cols[(k+2)%cols.length],pants:Math.random()<.5?'#1f2937':'#334155'}};
    n.br=brMake(n,i,'eg');out.push(n)}}}catch(e){console.error(e)}return out}}
let BR_ROAD=[];
{const _st=hdStep;hdStep=function(dt,...a){const on=!!(HD&&HD.npc&&brOn());
  // the old pacing code moves people along their stretch of sidewalk: pin that stretch to where the brain has them
  if(on)HD.npc.forEach(n=>{if(!n.br)return;n.w=[n.br.x,n.br.y,n.br.x+.001,n.br.y];n.f=0;n.x=n.br.hid?-9999:n.br.x;n.y=n.br.hid?-9999:n.br.y});
  else if(HD&&HD.npc)HD.npc.forEach(n=>{if(n.br&&n.w0&&n.w[2]-n.w[0]<.01){n.w=n.w0;n.f=.5}});
  const r=_st.call(this,dt,...a);
  try{if(on&&dt>0){const cx=HD.cam[0]+innerWidth/HD.Z/2,cy=HD.cam[1]+innerHeight/HD.Z/2;BR_ROAD=[];
   HD.npc.forEach(n=>{if(!n.br)return;const near=Math.abs(n.br.x-cx)<1500&&Math.abs(n.br.y-cy)<1100;brStep(n,dt,near);
    const b=n.br;n.x=b.hid?-9999:b.x;n.y=b.hid?-9999:b.y;n.a=b.a;if(b.hid)n.sayT=0;if(near&&!b.hid&&!n.ev&&n.stop<=0&&brRoad(b.x,b.y))BR_ROAD.push(n)})}}catch(e){console.error(e)}return r}}
// traffic stops for someone crossing the street
if(typeof tfAhead=='function'){const _ah=tfAhead;tfAhead=function(t,...a){let r=_ah.call(this,t,...a);try{if(BR_ROAD.length&&t&&brOn()){const c=Math.cos(t.a),s=Math.sin(t.a),look=40+t.v*.55+t.len;
  for(const n of BR_ROAD){const dx=n.x-t.x,dy=n.y-t.y,f=dx*c+dy*s,l=Math.abs(-dx*s+dy*c);if(f>t.len*.5&&f<look&&l<12+t.wid&&(!r||f<r.f))r={f,obj:'ped',still:0}}}}catch(e){}return r}}
// who's inside a building
{const _he=hdEnter;hdEnter=function(k,...a){const r=_he.call(this,k,...a);try{if(HD&&HD.pan&&brOn()){const b=HDBLD.find(x=>x.k==k),door=b&&hdDoor(b);if(!door)return r;
  const inn=HD.npc.filter(n=>n.br&&n.br.hid&&n.br.goal&&Math.hypot(n.br.goal.spot.p[0]-door[0],n.br.goal.spot.p[1]-door[1])<4);const body=document.querySelector('#hdpan .hdpb');
  if(body&&inn.length){const doing={eat:'eating',gym:'working out',shop:'shopping',show:'watching the show',art:'looking at the exhibits'};const p=document.createElement('p');p.className='small';
   p.textContent='Also here: '+inn.map(n=>`${n.br.name} (${doing[n.br.goal.k]||'hanging out'})`).join(', ')+'.';body.appendChild(p)}}}catch(e){console.error(e)}return r}}
// thought icons over people near you; walk up to someone to see what they're up to
function brSays(n){const b=n.br,G=b.goal,g=BR_G[G?G.k:'walk'];if(b.chatW)return`💬 talking with ${b.chatW.br?b.chatW.br.name:'a friend'}`;if(!G)return'🤔 deciding what to do';
 if(G.k=='chat')return`${g[0]} ${g[1]} ${G.spot.n}`;if(G.k=='fan')return`${g[0]} ${g[1]}!`;if(G.k=='walk')return`${g[0]} ${g[1]}`;if(G.k=='home')return b.mem.shaken?'😨 shaken up, hurrying home':`${g[0]} ${g[1]}`;
 if(b.act&&b.act.k!='in')return`${g[0]} at ${G.spot.n}`;return`${g[0]} ${g[1]}: off to ${G.spot.n}`}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);try{if(!HD||!HD.npc||!brOn()||HD.pan)return r;const me=HD.drive&&HD.car?HD.car:HD.me;let best=null,bd=80;
  HD.npc.forEach(n=>{if(!n.br||n.br.hid)return;const d=Math.hypot(n.x-me.x,n.y-me.y);if(d<bd&&!HD.drive){bd=d;best=n}
   if(d<280&&n.sayT<=0){const G=n.br.goal,ic=n.br.chatW?'💬':G?(G.k=='play'?(/court/.test(G.spot.n)?'🏀':/soccer/.test(G.spot.n)?'⚽':'🏈'):BR_G[G.k][0]):'🤔';
    all.push([1e9-3,()=>{g.globalAlpha=.85;g.font='13px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffffcc';g.beginPath();g.arc(n.x+13,n.y-24,10,0,7);g.fill();g.fillStyle='#111827';g.fillText(ic,n.x+13,n.y-23);g.globalAlpha=1}])}});
  if(best&&best.sayT<=0&&!HD.near){const t=`${best.br.name} · ${brSays(best)}`;all.push([1e9-2.9,()=>{g.font='bold 12px "Trebuchet MS",sans-serif';const w=g.measureText(t).width+14;g.fillStyle='#0b1626e6';hdRR(g,best.x-w/2,best.y+20,w,20,7);g.fill();g.fillStyle='#f8fafc';g.textAlign='center';g.textBaseline='middle';g.fillText(t,best.x,best.y+30)}])}}catch(e){console.error(e)}return r}}
