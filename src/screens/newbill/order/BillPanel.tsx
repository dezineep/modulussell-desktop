// Right bill panel (Figma 03a bill 5599:55650, empty 03h 5611:57105): lines, "N more items below", totals, Hold / Checkout.
import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ui/Button'
import { KbdHint, Keys } from '../../../components/ui/Kbd'
import QtyInput from '../../../components/ui/QtyInput'
import { gstOf } from '../gst'
import { byId, fmtWeight, linePrice, lineTotal, lineWas, rupees, type Cart } from '../data'

const EMPTY = '/figma/nb-empty-bill.svg'

export function billStats(cart: Cart) {
  const ids = Object.keys(cart).reverse() // newest line on top
  const pay = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
  // Items total is at MRP; the gap to the selling price is the Discount line
  const disc = ids.reduce((s, id) => {
    const l = cart[id], was = lineWas(byId[id], l.unit)
    return was ? s + lineTotal({ ...l, unit: was }) - lineTotal(l) : s
  }, 0)
  const gst = gstOf(cart).added // items priced without GST
  return { ids, pay: pay + gst, gst, disc, qty: ids.reduce((s, id) => s + (cart[id].grams != null ? 1 : cart[id].qty), 0) }
}

function Line({ id, cart, on, onInc, onDec, onSet, onWeight }: {
  id: string; cart: Cart; on: boolean; onInc: () => void; onDec: () => void; onSet: (n: number) => void; onWeight: () => void
}) {
  const l = cart[id], p = byId[id]
  const { price, was, off } = linePrice(p, l)
  // options (S · Maroon · Pique Cotton) and the by-amount tag show as one grey line
  // a line picked from one batch (Space · Pick from stock) also shows its batch no.
  const [, batch] = id.split('@')
  const attrs = [...(id.includes('~') ? p.tags.map(t => t[0]) : p.kind === 'single' ? [p.tags[0][0]] : []), ...(batch ? [batch] : [])]
  const w = l.grams != null ? fmtWeight(l.grams).split(' ') : null
  return (
    // balanced line: 48px photo centred | name / options / each-price (3 short lines) | stepper over total — both columns ~56px tall
    <div data-line={id} className={`flex shrink-0 items-center gap-[16px] p-[8px] ${on ? 'rounded-[12px] bg-[#eeedfb]' : 'border-b border-[#e4e4e4]'}`}>
      <img alt="" className="block size-[48px] shrink-0 rounded-[8px] object-cover" src={p.img} />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="truncate text-[14px] font-medium leading-[17px] text-[#111]" title={p.name}>{p.name}</p>
        {/* options as one line, truncated as a whole (S · Ivory · Pique Cotton) — no half-cut pills */}
        {attrs.length > 0 && <p className="truncate text-[12px] leading-[15px] text-[#5f5f5f]" title={attrs.join(' · ')}>{attrs.join(' · ')}</p>}
        <p className="flex gap-[4px] whitespace-nowrap text-[12px] leading-[15px] text-[#8c8c8c]">
          <span>{price}{l.grams == null && ' each'}</span>{was && <span className="line-through">{was}</span>}{off && <span className="font-medium text-[#1e8e3e]">{off}</span>}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-[8px]">
        {w ? <QtyInput weight={[w[0], w[1]]} onAdd={onWeight} /> : <QtyInput qty={l.qty} onAdd={onInc} onInc={onInc} onDec={onDec} onSet={onSet} />}
        <span className="text-[14px] font-medium leading-[17px] text-[#111]">{rupees(lineTotal(l))}</span>
      </div>
    </div>
  )
}

