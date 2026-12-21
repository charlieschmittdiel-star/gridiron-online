'use strict';
// Property (Neighborhood): buy better houses and businesses with your career money.
//  - Keystone Realty on Main Avenue lists everything in town. You can also buy at the door of any place with a
//    FOR SALE sign, or at the shop itself (the diner, the gym...).
//  - Houses: four of them, from a bungalow to a mansion. Once it's yours you walk in and design it like Your place
//    (house.js): each has its own rooms and its own furniture. The first time you buy one, people notice (fame).
//  - Businesses pay you after every game, more or less depending on the week. A famous owner brings in more
//    customers, and you can renovate twice so it earns more.
//  - You can sell anything back for 85% of what you put into it. Furniture in a house you sell goes to storage.
// Your save: R.hood.pr = {own:{id:{lv, s:season, e:earned}}, fm:{house:1 (its fame was paid)}, due:cents not paid yet,
// last:{wk, v}, g:{business:{n, g}} (what each pays in an average game, before fame; ../townlink.js pays from this in
// Hardwood Lab and Pitch Lab, where the game itself runs outside this page)}.
// Wraps hdBake, hoodUI, hdEnter, hdPanel, hdDraw, hdStep, careerXP, careerHub and brWorld. Load it after house.js.
{const add=[['Career','hoodProp','Neighborhood property','Buy better houses and businesses in the Neighborhood. Businesses pay you after every game. Off: nothing is for sale and businesses you own pay nothing until you switch it back on.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const prOn=()=>typeof feat!='function'||feat('hoodProp');
const PR_SELL=.85,PR_UP=.4,PR_UPX=.5,PR_LV=2,PR_FAME=.3;   // resale share · a renovation's cost (share of the price) · what it adds to earnings · how many · extra customers at 100 fame
// ---------- the big houses' floor plans (see HSE in house.js for how to read them) ----------
HS_IT.swim=['Swimming pool','Fun',4,3,.18,'f',(g,w,h,on,t)=>{hsR(g,'#e5e7eb',-w/2+2,-h/2+2,w-4,h-4,14);hsR(g,'#38bdf8',-w/2+10,-h/2+10,w-20,h-20,9);g.fillStyle='#ffffff55';for(let i=0;i<9;i++)g.fillRect(-w/2+20+(i*47)%(w-60)+3*Math.sin((t||0)*1.5+i),-h/2+20+i*(h-42)/9,20,2);hsR(g,'#94a3b8',w/2-26,-h/2+4,4,16);hsR(g,'#94a3b8',w/2-16,-h/2+4,4,16)},'lie'];
HSE.bunga={n:'Maple Street bungalow',plan:[
 '####################',
 '#BBBBBB#KKKKK#CCCCC#',
 '#BBBBBB#KKKKK#CCCCC#',
 '#BBBBBB#KKKKK#CCCCC#',
 '#BBBBBB###kk##CCCCC#',
 '#BBBBBBlLLLLLlCCCCC#',
 '##tt####LLLLL#######',
 '#TTTTTT#LLLLLLLLLLL#',
 '#TTTTTT#LLLLLLLLLLL#',
 '#TTTTTT#LLLLLLLLLLL#',
 '#TTTTTT#LLLLLLLLLLL#',
 '##########==########'],rooms:{B:'Bedroom',K:'Kitchen',C:'Second bedroom',T:'Bathroom',L:'Living room'},
 w:{B:'#9dbf8a',K:'#f3efe6',C:'#7f9bb5',T:'#a8cfcf',L:'#e8dcc0'},f:{B:'carpet',K:'check',C:'carpetb',T:'tile',L:'pine'},
 it:[['dbed',1,1,0],['night',3,1,0],['ward',5,1,0],['win',3,0,0],['rugs',4,3,0],['fridge',8,1,0],['stove',9,1,0],['sink',10,1,0],['count',11,1,0],['table',8,2,0],['win',9,0,0],
  ['desk',14,1,0],['shelf',16,1,0],['bed',18,1,0],['poster',14,0,0],['rugs',15,3,0],['toilet',1,7,0],['bsink',5,7,0],['shower',6,7,0],['mirror',5,6,0],['tub',1,10,0],
  ['tv',15,7,0],['rug',14,7,0],['sofa',14,9,2],['lamp',18,7,1],['arm',18,8,1],['plant',18,10,0],['shelf',8,10,2],['paint',13,6,0]]};
HSE.lake={n:'Lake Drive house',plan:[
 '##########################',
 '#MMMMMMM#KKKKKKK#GGGGGGGG#',
 '#MMMMMMM#KKKKKKK#GGGGGGGG#',
 '#MMMMMMM#KKKKKKK#GGGGGGGG#',
 '#MMMMMMM#KKKKKKK#GGGGGGGG#',
 '#MMMMMMM##kkk####GGGGGGGG#',
 '#MMMMMMMlLLLLLLLlGGGGGGGG#',
 '###tt####LLLLLLL####cc####',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '#TTTTT#LLLLLLLLLLL#CCCCCC#',
 '###########==#############'],rooms:{M:'Main bedroom',K:'Kitchen',G:'Game room',T:'Bathroom',L:'Living room',C:'Guest room'},
 w:{M:'#2f4f7a',K:'#e8dcc0',G:'#33373f',T:'#f3efe6',L:'#d9c7a6',C:'#e7b7c3'},f:{M:'carpet',K:'slate',G:'carpetr',T:'marble',L:'walnut',C:'pine'},
 it:[['night',2,1,0],['kbed',3,1,0],['night',6,1,0],['win',3,0,0],['ward',1,5,0],['dress',6,4,0],['fridge',9,1,0],['stove',10,1,0],['sink',11,1,0],['count',12,1,0],['count',13,1,0],['isle',10,3,0],['table',14,3,0],['win',11,0,0],
  ['arcade',17,1,0],['arcade',18,1,0],['stereo',19,1,0],['troph',22,1,0],['neon',20,0,0],['pool',18,3,0],['love',24,3,1],['toilet',1,8,0],['bsink',2,8,0],['mirror',2,7,0],['shower',5,8,0],['tub',1,13,2],['hottub',4,12,0],
  ['tv',7,8,0],['rug',7,9,0],['arm',10,10,1],['sofa',7,12,2],['shelf',16,8,0],['flag',16,7,0],['lamp',17,9,1],['rugo',12,9,0],['piano',16,12,0],['plant',7,13,0],
  ['night',22,8,0],['dbed',23,8,0],['paint',22,7,0],['ward',19,13,2],['desk',23,13,2]]};
HSE.modern={n:'East Avenue Modern',plan:[
 '##############################',
 '#MMMMMMMM#KKKKKKKKKK#YYYYYYYY#',
 '#MMMMMMMM#KKKKKKKKKK#YYYYYYYY#',
 '#MMMMMMMM#KKKKKKKKKK#YYYYYYYY#',
 '#MMMMMMMM#KKKKKKKKKK#YYYYYYYY#',
 '#MMMMMMMMmKKKKKKKKKKyYYYYYYYY#',
 '###tt#####LLLLLLLLLL##########',
 '#TTTTTTTT#LLLLLLLLLL#PPPPPPPP#',
 '#TTTTTTTT#LLLLLLLLLLpPPPPPPPP#',
 '#TTTTTTTT#LLLLLLLLLL#PPPPPPPP#',
 '#TTTTTTTT#LLLLLLLLLL#PPPPPPPP#',
 '##########LLLLLLLLLL#PPPPPPPP#',
 '#CCCCCCCCcLLLLLLLLLL#PPPPPPPP#',
 '#CCCCCCCC#LLLLLLLLLL#PPPPPPPP#',
 '#CCCCCCCC#LLLLLLLLLL#PPPPPPPP#',
 '##############==##############'],rooms:{M:'Main bedroom',K:'Kitchen',Y:'Home gym',T:'Bathroom',L:'Living room',P:'Pool room',C:'Guest room'},
 w:{M:'#8a8f98',K:'#f3efe6',Y:'#c96f5a',T:'#4f8f8a',L:'#f3efe6',P:'#a8cfcf',C:'#8d6aa8'},f:{M:'walnut',K:'marble',Y:'turf',T:'slate',L:'oak',P:'slate',C:'carpet'},
 it:[['night',2,1,0],['kbed',3,1,0],['night',6,1,0],['win',3,0,0],['ward',7,1,0],['palm',8,3,0],['dress',1,4,0],
  ['fridge',10,1,0],['stove',11,1,0],['sink',12,1,0],['count',13,1,0],['count',14,1,0],['win',12,0,0],['isle',11,3,0],['chair',15,2,3],['table',16,2,0],['chair',18,2,1],['win',16,0,0],
  ['stereo',21,1,0],['tread',22,1,0],['tread',24,1,0],['bench',26,1,0],['bench',28,1,0],['mirror',22,0,0],['mirror',24,0,0],['wtv',25,0,0],['rugt',23,4,0],
  ['toilet',1,7,0],['bsink',5,7,0],['bsink',6,7,0],['mirror',5,6,0],['mirror',6,6,0],['shower',8,7,0],['hottub',1,9,0],['tub',7,10,2],
  ['tv',10,8,3],['rug',10,8,0],['coffee',12,8,1],['leather',14,8,1],['lamp',10,7,1],['fire',19,10,1],['piano',17,12,0],['shelf',11,14,2],['plant',10,14,0],['palm',19,14,0],
  ['swim',23,9,0],['palm',28,7,0],['palm',21,14,0],['love',23,13,2],['arm',26,13,2],['dbed',1,12,0],['night',3,12,0],['ward',5,12,0],['desk',4,14,2],['paint',2,11,0]]};
HSE.manor={n:'Parkview Mansion',plan:[
 '####################################',
 '#MMMMMMMMM#KKKKKKK#DDDDDD#VVVVVVVVV#',
 '#MMMMMMMMM#KKKKKKK#DDDDDD#VVVVVVVVV#',
 '#MMMMMMMMM#KKKKKKK#DDDDDD#VVVVVVVVV#',
 '#MMMMMMMMM#KKKKKKK#DDDDDD#VVVVVVVVV#',
 '#MMMMMMMMM#KKKKKKKdDDDDDD#VVVVVVVVV#',
 '####mm######kk######dd######vv######',
 '#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#',
 '#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#',
 '####tt#####LLLLLLLLLLLLLL###pp######',
 '#TTTTTTTTT#LLLLLLLLLLLLLL#PPPPPPPPP#',
 '#TTTTTTTTT#LLLLLLLLLLLLLL#PPPPPPPPP#',
 '#TTTTTTTTT#LLLLLLLLLLLLLL#PPPPPPPPP#',
 '#TTTTTTTTT#LLLLLLLLLLLLLL#PPPPPPPPP#',
 '###########LLLLLLLLLLLLLL#PPPPPPPPP#',
 '#CCCCCCCCC#LLLLLLLLLLLLLL###########',
 '#CCCCCCCCCcLLLLLLLLLLLLLLgGGGGGGGGG#',
 '#CCCCCCCCC#LLLLLLLLLLLLLL#GGGGGGGGG#',
 '#CCCCCCCCC#LLLLLLLLLLLLLL#GGGGGGGGG#',
 '#CCCCCCCCC#LLLLLLLLLLLLLL#GGGGGGGGG#',
 '#################==#################'],rooms:{M:'Main bedroom',K:'Kitchen',D:'Dining room',V:'Home theater',H:'Hall',T:'Bathroom',L:'Great room',P:'Pool room',C:'Guest suite',G:'Game room'},
 w:{M:'#9b3b3b',K:'#f3efe6',D:'#4a6b45',V:'#33373f',H:'#e8dcc0',T:'#a8cfcf',L:'#e8dcc0',P:'#7f9bb5',C:'#e7b7c3',G:'#2f4f7a'},f:{M:'carpet',K:'marble',D:'walnut',V:'carpetr',H:'marble',T:'marble',L:'oak',P:'slate',C:'carpetb',G:'court'},
 it:[['ward',1,1,0],['night',3,1,0],['kbed',4,1,0],['night',7,1,0],['ward',8,1,0],['fire',1,3,3],['love',8,5,2],['win',4,0,0],['paint',7,0,0],
  ['fridge',11,1,0],['fridge',12,1,0],['stove',13,1,0],['sink',14,1,0],['count',15,1,0],['count',16,1,0],['isle',13,3,0],['win',13,0,0],
  ['table',20,2,0],['table',22,2,0],['chair',19,2,3],['chair',19,3,3],['chair',24,2,1],['chair',24,3,1],['clock',21,0,0],['fish',23,5,2],
  ['neon',26,0,0],['wtv',29,0,0],['stereo',27,1,0],['stereo',33,1,0],['leather',28,3,2],['leather',31,3,2],['palm',26,5,0],
  ['statue',1,7,0],['statue',34,7,0],['plant',8,7,0],['paint',8,6,0],['troph',16,7,0],['paint',16,6,0],['troph',24,7,0],['flag',24,6,0],['shelf',32,8,2],
  ['toilet',1,10,0],['bsink',6,10,0],['bsink',7,10,0],['mirror',6,9,0],['mirror',7,9,0],['shower',9,10,0],['hottub',1,12,0],['tub',5,13,2],
  ['fish',11,10,3],['fire',11,12,3],['palm',11,14,0],['palm',24,14,0],['piano',22,10,0],['tv',17,11,0],['rug',16,12,0],['coffee',17,13,0],['arm',15,13,3],['arm',20,13,1],['leather',16,15,2],['rugt',16,17,0],['plant',11,19,0],['plant',24,19,0],
  ['swim',28,11,0],['hottub',33,13,0],['arm',33,10,0],['palm',26,10,0],['palm',26,14,0],['love',29,14,2],
  ['kbed',1,15,0],['night',4,15,0],['ward',6,15,0],['paint',2,14,0],['desk',1,19,2],['tv',5,19,2],
  ['stereo',27,16,0],['arcade',32,16,0],['arcade',33,16,0],['arcade',34,16,0],['neon',29,15,0],['pool',29,17,0],['rugs',27,18,0]]};
// ---------- everything for sale ----------
// t: h = house, b = business. p: price in millions. fw: fame the first time you buy that house.
// y: a business pays about this share of its price over one season. b: its building on the map ([x, y, w, h], door side);
// at: a house that already stands in town; shop: a shop that's already in town
const PROP={
 bunga:{t:'h',n:'Maple Street bungalow',ic:'🏡',p:.35,fw:1,at:[1270,110],c:'#b45309',where:'behind the Corner Diner',d:'Two bedrooms and a proper living room. A big step up from your place.'},
 lake:{t:'h',n:'Lake Drive house',ic:'🏡',p:1.2,fw:2,at:[790,2330],c:'#1e3a8a',where:'on Lake Drive, west of Mirror Lake',d:'Three bedrooms, a hot tub and a game room with a pool table.'},
 modern:{t:'h',n:'East Avenue Modern',ic:'🏘️',p:3,fw:3,at:[2720,90],c:'#1f2937',where:'at the top of East Avenue',d:'Open-plan, with a home gym and an indoor pool.'},
 manor:{t:'h',n:'Parkview Mansion',ic:'🏰',p:9,fw:6,b:[2215,110,290,235],door:'s',c:'#7f1d1d',where:'at the top of town, behind the realty office',d:'A home theater, a pool, a trophy hall and a great room big enough for the whole team.'},
 truck:{t:'b',n:'Taco truck',ic:'🌮',p:.12,y:.36,b:[2110,1752,130,66],door:'n',c:'#ea580c',where:'on the Town Square',d:'Small, busy at lunch, and the line never ends on game days.'},
 wash:{t:'b',n:'Sudsy Car Wash',ic:'🧽',p:.35,y:.33,b:[24,1086,150,116],door:'s',c:'#0891b2',where:'next to the Fuel Stop',d:'Every muddy car in town ends up here.'},
 arcade:{t:'b',n:'Boardwalk Arcade',ic:'🕹️',p:.6,y:.32,b:[1395,2668,210,96],door:'n',c:'#7c3aed',where:'on the beach, Lake Drive',d:'Quarters add up.'},
 gas:{t:'b',n:'Fuel Stop',ic:'⛽',p:.9,y:.3,shop:'gas',where:'behind Miller Motors',d:'Everybody needs gas.'},
 diner:{t:'b',n:'Corner Diner',ic:'🍔',p:1.1,y:.3,shop:'diner',where:'on Main Avenue',d:'The heart of the neighborhood. Put your jersey on the wall.'},
 clothes:{t:'b',n:'Threadline Clothing',ic:'👕',p:1.6,y:.29,shop:'clothes',where:'on Main Avenue',d:'Your name on the label sells shirts.'},
 gym:{t:'b',n:'Northside Gym',ic:'🏋️',p:2.4,y:.28,shop:'gym',where:'on Main Avenue',d:'Memberships pay all year.'},
 hotel:{t:'b',n:'Seaside Hotel',ic:'🏨',p:4.5,y:.27,b:[1985,2668,330,96],door:'n',c:'#0f766e',where:'on the beach, Lake Drive',d:'Ocean views. Visiting teams stay here.'},
 cars:{t:'b',n:'Miller Motors',ic:'🚗',p:6.5,y:.26,shop:'cars',where:'across the street from your place',d:'The whole dealership. Miller is ready to retire.'}};
const PR_IDS=Object.keys(PROP);
// doors: new buildings are solid boxes; a house that was already there only needs a door
const PR_OFF={k:'realty',n:'Keystone Realty',ic:'🔑',x:2225,y:520,w:215,h:160,door:'s',roof:'#14532d'};HDBLD.push(PR_OFF);
const PR_B=[PR_OFF];
PR_IDS.forEach(id=>{const P=PROP[id];if(P.shop)return;const b=P.b?{k:'pr_'+id,n:P.n,ic:P.ic,x:P.b[0],y:P.b[1],w:P.b[2],h:P.b[3],door:P.door,roof:P.c}:{k:'pr_'+id,n:P.n,ic:P.ic,x:P.at[0]+85,y:P.at[1]+150,w:0,h:0,door:'s',roof:P.c};P.bl=b;HDBLD.push(b);PR_B.push(b)});
// no trees growing through the new buildings or their doors
for(let i=HDTREE.length-1;i>=0;i--){const t=HDTREE[i];if(PR_B.some(b=>b.w&&t.x>b.x-t.r-14&&t.x<b.x+b.w+t.r+14&&t.y>b.y-t.r-30&&t.y<b.y+b.h+t.r+30))HDTREE.splice(i,1)}
// ---------- save data and money ----------
function prS(){const h=HDS();if(!h.pr||typeof h.pr!='object')h.pr={};const s=h.pr;if(!s.own||typeof s.own!='object')s.own={};if(!s.fm||typeof s.fm!='object')s.fm={};s.due=+s.due||0;return s}
const prMine=id=>!!(PROP[id]&&prS().own[id]);
const prSlen=()=>Math.max(1,(typeof slen=='function'?slen():17)||17);
const prBase=(id,lv)=>PROP[id].t=='b'?PROP[id].p*PROP[id].y/prSlen()*(1+PR_UPX*(lv||0)):0;                          // an average game, before fame
const prEst=(id,lv)=>prBase(id,lv==null?(prS().own[id]||{}).lv:lv)*(1+PR_FAME*fame()/100);
const prUpC=id=>hdC(PROP[id].p*PR_UP);
const prWorth=id=>{const o=prS().own[id];return o?Math.floor((PROP[id].p+prUpC(id)*(o.lv||0))*PR_SELL*1000+1e-6)/1000:0};
const prK=v=>v<.01?`${typeof HD_CUR=='string'?HD_CUR:'$'}${(v*1000).toFixed(1)}K`:HM$(v);
const prBiz=()=>PR_IDS.filter(id=>PROP[id].t=='b'&&prMine(id));
// what the basketball and soccer games need to pay you (town/t-port.js calls this before every save there)
function prPre(h){const s=prS(),g={};if(prOn())prBiz().forEach(id=>g[id]={n:PROP[id].n,g:prBase(id,s.own[id].lv)});s.g=g}
// after every game: what the businesses made, in one line in the wallet (../townlink.js does the same for the other games)
function prPay(){const s=prS(),ids=prBiz();if(!ids.length)return 0;let sum=0;ids.forEach(id=>{const v=prEst(id)*(.65+.7*Math.random());s.own[id].e=(+s.own[id].e||0)+v;sum+=v});s.due+=sum;
 const v=Math.floor(s.due*1000+1e-6)/1000;if(v>=.001){s.due=Math.max(0,s.due-v);hdPay(ids.length==1?`Business: ${PROP[ids[0]].n}`:`Your ${ids.length} businesses`,v)}s.last={wk:HDS().wk,v:sum};return v}
{const _cx=careerXP;careerXP=function(...a){const r=_cx.apply(this,a);try{if(CAR()&&R.me&&feat('hood')&&prOn()&&R.hood)prPay()}catch(e){console.error(e)}return r}}
// ---------- buying, renovating, selling ----------
function prBuy(id,from){const P=PROP[id],s=prS();if(!P||!prOn()||s.own[id])return prBack(id,from);if(!hdCan(P.p))return prBack(id,from,'Not enough money yet.');
 hdPay(`Bought: ${P.n}`,-P.p);s.own[id]={lv:0,s:R.season,e:0};let f=0;if(P.fw&&!s.fm[id]){s.fm[id]=1;f=P.fw;fameAdd(f)}
 const p=meRow();addNews(`${p?p.n:'You'} buys ${P.t=='h'?'a new home':'a business'} in the Neighborhood: ${P.n}.`);prSigns();save();
 prBack(id,from,P.t=='h'?`${P.n} is yours!${f?` People notice (+${f} fame).`:''} Go in and make it your own.`:`${P.n} is yours! It pays you after every game.`)}
function prUp(id,from){const P=PROP[id],o=prS().own[id];if(!P||!o||P.t!='b'||(o.lv||0)>=PR_LV)return prBack(id,from);const c=prUpC(id);if(!hdCan(c))return prBack(id,from,'Not enough money yet.');
 hdPay(`Renovated: ${P.n}`,-c);o.lv=(o.lv||0)+1;save();prBack(id,from,`Fresh paint, better equipment. ${P.n} now makes about ${prK(prEst(id))} a game.`)}
let PR_ASK=null;                                      // the place you pressed Sell on: press again to really sell it
function prSell(id,from){const P=PROP[id],s=prS();if(!P||!s.own[id])return prBack(id,from);const v=prWorth(id);if(PR_ASK!=id){PR_ASK=id;return prBack(id,from,`Sell ${P.n} for ${HM$(v)}? Press "Yes, sell it" to do it.`,1)}
 PR_ASK=null;let n=0;if(P.t=='h'){const S=hsS(),d=S.d[id];if(d&&Array.isArray(d.it))d.it.forEach(i=>{if(HS_IT[i[0]]){S.inv[i[0]]=(S.inv[i[0]]||0)+1;n++}});delete S.d[id]}
 delete s.own[id];hdPay(`Sold: ${P.n}`,v);prSigns();save();prBack(id,from,`Sold ${P.n} for ${HM$(v)}.${n?' Its furniture is in your storage.':''}`)}
function prBack(id,from,note,keep){if(!keep)PR_ASK=null;if(!HD)return;if(from=='office')return prOffice(note);const P=PROP[id];if(P&&P.shop)return hdEnter(P.shop,note);prPage(id,note)}
const prSellB=(id,from)=>B(`prSell('${id}','${from||''}')`,PR_ASK==id?'Yes, sell it':`Sell for ${HM$(prWorth(id))}`,PR_ASK==id?'go':'');
// ---------- pages ----------
const prRooms=id=>Object.values(HSE[id].rooms).join(', ').toLowerCase();
const prPics={};
function prPic(id){if(prPics[id])return prPics[id];const T=HSE[id],k=.5,c=hsPlan(id,{w:T.w,f:T.f},k),g=c.getContext('2d');if(!g||!g.fillRect)return'';const L=l=>T.it.filter(i=>hsLay(i[0])==l).forEach(i=>hsPiece(g,i,1));L('r');L('w');L('f');try{return prPics[id]=c.toDataURL()}catch(e){return''}}
const prStars=lv=>lv?` · renovated${lv>1?' twice':''}`:'';
function prBizRow(id,from){const P=PROP[id],o=prS().own[id];if(!o)return hdRow(`${P.ic} ${P.n}`,`${P.d} Makes about <b>${prK(prEst(id,0))}</b> a game. <span class="dim">${P.where[0].toUpperCase()+P.where.slice(1)}.</span>`,HM$(P.p),hdBtn(`prBuy('${id}','${from}')`,'Buy',hdCan(P.p))+(from=='office'?B(`prMark('${id}')`,'Show on map'):''));
 return hdRow(`${P.ic} ${P.n}`,`<b class="good">Yours</b>${prStars(o.lv)}. Makes about <b>${prK(prEst(id))}</b> a game, more in a good week. Earned ${HM$(o.e||0)} so far.`,(o.lv||0)<PR_LV?`<span class="small">Renovate: ${HM$(prUpC(id))}</span>`:'',
  ((o.lv||0)<PR_LV?hdBtn(`prUp('${id}','${from}')`,`Renovate (+${prK(prEst(id,(o.lv||0)+1)-prEst(id))} a game)`,hdCan(prUpC(id))):'')+prSellB(id,from),'own')}
function prHouseRow(id){const P=PROP[id],o=prS().own[id],T=HSE[id];return hdRow(`<img class="prpic" src="${prPic(id)}" alt="">${P.ic} ${P.n}`,`${P.d} ${Object.keys(T.rooms).length} rooms, furnished. <span class="dim">${P.where[0].toUpperCase()+P.where.slice(1)}.${o||prS().fm[id]?'':` +${P.fw} fame.`}</span>`,o?'<b class="good">Yours</b>':HM$(P.p),(o?prSellB(id,'office'):hdBtn(`prBuy('${id}','office')`,'Buy',hdCan(P.p)))+B(`prMark('${id}')`,'Show on map'),o?'own':'')}
const prClosed=(k,t)=>hdPanel(k,t,'<p>Closed. Property is switched off on the Game features page (Neighborhood property).</p>');
function prOffice(note){if(!HD)return;const t='🔑 Keystone Realty';if(!prOn())return prClosed('realty',t);const ids=prBiz(),s=prS(),sum=ids.reduce((a,id)=>a+prEst(id),0),H=PR_IDS.filter(id=>PROP[id].t=='h');
 hdPanel('realty',t,`<div class="stats3"><div><b>${H.filter(prMine).length+1}</b><span>${H.some(prMine)?'homes':'home'}, with your place</span></div><div><b>${ids.length}</b><span>${ids.length==1?'business':'businesses'}</span></div><div><b>${ids.length?prK(sum):'–'}</b><span>they make in an average game</span></div><div><b>${s.last&&ids.length?prK(s.last.v):'–'}</b><span>last game</span></div></div>
 <h3>Homes</h3><p class="small dim">Walk in any time and design it like your place. The furniture you own moves with you: put it in storage in one house and take it out in another.</p>${H.map(prHouseRow).join('')}
 <h3>Businesses</h3><p class="small dim">They pay you after every game, played or simmed. More fame means more customers (up to +${Math.round(PR_FAME*100)}%). We buy anything back for ${Math.round(PR_SELL*100)}% of what you put into it.</p>${PR_IDS.filter(id=>PROP[id].t=='b').map(id=>prBizRow(id,'office')).join('')}`,note)}
// at the door of one place
function prPage(id,note){const P=PROP[id];if(!P||!HD)return;const t=`${P.ic} ${P.n}`;if(!prOn())return prClosed('pr_'+id,t);
 if(P.t=='b')return hdPanel('pr_'+id,t,prBizRow(id,''),note);
 const own=prMine(id),T=HSE[id];hdPanel('pr_'+id,t,`<p>${P.d}</p><img class="prbig" src="${prPic(id)}" alt="Floor plan"><p class="small dim">${Object.keys(T.rooms).length} rooms: ${prRooms(id)}. Comes furnished.${own||prS().fm[id]?'':` People will notice: +${P.fw} fame.`}</p>
 ${own?hdRow('<span class="good">This house is yours</span>','','',(hsOn()?hdBtn(`hsGo('${id}')`,'Go inside'):'')+hdBtn('hdHome()','Wardrobe and garage')+prSellB(id,''),'own'):hdRow('For sale','See every house and business in town at Keystone Realty on Main Avenue.',HM$(P.p),hdBtn(`prBuy('${id}','')`,'Buy',hdCan(P.p)))}`,note)}
{const _he=hdEnter;hdEnter=function(k,note,...a){if(!HD||typeof k!='string')return _he.call(this,k,note,...a);if(k=='realty')return prOffice(note);if(!k.startsWith('pr_'))return _he.call(this,k,note,...a);
  const id=k.slice(3);if(!PROP[id])return;if(!note&&prOn()&&PROP[id].t=='h'&&prMine(id)&&hsOn())return hsGo(id);return prPage(id,note)}}
// shops that were already in town get an "own this place" row at the bottom of their page
{const _pn=hdPanel;hdPanel=function(k,...a){const r=_pn.call(this,k,...a);try{const id=PR_IDS.find(i=>PROP[i].shop==k);if(id&&HD&&prOn()){const pb=$('hdpan')&&$('hdpan').querySelector('.hdpb');if(pb)pb.insertAdjacentHTML('beforeend',`<h3>${prMine(id)?'You own this place':'Own this place'}</h3>${prBizRow(id,'')}`)}}catch(e){console.error(e)}return r}}
// ---------- "Show on map": a marker in town and on the minimap until you get there ----------
const prDoor=id=>{const P=PROP[id],b=P.shop?HDBLD.find(x=>x.k==P.shop):P.bl;return b?hdDoor(b):null};
function prMark(id){if(!HD||!PROP[id])return;HD.prM={id,p:prDoor(id)};hdPanClose();hdToast(`${PROP[id].n} is ${PROP[id].where}. Follow the yellow marker.`)}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);if(HD&&HD.prM&&!HD.in){const q=HD.drive&&HD.car?HD.car:HD.me,p=HD.prM.p;if(!p||Math.hypot(q.x-p[0],q.y-p[1])<(HD.drive?150:70))HD.prM=null}return r}}
{const _dr=hdDraw;hdDraw=function(...a){const r=_dr.apply(this,a);try{if(HD&&HD.prM&&HD.prM.p&&!HD.in&&!HD.pan&&HD.cv){const g=HD.cv.getContext('2d');if(!g||!g.setTransform)return r;const Z=HD.Z*HD.dpr,[cx,cy]=HD.cam,p=HD.prM.p,q=HD.drive&&HD.car?HD.car:HD.me,d=Math.hypot(p[0]-q.x,p[1]-q.y),an=Math.atan2(p[1]-q.y,p[0]-q.x);
  g.save();g.setTransform(Z,0,0,Z,-cx*Z,-cy*Z);g.strokeStyle='#ffd84d';g.lineWidth=5;g.beginPath();g.arc(p[0],p[1],24+5*Math.sin(HD.t*5),0,7);g.stroke();
  if(d>150){g.translate(q.x+Math.cos(an)*66,q.y+Math.sin(an)*66);g.rotate(an);g.fillStyle='#ffd84d';g.strokeStyle='#111827';g.lineWidth=2;g.beginPath();g.moveTo(16,0);g.lineTo(-8,-11);g.lineTo(-2,0);g.lineTo(-8,11);g.closePath();g.fill();g.stroke()}g.restore()}}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(!prOn())return;PR_IDS.forEach(id=>{if(!prMine(id))return;const p=prDoor(id);if(p)dot(p[0],p[1],'#4ade80',2.5)});if(HD&&HD.prM&&HD.prM.p)dot(HD.prM.p[0],HD.prM.p[1],'#ffd84d',4+1.5*Math.sin(HD.t*6))});
