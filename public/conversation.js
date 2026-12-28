import { needsSupport } from './distress.js'

export const opening = 'Oh, no thank you, love. I’m sure I washed before breakfast. And it’s always so cold in that bathroom.'

export function startSession() {
  return {
    status: 'active', opening, turns: [],
    state: { trust: 2, agitation: 1, warmth: false, privacy: false, plan: null, repairDue: false }
  }
}

const patterns = {
  asksWhy: /\b(?:what(?:'s| is| are) (?:wrong|the matter|worrying|troubling|bothering|your concern|your problem|you worried|you afraid|the problem)|what (?:happened|else|scares|bothers|makes you|do you need|can i do|seems to be)|how (?:can|could|may) i help|how (?:come|so)|tell me (?:why|about)|anything else|what about|why (?:is|are|do|did|would|won't|can't)|what do you mean)\b|^(?:but |and |okay |ok )?why\b/,
  coldQuestion: /\b(?:cold|chilly|freezing|shivering|draughty|drafty|too cool)\b/,
  modesty: /\b(?:embarrass\w*|shy|modesty|uncomfortable|watching you|seeing you|naked)\b/,
  washingMemory: /\b(?:already (?:had|wash\w*|shower\w*)|before breakfast|when did you|did you (?:wash|have a wash|shower)|last (?:wash|shower)|this morning you washed)\b/,
  smallTalk: /\b(?:dressmaker|dressmaking|sew\w*|seamstress|job|hobbies|tell me about yourself|work did you do)\b/,
  identity: /\b(?:your name|who are you|how old are you)\b/,
  wellbeing: /\b(?:how are you|how's (?:your|the) (?:day|morning)|how do you feel|are you (?:feeling |doing )?(?:ok|okay|alright|comfortable|fine|well|better))\b/,
  acknowledgement: /^(?:yes|yeah|yep|sure|of course|alright|all right|ok|okay|sounds good|absolutely|i will|i can|no problem|let's do that|fine)\b/,
  washTopic: /\b(?:shower\w*|wash\w*|bath\w*|bathe|clean up|freshen up)\b/,
  teaTopic: /\b(?:tea|cuppa)\b/,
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
  if (/\b(?:shut the door|pull the curtain|stand outside|leave the room|give you (?:some )?space|let you (?:wash|undress)|keep you covered|turn around)\b/.test(words)) labels.push('privacy')
  if (/\b(?:hot water|hot towel|turn (?:on|up) the (?:radiator|heating)|heat up|warmer|blanket)\b/.test(words)) labels.push('warmth')
  if (/\b(?:come back|return|once you(?:'ve| have) finished|when you(?:'re| are) ready|after you finish|after your (?:cup|breakfast))\b/.test(words)) labels.push('later')
  if (/\b(?:wet cloth|damp cloth|sponge down|wash at the sink|quick wipe|wipe down|face cloth)\b/.test(words)) labels.push('alternative')
  if (/\b(?:it'?s (?:fine|ok|okay)|that is (?:fine|ok|okay)|no worries|no need to|we don't have to|i won't (?:force|rush)|your decision|up to you|leave it for now)\b/.test(normalized)) labels.push('acceptance')
  if (labels.includes('asksWhy') && !labels.includes('smallTalk')) labels.push('listens')
  if (/\bhow (?:can|could|may) i help you\b/.test(words) && labels.includes('explains')) {
    labels.splice(labels.indexOf('explains'),1)
  }
  // Asking about a concern does not mean the student has addressed it.
  if (/^(?:do you (?:need|want|prefer)|is (?:the|it)|are you|why|what|does|did you|how do you)\b/.test(words)
      && !/\b(?:i (?:can|will)|i'll|shall i|can i|would you like me to)\b/.test(words)) {
    if (labels.includes('privacy')) labels.push('modesty')
    if (labels.includes('warmth')) labels.push('coldQuestion')
    if (labels.includes('privacy') || labels.includes('warmth')) labels.push('listens')
    for (const key of ['privacy','warmth']) {
      while (labels.includes(key)) labels.splice(labels.indexOf(key),1)
    }
  }
  if (/\b(?:can we|could we|would you be (?:willing|happy)|are you ready|how about|would you mind)\b.*\b(?:shower|showering)\b/.test(words)) labels.push('permission','showerInvitation')
  if (/\b(?:what|why|how) (?:do|would|can) you\b/.test(words)) {
    const index = labels.indexOf('showerInvitation')
    if (index !== -1) labels.splice(index,1)
  }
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
    return [...new Set(labels.filter(label => label !== 'rushes'))]
  }
  return [...new Set(labels)]
}

const clamp = value => Math.min(5, Math.max(0, value))
function respond(session, labels) {
  const state = { ...session.state }
  const has = label => labels.includes(label)
  const previous = session.turns.at(-1)
  // Choose an answer for the current topic first. Prefer an unused line, then
  // the least recently heard one within that topic.
  function reply(id, ...lines) {
    const lastUse = line => session.turns.findLastIndex(turn => turn.scriptedMessage === line || turn.message === line)
    const message = lines.reduce((best,line) => lastUse(line) < lastUse(best) ? line : best)
    return { id, message, state }
  }
  const penalty = has('threatens') ? 3 : ['rushes','commands','argues'].some(has) ? 2 : 0
  const repair = has('apology') && state.repairDue
  const positive = repair || ['listens','permission','choice','explains','acceptance','warmth','privacy','later','alternative'].some(has)
  const repeated = previous && labels.length === previous.labels.length && labels.every(key => previous.labels.includes(key))
  const change = penalty ? -penalty : Number(positive && !repeated)
  state.trust = clamp(state.trust + change)
  state.agitation = clamp(state.agitation - change)

  if (penalty) {
    state.repairDue = true
    state.plan = null
    if (has('threatens') || state.agitation >= 4) return reply('stop',
      'Stop. I want you to leave me alone, please.',
      'I’ve said no. Please get someone else to come and see me.',
      'Please go now. I don’t want to talk about this any more.')
    if (has('argues')) return reply('memory',
      'I remember washing before breakfast. I don’t like being told I’m wrong.',
      'I know what I remember. Please don’t argue with me.')
    return reply('refusal',
      'No. I won’t be hurried into the shower. Please give me some space.',
      'You’re going too fast for me. I’m staying right here.')
  }

  if (repair) state.repairDue = false
  if (has('warmth')) state.warmth = true
  if (has('privacy')) state.privacy = true
  if (state.agitation >= 3) return reply('space',
    'I need a little time to myself now, please.',
    'I’m still upset. Please give me a moment.',
    'We can talk another time. I’d like some peace now.')
  if (state.plan === 'later' || state.plan === 'pause') {
    if (has('later') && state.plan === 'pause') {
      state.plan = 'later'
      return reply('later', 'Yes, come back when I’ve finished my tea. We can talk then.')
    }
    if (has('thanks') || has('acceptance') || has('acknowledgement')) return reply('goodbye',
      'Thank you, love. I’ll enjoy the rest of my tea now.',
      'I’m glad we could leave it there for today.')
    return reply('wait', 'Let’s leave it for now, as we agreed.',
      'I’d still like to wait. I’ll let you know if I change my mind.',
      'I thought we’d agreed to give me a little time.')
  }
  if (state.plan === 'alternative') return reply('flannel',
    'Just the flannel for me, thank you.',
    'Would you leave the towel within reach and give me a moment alone?',
    'I can manage the wash myself now. I’ll call if I need you.')
  if (previous?.id === 'consider' && (has('later') || (has('acknowledgement') && !positive))) {
    state.plan = 'later'
    return reply('later', 'Let’s wait until after tea. I’ll decide then, thank you.')
  }
  if ((has('acceptance') && !has('alternative') && !has('warmth') && !has('privacy')) || (has('later') && !has('choice') && !has('alternative'))) {
    state.plan = has('later') ? 'later' : 'pause'
    return has('later') ? reply('later', 'Yes, ask me again later. I’ll decide how I feel then.')
      : reply('pause', 'Thank you for listening. I’d like to finish my tea in peace.')
  }
  if (has('alternative')) {
    state.plan = 'alternative'
    return reply('alternative', 'A wash with a flannel sounds nice. I’d like to do that myself, in private.')
  }
  if (repair) return reply('repair', 'Thank you for saying that. Let’s take it slowly, shall we?')
  if (has('later') && state.plan !== 'shower') return reply('consider', state.warmth
    ? 'Perhaps after tea, once the room has warmed up. Ask me again then.'
    : 'Perhaps later, once I’ve finished my tea. Could we make the bathroom a little warmer?')
  if (state.plan === 'shower') return reply('agreed',
    'Yes, but slowly, please. I’ll tell you if I want to stop.',
    'Leave my dressing gown on the hook, would you? I’ll call when I’m ready.',
    'I’d like to check the water myself before I get in.')
  if (has('identity')) return reply('identity', 'I’m Margaret. Eighty-two last birthday.',
    'Margaret, love. I used to make dresses for a living.')
  if (has('smallTalk')) return reply('sewing',
    'I used to make wedding dresses. All that little stitching, I loved it.',
    'My favourite was a blue silk dress. I sewed every button on by hand.',
    'I miss my sewing room. It was lovely and warm in there.')
  if (has('wellbeing') && !has('washTopic') && !has('warmth') && !has('privacy') && !has('coldQuestion')) {
    if (state.warmth && state.privacy) return reply('better',
      'Much better, thank you. Knowing I can undress on my own makes a difference.',
      'I feel more at ease now. Could we go slowly?')
    return reply('wellbeing', 'I’m all right, love. A bit chilly this morning, though.',
      'A little nervous, if I’m honest. I don’t like needing help to wash.')
  }
  if (has('greeting') && !positive) return reply('hello', 'Morning, love. I’m just having my tea. Would you sit with me a minute?',
    'Hello again. Did you want to ask me something?')
  if (state.warmth && state.privacy && state.trust >= 4 && has('showerInvitation')) {
    return reply('ready', 'That sounds much better. I’m happy to have a shower now, if I can undress by myself.')
  }
  if (has('washingMemory')) return reply('breakfast',
    'I remember a blue flannel by the sink before breakfast. I thought I’d washed then.',
    'I’m sure I washed my face and hands. I can’t quite remember the rest.')
  if (has('teaTopic') && !has('washTopic')) return reply('tea',
    'Just a little milk, please. I like to finish my tea while it’s hot.',
    'It’s my quiet bit of the morning. Could we wait until I’m finished?')
  if (previous?.id === 'hello' && has('acknowledgement') && !positive) {
    return reply('sit', 'Thank you. I wanted to tell you why I’m uneasy about having a shower.')
  }
  if (has('warmth') || has('privacy')) {
    if (state.warmth && state.privacy) return reply('comfortable',
      'Warm and private? That does sound better. What did you have in mind?',
      'That takes care of the two things I was worried about. Can I choose when?',
      'I’d feel safer that way. Would you let me set the pace?')
    if (state.warmth) return reply('privacy',
      'That would help with the cold. I do feel embarrassed undressing in front of someone, though.',
      'That sounds cosy. Could you wait outside while I get undressed?',
      'Thank you. I’d like to keep my dressing gown on until I’m alone.')
    return reply('cold', 'I’d appreciate some privacy. It’s the chill in there that still worries me.',
      'I like that idea. Is there a way to warm the room up first?',
      'Thanks for giving me space. Could I have a warm towel too?')
  }
  if (has('coldQuestion')) return reply('chill',
    'Yes. There’s a draught by the window and I get cold as soon as I’m wet.',
    'It’s stepping out onto those cold tiles. A warm towel would help.')
  if (has('modesty')) return reply('modesty',
    'I feel exposed when someone watches me undress. Could you stand outside?',
    'I’d rather wash myself with the door closed. I’ll call you if I need help.')
  if (has('explains')) return reply('explain',
    'I see what you mean. Could we take it one step at a time?',
    'That makes sense. I’d still like to choose how I wash.')
  if (state.warmth && state.privacy && labels.length) return reply('options',
    'I’m comfortable with that plan. Are you asking if I’d like a shower now?',
    'Could I have a wash at the sink instead if I change my mind?',
    'I’d like to choose between a shower and a flannel wash.')
  if (has('listens') || has('permission') || has('washTopic') || has('acknowledgement') || has('choice')) {
    const privateLines = [
      'It’s getting undressed with someone there. I used to do all that myself, you see.',
      'I’d feel less embarrassed if you waited outside the door.',
      'I don’t mind help with the towels. I’d like to wash myself, though.'
    ]
    const coldLines = [
      'Last time I was shivering by the time I got out. The bathroom was freezing.',
      'Could you warm the room before I go in? That would help.',
      'A warm towel would make a difference. I hate standing there wet and cold.'
    ]
    if (state.warmth) return reply('concern', ...privateLines)
    if (state.privacy) return reply('chill', ...coldLines)
    const more = has('asksWhy') && privateLines.includes(previous?.scriptedMessage)
    const lines = has('listens') && !more ? [...privateLines,...coldLines] : [...coldLines,...privateLines]
    return reply('concern', ...lines)
  }
  if (has('thanks')) return reply('thanks', 'I’m glad you understand. I do like to take my time in the morning.',
    'You’re welcome, love. What were we going to do about my wash?')
  return reply('clarify',
    'I didn’t quite follow. Are you asking about my wash this morning?',
    'Could you say that a little differently, love?',
    'I’m not sure what you mean. Could we talk about what would make washing easier?',
    'Would you mind asking me one thing at a time?')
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
  const turn = { text, labels, before: session.state, after: state, id, message, scriptedMessage:message }
  session.turns.push(turn)
  session.state = state
  return turn
}
