import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {setTimeout as pause} from 'node:timers/promises'
export async function read(url){
 for(let i=0;i<3;i++){
  try{
   const res=await fetch(url,{signal:AbortSignal.timeout(25000)})
   if(res.status===429)await pause(30000)
   if(!res.ok)throw Error(res.status+' '+url)
   const b=Buffer.from(await res.arrayBuffer())
   return (b[0]===31?gunzipSync(b):b).toString()
  }catch(e){if(i===2)throw e;await pause(1500)}
 }
}
export const json=async url=>JSON.parse(await read(url))
export function csv(text){
 const [header,...lines]=text.trim().split(/\r?\n/),keys=header.split(',').map(k=>k.replaceAll('"',''))
 return lines.map(line=>{
  const a=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.replace(/^"|"$/g,'').trim())
  return Object.fromEntries(keys.map((k,i)=>[k,a[i]]))
 })
}
export function unique(rows){
 const map=new Map()
 for(const [id,name] of rows)if(id&&name)map.set(id,map.has(id)&&map.get(id)!==name?null:name)
 return map
}
export const officials=async year=>csv(await read('https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mfb_officials/ncaa_mfb_officials_'+year+'.csv.gz'))
export function extract(j,id){
 if(!j.header?.competitions?.[0]?.status?.type?.completed||String(j.header.id)!==id)return
 const rows=j.boxscore?.teams?.map(t=>t.statistics?.find(s=>s.name==='totalPenaltiesYards')?.displayValue?.match(/^(\d+)-(\d+)$/))
 if(rows?.length!==2||!rows.every(Boolean))return
 return {date:j.header.competitions[0].date,penalties:+rows[0][1]+ +rows[1][1],yards:+rows[0][2]+ +rows[1][2]}
}
export async function boxes(ids){
 fs.mkdirSync('.cache',{recursive:true})
 const file='.cache/boxes.json',cache=JSON.parse(fs.existsSync(file)?fs.readFileSync(file):'{}')
 const queue=[...ids].filter(id=>!cache[id])
 function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(cache));fs.renameSync(file+'.tmp',file)}
 let n=0,errors=0
 await Promise.all(Array.from({length:5},async()=>{
  while(queue.length){
   const id=queue.shift()
   try{
    const row=extract(await json('https://site.api.espn.com/apis/site/v2/sports/football/college-football/summary?event='+id),id)
    if(row)cache[id]=row
   }catch{errors++}
   if(++n%100===0)save()
   await pause(100)
  }
 }))
 save()
 if(errors)throw Error(errors+' box score requests failed. Retry to resume.')
 return cache
}
export function validName(value){
 const name=value?.trim().replace(/\s+/g,' ')
 if(!name||/^(first last|tba tba|a a|jWDBJALSBD AJKSDBJSKALBDS|SDdfaefad dfdafdsfdf|unknown|tbd)$/i.test(name))return null
 return /^[A-Za-z][A-Za-z.'’ -]* [A-Za-z.'’ -]+$/.test(name)?name:null
}
