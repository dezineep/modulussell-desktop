// Add new stock for many ticked products, the way a delivery is unpacked: how much came in, and what it cost if that changed.
// Built like Edit prices (same size, rows and keys). Variants are unfolded: each has its own stock, and the product's own row
// gives every variant the same. Batch-wise stock asks for the new batch's expiry, only once a quantity is typed.
// A scan adds one to whatever was scanned, ticked or not. Rows left empty stay as they are.
// Keys: arrows / Enter next field · Ctrl Enter save · Esc close.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import DateField from '../../components/ui/DateField'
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
import { fmtExpiry, nextBatchNo } from './addproduct/stock/data'
import { hasBarcode, type Product, type VariantOption } from './data'
import { priceSpan } from './prices'
import { ItemCell, UnfoldButton, selectKeys } from './sheetRows'
import { batchesIn, lastCost, type StockEdits } from './stock'

const WAYS = ['add the same', 'fill up to'] as const
type Way = (typeof WAYS)[number]
type Typed = { qty?: string; price?: string; expiry?: string }
/** a product without variants, or one variant */
type Place = { id: string; p: Product; v?: VariantOption }
const COLS = 'grid grid-cols-[1fr_144px_144px] items-center gap-[16px]'
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
const placesOf = (p: Product): Place[] => (p.variants?.length ? p.variants.map(v => ({ id: `${p.id}/${v.id}`, p, v })) : [{ id: `${p.id}/`, p }])
const stockOf = ({ p, v }: Place) => (v ? v.stock : p.stock) ?? 0
const nameOf = ({ p, v }: Place) => [p.name, v?.attrs.join(' / ')].filter(Boolean).join(' ')
/** half a kilo can come in, half a piece can't */
const amountOf = (p: Product, text: string) => (isMeasure(p.unit) ? text : text.replace(/\D/g, '')).slice(0, 7)
const round = (n: number) => Math.round(n * 1000) / 1000

