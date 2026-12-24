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
  const play = document.startViewTransition(draw)
  play.ready.catch(() => {}) // a newer change took over: this one is drawn without playing
  await play.finished.catch(() => {})
  if (mine === turn) delete dataset.fade
}

let entering = 0
/** What appears now is fully drawn at once: its own entrance fades are skipped (data-page-enter in index.css). */
export function drawnAtOnce() {
  const d = document.documentElement
  d.setAttribute('data-page-enter', '')
  clearTimeout(entering)
  entering = window.setTimeout(() => d.removeAttribute('data-page-enter'), 600)
}

/** Another filter or order of a list: the old rows melt into the new ones, and rows in both stay still. */
export function melt(change: () => void) {
  void fade(() => { drawnAtOnce(); change() })
}
