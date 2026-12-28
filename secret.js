'use strict';
// The secret screen (all three games and the Neighborhood): a tiny keyhole at the very bottom of Settings opens a code box.
// Each cheat has its own 6-digit code. A code that has been entered once shows a switch under the box from then on, in
// all three games on this device. This file has the list, the screen, and the drawing and sound helpers that more than one
// game uses. What each cheat does is in secfb.js (football), sechood.js (the Neighborhood) and seclab.js (basketball and
// soccer). The codes themselves are not in the code, only a scrambled form of them.
//  - Everything is off unless its switch is on, and a game with every switch off plays exactly as it does without these files.
//  - Never in online play (the pages in online/): the screen isn't shown there and secOn() is always false.
//  - The drawing here uses Math.random, never the game's dice.
// Load after everything it wraps, before the game's own cheat file.
// [id, name, works in (f football, h basketball, s soccer, n Neighborhood), scrambled code, what it does]
const SEC_LIST=[
 ['bighead','Big head mode','fhsn','bbdecd9885c80c8a','Everybody gets a giant wobbling head.'],
 ['ragdoll','Ragdoll chaos','fhsn','e532525aeb960d45','Every hit sends people flying and spinning through the air.'],
 ['flycar','Flying cars','n','c1eab54b55a9dd71','Hold Space while driving and your car takes off. Let go to glide back down.'],
 ['moon','Moon gravity','fhsn','7e0902afab3fd075','Huge bounding jumps, floaty passes and 90-yard punts. In the Neighborhood, Space is a moon jump.'],
 ['giant','Giant player','fhsn','4623ece4048d30dd','Your guy is twice the size and flattens anyone who gets close.'],
 ['turbo','Turbo legs','fhsn','851ce28d26ec51ae','You run about as fast as a car.'],
 ['rocket','Rocket arm','fhs','9269614e7d257712','Football: throw the length of the field. Basketball: rocket passes and full-court shots that drop. Soccer: your kicks fly much faster.'],
 ['boom','Exploding ball','fhs','77b6f953e3cd0de8','An incomplete pass or a missed shot goes BOOM, cartoon style.'],
 ['tiny','Tiny defense','fhs','fab191e3b0071b6c','The other team is toddler-sized, with toddler legs.'],
 ['truck','Super truck','n','b25166b2f17a6ec5','Your car cannot be damaged, and it launches traffic into the sky.'],
 ['fire','On fire','fhs','38ce951d26c01cb2','Three good plays in a row and your team catches fire: flames, more speed, better hands and shots.'],
 ['glue','Glue hands','fhs','e183801a09eb279d','No drops, fumbles or steals. If it touches your hands, it stays there.'],
 ['beach','Beach ball','fhs','c89c6c53607b81f0','The ball is a huge, floaty beach ball.'],
 ['superjump','Super jump','fhsn','c26472961232b3bb','Football: your hurdle clears the whole line. Basketball: dunk from half court. Soccer: leap for any high ball. Neighborhood: Space jumps over things.'],
 ['teleport','Teleport','n','5a8eb1ceac66f2db','Tap or click anywhere on the map (M makes it big) and you are there, car and all.'],
 ['police','Police chaos','n','78d3ed0b4a9aae98','Every patrol car in town comes after you. If they box you in, you are busted.'],
 ['ghost','Ghost runner','fhs','b4bec219a482ca7c','Press the Ghost button (or the \\ key) and run straight through people for one play.'],
 ['ice','Ice field','fhsn','be9f72adb5ca9b9e','Everybody slides. Good luck stopping.'],
 ['monster','Monster truck','n','90c872f3317430db','Your car gets monster wheels and drives right over traffic.'],
 ['freeze','Freeze the defense','fhs','466e355b472d2906','The other team stands still for 3 seconds after the snap, or after you win the ball.'],
 ['cannon','Cannon kicks','fs','10376d95b3c41702','Football: field goals from anywhere, on any down, with the Kick button. Soccer: score from anywhere.'],
 ['jetpack','Jetpack','n','b2c6283fe55fca11','Hold Space on foot to fly over the Neighborhood.'],
 ['mascot','Mascot mode','fhsn','162e43309dd27cc3','Everyone plays in a big fuzzy animal head.'],
 ['slowmo','Slow-mo button','fhsn','8b756406d75ff32e','A Slow-mo button (or the ` key) that bends time whenever you want.'],
 ['carball','Car on the field','fhs','15320cc7d83dfaaa','Your guy drives a car while he has the ball. Defenders bounce off.'],
 ['disco','Disco night','fhsn','465c8edc0738fd12','Flashing lights, dance music and dancing players.'],
 ['chicken','Chicken ball','fhs','9f3dbb3d9050c802','The ball is a chicken. It squawks.'],
 ['clones','Clone squad','fhsn','f97f391f04e75c60','Your whole team is you: same look, same number, and your ratings when they are better.'],
 ['paper','Paper players','fhsn','7825e21985ba202f','Everyone is flat as paper.'],
 ['extra','13 on 11','f','a32e103a641f0e09','Two extra teammates on the field for you, on offense and defense.'],
 ['stretch','Stretchy arms','fhs','1a4a5967662f9e59','Rubber arms that catch, swat and steal from absurdly far away.'],
 ['clutch','Always clutch','fhs','46bf080d0d7ef70c','Every kick meter and shot meter you use is perfect.'],
 ['frenzy','Fan frenzy','n','a8b70ef2fe5531b0','A crowd chases you around town for autographs.'],
 ['xp','Infinite XP','fhs','0b002dedc4c9e98d','Career mode: never run out of XP or upgrade points.'],
 ['money','Unlimited money','fhsn','00d2ae307732022d','Career mode: your money never runs out (kept at $999M, also in the Neighborhood).'],
 ['noinj','Never injured','fhs','2f615db9a2100fab','Nobody on your team gets hurt, and anyone who is hurt heals right away.'],
 ['weather','Weather control','fhs','5b597022076c9dc5','A Weather button (or the = key) that switches between clear, snow, fog and monsoon during a game.'],
 ['squeak','Squeaky voices','fhs','a4f2acae8c5daffc','The announcers are on helium (commentary turns itself on) and players squeak when they get hit.'],
 ['garage','Free garage','n','d24bf08d16dbba01','Every car, boat and plane is yours. Switch it off and the borrowed ones go back.'],
 ['downs','Downs forever','f','b684113d16ec8d1d','Eight downs for you. The other team still gets four.'],
 ['amphib','Amphibious car','n','a0c31db444f3013c','Drive straight across the bay.'],
 ['rainbow','Rainbow trail','fhs','5cee1bb6fa3df630','The ball leaves a rainbow behind it.'],
 ['neon','Neon uniforms','fhs','aa9515cca881b845','The lights go down and the uniforms glow.'],
 ['retro','Retro mode','fhsn','d6703d48f5208240','Chunky pixels and beeps.'],
 ['oldfilm','Black and white','fhsn','91320a70c67f5a08','Everything looks like an old newsreel, scratches included.'],
 ['confetti','Confetti every play','fhs','9aae03759fb03092','Confetti after every single play, even a 1-yard loss.'],
 ['upside','Upside-down camera','fhsn','316895bea818ffa4','The whole game is upside down. Mouse and touch still line up.'],
 ['pink','Traffic party','n','52c7c6586e9c03e2','Every car in town is bright pink.'],
 ['timeouts','Endless timeouts','fhs','0f94148f269fa5ea','You never run out of timeouts (in soccer, substitutions).'],
 ['practice','Skip practice','fhs','9a63fee34033b161','Career mode: training sessions never run out and every drill counts as Gold.'],
 ['mystery','Mystery code','fhsn','bb99c19a49d31caf','Turns on a random cheat from the list. Switch it off and on again for a new one.']];
