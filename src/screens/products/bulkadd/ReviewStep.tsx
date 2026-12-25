// Second step: every product found, to change, remove or complete before anything is added. Figma 8f–8i (6033:165674).
// × asks before a product leaves the list.
// Photos sent one by one from the phone go to the marked product, then the mark moves to the next one without a photo.
// Keys: arrows / Enter next field · Ctrl Enter next problem, or add when there is none · Ctrl S add the ready ones · Ctrl G generate missing barcodes.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Button from '../../../components/ui/Button'
import ConfirmDelete from '../../../components/ui/ConfirmDelete'
import Toggle from '../../../components/ui/Toggle'
import { Keys } from '../../../components/ui/Kbd'
import FilterChips from '../../../components/ui/FilterChips'
import { useModalLayer } from '../../../components/ui/ModalShell'
import PopupFooter from '../../../components/ui/PopupFooter'
import Toast, { type ToastNote } from '../../../components/ui/Toast'
import { usePhoneStatus } from '../../../components/PhoneLink'
import { nextWithout } from '../../../data/photoTurn'
import { markDirty } from '../../../components/ui/discardGuard'
import { usePhoneScan } from '../../../components/phoneScanner'
import { usePhotoPick } from '../../../components/ui/usePhotoPick'
import { StagePortal } from '../../../nav'
import CategoryPicker from '../addproduct/CategoryPicker'
import { ProductCell } from '../ProductViews'
import { checker, inDetails } from './check'
import { ownMrp } from './edit'
import LazyBlock, { LoadMore } from '../../../components/ui/LazyBlock'
import { codesOf, missingOf } from './missingCodes'
import ReviewRow, { COLS, fieldId, photoId, removeId, type RowActions } from './ReviewRow'
import type { BulkRow, Unclear } from './toRow'
import VariantsPopup from './VariantsPopup'

/** that question is answered */
const without = (unclear: Unclear, field: keyof Unclear): Unclear => Object.fromEntries(Object.entries(unclear).filter(([f]) => f !== field))

/** more than this start folded, so one product does not fill the list */
const MANY = 12
/** products loaded at a time while scrolling down, and rows drawn together */
const PART = 60, BLOCK = 10
/** px of a row, a variant's row, and the details under one */
const ROW = 77, DETAILS = 420

type Pop = { what: 'category' | 'variants' | 'remove'; id: string }

/** a pop-up over the sheet takes Esc for itself */
function Layer({ children }: { children: ReactNode }) { useModalLayer(); return <>{children}</> }

const ALL = 'all', FIX = 'fix', NO_CATEGORY = 'No category'
const categoryOf = (r: BulkRow) => r.draft.category.split(' › ')[0] || NO_CATEGORY

