const areas = [
  {
    title: 'Communication',
    strengths: {
      listens: 'You made room for Margaret to share what was troubling her.',
      explains: 'You gave a reason for the care you offered.',
      apology: 'You acknowledged the need to start again gently.',
      choice: 'You made the options clear.',
      greeting: 'You opened with a personal greeting.',
      permission: 'You invited a reply with a question.',
      acceptance: 'You acknowledged her answer.',
      later: 'You suggested a time to revisit the conversation.',
      warmth: 'You responded to her concern about the cold.'
    },
    risks: { argues: 'Avoid correcting her memory. Ask what she remembers about this morning.', rushes: 'Leave out the deadline. Ask what would make washing easier.', commands: 'Replace the instruction with an open question about her concerns.', threatens: 'Remove the consequence and listen to her reason for saying no.' },
    next: 'Ask what worries her most and give her time to answer.',
    more: 'Reflect one concern back in her own words before offering a solution.'
  },
  {
    title: 'Consent',
    strengths: {
      acceptance: 'You respected her right to decline.',
      later: 'You left the timing open for Margaret to decide.',
      alternative: 'You offered another way to wash.',
      choice: 'You gave her a choice about her care.',
      permission: 'You checked with her before going ahead.'
    },
    risks: { threatens: 'Remove the threat. Make it clear she can decline without consequences.', commands: 'Ask whether she wants help and wait for a clear yes.', rushes: 'Offer to return later and let her choose the time.', argues: 'Accept the refusal even when you remember things differently.' },
    next: 'Make it clear she can say no or ask you to return later.',
    more: 'Ask again before helping with any washing. Let her know she can change her mind.'
  },
  {
    title: 'Dignity',
    strengths: {
      privacy: 'You addressed privacy while undressing.',
      warmth: 'You took her physical comfort seriously.',
      acceptance: 'You respected her independence by accepting her answer.',
      alternative: 'You supported her independence with an alternative.',
      later: 'You made space for her morning routine.',
      listens: 'You treated her perspective as worth hearing.',
      choice: 'You let her have a say in her own routine.',
      apology: 'You took a step towards repairing trust.'
    },
    risks: { argues: 'Avoid testing her memory. Acknowledge that she feels she has washed.', threatens: 'Protect her independence. Ask what she would like to do herself.', commands: 'Give her space and ask how she would like to stay covered.', rushes: 'Protect her pace and offer a warm towel.' },
    next: 'Offer to step outside while she undresses and keep a towel within reach.',
    more: 'Ask which parts she would like to manage herself.'
  }
]

export function feedback(session) {
  if (session.status !== 'finished' || !session.turns.length) return []
  return areas.map(area => {
    const find = (rules, turns) => {
      for (const [key, note] of Object.entries(rules)) {
        const turn = turns.find(t => t.labels.includes(key))
        if (turn) return { quote: turn.text, note, key }
      }
    }
    const clean = session.turns.filter(t => !t.labels.some(k => Object.hasOwn(area.risks,k)))
    const good = find(area.strengths, clean)
    const risk = find(area.risks, session.turns)
    const quote = (good || risk || { quote:session.turns[0].text }).quote
    const built = { Communication:'listens', Consent:'acceptance', Dignity:'privacy' }[area.title]
    return {
      title: area.title,
      strength: good || { quote, note: 'No clear strength demonstrated in this area yet.' },
      improvement: risk || { quote, note: clean.some(t => t.labels.includes(built)) ? area.more : area.next }
    }
  })
}
