'use strict';
// The Neighborhood for Hardwood Lab (basketball) and Pitch Lab (soccer).
// The football game's Neighborhood files (hood.js, cars.js, wreck.js, street.js, smini.js and the newer ones) run in
// this page as they are. The basketball or soccer game opens this page in a frame on top of itself (../townlink.js),
// sends your career (money, fame, your player, your Neighborhood save) and gets every change back. This file stands
// in for the parts of the football game those files use: the save (R), fame, the feature switches, your player and
// team, and "go back to the career page". It runs first; t-port.js runs last and does the sport-specific parts.
const TOWN={sport:new URLSearchParams(location.search).get('sport')||'hoops',st:null,news:[],xp:0,on:0};
let HD_CUR='$';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd=Math.random;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B=(fn,txt,cls)=>`<button ${cls?`class="${cls}"`:''} onclick="${fn}">${txt}</button>`;
function card(title,body,cls){return`<section class="cardx ${cls||''}"><h4>${title}</h4>${body}</section>`}
function modal(h){const m=$('modal');if(!m)return;m.innerHTML=`<div class="mbox" style="background:#18291f;color:#fff;padding:16px;border-radius:10px;max-width:520px;margin:12vh auto">${h}<div>${B("$('modal').hidden=true",'Close')}</div></div>`;m.hidden=false}
const hsh=n=>{let h=(n*2654435761)>>>0;h^=h>>>15;return h};
// ---------- the football game's pieces the Neighborhood files use ----------
const FEATS=[],NAVC=[],VW={page:''},keys={},PSL={},PERKS=[];
let DSN={},R=null,G=null,P=null;
const feat=k=>!(TOWN.st&&TOWN.st.feat&&TOWN.st.feat[k]===0);
const DS2=()=>true;
const CAR=()=>!!(R&&R.me);
const meRow=()=>R&&R.pl&&R.pl[0];
const myPos=()=>(R&&R.pos)||'';
function careerMe(){return null}
function slen(){return(R&&R.slen)||30}
function teamCol(i){return(R&&R.col)||['#2563eb','#1e3a8a','#ffffff']}
function IQ(){return(R&&R.iq)||.7}
const fame=()=>clamp(Math.round((R&&R.fans)||0),0,100);
function fameAdd(v){R.fans=clamp((R.fans||0)+v,0,100)}
const FAMEN=f=>f>=80?'Superstar':f>=60?'Star':f>=40?'Rising star':f>=20?'Local favorite':'Unknown';
const M$=v=>{const a=Math.abs(+v||0),s=v<0?'-':'';return a>=1?`${s}${HD_CUR}${(Math.round(a*100)/100).toFixed(a<10?2:1)}M`:`${s}${HD_CUR}${Math.round(a*1000)}K`};
function LF(){return R.life}
function trS(){return R.trn}
function addNews(t){TOWN.news.push(String(t))}
// things the football files wrap; in this page they are never called by a game
function setup(){}function startGame(){}function fs(p,s){return 60}function careerXP(){}function perkBuy(){}function mkOffer(){return null}function shellHTML(h){return h}
// ---------- talking to the game behind this page ----------
function townSend(t,extra){if(!R)return;try{if(typeof townPre=='function')townPre()}catch(e){console.error(e)}
 const m=Object.assign({town:1,t,money:R.money,fame:R.fans,hood:JSON.parse(JSON.stringify(R.hood||{})),xp:R.xp||0,sess:(R.trn&&R.trn.e)||0,perk:Object.assign({},R.life.perk),news:TOWN.news.splice(0)},extra||{});
 R.xp=0;if(R.trn)R.trn.e=0;try{parent.postMessage(m,'*')}catch(e){console.error(e)}}
function save(){townSend('save')}
function careerHub(){townSend('close',{to:'home'})}
function lifeUI(){townSend('close',{to:'life'})}
addEventListener('message',e=>{const m=e.data;if(!m||!m.town||m.t!='init'||TOWN.on)return;TOWN.on=1;TOWN.st=m;try{townInit(m)}catch(x){console.error(x);document.body.innerHTML=`<p style="color:#fff;padding:20px;font:16px sans-serif">The Neighborhood could not open: ${esc(x&&x.message||x)}</p>`}});
