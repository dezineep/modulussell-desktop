// Results (Figma 03a list 5599:55392, 03 grid 5601:55732, 03n 5600:55390, 03n-grid 5632:60334).
// The keyboard-highlighted row is lavender; its action reads "Add ⏎".
// With `picked` it is a tick list instead (offers · Choose products): a click ticks the product, no quantity.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import Badge from '../../../components/ui/Badge'
import Checkbox from '../../../components/ui/Checkbox'
import { InlineInput } from '../../../components/ui/Field'
import { LazyRows } from '../../../components/ui/LazyBlock'
import Price from '../../../components/ui/Price'
import ProductCard from '../../../components/ui/ProductCard'
import QtyInput from '../../../components/ui/QtyInput'
import Kbd from '../../../components/ui/Kbd'
import { batchCount, fmtWeight, type Cart } from '../data'
import type { Row } from './rows'

export type RowActions = { add: (r: Row) => void; inc: (r: Row) => void; dec: (r: Row) => void; set: (r: Row, n: number) => void; batches: (r: Row) => void }

/** Photo tile grid: as many per row as fit (also used by the Barcode scanner). */
const TILE_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] content-start gap-[8px]'
export const TILES = `${TILE_GRID} min-h-0 flex-[0_1_auto] overflow-y-auto slim-scrollbar edge-bar`

/** How many tiles sit in one grid row right now (↑ ↓ jump by it). */
export const tilesPerRow = (g: Element | null = document.querySelector('[data-tiles]')) => {
  return g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 1
}

/** rows of the list, and rows of photos, drawn together */
const BLOCK = 10, TILE_ROWS = 3
const ROW = 57, COST_ROW = 80 // px of a row; the taller one has room for a price box and what is wrong with it

