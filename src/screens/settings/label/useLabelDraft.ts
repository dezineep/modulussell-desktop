// The design being edited, with undo and redo. Nothing is saved until Save design.
import { useRef, useState } from 'react'
import type { LabelDesign, LabelItem, LabelItemKey } from './labelData'

type Change = (d: LabelDesign) => LabelDesign
type History = { past: LabelDesign[]; now: LabelDesign; next: LabelDesign[] }

export function useLabelDraft(saved: LabelDesign) {
  const [h, setH] = useState<History>({ past: [], now: saved, next: [] })
  const last = useRef({ key: '', at: 0 })
  const before = useRef<LabelDesign | null>(null)

  /** One undo step. Changes with the same `key` close together (typing a word, holding an arrow) are one step. */
  const change = (fn: Change, key = '') => {
    const at = performance.now()
    const joins = !!key && key === last.current.key && at - last.current.at < 800
    last.current = { key, at }
    setH(x => ({ past: joins && x.past.length ? x.past : [...x.past, x.now].slice(-50), now: fn(x.now), next: [] }))
  }
  /** While dragging: shown at once, one undo step for the whole drag (see `drop`). */
  const live = (fn: Change) => { before.current ??= h.now; setH(x => ({ ...x, now: fn(x.now) })) }
  const drop = () => {
    const from = before.current
    before.current = null
    if (from) setH(x => (x.now === from ? x : { past: [...x.past, from].slice(-50), now: x.now, next: [] }))
  }
  const undo = () => setH(x => (x.past.length ? { past: x.past.slice(0, -1), now: x.past[x.past.length - 1], next: [x.now, ...x.next] } : x))
  const redo = () => setH(x => (x.next.length ? { past: [...x.past, x.now], now: x.next[0], next: x.next.slice(1) } : x))

  return { design: h.now, change, live, drop, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0 }
}

export type LabelDraft = ReturnType<typeof useLabelDraft>

export const withItem = (d: LabelDesign, id: LabelItemKey, p: Partial<LabelItem> | ((i: LabelItem) => Partial<LabelItem>)): LabelDesign =>
  ({ ...d, items: d.items.map(i => (i.id === id ? { ...i, ...(typeof p === 'function' ? p(i) : p) } : i)) })

const half = (n: number) => Math.round(n * 2) / 2
export const nudge = (d: LabelDesign, id: LabelItemKey, dx: number, dy: number) => withItem(d, id, i => ({ x: half(i.x + dx), y: half(i.y + dy) }))
export const clampSize = (n: number) => Math.min(200, Math.max(50, Math.round(n / 5) * 5))
export const resize = (d: LabelDesign, id: LabelItemKey, by: number) => withItem(d, id, i => ({ sizePct: clampSize(i.sizePct + by) }))
export const clampWidth = (n: number) => Math.min(100, Math.max(40, Math.round(n / 5) * 5))
export const widen = (d: LabelDesign, id: LabelItemKey, by: number) => withItem(d, id, i => ({ widthPct: clampWidth(i.widthPct + by) }))