const SEC_BY={};SEC_LIST.forEach(c=>SEC_BY[c[0]]=c);
const SEC_WN={f:'Gridiron Lab',h:'Hardwood Lab',s:'Pitch Lab',n:'Neighborhood'};
const secHash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let r=0;r<40;r++){for(const ch of'lab/'+s+'/'+r){const c=ch.charCodeAt(0);a=Math.imul(a^c,2654435761)>>>0;b=Math.imul(b^c,1597334677)>>>0}a=Math.imul(a^a>>>16,2246822507)>>>0;b=Math.imul(b^b>>>13,3266489909)>>>0;a=(a^b>>>16)>>>0}return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')};
// what is unlocked (u), switched on (on) and picked by the mystery code (my). n: how many are on, so the rest can skip quickly
const SEC={u:[],on:{},my:null,n:0,open:0,hook:{},fx:[],conf:[],acts:[],trail:[],t:0,last:0,slow:0,ghost:0,ac:null};
// how this page draws and what is going on in it; the game's own cheat file fills it in
let SECA={g:'',live:()=>false};
const SEC_NET=(()=>{try{return/\/online\//.test(location.pathname)}catch(e){return false}})();
const secNet=()=>SEC_NET||typeof NET_GAME!='undefined';
const secOn=id=>SEC.n>0&&(SEC.on[id]===1||SEC.my===id)&&!secNet();
function secLoad(){let d=null;try{d=JSON.parse(localStorage.getItem('gdsecret')||'null')}catch(e){}d=d&&typeof d=='object'?d:{};SEC.u=(Array.isArray(d.u)?d.u:[]).filter(i=>SEC_BY[i]);SEC.on={};if(d.on)SEC.u.forEach(i=>{if(d.on[i])SEC.on[i]=1});SEC.my=SEC.on.mystery&&SEC_BY[d.my]?d.my:null;SEC.n=Object.keys(SEC.on).length}
function secSave(){try{localStorage.setItem('gdsecret',JSON.stringify({u:SEC.u,on:SEC.on,my:SEC.my}))}catch(e){}SEC.n=Object.keys(SEC.on).length}
function secRun(id,v){const h=SEC.hook[id];if(h)try{h(v)}catch(e){console.error(e)}}
const secHere=id=>{const w=SEC_BY[id][2],g=SECA.g;return!g||w.includes(g)||w.includes('n')};
// flip one switch
function secSet(id,v){if(!SEC_BY[id]||secNet()||!SEC.u.includes(id))return;v=!!v;const my=SEC.my;if(!!SEC.on[id]!==v){
  if(v)SEC.on[id]=1;else delete SEC.on[id];
  if(id=='mystery'){if(v){const p=SEC_LIST.map(c=>c[0]).filter(i=>i!='mystery'&&i!='money'&&!SEC.on[i]&&secHere(i)&&i!==SEC.lastMy);SEC.my=SEC.lastMy=p[Math.random()*p.length|0]||null}else SEC.my=null}
  secSave();if(id=='mystery'){if(v&&SEC.my)secRun(SEC.my,true);else if(my&&!SEC.on[my])secRun(my,false)}else if(SEC.my!==id)secRun(id,v)}
 secLooks();secDraw()}
// another tab, or the page this one is a frame of, changed something
addEventListener('storage',e=>{if(e.key!='gdsecret')return;const was=SEC_LIST.map(c=>c[0]).filter(secOn);secLoad();const now=SEC_LIST.map(c=>c[0]).filter(secOn);was.forEach(i=>{if(!now.includes(i))secRun(i,false)});now.forEach(i=>{if(!was.includes(i))secRun(i,true)});secLooks();secDraw()});
// ---------- the screen ----------
function secCss(){if(document.getElementById('seccss'))return;const s=document.createElement('style');s.id='seccss';s.textContent=`
html body #secbox{clear:both;margin:26px 0 8px;text-align:center}
html body #secbox .seck{background:none!important;border:0!important;box-shadow:none!important;opacity:.16;font-size:15px;padding:8px 14px;cursor:pointer;min-width:44px;min-height:44px;color:inherit}
html body #secbox .seck:hover,html body #secbox .seck:focus-visible,html body #secbox .seck.on{opacity:.75}
html body #secbox .secv{max-width:640px;margin:0 auto;text-align:left;background:linear-gradient(160deg,#140b2e,#0b1226 60%,#1c0d2b);color:#efe9ff;border:1px solid #7c5cff80;border-radius:16px;padding:18px;box-shadow:0 0 34px #6d28d955 inset}
html body #secbox .secv h3{margin:0 0 4px;color:#fff;letter-spacing:.06em}html body #secbox .secv p{margin:4px 0;color:#c9bff0}
html body #secbox .secc{display:flex;gap:8px;margin:12px 0 6px;flex-wrap:wrap}
html body #secbox .secc input{flex:1 1 180px;min-width:0;width:auto;font:700 26px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.3em;text-align:center;padding:10px 6px;background:#05060f;color:#e9d5ff;border:2px solid #7c5cff;border-radius:12px;box-sizing:border-box}
html body #secbox .secc input:focus{outline:3px solid #c4b5fd66}
html body #secbox .secc button,html body #secbox .secl button{background:#7c3aed;color:#fff;border:0;border-radius:12px;padding:10px 18px;font-weight:700;cursor:pointer;min-height:44px}
html body #secbox .secm{min-height:1.4em;font-weight:700}html body #secbox .secm.bad{color:#fda4af}html body #secbox .secm.ok{color:#86efac}
html body #secbox .secsw{display:flex;align-items:center;gap:12px;padding:10px 4px;border-top:1px solid #ffffff1a;cursor:pointer;margin:0;color:#fff}
html body #secbox .secsw>span{flex:1;min-width:0}html body #secbox .secsw b{display:block}html body #secbox .secsw small{display:block;color:#b9aee3;font-size:13px;line-height:1.35}html body #secbox .secsw em{font-style:normal;color:#fcd34d}
html body #secbox .secsw input{appearance:none;-webkit-appearance:none;flex:none;width:52px;height:30px;margin:0;border-radius:15px;background:#3b3556;position:relative;cursor:pointer;transition:background .15s;border:0;padding:0}
html body #secbox .secsw input::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}
html body #secbox .secsw input:checked{background:#22c55e}html body #secbox .secsw input:checked::after{left:25px}html body #secbox .secsw input:focus-visible{outline:3px solid #c4b5fd}
html body #secbox .secl{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px}html body #secbox .secl button{background:#3b3556}
html body #secbox .secshake{animation:secsh .35s}@keyframes secsh{25%{transform:translateX(-9px)}50%{transform:translateX(8px)}75%{transform:translateX(-5px)}}
#secbar{position:fixed;left:max(10px,env(safe-area-inset-left));top:34%;z-index:60;display:flex;flex-direction:column;gap:8px}
#secbar button{background:#1b1035e6;color:#fff;border:2px solid #8b5cf6;border-radius:14px;padding:7px 10px;font:700 13px system-ui,sans-serif;min-width:56px;min-height:46px;cursor:pointer;touch-action:manipulation}
#secbar button.on{background:#7c3aed;border-color:#fde047}#secbar small{display:block;font-weight:500;opacity:.75;font-size:10px}
.sectoast{position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:99999;background:#140b2ef2;color:#fff;border:2px solid #a78bfa;border-radius:14px;padding:12px 20px;font:700 17px system-ui,sans-serif;max-width:86vw;text-align:center;pointer-events:none}
.secup #c,.secup #cv,.secup #hood canvas{rotate:180deg}
.secbw #c,.secbw #cv,.secbw #hood canvas{filter:grayscale(1) contrast(1.3) sepia(.28) brightness(1.04)}
.secpix #hood canvas:first-of-type{image-rendering:pixelated}`;document.head.appendChild(s)}
const secEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function secTags(c){const g=SECA.g;return c[2]=='fhsn'||g&&c[2].includes(g)&&!c[2].includes('n')?'':[...c[2]].map(k=>SEC_WN[k]).join(', ')+' only'}
function secInner(){const n=SEC.u.length,on=Object.keys(SEC.on).length;if(!SEC.open)return`<button class="seck${on?' on':''}" onclick="secOpen()" aria-label="Keyhole" title="">${on?'🗝️':'•'}</button>`;
 return`<div class="secv"><h3>🤫 THE SECRET SCREEN</h3><p>Got a 6-digit code? Each one unlocks a cheat for all three games.</p>
 <div class="secc"><input id="seci" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="······" aria-label="6-digit cheat code"><button onclick="secTry()">Unlock</button></div><div class="secm" id="secm" role="status"></div>
 ${n?SEC.u.map(id=>{const c=SEC_BY[id],t=secTags(c);return`<label class="secsw"><span><b>${secEsc(c[1])}</b><small>${secEsc(c[4])}${id=='mystery'&&SEC.my?` <em>Right now: ${secEsc(SEC_BY[SEC.my][1])}.</em>`:''}${t?` <em>${t}.</em>`:''}</small></span><input type="checkbox" role="switch" data-sec="${id}" ${SEC.on[id]?'checked':''} onchange="secSet('${id}',this.checked)" aria-label="${secEsc(c[1])}"></label>`}).join(''):''}
 <div class="secl"><small>${n} of ${SEC_LIST.length} unlocked${on?` · ${on} on`:''}</small><span>${on?'<button onclick="secAllOff()">All off</button> ':''}<button onclick="secOpen(0)">Close</button></span></div></div>`}
function secDraw(){const b=document.getElementById('secbox');if(!b)return;const i=document.getElementById('seci'),m=document.getElementById('secm'),v=i&&i.value,mm=m&&[m.textContent,m.className],a=document.activeElement,f=a===i&&i,sw=a&&a.dataset&&a.dataset.sec;b.innerHTML=secInner();const j=document.getElementById('seci'),k=document.getElementById('secm');
 if(j){if(v)j.value=v;['keydown','keyup','keypress'].forEach(t=>j.addEventListener(t,e=>{e.stopPropagation();if(t=='keydown'&&e.key=='Enter')secTry()}));j.addEventListener('input',()=>{j.value=j.value.replace(/\D/g,'').slice(0,6);if(j.value.length==6)secTry()});if(f)j.focus()}
 if(k&&mm){k.textContent=mm[0];k.className=mm[1]}if(sw){const q=b.querySelector(`[data-sec="${sw}"]`);if(q)q.focus()}}
// put it at the bottom of a Settings page
function secMount(el){if(!el||secNet())return;secCss();const o=document.getElementById('secbox');if(o)o.remove();el.insertAdjacentHTML('beforeend','<div id="secbox"></div>');secDraw()}
function secOpen(v){SEC.open=v===0?0:1;secDraw();const i=document.getElementById('seci');if(i){i.focus();i.scrollIntoView({block:'center'})}}
function secAllOff(){Object.keys(SEC.on).forEach(i=>secSet(i,false))}
function secTry(){const i=document.getElementById('seci'),m=document.getElementById('secm');if(!i||!m)return;const v=i.value.trim(),say=(t,c)=>{m.textContent=t;m.className='secm '+c};if(!v&&m.textContent)return;if(!/^\d{6}$/.test(v))return say('Codes are 6 digits.','bad');
 const h=secHash(v),c=SEC_LIST.find(q=>q[3]==h);if(!c){say('Nope. Nothing happens.','bad');i.classList.remove('secshake');void i.offsetWidth;i.classList.add('secshake');i.select();return}
 i.value='';if(SEC.u.includes(c[0])){say(`You already have ${c[1]}. Its switch is below.`,'ok');return}
 SEC.u.unshift(c[0]);secSave();say(`${c[1]} unlocked! It's on. The switch is below.`,'ok');secBeep([523,659,784,1047],.09);secSet(c[0],true)}
function secToast(t){try{secCss();document.querySelectorAll('.sectoast').forEach(e=>e.remove());const d=document.createElement('div');d.className='sectoast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}catch(e){}}
// ---------- looks that cover the whole picture ----------
function secLooks(){secCss();const c=document.documentElement.classList;c.toggle('secup',secOn('upside'));c.toggle('secbw',secOn('oldfilm'));c.toggle('secpix',secOn('retro'))}
// upside down: a click has to land on what you see, so turn its place around too
const SEC_GC=t=>t&&t.tagName=='CANVAS'&&(t.id=='c'||t.id=='cv'||t.closest('#hood'));
['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click','touchstart','touchmove','touchend'].forEach(n=>addEventListener(n,e=>{try{if(!secOn('upside')||!SEC_GC(e.target))return;const r=e.target.getBoundingClientRect(),X=r.left+r.right,Y=r.top+r.bottom,D=(o,k,v)=>Object.defineProperty(o,k,{value:v,configurable:true}),fl=o=>{if(o._sf===e)return;const x=o.clientX,y=o.clientY;D(o,'_sf',e);D(o,'clientX',X-x);D(o,'clientY',Y-y)};
 if(e.changedTouches){[...e.touches,...e.changedTouches].forEach(fl)}else{const ox=e.offsetX,oy=e.offsetY;fl(e);D(e,'offsetX',e.target.clientWidth-ox);D(e,'offsetY',e.target.clientHeight-oy)}}catch(x){}},{capture:true,passive:true}));
// chunky pixels: shrink the finished picture and blow it back up
let SEC_PIX=null;function secPixel(g,cv,cell){try{const w=Math.max(40,Math.round(cv.clientWidth/cell)),h=Math.max(24,Math.round(cv.clientHeight/cell));if(!SEC_PIX)SEC_PIX=document.createElement('canvas');if(SEC_PIX.width!=w||SEC_PIX.height!=h){SEC_PIX.width=w;SEC_PIX.height=h}const q=SEC_PIX.getContext('2d');q.imageSmoothingEnabled=true;q.clearRect(0,0,w,h);q.drawImage(cv,0,0,w,h);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=false;g.clearRect(0,0,cv.width,cv.height);g.drawImage(SEC_PIX,0,0,cv.width,cv.height);g.restore()}catch(e){}}
// newsreel scratches and flicker over a w by h picture
function secFilm(g,w,h){const r=Math.random;g.fillStyle=`rgba(0,0,0,${.05+r()*.07})`;g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1;for(let i=0;i<2;i++)if(r()<.5){const x=r()*w;g.beginPath();g.moveTo(x,0);g.lineTo(x+r()*6-3,h);g.stroke()}g.fillStyle='rgba(20,15,10,.6)';for(let i=0;i<4;i++)g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)
 ;const v=g.createRadialGradient(w/2,h/2,h*.42,w/2,h/2,w*.64);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=v;g.fillRect(0,0,w,h)}
// ---------- sounds ----------
const secSnd=()=>{try{return typeof feat!='function'||feat('sound')}catch(e){return true}};
function secAC(){if(!SEC.ac)try{SEC.ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}if(SEC.ac&&SEC.ac.state=='suspended')SEC.ac.resume().catch(()=>{});return SEC.ac}
function secTone(f0,f1,d,vol,type,at){const A=secAC();if(!A||!secSnd())return;const t=Math.max(A.currentTime,at||0),o=A.createOscillator(),g=A.createGain();o.type=type||'square';o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(A.destination);o.start(t);o.stop(t+d+.03)}
function secBeep(a,d){const A=secAC();if(!A)return;a.forEach((f,i)=>secTone(f,0,d*1.3,.06,'square',A.currentTime+i*d))}
function secNoise(d,f,vol,at){const A=secAC();if(!A||!secSnd())return;if(!SEC.nb){SEC.nb=A.createBuffer(1,A.sampleRate,A.sampleRate);const q=SEC.nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1}const t=Math.max(A.currentTime,at||0),s=A.createBufferSource(),l=A.createBiquadFilter(),g=A.createGain();s.buffer=SEC.nb;l.type='bandpass';l.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l);l.connect(g);g.connect(A.destination);s.start(t);s.stop(t+d)}
const secSquawk=()=>{const A=secAC();if(!A)return;[0,.12,.2].forEach((q,i)=>secTone(700+i*180,1300+Math.random()*300,.09,.07,'sawtooth',A.currentTime+q))};
const secSqueak=()=>secTone(1100+Math.random()*700,2300,.12,.06,'sine');
const secBoomS=()=>{secTone(150,32,.5,.35,'sine');secNoise(.5,320,.4);secNoise(.2,1400,.2)};
// a made-up disco loop: drums, a bouncing bass and stabs, booked a little ahead of time
function secMusic(){const A=secAC();if(!A||A.state!='running'||!secSnd())return;const b=60/118/2;if(!(SEC.mt>A.currentTime-.3)){SEC.mt=A.currentTime+.05;SEC.ms=0}while(SEC.mt<A.currentTime+.25){const s=SEC.ms++%32,t=SEC.mt,bar=s>>3,root=[55,65.4,73.4,49][bar];if(s%2==0)secTone(130,45,.16,.2,'sine',t);if(s%4==2)secNoise(.12,1900,.13,t);if(s%2)secNoise(.05,7000,.07,t);secTone(root*(s%2?2:1),0,.17,.07,'sawtooth',t);if(s%8==3||s%8==6)[4,5,6].forEach(m=>secTone(root*m,0,.12,.022,'square',t));SEC.mt+=b}}
// helium: every spoken line goes up in pitch
try{if(window.speechSynthesis){const S=speechSynthesis,_s=S.speak;S.speak=function(u){try{if(secOn('squeak')){u.pitch=2;u.rate=Math.min(1.6,(u.rate||1)*1.25)}}catch(e){}return _s.call(S,u)}}}catch(e){}
SEC.hook.squeak=v=>{try{if(typeof OPT=='undefined')return;if(v){if(!(typeof feat=='function'&&feat('voice'))){SEC.v0=1;OPT.voice=1}}else if(SEC.v0){SEC.v0=0;OPT.voice=0}}catch(e){}};
// ---------- the buttons on the side ----------
// one button: {id: its cheat, ic, n: label, k: key, show(): can it be used now, on(): lit up, run()}
function secAct(a){SEC.acts.push(a)}
const secActs=()=>SEC.acts.filter(a=>{try{return secOn(a.id)&&a.show()}catch(e){return false}});
let SEC_BS='';function secBar(){const L=SEC.n?secActs():[],s=L.map(a=>a.id+(a.on&&a.on()?1:0)+(a.lb?a.lb():'')).join();if(s===SEC_BS&&(!L.length||document.getElementById('secbar')))return;SEC_BS=s;let b=document.getElementById('secbar');if(!L.length){if(b)b.remove();return}secCss();if(!b){b=document.createElement('div');b.id='secbar';document.body.appendChild(b);['pointerdown','mousedown','touchstart'].forEach(t=>b.addEventListener(t,e=>e.stopPropagation()))}const h=document.getElementById('hood');if(h&&b.parentNode!==h)h.appendChild(b);else if(!h&&b.parentNode!==document.body)document.body.appendChild(b);
 b.innerHTML=L.map((a,i)=>`<button data-i="${i}" class="${a.on&&a.on()?'on':''}">${a.ic} ${a.lb?a.lb():a.n}<small>${a.k=='\\'?'\\':a.k} key</small></button>`).join('');b.querySelectorAll('button').forEach((q,i)=>q.onclick=()=>{try{L[i].run()}catch(e){console.error(e)}q.blur();secBar()})}
function secKey(k){if(!SEC.n)return false;const a=secActs().find(q=>q.k==k);if(!a)return false;try{a.run()}catch(e){console.error(e)}secBar();return true}
addEventListener('keydown',e=>{if(!SEC.n||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.code=='Backquote'?'`':e.code=='Backslash'?'\\':e.code=='Equal'?'=':e.code=='Minus'?'-':'';if(k&&secKey(k)){e.preventDefault();e.stopImmediatePropagation()}},true);
const secSlow=dt=>SEC.slow&&secOn('slowmo')?dt*.3:dt;
// ---------- drawing people ----------
const secRnd=(k,n)=>{let h=2166136261;const s=String(k);for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>13;return(h>>>0)%n};
const SEC_AN=['bear','bunny','cat','frog','pig','duck'],SEC_AC={bear:['#9a6236','#e2b98a'],bunny:['#f3f4f6','#fbcfe8'],cat:['#f59e0b','#fff3d6'],frog:['#4ade80','#dcfce7'],pig:['#f9a8d4','#f472b6'],duck:['#fde047','#fb923c']};
// a big fuzzy animal head (r = its size), looking at you
function secAnimal(g,k,x,y,r){const[a,b]=SEC_AC[k],C=(c,X,Y,R,S)=>{g.fillStyle=c;g.beginPath();g.ellipse(x+X*r,y+Y*r,R*r,(S||R)*r,0,0,7);g.fill()},K='#1b1420';
 if(k=='bear')[-1,1].forEach(s=>{C(K,s*.75,-.72,.4);C(a,s*.75,-.72,.33);C(b,s*.75,-.7,.18)});if(k=='bunny')[-1,1].forEach(s=>{C(K,s*.4,-1.45,.29,.82);C(a,s*.4,-1.45,.23,.76);C(b,s*.4,-1.4,.11,.55)});
 if(k=='cat'||k=='pig')[-1,1].forEach(s=>{g.fillStyle=K;g.beginPath();g.moveTo(x+s*.95*r,y-.3*r);g.lineTo(x+s*.92*r,y-1.32*r);g.lineTo(x+s*.18*r,y-.8*r);g.fill();g.fillStyle=a;g.beginPath();g.moveTo(x+s*.86*r,y-.38*r);g.lineTo(x+s*.84*r,y-1.17*r);g.lineTo(x+s*.27*r,y-.78*r);g.fill()});
 if(k=='frog')[-1,1].forEach(s=>{C(K,s*.52,-.82,.42);C(a,s*.52,-.82,.36);C('#fff',s*.52,-.86,.25);C(K,s*.52,-.84,.13)});
 C(K,0,0,1.07,1);C(a,0,0,1,.93);
 if(k=='duck'){C(K,.02,.33,.66,.27);C(b,.02,.32,.6,.21);g.strokeStyle=K;g.lineWidth=Math.max(1,r*.06);g.beginPath();g.moveTo(x-.55*r,y+.33*r);g.lineTo(x+.6*r,y+.33*r);g.stroke()}else if(k=='pig'){C(b,0,.25,.42,.3);C(K,-.14,.25,.07,.11);C(K,.14,.25,.07,.11)}else if(k=='frog'){g.strokeStyle=K;g.lineWidth=Math.max(1,r*.09);g.beginPath();g.arc(x,y+.05*r,.62*r,.35,Math.PI-.35);g.stroke()}else{C(b,0,.35,.5,.38);C(K,0,.16,.16,.12);g.strokeStyle=K;g.lineWidth=Math.max(1,r*.07);g.beginPath();g.moveTo(x-.2*r,y+.46*r);g.quadraticCurveTo(x,y+.62*r,x+.2*r,y+.46*r);g.stroke()}
 if(k!='frog')[-1,1].forEach(s=>{C(K,s*.38,-.18,.15,.18);C('#fff',s*.38+.05,-.24,.05)})}
// a cartoon car from the side: the ground at (x,y), l pixels long, f = 1 right or -1 left
function secCar(g,x,y,l,f,col,t){g.save();g.translate(x,y);g.scale(f*l/100,l/100);g.lineJoin='round';g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,0,54,8,0,0,7);g.fill();g.translate(0,Math.sin(t*30)*.8);
 g.fillStyle=col;g.strokeStyle='#10131a';g.lineWidth=3;g.beginPath();g.moveTo(-50,-12);g.lineTo(-49,-27);g.lineTo(-30,-31);g.lineTo(-17,-47);g.lineTo(14,-47);g.lineTo(28,-31);g.lineTo(47,-27);g.lineTo(51,-12);g.closePath();g.fill();g.stroke();
 g.fillStyle='#bfe3ff';g.beginPath();g.moveTo(-24,-31);g.lineTo(-14,-43);g.lineTo(-2,-43);g.lineTo(-2,-31);g.fill();g.beginPath();g.moveTo(2,-31);g.lineTo(2,-43);g.lineTo(12,-43);g.lineTo(23,-31);g.fill();g.fillStyle='#fff7c2';g.fillRect(44,-25,6,6);g.fillStyle='#ef4444';g.fillRect(-50,-25,5,6);
 [-29,29].forEach(w=>{g.fillStyle='#14161c';g.beginPath();g.arc(w,-9,11,0,7);g.fill();g.strokeStyle='#cbd5e1';g.lineWidth=3;g.beginPath();for(let i=0;i<3;i++){const a=t*14+i*2.1;g.moveTo(w-Math.cos(a)*6,-9-Math.sin(a)*6);g.lineTo(w+Math.cos(a)*6,-9+Math.sin(a)*6)}g.stroke()});g.restore()}
function secFlame(g,x,y,h,t){const L=(k,w,c,n)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-w,y+h*.02);for(let i=0;i<=n*2;i++){const u=i/(n*2),q=1-Math.abs(u-.5)*1.3,f=.72+.28*Math.sin(t*13+i*2.4+k);g.lineTo(x-w+2*w*u+Math.sin(t*9+i)*w*.1,y-(i%2?h*k*q*f:h*k*q*.42))}g.lineTo(x+w,y+h*.02);g.quadraticCurveTo(x,y+h*.1,x-w,y+h*.02);g.fill()};g.save();g.globalAlpha*=.92;L(1.4,h*.42,'#dc2626',4);L(1.15,h*.33,'#f97316',4);L(.8,h*.22,'#fde047',3);g.restore()}
// a person that some other code draws with fn(): foot = their feet on the screen, H = how tall they are in pixels.
// hd() gives the middle and size of the head just drawn. o: s size, sx squeeze sideways, up lifted by this many pixels, rot turned by, fire, car {c,f}, big head, an (animal head), glow
function secBody(g,foot,H,o,fn){const[x,y]=foot,t=SEC.t;if(!(H>2)||!isFinite(H))return fn();let r;
 if(o.glow){g.save();g.globalCompositeOperation='lighter';const q=g.createRadialGradient(x,y-H*.5,0,x,y-H*.5,H*.8);q.addColorStop(0,o.glow+'88');q.addColorStop(.5,o.glow+'33');q.addColorStop(1,o.glow+'00');g.fillStyle=q;g.fillRect(x-H,y-H*1.4,H*2,H*1.8);g.restore()}
 g.save();if(o.up>.5){g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x,y,H*.24,H*.08,0,0,7);g.fill();g.translate(0,-o.up)}
 if(o.rot){g.translate(x,y-H*.5);g.rotate(o.rot);g.translate(-x,-y+H*.5)}if((o.s&&o.s!=1)||o.sx!=null){g.translate(x,y);g.scale((o.s||1)*(o.sx==null?1:o.sx),o.s||1);g.translate(-x,-y)}
 if(o.fire)secFlame(g,x,y,H*1.15,t+x*.01);
 try{if(o.car)secCar(g,x,y,H*1.5,o.car.f,o.car.c,t);else{r=fn();const q=o.hd&&o.hd(),hx=q?q[0]:x,hy=q?q[1]:y-H*.875,hr=q?q[2]:H*.12,ny=hy+hr,k=o.big?2.15+Math.sin(t*7+x*.02)*.08:1;
  if(o.an)secAnimal(g,o.an,hx,ny-hr*1.1*k,hr*1.45*k);
  else if(o.big){g.save();g.translate(hx,ny);g.scale(k,k);g.translate(-hx,-ny);g.beginPath();g.rect(hx-hr*1.35,hy-hr*1.5,hr*2.7,hr*2.5);g.clip();fn();g.restore()}}}finally{g.restore()}
 return r}
