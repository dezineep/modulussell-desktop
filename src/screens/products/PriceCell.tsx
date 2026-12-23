// Selling price / Purchase price on a Products row: typed straight in. Enter or ↓ saves and goes to the next product, ↑ to the one above,
// ← → (or E / R) switch between the two prices, ← from the first goes back to the row. Leaving the field saves too, Esc puts the old price back. Variants and batches have a price each, so there the field opens Edit prices.
import { useRef, useState, type KeyboardEvent } from 'react'
import { InlineInput } from '../../components/ui/Field'
import useScanBurst from '../../components/useScanBurst'
import type { Product } from './data'
import { isSinglePrice, priceError, priceLines, priceSpan, type PriceKind } from './prices'

export const PRICE_NAME: Record<PriceKind, string> = { sell: 'Selling price', cost: 'Purchase price' }

/** The same field one product up or down. */
export const focusPrice = (row: number, kind: PriceKind) => {
  const el = document.querySelector<HTMLInputElement>(`[data-prow="${row}"] [data-price="${kind}"]`)
  el?.focus()
  return !!el && document.activeElement === el // Purchase price is hidden on an upright tablet
}

/** ← → with the cursor at that end of the text, or E / R: the other price of the row. `leave` saves, false = a wrong price keeps the cursor. */
const sideways = (e: KeyboardEvent<HTMLInputElement>, row: number, kind: PriceKind, leave = () => true) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return false
  const el = e.currentTarget, whole = el.readOnly, key = e.key.toLowerCase()
  const to = key === 'e' || (key === 'arrowleft' && (whole || el.selectionStart === 0)) ? 'sell'
    : key === 'r' || (key === 'arrowright' && (whole || el.selectionEnd === el.value.length)) ? 'cost' : null
  if (!to) return false
  e.preventDefault()
  if (to !== kind) { if (leave()) focusPrice(row, to) }
  else if (key === 'arrowleft' && leave()) el.blur()
  return true
}

export type PriceCellActions = {
  onSavePrice: (p: Product, kind: PriceKind, n: number) => void
  onOpenPrices: (p: Product, kind: PriceKind) => void
  /** a wrong price was left behind: the old one stays */
  onPriceRefused: (kind: PriceKind, why: string) => void
  /** a barcode scanned while the cursor is in a price */
  onScan: (code: string) => void
}

export default function PriceCell({ p, kind, row, onFocus, onSavePrice, onOpenPrices, onPriceRefused, onScan }: PriceCellActions & {
  p: Product; kind: PriceKind; row: number; onFocus: () => void
}) {
  const [text, setText] = useState<string | null>(null)
  const typed = useRef<string | null>(null) // read by blur, which fires before the next render
  const put = (v: string | null) => { typed.current = v; setText(v) }
  const scan = useScanBurst(code => { put(null); onScan(code) })
  const lines = priceLines(p, kind)
  const per = <span className="shrink-0 whitespace-nowrap text-[12px] leading-[normal] text-[#8a8989]">/{p.unit}</span>
  const label = `${PRICE_NAME[kind]} of ${p.name}`

  if (!isSinglePrice(lines)) {
    const move = (e: KeyboardEvent, to: number) => { e.preventDefault(); focusPrice(to, kind) }
    return (
      <InlineInput label={`${label}, ${lines.length} prices`} value={priceSpan(lines)} placeholder="Add" onClick={() => onOpenPrices(p, kind)}
        suffix={per}
        inputProps={{ 'data-price': kind, readOnly: true, onFocus,
          onKeyDown: e => {
            if (sideways(e, row, kind)) return
            if (e.key === 'ArrowDown') move(e, row + 1)
            else if (e.key === 'ArrowUp') move(e, row - 1)
            else if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.blur() }
            else if (/^(Enter| |\d)$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); onOpenPrices(p, kind) }
          } }} />
    )
  }

  const old = lines[0].value
  const error = text ? priceError(p, lines[0], Number(text)) : undefined
  /** false: a wrong price, still in the field */
  const save = () => {
    const v = typed.current
    if (!v) { put(null); return true } // emptied: the old price stays
    if (priceError(p, lines[0], Number(v))) return false
    put(null)
    if (Number(v) !== old) onSavePrice(p, kind, Number(v))
    return true
  }
  return (
      <InlineInput label={label} value={text ?? (old ? String(old) : '')} placeholder="Add" error={error} suffix={per}
        onChange={v => { scan.typed(v, text ?? ''); put(v) }}
        inputProps={{ 'data-price': kind,
          onFocus: e => { e.currentTarget.select(); onFocus() },
          onBlur: () => { if (!save()) { onPriceRefused(kind, priceError(p, lines[0], Number(typed.current))!); put(null) } },
          onKeyDown: e => {
            if (sideways(e, row, kind, save)) return
            const d = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
            if (d) { e.preventDefault(); if (save() && !focusPrice(row + d, kind)) e.currentTarget.blur() }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); put(null); e.currentTarget.blur() }
          } }} />
  )
}
