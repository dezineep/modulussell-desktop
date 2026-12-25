// Offers · Item quantity rule · Specific products (mobile 1274:3799): tick the products the quantity counts for.
// Search, category chips and the New Order list / photo grid, with a tick in place of the quantity.
import { useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { markDirty } from '../../components/ui/discardGuard'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import PopupFooter from '../../components/ui/PopupFooter'
import ViewSwitch, { type ViewMode } from '../../components/ui/ViewSwitch'
import { CATEGORIES } from '../newbill/data'
import Results, { tilesPerRow, type RowCost } from '../newbill/order/Results'
import { productRows } from '../newbill/order/rows'
import { Modal, ModalHeader, useKeys } from '../newbill/parts'

const ALL = 'All', CHOSEN = 'Chosen'

export default function ChooseProductsModal({ value, subtitle = 'Only these products count towards the item quantity', only, allowNone, cost, paused, onClose, onSave }: {
  value: string[]; subtitle?: string; /** list just these */ only?: Set<string>; /** everything can be unticked again */ allowNone?: boolean; /** buying: the purchase price instead of the selling price, typed in on ticked products */ cost?: (row: string) => RowCost; /** a pop-up on top has the keys */ paused?: boolean; onClose: () => void; onSave: (ids: string[]) => void }) {
  const [sel, setSel] = useState(() => new Set(value))
  const [q, setQ] = useState('')
  const [chip, setChip] = useState(ALL)
  const [view, setView] = useState<ViewMode>(cost ? 'list' : 'grid')
  const [hi, setHi] = useState(0)
  const search = useRef<HTMLInputElement>(null)

  const onlyChosen = chip === CHOSEN && sel.size > 0
  const rows = useMemo(() => {
    const all = productRows(q, chip, onlyChosen ? [...sel] : undefined)
    return only ? all.filter(r => only.has(r.key)) : all
  }, [q, chip, onlyChosen, sel, only])
  const at = Math.min(hi, rows.length - 1)
  const changed = () => markDirty(search.current) // closing now would lose the ticks, so it asks first
  const toggle = (id: string) => { changed(); setSel(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n }) }
  const clearing = !!allowNone && !sel.size && value.length > 0
  const wrong = !!cost && [...sel].some(id => cost(id).error)
  const save = () => { if (!wrong && (sel.size || clearing)) onSave([...sel]) }

  const move = (d: number) => setHi(Math.max(0, Math.min(rows.length - 1, at + d)))
  const inPrice = (e: KeyboardEvent) => e.target instanceof HTMLElement && !!e.target.closest('[data-price]')
  /** the highlighted product's purchase price, or back to the search when it isn't ticked */
  const toPrice = () => requestAnimationFrame(() => (document.querySelector<HTMLInputElement>('[data-popup] [data-hi="true"] [data-price]') ?? search.current)?.focus())
  const upDown = (d: number) => (e: KeyboardEvent) => { e.preventDefault(); move(d * (view === 'grid' ? tilesPerRow() : 1)); if (inPrice(e)) toPrice() }
  // ← → step between photos once the cursor is at the end of the typed text
  const side = (d: number) => (e: KeyboardEvent) => {
    const el = e.target instanceof HTMLInputElement ? e.target : null
    if (view !== 'grid' || inPrice(e) || (el && (d > 0 ? el.selectionStart !== el.value.length : el.selectionEnd !== 0))) return
    e.preventDefault(); move(d)
  }
  useKeys(paused ? {} : {
    Escape: e => { e.preventDefault(); if (inPrice(e)) search.current?.focus(); else onClose() },
    'Ctrl+Enter': e => { e.preventDefault(); save() },
    Enter: e => { e.preventDefault(); if (inPrice(e)) search.current?.focus(); else if (rows[at]) toggle(rows[at].key) },
    ArrowDown: upDown(1), ArrowUp: upDown(-1), ArrowRight: side(1), ArrowLeft: side(-1),
    ...(cost && { 'Alt+r': (e: KeyboardEvent) => { e.preventDefault(); if (rows[at]) { if (!sel.has(rows[at].key)) changed(); setSel(s => new Set(s).add(rows[at].key)); toPrice() } } }),
    'Alt+v': e => { e.preventDefault(); setView(v => (v === 'list' ? 'grid' : 'list')) },
  })

  return (
    <Modal width={1040} gap={16} onClose={onClose} className="h-[720px]">
      <ModalHeader title="Choose products" subtitle={subtitle} onClose={onClose} />
      <div className="flex w-full items-center gap-[8px]">
        <SearchField size="popup" className="min-w-0 flex-1" inputRef={search} autoFocus value={q} onChange={v => { setQ(v); setHi(0) }} placeholder="Search products" />
        <Keys k={['Alt', 'V']} /><ViewSwitch view={view} onChange={setView} />
      </div>
      <div className="no-scrollbar w-full shrink-0 overflow-x-auto">
        <FilterChips value={onlyChosen ? CHOSEN : chip === CHOSEN ? ALL : chip} onChange={c => { setChip(c); setHi(0); search.current?.focus() }}
          options={[ALL, ...(sel.size ? [{ id: CHOSEN, label: `Chosen · ${sel.size}` }] : []), ...Object.keys(CATEGORIES)]} />
      </div>
      <div className="flex min-h-0 w-full flex-1 flex-col">
        {rows.length
          ? <Results rows={rows} hi={at} view={view} picked={sel} cost={cost} onPick={r => toggle(r.key)} onHover={setHi} />
          : <p className="pt-[64px] text-center text-body-medium text-slate-540">No products match “{q.trim()}”</p>}
      </div>
      <PopupFooter hints={[{ k: view === 'grid' ? ['↑', '↓', '←', '→'] : ['↑', '↓'], label: 'Move' }, { icon: KBD_ENTER, label: 'Tick or untick' }, ...(cost ? [{ k: ['Alt', 'R'], label: 'Purchase price' }] : [])]}
        actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button keys="Ctrl Enter" disabled={wrong || (!sel.size && !clearing)} onClick={save}>{sel.size ? `Choose ${sel.size} ${sel.size === 1 ? 'product' : 'products'}` : clearing ? 'Remove all' : 'Choose products'}</Button></>} />
    </Modal>
  )
}
