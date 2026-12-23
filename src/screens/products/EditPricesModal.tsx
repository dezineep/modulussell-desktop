// Edit prices: selling price and purchase price of one product's variants / batches, or of many ticked products, on one sheet.
// Every price has its own field; The "All…" row on top fills them together while typing. An emptied field keeps the old price, nothing is saved before Save.
// MRP and selling price move together: type either and the other follows, keeping the discount.
// The sheet is one size, whatever is in it: the list scrolls.
// Keys: ↑ ↓ / Enter next price · Ctrl Enter save · Esc close.
import { useEffect, useMemo, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import SelectMenu from '../../components/ui/SelectMenu'
import DottedLine from '../../components/ui/DottedLine'
import Expand from '../../components/ui/Expand'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { InlineInput, SearchField } from '../../components/ui/Field'
import { afterOff } from '../../data/pricing'
import { Thumb, ValueChips } from './addproduct/variants/bits'
import { PRICE_NAME } from './PriceCell'
import { isSinglePrice, priceError, priceLines, priceSpan, mrpFor, sellAt, type PriceEdits, type PriceKind, type PriceLine } from './prices'
import type { Product } from './data'

const WAYS = ['same price', 'increase by %', 'increase by ₹', 'decrease by %', 'decrease by ₹'] as const
type Way = (typeof WAYS)[number]
type Column = PriceKind | 'mrp'
type Typed = Record<Column, Record<string, string | undefined>> // by product id + line key
const COLUMN: Record<Column, string> = { ...PRICE_NAME, mrp: 'MRP' }
const id = (p: Product, l: PriceLine) => `${p.id}/${l.key}`
const COLS = 'grid grid-cols-[1fr_160px_160px] items-center gap-[24px]'

export default function EditPricesModal({ products, kind: first, onSave, onClose }: {
  products: Product[]; kind: PriceKind
  onSave: (edits: Map<string, PriceEdits>) => void; onClose: () => void
}) {
  const [kind, setKind] = useState(first)
  const [typed, setTyped] = useState<Typed>({ sell: {}, cost: {}, mrp: {} })
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({}) // unset: never opened
  const many = products.length > 1
  const [way, setWay] = useState<Way>(many ? 'increase by %' : 'same price')
  const [amount, setAmount] = useState<Partial<Record<Column, string>>>({}) // typed on the All row, one column at a time
  const body = useRef<HTMLDivElement>(null)

  const all = useMemo(() => products.map(p => ({ p, lines: { sell: priceLines(p, 'sell'), cost: priceLines(p, 'cost') } })), [products])
  const find = q.trim().toLowerCase()
  const shown = all.map(({ p, lines }) => ({
    p, lines: many && p.name.toLowerCase().includes(find) ? lines[kind] : lines[kind].filter(l => `${l.variant?.label ?? ''} ${l.batch ?? ''}`.toLowerCase().includes(find)),
  })).filter(x => x.lines.length > 0)
  const total = all.reduce((n, x) => n + x.lines[kind].length, 0), found = shown.reduce((n, x) => n + x.lines.length, 0)

  const textOf = (p: Product, l: PriceLine) => typed[l.kind][id(p, l)] ?? (l.value ? String(l.value) : '')
  const mrpOf = (p: Product, l: PriceLine) => (l.variant ? l.variant.mrp : p.mrpNum) ?? l.value
  const typedMrp = (p: Product, l: PriceLine) => (l.kind === 'sell' && Number(typed.mrp[id(p, l)])) || null
  const changed = (p: Product, l: PriceLine) => {
    const t = typed[l.kind][id(p, l)], m = typedMrp(p, l)
    return (!!t && Number(t) !== l.value) || (!!m && m !== mrpOf(p, l))
  }
  const saving = new Map(all.map(({ p, lines }): [string, PriceEdits] => {
    const pick = (ls: PriceLine[]) => Object.fromEntries(ls.filter(l => changed(p, l)).map(l => [l.key, Number(textOf(p, l))]))
    return [p.id, { sell: pick(lines.sell), cost: pick(lines.cost), mrp: Object.fromEntries(lines.sell.flatMap(l => { const m = typedMrp(p, l); return m ? [[l.key, m]] : [] })) }]
  }))
  const errorOf = (p: Product, l: PriceLine) => (!changed(p, l) ? undefined
    : typedMrp(p, l) && !Number(textOf(p, l)) ? 'Less than the discount' : priceError(p, l, Number(textOf(p, l)), saving.get(p.id)))
  const every = all.flatMap(({ p, lines }) => [...lines.sell, ...lines.cost].map(l => ({ p, l })))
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
    setAll(column, shown.flatMap(({ p, lines }) => lines.map(l => {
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
    // many products: the amount for all; one product: its first price
    ;[...body.current?.querySelectorAll<HTMLInputElement>('[data-first] input') ?? []].pop()?.focus()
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
        inputProps={{ onFocus: e => e.currentTarget.select() }} />
    )
  }
  /** Purchase price only: the selling price beside it, to compare */
  const sellText = (p: Product, lines: PriceLine[]) => {
    const span = priceSpan(all.find(x => x.p === p)!.lines.sell.filter(s => lines.some(l => l.variant?.id === s.variant?.id)).map(s => ({ value: Number(textOf(p, s)) || null })))
    return <p className="text-[14px] text-[#424242]">{span ? `₹${span}` : '—'}</p>
  }
  const cells = (p: Product, lines: PriceLine[], label: string) => (
    <>{kind === 'sell' ? field('mrp', p, lines, label) : sellText(p, lines)}{field(kind, p, lines, label)}</>
  )
  const lineRow = (p: Product, l: PriceLine, inside: boolean, first = false) => (
    <div key={l.key} data-first={first || undefined}>
      <DottedLine />
      <div className={`${COLS} h-[72px] ${inside ? 'pl-[24px]' : ''}`}>
        <div className="flex min-w-0 items-center gap-[8px]">
          <Thumb src={l.variant?.img ?? p.img ?? undefined} />
          <div className="flex min-w-0 flex-col gap-[4px]">
            {l.variant && <ValueChips values={l.variant.attrs.length ? l.variant.attrs : [l.variant.label]} />}
            {l.batch && <p className={`truncate ${l.variant ? 'text-[12px] text-[#757575]' : 'text-[14px] text-black'}`}>{l.batch}</p>}
            {!l.variant && !l.batch && <p className="truncate text-[14px] text-black">{p.name}</p>}
          </div>
        </div>
        {cells(p, [l], [p.name, l.variant?.label, l.batch].filter(Boolean).join(' '))}
      </div>
    </div>
  )
  const groupRow = (p: Product, lines: PriceLine[]) => {
    const on = open[p.id] ?? false, isOpen = on || !!find
    const what = lines.some(l => l.batch) ? 'batches' : 'variants'
    return (
      <div key={p.id}>
        <DottedLine />
        <div className={`${COLS} h-[72px]`}>
          <button type="button" aria-expanded={isOpen} onClick={() => setOpen(o => ({ ...o, [p.id]: !on }))} className="flex min-w-0 items-center gap-[8px] text-left">
            <Thumb src={p.img ?? undefined} />
            <span className="flex min-w-0 flex-col gap-[4px]">
              <span className="truncate text-[14px] text-black">{p.name}</span>
              <span className="flex items-center gap-[4px] text-[12px] font-medium text-[#261f8e]">{lines.length} {what}
                <img alt="" src="/figma/ap-chevron-right.svg" className={`size-[16px] transition-transform duration-300 ${isOpen ? 'rotate-90' : ''}`} /></span>
            </span>
          </button>
          {cells(p, lines, `all ${lines.length} ${what} of ${p.name}`)}
        </div>
        <Expand open={isOpen}>{(isOpen || p.id in open) && lines.map(l => lineRow(p, l, true))}</Expand>
      </div>
    )
  }

  const allField = (column: Column) => (
    <span data-first={(many && column !== 'mrp') || undefined} className="flex">
      <InlineInput label={`${COLUMN[column]}, all ${way}`} value={amount[column] ?? ''} onChange={v => fillAll(way, column, v)} placeholder={way === 'same price' ? COLUMN[column] : '0'}
        prefix={way.endsWith('%') ? '' : '₹'} suffix={way.endsWith('%') ? <span className="text-[16px] text-[#8a8989]">%</span> : undefined} inputProps={{ onFocus: e => e.currentTarget.select() }} />
    </span>
  )
  const one = products[0], what = one.variants?.length ? 'variants' : 'batches'
  const title = many ? 'Edit prices' : `Edit ${PRICE_NAME[kind].toLowerCase()}`
  return (
    <ModalShell width={640} heightClass="h-[680px]" fits onClose={onClose} title={title} subtitle={many ? `${products.length} products` : one.name}
      footer={<PopupFooter hints={[{ k: ['↑', '↓'], label: 'Move' }]}
        actions={<Button size="md" keys="Ctrl Enter" disabled={!count || wrong > 0} onClick={save}>{wrong ? `${wrong} to correct` : count > 1 ? `Save ${count} prices` : 'Save'}</Button>} />}>
      <div ref={body} className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
        {many && <TabSwitcher tabs={['sell', 'cost'] as const} value={kind} onChange={k => { setKind(k); setAmount({}) }} label={k => PRICE_NAME[k]} />}
        {total > 6 && <SearchField size="popup" value={q} onChange={v => { setQ(v); setAmount({}) }} placeholder={many ? 'Search products or variants' : 'Search variants'} />}
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className={`${COLS} shrink-0 pb-[8px] text-[12px] font-medium text-[#8a8989]`}>
            <p>{many ? 'Product' : what === 'variants' ? 'Variant' : 'Batch'}</p><p>{kind === 'cost' ? 'Selling price' : 'MRP'}</p><p>{PRICE_NAME[kind]}</p>
          </div>
          {total > 1 && <>
            <DottedLine />
            <div className={`${COLS} h-[72px] shrink-0`}>
              <SelectMenu plain label="Change all" prefix={find ? `${found} found: ` : 'All: '} value={way} options={WAYS} onChange={w => { setWay(w); const [c, v] = Object.entries(amount)[0] ?? []; if (c) fillAll(w, c as Column, v ?? '') }} />
              {kind === 'sell' ? allField('mrp') : <span />}
              {allField(kind)}
            </div>
          </>}
          <div className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
            {shown.length === 0 && <p className="py-[24px] text-center text-[14px] text-[#757575]">Nothing matches “{q}”</p>}
            {shown.map(({ p, lines }) => (many && !isSinglePrice(priceLines(p, kind)) ? groupRow(p, lines) : lines.map((l, i) => lineRow(p, l, false, !many && i === 0))))}
          </div>
        </div>
      </div>
    </ModalShell>
  )
}
