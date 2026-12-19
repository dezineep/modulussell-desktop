// Right bill panel (Figma 03a bill 5599:55650, empty 03h 5611:57105): lines, "N more items below", totals, Hold / Checkout.
import { useEffect, useRef, useState } from 'react'
import { HeldRow } from '../HeldOrdersModal'
import Badge from '../../../components/ui/Badge'
import Button from '../../../components/ui/Button'
import Kbd, { KbdHint } from '../../../components/ui/Kbd'
import QtyInput from '../../../components/ui/QtyInput'
import { byId, fmtWeight, lineTotal, rupees, type Cart } from '../data'

const EMPTY = '/figma/nb-empty-bill.svg'
const num = (s?: string) => (s ? Number(s.replace(/[^\d.]/g, '')) : 0)

export function billStats(cart: Cart) {
  const ids = Object.keys(cart)
  const pay = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
  // Items total is at MRP; the gap to the selling price is the Discount line
  const disc = ids.reduce((s, id) => {
    const l = cart[id], mrp = num(byId[id]?.mrp)
    return l.grams == null && mrp > l.unit ? s + (mrp - l.unit) * l.qty : s
  }, 0)
  return { ids, pay, disc, qty: ids.reduce((s, id) => s + (cart[id].grams != null ? 1 : cart[id].qty), 0) }
}

function Line({ id, cart, on, onInc, onDec, onSet, onWeight }: {
  id: string; cart: Cart; on: boolean; onInc: () => void; onDec: () => void; onSet: (n: number) => void; onWeight: () => void
}) {
  const l = cart[id], p = byId[id]
  // each option is its own pill (S · Maroon · Pique Cotton), same Badge as the product table
  const attrs = id.includes('~') ? p.tags.map(t => t[0]) : p.kind === 'single' ? [p.tags[0][0]] : []
  const w = l.grams != null ? fmtWeight(l.grams).split(' ') : null
  return (
    <div data-line={id} className={`flex shrink-0 gap-[8px] p-[8px] ${on ? 'rounded-[12px] bg-[#eeedfb] shadow-[inset_0_0_0_2px_#261f8e]' : 'border-b border-[#e4e4e4]'}`}>
      {/* the image box is as tall as the stepper, so image, name and stepper share one centre line */}
      <span className="flex h-[36px] shrink-0 items-center"><img alt="" className="block size-[32px] rounded-[8px] object-cover" src={p.img} /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <div className="flex h-[36px] items-center gap-[8px]">
          <p className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[17px] text-[#111]" title={p.name}>{p.name}</p>
          {w ? <QtyInput weight={[w[0], w[1]]} onAdd={onWeight} /> : <QtyInput qty={l.qty} onAdd={onInc} onInc={onInc} onDec={onDec} onSet={onSet} />}
        </div>
        <div className="flex items-center gap-[8px]">
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-[4px]">
            {attrs.map((t, i) => <Badge key={`${t}-${i}`}>{t}</Badge>)}
            <span className="whitespace-nowrap text-[12px] leading-[20px] text-[#5f5f5f]">{l.grams != null ? `${rupees(l.unit)}/kg` : `${rupees(l.unit)} each`}</span>
          </span>
          <span className="shrink-0 text-[14px] font-medium leading-[20px] text-[#111]">{rupees(lineTotal(l))}</span>
        </div>
      </div>
    </div>
  )
}

export default function BillPanel({ cart, focus, held, onInc, onDec, onSet, onWeight, onHold, onCheckout, onHeld, onGoToBill, onBackToProducts }: {
  cart: Cart
  /** Alt B: index of the keyboard-picked line, or -1 */
  focus: number
  held: number
  onInc: (id: string) => void; onDec: (id: string) => void; onSet: (id: string, n: number) => void; onWeight: (id: string) => void
  onHold: () => void; onCheckout: () => void; onHeld: () => void; onGoToBill: () => void; onBackToProducts: () => void
}) {
  const { ids, pay, disc, qty } = billStats(cart)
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
    <aside className="flex w-[400px] shrink-0 flex-col gap-[16px] border-l border-[#e4e4e4] pl-[24px]">
      <div className="flex h-[24px] shrink-0 items-center gap-[8px]">
        <p className="flex-1 truncate text-[18px] font-medium leading-[22px] text-[#2b2b2b]">
          Bill{!empty && <span> · {ids.length} item{ids.length > 1 ? 's' : ''} · {qty} qty</span>}
        </p>
        {!empty && (
          focus >= 0 ? <KbdHint k="Esc" label="Back to products" onClick={onBackToProducts} /> : <KbdHint k={['Alt', 'B']} label="Go to bill" onClick={onGoToBill} />
        )}
      </div>
      <HeldRow key={held} onOpen={onHeld} />

      {empty ? (
        <div className="flex flex-1 flex-col items-center gap-[8px] pt-[96px] text-center">
          <img alt="" className="mb-[8px] block h-[144px] w-[200px]" src={EMPTY} />
          <p className="text-[16px] font-medium leading-[20px] text-black">No items yet</p>
          <p className="text-[13px] leading-[16px] text-[#737380]">Type a product name, or press F4 to scan</p>
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div ref={list} className="flex min-h-0 flex-1 flex-col overflow-y-auto no-scrollbar">
            {ids.map((id, i) => (
              <Line key={id} id={id} cart={cart} on={i === focus} onInc={() => onInc(id)} onDec={() => onDec(id)} onSet={n => onSet(id, n)} onWeight={() => onWeight(id)} />
            ))}
          </div>
          {below > 0 && (
            <>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-white to-white/0" />
              <button type="button" onClick={onGoToBill}
                className="press absolute bottom-[8px] left-1/2 flex -translate-x-1/2 items-center gap-[8px] rounded-full bg-white py-[4px] pl-[16px] pr-[8px] text-[13px] font-medium text-[#261f8e] shadow-[inset_0_0_0_1px_#e4e4e4]">
                {below} more item{below > 1 ? 's' : ''} below<span className="flex gap-[4px]"><Kbd>Alt</Kbd><Kbd>B</Kbd></span>
              </button>
            </>
          )}
        </div>
      )}

      <div className={`flex shrink-0 flex-col gap-[16px] ${empty ? 'opacity-40' : ''}`}>
        <div className="flex flex-col gap-[8px] border-t border-[#e4e4e4] pt-[16px]">
          <p className="flex justify-between text-[14px] text-[#424242]"><span>Items total</span><span>{rupees(pay + disc)}</span></p>
          {disc > 0 && <p className="flex justify-between text-[14px] text-[#1e8e3e]"><span>Discount</span><span>− {rupees(disc)}</span></p>}
          <p className="flex justify-between text-[20px] font-medium leading-[24px] text-[#2b2b2b]"><span>To collect</span><span>{rupees(pay)}</span></p>
        </div>
        <div className="flex gap-[8px]">
          <div className="flex w-[120px] shrink-0 flex-col items-stretch gap-[8px] [&>:last-child]:self-center">
            <Button variant="secondary" fill disabled={empty} onClick={onHold}>Hold</Button>
            <KbdHint k={['Alt', 'H']} label="Hold" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-stretch gap-[8px] [&>:last-child]:self-center">
            <Button fill disabled={empty} onClick={onCheckout}>Checkout{!empty && ` · ${rupees(pay)}`}</Button>
            <KbdHint k={['Ctrl', 'Enter']} label="Checkout" />
          </div>
        </div>
      </div>
    </aside>
  )
}
