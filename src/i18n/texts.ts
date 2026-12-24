// Puts the text of one page element into the app's language. Vite makes every element of src/ through jsx-runtime.ts, which
// calls this; a file that must stay as typed (what prints, key caps) opts out with "@jsxImportSource react" on its first line.
import { Fragment } from 'react'
import { tr } from './i18n'

type Props = Record<string, unknown>
const isText = (c: unknown) => typeof c === 'string' || typeof c === 'number'

/** `{3} items` reaches us in pieces: they are read as one text, kept in the first piece so React sees the same places. */
function inRuns(list: unknown[]): unknown[] {
  const out = [...list]
  for (let i = 0; i < out.length; i++) {
    if (Array.isArray(out[i])) { out[i] = inRuns(out[i] as unknown[]); continue }
    if (!isText(out[i])) continue
    let end = i, text = ''
    while (end < out.length && (isText(out[end]) || out[end] == null || typeof out[end] === 'boolean')) { if (isText(out[end])) text += out[end]; end++ }
    out.fill('', i, end)
    out[i] = tr(text)
    i = end - 1
  }
  return out
}

export function inWords(type: unknown, props: Props): Props {
  if (typeof type !== 'string' && type !== Fragment) return props // a component passes its text on to an element
  const next = { ...props }
  for (const a of ['placeholder', 'title', 'aria-label', 'alt']) if (typeof next[a] === 'string') next[a] = tr(next[a])
  const { children } = next
  if (typeof children === 'string') next.children = tr(children)
  else if (Array.isArray(children)) next.children = inRuns(children)
  return next
}
