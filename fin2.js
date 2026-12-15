'use strict';
// Gridiron Lab: finances that make sense (F4).
// One money model for the season, the projection and the history:
//   Revenue: tickets (attendance x ticket price), merch and concessions, TV and sponsors, playoff money.
//   Expenses: player salaries (plus dead money), coaching (coordinators and the coaching budget), facilities, medical,
//   stadium upkeep.
// The Finances page shows this season (what's in so far plus the rest of the season), next season's projection
// (revenue, expenses, cap space and net, built from your current roster, so it moves as soon as you sign, cut or
// trade someone), the ticket price and budget options with what they actually do, and a season-by-season history.
// Budget effects: facilities = more fans and happier players; coaching = young players grow faster (weekly and in the
// offseason); medical = injured players come back sooner. Nothing goes negative where it can't, and numbers are kept
// in sensible ranges.
// Loaded after gm.js and dev2.js. Replaces finYear and finUI, wraps gmWeek, finishSeason, faUI, resignUI and tradeUI.
// Switch: set FIN2_ON to 0 for the old Finances page.
const FIN2_ON=1;
const F2={cap:72000,conc:30,tv:205,upk:6,upkG:.4,poGame:4};
const f2Price=()=>Math.round(TIXB*R.fin.tix);
// fans per home game for a given win rate (same formula the season uses, so the projection matches)
const f2Att=(wp,po,riv)=>Math.round(F2.cap*fr(.5+.3*wp+.06*(R.fin.bud.fac-2)+(riv?.08:0)+(po?.25:0)-(R.fin.tix-1)*.55,.25,1));
const f2Conc=()=>F2.conc+3*(R.fin.bud.fac-2);                                         // $ per fan on food and gear in the stadium
const f2Merch=wp=>Math.max(.2,.9+1.2*wp+.25*(R.fin.bud.fac-2)+((R.dyn||[]).slice(-3).filter(d=>d.champ).length)*.3);   // $M per game, home or away
const f2Upk=hg=>F2.upk+F2.upkG*hg;
const f2Coach=()=>['oc','dc','sc'].reduce((a,k)=>a+coachSal((R.coach&&R.coach[k]?R.coach[k].lv:R.st[k])||0),0);
const f2Games=()=>R.lg.sched.length;
const f2Wp=()=>{const t=R.lg.t[0],g=t.w+t.l+t.t;return g?(t.w+.5*t.t)/g:.5};
// next season's payroll: everyone signed past this season, plus dead money that hits next year
const f2NextPay=()=>Math.round((R.pl.reduce((a,p)=>a+(p.tid===0&&p.exp>R.season?p.sal:0),0)+(R.dead||[]).filter(x=>x.exp>=R.season+1).reduce((a,x)=>a+x.amt,0))*10)/10;
// what it'll take to fill the roster again: players whose deals run out get re-signed or replaced at about 85% of their pay
// (only counted until the offseason is over; after that, the roster you have is the roster you pay)
const f2Refill=()=>{if(R.stage==null&&!R.lg.po&&R.lg.wk===0&&R.season>1)return{n:0,amt:0};const ex=R.pl.filter(p=>p.tid===0&&p.exp<=R.season);return{n:ex.length,amt:Math.round(ex.reduce((a,p)=>a+p.sal*.85,0)*10)/10}};
// win rate the projection expects: your team rating against the league's
function f2WpProj(){const n=R.lg.t.length;let s=0;for(let i=1;i<n;i++)s+=teamR(i);const avg=s/(n-1);return fr(.5+(teamR(0)-avg)*.025,.15,.85)}
function f2Ensure(){const f=R.fin;if(!f)return;f.cur=f.cur||{tix:0,att:0,g:0};['conc','merch','po','tick','gp','pog'].forEach(k=>{if(typeof f.cur[k]!='number')f.cur[k]=0});f.hist=f.hist||[]}
// ---------- this season: actual so far plus the rest of the regular season ----------
function f2Season(){f2Ensure();const f=R.fin,c=f.cur,sl=f2Games()/17,lg=R.lg,left=lg.po?0:Math.max(0,f2Games()-lg.wk),wp=f2Wp(),hl=left/2,att=f2Att(wp,0,0);
 // games played before this update only logged the old ticket total: use it for tickets
 const tick=c.tick||Math.max(0,c.tix-(c.conc||0)),conc=c.conc||0;
 const r={tix:tick+hl*att*f2Price()/1e6,conc:conc+hl*att*f2Conc()/1e6,merch:c.merch+left*f2Merch(wp),tv:F2.tv*sl,po:c.po,
  pay:payroll(0),co:f2Coach(),coachB:budCost(f.bud.coach)*sl,fac:budCost(f.bud.fac)*sl,med:budCost(f.bud.med)*sl,upk:f2Upk((c.g||0)+hl)};
 if(offS()&&R.fin.lastPay!=null)r.pay=R.fin.lastPay;   // after the season, payroll() means next year's
 return f2Tot(r)}