export default function BulkStockModal({ products, ids, onSave, onClose }: {
  /** the whole shop: a scan can add a product that wasn't ticked */ products: Product[]; ids: string[]
  onSave: (edits: Map<string, StockEdits>) => void; onClose: () => void
}) {
  const [scanned, setScanned] = useState<string[]>([]) // products a scan brought in, newest first
  const [typed, setTyped] = useState<Record<string, Typed>>({})
  const [folded, setFolded] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  const [way, setWay] = useState<Way>('add the same')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState<{ title: string; detail: string } | null>(null)
  const body = useRef<HTMLDivElement>(null)

  const picked = [...scanned.flatMap(id => products.find(p => p.id === id) ?? []), ...products.filter(p => ids.includes(p.id))]
  const all = picked.flatMap(placesOf), find = q.trim().toLowerCase()
  const shown = picked.map(p => ({ p, places: placesOf(p).filter(x => nameOf(x).toLowerCase().includes(find)) })).filter(x => x.places.length > 0)
  const found = shown.reduce((n, x) => n + x.places.length, 0)

  const qtyOf = (x: Place) => Number(typed[x.id]?.qty) || 0
  const costOf = (x: Place) => Number(typed[x.id]?.price) || lastCost(x.p, x.v) || 0
  const put = (list: Place[], change: (x: Place) => Typed) => setTyped(t => ({ ...t, ...Object.fromEntries(list.map(x => [x.id, { ...t[x.id], ...change(x) }])) }))
  /** fills everything shown; "fill up to 50" adds only what is missing */
  const fillAll = (w: Way, text: string) => {
    setWay(w); setAmount(text)
    put(shown.flatMap(x => x.places), x => {
      const n = w === 'fill up to' ? round(Number(text) - stockOf(x)) : Number(text)
      return { qty: text && n > 0 ? amountOf(x.p, String(isMeasure(x.p.unit) ? n : Math.ceil(n))) : '' }
    })
  }

  const coming = all.filter(x => qtyOf(x) > 0), total = coming.reduce((n, x) => n + qtyOf(x) * costOf(x), 0)
  const save = () => {
    if (!coming.length) return
    const edits = new Map<string, StockEdits>()
    for (const x of coming) {
      const price = Number(typed[x.id]?.price) || undefined
      edits.set(x.p.id, { ...edits.get(x.p.id), [x.v?.id ?? '']: { qty: qtyOf(x), price: price === lastCost(x.p, x.v) ? undefined : price, expiry: typed[x.id]?.expiry } })
    }
    onSave(edits)
    onClose()
  }
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveRef.current() } }
    window.addEventListener('keydown', k)
    body.current?.querySelector<HTMLInputElement>('[data-lines] input')?.focus()
    return () => window.removeEventListener('keydown', k)
  }, [])

  const goTo = (x: Place) => requestAnimationFrame(() => {
    const el = body.current?.querySelector<HTMLElement>(`[data-place="${CSS.escape(x.id)}"]`)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    el?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
  })
  useFormScan() // a USB scanner's digits never land in a quantity
  usePhoneScan(true, code => {
    const p = products.find(x => hasBarcode(x, code))
    if (!p) return setNote({ title: 'No product has this barcode', detail: code })
    if (!picked.includes(p)) setScanned(s => [p.id, ...s])
    setQ(''); setFolded(f => new Set([...f].filter(id => id !== p.id)))
    const places = placesOf(p), x = p.variants?.length ? places.find(y => hasBarcode({ barcode: y.v?.barcode }, code)) : places[0]
    if (!x) setNote({ title: `${p.name} has variants`, detail: 'Type how much came in for each' })
    else { setNote(null); setTyped(t => ({ ...t, [x.id]: { ...t[x.id], qty: String(round((Number(t[x.id]?.qty) || 0) + 1)) } })) }
    goTo(x ?? places[0])
  })

  const unitText = (t: string) => <span className="shrink-0 text-body-small-plus text-tertiary">{t}</span>
  /** quantity and purchase price of one place, or the same for all variants of a product */
  const fields = (p: Product, list: Place[], label: string) => {
    const each = list.length > 1
    const same = (of: (x: Place) => string) => { const t = [...new Set(list.map(of))]; return t.length === 1 ? t[0] : '' }
    const sell = (x: Place) => x.v?.price || x.p.priceNum
    const loss = list.find(x => sell(x) > 0 && costOf(x) > sell(x))
    return <>
      <InlineInput label={`New stock of ${label}`} prefix="" value={same(x => typed[x.id]?.qty ?? '')} placeholder="0" suffix={unitText(each ? 'each' : p.unit)}
        onChange={t => put(list, () => ({ qty: amountOf(p, t) }))} inputProps={selectKeys} />
      <InlineInput label={`Purchase price of ${label}`} value={same(x => typed[x.id]?.price ?? String(lastCost(x.p, x.v) ?? ''))} placeholder={priceSpan(list.map(x => ({ value: costOf(x) || null }))) || 'Add'}
        warn={!each && loss ? `Above selling ${inr(sell(loss))}` : undefined} onChange={t => put(list, () => ({ price: t }))} inputProps={selectKeys} />
    </>
  }
  const row = (x: Place) => {
    const { p, v } = x, n = qtyOf(x), have = stockOf(x), batches = batchesIn(p, v)
    return (
      <div key={x.id} data-place={x.id}>
        <DottedLine />
        <div className={`${COLS} h-[72px] ${v ? 'pl-[24px]' : ''}`}>
          <ItemCell img={v?.img ?? p.img} name={p.name} values={v?.attrs}>
            <p className="truncate text-body-small text-tertiary">In stock {have}{n > 0 && <> → <span className="font-semibold text-success">{round(have + n)}</span></>} {p.unit}</p>
          </ItemCell>
          {fields(p, [x], nameOf(x))}
        </div>
        {batches.length > 0 && <Expand open={n > 0}>{n > 0 && <>
          <DottedLine />
          <div className={`grid h-[72px] grid-cols-[1fr_304px] items-center gap-[16px] ${v ? 'pl-[24px]' : ''}`}>
            <p className="truncate pl-[48px] text-body-medium text-label">New batch {nextBatchNo(batches)}</p>
            <DateField value={typed[x.id]?.expiry ?? ''} onChange={expiry => put([x], () => ({ expiry }))} placeholder="Expiry date (optional)" title="Select Expiry Date" clearable format={fmtExpiry} />
          </div>
        </>}</Expand>}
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
    <ModalShell width={760} heightClass="h-[680px]" fits onClose={onClose} title="Add new stock" subtitle={`${picked.length} products · type what came in, or scan each item to add one`}
      footer={<PopupFooter hints={[{ k: ['↑', '↓', '←', '→'], label: 'Move' }]} actions={<>
        {total > 0 && <p className="self-center whitespace-nowrap pr-[8px] text-body-medium text-tertiary">Total cost <span className="font-medium text-ink">{inr(Math.round(total))}</span></p>}
        <Button size="md" keys="Ctrl Enter" disabled={!coming.length} onClick={save}>{coming.length > 1 ? `Add stock to ${coming.length} items` : 'Add stock'}</Button>
      </>} />}>
      <div ref={body} className="flex min-h-0 w-full flex-1 flex-col gap-[16px]">
        {all.length > 6 && <SearchField size="popup" value={q} onChange={v => { setQ(v); setAmount('') }} placeholder="Search products or variants" />}
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className={`${COLS} shrink-0 pb-[8px] text-body-small font-medium text-muted`}><p>Product</p><p>New stock</p><p>Purchase price</p></div>
          <DottedLine />
          <div className={`${COLS} h-[72px] shrink-0`}>
            <SelectMenu plain label="Change all" prefix={find ? `${found} found: ` : 'All: '} value={way} options={WAYS} onChange={w => (amount ? fillAll(w, amount) : setWay(w))} />
            <InlineInput label={`New stock, all ${way}`} prefix="" value={amount} onChange={t => fillAll(way, t.slice(0, 7))} placeholder="0" inputProps={selectKeys} />
            {/* prices differ from product to product, so this one only tells: lowest to highest */}
            <InlineInput label="Purchase price, lowest to highest" value="" placeholder={priceSpan(shown.flatMap(x => x.places).map(x => ({ value: costOf(x) || null }))) || '0'} inputProps={{ disabled: true }} />
          </div>
          <div data-lines className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
            {shown.length === 0 && <p className="py-[24px] text-center text-body-medium text-tertiary">Nothing matches “{q}”</p>}
            {shown.map(({ p, places }) => (p.variants?.length ? group(p, places) : places.map(row)))}
          </div>
        </div>
      </div>
    </ModalShell>
    {note && <Toast icon="/icons/info-circle.svg" title={note.title} detail={note.detail} onClose={() => setNote(null)} />}
  </>
}
