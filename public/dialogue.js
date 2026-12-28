// Only open conversation can be rewritten. Decisions, boundaries, apologies
// and trainer guidance use the exact local script and its dedicated audio.
const openTurns = new Set(['hello','sit','identity','sewing','wellbeing','tea',
  'concern','chill','modesty','breakfast','privacy','cold','comfortable',
  'better','clarify','thanks','explain','options'])

export function canGenerate(turn) {
  return openTurns.has(turn.id) && !turn.after.plan && !turn.after.repairDue
}

export async function personalise(session, controller) {
  const turn = session.turns.at(-1)
  if (!canGenerate(turn)) return
  const timeout = setTimeout(() => controller.abort(), 6500)
  try {
    const response = await fetch('/api/reply', {
      method:'POST', signal:controller.signal, headers:{'Content-Type':'application/json'},
      body:JSON.stringify({turns:session.turns.map(({text,message})=>({text,message}))})
    })
    if (response.status !== 200) return
    const {reply} = await response.json()
    if (!controller.signal.aborted && session.status === 'active' &&
        typeof reply === 'string' && reply.trim() && reply.length <= 240) {
      turn.message = reply
      turn.generated = true
    }
  } catch {
    // The local turn already contains a complete answer, including audio.
  } finally { clearTimeout(timeout) }
}
