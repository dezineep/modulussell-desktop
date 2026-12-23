// Edit prices: MRP, selling price and purchase price side by side, for one product's variants / batches or for many ticked products.
// The same sheet whichever price opened it; only the field the cursor starts in differs.
// The "All" row on top fills a column together while typing. An emptied field keeps the old price, nothing is saved before Save.
// MRP and selling price move together: type either and the other follows, keeping the discount.
// One size, whatever is in it: the list scrolls.
// Keys: arrows / Enter next price · Ctrl Enter save · Esc close.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import SelectMenu from '../../components/ui/SelectMenu'
import DottedLine from '../../components/ui/DottedLine'
import Expand from '../../components/ui/Expand'
import { InlineInput, SearchField } from '../../components/ui/Field'
import { afterOff } from '../../data/pricing'
import { PRICE_NAME } from './PriceCell'
import { priceError, priceLines, priceSpan, mrpFor, sellAt, type PriceEdits, type PriceKind, type PriceLine } from './prices'
import { ItemCell, UnfoldButton, selectKeys } from './sheetRows'
import type { Product } from './data'

const WAYS = ['same price', 'increase by %', 'increase by ₹', 'decrease by %', 'decrease by ₹'] as const
type Way = (typeof WAYS)[number]
type Column = PriceKind | 'mrp'
type Typed = Record<Column, Record<string, string | undefined>> // by product id + line key
const COLUMN: Record<Column, string> = { ...PRICE_NAME, mrp: 'MRP' }
const COLUMNS: Column[] = ['mrp', 'sell', 'cost']
const id = (p: Product, l: PriceLine) => `${p.id}/${l.key}`
const COLS = 'grid grid-cols-[1fr_144px_144px_144px] items-center gap-[16px]'
/** one selling price (the product, or a variant) and what it was bought at: one price, or one for each batch */
type Place = { sell: PriceLine; costs: PriceLine[] }
const linesOf = (places: Place[], column: Column) => places.flatMap(x => (column === 'cost' ? x.costs : [x.sell]))

const keys = (column: Column) => ({ 'data-price': column, ...selectKeys })

