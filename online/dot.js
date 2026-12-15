'use strict';
// The connection test (online/dot.html): every player is a dot on a field.
// HOST: runs the dots at a fixed 60 steps a second (like the real game will) and sends a snapshot 20 times a second.
// GUEST: sends which way it wants to go, and draws the snapshots, smoothed (drawn a little in the past and glided
// between updates). The connection itself is net.js.
const $=id=>document.getElementById(id),cv=$('cv'),X=cv.getContext('2d'),FW=960,FH=480;
const SPEED=240,STEP=1/60,SNAP_MS=50,ROSTER_MS=1000,DELAY=100,R=12;
const COLORS=['#f5c542','#4fc3f7','#ef5350','#b388ff'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// players (host only): id -> {x,y,ix,iy,name,c}.  snaps (guest only): [{time,recv,p:Map(id -> {x,y})}]
const DOT={players:new Map(),snaps:[],off:null,me:null,roster:[],drawn:new Map(),sentIn:'',inT:0,lastSnap:0,lastRoster:0,rate:0,rateN:0,rateT:0};

// ---------- input: keys, or hold a finger/mouse on the field ----------
const keys={};let pointer=null;
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;keys[e.key.toLowerCase()]=1;if(e.key.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;pointer=null});
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*FW/r.width,(e.clientY-r.top)*FH/r.height]};
cv.addEventListener('pointerdown',e=>{pointer=pt(e);cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(pointer)pointer=pt(e)});
cv.addEventListener('pointerup',()=>{pointer=null});cv.addEventListener('pointercancel',()=>{pointer=null});
function readInput(){
 let x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),y=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if(!x&&!y&&pointer){const me=DOT.drawn.get(DOT.me);if(me){x=pointer[0]-me.x;y=pointer[1]-me.y;if(Math.hypot(x,y)<8)x=y=0}}
 const m=Math.hypot(x,y);return m?[Math.round(x/m*100)/100,Math.round(y/m*100)/100]:[0,0]}

// ---------- host: the real game ----------
function addPlayer(id,name){
 const used=new Set([...DOT.players.values()].map(p=>p.c));
 DOT.players.set(id,{x:150+Math.random()*660,y:100+Math.random()*280,ix:0,iy:0,name,c:COLORS.find(c=>!used.has(c))||'#fff'});sendRoster()}
function hostStep(dt){DOT.players.forEach(p=>{p.x=clamp(p.x+p.ix*SPEED*dt,R,FW-R);p.y=clamp(p.y+p.iy*SPEED*dt,R,FH-R)})}
function sendSnap(){netSend({t:'snap',time:performance.now(),p:[...DOT.players].map(([id,p])=>[id,Math.round(p.x*10)/10,Math.round(p.y*10)/10])})}
function sendRoster(){DOT.roster=[...DOT.players].map(([id,p])=>[id,p.name,p.c,id=='h'?null:Math.round(netRtt(id)||0)]);netSend({t:'roster',list:DOT.roster});showWho()}
const hostCb={
 onStatus:status,
 onJoined(){DOT.me='h';DOT.players.clear();addPlayer('h',myName());inRoom(true)},
 onJoin(id,name){addPlayer(id,name)},
 onLeave(id){DOT.players.delete(id);sendRoster()},
 onMsg(m,id){
  const p=DOT.players.get(id);if(!p||m.t!='in')return;
  // never trust what a guest sends: only accept a direction, at most full speed
  let x=+m.x||0,y=+m.y||0;const n=Math.hypot(x,y);if(n>1){x/=n;y/=n}p.ix=x;p.iy=y}};

// ---------- guest: send input, draw what the host sends ----------
const guestCb={
 onStatus:status,
 onJoined(id){DOT.me=id;DOT.snaps=[];DOT.off=null;inRoom(true)},
 onLeave(){inRoom(false)},
 onMsg(m){
  if(m.t=='roster'){DOT.roster=m.list;showWho();return}
  if(m.t!='snap')return;
  const now=performance.now(),p=new Map(m.p.map(([id,x,y])=>[id,{x,y}]));
  DOT.snaps.push({time:m.time,recv:now,p});if(DOT.snaps.length>40)DOT.snaps.shift();
  // how far the host's clock is from ours (plus the trip). The smallest value seen is the best guess; drift slowly.
  const off=now-m.time;DOT.off=DOT.off==null||off<DOT.off?off:DOT.off+(off-DOT.off)*.01;
  DOT.rateN++}};
function guestPositions(now){
 const S=DOT.snaps;if(!S.length)return new Map();
 if(!$('smooth').checked)return S[S.length-1].p;
 const rt=now-DOT.off-DELAY;  // the moment on the host's clock we show: a tenth of a second in the past
 for(let i=S.length-1;i>=0;i--){
  if(S[i].time>rt)continue;
  const a=S[i],b=S[i+1];if(!b)return a.p;  // nothing newer yet: hold the newest
  const k=(rt-a.time)/(b.time-a.time),out=new Map();
  b.p.forEach((q,id)=>{const o=a.p.get(id);out.set(id,o?{x:o.x+(q.x-o.x)*k,y:o.y+(q.y-o.y)*k}:q)});return out}
 return S[0].p}

