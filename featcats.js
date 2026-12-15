'use strict';
// Game features page sorted into categories, and a sidebar that keeps the lit tab in view.
// Loaded after the other feature files (it wraps featUI and shellHTML).
{const add=[['Help','catpage','Switch categories','Sort this page into categories you can pick from. Off: one long list.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
// [id, button name, switch keys]. A switch not listed here falls back by its old group, so none can go missing.
const FCATS=[
 ['pass','Passing & catching','throwT dive hot jumpb acc2 catch2 tip2 tipint pocket2 qbeyes qbhead drop2 look2 scrd miss2 cone2 route2'],
 ['run','Running & blocking','slide fumble accel stiff secure truck2 blk2 oline2'],
 ['def','Defense','tackle2 divetk cover2 zhunt dshow disg2 bluff rtdef'],
 ['rules','Rules & realism','pen pen2 celpen inj weather fatigue mom half nfl ds2 rtclock'],
 ['kick','Kicking & special teams','kick fakes ko2 kfly kofc stplays stbook stret stcoach stdes'],
 ['book','Playbook & coaching','form plays2 tags ed2 trick2 plays3 coach2'],
 ['cpu','Smarter CPU','cpuadj cpu2m cputrick'],
 ['cam','Cameras & replay','pcam3 pcam1 pcfov pcthrow pchead pctilt pctrans fgcam cam2 replay rpc slowmo'],
 ['look','Graphics & animation','celeb unif names night stadium stad2 faces model2 photos run2 cel2 side2 pre2 lw2 dirt crowd2 fieldv field3 ballfx wx2 catchanim tkanim thanim ctanim tired'],
 ['tv','Sound & TV','sound sound2 noise voice pbp lower hl intro postgame gstats drivec pcard'],
 ['office','Front office','fin morale owner offers neg fa1 scoutp camp plan dev2 dnd'],
 ['league','League & story','riv pers story ach news2 recap potw uni2'],
 ['career','Career',''],
 ['menu','Menus, saves & help','catpage tut keyhint undo autobk tut2 lobby2 glob2 fastsave slots modelock soccer hoops'],
 ['ctl','Controls & display','p2']];
const FCOF={'On the field':'rules','Presentation':'look','Franchise':'league','Career':'career','Smarter CPU':'cpu','Playbook':'book','Help':'menu'};
function fcCat(key){const c=FCATS.find(c=>c[2].split(' ').includes(key));if(c)return c[0];const f=FEATS.find(f=>f[1]==key);return f&&FCOF[f[0]]||'menu'}
function fcPick(id){OPT.fcat=id;optSave();featUI()}
function fcBuild(){const m=$('modal'),h1=m.querySelector('h1');if(!h1)return;const root=h1.parentElement,kids=[...root.children];
 const sec={};FCATS.forEach(([id,n])=>{const d=document.createElement('div');d.className='fcsec';d.dataset.cat=id;d.innerHTML=`<h3>${n}</h3><div class="feats"></div>`;sec[id]=d});
 const first=kids.findIndex(e=>e.tagName=='H3'),ctlAt=kids.findIndex(e=>e.tagName=='H3'&&e.textContent=='Controls');if(first<0||ctlAt<0)return;
 const cards=kids.slice(0,first).filter(e=>e.classList.contains('cardx')),tips=kids[ctlAt-1];
 kids.slice(first,ctlAt).forEach(el=>{if(el.classList.contains('feats'))[...el.children].forEach(row=>{const x=/optT\('(\w+)'\)/.exec((row.querySelector('button.tg')||{getAttribute:()=>''}).getAttribute('onclick')||'');sec[fcCat(x?x[1]:'')].lastElementChild.appendChild(row)});if(el!==tips)el.remove()});
 // settings that are not switches (controls, speed, text size, card position, install) go under Controls & display
 cards.forEach(c=>sec.ctl.appendChild(c));kids.slice(ctlAt).forEach(e=>sec.ctl.appendChild(e));
 if(tips&&tips.classList.contains('btns'))sec.menu.appendChild(tips);
 const used=FCATS.filter(([id])=>sec[id].querySelector('.feat'));let cur=OPT.fcat||used[0][0];if(cur!='all'&&!used.some(c=>c[0]==cur))cur=used[0][0];
 const bar=document.createElement('div');bar.className='fcbar';
 bar.innerHTML=used.map(([id,n])=>`<button data-cat="${id}" class="${cur==id?'on':''}" onclick="fcPick('${id}')">${n}</button>`).join('')+`<button data-cat="all" class="${cur=='all'?'on':''}" onclick="fcPick('all')">Show all</button>`;
 root.appendChild(bar);used.forEach(([id])=>{sec[id].hidden=cur!='all'&&cur!=id;root.appendChild(sec[id])})}
{const _fu=featUI;featUI=function(...a){const old=$('mainpg'),same=old&&old.querySelector('.fcbar'),top=same?old.scrollTop:0,was=same?OPT.fcat:null;
 const r=_fu.apply(this,a);try{if(feat('catpage'))fcBuild();const now=$('mainpg');if(now&&top&&was===OPT.fcat)now.scrollTop=top}catch(e){console.error(e)}return r}}
{const css=document.createElement('style');css.textContent='.fcbar{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}.fcbar button{padding:7px 12px;font-size:14px}.main .fcbar button.on,.fcbar button.on{background:#ffd84d;color:#14221b}.fcsec[hidden]{display:none}';document.head.appendChild(css)}
// ---------- sidebar: stay where you scrolled it, and always show the lit tab ----------
let SIDEY=0;
function sideShow(){const s=document.querySelector('.side');if(!s)return;s.scrollTop=SIDEY;const on=s.querySelector('.ni.on');
 if(on){const a=on.getBoundingClientRect(),c=s.getBoundingClientRect();if(a.top<c.top)s.scrollTop-=c.top-a.top+8;else if(a.bottom>c.bottom)s.scrollTop+=a.bottom-c.bottom+8}SIDEY=s.scrollTop}
{const _sh=shellHTML;shellHTML=function(...a){const s=document.querySelector('.side');if(s)SIDEY=s.scrollTop;Promise.resolve().then(sideShow);return _sh.apply(this,a)}}
