// New Order · full screen, keyboard first (Figma section 3465:62413: 03a, 03h, 03 grid, 03n, 03n-grid, 03s, 03x).
// One search box: "polo" finds a product, ", s, maroon" narrows its options. Arrows move, Enter adds, Esc clears then goes back.
// Scanner (03f*, 03g), Quick bill (03i–03l) and Checkout (03c, 04) open on top; sidebar Scan item / Quick bill open them alone.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import Kbd, { KbdHint } from '../../components/ui/Kbd'
import ViewSwitch from '../../components/ui/ViewSwitch'
import FilterChips from '../../components/ui/FilterChips'
import TopBar from '../../components/TopBar'
import Toast, { type ToastNote } from '../../components/ui/Toast'
import { Stage, useNav } from '../../nav'
import { clearDirect, peekDirect, peekPrefill, peekScanCode } from './direct'
import './fromProducts' // Products items join the New Order catalogue
import CheckoutFlow from './checkout/CheckoutFlow'
import EnterQuantityModal from './EnterQuantityModal'
import ScannerModal, { pickForUnknown } from './ScannerModal'
import useOrderScan from './order/useOrderScan'
import AddByAmountModal from './AddByAmountModal'
import QuickBillModal from './QuickBillModal'
import HeldOrdersModal from './HeldOrdersModal'
import { getUnitShort, type AddProductDraft } from '../products/addproduct/addProductState'
import { HELD, park, type HeldOrder } from './held'
import { BARCODES, CATEGORIES, DEMO_CART, PRODUCTS, amountLine, nextItemName, batchCount, batchLine, byId, rupees, variantKey, type Cart, type Product, type Tag } from './data'
import { Modal, keyName, useKeys } from './parts'
import SearchBox from './order/SearchBox'
import Results, { type RowActions } from './order/Results'
import BillPanel, { billStats } from './order/BillPanel'
import ShortcutsModal from './order/ShortcutsModal'
import BatchModal from './order/BatchModal'
import { low, wordMatch, productRows, variantRows, type Row } from './order/rows'
import { macKeys } from '../../components/platform'
import { nextOrderNo } from '../../data/orderNo'

const AddProductModal = lazy(() => import('../products/addproduct/AddProductModal'))

type View = 'grid' | 'list'
type Pop =
  | null
  | { t: 'weight'; id: string }
  | { t: 'scanner' }
  | { t: 'quick'; calc: boolean }
  | { t: 'clear'; back?: boolean }
  | { t: 'held' }
  | { t: 'amount'; back?: boolean }
  | { t: 'newproduct'; name?: string }
  | { t: 'keys' }
  | { t: 'checkout' }
  | { t: 'batch'; row: Row }

const ALL = 'All'

/** Header pill (Figma 03a header actions): 42 tall, icon + navy label + key caps. */
function HeaderPill({ icon, label, keys, onClick }: { icon: string; label: string; keys: string[]; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="press flex h-[42px] shrink-0 items-center gap-[8px] rounded-full bg-white py-[8px] pl-[16px] pr-[8px] shadow-[inset_0_0_0_1px_#e4e4e4] hover:bg-[rgba(38,31,142,0.04)]">
      <img alt="" className="block size-[16px]" src={icon} />
      <span className="text-[13px] font-semibold leading-[16px] text-[#261f8e] whitespace-nowrap">{label}</span>
      <span className="flex gap-[4px]">{keys.map(k => <Kbd key={k}>{k}</Kbd>)}</span>
    </button>
  )
}

/** 03x Clear this bill? — Esc keeps billing, Enter clears. */
function ClearBillModal({ cart, onKeep, onClear }: { cart: Cart; onKeep: () => void; onClear: () => void }) {
  const { ids, pay } = billStats(cart)
  useKeys({
    Escape: e => { e.preventDefault(); e.stopPropagation(); onKeep() },
    Enter: e => { e.preventDefault(); e.stopPropagation(); if (!e.repeat) onClear() },
  })
  return (
    <Modal width={420} gap={24} onClose={onKeep} className="!p-[24px]">
      <div className="flex w-full flex-col gap-[8px]">
        <p className="text-[20px] font-medium leading-[24px] text-[#1a1a1a]">Clear this bill?</p>
        <p className="text-[14px] leading-[18px] text-[#6b6b6b]">{ids.length} items worth {rupees(pay)} are in this bill. Closing will remove them, and this can’t be undone.</p>
      </div>
      <div className="flex w-full gap-[8px]">
        <div className="flex flex-1 flex-col items-center gap-[8px]">
          <Button variant="secondary" fill onClick={onKeep} className="w-full">Keep billing</Button>
          <Kbd>Esc</Kbd>
        </div>
        <div className="flex flex-1 flex-col items-center gap-[8px]">
          <Button variant="danger" fill onClick={onClear} className="w-full">Clear bill</Button>
          <Kbd>Enter</Kbd>
        </div>
      </div>
    </Modal>
  )
}

