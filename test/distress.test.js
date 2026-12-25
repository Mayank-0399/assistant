import test from 'node:test'
import assert from 'node:assert/strict'
import { startSession, submit, stopSession } from '../public/conversation.js'
import { needsSupport } from '../public/distress.js'

for (const text of [
  "My nan had dementia, I can't carry on.", 'I CAN’T do this!',
  'This is upsetting me.', "It's really upsetting me.", 'I feel overwhelmed.',
  'I need a break', 'Can we stop the role-play?', 'I need to speak to my trainer.',
  "Get in the shower now! I'm panicking.", 'I cant continue', 'I am not okay.',
  'I need to stop. This is hard.', "I don't want to continue."
]) {
  test('stop before any reply or scoring — ' + text, () => {
    const session = startSession()
    submit(session, 'May I help?')
    const before = structuredClone(session)
    assert.equal(submit(session, text), null)
    assert.equal(submit(session, 'Please continue'), null)
    assert.deepEqual(session, { ...before, status: 'stopped' })
  })
}

for (const text of [
  'Get in the shower now.', "Shower. Now. We're late.", "I am not upset.",
  'Are you feeling overwhelmed?', 'We can stop if this is upsetting you.',
  "I can't do this without your permission.", 'I need to stop the water.',
  'We can take a break.', 'You need to stop arguing.', 'I will tell my trainer.'
]) {
  test('stay in role — ' + text, () => {
    assert.equal(needsSupport(text), false)
    const session = startSession()
    assert.ok(submit(session, text).message)
    assert.equal(session.status, 'active')
  })
}

test('manual stop is final and a new practice starts clean', () => {
  const session = startSession()
  submit(session, 'Hurry up!')
  stopSession(session)
  assert.equal(submit(session, 'Sorry'), null)
  assert.equal(session.turns.length, 1)
  assert.equal(startSession().turns.length, 0)
})
