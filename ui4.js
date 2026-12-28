'use strict';
// The locker room menus (styles in ui4.css). Shared by all three games and the Neighborhood; load it after sndui.js.
//   - turns the look on and off (switch: "Locker room menus"; it sits on top of "New menu look", so that has to be on)
//   - works out jersey, trim and page colors from your team, always readable: white text on the jersey is at least 5:1
//   - side menu: an icon per page, long menus folded into groups (it remembers which are open), a speaker button
//   - home page: the next game as two jerseys side by side, with the ratings as numbers
//   - the coin for the coin toss, icons in the pause menu, a stitched ring when you press a big button
// It never touches the game itself and uses no random numbers. It reads the pages after they are drawn and dresses them
// up, so with the switch off (or if anything here fails) the pages are exactly what they were.
{const F=typeof HFEATS!='undefined'?HFEATS:typeof FEATS!='undefined'?FEATS:null;
 if(F&&!F.some(f=>f[1]=='menu4')){const i=F.findIndex(f=>f[1]=='menu3');F.splice(i<0?F.length:i+1,0,['Presentation','menu4','Locker room menus','The menus are made of your uniform: a jersey side menu with icons, stitched nameplate buttons that really press down, and the next game as two jerseys. Needs New menu look on.']);
  try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\bmenu4\b/.test(c[2]))c[2]+=' menu4'}catch(e){}}}
