// Offers · Item quantity rule · Specific products (mobile 1274:3799): tick the products the quantity counts for.
// Search, category chips and the New Order list / photo grid, with a tick in place of the quantity.
import { useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { SearchField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import PopupFooter from '../../components/ui/PopupFooter'
import ViewSwitch, { type ViewMode } from '../../components/ui/ViewSwitch'
import { products } from '../products/store'
import { CATEGORIES } from '../newbill/data'
import Results, { tilesPerRow } from '../newbill/order/Results'
import { productRows } from '../newbill/order/rows'
import { Modal, ModalHeader, useKeys } from '../newbill/parts'

const ALL = 'All', CHOSEN = 'Chosen'

export default function ChooseProductsModal({ value, subtitle = 'Only these products count towards the item quantity', shopOnly, onClose, onSave }: {
  value: string[]; subtitle?: string; /** only products on the Products page with one stock figure (a stock purchase) */ shopOnly?: boolean; onClose: () => void; onSave: (ids: string[]) => void }) {
  const [sel, setSel] = useState(() => new Set(value))
  const [q, setQ] = useState('')
  const [chip, setChip] = useState(ALL)
  const [view, setView] = useState<ViewMode>('grid')
  const [hi, setHi] = useState(0)
  const search = useRef<HTMLInputElement>(null)

  const onlyChosen = chip === CHOSEN && sel.size > 0
  const rows = useMemo(() => {
    const all = productRows(q, chip, onlyChosen ? [...sel] : undefined)
    if (!shopOnly) return all
    const plain = new Set(products.get().filter(p => !p.variants?.length).map(p => p.id))
    return all.filter(r => plain.has(r.key))
  }, [q, chip, onlyChosen, sel, shopOnly])
  const at = Math.min(hi, rows.length - 1)
  const toggle = (id: string) => setSel(s => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })
  const save = () => { if (sel.size) onSave([...sel]) }

  const move = (d: number) => setHi(Math.max(0, Math.min(rows.length - 1, at + d)))
  const upDown = (d: number) => (e: KeyboardEvent) => { e.preventDefault(); move(d * (view === 'grid' ? tilesPerRow() : 1)) }
  // ← → step between photos once the cursor is at the end of the typed text
  const side = (d: number) => (e: KeyboardEvent) => {
    const el = e.target instanceof HTMLInputElement ? e.target : null
    if (view !== 'grid' || (el && (d > 0 ? el.selectionStart !== el.value.length : el.selectionEnd !== 0))) return
    e.preventDefault(); move(d)
  }
  useKeys({
    Escape: e => { e.preventDefault(); onClose() },
    'Ctrl+Enter': e => { e.preventDefault(); save() },
    Enter: e => { e.preventDefault(); if (rows[at]) toggle(rows[at].key) },
    ArrowDown: upDown(1), ArrowUp: upDown(-1), ArrowRight: side(1), ArrowLeft: side(-1),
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
          ? <Results rows={rows} hi={at} view={view} picked={sel} onPick={r => toggle(r.key)} onHover={setHi} />
          : <p className="pt-[64px] text-center text-[14px] text-[#737380]">No products match “{q.trim()}”</p>}
      </div>
      <PopupFooter hints={[{ k: view === 'grid' ? ['↑', '↓', '←', '→'] : ['↑', '↓'], label: 'Move' }, { icon: KBD_ENTER, label: 'Tick or untick' }]}
        actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button keys="Ctrl Enter" disabled={!sel.size} onClick={save}>{sel.size ? `Choose ${sel.size} ${sel.size === 1 ? 'product' : 'products'}` : 'Choose products'}</Button></>} />
    </Modal>
  )
}
