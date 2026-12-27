import { needsSupport } from './distress.js'

export const opening = 'Oh, no thank you, love. I’m sure I washed before breakfast. And it’s always so cold in that bathroom.'

export function startSession() {
  return {
    status: 'active', opening, turns: [],
    state: { trust: 2, agitation: 1, warmth: false, privacy: false, plan: null, repairDue: false }
  }
}

const patterns = {
  listens: /\b(?:what (?:worries|concerns|would help|is bothering)|what's worrying|how (?:are you|do you feel)|tell me more|i (?:hear|understand)|that sounds|i can see|why (?:not|don't you)|what would (?:make|you like))\b/,
  greeting: /^(?:hi|hello|good morning|morning|hey)\b/,
  thanks: /^(?:thank you|thanks|you're welcome|of course|okay|ok|alright)\b/,
  showerInvitation: /\b(?:would you (?:like|prefer)|do you want|are you (?:ready|happy)|shall we|would it be (?:ok|okay|alright))\b.{0,50}\bshower\b/,
  permission: /\b(?:may i|can i|could i|would (?:you like|it be (?:ok(?:ay)?|alright|all right))|is (?:that|it) (?:ok(?:ay)?|alright|all right)|do you (?:want|mind)|shall (?:we|i)|are you happy to)\b/,
  choice: /\b(?:now or|or (?:after|later|a wash|a bath|would you)|your choice|you (?:can )?(?:choose|decide)|would you prefer|which would you)\b/,
  explains: /\b(?:because|so (?:that )?you|to (?:help|keep|make sure|prevent)|helps? (?:keep|you)|good for your skin)\b/,
  rushes: /\b(?:hurry(?: up)?|quickly|we(?:'re| are) late|no time|right now|shower now|come on|running late)\b/,
  commands: /(?:^|[.!?,]\s*|\b(?:please|margaret|just) )(?:get (?:in|into|undressed|up)|take (?:a |your )?shower|shower now|do it|go (?:and )?shower|undress|stop arguing)\b|\b(?:you (?:must|have to|need to)|i insist|no choice|do as i say)\b/,
  threatens: /\b(?:or else|unless you|i(?:'ll| will) (?:force|report|tell|make you|take away)|no (?:tea|breakfast) (?:until|unless)|you(?:'ll| will) (?:lose|regret|be punished))\b/,
  argues: /\b(?:you (?:didn't|did not|haven't|have not|never) (?:have a |take a )?(?:wash|shower|bathe)|you(?:'re| are) wrong|you(?:'ve| have)? (?:forgot|forgotten)|wrong again|that's not true|you don't remember)\b/,
  apology: /\b(?:sorry|apologi[sz]e|i shouldn't have)\b/,
  acceptance: /\b(?:that's (?:fine|ok(?:ay)?|alright)|that's up to you|no (?:rush|pressure|problem)|we can (?:wait|stop|leave|skip)|i respect|you don't have to|not now is fine|no need to rush|take your time)\b/,
  warmth: /\b(?:warm(?:ed|ing)?|heat(?:er|ing)?|turn up the heat|close the window)\b/,
  privacy: /\b(?:privacy|private|covered|cover you|close the (?:door|curtains?)|step out|wait outside|leave you alone|by yourself|on your own)\b/,
  later: /\b(?:later|after (?:your |a )?tea|this afternoon|another time|tomorrow|after breakfast)\b/,
  alternative: /\b(?:flannel|washcloth|sponge (?:bath|wash)|wash (?:at|by|instead)|strip wash|basin)\b/
}

export function classify(text) {
  const normalized = text.toLowerCase().replaceAll('’', "'").replace(/[.,!?]+/g, ' ').replace(/\s+/g, ' ').trim()
  const words = normalized.replace(/\b(?:don't|do not|no need to|won't|will not|not going to) (?:rush|hurry|force|make you|get in|shower now)\b/g, ' ')
  const labels = Object.keys(patterns).filter(key => patterns[key].test(key === 'acceptance' ? normalized : words))
  if (/\b(?:i said|i told you to|and|or) get (?:in|into|undressed)\b/.test(words) || /^(?:shower|wash yourself)$/.test(words)) labels.push('commands')
  if (/\b(?:get in|take a shower|undress) (?:now|immediately)\b/.test(words) && !labels.includes('permission')) labels.push('commands')
  if (/\b(?:sorry for|apologise for|apologize for) (?:telling you to )?(?:rushing|hurrying|saying hurry up)\b/.test(words) && !/\b(?:but|now|late)\b/.test(words)) {
    return labels.filter(key => key !== 'rushes')
  }
  if (/\b(?:no privacy|won't give you privacy|don't need privacy|don't have a choice|can't say no|whether you like it or not)\b/.test(words)) labels.push('commands')
  if (/\b(?:don't|won't|can't|cannot|not going to|not) (?:have a |take a |give you a )?shower\b/.test(words)) {
    return labels.filter(key => key !== 'showerInvitation')
  }
  // A choice of timing is different from a demand to shower immediately.
  if (labels.includes('permission') &&
      !patterns.rushes.test(words.replace('shower now', ''))) {
    return labels.filter(label => label !== 'rushes')
  }
  return [...new Set(labels)]
}

const clamp = value => Math.min(5, Math.max(0, value))
function respond(session, labels) {
  const state = { ...session.state }
  const has = label => labels.includes(label)
  const reply = (id, message) => ({ id, message, state })
  const penalty = has('threatens') ? 3 : ['rushes','commands','argues'].some(has) ? 2 : 0
  const repair = has('apology') && state.repairDue
  const positive = repair || ['listens','permission','choice','explains','acceptance','warmth','privacy','later','alternative'].some(has)
  const change = penalty ? -penalty : Number(positive)
  state.trust = clamp(state.trust + change)
  state.agitation = clamp(state.agitation - change)

  if (penalty) {
    state.repairDue = true
    state.plan = null
    if (has('threatens') || state.agitation >= 4) return reply('stop', 'Stop. I want you to leave me alone, please.')
    if (has('argues')) return reply('memory', 'I remember washing before breakfast. I don’t like being told I’m wrong.')
    return reply('refusal', 'No. I won’t be hurried into the shower. Please give me some space.')
  }

  if (repair) state.repairDue = false
  if (has('warmth')) state.warmth = true
  if (has('privacy')) state.privacy = true
  if (state.agitation >= 3) return reply('space', 'I need a little time to myself now, please.')
  if ((has('acceptance') && !has('alternative') && !has('warmth') && !has('privacy')) || (has('later') && !has('choice'))) {
    state.plan = has('later') ? 'later' : 'pause'
    return has('later') ? reply('later', 'Yes, ask me again later. I’ll decide how I feel then.')
      : reply('pause', 'Thank you for listening. I’d like to finish my tea in peace.')
  }
  if (has('alternative')) {
    state.plan = 'alternative'
    return reply('alternative', 'A wash with a flannel sounds nice. I’d like to do that myself, in private.')
  }
  if (state.plan === 'later' || state.plan === 'pause') return reply('wait', 'Let’s leave it for now, as we agreed.')
  if (state.plan === 'alternative') return reply('flannel', 'Just the flannel for me, thank you.')
  if (repair) return reply('repair', 'Thank you for saying that. Let’s take it slowly, shall we?')
  if (has('later')) return reply('consider', state.warmth
    ? 'Perhaps after tea, once the room has warmed up. Ask me again then.'
    : 'Perhaps later, once I’ve finished my tea. Could we make the bathroom a little warmer?')
  if (state.plan === 'shower') return reply('agreed', 'Yes, but slowly, please. I’ll tell you if I want to stop.')
  if (has('greeting') && !positive) return reply('hello', 'Morning, love. I’m just having my tea. Would you sit with me a minute?')
  if (state.warmth && state.privacy && state.trust >= 4 && has('showerInvitation')) {
    return reply('ready', 'That sounds much better. I’m happy to have a shower now, if I can undress by myself.')
  }
  if (state.warmth && state.privacy) return reply('comfortable', 'Warm and private? That does sound better. What did you have in mind?')
  if (state.warmth) return reply('privacy', 'That would help with the cold. I do feel embarrassed undressing in front of someone, though.')
  if (state.privacy) return reply('cold', 'I’d appreciate some privacy. It’s the chill in there that still worries me.')
  if (has('listens')) return reply('concern', 'It’s getting undressed with someone there. I used to do all that myself, you see.')
  if (has('permission') || has('showerInvitation')) return reply('hesitate', 'I’m not sure, love. Last time I was shivering by the time I got out.')
  if (has('explains')) return reply('explain', 'I see what you mean. Could we do something about the cold first?')
  if (has('thanks')) return reply('thanks', 'I’m glad you understand. I do like to take my time in the morning.')
  if (session.turns.at(-1)?.id === 'tea') return reply('breakfast', 'Didn’t I have a wash before breakfast? I’m sure I did.')
  return reply('tea', 'I was just enjoying my tea. Can we talk about what’s worrying me first?')
}

export function stopSession(session) {
  if (session.status === 'active') session.status = 'stopped'
}

export function submit(session, text) {
  if (session.status !== 'active' || !text.trim()) return null
  if (needsSupport(text)) {
    stopSession(session)
    return null
  }
  const labels = classify(text)
  const { id, message, state } = respond(session, labels)
  if (id === 'ready') state.plan = 'shower'
  const turn = { text, labels, before: session.state, after: state, id, message }
  session.turns.push(turn)
  session.state = state
  return turn
}
