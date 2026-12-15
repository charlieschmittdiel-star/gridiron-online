'use strict';
// Gridiron Lab: a real-feeling league of 32 teams (F5).
// 32 real teams (real cities and nicknames, abbreviations and approximate colors; no logos), four to a division in
// the real conference and division order. A brand-new league or career starts with these teams and asks which one is yours: in a league you
// take over that team's roster too; in a career you play for it. Team colors already flow into the uniforms, end zones,
// scoreboard and menus (they all read the team's colors), and the menu badge shows your abbreviation.
// Older saves keep their teams exactly as they are; Team settings has a button to switch the other 31 teams over.
// Loaded at the end. Wraps shellHTML, teamUI, teamSave, newSeason, lobby; the original code stays as it was.
// Switch: set TM32_ON to 0 to keep the old generated team names.
const TM32_ON=1;
// [city, nickname, abbreviation, [jersey, trim, stripe]]; every four in a row are a division (east first, then west)
const TM32=[
 ['Buffalo','Bills','BUF',['#00338d','#00214f','#c60c30']],['Miami','Dolphins','MIA',['#008e97','#005a63','#fc4c02']],['New England','Patriots','NE',['#002244','#001428','#c60c30']],['New York','Jets','NYJ',['#125740','#0b3a29','#f5f5f4']],
 ['Baltimore','Ravens','BAL',['#241773','#140c45','#9e7c0c']],['Cincinnati','Bengals','CIN',['#fb4f14','#1c1917','#f5f5f4']],['Cleveland','Browns','CLE',['#5a2d0c','#311d00','#ff3c00']],['Pittsburgh','Steelers','PIT',['#1c1917','#000000','#ffb612']],
 ['Houston','Texans','HOU',['#03202f','#011520','#a71930']],['Indianapolis','Colts','IND',['#002c5f','#001a3a','#f5f5f4']],['Jacksonville','Jaguars','JAX',['#006778','#00424d','#d7a22a']],['Tennessee','Titans','TEN',['#4b92db','#0c2340','#c8102e']],
 ['Denver','Broncos','DEN',['#fb4f14','#002244','#f5f5f4']],['Kansas City','Chiefs','KC',['#e31837','#7a0d20','#ffb81c']],['Las Vegas','Raiders','LV',['#1c1917','#000000','#a5acaf']],['Los Angeles','Chargers','LAC',['#0080c6','#002a5e','#ffc20e']],
 ['Dallas','Cowboys','DAL',['#003594','#041e42','#869397']],['New York','Giants','NYG',['#0b2265','#06153d','#a71930']],['Philadelphia','Eagles','PHI',['#004c54','#00292d','#a5acaf']],['Washington','Commanders','WAS',['#5a1414','#2d0a0a','#ffb612']],
 ['Chicago','Bears','CHI',['#0b162a','#060c18','#c83803']],['Detroit','Lions','DET',['#0076b6','#004a73','#b0b7bc']],['Green Bay','Packers','GB',['#203731','#10201c','#ffb612']],['Minnesota','Vikings','MIN',['#4f2683','#2f1650','#ffc62f']],
 ['Atlanta','Falcons','ATL',['#a71930','#1c1917','#a5acaf']],['Carolina','Panthers','CAR',['#0085ca','#101820','#bfc0bf']],['New Orleans','Saints','NO',['#d3bc8d','#101820','#a07f2a']],['Tampa Bay','Buccaneers','TB',['#d50a0a','#34302b','#ff7900']],
 ['Arizona','Cardinals','ARI',['#97233f','#5c1226','#f5f5f4']],['Los Angeles','Rams','LAR',['#003594','#001e5a','#ffd100']],['San Francisco','49ers','SF',['#aa0000','#6d0000','#b3995d']],['Seattle','Seahawks','SEA',['#002244','#69be28','#a5acaf']]];
const tmName=k=>TM32[k][0]+' '+TM32[k][1];
const tmDiv=i=>['AFC East','AFC North','AFC South','AFC West','NFC East','NFC North','NFC South','NFC West'][i>>2];
function tmPut(t,k){const m=TM32[k];t.n=tmName(k);t.ab=m[2];t.col=m[3].slice();t.tm=k}
// a league made this page load (season 1, no games yet) gets the 32 teams; older saves are left alone
function tmFresh(){return R&&R.lg&&R.season==1&&R.lg.wk==0&&!R.lg.po&&R.stage==null&&!R.tm32&&R.lg.t.every(t=>!t.w&&!t.l&&!t.t)&&Date.now()-(R.saved||0)<20000&&!(R.news||[]).length&&R.pts==3&&!Object.keys(R.depth||{}).length}
function tmApplyAll(keepMine){R.lg.t.forEach((t,i)=>{if(keepMine&&i===0)return;tmPut(t,i)});
 if(keepMine){const me=R.lg.t[0].n.toLowerCase(),clash=R.lg.t.findIndex((t,i)=>i>0&&(t.n.toLowerCase()==me||me.endsWith(' '+TM32[t.tm][1].toLowerCase())));if(clash>0)tmPut(R.lg.t[clash],0)}
 R.tm32=1}
