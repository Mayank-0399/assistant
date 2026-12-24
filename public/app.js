import { startSession, submit } from './conversation.js'

const find = selector => document.querySelector(selector)
const form = find('form')
const field = find('textarea')
const log = find('#log')
let session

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
  if (!turn) return
  append('You', turn.text)
  append('Margaret', turn.message)
  field.value = ''
  field.oninput()
  field.focus()
}

function end(stopped) {
  session.status = stopped ? 'stopped' : 'finished'
  field.value = ''
  form.hidden = find('#stop').hidden = find('#finish').hidden = true
  find('#status').textContent = 'Ended'
  find('#end').hidden = false
  find('#end h2').textContent = stopped ? 'Practice stopped' : 'Practice complete'
  find('#end p').textContent = stopped ? 'Take a break. Speak to your trainer if you need support.' : 'Read back through your conversation above.'
  find('#restart').focus()
}
find('#stop').onclick = () => end(true)
find('#finish').onclick = () => end(false)
find('#restart').onclick = () => { begin(); field.focus() }
begin()
