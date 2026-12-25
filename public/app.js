import { startSession, submit, stopSession } from './conversation.js'

const find = selector => document.querySelector(selector)
const form = find('form')
const field = find('textarea')
const log = find('#log')
let session
const practice = find('main')
const support = find('#support')
const stopKey = 'care-practice-stopped'

function showSupport() {
  stopSession(session)
  // Only retain a stop flag across refreshes, never the transcript.
  try { sessionStorage.setItem(stopKey, '1') } catch { /* Storage may be disabled. */ }
  field.value = ''
  log.replaceChildren()
  practice.hidden = find('#stop').hidden = true
  document.body.classList.add('support')
  support.hidden = false
  document.title = 'Trainer support · Care Practice'
  find('#support-title').focus()
}

function append(name, text) {
  const entry = document.createElement('article')
  const author = document.createElement('b')
  const bubble = document.createElement('p')
  author.textContent = name
  bubble.textContent = text
  entry.className = name === 'You' ? 'student' : 'resident'
  entry.append(author, bubble)
  log.append(entry)
  log.scrollTop = log.scrollHeight
}

function begin() {
  try { sessionStorage.removeItem(stopKey) } catch { /* In-memory mode. */ }
  document.body.classList.remove('support')
  document.title = 'Morning care · Care Practice'
  practice.hidden = false
  support.hidden = true
  session = startSession()
  log.replaceChildren()
  append('Margaret', session.opening)
  find('#status').textContent = 'Text practice'
  find('#stop').hidden = find('#finish').hidden = form.hidden = false
  find('#end').hidden = true
  find('form button').disabled = true
}

field.oninput = () => { find('form button').disabled = !field.value.trim() }
field.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    if (field.value.trim()) form.requestSubmit()
  }
}
form.onsubmit = event => {
  event.preventDefault()
  const turn = submit(session, field.value)
  if (session.status === 'stopped') return showSupport()
  if (!turn) return
  append('You', turn.text)
  append('Margaret', turn.message)
  field.value = ''
  field.oninput()
  field.focus()
}

function end() {
  session.status = 'finished'
  field.value = ''
  form.hidden = find('#stop').hidden = find('#finish').hidden = true
  find('#status').textContent = 'Ended'
  find('#end').hidden = false
  find('#end h2').textContent = 'Practice complete'
  find('#end p').textContent = 'Read back through your conversation above.'
  find('#restart').focus()
}
find('#stop').onclick = showSupport
find('#finish').onclick = end
find('#restart').onclick = find('#fresh').onclick = () => { begin(); field.focus() }
let stopped = false
try { stopped = sessionStorage.getItem(stopKey) === '1' } catch { /* In-memory mode. */ }
if (stopped) {
  session = startSession()
  showSupport()
} else begin()
