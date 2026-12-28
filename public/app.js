import { startSession, submit, stopSession } from './conversation.js'
import { needsSupport } from './distress.js'
import { feedback } from './feedback.js'
import { speaker, microphone } from './voice.js'
import { guidance } from './clips.js'
import { canGenerate, personalise } from './dialogue.js'

const find = selector => document.querySelector(selector)
const form = find('form')
const field = find('textarea')
const log = find('#log')
function portraitFallback(image) {
  const sources = ['margaret.png','margaret.svg']
  const recover = () => {
    if (sources.length) image.src = sources.shift()
  }
  image.addEventListener('error',recover)
  if (image.complete && !image.naturalWidth) recover()
}
portraitFallback(find('.portrait img'))
portraitFallback(find('.cameo img'))
let tunnel
const stopKey = 'care-practice-stopped'
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
let session = startSession()
let pending
let listening = false
let enabled = true
let prefix = ''
const theme = find('#theme')
function setLight(light) {
  tunnel?.paint(light)
  document.documentElement.classList.toggle('light',light)
  theme.title = light ? 'Switch to dark mode' : 'Switch to light mode'
  theme.setAttribute('aria-label',theme.title)
  theme.querySelector('svg').innerHTML = light
    ? '<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>'
    : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
}
try { setLight(localStorage.getItem('care-theme') === 'light') } catch { setLight(false) }
theme.onclick = () => {
  const light = !document.documentElement.classList.contains('light')
  setLight(light)
  try { localStorage.setItem('care-theme', light ? 'light' : 'dark') } catch { /* optional */ }
}

const guide = find('.bio')
const slides = [...find('.slides').children]
const goal = slides[0].querySelector('p')
const initialGoal = goal.textContent
const outcomes = {
  later:'Margaret chose to decide later.', pause:'Margaret chose to pause.',
  alternative:'Margaret chose a private wash.', shower:'Margaret agreed to a shower and can change her mind.'
}
let card = 0
const dots = slides.map((slide,index) => {
  const dot = document.createElement('button')
  dot.setAttribute('aria-label',slide.querySelector('small').textContent)
  dot.onclick = () => showCard(index)
  find('#pages').append(dot)
  return dot
})
function showCard(index) {
  guide.style.setProperty('--entry',index < card ? '-42px' : '42px')
  card = (index + slides.length) % slides.length
  slides.forEach((slide,i) => {
    slide.hidden = i !== card
    dots[i].setAttribute('aria-current',String(i === card))
  })
}
find('#prev').onclick = () => showCard(card-1)
find('#next').onclick = () => showCard(card+1)
guide.onkeydown = event => {
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return
  event.preventDefault()
  showCard(card + (event.key === 'ArrowLeft' ? -1 : 1))
}
let startX
guide.onpointerdown = event => {
  if (event.target.closest('button')) return
  startX = event.clientX
  guide.setPointerCapture(event.pointerId)
}
guide.onpointercancel = () => { startX = undefined }
guide.onpointerup = event => {
  const delta = event.clientX-startX
  startX = undefined
  if (Math.abs(delta)>40) showCard(card + (delta < 0 ? 1 : -1))
}
document.addEventListener('click',event => {
  const button = event.target.closest('button')
  if (!button || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  button.animate([{scale:'0.91'},{scale:'1.045',offset:.6},{scale:'1'}],{duration:320,easing:'ease-out'})
})

function element(tag, text) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  return node
}

const voice = find('.voice')
let renderOrb, readLevel, playback = '', micHint = '', capturing = false
function syncOrb() {
  const speaking = playback === 'Playing…'
  const loading = !!pending || playback === 'Loading voice…'
  const state = speaking ? 'speaking' : loading || (listening && !capturing) ? 'thinking' : capturing ? 'listening' : 'idle'
  voice.dataset.state = state
  find('#hint').textContent = speaking ? 'Margaret is speaking' : loading ? 'Preparing reply…' : micHint
  renderOrb?.(state,readLevel)
}
// Only one visual runs at a time. Practice stays usable without the bundle.
const visuals = import('./orb.js').catch(() => null)
function welcome() {
  visuals.then(module => {
    if (!module || find('#welcome').hidden) return
    tunnel = module.mountTunnel(find('#tunnel'))
    tunnel.paint(document.documentElement.classList.contains('light'))
  })
}

