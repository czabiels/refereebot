import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const notes=JSON.parse(readFileSync(new URL('reporting.json',import.meta.url)))
const key=s=>s.trim().toLowerCase().replace(/[’'.]/g,'').replace(/\s+/g,' ')
const avg=(a,k)=>a.reduce((s,g)=>s+g[k],0)/a.length
const fmt=n=>+n.toFixed(2)
export function profiles(games,before){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(before)||!Number.isFinite(Date.parse(before)))throw Error('Use YYYY-MM-DD')
 const rows=games.filter(g=>g.day<before)
 const groups=new Map()
 for(const g of rows){
  const id=[g.league,g.season,key(g.name)].join('|')
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(g)
 }
 return [...groups.values()].map(a=>{
  const {name,season,league}=a[0]
  const sample=rows.filter(g=>g.league===league&&g.season===season)
  const rate=avg(a,'penalties'),baseline=avg(sample,'penalties')
  const trend=a.length<8||sample.length<50?'limited sample':rate>=baseline+1.5?'more penalties':rate<=baseline-1.5?'fewer penalties':'near average'
  return {league,season,name,role:league==='NFL'?'referee':'listed official, role not confirmed',games:a.length,penaltiesPerGame:fmt(rate),yardsPerGame:fmt(avg(a,'yards')),comparisonGames:sample.length,baseline:fmt(baseline),trend,
   reporting:notes.filter(n=>n.league===league&&key(n.name)===key(name)&&n.availableBy<before&&n.season<=season&&n.season>=season-1)}
 }).sort((a,b)=>a.league.localeCompare(b.league)||a.name.localeCompare(b.name))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [league,name,before=new Date().toISOString().slice(0,10)]=process.argv.slice(2)
 if(!['NFL','NCAAF'].includes(league)||!name)throw Error('Provide NFL or NCAAF, an official name and optionally a cutoff date')
 const data=JSON.parse(readFileSync(new URL('games.json',import.meta.url)))
 console.log(JSON.stringify(profiles(data,before).filter(p=>p.league===league&&key(p.name)===key(name)),null,2))
}
