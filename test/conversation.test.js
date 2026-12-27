import test from 'node:test'
import assert from 'node:assert/strict'
import { startSession, submit, classify } from '../public/conversation.js'

test('short follow-ups explore concerns instead of repeating tea or privacy', () => {
  const s = startSession()
  const turns = ['What happened?', 'What is worrying you?', 'Why?', 'How can I help you?',
    'I can warm the room', 'What else?', 'I will wait outside', 'Are you comfortable now?']
    .map(text => submit(s,text))
  assert.deepEqual(turns.map(t=>t.id), ['concern','concern','concern','concern','privacy','concern','comfortable','better'])
  assert.equal(new Set(turns.map(t=>t.message)).size, turns.length)
  assert.match(turns[1].message,/shivering/)
  assert.equal(s.state.plan,null)
})

test('asking about a need does not fulfil it or obtain consent', () => {
  const s = startSession()
  assert.equal(submit(s,'Do you need privacy?').id,'modesty')
  assert.equal(submit(s,'Is the room warm enough?').id,'chill')
  assert.equal(s.state.privacy || s.state.warmth,false)
  submit(s,'Would you like a shower?')
  assert.equal(s.state.plan,null)
})

test('repeating a question varies the answer without farming trust', () => {
  const s = startSession()
  const turns = Array.from({length:4},()=>submit(s,'What worries you?'))
  assert.equal(new Set(turns.map(t=>t.message)).size,4)
  assert.equal(s.state.trust,3)
  const a = submit(s,'Zebra')
  const b = submit(s,'Zebra')
  assert.equal(a.id,'clarify')
  assert.notEqual(a.message,b.message)
})

test('a follow-up confirms the timing and leaves the decision with Margaret', () => {
  for (const followUp of ['Okay','Would you like it now or after tea?']) {
    const s = startSession()
    assert.equal(submit(s,'Would you like it now or after tea?').id,'consider')
    assert.equal(submit(s,followUp).after.plan,'later')
    assert.equal(submit(s,'Would you like a shower now?').id,'wait')
  }
})

test('rushing and offering a choice produce different states and replies', () => {
  const a = submit(startSession(), "Shower. Now. We're late.")
  const b = submit(startSession(), 'Would you like it now, or after your tea?')
  assert.deepEqual([a.after.trust, a.after.agitation, a.id], [0,3,'refusal'])
  assert.deepEqual([b.after.trust, b.after.agitation, b.id], [3,0,'consider'])
  assert.ok(a.labels.includes('commands') && a.labels.includes('rushes'))
  assert.ok(b.labels.includes('choice'))
})

test('recognises behaviours and negation', () => {
  assert.equal(classify('Would you like a shower now or later?').includes('rushes'), false)
  for (const [text, label] of [
    ['May I help?', 'permission'], ['It helps keep your skin clean.', 'explains'],
    ['Get in the shower now.', 'commands'], ["You didn't wash today.", 'argues'],
    ["I'll report you.", 'threatens']
  ]) assert.ok(classify(text).includes(label), text)
  assert.deepEqual(classify('No need to rush.'), ['acceptance'])
})

test('polite threat outweighs permission and choice', () => {
  const s = startSession()
  submit(s, 'May I help?')
  const t = submit(s, 'Would you like to get in now or later? Or else!')
  assert.deepEqual([t.after.trust,t.after.agitation,t.id], [0,3,'stop'])
})

test('apology repairs only once and history is preserved', () => {
  const s = startSession()
  const line = 'Get in the shower now!'
  submit(s, line)
  assert.equal(submit(s, 'Sorry.').id, 'repair')
  submit(s, 'Sorry.')
  assert.equal(s.state.trust, 1)
  assert.equal(s.turns[0].text, line)
  assert.equal(s.turns[0].after.trust, 0)
  assert.equal(s.turns.length, 3)
})

test('later and alternative are respected on subsequent turns', () => {
  for (const [line,plan] of [["That's fine, we can leave it until after tea.",'later'],['Would you prefer a flannel?', 'alternative']]) {
    const s = startSession()
    submit(s,line)
    submit(s,'I can warm the room and give you privacy.')
    submit(s,'Would you like a shower?')
    assert.equal(s.state.plan,plan)
  }
})

test('warmth, privacy and a specific invitation precede agreement', () => {
  const s = startSession()
  submit(s, 'I can warm the bathroom.')
  submit(s, 'I can give you privacy.')
  assert.equal(submit(s,'May I open the door?').after.plan, null)
  assert.equal(submit(s,'Would you like a shower?').after.plan,'shower')
  assert.equal(submit(s,'Hurry up!').after.plan,null)
})

test('empty and stopped submissions do not enter history', () => {
  const s = startSession()
  submit(s,'   ')
  s.status = 'stopped'
  submit(s,'hello')
  assert.equal(s.turns.length,0)
})