// ---------- drawing the new buildings (once, on top of the town) ----------
{const _hb=hdBake;hdBake=function(...a){if(HD_BAKE&&HD_BAKE._pr)return _hb.apply(this,a);PR_B.forEach(b=>{const i=HDBLD.indexOf(b);if(i>=0)HDBLD.splice(i,1)});let c;try{c=_hb.apply(this,a)}finally{PR_B.forEach(b=>{if(!HDBLD.includes(b))HDBLD.push(b)})}
  if(!c._pr){c._pr=1;try{const g=c.getContext('2d');if(g&&g.fillRect){PR_B.forEach(b=>prDraw(g,b));prSigns(c)}}catch(e){console.error(e)}}return c}}
function prDraw(g,b){const F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},id=b.k.slice(3),P=PROP[id],[dx]=hdDoor(b);
 if(P&&P.at)return prHouseDraw(g,P);if(id=='manor')return prManor(g,b);
 if(id=='truck'){F('#00000040',b.x+6,b.y+8,b.w,b.h);g.fillStyle=b.roof;hdRR(g,b.x,b.y+6,b.w,b.h-6,10);g.fill();F('#fff7ed',b.x+8,b.y+14,b.w-40,b.h-24);F('#1e293b',b.x+b.w-24,b.y+16,14,b.h-28);
  F('#111827',b.x+30,b.y+2,70,12);for(let i=0;i<7;i++)F(i%2?'#ffffff':b.roof,b.x+30+i*10,b.y-6,10,10);g.font='30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(b.ic,b.x+52,b.y+38);hdSign(g,b.x+b.w/2,b.y+b.h+14,b.n,14);return}
 const n=b.door=='n',wy=n?b.y:b.y+b.h-38,ry=n?b.y+38:b.y;F('#00000040',b.x+8,b.y+10,b.w,b.h);F(b.roof,b.x,ry,b.w,b.h-38);g.strokeStyle='#00000055';g.lineWidth=4;g.strokeRect(b.x+2,ry+2,b.w-4,b.h-42);
 g.fillStyle='#ffffff14';for(let x=b.x+14;x<b.x+b.w-10;x+=22)g.fillRect(x,ry+6,2,b.h-50);
 F('#efe6d2',b.x,wy,b.w,38);for(let x=b.x+10;x<b.x+b.w-30;x+=id=='hotel'?34:46)if(Math.abs(x+13-dx)>36)F(id=='arcade'?'#f472b6':'#7dd3fc',x,wy+9,24,18);
 F('#3f2a1a',dx-20,wy+(n?0:6),40,32);F('#fbbf24',dx+12,wy+(n?14:20),4,4);for(let i=0;i<6;i++)F(i%2?'#ffffff':b.roof,dx-36+i*12,n?wy+32:wy-6,12,8);
 if(id=='hotel')for(let i=0;i<4;i++)[b.x+16+i*22,b.x+b.w-34-i*22].forEach(x=>{F('#e5e7eb',x,ry+12,14,10);F('#94a3b8',x+3,ry+14,8,6)});
 hdSign(g,b.x+b.w/2,ry+(b.h-38)/2+(id=='hotel'||id=='arcade'?6:0),`${b.ic} ${b.n}`,b.w<180?13:16)}