function f2Tot(r){r.rev=r.tix+r.conc+r.merch+r.tv+r.po;r.exp=r.pay+r.co+r.coachB+r.fac+r.med+r.upk;r.net=r.rev-r.exp;return r}
// ---------- next season ----------
function f2Next(){const sl=f2Games()/17,wp=f2WpProj(),hg=f2Games()/2,att=f2Att(wp,0,0),pp=fr((wp-.4)*2.2,0,.95),f=R.fin,pay=f2NextPay(),rf=f2Refill();
 const r=f2Tot({wp,att,tix:hg*att*f2Price()/1e6,conc:hg*att*f2Conc()/1e6,merch:f2Games()*f2Merch(wp),tv:F2.tv*sl,po:pp*(F2.poGame*1.6+2*att*f2Price()/1e6),
  pay:Math.min(R.cap,pay+rf.amt),co:f2Coach(),coachB:budCost(f.bud.coach)*sl,fac:budCost(f.bud.fac)*sl,med:budCost(f.bud.med)*sl,upk:f2Upk(hg)});r.cap=R.cap-pay;r.cmt=pay;r.rf=rf;r.pp=pp;return r}
if(FIN2_ON){
 // the season's money uses the same model (the owner and your cash go by this)
 finYear=function(){const y=f2Season();return Object.assign(y,{bud:y.coachB+y.fac+y.med+y.upk,profit:y.net})};
 // every game: split the gate into tickets and concessions, add merch, playoff money and the facilities' effect on morale
 {const _gw=gmWeek;gmWeek=function(res,oi,sc,wk,po,car,...a){const f=R.fin,on=feat('fin')&&!car&&f;let g0=0,t0=0;if(on){f2Ensure();g0=f.cur.g;t0=f.cur.tix}
  const r=_gw.call(this,res,oi,sc,wk,po,car,...a);
  try{if(on){const c=f.cur,T=R.lg.t[0],gp=T.w+T.l+T.t,wp=gp?(T.w+.5*T.t)/gp:.5;
    if(c.g>g0){const att=f.last||0,tk=att*f2Price()/1e6,cn=att*f2Conc()/1e6;c.tick+=tk;c.conc+=cn;c.tix=t0+tk+cn}
    c.merch+=f2Merch(wp);c.gp++;if(po){c.po+=F2.poGame;c.pog++}
    if(feat('morale')&&f.bud.fac!=2)teamPl(0).forEach(p=>{p.mor=fr(Math.round((morOf(p)+(f.bud.fac-2)*.6)*10)/10,0,100)})}}catch(e){console.error(e)}return r}}
 // season end: remember the whole breakdown
 {const _fs=finishSeason;finishSeason=function(...a){let y=null;try{if(feat('fin')&&!CAR()&&R.fin){y=f2Season();R.fin.lastPay=Math.round(payroll(0)*10)/10}}catch(e){console.error(e)}
  const r=_fs.apply(this,a);
  try{const h=R.fin&&R.fin.hist,e=h&&h[h.length-1];if(y&&e&&e.s==R.season&&e.tix==null){const rd=v=>Math.round(v*10)/10;Object.assign(e,{rev:rd(y.rev),ex:rd(y.exp),p:rd(y.net),tix:rd(y.tix),conc:rd(y.conc),merch:rd(y.merch),tv:rd(y.tv),po:rd(y.po),pay:rd(y.pay),co:rd(y.co+y.coachB),fac:rd(y.fac),med:rd(y.med),upk:rd(y.upk)});save()}}catch(e){console.error(e)}return r}}
 // a new season starts with a clean slate
 {const _ns=newSeason;newSeason=function(...a){const r=_ns.apply(this,a);try{if(R.fin){R.fin.lastPay=null;f2Ensure()}}catch(e){}return r}}
 // ---------- the Finances page ----------
 finUI=function(){VW.page='fin';if(!feat('fin'))return modal(`${nav()}<h1>Finances</h1><p>Finances are switched off on the Game features page.</p>`);
  if(CAR())return modal(`${nav()}<h1>Finances</h1><p>Team finances are for franchise mode. In a career your money is your contract and your deals.</p>`);
  f2Ensure();const f=R.fin,y=f2Season(),n=f2Next(),M=v=>(v<0?'-':'')+M$(Math.abs(v)),row=(t,v,why,neg)=>`<tr><td>${t}<div class="small dim">${why}</div></td><td class="num">${neg?'-':''}${M$(Math.max(0,v))}</td></tr>`,
   tot=(t,v)=>`<tr><td><b>${t}</b></td><td class="num"><b class="${v<0?'l':'w'}">${M(v)}</b></td></tr>`,sl=f2Games()/17,lg=R.lg,played=lg.po?f2Games():lg.wk,hg=Math.round(f2Games()/2);
  const avgAtt=f.cur.g?Math.round(f.cur.att/f.cur.g):0,attNow=f2Att(f2Wp(),0,0);
  const season=card(offS()?`Season ${R.season} (final)`:`Season ${R.season}: ${played} of ${f2Games()} games played, rest estimated`,`<table class="mini">
   <tr><td colspan="2" class="dim small"><b>MONEY IN</b></td></tr>
   ${row('Tickets',y.tix,f.cur.g?`${f.cur.g} home game${f.cur.g==1?'':'s'} so far at ${avgAtt.toLocaleString()} fans a game, $${f2Price()} a seat.`:`No home games yet, so it's an estimate at $${f2Price()} a seat.`)}
   ${row('Merch and concessions',y.conc+y.merch,`Food and gear in the stadium ($${f2Conc()} a fan) plus jersey sales, which go up when you win.`)}
   ${row('TV and sponsors',y.tv,'Your share of the league\'s TV deal. Same for every team, win or lose.')}
   ${row('Playoffs',y.po,lg.po?'League bonus for every playoff game, plus the gate from home playoff games (counted in tickets).':'Only if you get there: a league bonus for every playoff game.')}
   ${tot('Total revenue',y.rev)}
   <tr><td colspan="2" class="dim small"><b>MONEY OUT</b></td></tr>
   ${row('Player salaries',y.pay,'This season\'s payroll, including dead money from players you cut.',1)}
   ${row('Coaching',y.co+y.coachB,`Coordinator and scout salaries (${M$(y.co)}) plus the coaching budget.`,1)}
   ${row('Facilities',y.fac,'Training rooms, the locker room, the fan experience.',1)}
   ${row('Medical',y.med,'Doctors and trainers.',1)}
   ${row('Stadium upkeep',y.upk,`Keeping the lights on: ${M$(F2.upk)} a year plus ${M$(F2.upkG)} for every home game.`,1)}
   ${tot('Total expenses',-y.exp)}${tot('Net for the season',y.net)}</table>`,'wide');
  const proj=card(`Next season (projection)`,`<table class="mini">
   ${row('Revenue',n.rev,`Tickets ${M$(n.tix)}, merch and concessions ${M$(n.conc+n.merch)}, TV ${M$(n.tv)}, playoffs ${M$(n.po)} (about a ${Math.round(n.pp*100)}% shot at them).`)}
   ${row('Expenses',n.exp,`Salaries ${M$(n.pay)}${n.rf.n?` (${M$(n.cmt)} already signed, plus about ${M$(n.rf.amt)} to re-sign or replace the ${n.rf.n} player${n.rf.n==1?'':'s'} whose deals run out)`:''}, coaching ${M$(n.co+n.coachB)}, facilities ${M$(n.fac)}, medical ${M$(n.med)}, upkeep ${M$(n.upk)}.`,1)}
   ${tot('Projected net',n.net)}
   <tr><td>Cap space<div class="small dim">The ${R.cap}M cap minus everyone already signed for next season (${M$(n.cmt)}).</div></td><td class="num"><b class="${n.cap<0?'l':''}">${M(n.cap)}</b></td></tr></table>
   <p class="small dim">Based on your roster as it is right now (team rating ${Math.round(teamR(0))}), which projects to about ${Math.round(n.wp*f2Games())}-${f2Games()-Math.round(n.wp*f2Games())} and ${n.att.toLocaleString()} fans a game. Sign, cut or trade someone and this updates.</p>`);
  const p0=f2Price(),tipAt=d=>{const s=R.fin.tix;R.fin.tix=fr(Math.round((s+d)*10)/10,.6,1.6);const a=f2Att(f2Wp(),0,0),p=f2Price();R.fin.tix=s;return{a,p,rev:a*(p+f2Conc())/1e6}},lo=tipAt(-.1),hi=tipAt(.1),now=tipAt(0);
  const tix=card('Ticket price',`<div class="big">$${p0}</div><p>About <b>${attNow.toLocaleString()}</b> fans a game (of ${F2.cap.toLocaleString()}), ${M$(now.rev)} a home game.</p>
   <p class="small dim">Cheaper seats fill the stadium, pricey ones make more per fan but fewer show up. Winning, rivals and playoff games pack it no matter what.</p>
   <p class="small">At $${lo.p}: ${lo.a.toLocaleString()} fans, ${M$(lo.rev)} a game · At $${hi.p}: ${hi.a.toLocaleString()} fans, ${M$(hi.rev)} a game</p><div class="btns">${B('finTix(-.1)','Lower')}${B('finTix(.1)','Raise')}</div>`);
  const fx={fac:`${f.bud.fac>2?'+':''}${Math.round(.06*(f.bud.fac-2)*F2.cap).toLocaleString()} fans a game, ${f.bud.fac>2?'+':''}${((f.bud.fac-2)*.6).toFixed(1)} player morale a week, stadium upgrades you can see.`,
   coach:`Young players grow ${f.bud.coach>2?'+':''}${Math.round((f.bud.coach-2)*12)}% faster during the season, and players 27 and under get ${f.bud.coach>2?'a bump':f.bud.coach<2?'a dip':'no change'} in the offseason.`,
   med:f.bud.med>2?`Injured players come back about ${Math.round((f.bud.med-2)*18)}% faster each week.`:f.bud.med<2?'Bare-bones: no help getting injured players back.':'Standard care: injuries heal at the normal rate.'};
  const bud=(k,nm)=>`<tr><td><b>${nm}</b><div class="small">${fx[k]}</div></td><td>${'★'.repeat(f.bud[k])}${'☆'.repeat(4-f.bud[k])}</td><td class="num">${M$(budCost(f.bud[k])*sl)}/yr</td><td>${B(`finBud('${k}',-1)`,'-')}${B(`finBud('${k}',1)`,'+')}</td></tr>`;
  const buds=card('Budgets',`<table class="mini">${bud('fac','Facilities')}${bud('coach','Coaching')}${bud('med','Medical')}</table><p class="small dim">Each star costs ${M$(budCost(1)*sl)} a year. Two stars is league average.</p>`,'wide');
  const hist=card('History',f.hist.length?`<table class="mini"><tr><th>Season</th><th class="num">Revenue</th><th class="num">Expenses</th><th class="num">Net</th><th class="num">Fans/game</th></tr>${f.hist.slice().reverse().map(h=>`<tr><td>${h.s}</td><td class="num">${M$(h.rev)}</td><td class="num">${h.ex!=null?M$(h.ex):'-'}</td><td class="num">${M(h.p)}</td><td class="num">${(h.att||0).toLocaleString()}</td></tr>`).join('')}</table>`:'<p class="dim">Your first season. Check back after it ends.</p>');
  modal(`${nav()}<h1>Finances</h1><p>Cash on hand: <b>${M(f.cash)}</b>. The owner likes a profit, but he likes winning more.</p><div class="dash">${season}${proj}${tix}${buds}${hist}</div>`)};
 // the money line on the roster-move screens (cap space and projected net move as you sign, cut and trade)
 const f2Line=()=>{if(!feat('fin')||CAR()||!R.fin)return'';const n=f2Next();return`<p class="small f2l">Next season: cap space <b class="${n.cap<0?'l':''}">${(n.cap<0?'-':'')+M$(Math.abs(n.cap))}</b> · projected net <b class="${n.net<0?'l':'w'}">${(n.net<0?'-':'')+M$(Math.abs(n.net))}</b> <a href="#" onclick="finUI();return false">Finances</a></p>`};
 ['faUI','resignUI','tradeUI'].forEach(nm=>{const o=window[nm];if(typeof o!='function')return;window[nm]=function(...a){const r=o.apply(this,a);try{const h=$('modal').querySelector('h1');if(h&&!$('modal').querySelector('.f2l'))h.insertAdjacentHTML('afterend',f2Line())}catch(e){}return r}});
 try{if(R&&R.fin)f2Ensure()}catch(e){}
}
