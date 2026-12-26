// Add new stock for many ticked products (or one whose variants are batch-wise), the way a delivery is unpacked: how much came in, and what it cost if that changed.
// Built like Edit prices (same size, rows and keys). Variants are unfolded: each has its own stock, and the product's own row
// gives every variant the same. Batch-wise stock goes into a new batch: its row also asks for the expiry, and opens to show the
// batches the shop has (BatchRows). With only single stock picked there is no expiry column.
// A scan adds one to whatever was scanned, ticked or not. Rows left empty stay as they are.
// Keys: arrows / Enter next field · B the batches of a row · Ctrl Enter save · Esc close.
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import Expand from '../../components/ui/Expand'
import { InlineInput, SearchField } from '../../components/ui/Field'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import SelectMenu from '../../components/ui/SelectMenu'
import Toast from '../../components/ui/Toast'
import { usePhoneScan } from '../../components/phoneScanner'
import useFormScan from '../../components/useFormScan'
import { isMeasure } from '../../data/units'
import BatchRows, { BATCH_COLS, COL_LABEL, ExpiryField, QTY, UnitText, amountText } from './BatchRows'
import { NOTHING_IN, isOneNew, lotsOf, newNumbers, priceOf, round, setNew, setTotal, sumOf, type BatchIn } from './incoming'
import { hasBarcode, type Product, type VariantOption } from './data'
import { priceSpan } from './prices'
import { ItemCell, UnfoldButton, selectKeys } from './sheetRows'
import { batchesIn, lastCost, type StockEdits } from './stock'
import VariantStockModal, { type VariantStockPatch } from './VariantStockModal'

const WAYS = ['add the same', 'fill up to'] as const
type Way = (typeof WAYS)[number]
type Typed = { qty?: string; price?: string; /** batch-wise: what goes into which batch */ into?: BatchIn }
/** a product without variants, or one variant */
type Place = { id: string; p: Product; v?: VariantOption }
const PLAIN_COLS = 'grid grid-cols-[1fr_144px_144px] items-center gap-[16px]'
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
const placesOf = (p: Product): Place[] => (p.variants?.length ? p.variants.map(v => ({ id: `${p.id}/${v.id}`, p, v })) : [{ id: `${p.id}/`, p }])
const stockOf = ({ p, v }: Place) => (v ? v.stock : p.stock) ?? 0
const nameOf = ({ p, v }: Place) => [p.name, v?.attrs.join(' / ')].filter(Boolean).join(' ')