// the houses for sale look better than the ones around them
function prHouseDraw(g,P){const F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},[x,y]=P.at,w=170,h=150,m=P==PROP.modern;
 F('#cfc6ad',x+w/2-13,y+h,26,16);F('#efe6d2',x,y+h-40,w,40);F(P.c,x-7,y-4,w+14,h-30);F('#00000026',x-7,y-4+(h-30)/2,w+14,(h-30)/2);
 if(m){F('#e5e7eb',x-7,y-4,w+14,5);F('#e5e7eb',x-7,y+h-39,w+14,5);F('#38bdf8',x+w-62,y+14,48,44);F('#e0f2fe',x+w-58,y+18,40,3);F('#475569',x+14,y+16,26,20);F('#475569',x+14,y+42,26,20);F('#64748b',x+52,y+20,30,38)}
 else{g.strokeStyle='#ffffff30';g.lineWidth=3;g.beginPath();g.moveTo(x-7,y-4);g.lineTo(x+34,y-4+(h-30)/2);g.lineTo(x+w-34,y-4+(h-30)/2);g.lineTo(x+w+7,y-4);g.moveTo(x-7,y+h-34);g.lineTo(x+34,y-4+(h-30)/2);g.moveTo(x+w+7,y+h-34);g.lineTo(x+w-34,y-4+(h-30)/2);g.stroke();F('#7f5539',x+w-44,y+8,18,18);F('#1f2937',x+w-40,y+12,10,10)}
 (m?[[10,50],[110,50]]:[[14,28],[46,18],[108,18],[130,28]]).forEach(([a,b])=>F('#fde68a',x+a,y+h-32,b,18));F('#5b3a1e',x+w/2-12,y+h-32,24,32);F('#fbbf24',x+w/2+6,y+h-17,3,3);
 [0,1,2].forEach(i=>[x+8+i*17,x+w-42+i*17].forEach(a=>{g.fillStyle=i%2?'#3c8a35':'#2f6b2a';g.beginPath();g.arc(a,y+h+3,8,0,7);g.fill()}))}