// you pick team k: its whole division moves into the first division (the league keeps every team with its division
// mates), and team k lands in your slot. In a league its roster comes with it; in a career you just play for it.
function tmPick(k){if(!R.tmPick){return lobby()}const T=R.lg.t,bk=k>>2,ids=T.map(t=>t.tm),perm=ids.slice();
 if(bk!==0){for(let j=0;j<4;j++){perm[j]=ids[bk*4+j];perm[bk*4+j]=ids[j]}}
 const pos=perm.indexOf(k);if(pos>0){const x=perm[0];perm[0]=perm[pos];perm[pos]=x}
 const from=perm.map(id=>ids.indexOf(id));     // new slot s gets the team that was in slot from[s]
 const car=R.mode=='career',moveRoster=!car,rs=from.map(f=>T[f].r),cst=Array.isArray(R.cst)?from.map(f=>R.cst[f]):null;
 if(moveRoster){const to={};from.forEach((f,s)=>to[f]=s);R.pl.forEach(p=>{if(p.tid>=0&&to[p.tid]!=null)p.tid=to[p.tid]});R.depth={};R.dAuto={};R.lg.t.forEach((t,s)=>t.r=rs[s]);if(cst)R.cst=cst}
 perm.forEach((id,s)=>tmPut(T[s],id));R.tmPick=0;addNews(`Welcome to ${T[0].n} football. No pressure.`);save();
 try{if(typeof uniforms=='function'&&G&&G.opp)uniforms()}catch(e){}lobby()}
function tmPickUI(){ctx='hub';const T=R.lg.t,car=R.mode=='career',by=[];T.forEach((t,s)=>by[t.tm]={t,s});
 const cell=k=>{const x=by[k];if(!x)return'';const c=x.t.col||TM32[k][3];return`<button class="tm32c" onclick="tmPick(${k})" style="border-color:${c[2]}"><i style="background:linear-gradient(135deg,${c[0]},${c[1]})">${TM32[k][2]}</i><b>${esc(TM32[k][0])}</b><span>${esc(TM32[k][1])}</span><small>rating ${Math.round(teamR(x.s))}</small></button>`};
 let h='';for(let d=0;d<8;d++)h+=`<h3>${tmDiv(d*4)}</h3><div class="tm32g">${[0,1,2,3].map(j=>cell(d*4+j)).join('')}</div>`;
 modal(`<h1>Pick your team</h1><p>${car?'Which team are you playing for? Your coach, teammates and colors come with it.':'Which team do you want to run? You get its roster, its division and its colors. Pick a bad one if you like a challenge.'}</p>
 <p class="small dim">You can still rename the team and change its colors later in Team settings.</p>${h}
 <style>.tm32g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:6px}.tm32c{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;border-radius:10px;border:2px solid;background:#0b1626;color:#e5e7eb;cursor:pointer;text-align:left}
 .tm32c i{font:800 13px "Trebuchet MS",sans-serif;color:#fff;font-style:normal;padding:3px 8px;border-radius:6px;margin-bottom:2px;text-shadow:0 1px 2px #0008}.tm32c b{font-size:14px}.tm32c span{font-size:13px;opacity:.9}.tm32c small{font-size:11px;opacity:.65}.tm32c:hover{filter:brightness(1.2)}</style>`)}
if(TM32_ON){
 // your abbreviation on the menu badge
 {const _sh=shellHTML;shellHTML=function(h){let r=_sh(h);try{const t=R.lg.t[0];if(t.ab)r=r.replace(/<div class="logo">[^<]*<\/div>/,`<div class="logo">${esc(t.ab)}</div>`)}catch(e){}return r}}
 {const _dh=dashHome;dashHome=function(...a){const r=_dh.apply(this,a);try{const t=R.lg.t[0],el=$('modal').querySelector('.tbanner .tl');if(t.ab&&el)el.textContent=t.ab}catch(e){}return r}}
 // abbreviations and the 32-team ids survive the yearly league rebuild
 {const _ns=newSeason;newSeason=function(...a){const keep=R.lg.t.map(t=>({ab:t.ab,tm:t.tm}));const r=_ns.apply(this,a);try{R.lg.t.forEach((t,i)=>{if(keep[i]&&keep[i].ab!=null){t.ab=keep[i].ab;t.tm=keep[i].tm}});save()}catch(e){console.error(e)}return r}}
 // renaming your team drops the old abbreviation (unless the nickname is still one of the 32)
 {const _ts=teamSave;teamSave=function(...a){const t=R.lg.t[0],old=t.n;const r=_ts.apply(this,a);try{if(t.n!=old){const k=TM32.findIndex((m,i)=>tmName(i).toLowerCase()==t.n.toLowerCase());if(k>=0){t.ab=TM32[k][2];t.tm=k}else{t.ab=null}save()}}catch(e){}return r}}
 // older saves: a button in Team settings switches the other 31 teams to the new set
 {const _tu=teamUI;teamUI=function(...a){const r=_tu.apply(this,a);try{const b=$('modal').querySelector('.btns');if(b&&!R.tm32)b.insertAdjacentHTML('afterend',`<p>${B("if(confirm('Rename the other 31 teams to the new 32-team set? Your team keeps its name and colors.')){tmApplyAll(1);addNews('The league rebranded: 31 teams have new names and colors.');save();teamUI()}",'Switch the league to the 32-team set')}</p><p class="small dim">Gives every other team a real name, an abbreviation and colors. Your team stays as it is.</p>`)}catch(e){}return r}}
 // a brand-new league: give it the 32 teams and ask which one is yours
 try{if(tmFresh()){const custom=!!R.cust;tmApplyAll(custom);R.tmPick=custom?0:1;R.lg.t.forEach((t,i)=>t.r=Math.round(teamR(i)));save()}}catch(e){console.error(e)}
 {const _lb=lobby;lobby=function(...a){try{if(R&&R.tmPick&&!(G&&G.live))return tmPickUI()}catch(e){}return _lb.apply(this,a)}}
 addEventListener('load',()=>setTimeout(()=>{try{if(R&&R.tmPick&&!(G&&G.live))tmPickUI()}catch(e){}},0));
}
