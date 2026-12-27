import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { startSession, submit } from '../public/conversation.js'
import { feedback } from '../public/feedback.js'
import { microphone, speechLevel } from '../public/voice.js'
import { clips, guidance } from '../public/clips.js'

test('every spoken line and guidance have a complete WAV slice', () => {
  const pack = readFileSync('public/voices.bin')
  const source = readFileSync('public/conversation.js','utf8')
  const lines = [...source.matchAll(/'([^'\r\n]{18,}[.?!])'/g)].map(match => match[1])
  assert.ok(lines.includes(startSession().opening))
  for (const line of [...lines,guidance]) {
    assert.ok(clips[line],line)
    const [a,b] = clips[line]
    assert.equal(pack.toString('ascii',a,a+4),'RIFF')
    assert.equal(pack.toString('ascii',a+8,a+12),'WAVE')
    assert.equal(pack.readUInt32LE(a+4)+8,b-a)
    assert.ok(b<=pack.length && b-a>10000)
    const wav = new DataView(pack.buffer,pack.byteOffset+a,b-a)
    const levels = Array.from({length:100},(_,i)=>speechLevel(wav,i*.025))
    assert.ok(levels.every(value=>value>=0 && value<=1))
    assert.ok(Math.max(...levels) > Math.min(...levels))
    assert.equal(speechLevel(wav,100),0)
  }
})

test('mixed run gives three evidence-based strengths and improvements', () => {
  const session = startSession()
  const lines = ['Get in the shower now.', "I'm sorry for rushing you.", 'I can give you privacy.', 'That’s fine, we can wait until after tea.']
  for (const text of lines) submit(session,text)
  assert.equal(session.state.plan,'later')
  session.status = 'finished'
  const cards = feedback(session)
  assert.deepEqual(cards.map(c=>c.title),['Communication','Consent','Dignity'])
  cards.forEach((c,i) => {
    assert.equal(c.strength.quote,lines[[1,3,2][i]])
    assert.equal(c.improvement.quote,lines[0])
  })
})

test('no praise for coercion and no review after distress', () => {
  const s = startSession()
  submit(s,'Get in the shower now or else!')
  assert.deepEqual(feedback(s),[])
  assert.ok(feedback({...s,status:'finished'}).every(c=>c.strength.note.startsWith('No clear')))
  submit(s,"I can't do this.")
  assert.deepEqual(feedback(s),[])
})

test('a genuine invitation now is not a command', () => {
  const s = startSession()
  submit(s,'I can warm the room.')
  submit(s,'I can step out for privacy.')
  assert.equal(submit(s,'Would you like a shower now?').id,'ready')
})

test('alternative is respected and earns consent feedback', () => {
  const s = startSession()
  const line = 'Would you prefer a flannel?'
  assert.equal(submit(s,line).after.plan,'alternative')
  s.status = 'finished'
  assert.equal(feedback(s)[1].strength.quote,line)
})

function setup() {
  let instance
  const updates = [], drafts = []
  class Mock {
    constructor(){ instance = this }
    start(){ this.onstart() }
    abort(){ this.aborted = true }
    stop(){ this.onend() }
  }
  const mic = microphone(Mock,(...args)=>updates.push(args),(...args)=>drafts.push(args))
  mic.start()
  return {mic, instance, updates, drafts}
}

for (const code of ['network','not-allowed','no-speech','audio-capture','service-not-allowed']) {
  test(code+' releases microphone for typed input',()=>{
    const {instance,updates} = setup()
    instance.onerror({error:code})
    assert.equal(updates.at(-1)[0],false)
    assert.match(updates.at(-1)[1],/Type/)
    assert.equal(instance.aborted,true)
  })
}

test('interim and final drafts stay editable and stop ignores late results',()=>{
  const {mic, instance, drafts} = setup()
  const result = {results:[{0:{transcript:'May I'},isFinal:false}]}
  instance.onresult(result)
  result.results[0].isFinal = true
  instance.onresult(result)
  mic.reset()
  instance.onresult(result)
  assert.deepEqual(drafts,[['May I',false],['May I',true]])
})

test('unsupported recognition gives a typed fallback',()=>{
  let message
  microphone(undefined,(_,text)=>{message=text}).start()
  assert.match(message,/Type/)
})

test('stopping the mic during silence releases the composer immediately',()=>{
  const {mic,updates} = setup()
  mic.start()
  assert.deepEqual(updates.at(-1),[false,'No speech detected. Type or retry.'])
})

test('orb waits four seconds from microphone start when no words arrive', t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {instance,updates,drafts} = setup()
  assert.equal(instance.continuous,true)
  t.mock.timers.tick(3999)
  assert.equal(updates.at(-1)[0],true)
  t.mock.timers.tick(1)
  assert.equal(instance.aborted,true)
  assert.deepEqual(updates.at(-1),[false,'No speech detected. Type or retry.'])
  assert.deepEqual(drafts,[])
})

test('short pauses keep the orb on and only new words extend the timer', t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {instance,updates,drafts} = setup()
  const first = {0:{transcript:'Would you like'},isFinal:true}
  t.mock.timers.tick(3500)
  instance.onresult({results:[first]})
  t.mock.timers.tick(3500)
  const second = {0:{transcript:' some tea'},isFinal:false}
  instance.onresult({results:[first,second]})
  t.mock.timers.tick(2000)
  second.isFinal = true
  second[0].transcript = ' some tea?'
  instance.onresult({results:[first,second]})
  t.mock.timers.tick(1999)
  assert.equal(updates.at(-1)[0],true)
  t.mock.timers.tick(1)
  assert.deepEqual(updates.at(-1),[false,'Review your words before sending.'])
  instance.onresult({results:[first]})
  assert.deepEqual(drafts.at(-1),['Would you like some tea?',true])
})

test('a delayed audio download cannot restart playback after a stop',async t=>{
  const {speaker} = await import('../public/voice.js')
  const oldAudio = globalThis.Audio
  const oldFetch = globalThis.fetch
  t.after(()=>{globalThis.Audio=oldAudio;globalThis.fetch=oldFetch})
  let plays = 0
  globalThis.Audio = class { pause(){} play(){plays++} }
  let resolve
  globalThis.fetch = () => new Promise(done=>{resolve=done})
  const messages = []
  const player = speaker(message=>messages.push(message))
  const pending = player.play(startSession().opening)
  player.cancel()
  resolve(new Response(new Blob(['wav'])))
  await pending
  assert.equal(plays,0)
  assert.equal(messages.at(-1),'')
})