function prManor(g,b){const F=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},{x,y,w,h}=b,cx=x+w/2;
 F('#00000040',x+8,y+10,w,h);F('#cfc6ad',cx-20,y+h,40,60);F('#f3ead6',x,y+h-52,w,52);
 const wing=(a,ww)=>{F(b.roof,a-5,y-4,ww+10,h-46);F('#00000022',a-5,y-4+(h-46)/2,ww+10,(h-46)/2);g.strokeStyle='#ffffff2e';g.lineWidth=3;g.strokeRect(a+2,y+3,ww-4,h-60)};wing(x,84);wing(x+w-84,84);
 F(b.roof,x+84,y+16,w-168,h-72);F('#00000018',x+84,y+16+(h-72)/2,w-168,(h-72)/2);F('#38bdf8',cx-34,y+34,68,40);F('#e0f2fe',cx-28,y+40,56,3);
 g.fillStyle=b.roof;g.beginPath();g.moveTo(cx-62,y+h-54);g.lineTo(cx,y+h-88);g.lineTo(cx+62,y+h-54);g.fill();g.strokeStyle='#f3ead6';g.lineWidth=4;g.stroke();
 [-52,-28,20,44].forEach(o=>F('#ffffff',cx+o,y+h-52,8,52));F('#3f2a1a',cx-15,y+h-40,30,40);F('#fbbf24',cx+8,y+h-20,4,4);[12,46,w-72,w-38].forEach(o=>F('#fde68a',x+o,y+h-40,24,24));
 for(let i=0;i<6;i++)[x+6+i*17,x+w-6-i*17].forEach(a=>{g.fillStyle=i%2?'#3c8a35':'#2f6b2a';g.beginPath();g.arc(a,y+h+5,9,0,7);g.fill()});hdSign(g,cx,y+100,'🏰 Parkview Mansion',14)}