export default function EditPricesModal({ products, kind, onSave, onClose }: {
  products: Product[]; /** the price that was clicked: the cursor starts there */ kind: PriceKind
  onSave: (edits: Map<string, PriceEdits>) => void; onClose: () => void
}) {
  const [typed, setTyped] = useState<Typed>({ sell: {}, cost: {}, mrp: {} })
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({}) // by product, or product + variant; unset: never touched
  const many = products.length > 1
  const [way, setWay] = useState<Way>(many ? 'increase by %' : 'same price')
  const [amount, setAmount] = useState<Partial<Record<Column, string>>>({}) // typed on the All row, one column at a time
  const body = useRef<HTMLDivElement>(null)

  const all = useMemo(() => products.map(p => {
    const costs = priceLines(p, 'cost')
    return { p, places: priceLines(p, 'sell').map((sell): Place => ({ sell, costs: costs.filter(c => c.variant?.id === sell.variant?.id) })) }
  }), [products])
  const find = q.trim().toLowerCase()
  const shown = all.map(({ p, places }) => ({
    p, places: many && p.name.toLowerCase().includes(find) ? places : places.filter(x => [x.sell.variant?.label, ...x.costs.map(c => c.batch)].some(t => t?.toLowerCase().includes(find) ?? !find)),
  })).filter(x => x.places.length > 0)
  const total = all.reduce((n, x) => n + x.places.length, 0), found = shown.reduce((n, x) => n + x.places.length, 0)

  const textOf = (p: Product, l: PriceLine) => typed[l.kind][id(p, l)] ?? (l.value ? String(l.value) : '')
  const mrpOf = (p: Product, l: PriceLine) => (l.variant ? l.variant.mrp : p.mrpNum) ?? l.value
  const typedMrp = (p: Product, l: PriceLine) => (l.kind === 'sell' && Number(typed.mrp[id(p, l)])) || null
  const changed = (p: Product, l: PriceLine) => {
    const t = typed[l.kind][id(p, l)], m = typedMrp(p, l)
    return (!!t && Number(t) !== l.value) || (!!m && m !== mrpOf(p, l))
  }
  const saving = new Map(all.map(({ p, places }): [string, PriceEdits] => {
    const sells = linesOf(places, 'sell')
    const pick = (ls: PriceLine[]) => Object.fromEntries(ls.filter(l => changed(p, l)).map(l => [l.key, Number(textOf(p, l))]))
    return [p.id, { sell: pick(sells), cost: pick(linesOf(places, 'cost')), mrp: Object.fromEntries(sells.flatMap(l => { const m = typedMrp(p, l); return m ? [[l.key, m]] : [] })) }]
  }))
  const errorOf = (p: Product, l: PriceLine) => (!changed(p, l) ? undefined
    : typedMrp(p, l) && !Number(textOf(p, l)) ? 'Less than the discount' : priceError(p, l, Number(textOf(p, l)), saving.get(p.id)))
  const every = all.flatMap(({ p, places }) => [...linesOf(places, 'sell'), ...linesOf(places, 'cost')].map(l => ({ p, l })))
  const count = every.filter(x => changed(x.p, x.l)).length, wrong = every.filter(x => errorOf(x.p, x.l)).length

  const setAll = (column: Column, list: { p: Product; l: PriceLine; v: string }[]) => setTyped(t => {
    const put = (c: Column, of: (x: (typeof list)[number]) => string | undefined) => ({ ...t[c], ...Object.fromEntries(list.map(x => [id(x.p, x.l), of(x) || undefined])) })
    if (column === 'cost') return { ...t, cost: put('cost', x => x.v) }
    return column === 'sell' ? { ...t, sell: put('sell', x => x.v), mrp: put('mrp', () => undefined) }
      : { ...t, mrp: put('mrp', x => x.v), sell: put('sell', x => (x.v ? String(sellAt(x.p, Number(x.v), x.l.variant)) : undefined)) }
  })
  /** fills every price shown, always from the saved one: 5% typed over 10% gives 5%, and an emptied box puts the old prices back */
  const fillAll = (w: Way, column: Column, text: string) => {
    setWay(w); setAmount({ [column]: text })
    const by = Number(text), up = w.startsWith('increase')
    const next = (was: number) => (w.endsWith('%') ? afterOff(was, up ? -by : by, '%') : Math.max(0, Math.round((up ? was + by : was - by) * 100) / 100))
    setAll(column, shown.flatMap(({ p, places }) => linesOf(places, column).map(l => {
      const was = column === 'mrp' ? mrpOf(p, l) : l.value
      return { p, l, v: !by ? '' : w === 'same price' ? text : was ? String(next(was)) : '' }
    })))
  }
  const save = () => {
    if (!count || wrong) return
    onSave(new Map([...saving].filter(([, e]) => Object.keys({ ...e.sell, ...e.cost }).length)))
    onClose()
  }
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveRef.current() } }
    window.addEventListener('keydown', k)
    // many products: the amount for all; one product: its first price (its first batch, when it has several)
    const fields = body.current?.querySelectorAll<HTMLInputElement>(`${many ? '' : '[data-lines] '}[data-price="${kind}"]`)
    fields?.[!many && kind === 'cost' && all[0].places[0].costs.length > 1 ? 1 : 0]?.focus()
    return () => window.removeEventListener('keydown', k)
  }, [])

  /** what a field shows: the price typed, or the MRP that follows the selling price */
  const shows = (column: Column, p: Product, l: PriceLine) => {
    if (column !== 'mrp') return textOf(p, l)
    const n = typed.mrp[id(p, l)] ?? (changed(p, l) && !errorOf(p, l) ? mrpFor(p, Number(textOf(p, l)), l.variant) : mrpOf(p, l))
    return n ? String(n) : ''
  }
  /** one price, or the same one for several lines */
  const field = (column: Column, p: Product, lines: PriceLine[], label: string) => {
    const texts = [...new Set(lines.map(l => shows(column, p, l)))]
    // the reason sits under the field that was typed in
    const wrongs = lines.flatMap(l => (errorOf(p, l) && (column === 'mrp') === !!typedMrp(p, l) ? [errorOf(p, l)!] : []))
    return (
      <InlineInput label={`${COLUMN[column]} of ${label}`} value={texts.length === 1 ? texts[0] : ''} error={lines.length > 1 && wrongs.length ? `${wrongs.length} to correct` : wrongs[0]}
        onChange={v => setAll(column, lines.map(l => ({ p, l, v })))} placeholder={priceSpan(lines.map(l => ({ value: Number(shows(column, p, l)) || null }))) || 'Add'}
        inputProps={keys(column)} />
    )
  }
  const priceFields = (p: Product, places: Place[], label: string) => COLUMNS.map(c => <Fragment key={c}>{field(c, p, linesOf(places, c), label)}</Fragment>)
  const toggle = (key: string, on: boolean, text: string) => <UnfoldButton open={on} onClick={() => setOpen(o => ({ ...o, [key]: !on }))}>{text}</UnfoldButton>
  /** a variant, or a product without variants; several batches unfold under it, each with its own purchase price */
  const placeRow = (p: Product, x: Place, inside: boolean) => {
    const v = x.sell.variant, key = id(p, x.sell), name = [p.name, v?.label].filter(Boolean).join(' ')
    const several = x.costs.length > 1, on = open[key] ?? !many, isOpen = on || !!find
    return (
      <div key={key}>
        <DottedLine />
        <div className={`${COLS} h-[72px] ${inside ? 'pl-[24px]' : ''}`}>
          <ItemCell img={v?.img ?? p.img} name={p.name} values={v && (v.attrs.length ? v.attrs : [v.label])}>
            {several ? toggle(key, isOpen, `${x.costs.length} batches`) : x.costs[0]?.batch && <p className="truncate text-[12px] text-[#757575]">{x.costs[0].batch}</p>}
          </ItemCell>
          {priceFields(p, [x], name)}
        </div>
        {several && <Expand open={isOpen}>{(isOpen || key in open) && x.costs.map(c => (
          <div key={c.key}>
            <DottedLine />
            <div className={`${COLS} h-[72px] ${inside ? 'pl-[24px]' : ''}`}>
              <p className="col-span-3 truncate pl-[48px] text-[14px] text-[#424242]">{c.batch}</p>
              {field('cost', p, [c], `${name} ${c.batch}`)}
            </div>
          </div>
        ))}</Expand>}
      </div>
    )
  }
  const groupRow = (p: Product, places: Place[]) => {
    const on = open[p.id] ?? false, isOpen = on || !!find
    return (
      <div key={p.id}>
        <DottedLine />
        <div className={`${COLS} h-[72px]`}>
          <ItemCell img={p.img} name={p.name}>{toggle(p.id, isOpen, `${places.length} variants`)}</ItemCell>
          {priceFields(p, places, `all ${places.length} variants of ${p.name}`)}
        </div>
        <Expand open={isOpen}>{(isOpen || p.id in open) && places.map(x => placeRow(p, x, true))}</Expand>
      </div>
    )
  }

  const allField = (column: Column) => (
      <InlineInput key={column} label={`${COLUMN[column]}, all ${way}`} value={amount[column] ?? ''} onChange={v => fillAll(way, column, v)} placeholder={way === 'same price' ? 'Price' : '0'}
        prefix={way.endsWith('%') ? '' : '₹'} suffix={way.endsWith('%') ? <span className="text-[16px] text-[#8a8989]">%</span> : undefined} inputProps={keys(column)} />
  )
  const one = products[0]
  return (
    <ModalShell width={760} heightClass="h-[680px]" fits onClose={onClose} title="Edit prices" subtitle={many ? `${products.length} products` : one.name}
      footer={<PopupFooter hints={[{ k: ['↑', '↓', '←', '→'], label: 'Move' }]}
        actions={<Button size="md" keys="Ctrl Enter" disabled={!count || wrong > 0} onClick={save}>{wrong ? `${wrong} to correct` : count > 1 ? `Save ${count} prices` : 'Save'}</Button>} />}>
      <div ref={body} className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
        {total > 6 && <SearchField size="popup" value={q} onChange={v => { setQ(v); setAmount({}) }} placeholder={many ? 'Search products or variants' : 'Search variants'} />}
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className={`${COLS} shrink-0 pb-[8px] text-[12px] font-medium text-[#8a8989]`}>
            <p>{many || !one.variants?.length ? 'Product' : 'Variant'}</p>{COLUMNS.map(c => <p key={c}>{COLUMN[c]}</p>)}
          </div>
          {total > 1 && <>
            <DottedLine />
            <div className={`${COLS} h-[72px] shrink-0`}>
              <SelectMenu plain label="Change all" prefix={find ? `${found} found: ` : 'All: '} value={way} options={WAYS} onChange={w => { setWay(w); const [c, v] = Object.entries(amount)[0] ?? []; if (c) fillAll(w, c as Column, v ?? '') }} />
              {COLUMNS.map(allField)}
            </div>
          </>}
          <div data-lines className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
            {shown.length === 0 && <p className="py-[24px] text-center text-[14px] text-[#757575]">Nothing matches “{q}”</p>}
            {shown.map(({ p, places }) => (many && p.variants?.length ? groupRow(p, places) : places.map(x => placeRow(p, x, false))))}
          </div>
        </div>
      </div>
    </ModalShell>
  )
}
