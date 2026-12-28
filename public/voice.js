import { clips } from './clips.js'

// Read 30 ms windows from the bundled mono 16-bit PCM clips. No extra capture
// or AudioContext is needed, and the media clock follows pauses and buffering.
export function speechLevel(wav, seconds) {
  if (!wav || wav.byteLength < 46 || wav.getUint16(34,true) !== 16) return
  const rate = wav.getUint32(24,true)
  const start = 28 + wav.getUint32(16,true)
  const offset = start + 2 * Math.floor(seconds * rate)
  const end = Math.min(wav.byteLength,offset + 2 * Math.floor(rate * .03))
  if (offset >= end) return 0
  let power = 0
  for (let i=offset; i+1<end; i+=2) power += (wav.getInt16(i,true)/32768)**2
  return Math.min(1, Math.sqrt(2 * power / (end-offset)) * 6)
}

export function speaker(report) {
  const audio = new Audio()
  let url, utterance, watchdog, generation = 0
  const load = async () => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    try {
      const response = await fetch('voices.bin', {signal:controller.signal})
      return response.ok ? await response.arrayBuffer() : null
    } catch { return null }
    finally { clearTimeout(timeout) }
  }
  let pack = load()
  function cancel() {
    generation++
    clearTimeout(watchdog)
    if (utterance) {
      utterance = null
      globalThis.speechSynthesis.cancel()
    }
    audio.pause()
    audio.onended = audio.onerror = null
    if (url) URL.revokeObjectURL(url)
    url = null
    report('')
  }
  async function play(text) {
    cancel()
    const token = generation
    report('Loading voice…')
    const failed = () => {
      if (token !== generation) return
      cancel()
      report('Audio unavailable. Read the text or try replay.')
    }
    if (!Object.hasOwn(clips,text)) {
      try {
        const synth = globalThis.speechSynthesis
        utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'en-GB'
        utterance.rate = 0.92
        const voices = synth.getVoices().filter(v=>v.lang === 'en-GB')
        const preferred = voices.find(v=>/Hazel|Sonia|Serena|Kate|Female/i.test(v.name)) || voices[0]
        if (preferred) utterance.voice = preferred
        utterance.onstart = () => {
          if (token !== generation) return
          clearTimeout(watchdog)
          report('Playing…')
        }
        utterance.onend = () => { if (token === generation) cancel() }
        utterance.onerror = failed
        watchdog = setTimeout(failed,5000)
        synth.speak(utterance)
      } catch { failed() }
      return
    }
    const data = await pack
    if (token !== generation) return
    if (!data) {
      pack = load()
      return failed()
    }
    const [start,end] = clips[text]
    if (data.byteLength < end) return failed()
    const wav = new DataView(data,start,end-start)
    url = URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
    audio.src = url
    audio.onended = () => { if (token === generation) cancel() }
    audio.onerror = failed
    try {
      await audio.play()
      if (token === generation) report('Playing…', () => speechLevel(wav,audio.currentTime))
    } catch { failed() }
  }
  return { cancel, play }
}

export function microphone(Recognition, update, draft) {
  let current, timer, heard = ''
  function finishMessage() {
    return heard ? 'Review your words before sending.' : 'No speech detected. Type or retry.'
  }
  function waitForWords(rec) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (current === rec) reset(finishMessage())
    }, 4000)
  }
  function reset(message = '') {
    const old = current
    current = null
    clearTimeout(timer)
    if (old) {
      try { old.abort() } catch { /* Already stopped by the browser. */ }
    }
    update(false, message)
  }
  function start() {
    if (current) return reset(finishMessage())
    if (!Recognition) return update(false, 'Voice input unavailable. Type here or try desktop Chrome.')
    try {
      const rec = new Recognition()
      current = rec
      heard = ''
      rec.lang = 'en-GB'
      rec.interimResults = true
      rec.continuous = true
      rec.onstart = () => {
        if (current !== rec) return
        waitForWords(rec)
        update(true, 'Listening… Stops after 4 seconds of silence.', true)
      }
      rec.onresult = event => {
        if (current !== rec) return
        const results = Array.from(event.results)
        const text = results.map(result => result[0].transcript.trim()).filter(Boolean).join(' ')
        if (!text) return
        // Chrome may finalise the last phrase without adding new words.
        const words = value => value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
        if (words(text) && words(text) !== words(heard)) waitForWords(rec)
        heard = text
        draft(heard, results.every(result => result.isFinal))
      }
      rec.onerror = event => {
        if (current !== rec) return
        const errors = {
          'not-allowed': 'Microphone blocked. Check site permissions.',
          'service-not-allowed': 'Speech service blocked.',
          'audio-capture': 'No microphone found.',
          'no-speech': 'No speech detected.',
          network: 'Chrome speech service unavailable. Check your connection.'
        }
        reset((errors[event.error] || 'Could not hear that.') + ' Type or retry.')
      }
      rec.onend = () => {
        if (current !== rec) return
        current = null
        clearTimeout(timer)
        update(false, finishMessage())
      }
      update(true, 'Starting microphone…')
      timer = setTimeout(() => reset('Microphone timed out. Type or retry.'), 30000)
      rec.start()
    } catch { reset('Microphone unavailable. Type or retry.') }
  }
  return { start, reset }
}
