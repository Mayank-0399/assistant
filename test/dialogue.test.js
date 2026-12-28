import test from 'node:test'
import assert from 'node:assert/strict'
import reply, { generate, reconstruct, validReply } from '../api/reply.js'
import { personalise } from '../public/dialogue.js'
import { speaker } from '../public/voice.js'

const question = {text:'What worries you?',message:'I get terribly cold.'}
const answer = 'I feel shy about someone seeing me undress.'
const session = () => reconstruct([question,{text:'What else?',message:''}])

test('a generated privacy reply still moves the fallback conversation on to cold',()=>{
  const s = reconstruct([{text:'What worries you?',message:'I feel exposed undressing.'},
    {text:'What else?',message:''}])
  assert.equal(s.turns[0].message,'I feel exposed undressing.')
  assert.match(s.turns[1].message,/shivering/)
})

test('endpoint keeps the key on the server, falls back on quota errors and never sends distress', async t=>{
  const key = process.env.GEMINI_API_KEY
  const original = globalThis.fetch
  t.after(()=>{
    globalThis.fetch = original
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
  })
  let calls = 0
  globalThis.fetch = async () => {
    if (++calls === 1) return new Response(null,{status:429})
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:answer}]}}]})
  }
  async function run(text) {
    const res = {setHeader(){},writeHead(code){this.code=code;return this},end(body){this.body=body}}
    await reply({method:'POST',headers:{'content-type':'application/json'},body:{turns:[{text,message:''}]}},res)
    return [res.code,res.body]
  }
  delete process.env.GEMINI_API_KEY
  assert.deepEqual(await run(question.text),[204,undefined])
  process.env.GEMINI_API_KEY = 'test-only'
  assert.deepEqual(await run('I can’t do this.'),[204,undefined])
  assert.equal(calls,0)
  assert.deepEqual(await run(question.text),[204,undefined])
  assert.deepEqual(await run(question.text),[200,JSON.stringify({reply:answer})])
})

test('server replays the student history and refuses distress and protected decisions',()=>{
  for (const text of ['I can’t carry on.', 'Shower now.', 'Would you prefer a flannel?', 'We can wait.', 'I will report you.']) {
    assert.equal(reconstruct([{text,message:''}]),undefined,text)
  }
  assert.equal(reconstruct([{text:'I am overwhelmed',message:''},question]),undefined)
  assert.equal(reconstruct(Array(41).fill(question)),undefined)
})

test('model sees actual previous wording and the latest question, never the client draft as an instruction',async()=>{
  const s = session()
  const line = await generate(s,'dummy',async(url,options)=>{
    const body = JSON.parse(options.body)
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent')
    assert.equal(options.headers['x-goog-api-key'],'dummy')
    assert.ok(!options.body.includes('dummy'))
    assert.deepEqual(body.contents.map(m=>m.role),['user','model','user'])
    assert.deepEqual(body.contents.map(m=>m.parts[0].text),[question.text,question.message,'What else?'])
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'hidden'},{text:answer}]}}]})
  })
  assert.equal(line,answer)
})

test('rejects repeats, model commentary, premature agreement and truncated output',async()=>{
  const s=session()
  for (const bad of [question.message,'Yes, go ahead.', 'I fell last time.', 'I agree to a shower.', 'As an AI, I cannot.', 'Hi', 'x'.repeat(241)]) {
    assert.equal(validReply(bad,s),false,bad)
  }
  for (const finishReason of ['MAX_TOKENS','SAFETY','RECITATION']) {
    assert.equal(await generate(s,'dummy',async()=>Response.json({candidates:[{finishReason,content:{parts:[{text:answer}]}}]})),undefined)
  }
})

test('a name check can start with yes without allowing agreement to care',()=>{
  const s = reconstruct([{text:'Do you remember my name?',message:''}])
  assert.equal(validReply('Yes, Jo.',s),true)
  assert.equal(validReply('Yes, go ahead.',s),false)
})

test('API errors, offline mode and manual stop preserve the complete local reply',async t=>{
  const original=globalThis.fetch
  t.after(()=>{globalThis.fetch=original})
  const s=session()
  const turn=s.turns.at(-1)
  const local=turn.message
  const controller=new AbortController()
  for (const fn of [()=>new Response(null,{status:204}),()=>new Response('',{status:500}),()=>{throw Error()},()=>new Response('bad json'),()=>{
    controller.abort()
    return Response.json({reply:answer})
  }]) {
    globalThis.fetch=fn
    await personalise(s,controller)
    assert.equal(turn.message,local)
  }
  globalThis.fetch=()=>Response.json({reply:answer})
  await personalise(s,new AbortController())
  assert.equal(turn.message,answer)
  assert.equal(turn.generated,true)
})

test('browser speech plays generated words and stops without a stale callback',async t=>{
  const saved = ['fetch','Audio','speechSynthesis','SpeechSynthesisUtterance'].map(k=>[k,globalThis[k]])
  t.after(()=>{for(const [k,v] of saved) globalThis[k]=v})
  globalThis.fetch=async()=>new Response(null,{status:404})
  globalThis.Audio=class {pause(){}}
  globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
  let said, cancelled=false, status
  globalThis.speechSynthesis={getVoices:()=>[],speak(u){said=u; u.onstart()},cancel(){cancelled=true}}
  const player=speaker(m=>{status=m})
  await player.play(answer)
  assert.equal(said.text,answer)
  assert.equal(status,'Playing…')
  player.cancel()
  said.onerror()
  assert.ok(cancelled)
  assert.equal(status,'')
})
