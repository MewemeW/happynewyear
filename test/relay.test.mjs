import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRelay} from '../relay.js'
import {validPath} from '../drawing.js'

function fire(team,id,at){
  team.add({type:'fire',id,at},id==='me',at)
}

test('one person cannot win alone and expired shots do not count',()=>{
  const team=createRelay()
  for(let i=0;i<20;i++)fire(team,'me',1000+i*300)
  assert.equal(team.state(7000).total,8)
  assert.equal(team.state(7000).finale,0)
  fire(team,'friend',21700)
  assert.equal(team.state(21700).total,1)
  assert.equal(team.state(21700).players,1)
})

test('a late arrival catches up without double counting heartbeats',()=>{
  const a=createRelay(), b=createRelay()
  for(let i=0;i<7;i++)fire(a,'me',1000+i*330)
  const here={id:'other',type:'here',...a.snapshot(4000)}
  b.add(here,false,4100)
  b.add(here,false,4200)
  assert.equal(b.state(4200).total,7)
  fire(a,'other',5000)
  fire(b,'me',5000)
  for(const room of [a,b]){
    assert.equal(room.state(5000).finale,8000)
    fire(room,'me',9000)
    assert.equal(room.state(14400).finale,0)
    assert.equal(room.state(14400).total,0)
  }
})

test('reject invalid coordinates and oversized or incomplete drawings',()=>{
  assert.ok(validPath([0,255,5,7]))
  for(const path of [[0,0,1],['1',0,1,1],[0,0,0,256],Array(98).fill(0),null])
    assert.equal(validPath(path),false)
})