const player = speaker((message, level) => {
  playback = message
  readLevel = level
  syncOrb()
  document.body.classList.toggle('speaking',message === 'Playing…')
  const inPractice = session.status === 'active' && message.endsWith('…')
  find('#quiet').hidden = !inPractice
  find('#playback').hidden = !message || inPractice
  find('#playback').textContent = message + (message.endsWith('…') ? ' Stop audio' : '')
})
find('#quiet').onclick = find('#playback').onclick = player.cancel
const recognition = microphone(Recognition, (active, message, started = false) => {
  listening = active
  capturing = started
  form.classList.toggle('listening', active)
  field.readOnly = active
  find('#record').setAttribute('aria-label', active ? 'Stop microphone' : 'Start microphone')
  micHint = message || (Recognition ? 'Tap the orb to speak' : 'Microphone unavailable here. Type below or use desktop Chrome.')
  syncOrb()
  update()
}, (text, final) => {
  if (session.status !== 'active') return
  if (final && needsSupport(text)) return showSupport()
  field.value = [prefix,text].filter(Boolean).join(' ').slice(0,600)
  update()
})

function update() {
  const count = session.turns.length
  find('#turns').textContent = count ? count + (count === 1 ? ' turn' : ' turns') : ''
  find('#record').disabled = !!pending || !Recognition
  find('#send').disabled = !!pending || listening || !field.value.trim()
  find('#finish').disabled = !!pending || listening || !session.turns.length || !!field.value.trim()
  field.style.height = 'auto'
  field.style.height = field.scrollHeight + 'px'
}

function screen(id, title) {
  pending?.abort()
  pending = null
  tunnel?.dispose()
  tunnel = null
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
    avatar.src = 'margaret.jpg'
    portraitFallback(avatar)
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
  find('#mode').textContent = 'AI with scripted backup'
  goal.textContent = initialGoal
  showCard(0)
  try { sessionStorage.removeItem(stopKey) } catch { /* In-memory mode */ }
  session = startSession()
  field.value = prefix = ''
  find('#cards').replaceChildren()
  find('#history').replaceChildren()
  find('details').open = false
  log.replaceChildren()
  screen('practice','Morning care')
  if (!renderOrb) visuals.then(module => {
    if (!module || renderOrb) return
    renderOrb = module.mountOrb(find('#orb'))
    syncOrb()
  })
  append('Margaret',session.opening)
  find('#record').disabled = !Recognition
  update()
}

find('#intro').onclick = () => {
  if (listening) recognition.reset('Review your words before sending.')
  player.play(session.opening)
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
form.onsubmit = async event => {
  event.preventDefault()
  if (listening || pending) return
  const turn = submit(session, field.value)
  if (session.status === 'stopped') return showSupport()
  if (!turn) return
  player.cancel()
  append('You',turn.text)
  field.value = prefix = ''
  recognition.reset()
  if (canGenerate(turn)) {
    const controller = pending = new AbortController()
    update()
    syncOrb()
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      await personalise(session,controller)
    }
    if (pending !== controller || session.status !== 'active') return
    pending = null
    find('#mode').textContent = turn.generated ? 'AI reply' : 'Scripted backup'
    update()
    syncOrb()
  } else find('#mode').textContent = 'Scripted reply'
  append('Margaret',turn.message)
  if (turn.after.plan !== turn.before.plan || turn.id === 'clarify') {
    goal.textContent = turn.after.plan
      ? outcomes[turn.after.plan] + ' Select Finish practice for feedback.'
      : turn.id === 'clarify' && !turn.generated ? 'Try a specific question like “Is the room too cold?” or “Would you prefer a flannel?”' : initialGoal
    showCard(0)
  } else if (!turn.after.plan) goal.textContent = initialGoal
  if (enabled && !document.hidden && !find('dialog').open) player.play(turn.message)
  field.focus({preventScroll:true})
}

function end() {
  if (session.status !== 'active' || !session.turns.length) return
  session.status = 'finished'
  screen('review','Your feedback')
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
find('#start').onclick = begin
find('#stop').onclick = () => showSupport()
find('#finish').onclick = end
find('#listen').onclick = () => player.play(guidance)
find('#restart').onclick = find('#fresh').onclick = begin
window.addEventListener('pagehide', () => { player.cancel(); recognition.reset() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden && listening) recognition.reset('Microphone stopped. Review your draft.')
})
let stopped = false
try { stopped = sessionStorage.getItem(stopKey) === '1' } catch { /* Storage disabled */ }
if (stopped) showSupport(false)
else welcome()