export default function ReviewStep({ rows, setRows, codes, onCodes, onAdd }: {
  rows: BulkRow[]; setRows: (change: (rows: BulkRow[]) => BulkRow[]) => void
  /** the barcodes generated, while that is on */ codes: string[] | null; onCodes: () => void
  onAdd: (ready: BulkRow[]) => void
}) {
  const [check] = useState(checker)
  const problems = useMemo(() => check(rows), [check, rows])
  const wrong = rows.filter(r => problems.get(r.id)!.length), ready = rows.length - wrong.length
  /** the chip picked, with the products it had then: a row does not vanish under the cursor once it is right or gets another category */
  const [only, setOnly] = useState<{ chip: string; ids: Set<string> } | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  /** rows whose variants were folded, or unfolded, by hand */
  const [turned, setTurned] = useState<Set<string>>(new Set())
  const unfolded = (r: BulkRow) => r.draft.variants.length <= MANY !== turned.has(r.id)
  const [pop, setPop] = useState<Pop | null>(null)
  const [note, setNote] = useState<(ToastNote & { undo?: () => void }) | null>(null)
  const [goal, setGoal] = useState<{ row: string; id: string } | null>(null) // field to put the cursor in once it is on screen
  const [loaded, setLoaded] = useState(PART)
  const [mark, setMark] = useState<string | null>(null) // the product whose turn it is for a photo
  const connected = usePhoneStatus() === 'on'
  const root = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), photoOf = useRef<{ id: string; at?: number }>({ id: '' })

  useEffect(() => {
    if (!goal) return
    const at = document.getElementById(goal.id), el = at?.matches('input, button') ? at : at?.querySelector<HTMLElement>('button')
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'center' })
  }, [goal])

  /** a change by hand: closing now asks first. A list that is still as in the file closes at once. */
  const change = useCallback((next: (rows: BulkRow[]) => BulkRow[]) => { markDirty(root.current); setRows(next) }, [setRows])
  const pickPhoto = useRef(() => {})
  const act: RowActions = useMemo(() => ({
    edit: (id, to, settled) => change(rs => rs.map(r => (r.id !== id ? r
      : { ...r, draft: to(r.draft), unclear: settled && settled in r.unclear ? without(r.unclear, settled) : r.unclear }))),
    toggle: id => setOpen(o => (o === id ? null : id)),
    fold: id => setTurned(t => { const s = new Set(t); if (!s.delete(id)) s.add(id); return s }),
    open: (what, id, at) => { if (what === 'photo') { photoOf.current = { id, at }; pickPhoto.current() } else setPop({ what, id }) },
  }), [change])
  const photo = usePhotoPick(([url], direct) => {
    if (direct) return photoSent(url)
    const { id, at } = photoOf.current
    act.edit(id, d => (at == null ? { ...d, photos: [url] } : { ...d, variants: d.variants.map((v, i) => (i === at ? { ...v, img: url } : v)) }))
  }, { single: true, auto: true })
  pickPhoto.current = photo.pick

  const remove = (gone: BulkRow) => {
    const at = rows.indexOf(gone), here = shown.indexOf(gone), next = shown[here + 1] ?? shown[here - 1]
    change(rs => rs.filter(r => r.id !== gone.id))
    setNote({ title: 'Product removed', detail: gone.draft.name || 'No name', undo: () => setRows(now => [...now.slice(0, at), gone, ...now.slice(at)]) })
    if (next) document.getElementById(removeId(next.id))?.focus({ preventScroll: true }) // the keys carry on from the next product
  }

  /** the picked category also answers for every other product whose file said the same word */
  const pickCategory = (id: string, category: string) => {
    const word = rows.find(r => r.id === id)?.unclear.category
    change(rs => rs.map(r => {
      if (r.id !== id && (!word || r.unclear.category !== word)) return r
      return { ...r, draft: { ...r.draft, category }, unclear: without(r.unclear, 'category') }
    }))
  }

  /** puts the cursor in a field, loading the list as far as its product */
  const goTo = (row: string, id: string) => {
    setLoaded(n => Math.max(n, rows.findIndex(r => r.id === row) + PART))
    setGoal({ row, id })
  }
  /** a variant is on screen only while its product is unfolded */
  const show = (r: BulkRow, variant?: number) => { if (variant != null && !unfolded(r)) act.fold(r.id) }
  const fixNext = () => {
    const all = wrong.flatMap(r => problems.get(r.id)!.map(p => ({ row: r, problem: p, id: fieldId(r.id, p.field, p.at) })))
    const here = all.findIndex(p => document.getElementById(p.id)?.contains(document.activeElement)), next = all[(here + 1) % all.length]
    if (only && !only.ids.has(next.row.id)) setOnly(null)
    if (inDetails(next.problem)) setOpen(next.row.id)
    show(next.row, next.problem.at)
    goTo(next.row.id, next.id)
  }
  const add = () => { if (ready || !rows.length) onAdd(rows.filter(r => !problems.get(r.id)!.length)) }
  const main = wrong.length ? fixNext : add
  const missing = useMemo(() => rows.reduce((n, r) => n + missingOf(r), 0), [rows])
  /** generated ones still in the list: some may be added already, or typed over */
  const made = useMemo(() => { const given = new Set(codes); return given.size ? codesOf(rows).filter(c => given.has(c)) : [] }, [codes, rows])
  const turnCodes = () => { if (codes || missing) { markDirty(root.current); onCodes() } }

  const live = useRef({ main, add, turnCodes, busy: false })
  live.current = { main, add, turnCodes, busy: !!pop || photo.busy }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || live.current.busy || document.querySelector('[data-discard-warning]')) return
      const run = e.key === 'Enter' ? live.current.main : e.code === 'KeyS' ? live.current.add : e.code === 'KeyG' ? live.current.turnCodes : null
      if (!run) return
      e.preventDefault(); e.stopPropagation()
      if (!e.repeat) run()
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  const scan = (code: string) => {
    const holder = rows.find(r => r.draft.barcode === code || r.draft.variants.some(v => v.barcode === code)), row = rows.find(r => r.id === open)
    if (holder) {
      const at = holder.draft.barcode === code ? undefined : holder.draft.variants.findIndex(v => v.barcode === code)
      setOnly(null)
      if (at == null) setOpen(holder.id)
      show(holder, at)
      goTo(holder.id, fieldId(holder.id, 'barcode', at))
    } else if (row) { // with variants, the first one still without a barcode takes it
      const at = row.draft.variants.findIndex(v => !v.barcode)
      if (row.draft.variants.length && at < 0) return setNote({ title: 'Every variant has a barcode', detail: code })
      act.edit(row.id, d => (at < 0 ? { ...d, barcode: code } : { ...d, variants: d.variants.map((v, i) => (i === at ? { ...v, barcode: code } : v)) }), 'barcode')
      setNote({ title: 'Barcode added', detail: code })
    }
    else setNote({ title: 'No product here has this barcode', detail: 'Open a product first, then scan to add it' })
  }
  usePhoneScan(!pop && !photo.busy, scan)

  const shown = only ? rows.filter(r => only.ids.has(r.id)) : rows
  const hasPhoto = (r: BulkRow) => r.draft.photos.length > 0
  const turnAt = shown.findIndex(r => r.id === mark)
  /** the product the next photo goes to */
  const turn = connected ? nextWithout(shown, Math.max(0, turnAt) - 1, hasPhoto) : null
  function photoSent(url: string) {
    if (!turn) return setNote({ title: 'Every product here has a photo', detail: 'Press a photo to change it' })
    const next = nextWithout(shown, shown.indexOf(turn), r => r === turn || hasPhoto(r))
    act.edit(turn.id, d => ({ ...d, photos: [url] }))
    setMark(next?.id ?? null)
    setNote({ title: 'Photo added', detail: turn.draft.name || 'No name', undo: () => { act.edit(turn.id, d => ({ ...d, photos: [] })); setMark(turn.id) } })
    if (next && !(document.activeElement instanceof HTMLInputElement)) goTo(next.id, photoId(next.id)) // not while typing
  }
  /** categories of the list, the biggest first */
  const categories = useMemo(() => {
    const count = new Map<string, number>()
    for (const r of rows) count.set(categoryOf(r), (count.get(categoryOf(r)) ?? 0) + 1)
    return [...count].sort(([a, x], [b, y]) => Number(a === NO_CATEGORY) - Number(b === NO_CATEGORY) || y - x)
  }, [rows])
  const chips = [
    { id: ALL, label: `All ${rows.length}` }, ...(wrong.length || only?.chip === FIX ? [{ id: FIX, label: `To fix ${wrong.length}` }] : []),
    ...(categories.length > 1 || (only && only.chip !== FIX) ? categories.map(([id, n]) => ({ id, label: `${id} ${n}` })) : []),
  ]
  const pickChip = (chip: string) => {
    const list = chip === FIX ? wrong : rows.filter(r => categoryOf(r) === chip)
    setLoaded(PART)
    setOnly(chip === ALL ? null : { chip, ids: new Set(list.map(r => r.id)) })
    if (scroller.current) scroller.current.scrollTop = 0
  }
  const blocks = Array.from({ length: Math.ceil(Math.min(loaded, shown.length) / BLOCK) }, (_, i) => shown.slice(i * BLOCK, (i + 1) * BLOCK))
  const tall = (r: BulkRow) => ROW * (1 + (unfolded(r) ? r.draft.variants.length : 0)) + (open === r.id ? DETAILS : 0)
  const popRow = pop && rows.find(r => r.id === pop.id)
  return (
    <div ref={root} className="flex min-h-0 w-full flex-1 flex-col gap-[24px]">
      <div className="flex min-h-0 w-full flex-1 flex-col">
        {/* the mouse wheel moves the chips sideways */}
        <div onWheel={e => { e.currentTarget.scrollLeft += e.deltaY }} className="no-scrollbar shrink-0 overflow-x-auto pb-[16px]"><FilterChips options={chips} value={only?.chip ?? ALL} onChange={pickChip} /></div>
        <div className={`${COLS} shrink-0 pb-[8px] text-body-small font-medium text-muted`}>
          <p className="pl-[56px]">Product</p><p>MRP</p><p>Selling price</p><p>Purchase price</p><p>Stock</p>
        </div>
        {/* the cursor in a product without a photo: it is that one's turn */}
        <div ref={scroller} onFocusCapture={e => { const r = shown.find(x => e.target.id.startsWith(`bulk-${x.id}-`)); if (r && r.id !== mark && !hasPhoto(r)) setMark(r.id) }} className="slim-scrollbar edge-bar flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
          {blocks.map((block, i) => (
            <LazyBlock key={i} first={i < 2} height={block.reduce((sum, r) => sum + tall(r), 0)} keep={block.some(r => r.id === goal?.row)}>
              {() => block.map(r => <ReviewRow key={r.id} row={r} problems={problems.get(r.id)!} open={open === r.id} unfolded={unfolded(r)} marked={r === turn} act={act} />)}
            </LazyBlock>
          ))}
          {loaded < shown.length && <LoadMore key={loaded} onNear={() => setLoaded(n => n + PART)}>{`Showing ${loaded} of ${shown.length} products`}</LoadMore>}
          {!shown.length && <p className="py-[24px] text-center text-body-medium text-tertiary">{only?.chip === FIX ? 'Nothing left to fix' : 'No products left'}</p>}
        </div>
      </div>
      <PopupFooter hints={[{ k: ['↑', '↓', '←', '→'], label: 'Move' }]} left={(codes || missing > 0) && (
        <div className="flex items-center gap-[8px]">
          <Toggle on={!!codes} onChange={turnCodes} label="Generate missing barcodes" />
          <div className="flex flex-col gap-[4px] leading-[1.2]">
            <p className="flex items-center gap-[8px] text-body-medium font-medium text-primary">Generate missing barcodes<Keys k={['Ctrl', 'G']} /></p>
            <p className="text-body-small text-tertiary">{made.length > 1 ? `${made[0]} to ${made[made.length - 1]}` : made[0] ?? `${missing} without a barcode`}</p>
          </div>
        </div>
      )} actions={<>
        {wrong.length > 0 && ready > 0 && <Button variant="secondary" keys="Ctrl S" onClick={add}>{`Add ${ready} ready`}</Button>}
        <Button keys="Ctrl Enter" onClick={main}>{!rows.length ? 'Continue' : wrong.length ? `Fix ${wrong.length} ${wrong.length === 1 ? 'product' : 'products'}` : `Add ${ready} ${ready === 1 ? 'product' : 'products'}`}</Button>
      </>} />

      {photo.busy ? <Layer>{photo.popup}</Layer> : photo.popup}
      {pop?.what === 'category' && popRow && <Layer><CategoryPicker value={popRow.draft.category || undefined} onPick={v => pickCategory(pop.id, v)} onClose={() => setPop(null)} /></Layer>}
      {pop?.what === 'variants' && popRow && <Layer><VariantsPopup draft={popRow.draft} onDone={d => act.edit(pop.id, () => ownMrp(d), 'variants')} onClose={() => setPop(null)} /></Layer>}
      {pop?.what === 'remove' && popRow && <ConfirmDelete title="Remove this product?" subtitle="It will not be added to your shop. Your file stays the same." action="Remove" onDelete={() => remove(popRow)} onClose={() => setPop(null)}>
        <div className="py-[16px]"><ProductCell img={popRow.draft.photos[0]} name={popRow.draft.name || 'No name'} sub={[popRow.draft.category.split(' › ')[0], popRow.draft.unit].filter(Boolean).join(' · ')} /></div>
      </ConfirmDelete>}
      {note && <StagePortal><Toast key={note.title + note.detail} title={note.title} detail={note.detail} onClose={() => setNote(null)} className="z-[80]"
        action={note.undo && <button type="button" className="press text-body-medium font-medium text-brand hover:underline" onClick={() => { note.undo?.(); setNote(null) }}>Undo</button>} /></StagePortal>}
    </div>
  )
}
