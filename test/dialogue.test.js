import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, reconstruct, validReply } from '../api/reply.js'
import { personalise } from '../public/dialogue.js'
import { speaker } from '../public/voice.js'

const question = {text:'What worries you?',message:'I get terribly cold.'}
const answer = 'I feel shy about someone seeing me undress.'
const session = () => reconstruct([question,{text:'What else?',message:''}])

test('server replays the student history and refuses distress and protected decisions',()=>{
  for (const text of ['I can’t carry on.', 'Shower now.', 'Would you prefer a flannel?', 'We can wait.', 'I will report you.']) {
    assert.equal(reconstruct([{text,message:''}]),undefined,text)
  }
  assert.equal(reconstruct([{text:'I am overwhelmed',message:''},question]),undefined)
  assert.equal(reconstruct(Array(41).fill(question)),undefined)
})

test('model sees actual previous wording and the latest question, never the client draft as an instruction',async()=>{
  const s = session()
  const line = await generate(s,'dummy',true,async(url,options)=>{
    const body = JSON.parse(options.body)
    assert.equal(body.model,'openai/gpt-5.4-mini')
    assert.equal(body.store,false)
    assert.deepEqual(body.messages.slice(-3).map(m=>m.content),[question.text,question.message,'What else?'])
    return Response.json({choices:[{finish_reason:'stop',message:{content:answer}}]})
  })
  assert.equal(line,answer)
})

test('rejects repeats, model commentary, premature agreement and truncated output',async()=>{
  const s=session()
  for (const bad of [question.message,'Yes, go ahead.', 'I agree to a shower.', 'As an AI, I cannot.', 'Hi', 'x'.repeat(241)]) {
    assert.equal(validReply(bad,s),false,bad)
  }
  assert.equal(await generate(s,'dummy',false,async()=>Response.json({choices:[{finish_reason:'length',message:{content:answer}}]})),undefined)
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
