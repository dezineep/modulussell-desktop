// One smooth change of the whole screen: the old picture melts into the new one (View Transitions).
// Where a browser can't, or less motion was asked for, the change is simply made.
import { flushSync } from 'react-dom'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
let turn = 0

/** `how`: put on <html data-fade> while it plays, for a motion of its own (index.css): 'next' / 'back' = steps slide sideways */
export async function fade(change: () => void, how?: 'next' | 'back') {
  const draw = () => flushSync(change)
  if (!document.startViewTransition || calm.matches) return draw()
  const mine = ++turn, { dataset } = document.documentElement
  if (how) dataset.fade = how
  else delete dataset.fade
  await document.startViewTransition(draw).finished.catch(() => {})
  if (mine === turn) delete dataset.fade
}
