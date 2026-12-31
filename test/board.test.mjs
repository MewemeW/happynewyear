import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseNote,slotFor} from '../board.js'

test('read a short public note as text, excluding control characters',()=>{
  const at=Date.now()
  const data={id:'21-2345',at,text:'  新年\u202e快乐 <b>🎆</b>  '}
  assert.deepEqual(parseNote(Buffer.from(JSON.stringify(data)),at),{...data,text:'新年快乐 <b>🎆</b>'})
  for(const text of [null,{},[],1,' ', '\u0000','猫'.repeat(37)]){
    assert.equal(parseNote(JSON.stringify({...data,text}),at),undefined)
  }
  for(const invalid of ['','{','null','[]','x'.repeat(500),JSON.stringify({...data,at:at+100000})]){
    assert.equal(parseNote(invalid,at),undefined)
  }
})

test('new notes fill empty slots before replacing the oldest retained note',()=>{
  const entries=new Map()
  for(let i=0;i<32;i++){
    const slot=slotFor(entries)
    assert.ok(slot>=0 && slot<32 && !entries.has(slot))
    entries.set(slot,{at:i})
  }
  assert.equal(entries.get(slotFor(entries)).at,0)
  entries.set(slotFor(entries),{at:32})
  assert.equal(entries.get(slotFor(entries)).at,1)
})
