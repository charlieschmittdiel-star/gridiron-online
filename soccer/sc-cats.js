'use strict';
// Loaded last, just before the lock file (it wraps featUI, featAll and shell).
// ---------- the Game features page, sorted into categories ----------
{const add=[['Help','catpage','Switch categories','Sort this page into categories you can pick from. Off: one long list.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
// [id, button name, switch keys]. A switch not listed here falls back by its old group, so none can go missing.
const FCATS=[["att","Shooting & passing","meter fcshot fcpass fcpower fin2 moves touch1 recv2 onetwo callrun"],
 ["move","Movement & dribbling","sprint sprdrb drib2 fatigue flow2 hot mom"],
 ["def","Defense & CPU","autoSw press jockey gkrush def3 ai2 half late"],
 ["rules","Rules & realism","fouls offside rules2 inj2 realism"],
 ["book","Tactics & coaching","tact coach fdes"],
 ["cam","Cameras & replay","cam2 replay hl"],
 ["look","Graphics & screen","labels radar model2 faces celeb side2 stad2 night ballfx tired logos phone fchud hud3"],
 ["tv","Sound & TV","crowd sound sound2 voice intro lower pbp postgame shotc adv lobby2"],
 ["office","Club & manager","dev inj morale neg staff camp plan fin board offers treq"],
 ["league","League & story","news cup pers riv story ach potm power tstats results hof recap kits div2"],
 ["career","Career","xf pressc events"],
 ["ctl","Controls","pad touch p2 arrows"],
 ["menu","Menus, saves & help","catpage tips keyhint slots undo autobk tut2 navg modelock exitbtn"]];
const FCOF={"On the pitch": "rules", "Match feel": "move", "FC-style play": "att", "Presentation": "look", "Franchise": "league", "Tactics": "book", "Controls": "ctl", "Help": "menu", "Career": "career"};
function fcCat(key){const c=FCATS.find(c=>c[2].split(' ').includes(key));if(c)return c[0];const f=HFEATS.find(f=>f[1]==key);return f&&FCOF[f[0]]||'menu'}
function fcPick(id){OPT.fcat=id;optSave();featUI()}
function fcKey(l){const x=/OPT\['(\w+)'\]/.exec((l.querySelector('input')||{getAttribute:()=>''}).getAttribute('onchange')||'');return x?x[1]:''}
function fcBuild(){const main=document.querySelector('.main');if(!main)return;const rows=[...main.querySelectorAll('label.ft')];if(!rows.length)return;
 const old=[...new Set(rows.map(l=>l.parentElement))],by={};rows.forEach(l=>{const c=fcCat(fcKey(l));(by[c]=by[c]||[]).push(l)});
 const used=FCATS.filter(c=>by[c[0]]);let cur=OPT.fcat||used[0][0];if(cur!='all'&&!by[cur])cur=used[0][0];
 const bar=document.createElement('div');bar.className='fcbar';
 bar.innerHTML=used.map(([id,n])=>`<button data-cat="${id}" class="${cur==id?'on':''}" onclick="fcPick('${id}')">${n}</button>`).join('')+`<button data-cat="all" class="${cur=='all'?'on':''}" onclick="fcPick('all')">Show all</button>`;
 old[0].before(bar);used.forEach(([id,n])=>{const d=document.createElement('div');d.className='card fcsec';d.dataset.cat=id;d.hidden=cur!='all'&&cur!=id;d.innerHTML=`<h3>${n}</h3>`;by[id].forEach(l=>d.appendChild(l));old[0].before(d)});
 old.forEach(c=>c.remove())}
{const _fu=featUI;featUI=function(...a){const same=document.querySelector('.fcbar'),y=same?window.scrollY:0,was=same?same.querySelector('.on').dataset.cat:null;
 const r=_fu.apply(this,a);try{if(feat('catpage'))fcBuild();if(y&&was===OPT.fcat)window.scrollTo(0,y)}catch(e){console.error(e)}return r}}
// "All off" leaves the categories as you had them
{const _fa=featAll;featAll=function(v){const keep=OPT.catpage;_fa(v);OPT.catpage=keep;optSave();featUI()}}
document.addEventListener('change',e=>{const l=e.target.closest&&e.target.closest('label.ft');if(l&&fcKey(l)=='catpage')featUI()});
{const css=document.createElement('style');css.textContent='.fcbar{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.fcbar button.on{background:#4ade80;color:#0b1020}.fcsec[hidden]{display:none}';document.head.appendChild(css)}
// ---------- sidebar: stay where you scrolled it, and always light the right tab ----------
let SIDEY=0;
{const _sh=shell;shell=function(...a){const s0=document.querySelector('.side');if(s0)SIDEY=s0.scrollTop;const r=_sh.apply(this,a);
 try{const s=document.querySelector('.side');if(s){if(PAGE=='off'){const h=s.querySelector('.ni.hot');if(h){s.querySelectorAll('.ni.on').forEach(x=>x.classList.remove('on'));h.classList.add('on')}}
  s.scrollTop=SIDEY;const on=s.querySelector('.ni.on');if(on){const a=on.getBoundingClientRect(),c=s.getBoundingClientRect();if(a.top<c.top)s.scrollTop-=c.top-a.top+8;else if(a.bottom>c.bottom)s.scrollTop+=a.bottom-c.bottom+8}SIDEY=s.scrollTop}}catch(e){console.error(e)}return r}}
// Career "Team" tab: show your team as its own page (it used to pop up over Home with Home still lit)
{const _tu=teamUI;teamUI=function(t){_tu(t);if(!(CAREER()&&t===0))return;const box=document.querySelector('#modal .mbox');if(!box)return;
 const x=box.querySelector('.mclose');if(x)x.remove();const h=box.innerHTML;closeModal();PAGE='roster';shell(`<div class="card">${h}</div>`)}}
// the Contracts screen at the end of a season lights its own button
{const _rn=renewUI;renewUI=function(...a){PAGE='off';return _rn.apply(this,a)}}