// ---------- the loop ----------
let last=performance.now(),acc=0;
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;const inp=readInput();
 if(NET.role=='host'&&NET.code){
  const me=DOT.players.get('h');if(me){me.ix=inp[0];me.iy=inp[1]}
  acc+=dt;let n=0;while(acc>=STEP&&n<8){hostStep(STEP);acc-=STEP;n++}
  if(now-DOT.lastSnap>=SNAP_MS){DOT.lastSnap=Math.max(DOT.lastSnap+SNAP_MS,now-SNAP_MS);sendSnap()}  // keeps a steady 20 a second
  if(now-DOT.lastRoster>=ROSTER_MS){DOT.lastRoster=now;sendRoster()}
  DOT.drawn=new Map([...DOT.players].map(([id,p])=>[id,{x:p.x,y:p.y}]));
 }else if(NET.role=='guest'&&NET.myId){
  const s=inp.join(',');if(s!=DOT.sentIn||now-DOT.inT>250){DOT.sentIn=s;DOT.inT=now;netSend({t:'in',x:inp[0],y:inp[1]})}
  DOT.drawn=guestPositions(now);
 }else DOT.drawn=new Map();
 if(now-DOT.rateT>=1000){DOT.rate=DOT.rateN;DOT.rateN=0;DOT.rateT=now}
 draw();info();requestAnimationFrame(frame)}

// ---------- drawing ----------
function draw(){
 X.fillStyle='#2e6b3b';X.fillRect(0,0,FW,FH);
 X.fillStyle='#24572f';X.fillRect(0,0,80,FH);X.fillRect(FW-80,0,80,FH);  // end zones
 X.strokeStyle='rgba(255,255,255,.35)';X.lineWidth=2;
 for(let i=0;i<=10;i++){const x=80+i*80;X.beginPath();X.moveTo(x,0);X.lineTo(x,FH);X.stroke()}
 X.fillStyle='rgba(255,255,255,.28)';X.font='bold 22px system-ui';X.textAlign='center';
 [10,20,30,40,50,40,30,20,10].forEach((n,i)=>X.fillText(n,160+i*80,FH-16));
 const names=new Map(DOT.roster.map(r=>[r[0],r]));
 DOT.drawn.forEach((p,id)=>{
  const r=names.get(id),c=r?r[2]:'#fff';
  X.beginPath();X.arc(p.x,p.y,R,0,7);X.fillStyle=c;X.fill();
  if(id==DOT.me){X.lineWidth=3;X.strokeStyle='#fff';X.stroke()}
  X.fillStyle='#fff';X.font='600 13px system-ui';X.fillText((r?r[1]:id)+(id==DOT.me?' (you)':''),p.x,p.y-R-6)});
 if(!NET.role){X.fillStyle='rgba(255,255,255,.8)';X.font='600 20px system-ui';X.fillText('Host a room, or join one with a code',FW/2,FH/2)}}
function info(){
 const el=$('info');
 if(NET.role=='host'&&NET.code)el.textContent=`You are the host. ${DOT.players.size} in the room. Game runs 60 steps a second, sends 20 updates a second.`;
 else if(NET.role=='guest'&&NET.myId){const r=NET.rtt;el.textContent=`Ping ${r==null?'...':Math.round(r)+' ms'} · ${DOT.rate} updates a second · ${$('smooth').checked?'others drawn '+DELAY+' ms in the past (smoothing)':'raw updates, no smoothing'}${NET.lag?' · pretend lag +'+NET.lag+' ms':''}`}
 else el.textContent=''}

// ---------- lobby UI ----------
function status(t,k){const s=$('status');s.textContent=t;s.className=k||''}
function myName(){return($('name').value.trim()||'Player').slice(0,16)}
function inRoom(on){
 $('lobby').style.display=on?'none':'';$('room').style.display=on?'flex':'none';
 if(on)$('code').textContent=NET.code||'----';else{DOT.roster=[];DOT.players.clear();DOT.snaps=[];showWho()}}
function showWho(){$('who').innerHTML='';DOT.roster.forEach(([id,name,c,rtt])=>{const s=document.createElement('span');s.style.borderLeft='6px solid '+c;
 s.textContent=name+(id=='h'?' · host':rtt?` · ${rtt} ms`:'');$('who').appendChild(s)})}
$('name').value=(()=>{try{return localStorage.getItem('goName')||''}catch(e){return''}})();
$('name').onchange=()=>{try{localStorage.setItem('goName',$('name').value.trim())}catch(e){}};
$('hostB').onclick=()=>netHost(hostCb,myName());
$('joinB').onclick=()=>netJoin($('joinC').value,guestCb,myName());
$('joinC').onkeydown=e=>{if(e.key=='Enter')$('joinB').click()};
$('leaveB').onclick=()=>{netLeave();inRoom(false);status('You left the room.')};
$('lag').onchange=()=>{NET.lag=+$('lag').value};
{const j=new URLSearchParams(location.search).get('join');if(j)$('joinC').value=j.toUpperCase().slice(0,4)}  // invite links: dot.html?join=CODE
requestAnimationFrame(frame);