// ---------- the ball ----------
const secBallK=()=>secOn('chicken')?'chicken':secOn('beach')?'beach':'';
function secBall(g,x,y,r,k){const t=SEC.t;g.save();g.translate(x,y);
 if(k=='beach'){g.rotate(t*2.2);['#ef4444','#ffffff','#3b82f6','#ffffff','#facc15','#ffffff'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,0);g.arc(0,0,r,i*1.0472,(i+1)*1.0472+.02);g.fill()});g.strokeStyle='#0f172a';g.lineWidth=Math.max(1,r*.09);g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,0,r*.2,0,7);g.fill()}
 else{const f=Math.sin(t*22),E=(c,X,Y,A,B,q)=>{g.fillStyle=c;g.beginPath();g.ellipse(X*r,Y*r,A*r,B*r,q||0,0,7);g.fill()},K='#2b1a10';g.rotate(Math.sin(t*9)*.16);g.strokeStyle='#f59e0b';g.lineWidth=Math.max(1,r*.12);g.beginPath();[-.2,.2].forEach(q=>{g.moveTo(q*r,.7*r);g.lineTo((q+f*.18)*r,1.25*r);g.lineTo((q+f*.18+.25)*r,1.25*r)});g.stroke();
  E(K,0,.05,1.08,.86);E('#ffffff',0,.05,1,.78);E('#ffffff',-.95,-.35,.4,.3,.7);E('#ef4444',.72,-1.12,.16,.22);E('#ef4444',.92,-1.05,.14,.2);E(K,.78,-.6,.5,.52);E('#ffffff',.78,-.6,.43,.45);E('#f59e0b',1.32,-.52,.24,.13,.1);E('#ef4444',1.13,-.25,.11,.2);E(K,.9,-.7,.09,.1);E(K,-.15,.02+f*.15,.58,.34+f*.12,-.5+f*.5);E('#e5e7eb',-.15,.02+f*.15,.51,.28+f*.12,-.5+f*.5)}g.restore()}