export default function BillPanel({ cart, focus, onInc, onDec, onSet, onWeight, onHold, onCheckout, onGoToBill, onBackToProducts }: {
  cart: Cart
  /** Alt B: index of the keyboard-picked line, or -1 */
  focus: number
  onInc: (id: string) => void; onDec: (id: string) => void; onSet: (id: string, n: number) => void; onWeight: (id: string) => void
  onHold: () => void; onCheckout: () => void; onGoToBill: () => void; onBackToProducts: () => void
}) {
  const { ids, pay, gst, disc, qty } = billStats(cart)
  const list = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(0)
  // "N more items below": lines whose top edge is past the visible area
  useEffect(() => {
    const el = list.current
    if (!el) return setBelow(0)
    const measure = () => setBelow([...el.children].filter(c => (c as HTMLElement).offsetTop + 36 > el.scrollTop + el.clientHeight).length)
    measure()
    el.addEventListener('scroll', measure)
    return () => el.removeEventListener('scroll', measure)
  }, [cart])
  useEffect(() => { if (focus >= 0) list.current?.children[focus]?.scrollIntoView({ block: 'nearest' }) }, [focus])
  const empty = ids.length === 0

  return (
    <aside className="flex w-[432px] tablet:w-[368px] tall:w-[336px] shrink-0 flex-col gap-[16px] border-l border-[#e4e4e4] pl-[24px]">
      <div className="flex h-[24px] shrink-0 items-center gap-[8px]">
        <p className="flex-1 truncate text-[18px] font-medium leading-[22px] text-[#2b2b2b]">
          Bill{!empty && <span> · {ids.length} item{ids.length > 1 ? 's' : ''} · {qty} qty</span>}
        </p>
        {!empty && (
          focus >= 0 ? <KbdHint k="Tab" label="Back to products" onClick={onBackToProducts} /> : <KbdHint k="Tab" label="Go to bill" onClick={onGoToBill} />
        )}
      </div>

      {empty ? (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-[8px] overflow-hidden text-center">
          {/* above a tablet's keyboard this gap goes first, then the picture gets smaller */}
          <div className="min-h-0 shrink-[99] basis-[88px]" />
          <img alt="" className="mb-[8px] block h-[144px] min-h-0 w-[200px] object-contain" src={EMPTY} />
          <p className="shrink-0 text-[16px] font-medium leading-[20px] text-black">No items yet</p>
          <p className="shrink-0 text-[13px] leading-[16px] text-[#737380]">Type a product name<span data-kbd>, or press Alt S to scan</span></p>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div ref={list} className="flex min-h-0 flex-1 flex-col overflow-y-auto slim-scrollbar edge-bar">
            {ids.map((id, i) => (
              <Line key={id} id={id} cart={cart} on={i === focus} onInc={() => onInc(id)} onDec={() => onDec(id)} onSet={n => onSet(id, n)} onWeight={() => onWeight(id)} />
            ))}
          </div>
          {below > 0 && (
            <>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-white to-white/0" />
              <button type="button" onClick={onGoToBill}
                className="press absolute bottom-[8px] left-1/2 flex -translate-x-1/2 items-center gap-[8px] rounded-full bg-white py-[4px] pl-[16px] pr-[8px] text-[13px] font-medium text-[#261f8e] shadow-[inset_0_0_0_1px_#e4e4e4]">
                {below} more item{below > 1 ? 's' : ''} below<Keys k="Tab" />
              </button>
            </>
          )}
        </div>
      )}

      <div className={`flex shrink-0 flex-col gap-[16px] ${empty ? 'opacity-40' : ''}`}>
        <div className="flex flex-col gap-[8px] border-t border-[#e4e4e4] pt-[16px]">
          {/* Items total and Discount only when there is a discount or GST on top; otherwise they would repeat To collect */}
          {disc + gst > 0 && <>
            <p className="flex justify-between text-[14px] text-[#424242]"><span>Items total</span><span>{rupees(pay - gst + disc)}</span></p>
            {disc > 0 && <p className="flex justify-between text-[14px] text-[#1e8e3e]"><span>Discount</span><span>− {rupees(disc)}</span></p>}
            {gst > 0 && <p className="flex justify-between text-[14px] text-[#424242]"><span>GST added</span><span>{rupees(gst)}</span></p>}
          </>}
          <p className="flex justify-between text-[20px] font-medium leading-[24px] text-[#2b2b2b]"><span>To collect</span><span>{rupees(pay)}</span></p>
        </div>
        {/* Hold (outlined) and Checkout sit side by side. Checkout carries no amount: To collect sits right above it,
            and a ₹10,000+ total would push the label and its keys out of the narrow panel */}
        <div className="flex items-center gap-[8px] tall-no-keys">
          <Button variant="secondary" keys="Alt H" disabled={empty} onClick={onHold}>Hold</Button>
          <Button fill disabled={empty} keys="Ctrl Enter" onClick={onCheckout}>Checkout</Button>
        </div>
      </div>
    </aside>
  )
}