export default function BulkStockModal({ products, ids, onSave, onSaveVariant, onClose }: {
  /** the whole shop: a scan can add a product that wasn't ticked */ products: Product[]; ids: string[]
  onSave: (edits: Map<string, StockEdits>) => void
  /** one variant's own stock sheet */ onSaveVariant: (productId: string, variantId: string, patch: VariantStockPatch) => void; onClose: () => void
}) {
  const [scanned, setScanned] = useState<string[]>([]) // products a scan brought in, newest first
  const [typed, setTyped] = useState<Record<string, Typed>>({})
  const [folded, setFolded] = useState<Set<string>>(new Set())
  const [opened, setOpened] = useState<Set<string>>(new Set()) // batch-wise rows showing all their batches
  const [editing, setEditing] = useState<string | null>(null) // the variant whose stock sheet is on top
  const [q, setQ] = useState('')
  const [way, setWay] = useState<Way>('add the same')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState<{ title: string; detail: string } | null>(null)
  const body = useRef<HTMLDivElement>(null)

  const picked = [...scanned.flatMap(id => products.find(p => p.id === id) ?? []), ...products.filter(p => ids.includes(p.id))]
  const all = picked.flatMap(placesOf), find = q.trim().toLowerCase()
  const shown = picked.map(p => ({ p, places: placesOf(p).filter(x => nameOf(x).toLowerCase().includes(find)) })).filter(x => x.places.length > 0)
  const alone = picked.length === 1 && picked[0].variants?.length ? picked[0] : null // its variants need no row of their own above them
  const sheet = all.find(x => x.id === editing)
  const found = shown.reduce((n, x) => n + x.places.length, 0)

  const haveOf = (x: Place) => batchesIn(x.p, x.v), intoOf = (x: Place) => typed[x.id]?.into ?? NOTHING_IN
  const lotsIn = (x: Place) => lotsOf(haveOf(x), intoOf(x), lastCost(x.p, x.v))
  const batchwise = all.some(x => haveOf(x).length > 0), COLS = batchwise ? BATCH_COLS : PLAIN_COLS
  /** as it stands in the row's own boxes: batch-wise, those of its new batch */
  const qtyText = (x: Place) => (haveOf(x).length ? intoOf(x).fresh[0].qty : typed[x.id]?.qty ?? '')
  const priceText = (x: Place) => (haveOf(x).length ? intoOf(x).fresh[0].price : typed[x.id]?.price) ?? String(lastCost(x.p, x.v) ?? '')
  const qtyOf = (x: Place) => (haveOf(x).length ? sumOf(lotsIn(x)) : Number(typed[x.id]?.qty) || 0)
  const costOf = (x: Place) => (haveOf(x).length ? priceOf(lotsIn(x)) || Number(priceText(x)) : Number(typed[x.id]?.price)) || lastCost(x.p, x.v) || 0
  const put = (list: Place[], change: (x: Place) => Typed) => setTyped(t => ({ ...t, ...Object.fromEntries(list.map(x => [x.id, { ...t[x.id], ...change(x) }])) }))
  /** a quantity typed, filled or scanned: of batch-wise stock, the new batch takes it */
  const withQty = (x: Place, qty: string): Typed => (haveOf(x).length ? { into: setTotal(haveOf(x), intoOf(x), qty) } : { qty })
  const withNew = (x: Place, change: { price?: string; expiry?: string }): Typed => (haveOf(x).length ? { into: setNew(intoOf(x), intoOf(x).fresh[0].id, change) } : { price: change.price ?? typed[x.id]?.price })
  /** fills everything shown; "fill up to 50" adds only what is missing */
  const fillAll = (w: Way, text: string) => {
    setWay(w); setAmount(text)
    put(shown.flatMap(x => x.places), x => {
      const n = w === 'fill up to' ? round(Number(text) - stockOf(x)) : Number(text)
      return withQty(x, text && n > 0 ? amountText(x.p.unit, String(isMeasure(x.p.unit) ? n : Math.ceil(n))) : '')
    })
  }

  const coming = all.filter(x => qtyOf(x) > 0), total = coming.reduce((n, x) => n + qtyOf(x) * costOf(x), 0)
  const save = () => {
    if (!coming.length) return
    const edits = new Map<string, StockEdits>()
    for (const x of coming) {
      const lots = haveOf(x).length ? lotsIn(x) : undefined, price = costOf(x) || undefined
      edits.set(x.p.id, { ...edits.get(x.p.id), [x.v?.id ?? '']: { qty: qtyOf(x), price: price === lastCost(x.p, x.v) ? undefined : price, lots } })
    }
    onSave(edits)
    onClose()
  }
  /** no calendar or stock sheet is open over this one */
  const onTop = () => !!document.querySelector('[role="dialog"]') && [...document.querySelectorAll('[role="dialog"]')].pop()!.contains(body.current)
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== 'Enter' || !onTop()) return // the calendar on top has the same key
      e.preventDefault(); saveRef.current()
    }
    window.addEventListener('keydown', k)
    body.current?.querySelector<HTMLInputElement>('[data-lines] input')?.focus()
    return () => window.removeEventListener('keydown', k)
  }, [])

  const goTo = (x: Place, field = QTY) => requestAnimationFrame(() => {
    const el = body.current?.querySelector<HTMLElement>(`[data-place="${CSS.escape(x.id)}"]`)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    ;(el?.querySelector<HTMLElement>(field) ?? el?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true })
  })
  useFormScan() // a USB scanner's digits never land in a quantity
  usePhoneScan(true, code => {
    const p = products.find(x => hasBarcode(x, code))
    if (!p) return setNote({ title: 'No product has this barcode', detail: code })
    if (!picked.includes(p)) setScanned(s => [p.id, ...s])
    setQ(''); setFolded(f => new Set([...f].filter(id => id !== p.id)))
    const places = placesOf(p), x = p.variants?.length ? places.find(y => hasBarcode({ barcode: y.v?.barcode }, code)) : places[0]
    if (!x) setNote({ title: `${p.name} has variants`, detail: 'Type how much came in for each' })
    else { setNote(null); put([x], y => withQty(y, String(round(qtyOf(y) + 1)))) }
    goTo(x ?? places[0])
  })

  /** quantity, purchase price and expiry of one place, or the same for all variants of a product */
  const fields = (p: Product, list: Place[], label: string, /** the row has its own quantity box */ noQty = false) => {
    const each = list.length > 1, batches = list.some(x => haveOf(x).length > 0)
    const same = (of: (x: Place) => string) => { const t = [...new Set(list.map(of))]; return t.length === 1 ? t[0] : '' }
    const sell = (x: Place) => x.v?.price || x.p.priceNum
    const loss = list.find(x => sell(x) > 0 && costOf(x) > sell(x))
    return <>
      {!noQty && <InlineInput label={`New stock of ${label}`} prefix="" value={same(qtyText)} placeholder="0" suffix={<UnitText>{each ? 'each' : p.unit}</UnitText>}
        onChange={t => put(list, x => withQty(x, amountText(p.unit, t)))} inputProps={selectKeys} />}
      <InlineInput label={`Purchase price of ${label}`} value={same(priceText)} placeholder={priceSpan(list.map(x => ({ value: costOf(x) || null }))) || 'Add'}
        warn={!each && loss ? `Above selling ${inr(sell(loss))}` : undefined} onChange={price => put(list, x => withNew(x, { price }))} inputProps={selectKeys} />
      {batches && <ExpiryField value={same(x => intoOf(x).fresh[0].expiry)} onChange={expiry => put(list, x => withNew(x, { expiry }))} />}
    </>
  }
  const toggle = (x: Place) => {
    setOpened(o => { const n = new Set(o); if (!n.delete(x.id)) n.add(x.id); return n })
    goTo(x, opened.has(x.id) ? QTY : `[data-batches] ${QTY}`)
  }
  const onKeys = (e: ReactKeyboardEvent<HTMLElement>) => {
    const el = e.target as HTMLElement
    if (e.code !== 'KeyB' || e.altKey || e.ctrlKey || e.metaKey || el.closest('[data-lots]') || !onTop()) return // a batch number can have a B in it; the other boxes take digits only
    const id = el.closest<HTMLElement>('[data-place]')?.dataset.place, x = all.find(y => y.id === id)
    if (x && haveOf(x).length) { e.preventDefault(); e.stopPropagation(); toggle(x) }
  }
  const row = (x: Place) => {
    const { p, v } = x, n = qtyOf(x), stock = stockOf(x), have = haveOf(x), into = intoOf(x), open = opened.has(x.id)
    const one = isOneNew(into), indent = v && !alone ? 'pl-[24px]' : ''
    return (
      <div key={x.id} data-place={x.id}>
        <DottedLine />
        <div className={`${COLS} h-[72px] ${indent}`}>
          <ItemCell img={v?.img ?? p.img} name={p.name} values={v?.attrs}>
            <div className="flex min-w-0 items-center gap-[8px]">
              <p className="truncate text-body-small text-tertiary">In stock {stock}{n > 0 && <> → <span className="font-semibold text-success">{round(stock + n)}</span></>} {p.unit}</p>
              {have.length > 0 && <UnfoldButton open={open} onClick={() => toggle(x)}>{one ? `New batch ${newNumbers(have, into.fresh)[0]}` : `${lotsIn(x).length} ${lotsIn(x).length === 1 ? 'batch' : 'batches'}`}</UnfoldButton>}
            </div>
          </ItemCell>
          {have.length > 0 && !one ? <> {/* filled in batch by batch: this row only adds it up */}
            <p className="px-[8px] text-body-large font-medium text-ink">{n} <UnitText>{p.unit}</UnitText></p>
            <p className="px-[8px] text-body-large text-ink">{costOf(x) ? inr(costOf(x)) : '—'}</p><span />
          </> : !(have.length && open) && fields(p, [x], nameOf(x))}
        </div>
        {have.length > 0 && <Expand open={open} className={indent}>
          {open && <div data-batches className="pb-[8px] pl-[48px]"><BatchRows have={have} value={into} unit={p.unit} cost={lastCost(p, v)} name={nameOf(x)} onChange={b => put([x], () => ({ into: b }))} onEdit={v && (() => setEditing(x.id))} /></div>}
        </Expand>}
      </div>
    )
  }
  const group = (p: Product, places: Place[]) => {
    const open = !folded.has(p.id) || !!find
    return (
      <div key={p.id}>
        <DottedLine />
        <div className={`${COLS} h-[72px]`}>
          <ItemCell img={p.img} name={p.name}>
            <UnfoldButton open={open} onClick={() => setFolded(f => { const s = new Set(f); if (!s.delete(p.id)) s.add(p.id); return s })}>{places.length} variants</UnfoldButton>
          </ItemCell>
          {fields(p, places, `each variant of ${p.name}`)}
        </div>
        <Expand open={open}>{places.map(row)}</Expand>
      </div>
    )
  }

  return <>
    <ModalShell width={batchwise ? 880 : 760} heightClass="h-[680px]" fits onClose={onClose} title="Add new stock" subtitle={alone ? `${alone.name} · type what came in, or scan each item to add one` : `${picked.length} products · type what came in, or scan each item to add one`}
      footer={<PopupFooter hints={[{ k: ['↑', '↓', '←', '→'], label: 'Move' }, ...(batchwise ? [{ k: 'B', label: 'Batches' }] : [])]} actions={<>
        {total > 0 && <p className="self-center whitespace-nowrap pr-[8px] text-body-medium text-tertiary">Total cost <span className="font-medium text-ink">{inr(Math.round(total))}</span></p>}
        <Button size="md" keys="Ctrl Enter" disabled={!coming.length} onClick={save}>{coming.length > 1 ? `Add stock to ${coming.length} items` : 'Add stock'}</Button>
      </>} />}>
      <div ref={body} className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
        {all.length > 6 && <SearchField size="popup" value={q} onChange={v => { setQ(v); setAmount('') }} placeholder="Search products or variants" />}
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className={`${COLS} shrink-0 pb-[8px]`}>{['Product', 'New stock', 'Purchase price', ...(batchwise ? ['Expiry'] : [])].map(t => <p key={t} className={COL_LABEL}>{t}</p>)}</div>
          <DottedLine />
          <div className={`${COLS} h-[72px] shrink-0`}>
            <SelectMenu plain label="Change all" prefix={find ? `${found} found: ` : 'All: '} value={way} options={WAYS} onChange={w => (amount ? fillAll(w, amount) : setWay(w))} />
            <InlineInput label={`New stock, all ${way}`} prefix="" value={amount} onChange={t => fillAll(way, t.slice(0, 7))} placeholder="0" inputProps={selectKeys} />
            {/* prices differ from product to product, so this one only tells: lowest to highest */}
            {alone ? fields(alone, shown[0]?.places ?? [], `each variant of ${alone.name}`, true) : <InlineInput label="Purchase price, lowest to highest" value="" placeholder={priceSpan(shown.flatMap(x => x.places).map(x => ({ value: costOf(x) || null }))) || '0'} inputProps={{ disabled: true }} />}
          </div>
          <div data-lines onKeyDown={onKeys} className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
            {shown.length === 0 && <p className="py-[24px] text-center text-body-medium text-tertiary">Nothing matches “{q}”</p>}
            {shown.map(({ p, places }) => (p.variants?.length && !alone ? group(p, places) : places.map(row)))}
          </div>
        </div>
      </div>
    </ModalShell>
    {sheet?.v && <VariantStockModal variant={sheet.v} unit={sheet.p.unit} per={sheet.p.unit} productCost={sheet.p.costNum} onSave={patch => onSaveVariant(sheet.p.id, sheet.v!.id, patch)} onClose={() => { setEditing(null); goTo(sheet) }} />}
    {note && <Toast icon="/icons/info-circle.svg" title={note.title} detail={note.detail} onClose={() => setNote(null)} />}
  </>
}