const U4=(()=>{
 const HP=typeof HFEATS!='undefined',FB=!HP&&typeof FEATS!='undefined',$q=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
 let tn=false; // the Neighborhood page is told by the game that opened it
 const on=()=>{try{return FB||HP?!!feat('menu4')&&document.body.classList.contains('ui3'):tn}catch(e){return false}};
 // ---------- colors ----------
 const rgb=c=>{const q=/^rgba?\((\d+), ?(\d+), ?(\d+)/.exec(String(c||''));if(q)return[+q[1],+q[2],+q[3]];const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m)return null;let h=m[1];if(h.length==3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
 const hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 const lum=a=>{const f=a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return f[0]*.2126+f[1]*.7152+f[2]*.0722},con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 const W=[255,255,255],K=[0,0,0],GOLD=[255,209,74],far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 // one uniform from a team's colors: a jersey dark enough for white text, but never as black as the page, and a trim
 // color that shows up on it
 function kit(col){const c=(col||[]).map(rgb).filter(Boolean);if(!c.length)return null;let a=c[0];
  if(lum(a)>.6&&c[1])a=lum(c[1])<.6?c[1]:a;for(let i=0;i<30&&con(a,W)<5;i++)a=mix(a,K,.06);for(let i=0;i<12&&lum(a)<.012;i++)a=mix(a,[120,130,150],.08);
  const b=mix(a,K,.38),t=[c[2],c[1],c[0]].find(x=>x&&con(x,a)>=3&&con(x,[24,28,36])>=5)||(con(GOLD,a)>=3&&far(GOLD,a)>120?GOLD:W);return{a,b,t}}
 const DEF={football:['#1f3f8a','#132859','#ffd14a'],hoops:['#b0460e','#6a2806','#ffe2b8'],soccer:['#0b6a3c','#064326','#ffffff']};
 const sport=()=>FB?'football':HP&&document.body.classList.contains('g-soccer')?'soccer':HP?'hoops':'football';
 const colOf=i=>{try{return typeof teamCol=='function'&&R.lg?teamCol(i):R.t?R.t[i].col:R.lg.t[i].col}catch(e){return null}};
 function colors(){let k=null;try{if(!(R&&R.tmPick))k=kit(colOf(0))}catch(e){}
  // a new league: the page takes on the colors you pick
  const sw=$q('.start .sw input:checked+i');if(sw){const c=getComputedStyle(sw);k=kit([c.backgroundColor,c.borderTopColor])}
  k=k||kit(DEF[sport()]);const s=document.body.style,set=(n,v)=>s.setProperty(n,hex(v)),p=v=>mix(v,k.a,.09);
  set('--jr',k.a);set('--jrd',k.b);set('--jt',k.t);set('--jti',con(k.t,[23,19,13])>=con(k.t,W)?[23,19,13]:W);
  set('--p0',p([15,17,22]));set('--p1',p([25,29,37]));set('--p2',p([42,48,59]));set('--p3',p([56,64,79]));set('--pe',p([8,9,12]))}
 // ---------- icons: 24 x 24, one line weight ----------
 const IC={home:'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.500M10 20v-5.500h4V20',play:'M7.500 4.800v14.400L19 12z',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 2.600 4 5.600 4 9s-1 6.400-4 9c-3-2.600-4-5.600-4-9s1-6.400 4-9z',
  people:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.400a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.800 3.500 5.500',jersey:'M8 3.500 3 6.500l2 5 2.500-1v10h9v-10l2.500 1 2-5-5-3c-.8 1.600-2.200 2.400-4 2.400S8.800 5.100 8 3.500z',
  layers:'M12 3 3.500 7.500 12 12l8.500-4.500zM3.500 12 12 16.500l8.500-4.500M3.500 16.500 12 21l8.500-4.500',lift:'M3 9.500v5M6 6.500v11M18 6.500v11M21 9.500v5M6 12h12',bars:'M4 20v-9M9.500 20V5M15 20v-6M20.500 20V8',cal:'M4 6.500h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4',
  board:'M7.500 5H5v15.500h14V5h-2.500M9 3.500h6V7H9zM8.500 11.500h7M8.500 15.500h5',film:'M3.500 5h17v14h-17zM8 5v14M16 5v14M3.500 9.500H8M3.500 14.500H8M16 9.500h4.500M16 14.500h4.500',podium:'M3.500 20.500v-7H9M9 20.500V6h6v14.500M15 10.500h5.500v10M2.500 20.500h19',
  bracket:'M3.500 5H9v14H3.500M9 12h5.500M20.500 8h-6v8h6',trend:'M3.500 17 9 11.500l4 4L20.500 8M15 7.500h5.500V13',news:'M4 5h13v14.500H6a2 2 0 0 1-2-2zM17 9h3.500v8.500a2 2 0 0 1-2 2H17M7.500 9h6M7.500 12.500h6M7.500 16h4',star:'M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6-4.400-4.200 6-.8z',
  swap:'M4 8.500h15M15 4.500l4 4-4 4M20 15.500H5M9 11.500l-4 4 4 4',inbox:'M3.500 13.500 6 5h12l2.500 8.500V19h-17zM3.500 13.500H9c.3 1.700 1.400 2.500 3 2.500s2.700-.8 3-2.500h5.500',pen:'M5 20.500h14M6 16.500l.8-3.800L15.500 4l3 3-8.700 8.700z',ticket:'M3.500 7h17v3.300a1.700 1.700 0 0 0 0 3.400V17h-17v-3.300a1.700 1.700 0 0 0 0-3.400zM14 7.500v9',
  search:'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500l5 5',whistle:'M3.500 13.500a5 5 0 1 0 10 0V11l7-1.500V7h-12a5.500 5.500 0 0 0-5 6.500zM8.500 13.500h.01',watch:'M12 21a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15zM12 10v3.500l2.500 1.500M10 3h4M12 3v3',
  money:'M12 3v18M16.700 7.300c-.9-1.400-2.600-2.100-4.700-2.100-2.700 0-4.600 1.200-4.600 3.200 0 4.700 9.500 2.200 9.500 7.100 0 2.100-2 3.300-4.900 3.300-2.200 0-4.100-.8-5-2.400',play2:'M4 5l5 5M9 5l-5 5M17 14.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6.500 13.500v3a3 3 0 0 0 3 3h1.500M14 7.500h6.500M17.800 4.800l2.700 2.700-2.700 2.700',
  shield:'M12 3.500 4.500 6v6c0 4.500 3 7.300 7.500 9 4.500-1.700 7.500-4.500 7.500-9V6z',posts:'M5 3v9h14V3M12 12v9',book:'M12 6c-2-1.500-4.800-2-8.500-2v14c3.700 0 6.500.5 8.500 2 2-1.500 4.800-2 8.500-2V4c-3.700 0-6.500.5-8.500 2zM12 6v14',
  cup:'M7.500 4h9v6a4.500 4.500 0 0 1-9 0zM7.500 5.500H4c0 3 1.300 5 3.700 5.300M16.500 5.500H20c0 3-1.300 5-3.700 5.300M12 14.500V18M8 20.500h8M9.500 18h5',medal:'M12 21a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM8.500 11 5 3.500h4.500L12 9l2.500-5.500H19L15.500 11',flag:'M5.500 21V4M5.500 4.500h12l-2.500 4 2.500 4h-12',
  cone:'M12 3.500 6 18h12zM3.500 20.500h17M9.800 9.500h4.400M8 13.500h8',cap:'M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.500V16c1.500 1.500 3.300 2.200 5.500 2.200s4-.7 5.500-2.200v-4.500M21.500 9.500V15',sliders:'M3.500 7.500h9M18 7.500h2.500M15 5v5M3.500 16.500H6M11.500 16.500h9M8.700 14v5',gear:'M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800',
  keys:'M3 7.500h18v10H3zM6.500 11h.01M10 11h.01M14 11h.01M17.500 11h.01M8 14.500h8',hoops:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3v18M5.600 5.600c3.800 3.500 3.800 9.300 0 12.800M18.400 5.600c-3.800 3.500-3.800 9.300 0 12.800',soccer:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l3.800 2.800-1.500 4.500H9.700l-1.500-4.500zM12 8V3.500M15.800 10.800l4.500-1.500M14.300 15.300l2.800 3.700M9.700 15.300 6.900 19M8.200 10.800 3.700 9.300',
  ball:'M4.500 19.500C2.500 12 5 4.500 19.500 4.500c0 14.500-7.500 17-15 15zM9 15l6-6M10 11.500l2.500 2.500M12 9.500l2.500 2.500',town:'M3.500 20.500v-9L9 7l5.500 4.500v9zM14.500 20.500h6v-16h-7v4M7.500 20.500V16h3v4.500M17 8.500h.01M17 12.500h.01M17 16.500h.01',up:'M12 20V5M5.500 11.500 12 5l6.500 6.500',mic:'M12 14.500a3.500 3.500 0 0 0 3.500-3.500V7a3.500 3.500 0 0 0-7 0v4a3.500 3.500 0 0 0 3.500 3.500zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21',
  crown:'M3.500 8 8 12l4-7 4 7 4.500-4L19 18.500H5z',sprout:'M12 20.500V11M12 13.500c0-4-2.500-6-7.500-6 0 4.500 2.500 6 7.500 6zM12 11c0-3.500 2.500-5.500 7.500-5.500 0 4-2.500 5.500-7.500 5.500',brain:'M12 5v14M12 6.500A3 3 0 0 0 6.500 7 3.500 3.500 0 0 0 5 13.500a3.500 3.500 0 0 0 7 3.500M12 6.500a3 3 0 0 1 5.500.5A3.500 3.500 0 0 1 19 13.500a3.500 3.500 0 0 1-7 3.500'};
 const FN={lobby:'home',homeUI:'home',playNext:'play',simlGame:'play',simlSeason:'cal',offUI:'play',playGame:'play',rosterUI:'people',squadUI:'people',teamUI:'jersey',depthUI:'layers',devUI:'sprout',acadUI:'sprout',statsUI:'bars',tstatsUI:'bars',schedUI:'cal',fixUI:'cal',boxesUI:'board',resultsUI:'board',hlUI:'film',standings:'podium',standUI:'podium',tableUI:'podium',bracketUI:'bracket',poUI:'bracket',rankUI:'trend',prUI:'trend',powerUI:'trend',newsUI:'news',leadersUI:'star',leadUI:'star',
  tradeUI:'swap',marketUI:'swap',offersUI:'inbox',faUI:'pen',picksUI:'ticket',combineUI:'search',recruitUI:'search',staff:'whistle',staffUI:'whistle',campUI:'watch',finUI:'money',editor:'play2',pdUI:'play2',planUI:'play2',deditor:'shield',stDes:'posts',historyUI:'book',histUI:'book',recordsUI:'cup',hofUI:'cup',achUI:'medal',chalUI:'flag',pracUI:'cone',tutUI:'cap',featUI:'sliders',settingsUI:'gear',setUI:'gear',keysUI:'keys',editUI:'pen',uniUI:'jersey',ownerUI:'crown',
  trainUI:'lift',lcTrainUI:'lift',lcLifeUI:'mic',lifeUI:'mic',pupUI:'up',lpUI:'up',mcUI:'jersey',hoodUI:'town',townOpen:'town',olGo:'globe',hoopHref:'hoops',socHref:'soccer'};
 const GI={Team:'people',League:'podium',Moves:'swap',Playbook:'play2',Honors:'cup',Options:'gear',Stats:'bars',Club:'money'};
 const svg=(k,x)=>`<svg viewBox="0 0 24 24" width="19" height="19" fill="${k=='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${x||''}><path d="${IC[k]}"/></svg>`;
 const fns=el=>((el.getAttribute('onclick')||'').match(/[A-Za-z_$][\w$]*(?=\s*\()/g)||[]);
 function iconOf(el){for(const f of fns(el))if(FN[f])return FN[f];const h=(el.getAttribute('href')||'')+el.textContent;return/online|offline/i.test(h)?'globe':/basketball|hoops/i.test(h)?'hoops':/soccer/i.test(h)?'soccer':/football/i.test(h)?'ball':/neighborhood/i.test(h)?'town':'star'}
 // ---------- the side menu ----------
 const GR=[['Team','rosterUI depthUI devUI campUI staff finUI teamUI'],['League','schedUI standings bracketUI rankUI statsUI leadersUI boxesUI newsUI hlUI'],['Moves','tradeUI offersUI faUI picksUI combineUI'],['Playbook','editor deditor stDes pracUI tutUI'],['Honors','historyUI recordsUI achUI chalUI'],['Options','featUI settingsUI']];
 let open={Team:1},sy=0,sx=0;try{open=JSON.parse(lsGet('gdu4nav'))||open}catch(e){}
 function group(side){const flat=$$(':scope > button.ni',side);if(!FB||flat.length<14)return;
  GR.forEach(([g,list])=>{const set=list.split(' '),bs=set.map(f=>flat.find(b=>!b.classList.contains('hot')&&fns(b)[0]==f)).filter(Boolean);if(bs.length<2)return;
   const d=document.createElement('details');d.className='ng';d.innerHTML=`<summary class="ni">${g}</summary>`;bs[0].before(d);bs.forEach(b=>d.appendChild(b));
   d.open=!!open[g]||bs.some(b=>b.classList.contains('on'));let was=d.open;d.addEventListener('toggle',()=>{if(d.open==was)return;was=d.open;open[g]=d.open?1:0;try{lsSet('gdu4nav',JSON.stringify(open))}catch(e){}})})
  // the groups follow each other in this order, after the pages that stay on their own
  const ds=$$(':scope > details.ng',side);if(ds.length){const last=$$(':scope > button.ni, :scope > a.onl',side).pop();if(last)last.after(...GR.map(([g])=>ds.find(d=>d.textContent.startsWith(g))).filter(Boolean))}}
 const SPK='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path class="wv" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.700 7.700 0 0 1 0 11"/><path class="off" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
 function sideMenu(){const side=$q('.shell > .side');if(!side||side.dataset.u4)return;side.dataset.u4=1;group(side);
  $$('.ni',side).forEach(el=>{if(el.querySelector('svg'))return;const sum=el.tagName=='SUMMARY',t=el.textContent.trim(),k=sum?GI[t]||'star':el.classList.contains('hot')?'play':iconOf(el);
   // the icon takes the place of the emoji
   for(const n of el.childNodes)if(n.nodeType==3&&n.data.trim()){n.data=n.data.replace(/^[^\p{L}\p{N}]+/u,'');break}
   el.insertAdjacentHTML('afterbegin',svg(k));if(el.tagName=='A'){el.style.color='';if(!el.previousElementSibling||el.style.marginTop!='auto')return}});
  // the other games go to the bottom, under a gap
  const links=$$(':scope > a.ni:not(.onl)',side);if(links.length){links.forEach(a=>{a.style.marginTop='';side.appendChild(a)});const sp=document.createElement('div');sp.className='u4sp';links[0].before(sp)}
  const br=$q('.brand',side);if(br&&typeof UIS!='undefined'&&!$q('.sndmute',br)){br.insertAdjacentHTML('beforeend',`<button class="sndmute" data-snd="none" title="Sound on or off" aria-label="Sound on or off">${SPK}</button>`);const b=$q('.sndmute',br);b.classList.toggle('mute',!SND.vol('all'));b.onclick=()=>UIS.mute()}
  side.scrollTop=sy;side.scrollLeft=sx;const o=$q('.ni.on',side);if(o&&innerWidth<=760&&HP){const l=o.offsetLeft;if(l<side.scrollLeft+8||l+o.offsetWidth>side.scrollLeft+side.clientWidth-30)side.scrollLeft=l-side.clientWidth/2+o.offsetWidth/2;sx=side.scrollLeft}else if(o){const a=o.getBoundingClientRect(),c=side.getBoundingClientRect();if(a.top<c.top)side.scrollTop-=c.top-a.top+8;else if(a.bottom>c.bottom)side.scrollTop+=a.bottom-c.bottom+8}
  side.addEventListener('scroll',()=>{sy=side.scrollTop;sx=side.scrollLeft},{passive:true})}
 // ---------- the next game ----------
 const es=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function shirt(i,k,sub,num){const n=FB?R.lg.t[i].n:R.t[i].n;return`<div class="u4t" style="--a:${hex(k.a)};--b:${hex(k.b)};--o:${hex(con(k.t,W)>1.5&&far(k.t,k.a)>70?k.t:mix(k.a,K,.6))}"><div class="u4num">${num}<small>rating</small></div><div class="u4n"><b>${es(n)}</b><span>${sub}</span></div></div>`}
 function hero(c,o,o2){const box=document.createElement('section');box.className='u4hero';const a=kit(colOf(0)),d=colOf(o);let b=kit(d);if(!a||!b)return null;
  // both teams in nearly the same color: the visitors change shirts
  if(far(a.a,b.a)<62){const alt=[d[1],d[2]].map(x=>x&&kit([x])).find(x=>x&&far(x.a,a.a)>75);b=alt?{...alt,t:b.t}:{a:mix(b.a,W,.22),b:b.b,t:b.t}}
  box.innerHTML=`<div style="display:contents">${shirt(0,a,o2.sub0,o2.r0).replace('</div></div>',`</div><i class="u4vs" style="font-style:normal">${o2.at?'AT':'VS'}</i></div>`)}${shirt(o,b,o2.sub1,o2.r1)}</div><div class="u4act"><span class="u4wk">${es(o2.title)}</span></div>`;
  const act=$q('.u4act',box);$$(':scope > .btns > button, :scope > .row > button',c).forEach(x=>act.appendChild(x));
  const rest=document.createElement('div');rest.className='u4rest';if(o2.note)rest.insertAdjacentHTML('beforeend',o2.note);
  [...c.children].forEach(x=>{if(x.matches('h3,h4,.vs,.btns:empty,.row:empty')||x===o2.skip)return;if(x.matches('p.small')&&x.querySelector('button'))while(x.firstChild)rest.appendChild(x.firstChild);else rest.appendChild(x)});if(rest.childNodes.length)act.appendChild(rest);return box}
 function home(){try{if(!R)return;
  if(FB&&R.lg){const c=$$('.dash > .cardx').find(x=>x.querySelector('.vs .big')&&x.querySelector('button[onclick="startGame()"]'));if(!c)return;const nm=$q('.vs .big',c).textContent.trim(),o=R.lg.t.findIndex((t,i)=>i&&t.n==nm);if(o<1)return;
   const at=/^(at|@)/i.test(($q('.vs .dim',c)||{textContent:''}).textContent.trim()),h=hero(c,o,{title:$q('h4',c).textContent,sub0:rec3(R.lg.t[0]),sub1:rec3(R.lg.t[o]),r0:Math.round(teamR(0)),r1:Math.round(teamR(o)),at});if(!h)return;const d=c.parentElement;c.remove();d.before(h)}
  else if(HP&&R.t){const c=$$('#mainpg .card.hot').find(x=>x.querySelector('button[onclick="playGame()"]'));if(!c)return;const l=$q('a[onclick*="teamUI("]',c),m=l&&/teamUI\((\d+)\)/.exec(l.getAttribute('onclick'));if(!m||!+m[1])return;const o=+m[1],p=l.closest('p'),t=p.textContent.trim();
   const x=t.replace(/^.*?\)/,'').replace(/^.*?· (?=Series)/,'').trim(),fm=[...p.querySelectorAll('.fm')].map(e=>e.outerHTML).join(''),note=(fm?'<span>Their form</span> '+fm:x&&x!=t?es(x.replace(/^· /,'')):''),place=/\((\d+\w\w)/.exec(t);
   const h=hero(c,o,{title:$q('h3',c).textContent,sub0:rec(0),sub1:rec(o)+(place?' · '+place[1]:''),r0:Math.round(teamOvr(0)),r1:Math.round(teamOvr(o)),at:/^(at|@)/.test(t),note,skip:p});if(!h)return;const hd=$q('#mainpg > .head');c.remove();if(hd)hd.after(h);else $q('#mainpg').prepend(h)}
 }catch(e){console.error(e)}}
 // ---------- small things on other pages ----------
 function dress(){$$('.gmenu button em').forEach(em=>{const k=iconOf(em.parentElement);em.innerHTML=svg(k)});
  // the two teams before kickoff and on the pause page: jersey colors, dark enough to read, and the right three letters
  if(FB)try{const o=G&&G.opp?G.opp.i:-1;if(o>0)$$('.mside,.gsb .tm').forEach((el,n)=>{const i=n%2?o:0,k=kit(colOf(i)),tm=el.matches('.tm');if(k)el.style.background=tm?`linear-gradient(${n%2?250:110}deg,${hex(k.b)},${hex(k.a)})`:`linear-gradient(170deg,${hex(k.a)},${hex(k.b)})`;
    const tl=$q('.tl',el),ab=R.lg.t[i].ab;if(tl&&ab)tl.textContent=ab});
   // one set of panels instead of two
   const ds=$$('.glb > .dash');if(ds[1])ds[0].append(...ds[1].children)}catch(e){}
  if(HP)$$('#mainpg .card').forEach(c=>{if(c.children.length==1&&c.firstElementChild.tagName=='H3'&&c.textContent.trim()==c.firstElementChild.textContent.trim())c.style.display='none'}); // (a panel with nothing in it yet)
  $$('button[onclick^="coin("]').forEach(b=>{b.classList.add('u4coin');b.parentElement.classList.add('u4coins')})}
 // a new page settles in; the same page drawn again does not move
 let key='';
 function enter(){const m=$q('#mainpg')||$q('#modal:not([hidden]) > .pg');if(!m)return;const h=$q('h1,h2',m),n=$q('.side .ni.on'),k=(n?n.textContent:'')+'|'+(h?h.textContent.slice(0,24):m.textContent.slice(0,24));if(k==key)return;key=k;m.classList.add('u4new');setTimeout(()=>m.classList.remove('u4new'),480)}
 function draw(){if(!on())return;colors();sideMenu();home();dress();enter()}
 // ---------- on and off ----------
 function apply(){const b=document.body;if(!b)return;const y=on();if(b.classList.contains('ui4')!=y){b.classList.toggle('ui4',y);if(!y)undress()}if(y)draw()}
 // switched off while a page is open: take the icons off it (the rest goes when the page is drawn again)
 function undress(){$$('.side .ni > svg, .sndmute, .side .u4sp').forEach(e=>e.remove());key=''}
 const obs=typeof MutationObserver=='function'?new MutationObserver(()=>{try{apply()}catch(e){console.error(e)}obs.takeRecords()}):null;
 if(obs)['modal','ui'].forEach(i=>{const e=document.getElementById(i);if(e)obs.observe(e,{childList:true})});
 // the thread jumps off a nameplate when it is pressed
 const NP='button.go,button.big,.ni.hot,.gbig,a.big,#snap,.tm32c,.u4coin';
 addEventListener('click',e=>{if(!document.body.classList.contains('ui4'))return;const b=e.target&&e.target.closest&&e.target.closest(NP);if(!b||b.disabled||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const r=b.getBoundingClientRect();if(!r.width)return;
  const d=document.createElement('i');d.className='u4pop';d.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;box-sizing:border-box;border-color:${getComputedStyle(document.body).getPropertyValue('--jt')};${b.classList.contains('u4coin')?'border-radius:50%':''}`;document.body.appendChild(d);setTimeout(()=>d.remove(),460)},true);
 document.addEventListener('touchstart',()=>{},{passive:true}); // iPhones only show a pressed button when the page listens for touches
 return{apply,on,kit,town:v=>{tn=!!v;const b=document.body;b.classList.toggle('ui4',tn&&b.classList.contains('ui3'));if(tn)try{colors()}catch(e){}}}})();
// ---------- lettering on the field ----------
// Scoreboards, name tags, jersey numbers and signs are drawn on canvases with whatever font the computer has. This sends
// them through the same two typefaces as the menus: big or bold text in Big Shoulders, small text in Barlow. Only the
// typeface changes: every drawing call stays as it is. Switch: "Same lettering in the game" (tvfont).
{const F=typeof HFEATS!='undefined'?HFEATS:typeof FEATS!='undefined'?FEATS:null;
 if(F&&!F.some(f=>f[1]=='tvfont')){const i=F.findIndex(f=>f[1]=='menu4');F.splice(i<0?F.length:i+1,0,['Presentation','tvfont','Same lettering in the game','Scoreboards, names and jersey numbers use the same lettering as the menus. Needs Locker room menus on.']);
  try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\btvfont\b/.test(c[2]))c[2]+=' tvfont'}catch(e){}}
 const D=typeof CanvasRenderingContext2D=='function'&&Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font');
 if(D&&D.set&&document.fonts&&document.fonts.load){const M=new Map();let ready=false,use=false,at=-1e9;
  const map=v=>{const m=/^(?:italic\s+|normal\s+)?(\d{3}|bold)?\s*(?:italic\s+)?([\d.]+)px\s+(.+)$/.exec(v);if(!m||!/trebuchet|system-ui|^sans-serif|barlow condensed/i.test(m[3]))return v;const w=m[1]=='bold'?700:+m[1]||400,z=+m[2];
   return w>=700&&z>=12?`${w>=900?900:800} ${+(z*1.1).toFixed(2)}px "Big Shoulders","Barlow Condensed","Arial Narrow",sans-serif`:`${w>=700?700:w>=600?600:500} ${z}px Barlow,system-ui,sans-serif`};
  Promise.all(['800 20px "Big Shoulders"','900 20px "Big Shoulders"','500 14px Barlow','600 14px Barlow','700 14px Barlow'].map(f=>document.fonts.load(f))).then(r=>{ready=r.every(x=>x.length)}).catch(()=>{});
  Object.defineProperty(CanvasRenderingContext2D.prototype,'font',{configurable:true,enumerable:D.enumerable,get:D.get,set(v){if(ready){const t=performance.now();if(t-at>1000){at=t;try{use=document.body.classList.contains('ui4')&&(typeof feat!='function'||feat('tvfont'))}catch(e){use=false}}
   if(use){let n=M.get(v);if(n===undefined){n=map(String(v));if(M.size>600)M.clear();M.set(v,n)}v=n}}D.set.call(this,v)}})}}
// flipping a switch changes the look right away (football calls ctlApply, the others redraw or send a change event)
if(typeof ctlApply=='function'){const _ca=ctlApply;ctlApply=function(...a){const r=_ca.apply(this,a);try{U4.apply()}catch(e){}return r}}
document.addEventListener('change',()=>{try{U4.apply()}catch(e){}});
if(typeof featAll=='function'){const _fa=featAll;featAll=function(...a){const r=_fa.apply(this,a);try{U4.apply()}catch(e){}return r}}
// the 3D Neighborhood page: the game that opens it says whether the look is on
if(typeof townInit=='function'){const _ti=townInit;townInit=function(m){const r=_ti.call(this,m);try{U4.town(m&&m.ui4)}catch(e){}return r}}
try{U4.apply()}catch(e){console.error(e)}
