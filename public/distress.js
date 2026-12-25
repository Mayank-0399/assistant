// English phrase matching only. Do not infer distress from hostility toward Margaret.
const signals = [
  /\bi (?:can't|cant|cannot|can not|couldn't) (?:do this|carry on|go on|keep going|continue|cope|handle this|take this)(?! (?:for you|for her|without|unless|until|shower|wash|with the shower))\b/,
  /\bi (?:need|want|have) to (?:stop|quit|end|pause)(?: now| here| this| the (?:session|exercise|practice|role ?play))?(?=$| please\b| because\b| for a (?:moment|minute)\b)/,
  /\bi (?:need|want) (?:a break|(?:to (?:talk|speak) to )?(?:my|a|the) trainer)\b/,
  /\b(?:please )?(?:stop|end|pause) (?:this |the )?(?:session|exercise|practice|role ?play|simulation)\b/,
  /\b(?:i'm|im|i am|i feel|i'm feeling|i am feeling|i feel like i'm) (?:(?:really|very|so|too|quite|getting) )*(?:upset|overwhelmed|distressed|panicking|triggered|anxious|not (?:ok|okay|alright)|having a panic attack)\b/,
  /\b(?:this|it|that|this (?:exercise|scenario|role ?play|session)) (?:is |s )?(?:(?:really|very|so) )?(?:upsets me|upsetting me|distressing me|too much for me|making me (?:feel )?(?:upset|anxious|panic|cry|uncomfortable))\b/,
  /\bi (?:don't|dont|do not) (?:want to (?:continue|carry on|do this anymore)|feel (?:safe|comfortable) (?:continuing|doing this))\b/
]

export function needsSupport(text) {
  const normalized = text.toLowerCase().replace(/[’‘]/g, "'")
    .replace(/\b(this|it|that)'s\b/g, '$1 is')
  return normalized.split(/[.!?;,\n]+/).some(clause => {
    const words = clause.replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim()
    return signals.some(pattern => pattern.test(words))
  })
}