// a rubber arm from a to b
function secArm(g,a,b,w,c,skin){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+Math.sin(SEC.t*16)*w*3];g.save();g.lineCap='round';g.strokeStyle='#10131a';g.lineWidth=w+3;g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(m[0],m[1],b[0],b[1]);g.stroke();g.strokeStyle=c;g.lineWidth=w;g.stroke();g.fillStyle=skin||'#e0ac85';g.strokeStyle='#10131a';g.lineWidth=2;g.beginPath();g.arc(b[0],b[1],w*1.25,0,7);g.fill();g.stroke();g.restore()}
// ---------- effects over the game. SECA (each game's file) says how: {g, ctx(), w(), h(), P(x,y,z) to the screen, u pixels a yard-ish} ----------
function secBoom(x,y,z){SEC.fx.push({x,y,z:z||0,t:0,w:['BOOM!','KABLOOEY!','KA-POW!','BLAMMO!'][Math.random()*4|0],q:[...Array(18)].map(()=>[Math.random()*6.28,.5+Math.random(),Math.random()])});secBoomS()}
function secConf(){if(SEC.conf.length>400)return;const w=SECA.w(),h=SECA.h();for(let i=0;i<130;i++)SEC.conf.push({x:Math.random()*w,y:-Math.random()*h*.5,vx:(Math.random()-.5)*60,vy:90+Math.random()*140,a:Math.random()*6,va:(Math.random()-.5)*12,c:['#ef4444','#f59e0b','#facc15','#22c55e','#38bdf8','#a855f7','#ec4899'][i%7],s:4+Math.random()*5,t:0})}
function secTrailAdd(x,y,z){const L=SEC.trail,q=L[L.length-1];if(q&&Math.hypot(q[0]-x,q[1]-y,q[2]-z)>SECA.jump)L.length=0;L.push([x,y,z]);if(L.length>34)L.shift()}
function secFx(g,dt){const w=SECA.w(),h=SECA.h(),t=SEC.t;
 if(secOn('rainbow')&&SEC.trail.length>2){const L=SEC.trail.map(p=>SECA.P(p[0],p[1],p[2])),b=SECA.band();g.save();g.lineCap=g.lineJoin='round';['#ef4444','#fb923c','#fde047','#4ade80','#38bdf8','#6366f1','#c084fc'].forEach((c,i)=>{g.strokeStyle=c;g.lineWidth=b;for(let j=1;j<L.length;j++){g.globalAlpha=.9*j/L.length;g.beginPath();g.moveTo(L[j-1][0],L[j-1][1]+(i-3)*b*.9);g.lineTo(L[j][0],L[j][1]+(i-3)*b*.9);g.stroke()}});g.restore()}
 SEC.fx=SEC.fx.filter(f=>(f.t+=dt)<1.1);SEC.fx.forEach(f=>{const p=SECA.P(f.x,f.y,f.z),u=f.t/1.1,R=Math.min(w,h)*.2*Math.min(1,f.t*6)*(1+u*.3);g.save();g.translate(p[0],p[1]);g.globalAlpha=Math.min(1,(1-u)*2.4);f.q.forEach(q=>{g.fillStyle=q[2]<.4?'#4b5563':q[2]<.7?'#fb923c':'#fde047';g.beginPath();g.arc(Math.cos(q[0])*R*q[1]*(.5+u),Math.sin(q[0])*R*q[1]*(.45+u*.8),R*.22*(1-u*.6),0,7);g.fill()});
  const star=(r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<22;i++){const a=i/22*6.283,q=r*(i%2?.62:1);g.lineTo(Math.cos(a)*q,Math.sin(a)*q*.8)}g.fill()};star(R,'#dc2626');star(R*.82,'#fb923c');star(R*.62,'#fef08a');g.font=`900 ${Math.round(R*.42)}px Impact,"Arial Black",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.rotate(-.12);g.lineWidth=R*.08;g.lineJoin='round';g.strokeStyle='#111';g.strokeText(f.w,0,0);g.fillStyle='#fff';g.fillText(f.w,0,0);g.restore()});
 if(SEC.conf.length){SEC.conf.forEach(c=>{c.t+=dt;c.x+=(c.vx+Math.sin(c.t*4+c.a)*40)*dt;c.y+=c.vy*dt;c.a+=c.va*dt;g.save();g.translate(c.x,c.y);g.rotate(c.a);g.fillStyle=c.c;g.fillRect(-c.s/2,-c.s*.3,c.s,c.s*.6*Math.abs(Math.cos(c.a*1.7))+1);g.restore()});SEC.conf=SEC.conf.filter(c=>c.y<h+10)}
 if(secOn('disco')){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<6;i++){const a=Math.sin(t*(.9+i*.13)+i*1.9)*.62,x=w*(i+.5)/6,c=`hsla(${(t*70+i*60)%360|0},100%,60%,`,l=h*1.25,q=g.createLinearGradient(x,0,x+Math.sin(a)*l,l);q.addColorStop(0,c+'.42)');q.addColorStop(1,c+'0)');g.fillStyle=q;g.beginPath();g.moveTo(x-4,-6);g.lineTo(x+4,-6);g.lineTo(x+Math.sin(a+.12)*l,l);g.lineTo(x+Math.sin(a-.12)*l,l);g.fill()}
  for(let i=0;i<40;i++){const a=i*2.4+t*.5,r=(i%8+1)*w*.075;g.fillStyle=`hsla(${i*37%360},100%,75%,.5)`;g.fillRect(w/2+Math.cos(a)*r,h*.5+Math.sin(a)*r*.5,4,4)}g.restore();
  const R=Math.min(w,h)*.045,bx=w/2,by=R*2.1;g.save();g.strokeStyle='#cbd5e1';g.lineWidth=2;g.beginPath();g.moveTo(bx,0);g.lineTo(bx,by);g.stroke();g.beginPath();g.arc(bx,by,R,0,7);g.clip();for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){g.fillStyle=`hsl(${(i*31+j*57+Math.floor(t*6)*43+720)%360},45%,${55+((i*7+j*13+Math.floor(t*8))%4+4)%4*11}%)`;g.fillRect(bx+i*R/5+.5,by+j*R/5+.5,R/5-1,R/5-1)}g.restore()}
 const wx=secOn('weather')?SEC.wx:'';if(wx)secWx(g,w,h,wx,dt);
 if(SEC.slow&&secOn('slowmo')){g.fillStyle='rgba(80,120,255,.1)';g.fillRect(0,0,w,h)}
 if(secOn('oldfilm'))secFilm(g,w,h)}
const SEC_WX=['','snow','fog','monsoon'],SEC_WXN={'':'Clear',snow:'Snow',fog:'Fog',monsoon:'Monsoon'};
function secWx(g,w,h,k,dt){const t=SEC.t;if(!SEC.wp)SEC.wp=[...Array(260)].map(()=>[Math.random(),Math.random(),.4+Math.random()*.6]);g.save();
 if(k=='snow'){g.fillStyle='rgba(235,243,255,.16)';g.fillRect(0,0,w,h);g.fillStyle='#fff';SEC.wp.forEach((p,i)=>{const y=(p[1]+t*.11*p[2])%1,x=(p[0]+Math.sin(t*.7+i)*.02+t*.02)%1;g.globalAlpha=.9;g.beginPath();g.arc(x*w,y*h,1+p[2]*2,0,7);g.fill()})}
 else if(k=='monsoon'){g.fillStyle='rgba(8,18,44,.42)';g.fillRect(0,0,w,h);if(Math.sin(t*1.7)*Math.sin(t*4.1)>.93){g.fillStyle='rgba(235,240,255,.35)';g.fillRect(0,0,w,h)}g.strokeStyle='rgba(190,215,255,.6)';g.lineWidth=1.4;g.beginPath();SEC.wp.forEach(p=>{const y=(p[1]+t*1.9*p[2])%1.1-.05,x=(p[0]-t*.5*p[2]+100)%1;g.moveTo(x*w,y*h);g.lineTo(x*w-9*p[2],y*h+24*p[2])});g.stroke()}
 else{g.fillStyle='rgba(214,222,230,.45)';g.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=((i*.137+t*.012*(1+i%3))%1.4-.2)*w,y=(.15+i%5*.19)*h,r=w*.26,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(226,232,238,.6)');q.addColorStop(1,'rgba(226,232,238,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}}g.restore()}
// ---------- the clock behind it all ----------
SEC.tick=[];(function f(now){requestAnimationFrame(f);const dt=Math.min(.1,SEC.last?(now-SEC.last)/1000:0);SEC.last=now;if(!SEC.n){if(SEC_BS!='')secBar();return}SEC.t+=dt;try{SEC.tick.forEach(q=>q(dt));if(secOn('disco')&&SECA.live())secMusic();if((SEC.bt=(SEC.bt||0)-dt)<=0){SEC.bt=.12;secBar()}}catch(e){if(!SEC.err)console.error(SEC.err=e)}})(0);
secAct({id:'slowmo',ic:'🐌',n:'Slow-mo',k:'`',show:()=>SECA.live(),on:()=>SEC.slow,run(){SEC.slow=SEC.slow?0:1}});SEC.hook.slowmo=v=>{if(!v)SEC.slow=0};
secLoad();if(SEC.n)secLooks();
