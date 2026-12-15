'use strict';
// Real teams: a new Hardwood Lab league uses 30 real pro teams (names and approximate colors, no logos) instead of
// made-up ones. Teams 0-14 are the East and 15-29 the West, as the league already splits them. Your team is slot 0: the
// name you type in, or a real team if you did not give one. College mode keeps its own school names. Load after h-hl.js and h-fran.js.
const NBA=[ // [city, nickname, abbreviation, [main, trim]]; first 15 East, then 15 West
 ['Boston','Celtics','BOS',['#007a33','#ffffff']],['Brooklyn','Nets','BKN',['#111111','#ffffff']],['New York','Knicks','NYK',['#006bb6','#f58426']],['Philadelphia','76ers','PHI',['#006bb6','#ed174c']],['Toronto','Raptors','TOR',['#ce1141','#111111']],
 ['Chicago','Bulls','CHI',['#ce1141','#111111']],['Cleveland','Cavaliers','CLE',['#6f263d','#ffb81c']],['Detroit','Pistons','DET',['#c8102e','#1d42ba']],['Indiana','Pacers','IND',['#002d62','#fdbb30']],['Milwaukee','Bucks','MIL',['#00471b','#eee1c6']],
 ['Atlanta','Hawks','ATL',['#e03a3e','#c1d32f']],['Charlotte','Hornets','CHA',['#1d1160','#00788c']],['Miami','Heat','MIA',['#98002e','#f9a01b']],['Orlando','Magic','ORL',['#0077c0','#111111']],['Washington','Wizards','WAS',['#002b5c','#e31837']],
 ['Denver','Nuggets','DEN',['#0e2240','#fec524']],['Minnesota','Timberwolves','MIN',['#0c2340','#78be20']],['Oklahoma City','Thunder','OKC',['#007ac1','#ef3b24']],['Portland','Trail Blazers','POR',['#e03a3e','#111111']],['Utah','Jazz','UTA',['#002b5c','#f9a01b']],
 ['Golden State','Warriors','GSW',['#1d428a','#ffc72c']],['Los Angeles','Clippers','LAC',['#c8102e','#1d428a']],['Los Angeles','Lakers','LAL',['#552583','#fdb927']],['Phoenix','Suns','PHX',['#1d1160','#e56020']],['Sacramento','Kings','SAC',['#5a2d81','#63727a']],
 ['Dallas','Mavericks','DAL',['#00538c','#b8c4ca']],['Houston','Rockets','HOU',['#ce1141','#111111']],['Memphis','Grizzlies','MEM',['#5d76a9','#12173f']],['New Orleans','Pelicans','NOP',['#0c2340','#c8102e']],['San Antonio','Spurs','SAS',['#c4ced4','#111111']]];
let H_TEAMS_OFF=0;
function nbaApply(o){if(!R||!R.t||R.t.length!==30||H_TEAMS_OFF)return;const east=[...Array(15).keys()].sort(()=>rnd()-.5),west=[...Array(15).keys()].map(i=>i+15).sort(()=>rnd()-.5);
 let me=-1;if(o&&o.name){const nm=o.name.toLowerCase();me=NBA.findIndex(m=>(m[0]+' '+m[1]).toLowerCase()===nm||m[1].toLowerCase()===nm)}
 const slot=[...east,...west],at=me>=0?me:-1;
 R.t.forEach((T,i)=>{let k=slot[i];if(i===0&&o&&o.name&&at<0)return;if(i===0&&at>=0)k=at;else if(k===at)k=slot[0];
  const m=NBA[k];T.n=m[0]+' '+m[1];T.ab=m[2];T.col=m[3].slice();T.nba=k});
 // two teams must never share a slot: keep every real team once
 const seen=new Set();R.t.forEach(T=>{if(T.nba==null)return;if(seen.has(T.nba)){const k=NBA.findIndex((_,j)=>!seen.has(j)&&!R.t.some(x=>x.nba===j));if(k>=0){const m=NBA[k];T.n=m[0]+' '+m[1];T.ab=m[2];T.col=m[3].slice();T.nba=k}}seen.add(T.nba)})}
{const _nl=newLeague;newLeague=function(o){const r=_nl(o);try{nbaApply(o);hSave()}catch(e){console.error(e)}return r}}
{const _mc=makeCollege;makeCollege=function(o){H_TEAMS_OFF=1;try{return _mc(o)}finally{H_TEAMS_OFF=0}}}
