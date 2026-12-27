import { startSession, submit, stopSession } from './conversation.js'
import { needsSupport } from './distress.js'
import { feedback } from './feedback.js'
import { speaker, microphone } from './voice.js'
import { guidance } from './clips.js'

const find = selector => document.querySelector(selector)
const form = find('form')
const field = find('textarea')
const log = find('#log')
const stopKey = 'care-practice-stopped'
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let session = startSession()
let listening = false
let enabled = true
let prefix = ''

function element(tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  return node
}

for (const wave of document.querySelectorAll('.wave')) {
  const heights = [4,8,5,13,8,18,10,24,12,17,32,18,28,13,21,9]
  heights.forEach((height,i) => {
    const bar = element('i')
    bar.style.height = height + 'px'
    bar.style.animationDelay = -i * .13 + 's'
    wave.append(bar)
  })
}

const player = speaker(message => {
  find('#playback').hidden = !message
  find('#playback').textContent = message + (message.endsWith('…') ? ' Stop audio' : '')
})
find('#playback').onclick = player.cancel
const recognition = microphone(Recognition, (active, message) => {
  listening = active
  form.classList.toggle('listening', active)
  field.readOnly = active
  find('#record').setAttribute('aria-label', active ? 'Stop microphone' : 'Start microphone')
  find('#hint').textContent = message || (Recognition ? 'Tap to speak' : 'Microphone unavailable here. Type below or use desktop Chrome.')
  update()
}, (text, final) => {
  if (session.status !== 'active') return
  if (final && needsSupport(text)) return showSupport()
  field.value = [prefix,text].filter(Boolean).join(' ').slice(0,600)
  update()
})

function update() {
  find('#send').disabled = listening || !field.value.trim()
  find('#finish').disabled = listening || !session.turns.length || !!field.value.trim()
  field.style.height = 'auto'
  field.style.height = field.scrollHeight + 'px'
}

function screen(id, title) {
  player.cancel()
  recognition.reset()
  document.querySelectorAll('main').forEach(main => { main.hidden = main.id !== id })
  find('#stop').hidden = find('#help').hidden = id !== 'practice'
  document.body.classList.toggle('support', id === 'support')
  document.title = title + ' · Care Practice'
  window.scrollTo(0,0)
  find('#' + id + ' h1').focus()
}

function showSupport(speak = true) {
  stopSession(session)
  try { sessionStorage.setItem(stopKey, '1') } catch { /* Storage disabled */ }
  field.value = prefix = ''
  log.replaceChildren()
  screen('support','Trainer support')
  if (speak && enabled) player.play(guidance)
}

function append(name, text) {
  const entry = element('article')
  const author = element('b',name)
  if (name === 'Margaret') {
    const avatar = element('img')
    avatar.src = 'margaret.png'
    avatar.alt = ''
    const replay = element('button')
    replay.setAttribute('aria-label','Play Margaret’s reply')
    replay.append(find('#mute svg').cloneNode(true))
    replay.onclick = () => {
      if (listening) recognition.reset('Review your words before sending.')
      player.play(text)
    }
    author.append(replay)
    entry.append(avatar)
  } else entry.className = 'student'
  entry.append(author,element('p',text))
  log.append(entry)
  log.scrollTop = log.scrollHeight
}

function begin() {
  try { sessionStorage.removeItem(stopKey) } catch { /* In-memory mode */ }
  session = startSession()
  field.value = prefix = ''
  find('#cards').replaceChildren()
  find('#history').replaceChildren()
  find('details').open = false
  log.replaceChildren()
  screen('practice','Morning care')
  append('Margaret',session.opening)
  find('#record').disabled = !Recognition
  update()
}

find('#record').onclick = () => {
  player.cancel()
  if (!listening) prefix = field.value.trim()
  recognition.start()
}
find('#mute').onclick = () => {
  enabled = !enabled
  find('#mute').setAttribute('aria-pressed', String(enabled))
  find('#mute span').textContent = enabled ? 'Voice on' : 'Voice off'
  if (!enabled) player.cancel()
}
field.oninput = update
field.onkeydown = event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    if (!find('#send').disabled) form.requestSubmit()
  }
}
form.onsubmit = event => {
  event.preventDefault()
  if (listening) return
  const turn = submit(session, field.value)
  if (session.status === 'stopped') return showSupport()
  if (!turn) return
  append('You',turn.text)
  append('Margaret',turn.message)
  field.value = prefix = ''
  recognition.reset()
  if (enabled) player.play(turn.message)
  field.focus({preventScroll:true})
}

function end() {
  if (session.status !== 'active' || !session.turns.length) return
  session.status = 'finished'
  screen('review','Your feedback')
  const outcomes = {
    later:'Margaret chose to decide later.', pause:'Margaret chose to pause.',
    alternative:'Margaret chose a private wash.', shower:'Margaret agreed to a shower and can change her mind.'
  }
  find('#outcome').textContent = (outcomes[session.state.plan] || 'Margaret hasn’t agreed to a shower.') + ' Respecting her choice is the goal.'
  for (const item of feedback(session)) {
    const card = element('section')
    card.append(element('h2',item.title))
    for (const [label,tip] of [['Strength',item.strength],['Next time',item.improvement]]) {
      card.append(element('small',label))
      if (tip === item.strength || tip.quote !== item.strength.quote) {
        card.append(element('blockquote','“' + tip.quote + '”'))
      }
      card.append(element('p',tip.note))
    }
    find('#cards').append(card)
  }
  find('#history').append(...log.children)
}

find('#help').setAttribute('aria-label','How it works')
find('#help').onclick = find('#details').onclick = () => {
  player.cancel()
  recognition.reset()
  find('dialog').showModal()
}
find('#close').onclick = () => find('dialog').close()
find('#stop').onclick = () => showSupport()
find('#finish').onclick = end
find('#listen').onclick = () => player.play(guidance)
find('#restart').onclick = find('#fresh').onclick = begin
window.addEventListener('pagehide', () => { player.cancel(); recognition.reset() })
let stopped = false
try { stopped = sessionStorage.getItem(stopKey) === '1' } catch { /* Storage disabled */ }
if (stopped) showSupport(false)
else begin()