/** How the photos are laid out now, so a block of them always ends on a full row. */
function useTileSize(box: RefObject<HTMLDivElement | null>, on: boolean) {
  const [size, setSize] = useState({ perRow: 6, height: 190 })
  useLayoutEffect(() => {
    if (!on || !box.current) return
    const measure = () => {
      const grid = box.current?.querySelector('[data-tiles]'), height = (grid?.firstElementChild as HTMLElement | null)?.offsetHeight
      if (grid && height) setSize(s => { const perRow = tilesPerRow(grid); return s.perRow === perRow && s.height === height ? s : { perRow, height } })
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [box, on])
  return size
}

/** Figma 03k: "3 batches" pill on rows with batch-wise stock; the selected row also shows its Space key. */
function BatchPill({ r, on, act }: { r: Row; on: boolean; act: RowActions }) {
  const n = batchCount(r.batches)
  if (!n) return null
  return (
    <span className="flex items-center gap-[8px]">
      <button type="button" title="Pick from stock (Space)" onClick={() => act.batches(r)}
        className={`press flex h-[24px] items-center rounded-[8px] px-[8px] text-body-small font-medium leading-[14px] text-brand whitespace-nowrap ${on ? 'bg-surface shadow-[inset_0_0_0_1px_var(--color-primary-180)]' : 'bg-brand-soft hover:bg-primary-160'}`}>{n} batches</button>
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

/** A product's purchase price while choosing what to buy. `onOpen`: several prices, changed in their own pop-up. */
export type RowCost = { name: string; value: string; per: string; error?: string; onChange?: (v: string) => void; onOpen?: () => void }

function CostField({ c, brief, onFocus }: { c: RowCost; /** red only: the reason shows elsewhere */ brief?: boolean; onFocus: () => void }) {
  const [typing, setTyping] = useState(false) // Esc then only leaves the box, it doesn't ask to discard
  return (
    <div data-esc-first={typing ? '' : undefined} className="w-full">
    <InlineInput label={`Purchase price of ${c.name}`} value={c.value} placeholder="Add" onChange={c.onChange} onClick={c.onOpen}
      error={brief ? undefined : c.error} invalid={!!c.error} suffix={<span className="shrink-0 whitespace-nowrap text-body-small leading-[normal] text-muted">{c.per}</span>}
      inputProps={{ 'data-price': 'cost', readOnly: !!c.onOpen, onFocus: e => { if (!c.onOpen) e.currentTarget.select(); setTyping(true); onFocus() }, onBlur: () => setTyping(false),
        onKeyDown: e => { if (c.onOpen && e.key === ' ') { e.preventDefault(); c.onOpen() } } }} />
    </div>
  )
}
const costText = (c: RowCost) => (c.value ? <>₹{c.value}<span className="text-body-small font-normal text-muted">{c.per}</span></> : <span className="text-body-small-plus font-normal text-placeholder">Not added</span>)

const HEAD = 'text-body-small font-medium leading-[14px] text-slate-540 whitespace-nowrap'

type ResultsProps = { rows: Row[]; hi: number; view: 'list' | 'grid'; onHover: (i: number) => void } & (
  | { cart: Cart; act: RowActions; variantMode: boolean; picked?: undefined; onPick?: undefined; cost?: undefined }
  | { picked: ReadonlySet<string>; onPick: (r: Row) => void; cost?: (key: string) => RowCost; cart?: undefined; act?: undefined; variantMode?: undefined }
)

export default function Results({ rows, cart, hi, view, variantMode = false, act, picked, onPick, cost, onHover }: ResultsProps) {
  const box = useRef<HTMLDivElement>(null)
  const tile = useTileSize(box, view === 'grid')
  const size = view === 'grid' ? tile.perRow * TILE_ROWS : BLOCK
  /** `draw` gets the place of its first row; a product's variants are few enough to have at once */
  const blocks = (height: (count: number) => number, draw: (rows: Row[], from: number) => React.ReactNode) => (
    <LazyRows count={rows.length} hi={hi} size={size} all={variantMode} height={height}>{(from, to) => draw(rows.slice(from, to), from)}</LazyRows>
  )
  // keep the highlighted row in view while arrowing
  useEffect(() => { box.current?.querySelector('[data-hi="true"]')?.scrollIntoView({ block: 'nearest' }) }, [hi, view])

  // photo tiles: as many per row as fit. A click on the photo or text adds the item; the quantity sits on the photo
  // only for the highlighted tile and for items already in the bill, so the photos stay clear.
  if (view === 'grid')
    return (
      <div ref={box} className="flex min-h-0 flex-[0_1_auto] flex-col gap-[8px] overflow-y-auto slim-scrollbar edge-bar">
        {blocks(count => Math.ceil(count / tile.perRow) * (tile.height + 8) - 8, (part, from) => <div data-tiles className={TILE_GRID}>{part.map((r, n) => {
          const i = from + n, on = i === hi
          const inBill = !!cart?.[r.key], c = cost?.(r.key)
          return (
            <ProductCard key={r.key} framed active={on} img={r.img} name={r.name} price={!c ? <Price {...r.price} stack="left" /> : c.error ? <span className="text-body-small text-danger">{c.error}</span> : costText(c)}
              onHover={() => onHover(i)} onClick={() => (act ? act.add(r) : onPick(r))}
              topLeft={act && batchCount(r.batches) > 0 && <BatchPill r={r} on={on} act={act} />}
              topRight={picked && <Checkbox value={picked.has(r.key)} onChange={() => onPick(r)} />}
              bottom={act ? (on || inBill) && <Action r={r} cart={cart} active={on} act={act} /> : c && picked.has(r.key) && <div className="w-full px-[8px]"><CostField c={c} brief onFocus={() => onHover(i)} /></div>}
              title={variantMode /* a picked product: its name is in the heading above */
                ? <span className="flex flex-wrap gap-[8px]">{r.badges.map(([t], idx) => <Badge key={`${t}-${idx}`} onTint={on} tone={on ? 'navy' : 'grey'}>{t}</Badge>)}</span>
                : undefined}
              meta={variantMode ? (r.stock[0] === 'Out' ? 'Out of stock' : `${r.stock[0].replace(' low', '')} left`) : r.badges[0][0]} />
          )
        })}</div>)}
      </div>
    )

  // Stock is wider when a row carries the batch pill (Figma 03k); Item flexes (min-w-0 flex-1) and every other column + In bill is shrink-0 so header and rows never drift apart.
  const pills = !!act && rows.some(r => batchCount(r.batches))
  // A picked product: its name is in the heading above, so the options take the name's place.
  const stockW = variantMode ? (pills ? 'w-[168px] shrink-0' : 'w-[104px] shrink-0') : pills ? 'w-[176px] tablet:w-[136px] tall:w-[80px] shrink-0' : 'w-[112px] tablet:w-[72px] shrink-0'
  const actW = 'w-[120px] shrink-0', numW = rows.length > 999 ? 'w-[32px] shrink-0' : 'w-[24px] shrink-0'
  return (
    // the header is pinned inside the scrolling list, so it gives up the same room to the scrollbar as the rows do
    <div ref={box} className="flex min-h-0 flex-[0_1_auto] scroll-pt-[30px] flex-col overflow-y-auto slim-scrollbar edge-bar">
      <div className="sticky -top-px z-[1] flex h-[30px] shrink-0 items-center gap-[8px] bg-surface px-[16px]">
        <span className={`${numW} ${HEAD}`}>#</span>
        <span className={`min-w-0 flex-1 ${HEAD}`}>{variantMode ? (rows[0]?.p.dims ?? []).join(' · ') : 'Item'}</span>
        {!variantMode && <span className={`w-[112px] tablet:hidden shrink-0 ${HEAD}`}>Variant</span>}
        <span className={`${stockW} ${HEAD}`}>Stock</span>
        <span className={`w-[128px] tablet:w-[112px] shrink-0 ${cost ? 'pl-[10px]' : 'text-right'} ${HEAD}`}>{cost ? 'Purchase price' : 'Price'}</span>
        <span className={`${actW} text-right ${HEAD}`}>{picked ? 'Chosen' : 'In bill'}</span>
      </div>
      {blocks(count => count * (cost ? COST_ROW : ROW), (part, from) => part.map((r, n) => {
        const i = from + n, on = i === hi
        const c = cost?.(r.key)
        const opens = !!r.p.variants && !r.unit // "2 variants": a click shows them, like +
        const badges = r.badges.map(([t, tone], idx) => <Badge key={`${t}-${idx}`} onTint={on} title={opens && act ? 'See variants' : undefined} onClick={opens && act ? () => act.add(r) : undefined} tone={tone === 'navy' ? 'navy' : tone === 'amber' ? 'amber' : 'grey'}>{t}</Badge>)
        return (
          <div key={r.key} data-hi={on} onMouseEnter={() => onHover(i)} onClick={onPick && (() => onPick(r))}
            className={`${onPick ? 'cursor-pointer ' : ''}flex shrink-0 items-center gap-[8px] px-[16px] ${c ? 'h-[80px]' : on ? 'h-[60px]' : 'h-[57px]'} ${on ? 'rounded-[12px] bg-brand-tint' : 'border-b border-default'}`}>
            <span className={`${numW} text-body-small-plus font-medium ${on ? 'text-brand' : 'text-placeholder'}`}>{i + 1}</span>
            <span className="flex min-w-0 flex-1 items-center gap-[8px]">
              <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={r.img} />
              {variantMode ? badges : <span title={r.name} className="line-clamp-2 text-body-medium-plus font-medium leading-[18px] text-default">{r.name}</span>}
            </span>
            {!variantMode && <span className="flex w-[112px] tablet:hidden shrink-0 gap-[8px] overflow-hidden">{badges}</span>}
            <span className={`flex ${stockW} items-center gap-[8px] tall:flex-col tall:items-start tall:gap-[4px] text-body-medium ${r.stock[1] === 'amber' ? 'text-warning' : r.stock[1] === 'red' ? 'text-danger-540' : 'text-slate-890'}`}>
              {/* fixed-width number so every batch pill starts in the same place */}
              <span className={pills ? 'w-[48px] shrink-0 whitespace-nowrap' : ''}>{r.stock[0]}</span>{act && <BatchPill r={r} on={on} act={act} />}
            </span>
            {c && picked?.has(r.key) ? <span className="w-[128px] tablet:w-[112px] shrink-0 cursor-auto" onClick={e => e.stopPropagation()}><CostField c={c} onFocus={() => onHover(i)} /></span>
              : c ? <span className="w-[128px] tablet:w-[112px] shrink-0 pl-[10px] text-body-medium-plus font-medium text-default">{costText(c)}</span>
              : <span className="w-[128px] tablet:w-[112px] shrink-0"><Price {...r.price} stack="right" className="text-body-medium-plus font-medium text-default" /></span>}
            <span className={`flex ${actW} justify-end`}>{act ? <Action r={r} cart={cart} active={on} act={act} /> : <Checkbox value={picked.has(r.key)} onChange={() => onPick(r)} />}</span>
          </div>
        )
      }))}
    </div>
  )
}