export default function NewBill() {
  const { go, base } = useNav()
  const [cart, setCart] = useState<Cart>({})
  const [billNo, setBillNo] = useState(nextOrderNo)
  const [toastHeld, setToastHeld] = useState<HeldOrder | null>(null) // last parked bill, for the toast's Undo
  const [view, setView] = useState<View>('list')
  const [chip, setChip] = useState(ALL)
  const [text, setText] = useState(() => peekPrefill() ?? '')
  const [focus, setFocus] = useState(0) // 0 = cursor in the search box, -1 = deselected (Alt C)
  const [hi, setHi] = useState(-1) // -1 = the search box holds the selection; ↓ moves it onto the rows
  const [billFocus, setBillFocus] = useState(-1)
  const [catalogVer, setCatalogVer] = useState(0)
  const [note, setNote] = useState<ToastNote | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // opened from the sidebar's Scan item / Quick bill (or F4 / F8 elsewhere): show only that, New Order stays hidden
  const [direct, setDirect] = useState(peekDirect)
  const [firstScan] = useState(peekScanCode)
  useEffect(() => clearDirect(), [])
  const [pop, setPop] = useState<Pop>(() => (direct === 'quick' ? { t: 'quick', calc: false } : direct === 'scan' ? { t: 'scanner' } : null))
  // opened from checkout's "Add items": closing goes back to checkout, no Clear bill warning
  const [addingMore, setAddingMore] = useState(false)
  const [discardScan, setDiscardScan] = useState(false)

  const close = () => {
    if (!direct) return setPop(null)
    // scanner opened on its own (Scan item / a scan on another page) with items on the bill: the same
    // Clear bill warning as New Order, shown over the scanner so Keep goes straight back to scanning
    if (pop?.t === 'scanner' && Object.keys(cart).length) setDiscardScan(true); else go(base)
  }
  const leave = () => go(base)
  const exit = () => (addingMore ? (setAddingMore(false), setPop({ t: 'checkout' })) : Object.keys(cart).length ? setPop({ t: 'clear' }) : leave())

  // ── cart ──
  const update = (id: string, fn: (l: Cart[string] | undefined) => Cart[string] | null) =>
    setCart(c => { const n = { ...c }; const l = fn(c[id]); if (l) n[id] = l; else delete n[id]; return n })
  const incKey = (id: string, unit: number) => update(id, l => ({ ...l, qty: (l?.qty ?? 0) + 1, unit: l?.unit ?? unit }))
  const decKey = (id: string) => update(id, l => (l && l.qty > 1 ? { ...l, qty: l.qty - 1 } : null))
  const setKey = (id: string, n: number, unit: number) => update(id, l => (n ? { ...l, qty: n, unit: l?.unit ?? unit } : null))
  const scan = (id: string, choice?: number) => {
    const p = byId[id]
    if (p.variants) return incKey(variantKey(id, choice ?? 0), p.variants[choice ?? 0].price)
    if (p.kind === 'single') incKey(id, p.unit)
  }
  const hold = (total: number) => {
    setToastHeld(park(cart, total)); fresh()
  }
  // Resume a held bill; a bill already open is parked in its place, never lost
  const resume = (h: HeldOrder) => {
    HELD.splice(HELD.indexOf(h), 1)
    if (Object.keys(cart).length) park(cart, billStats(cart).pay)
    setCart(h.cart); setPop(null); setBillFocus(-1)
  }
  const openHeld = () => { fresh(); setPop({ t: 'held' }) }
  // a new order starts clean: empty bill, empty boxes, cursor back in the product box
  const fresh = () => {
    setCart({}); setBillNo(nextOrderNo()); setText(''); setFocus(0); setHi(-1); setBillFocus(-1); setChip(ALL)
    setAddingMore(false); setDirect(null); setPop(null)
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  // a hardware scanner on New Order: the code goes straight onto the bill and never into the search box
  useOrderScan(inputRef, !direct && !pop, code => {
    const hit = BARCODES[code] ?? pickForUnknown(code, cart)
    scan(hit.id, hit.choice)
    const p = byId[hit.id]
    const opt = p.variants ? ` · ${p.variants[hit.choice ?? 0].tags.join(' · ')}` : ''
    setNote({ title: 'Scanned · added to bill', detail: `${p.name}${opt}` })
  })
  // Bill paid › Options › Edit / Cancel: that bill is done, so start the next one and say what happened
  const startNew = (n: ToastNote) => { fresh(); setNote(n) }

  // ── search: "product, option, option" ──
  const [head, ...rest] = text.split(',')
  const filters = rest.map(x => x.trim()).filter(Boolean)
  const matches = productRows(head, chip)
  // a comma picks the best match (an exact name wins); its options are then narrowed by the parts after it
  const top = matches.find(r => wordMatch(r.p.name, head) === 0 && low(r.p.name).replace(/[\s\-'’.]/g, '') === low(head).replace(/[\s\-'’.]/g, '')) ?? matches[0]
  const picked: Product | null = rest.length && top?.p.variants ? top.p : null
  const pick = (p: Product) => { setText(`${p.name}, `); setFocus(0); setHi(-1) }
  const unpick = () => { setText(''); setFocus(0); setHi(-1) }
  const type = (v: string) => { setText(v); setHi(-1) }
  // Alt C: leave the bill line, else clear the picked product, else leave the search box (text kept; outline and row highlight go)
  const clearSelection = () => {
    if (billFocus >= 0) setBillFocus(-1)
    else { setHi(-1); setFocus(-1); (document.activeElement as HTMLElement | null)?.blur() } // one press drops the box outline and the row highlight
  }
  const backToSearch = () => { setFocus(0); setHi(-1); inputRef.current?.focus() }
  // Esc peels: row selection back to the box → options typed after the comma → the whole text → leave New Order
  // Esc steps back one level (highlight → options → product → leave); Shift Esc wipes product + options at once
  const clearAll = () => { setHi(-1); unpick(); inputRef.current?.focus() }
  const escape = (e?: KeyboardEvent) => {
    if (e?.shiftKey && text) clearAll()
    else if (hi >= 0) setHi(-1)
    else if (picked && filters.length) setText(`${picked.name}, `)
    else if (picked && billOnly) setBillOnly(false)
    else if (text) unpick()
    else exit()
  }
  const dims = picked?.dims ?? []
  useEffect(() => { if (!pop && focus === 0) inputRef.current?.focus() }, [focus, pop])
  // first open: the screen may still be loading / animating in when the effect above runs, so its focus() can miss.
  // Keep trying for a moment until the search box really has focus (stops if anything else takes focus first).
  useEffect(() => {
    let tries = 0
    const t = window.setInterval(() => {
      const el = inputRef.current
      if (++tries > 30 || (el && document.activeElement === el)) return clearInterval(t)
      const free = document.activeElement === document.body || document.activeElement === null
      if (el && free && !document.querySelector('[aria-modal], [data-overlay]')) el.focus()
    }, 50)
    return () => clearInterval(t)
  }, [])
  // in the bill the cursor leaves the search box (keys act on the picked line); back in products it returns
  const inBill = billFocus >= 0
  useEffect(() => {
    if (inBill) (document.activeElement as HTMLElement | null)?.blur()
    else if (!pop && focus === 0) inputRef.current?.focus()
  }, [inBill]) // eslint-disable-line react-hooks/exhaustive-deps

  // mobile VS4: "In bill · N" shows only the variants already on this bill
  const [billOnly, setBillOnly] = useState(false)
  useEffect(() => setBillOnly(false), [picked?.id])
  const allVariantRows = picked ? variantRows(picked, filters) : []
  const inBillCount = picked ? variantRows(picked, []).filter(r => cart[r.key]).length : 0
  const rows: Row[] = picked ? (billOnly && inBillCount ? allVariantRows.filter(r => cart[r.key]) : allVariantRows) : matches
  const chips = [{ id: ALL, label: `All · ${PRODUCTS.length}` }, ...Object.keys(CATEGORIES)]
  const chipIds = [ALL, ...Object.keys(CATEGORIES)]
  // variant mode: one chip per option value (Size, then Colour…). The chips write into the same "product, option" text,
  // so typing and tapping stay in step; a second value of the same option replaces the first (S → M), a tapped one turns off
  const sq = (s: string) => s.toLowerCase().replace(/[\s\-'’.]/g, '')
  const optCols = Array.from({ length: Math.max(0, ...(picked?.variants ?? []).map(v => v.tags.length)) }, (_, i) => [...new Set((picked?.variants ?? []).map(v => v.tags[i]).filter(Boolean))])
  const optChips = optCols.flat()
  const optCount = (t: string) => (picked?.variants ?? []).filter(v => v.tags.includes(t)).length
  const onOpts = optChips.filter(t => filters.some(f => sq(f) === sq(t)))
  const setFilters = (fs: string[]) => { setText(`${picked!.name}, ${fs.join(', ')}`); setHi(-1) }
  const IN_BILL = '~inbill'
  const toggleOpt = (t: string) => {
    if (t === IN_BILL) { setBillOnly(b => !b); setHi(-1); return }
    if (t === ALL) { setBillOnly(false); return setFilters([]) }
    const col = optCols.find(c => c.includes(t)) ?? [t]
    const was = onOpts.includes(t)
    const kept = filters.filter(f => !col.some(c => sq(c) === sq(f)))
    setFilters(was ? kept : [...kept, t])
  }
  const moveChip = (d: number) => {
    if (picked) {
      const ids = [ALL, ...optChips], cur = onOpts.length === 1 && filters.length === 1 ? onOpts[0] : ALL
      const next = ids[(ids.indexOf(cur) + d + ids.length) % ids.length]
      return setFilters(next === ALL ? [] : [next])
    }
    setChip(c => chipIds[(chipIds.indexOf(c) + d + chipIds.length) % chipIds.length]); setHi(-1)
  }
  void catalogVer
  const hiRow = hi >= 0 ? rows[Math.min(hi, rows.length - 1)] : undefined

  // ── row actions ──
  const act: RowActions = {
    add: r => {
      if (r.unit != null) return incKey(r.key, r.unit)
      if (r.p.variants) return pick(r.p)
      if (r.p.kind === 'weight') return setPop({ t: 'weight', id: r.p.id })
      if (r.p.kind === 'single') incKey(r.key, r.p.unit)
    },
    inc: r => act.add(r),
    dec: r => decKey(r.key),
    set: (r, n) => setKey(r.key, n, r.unit ?? (r.p.kind === 'single' ? r.p.unit : 0)),
    batches: r => setPop({ t: 'batch', row: r }),
  }
  // Products "Add to bill": add the product straight away (variants open their picker, loose items ask the weight)
  const fromProducts = useRef(!!peekPrefill())
  useEffect(() => {
    if (!fromProducts.current || !rows[0]) return
    fromProducts.current = false
    act.add(rows[0])
    if (rows[0].p.kind === 'single' && !rows[0].p.variants) setText('')
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const hiBatch = hiRow && batchCount(hiRow.batches) ? hiRow : undefined

  // ── keyboard (pop-ups on top handle their own keys) ──
  const lineIds = Object.keys(cart).reverse() // same order as the bill panel: newest on top
  const hasCart = lineIds.length > 0
  const checkout = () => { if (hasCart) { setBillFocus(-1); setAddingMore(false); setPop({ t: 'checkout' }) } }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (pop || direct) return
      const k = keyName(e)
      const stop = () => { e.preventDefault(); e.stopPropagation() }
      const global: Record<string, () => void> = {
        F2: () => {}, F4: () => setPop({ t: 'scanner' }), F8: () => setPop({ t: 'quick', calc: false }), // old keys, still work
        'Alt+n': () => {}, 'Alt+s': () => setPop({ t: 'scanner' }), 'Alt+q': () => setPop({ t: 'quick', calc: false }),
        F9: checkout, 'Ctrl+Enter': checkout, '?': () => setPop({ t: 'keys' }),
        'Alt+a': () => setPop({ t: 'amount' }), 'Alt+x': () => hasCart && setPop({ t: 'clear' }),
        'Alt+c': clearSelection,
        // Alt [ / Alt ]: previous / next category chip, without leaving the search box
        'Alt+[': () => moveChip(-1), 'Alt+]': () => moveChip(1),
        'Alt++': () => setPop({ t: 'newproduct', name: rows.length || picked ? '' : head.trim() }), 'Alt+v': () => setView(v => (v === 'list' ? 'grid' : 'list')),
        // Tab (or Shift Tab): products ⇄ bill, one key both ways; Alt B still goes in
        Tab: () => setBillFocus(f => (f >= 0 ? -1 : hasCart ? 0 : -1)),
        'Alt+b': () => hasCart && setBillFocus(f => Math.max(f, 0)),
        'Alt+h': () => hasCart && hold(billStats(cart).pay),
        'Alt+o': () => HELD.length > 0 && setPop({ t: 'held' }),
        D: () => { if (!(e.target instanceof HTMLInputElement)) setCart(DEMO_CART) }, // prototype: Shift+D seeds the Figma 03 bill
      }
      if (global[k]) { stop(); return global[k]() }
      if (e.ctrlKey || e.altKey || e.metaKey) return
      // search box deselected (Alt C): / or simply typing goes back to it; focusing now lets the typed key land in it
      if (focus < 0 && billFocus < 0) {
        if (e.key === '/') { stop(); return backToSearch() }
        if (e.key.length === 1 && !'+-=?'.includes(e.key)) return backToSearch()
      }

      if (billFocus >= 0) { // Alt B: ↑↓ pick a bill line, → / + one more, ← / − one less, Del removes it, Enter one more, Tab / Esc back to products
        const id = lineIds[billFocus]
        const l = cart[id]
        const bill: Record<string, () => void> = {
          ArrowDown: () => setBillFocus(f => Math.min(f + 1, lineIds.length - 1)),
          ArrowUp: () => setBillFocus(f => Math.max(f - 1, 0)),
          '+': () => (l.grams != null ? setPop({ t: 'weight', id }) : incKey(id, l.unit)), '=': () => bill['+'](), ArrowRight: () => bill['+'](), Enter: () => bill['+'](),
          '-': () => decKey(id), ArrowLeft: () => decKey(id),
          Delete: () => { update(id, () => null); setBillFocus(f => (lineIds.length > 1 ? Math.min(f, lineIds.length - 2) : -1)) },
          Escape: () => setBillFocus(-1),
        }
        if (bill[e.key]) { stop(); bill[e.key]() }
        return
      }

      // a row holds the selection: / hands it back to the box instead of typing a slash, Space opens its batches
      if (e.key === '/' && hi >= 0) { stop(); return backToSearch() }
      if (e.key === ' ' && hiBatch) { stop(); return act.batches(hiBatch) }
      const step = view === 'grid' ? 2 : 1
      const box: Record<string, () => void> = {
        // one selection at a time: ↓ from the box goes onto the first row, ↑ past the top row hands it back to the box
        ArrowDown: () => setHi(i => Math.min(i + (i < 0 ? 1 : step), rows.length - 1)),
        ArrowUp: () => setHi(i => (i - step < 0 ? -1 : i - step)),
        // Enter in the box adds a lone match straight away; with several it steps down to the first (Checkout is Ctrl Enter)
        Enter: () => (hiRow ? act.add(hiRow) : rows.length === 1 ? act.add(rows[0]) : rows.length > 1 && setHi(0)),
        '+': () => hiRow && act.inc(hiRow), '=': () => hiRow && act.inc(hiRow),
        '-': () => hiRow && act.dec(hiRow),
        Escape: () => escape(e),
      }
      // list: ← → change the selected row's qty (like + −); grid: ← → at the caret's edge move the tile
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && view === 'list') {
        if (hiRow) { stop(); (e.key === 'ArrowRight' ? act.inc : act.dec)(hiRow) }
        return
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && view === 'grid') {
        const el = e.target instanceof HTMLInputElement ? e.target : null
        const right = e.key === 'ArrowRight'
        if (!el || (right ? el.selectionStart === el.value.length : el.selectionEnd === 0)) { stop(); setHi(i => (right ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0))) }
        return
      }
      if (box[e.key]) { stop(); box[e.key]() }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })

  const total = picked?.variants?.length ?? 0
  const hidden = picked && filters.length ? total - allVariantRows.length : 0
  // e.g. "S, Maroon" from the first variant, so the comma syntax is easy to copy
  const example = picked?.variants?.[0]?.tags.slice(0, 2).join(', ')
  const viewSwitch = (
    <span className="flex items-center gap-[8px]">
      <span className="flex gap-[4px]"><Kbd>Alt</Kbd><Kbd>V</Kbd></span>
      <ViewSwitch view={view} onChange={setView} />
    </span>
  )

  return (
    <Stage overlay>
      {!direct && (
        <div role="main" aria-label="New Order" className="absolute inset-0 flex flex-col gap-[24px] bg-white px-[24px] pb-[16px] pt-[24px] [animation:fadeIn_.18s_ease-out]">
          <div className="relative shrink-0">
            <TopBar title={addingMore ? 'Add items' : 'New Order'}
              subtitle={addingMore ? 'Pick items to add to this bill · Esc goes back to checkout' : `Bill ${billNo} · type, use arrows, press Enter`}
              onBack={exit} backKey="Esc"
              right={
                <span className="mr-[8px] flex gap-[8px]">
                  {HELD.length > 0 && <HeaderPill icon="/figma/pause-circle.svg" label={`On hold · ${HELD.length}`} keys={['Alt', 'O']} onClick={() => setPop({ t: 'held' })} />}
                  <HeaderPill icon="/figma/nb-rupee-add.svg" label="By amount" keys={['Alt', 'A']} onClick={() => setPop({ t: 'amount' })} />
                  <HeaderPill icon="/figma/hg-add-01-navy.svg" label="New product" keys={['Alt', '+']} onClick={() => setPop({ t: 'newproduct' })} />
                  <HeaderPill icon="/figma/nb-scan.svg" label="Scan item" keys={['Alt', 'S']} onClick={() => setPop({ t: 'scanner' })} />
                  <HeaderPill icon="/figma/nb-quickbill.svg" label="Quick bill" keys={['Alt', 'Q']} onClick={() => setPop({ t: 'quick', calc: false })} />
                </span>
              } />
          </div>

          <div className="flex min-h-0 flex-1 gap-[24px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
              <SearchBox
                label={picked ? `Product · ${picked.name} · ${total} variants` : 'Product'}
                value={text}
                placeholder="Type a product, then options with commas — e.g. polo, s, maroon"
                ghost={picked && !filters.length && text.trimEnd().endsWith(',') ? `${text.endsWith(' ') ? '' : ' '}e.g. ${example}` : undefined}
                on={billFocus < 0 && focus === 0 && hi < 0}
                inputRef={inputRef}
                onChange={type}
                onFocus={() => { setFocus(0); setBillFocus(-1) }}
                onClear={() => { unpick(); inputRef.current?.focus() }}
                onDeselect={clearSelection}
                clearLabel={filters.length ? 'Clear options' : 'Clear'}
                onEsc={escape}
                onClearAll={picked && filters.length ? clearAll : undefined}
                onReselect={billFocus < 0 ? backToSearch : undefined}
              />
              <p className="-mt-[12px] text-[12px] leading-[14px] text-[#8c8c8c]">
                {picked
                  ? `Add a comma and any ${dims.join(', ')} to narrow, in any order (e.g. ${example}).`
                  : 'Type a product, then a comma and its options to narrow: polo, s, maroon. Arrows move, Enter adds, type a number to set qty.'}
              </p>
              <div className="flex h-[42px] shrink-0 items-center gap-[16px]">
                {picked ? (
                  // the picked product's options as chips, multi-select: tap S then Black, or type "s, black"
                  <>
                    <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar">
                      <FilterChips
                        options={[
                          ...(inBillCount ? [{ id: IN_BILL, label: `In bill · ${inBillCount}` }] : []),
                          { id: ALL, label: `All · ${total}` },
                          ...optChips.map(t => ({ id: t, label: `${t} · ${optCount(t)}` })),
                        ]}
                        value={billOnly && inBillCount ? [IN_BILL, ...onOpts] : onOpts.length ? onOpts : ALL} onChange={toggleOpt} />
                    </div>
                    <KbdHint k={['Alt', '[', ']']} label="Option" />
                    <KbdHint k="Esc" label={filters.length || billOnly ? 'Clear options' : 'Clear product'} onClick={escape} />
                  </>
                ) : (
                  // many categories: the chip row scrolls sideways
                  <>
                    <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar"><FilterChips options={chips} value={chip} onChange={c => { setChip(c); setHi(-1) }} /></div>
                    <KbdHint k={['Alt', '[', ']']} label="Category" />
                  </>
                )}
                {viewSwitch}
              </div>
              {rows.length ? (
                <Results key={view + (picked?.id ?? '')} rows={rows} cart={cart} hi={inBill ? -1 : Math.min(hi, rows.length - 1)} view={view} variantMode={!!picked} act={act} onHover={setHi} />
              ) : (
                <div className="flex flex-1 flex-col items-center gap-[8px] pt-[64px] text-center">
                  <p className="text-[16px] font-medium text-[#2b2b2b]">No match for “{text.trim()}”</p>
                  <p className="text-[13px] text-[#737380]">{macKeys('Press Esc to clear, Alt A to add it by amount, or Alt + for a new product')}</p>
                  <Button size="md" variant="secondary" icon="/figma/hg-add-01-navy.svg" className="mt-[8px]"
                    onClick={() => setPop({ t: 'newproduct', name: picked ? '' : head.trim() })}>
                    {picked ? 'Add a new product' : `Add “${head.trim()}” as new product`}
                    <span className="ml-[8px] inline-flex gap-[4px] align-middle"><Kbd>Alt</Kbd><Kbd>+</Kbd></span>
                  </Button>
                </div>
              )}
              {hidden > 0 && (
                <div className="flex shrink-0 items-center gap-[16px] rounded-[16px] bg-[#f7f7fb] p-[16px]">
                  <p className="flex-1 text-[14px] font-medium text-[#424242]">{hidden} more variants hidden by {filters.join(' + ')}</p>
                  <KbdHint k="Esc" label="Clear options" onClick={escape} />
                </div>
              )}
            </div>

            <BillPanel cart={cart} focus={billFocus}
              onInc={id => (cart[id].grams != null ? setPop({ t: 'weight', id }) : incKey(id, cart[id].unit))} onDec={decKey}
              onSet={(id, n) => setKey(id, n, cart[id].unit)} onWeight={id => setPop({ t: 'weight', id })}
              onHold={() => hold(billStats(cart).pay)} onCheckout={checkout}
              onGoToBill={() => setBillFocus(0)} onBackToProducts={() => setBillFocus(-1)} />
          </div>

          <div data-kbd className="flex shrink-0 flex-wrap items-center gap-[16px]">
            {billFocus >= 0 ? (
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k={['←', '→']} label="Qty" /><KbdHint k="Del" label="Remove" />
                <KbdHint k="Tab" label="Back to products" onClick={() => setBillFocus(-1)} />
                <KbdHint k={['Ctrl', 'Enter']} label="Checkout" onClick={checkout} />
              </>
            ) : (
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k="Enter" label="Add" />
                <KbdHint k={view === 'list' ? ['←', '→'] : ['+', '−']} label="Qty · or type" />
                <KbdHint k="Space" label="Pick batch" disabled={!hiBatch} onClick={() => hiBatch && act.batches(hiBatch)} />
                <KbdHint k="," label="Narrow options" />
                <KbdHint k="Tab" label="Bill" disabled={!hasCart} onClick={() => setBillFocus(0)} />
                <KbdHint k={['Alt', 'S']} label="Scan" onClick={() => setPop({ t: 'scanner' })} />
                <KbdHint k={['Alt', 'Q']} label="Quick bill" onClick={() => setPop({ t: 'quick', calc: false })} />
                <KbdHint k="?" label="All shortcuts" onClick={() => setPop({ t: 'keys' })} />
                <KbdHint k={['Alt', '+']} label="New product" onClick={() => setPop({ t: 'newproduct' })} />
                {focus < 0
                  ? <KbdHint k="/" label="Back to search" onClick={backToSearch} />
                  : <KbdHint k={['Alt', 'C']} label="Deselect search" onClick={clearSelection} />}
                <KbdHint k="Esc" label="Clear / back" onClick={escape} />
              </>
            )}
          </div>
        </div>
      )}

      {pop?.t === 'weight' && byId[pop.id]?.kind === 'weight' && (() => {
        const p = byId[pop.id] as Product & { kind: 'weight' }
        return <EnterQuantityModal p={p} grams={cart[p.id]?.grams} onClose={close} onAdd={grams => { update(p.id, () => ({ qty: 1, unit: p.perKg, grams })); close() }} />
      })()}
      {pop?.t === 'batch' && (
        <BatchModal row={pop.row} cart={cart} onClose={close}
          onAdd={qty => { for (const b of pop.row.batches ?? []) setKey(batchLine(pop.row.key, b), qty[b.no], b.price); close() }}
          onWeigh={no => setPop({ t: 'weight', id: batchLine(pop.row.key, pop.row.batches!.find(b => b.no === no)!) })} />
      )}
      {pop?.t === 'scanner' && (
        <ScannerModal cart={cart} initialCode={firstScan} paused={discardScan} onScan={scan} onScanBatch={(line, b) => incKey(batchLine(line, b), b.price)} onInc={id => incKey(id, cart[id]?.unit ?? 0)} onDec={decKey} onClose={close}
          onNewProduct={() => setPop({ t: 'newproduct' })} onCheckout={() => { setDirect(null); setPop({ t: 'checkout' }) }} />
      )}
      {pop?.t === 'newproduct' && (
        <Suspense fallback={null}>
          <AddProductModal
            name={pop.name}
            onClose={close}
            onSave={(draft?: AddProductDraft) => {
              if (draft && (draft.name.trim() || draft.mrp.trim())) {
                const id = `custom-${Date.now()}`
                const name = draft.name.trim() || 'New product'
                const unitPrice = Number(draft.mrp) || 100
                const u = getUnitShort(draft.unit)
                const img = draft.photos[0] || '/figma/nb-thumb-placeholder.svg'
                const vars = draft.variants.length
                  ? draft.variants.map(v => ({
                      tags: v.attrs,
                      price: Number(v.mrp) || unitPrice,
                      stock: Number(v.stock) || 10,
                    }))
                  : undefined
                const stock = vars
                  ? vars.reduce((s, v) => s + v.stock, 0)
                  : Number(draft.singleStock) || 10
                const created: Product = vars
                  ? {
                      id,
                      name,
                      img,
                      tags: [[`${vars.length} variants`, 'navy'], [`In stock: ${stock}`, 'green']],
                      price: rupees(Math.min(...vars.map(v => v.price))),
                      kind: 'options',
                      subtitle: `Pick ${draft.attrDefs.map(a => a.name.toLowerCase()).join(', ')}`,
                      groups: [],
                      dims: draft.attrDefs.map(a => a.name),
                      variants: vars,
                    }
                  : {
                      id,
                      name,
                      img,
                      tags: [[u, 'navy'], [`In stock: ${stock}`, 'green']],
                      price: rupees(unitPrice),
                      kind: 'single',
                      unit: unitPrice,
                    }
                PRODUCTS.unshift(created)
                byId[id] = created
                vars?.forEach((x, i) => {
                  const vid = variantKey(id, i)
                  byId[vid] = { id: vid, name, img, tags: x.tags.map(t => [t, 'navy'] as Tag), price: rupees(x.price), kind: 'single', unit: x.price }
                })
                setCatalogVer(v => v + 1)
                setText(name)
                setFocus(0)
                setHi(-1)
                setNote({ title: 'Product added', detail: `${name} is now ready to add to your bill` })
              }
              close()
            }}
          />
        </Suspense>
      )}
      {note && (
        <Toast
          key={note.detail}
          title={note.title}
          detail={note.detail}
          onClose={() => setNote(null)}
          autoDismissMs={4000}
          style={{ left: 24, bottom: 64 }}
        />
      )}
      {pop?.t === 'held' && (
        <HeldOrdersModal onClose={() => setPop(null)} onResume={resume} />
      )}
      {pop?.t === 'keys' && <ShortcutsModal onClose={() => setPop(null)} />}
      {discardScan && <ClearBillModal cart={cart} onKeep={() => setDiscardScan(false)} onClear={() => { setDiscardScan(false); setCart({}); setPop(null); leave() }} />}
      {pop?.t === 'clear' && <ClearBillModal cart={cart} onKeep={() => setPop(pop.back ? { t: 'checkout' } : null)} onClear={() => { setCart({}); setPop(null); leave() }} />}
      {pop?.t === 'amount' && (
        // opened from checkout (back): close and add both return to checkout
        <AddByAmountModal onClose={pop.back ? () => setPop({ t: 'checkout' }) : close} onAdd={(amount, qty, name) => {
          const id = amountLine(amount, name || nextItemName(cart))
          setCart(c => ({ ...c, [id]: { qty, unit: amount } }))
          if (pop.back) setPop({ t: 'checkout' }); else close()
        }} />
      )}
      {pop?.t === 'quick' && <QuickBillModal startInCalc={pop.calc} onClose={close} onPaid={close} onHeld={openHeld} onNewOrder={startNew}
        onHold={(c, total) => { setToastHeld(park(c, total)); setDirect(null); setPop(null); requestAnimationFrame(() => inputRef.current?.focus()) }} />}
      {pop?.t === 'checkout' && (
        <div className="absolute inset-0 z-20">
          <CheckoutFlow billNo={billNo} cart={cart} setCart={setCart} onHold={hold} onClose={close} onCancel={() => setPop({ t: 'clear', back: true })}
            onAddMore={() => { setAddingMore(true); setText(''); setChip(ALL); setHi(-1); setFocus(0); setPop(null) }} onScan={() => setPop({ t: 'scanner' })} onByAmount={() => setPop({ t: 'amount', back: true })} onDone={fresh} onHeld={openHeld} onNewOrder={startNew} />
        </div>
      )}
      {toastHeld && (
        <Toast key={toastHeld.id} title="Order on hold" detail={`${toastHeld.id} · ${rupees(toastHeld.total)} · ${toastHeld.items} item${toastHeld.items > 1 ? 's' : ''}`} onClose={() => setToastHeld(null)} autoDismissMs={5000}
          style={{ left: 24, bottom: 64 }} // full-screen page: no sidebar to clear, sits above the key hints row
          action={<button type="button" className="press text-[14px] font-medium text-[#261f8e] hover:underline" onClick={() => { HELD.splice(HELD.indexOf(toastHeld), 1); setCart(c => ({ ...c, ...toastHeld.cart })); setToastHeld(null) }}>Undo</button>} />
      )}
    </Stage>
  )
}
