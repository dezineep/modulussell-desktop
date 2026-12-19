// Results (Figma 03a list 5599:55392, 03 grid 5601:55732, 03n 5600:55390, 03n-grid 5632:60334).
// The keyboard-highlighted row is lavender with a navy 2px ring; its action reads "Add ⏎".
import { useEffect, useRef } from 'react'
import Badge from '../../../components/ui/Badge'
import QtyInput from '../../../components/ui/QtyInput'
import Kbd from '../../../components/ui/Kbd'
import { batchCount, fmtWeight, type Cart } from '../data'
import type { Row } from './rows'

export type RowActions = { add: (r: Row) => void; inc: (r: Row) => void; dec: (r: Row) => void; set: (r: Row, n: number) => void; batches: (r: Row) => void }

/** Figma 03k: "3 batches" pill on rows with batch-wise stock; the selected row also shows its Space key. */
function BatchPill({ r, on, act }: { r: Row; on: boolean; act: RowActions }) {
  const n = batchCount(r.batches)
  if (!n) return null
  return (
    <span className="flex items-center gap-[8px]">
      <button type="button" title="Pick from stock (Space)" onClick={() => act.batches(r)}
        className="press flex h-[24px] items-center rounded-[8px] bg-[#e9e9f4] px-[8px] text-[12px] font-medium leading-[14px] text-[#261f8e] whitespace-nowrap hover:bg-[#dcdcef]">{n} batches</button>
      {on && <Kbd>Space</Kbd>}
    </span>
  )
}

function Action({ r, cart, active, act }: { r: Row; cart: Cart; active: boolean; act: RowActions }) {
  const l = cart[r.key]
  if (l?.grams != null) {
    const w = fmtWeight(l.grams).split(' ')
    return <QtyInput weight={[w[0], w[1]]} onAdd={() => act.add(r)} />
  }
  return <QtyInput qty={r.p.variants && !r.unit ? 0 : l?.qty} active={active} onAdd={() => act.add(r)}
    onInc={() => act.inc(r)} onDec={() => act.dec(r)} onSet={n => act.set(r, n)} />
}

const HEAD = 'text-[12px] font-medium leading-[14px] text-[#737380] whitespace-nowrap'

export default function Results({ rows, cart, hi, view, variantMode, act, onHover }: {
  rows: Row[]; cart: Cart; hi: number; view: 'list' | 'grid'; variantMode: boolean; act: RowActions; onHover: (i: number) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  // keep the highlighted row in view while arrowing
  useEffect(() => { box.current?.querySelector('[data-hi="true"]')?.scrollIntoView({ block: 'nearest' }) }, [hi, view])

  if (view === 'grid')
    return (
      <div ref={box} className="grid min-h-0 flex-[0_1_auto] auto-rows-[80px] grid-cols-2 content-start gap-[8px] overflow-y-auto no-scrollbar">
        {rows.map((r, i) => {
          const on = i === hi
          return (
            <div key={r.key} data-hi={on} onMouseEnter={() => onHover(i)}
              className={`flex items-center gap-[8px] rounded-[16px] p-[8px] ${on ? 'bg-[#eeedfb] shadow-[inset_0_0_0_2px_#261f8e]' : 'bg-white shadow-[inset_0_0_0_1px_#e4e4e4]'}`}>
              <img alt="" className="block size-[56px] shrink-0 rounded-[12px] object-cover" src={r.img} />
              <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <p className="truncate text-[14px] font-medium leading-[17px] text-[#2b2b2b]">{r.name}</p>
                {variantMode
                  ? <span className="flex flex-wrap gap-[4px]">{r.badges.map(([t], idx) => <Badge key={`${t}-${idx}`}>{t}</Badge>)}</span>
                  : <p className="truncate text-[12px] leading-[14px] text-[#737380]">{r.badges[0][0]}</p>}
                <p className="text-[14px] font-medium leading-[17px] text-[#2b2b2b]">
                  {r.price}{variantMode && <span className="font-normal text-[#737380]"> · {r.stock[0] === 'Out' ? 'Out of stock' : `${r.stock[0].replace(' low', '')} in stock`}</span>}
                </p>
              </div>
              <BatchPill r={r} on={on} act={act} />
              <Action r={r} cart={cart} active={on} act={act} />
            </div>
          )
        })}
      </div>
    )

  // Stock is wider when a row carries the batch pill (Figma 03k); Item flexes (min-w-0 flex-1) and every other column + In bill is shrink-0 so header and rows never drift apart.
  const pills = rows.some(r => batchCount(r.batches))
  const varW = variantMode ? 'w-[304px] shrink-0' : 'w-[112px] shrink-0'
  const stockW = variantMode ? (pills ? 'w-[168px] shrink-0' : 'w-[104px] shrink-0') : pills ? 'w-[176px] shrink-0' : 'w-[112px] shrink-0'
  const actW = 'w-[120px] shrink-0'
  return (
    <div className="flex min-h-0 flex-[0_1_auto] flex-col">
      <div className="flex h-[30px] shrink-0 items-center gap-[8px] px-[16px]">
        <span className={`w-[24px] shrink-0 ${HEAD}`}>#</span>
        <span className={`min-w-0 flex-1 ${HEAD}`}>Item</span>
        <span className={`${varW} ${HEAD}`}>{variantMode ? (rows[0]?.p.dims ?? []).join(' · ') : 'Variant'}</span>
        <span className={`${stockW} ${HEAD}`}>Stock</span>
        <span className={`w-[80px] shrink-0 text-right ${HEAD}`}>Price</span>
        <span className={`${actW} text-right ${HEAD}`}>In bill</span>
      </div>
      <div ref={box} className="flex min-h-0 flex-[0_1_auto] flex-col overflow-y-auto no-scrollbar">
        {rows.map((r, i) => {
          const on = i === hi
          return (
            <div key={r.key} data-hi={on} onMouseEnter={() => onHover(i)}
              className={`flex shrink-0 items-center gap-[8px] px-[16px] ${on ? 'h-[60px] rounded-[12px] bg-[#eeedfb] shadow-[inset_0_0_0_2px_#261f8e]' : 'h-[57px] border-b border-[#e4e4e4]'}`}>
              <span className={`w-[24px] shrink-0 text-[13px] font-medium ${on ? 'text-[#261f8e]' : 'text-[#8c8c8c]'}`}>{i + 1}</span>
              <span className="flex min-w-0 flex-1 items-center gap-[8px]">
                <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={r.img} />
                <span className="truncate text-[15px] font-medium text-[#2b2b2b]">{r.name}</span>
              </span>
              <span className={`flex ${varW} gap-[8px] overflow-hidden`}>{r.badges.map(([t, tone], idx) => <Badge key={`${t}-${idx}`} onTint={on} tone={tone === 'navy' ? 'navy' : tone === 'amber' ? 'amber' : 'grey'}>{t}</Badge>)}</span>
              <span className={`flex ${stockW} items-center gap-[8px] text-[14px] ${r.stock[1] === 'amber' ? 'text-[#9a6200]' : r.stock[1] === 'red' ? 'text-[#d9363e]' : 'text-[#26262e]'}`}>
                {/* fixed-width number so every batch pill starts in the same place */}
                <span className={pills ? 'w-[48px] shrink-0 whitespace-nowrap' : ''}>{r.stock[0]}</span><BatchPill r={r} on={on} act={act} />
              </span>
              <span className="w-[80px] shrink-0 text-right text-[15px] font-medium text-[#2b2b2b]">{r.price}</span>
              <span className={`flex ${actW} justify-end`}><Action r={r} cart={cart} active={on} act={act} /></span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