// the little signs by the doors: FOR SALE, or YOURS. What was under a sign is kept, so signs can change
const PR_SG={};
function prSigns(c){c=c||HD_BAKE;if(!c||!c._pr)return;const g=c.getContext('2d');if(!g||!g.drawImage)return;PR_IDS.forEach(id=>{const P=PROP[id],p=prDoor(id);if(!p)return;const n=(P.shop?HDBLD.find(b=>b.k==P.shop):P.bl).door=='n',w=74,h=34,x=Math.round(p[0]+(id=='manor'?48:30)),y=Math.round(p[1]+(n?-26:P.shop?-26:-14));
  let s=PR_SG[id];if(!s){s=PR_SG[id]=document.createElement('canvas');s.width=w;s.height=h;s.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h)}g.drawImage(s,x,y);
  const own=!!(R&&R.hood)&&prMine(id);if(!prOn()||(P.shop&&!own))return;g.fillStyle='#6b4423';g.fillRect(x+10,y+16,4,17);g.fillRect(x+60,y+16,4,17);g.fillStyle=own?'#15803d':'#b91c1c';hdRR(g,x+1,y+1,72,20,4);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
  g.fillStyle='#fff';g.font='bold 12px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(own?'YOURS':'FOR SALE',x+37,y+11.5)})}
{const _hu=hoodUI;hoodUI=function(...a){PR_ASK=null;const r=_hu.apply(this,a);try{if(HD)prSigns()}catch(e){console.error(e)}return r}}
// ---------- the houses for sale aren't anybody else's home ----------
if(typeof brWorld=='function'){const _bw=brWorld;brWorld=function(...a){const W=_bw.apply(this,a);try{if(W&&!W._pr){W._pr=1;const bad=PR_IDS.filter(id=>PROP[id].at).map(id=>PROP[id].at[0]+85+','+(PROP[id].at[1]+162));W.homes=W.homes.filter(o=>!bad.includes(o.p.join()))}}catch(e){}return W}}
// ---------- the career home's Neighborhood card ----------
{const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!CAR()||!R.me||(G&&G.live)||!feat('hood')||!prOn()||!R.hood||!R.hood.pr)return r;const ids=prBiz(),d=$('modal')&&$('modal').querySelector('.dash');if(!d||!ids.length)return r;
 const c=[...d.children].find(x=>/^Neighborhood/.test((x.querySelector('h4')||{}).textContent||''));if(c){const b=c.querySelector('.btns');(b||c).insertAdjacentHTML(b?'beforebegin':'beforeend',`<p class="small">Your ${ids.length==1?'business makes':`${ids.length} businesses make`} about <b>${prK(ids.reduce((s,id)=>s+prEst(id),0))}</b> a game</p>`)}}catch(e){console.error(e)}return r}}
{const s=document.createElement('style');s.textContent='#hdpan .hdt:has(.prpic){position:relative;padding-left:170px;min-height:96px;justify-content:center}#hdpan .prpic{position:absolute;left:0;top:50%;transform:translateY(-50%);width:158px;height:auto;border-radius:5px}#hdpan .hdbt button[onclick^=prMark],#hdpan .hdbt button[onclick^=prSell],#hdpan .hdbt button[onclick^="hdHome"]{margin-left:6px}@media(max-width:699px){#hdpan .hdt:has(.prpic){padding-left:0;min-height:0}#hdpan .prpic{position:static;transform:none;display:block;margin-bottom:6px}}#hdpan .prbig{display:block;max-width:100%;max-height:38vh;border-radius:8px;margin:8px 0}';document.head.appendChild(s)}
