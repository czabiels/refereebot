import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {profiles} from './context.mjs'
import {validName,unique,extract} from './sources.mjs'
const games=JSON.parse(readFileSync('games.json'))
const saved=JSON.parse(readFileSync('profiles.json'))
test('no duplicate games or suspect names',()=>{
 assert.equal(new Set(games.map(g=>g.league+g.id)).size,games.length)
 for(const g of games){
  assert.equal(validName(g.name),g.name)
  assert(g.day<saved.before)
  assert(Number.isInteger(g.penalties)&&g.penalties>=0&&Number.isInteger(g.yards)&&g.yards>=0)
 }
 assert.deepEqual(profiles(games,saved.before),saved.profiles)
})
test('ambiguous records and placeholders are skipped',()=>{
 assert.equal(unique([['1','One Name'],['1','Other Name']]).get('1'),null)
 assert.equal(validName('First Last'),null)
 assert.equal(validName('TBA TBA'),null)
 assert.equal(extract({},'10'),undefined)
})
test('no same-day games or future media',()=>{
 const a=profiles(games,'2026-12-27')
 assert(!a.some(p=>p.reporting.some(n=>n.availableBy>='2026-12-27')))
 assert.deepEqual(profiles(games,games[0].day),[])
})
test('thin samples are not labeled high or low',()=>{
 const row=profiles([games[0]],saved.before)[0]
 assert.equal(row.trend,'limited sample')
})
test('baseline is separate by league',()=>{
 for(const p of saved.profiles)assert.equal(p.comparisonGames,games.filter(g=>g.season===p.season&&g.league===p.league).length)
})
