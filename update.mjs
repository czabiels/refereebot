import {read,validName,json,officials,boxes,unique,csv} from './sources.mjs'
import {profiles} from './context.mjs'
import fs from 'node:fs'
const now=new Date(),before=now.toISOString().slice(0,10)
const year=Number(process.argv[2]||now.getUTCFullYear()-(now.getUTCMonth()<6?1:0))
if(!Number.isInteger(year)||year<2000||year>now.getUTCFullYear())throw Error('Invalid season')
const nfl='https://github.com/nflverse/nflverse-data/releases/download/'
const [refs,stats,schedule,college,teams,fbs]=await Promise.all([
 read(nfl+'officials/officials.csv').then(csv),
 read(nfl+'stats_team/stats_team_week_'+year+'.csv').then(csv),
 read('https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv').then(csv),
 officials(year),
 json('https://sports.core.api.espn.com/v2/sports/football/leagues/college-football/seasons/'+year+'/types/2/groups/81/teams?limit=500'),
 read('https://raw.githubusercontent.com/sportsdataverse/cfbfastR-data/main/schedules/csv/cfb_schedules_'+year+'.csv').then(csv)
])
const games=[]
const nflNames=unique(refs.filter(r=>r.position==='Referee'&&+r.season===year).map(r=>[r.game_id,r.official_name]))
for(const g of schedule){
 if(+g.season!==year||!nflNames.get(g.game_id)||g.gameday>=before||!g.home_score||!g.away_score)continue
 const a=stats.filter(t=>t.game_id===g.game_id)
 if(a.length!==2||a[0].team===a[1].team||!a.every(t=>/^\d+$/.test(t.penalties)&&/^\d+$/.test(t.penalty_yards)))continue
 games.push({league:'NFL',season:year,id:g.game_id,day:g.gameday,name:nflNames.get(g.game_id),penalties:+a[0].penalties+ +a[1].penalties,yards:+a[0].penalty_yards+ +a[1].penalty_yards})
}
const names=unique(college.filter(r=>+r.season===year&&/^\d+$/.test(r.espn_game_id)&&/^[a-z]/i.test(r.official)&&!(/^(NA|Unknown|TBD|N\/A)$/i.test(r.official))).map(r=>[r.espn_game_id,validName(r.official)]))
const ids=new Set(fbs.filter(r=>+r.season===year&&/^true$/i.test(r.completed)&&[r.away_division,r.home_division].every(d=>/^(fbs|fcs)$/i.test(d))).map(r=>r.game_id))
const fcs=new Set(teams.items.map(t=>t.$ref.match(/teams\/(\d+)/)[1]))
if(fcs.size<100)throw Error('Missing FCS membership')
for(let week=1;week<=19;week++){
 const board=await json('https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?dates='+year+'&seasontype='+(week===19?3:2)+'&week='+(week===19?1:week)+'&limit=500&groups=81')
 for(const e of board.events){
  const sides=e.competitions[0].competitors
  if(e.season.year===year&&e.status.type.completed&&sides.length===2&&sides.every(t=>fcs.has(t.id)))ids.add(e.id)
 }
}
const selected=[...ids].filter(id=>names.get(id))
const statsById=await boxes(selected)
for(const id of selected){
 const row=statsById[id]
 if(!row?.date)continue
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date(row.date))
 if(day>=before)continue
 games.push({league:'NCAAF',season:year,id,day,name:names.get(id),penalties:row.penalties,yards:row.yards})
}
const old=fs.existsSync('games.json')?JSON.parse(fs.readFileSync('games.json')):[]
const other=old.filter(g=>g.season!==year)
for(const league of ['NFL','NCAAF']){
 const count=games.filter(g=>g.league===league).length
 console.log(league,count)
 if(!count||count<old.filter(g=>g.season===year&&g.league===league).length)throw Error('Coverage regression')
}
const all=[...other,...games].sort((a,b)=>a.day.localeCompare(b.day)||a.id.localeCompare(b.id))
const result=profiles(all,before)
console.log('profiles',result.length,'ambiguous assignments omitted',[...ids].filter(id=>names.get(id)===null).length)
fs.writeFileSync('games.json',JSON.stringify(all,null,2)+'\n')
fs.writeFileSync('profiles.json',JSON.stringify({before,profiles:result},null,2)+'\n')
