// New Order · full screen, keyboard first (Figma section 3465:62413: 03a, 03h, 03 grid, 03n, 03n-grid, 03s, 03x).
// One search box: "polo" finds a product, ", s, maroon" narrows its options. Arrows move, Enter adds, Esc clears then goes back.
// Scanner (03f*, 03g), Quick bill (03i–03l) and Checkout (03c, 04) open on top; sidebar Scan item / Quick bill open them alone.
import { melt } from '../../components/ui/fade'
import { useTablet } from '../../components/device'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import EmptyState from '../../components/ui/EmptyState'
import { ProductsArt } from '../../components/ui/EmptyArt'
import Button from '../../components/ui/Button'
import Kbd, { KbdHint } from '../../components/ui/Kbd'
import ViewSwitch from '../../components/ui/ViewSwitch'
import FilterChips from '../../components/ui/FilterChips'
import TopBar from '../../components/TopBar'
import Toast, { type ToastNote } from '../../components/ui/Toast'
import { Canvas, useNav } from '../../nav'
import { clearDirect, peekAmount, peekDirect, peekPrefill, peekScanCode } from './direct'
import { products } from '../products/store' // importing it also joins the Products items to the New Order catalogue
import { productFromDraft } from '../products/fromDraft'
import { catalogueVersion } from './fromProducts'
import CheckoutFlow from './checkout/CheckoutFlow'
import { LineWeight } from './EnterQuantityModal'
import ScannerModal from './ScannerModal'
import { isNewCode, resolveScan } from './scanLookup'
import useOrderScan from './order/useOrderScan'
import { phoneLinkOpen, usePhoneScan } from '../../components/phoneScanner'
import AddByAmountModal from './AddByAmountModal'
import EditPriceModal from './EditPriceModal'
import QuickBillModal from './QuickBillModal'
import HeldOrdersModal from './HeldOrdersModal'
import { HELD, park, type HeldOrder } from './held'
import { CATEGORIES, DEMO_CART, PRODUCTS, amountLine, nextItemName, batchCount, batchLine, byId, isOut, lineAttrs, rupees, variantKey, withBulkPrices, withPrice, type Cart, type Product } from './data'
import { Modal, keyName, useKeys, HeaderPill } from './parts'
import SearchBox from './order/SearchBox'
import Results, { tilesPerRow, type RowActions } from './order/Results'
import BillPanel, { billStats } from './order/BillPanel'
import ShortcutsModal from './order/ShortcutsModal'
import BatchModal from './order/BatchModal'
import SubCategoryRail, { ALL_SUBS } from './order/SubCategoryRail'
import { subCategories } from './subCategories'
import { productRows, squash, variantRows, type Row } from './order/rows'
import { macKeys } from '../../components/platform'
import { allSelected } from '../../components/typeInto'
import { nextOrderNo } from '../../data/orderNo'

const AddProductModal = lazy(() => import('../products/addproduct/AddProductModal'))

type View = 'grid' | 'list'
type Pop =
  | null
  | { t: 'weight'; id: string }
  | { t: 'price'; id: string }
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
const OUT_ICON = '/figma/toast-package-remove.svg' // pg-icon/package-remove, amber (Figma toast "Product is out of stock")
const SUBS_KEY = 'sell.neworder.subcategories' // '0' once the shopkeeper hides the rail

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
        <p className="text-heading-h2 font-medium leading-[24px] text-neutral-930">Clear this bill?</p>
        <p className="text-body-medium leading-[18px] text-neutral-650">{ids.length === 1 ? '1 item' : `${ids.length} items`} worth {rupees(pay)} {ids.length === 1 ? 'is' : 'are'} in this bill. Closing will remove {ids.length === 1 ? 'it' : 'them'}, and this can’t be undone.</p>
      </div>
      <div className="flex w-full gap-[8px]">
        <Button variant="secondary" fill keys="Esc" onClick={onKeep}>Keep billing</Button>
        <Button variant="danger" fill keys="Enter" onClick={onClear}>Clear bill</Button>
      </div>
    </Modal>
  )
}

/** The pinned button in front of the scrolling chips (Hide / Show, Back); as wide as the sub-category tiles below. */
function SlotButton({ icon, label, title, k, on, onClick }: { icon: string; label: string; title: string; /** key cap */ k?: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" title={title} onMouseDown={e => e.preventDefault()} onClick={onClick}
      className={`press flex h-[32px] ${k ? 'w-[112px]' : 'w-[80px]'} shrink-0 cursor-pointer items-center justify-center gap-[8px] rounded-[12px] transition-colors ${on ? 'bg-brand-tint' : 'bg-surface shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:bg-brand/4'}`}>
      <img alt="" className="block size-[16px]" src={icon} />
      <span className="text-body-small font-medium leading-[14px] text-brand">{label}</span>
      {k && <Kbd>{k}</Kbd>}
    </button>
  )
}

export default function NewBill() {
  const { go, base } = useNav()
  const tablet = useTablet()
  const [cart, setLines] = useState<Cart>({})
  // every change to the bill re-prices it, so a bulk discount applies (or drops off) with the quantity
  const setCart = (next: Cart | ((c: Cart) => Cart)) => setLines(c => withBulkPrices(typeof next === 'function' ? next(c) : next))
  const [billNo, setBillNo] = useState(nextOrderNo)
  const [toastHeld, setToastHeld] = useState<HeldOrder | null>(null) // last parked bill, for the toast's Undo
  const [view, setView] = useState<View>('list')
  const [chip, setChipOnly] = useState(ALL)
  const [sub, setSub] = useState(ALL_SUBS)
  const [subsOpen, setSubsOpenOnly] = useState(() => {
    const tall = tablet === 'tall' // held upright: the names need the room
    try { return (localStorage.getItem(SUBS_KEY) ?? (tall ? '0' : '1')) !== '0' } catch { return !tall }
  })
  const setSubsOpen = (v: boolean) => { setSubsOpenOnly(v); try { localStorage.setItem(SUBS_KEY, v ? '1' : '0') } catch { /* private mode */ } }
  const setChip = (c: string) => { setChipOnly(c); setSub(ALL_SUBS); setHi(-1) }
  const [text, setText] = useState(() => peekPrefill() ?? '')
  const [focus, setFocus] = useState(0) // 0 = cursor in the search box, -1 = deselected (Alt C)
  const [hi, setHi] = useState(-1) // -1 = the search box holds the selection; ↓ moves it onto the rows
  const [billFocus, setBillFocus] = useState(-1)
  const [note, setNote] = useState<ToastNote | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // opened from the sidebar's Scan item / Quick bill (or F4 / F8 elsewhere): show only that, New Order stays hidden
  const [direct, setDirect] = useState(peekDirect)
  const [firstScan, setFirstScan] = useState(peekScanCode)
  const [firstAmount] = useState(peekAmount)
  useEffect(() => clearDirect(), [])
  const [pop, setPop] = useState<Pop>(() => (direct === 'quick' ? { t: 'quick', calc: false } : direct === 'scan' ? { t: 'scanner' } : null))
  // opened from checkout's "Add items": closing goes back to checkout, no Clear bill warning
  const [addingMore, setAddingMore] = useState(false)
  const [discardScan, setDiscardScan] = useState(false)
  const [weighScan, setWeighScan] = useState<string | null>(null) // a loose item was scanned: ask its weight (over the scanner, if open)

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
  /** Shelf counts are often behind, so an item marked out still goes on the bill; it says so the first time. */
  const warnOut = (id: string) => {
    if (cart[id] || !isOut(id)) return false
    setNote({ title: 'Out of stock · added to bill', detail: [byId[id].name, lineAttrs(id)].filter(Boolean).join(' · '), icon: OUT_ICON })
    return true
  }
  const setKey = (id: string, n: number, unit: number) => update(id, l => (n ? { ...l, qty: n, unit: l?.unit ?? unit } : null))
  /** true: it said the item is out of stock */
  const scan = (id: string, choice?: number) => {
    const p = byId[id], key = p.variants ? variantKey(id, choice ?? 0) : id
    if (p.kind === 'weight') { setWeighScan(id); return false }
    if (p.variants) incKey(key, p.variants[choice ?? 0].price)
    else if (p.kind === 'single') incKey(key, p.unit)
    return warnOut(key)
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
  const addScanned = (code: string) => {
    if (isNewCode(code)) { setFirstScan(code); setPop({ t: 'scanner' }); return } // says it is a new product and offers to add it
    const { id, choice, line, batch, expired } = resolveScan(code, cart)
    const p = byId[id]
    if (expired) return setNote({ title: `Batch ${expired.no} has expired · not added`, detail: p.name })
    let warned = false
    if (batch) incKey(batchLine(line, batch), batch.price); else warned = scan(id, choice)
    if (p.kind === 'weight') return
    nextSearch()
    if (warned) return
    const opt = p.variants ? ` · ${p.variants[choice ?? 0].tags.join(' · ')}` : ''
    setNote({ title: 'Scanned · added to bill', detail: `${p.name}${opt}` })
  }
  // a hardware scanner on New Order: the code goes straight onto the bill and never into the search box
  const scanning = !direct && !pop && !weighScan
  useOrderScan(inputRef, scanning, t => productRows(t, ALL).length === 0, addScanned)
  usePhoneScan(scanning, addScanned)
  // Bill paid › Options › Edit / Cancel: that bill is done, so start the next one and say what happened
  const startNew = (n: ToastNote) => { fresh(); setNote(n) }

  // ── search: "product, option, option" ──
  const [head, ...rest] = text.split(',')
  const filters = rest.map(x => x.trim()).filter(Boolean)
  // looked up again only when the words, the category or the products themselves change, not on every arrow key
  const version = catalogueVersion()
  const subs = useMemo(() => subCategories(chip), [chip, version]) // eslint-disable-line react-hooks/exhaustive-deps
  const subIds = subs.find(s => s.name === sub)?.ids
  const matches = useMemo(() => productRows(head, chip, subIds), [head, chip, subIds, version]) // eslint-disable-line react-hooks/exhaustive-deps
  // a comma picks the best match (an exact name wins); its options are then narrowed by the parts after it
  const top = useMemo(() => (rest.length ? matches.find(r => squash(r.p.name) === squash(head.trim())) : undefined) ?? matches[0], [matches, head, rest.length])
  const picked: Product | null = rest.length && top?.p.variants ? top.p : null
  // what was in the box when a product was opened, so going back lands on the same list, on the same product
  const opened = useRef({ id: '', text: '' })
  const pick = (p: Product) => { opened.current = { id: p.id, text }; setText(`${p.name}, `); setFocus(0); setHi(-1) }
  const unpick = () => { setText(''); setFocus(0); setHi(-1) }
  const backToList = () => {
    if (!picked) return
    const was = opened.current.id === picked.id ? opened.current.text : ''
    setText(was); setFocus(0); nextSearch()
    setHi(productRows(was.split(',')[0], chip, subIds).findIndex(r => r.p.id === picked.id))
  }
  const type = (v: string) => { setText(v); setHi(-1) }
  // an item just went on the bill: its name stays, selected, so its row stays in view and the next name typed takes its place
  const nextSearch = () => {
    if (billFocus >= 0) return
    requestAnimationFrame(() => {
      const box = inputRef.current
      if (!box || (tablet && document.activeElement !== box)) return // a tablet's keyboard would jump up
      box.focus(); box.select()
    })
  }
  // Alt C: leave the bill line, else clear the picked product, else leave the search box (text kept; outline and row highlight go)
  const clearSelection = () => {
    if (billFocus >= 0) setBillFocus(-1)
    else { setHi(-1); setFocus(-1); (document.activeElement as HTMLElement | null)?.blur() } // one press drops the box outline and the row highlight
  }
  const backToSearch = () => { setFocus(0); setHi(-1); inputRef.current?.focus() }
  // Esc on a product's variants goes back to the list (the Back button shows the key), Shift Esc clears the picked options;
  // elsewhere Esc steps back one level: highlight → text → leave.
  const clearOptions = () => {
    setHi(-1); setBillOnly(false); if (picked) setText(`${picked.name}, `)
    inputRef.current?.focus()
    requestAnimationFrame(() => { const box = inputRef.current; box?.setSelectionRange(box.value.length, box.value.length) }) // ready for the next option
  }
  const escape = (e?: KeyboardEvent) => {
    if (e?.shiftKey && picked) clearOptions()
    else if (picked) backToList()
    else if (hi >= 0) setHi(-1)
    else if (text) unpick()
    else exit()
  }
  const dims = picked?.dims ?? []
  useEffect(() => { if (!pop && focus === 0 && billFocus < 0) inputRef.current?.focus() }, [focus, pop]) // eslint-disable-line react-hooks/exhaustive-deps -- a pop-up opened on a bill line goes back to that line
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
  // "Polo T-Shirt, mysore": no such option, but a product starts with it, so Enter looks for that instead
  const other = picked && !rows.length ? filters[filters.length - 1] ?? '' : ''
  const otherFound = !!other && productRows(other, ALL).length > 0
  const searchOther = () => { setChip(ALL); setText(other); setFocus(0); inputRef.current?.focus() }
  const chips = [{ id: ALL, label: `All · ${PRODUCTS.length}` }, ...Object.keys(CATEGORIES)]
  const chipIds = [ALL, ...Object.keys(CATEGORIES)]
  // variant mode: one chip per option value (Size, then Colour…). The chips write into the same "product, option" text,
  // so typing and tapping stay in step; a second value of the same option replaces the first (S → M), a tapped one turns off
  const optCols = Array.from({ length: Math.max(0, ...(picked?.variants ?? []).map(v => v.tags.length)) }, (_, i) => [...new Set((picked?.variants ?? []).map(v => v.tags[i]).filter(Boolean))])
  const optChips = optCols.flat()
  const optCount = (t: string) => (picked?.variants ?? []).filter(v => v.tags.includes(t)).length
  const onOpts = optChips.filter(t => filters.some(f => squash(f) === squash(t)))
  const setFilters = (fs: string[]) => { setText(`${picked!.name}, ${fs.join(', ')}`); setHi(-1) }
  const IN_BILL = '~inbill'
  const toggleOpt = (t: string) => {
    if (t === IN_BILL) { setBillOnly(b => !b); setHi(-1); return }
    if (t === ALL) { setBillOnly(false); return setFilters([]) }
    const col = optCols.find(c => c.includes(t)) ?? [t]
    const was = onOpts.includes(t)
    const kept = filters.filter(f => !col.some(c => squash(c) === squash(f)))
    setFilters(was ? kept : [...kept, t])
  }
  const moveChip = (d: number) => {
    if (picked) {
      const ids = [ALL, ...optChips], cur = onOpts.length === 1 && filters.length === 1 ? onOpts[0] : ALL
      const next = ids[(ids.indexOf(cur) + d + ids.length) % ids.length]
      return setFilters(next === ALL ? [] : [next])
    }
    setChip(chipIds[(chipIds.indexOf(chip) + d + chipIds.length) % chipIds.length])
  }
  // sub-category rail: always there, also while a product's variants are listed (a click on it leaves the product)
  // hiding the rail also drops its filter, so the list never stays narrowed by something out of sight
  const showSubs = (v: boolean) => { setSubsOpen(v); if (!v) { setSub(ALL_SUBS); setHi(-1) } }
  const pickSub = (s: string) => { setSub(s); setHi(-1); if (picked) unpick() }
  const moveSub = (d: number) => {
    if (!subsOpen) return showSubs(true)
    const ids = [ALL_SUBS, ...subs.map(s => s.name)]
    pickSub(ids[(ids.indexOf(sub) + d + ids.length) % ids.length])
  }
  const hiRow = hi >= 0 ? rows[Math.min(hi, rows.length - 1)] : undefined

  // ── row actions ──
  const act: RowActions = {
    add: r => {
      const unit = r.unit ?? (r.p.kind === 'single' ? r.p.unit : undefined)
      if (unit == null && r.p.variants) return pick(r.p)
      if (r.p.kind === 'weight') return setPop({ t: 'weight', id: r.p.id })
      if (unit == null) return
      incKey(r.key, unit); warnOut(r.key); nextSearch()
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
      if (pop || direct || weighScan || phoneLinkOpen()) return
      const k = keyName(e)
      const stop = () => { e.preventDefault(); e.stopPropagation() }
      const global: Record<string, () => void> = {
        F2: () => {}, F4: () => setPop({ t: 'scanner' }), F8: () => setPop({ t: 'quick', calc: false }), // old keys, still work
        'Alt+n': () => {}, 'Alt+s': () => setPop({ t: 'scanner' }), 'Alt+q': () => setPop({ t: 'quick', calc: false }),
        F9: checkout, 'Ctrl+Enter': checkout, '?': () => setPop({ t: 'keys' }),
        'Alt+a': () => setPop({ t: 'amount' }), 'Alt+x': () => hasCart && setPop({ t: 'clear' }),
        'Alt+c': clearSelection,
        // Alt [ / Alt ]: previous / next category chip, without leaving the search box
        'Alt+[': () => melt(() => moveChip(-1)), 'Alt+]': () => melt(() => moveChip(1)),
        'Alt++': () => setPop({ t: 'newproduct', name: rows.length || picked ? '' : head.trim() }), 'Alt+v': () => setView(v => (v === 'list' ? 'grid' : 'list')),
        // Tab (or Shift Tab): products ⇄ bill, one key both ways; Alt B still goes in
        Tab: () => setBillFocus(f => (f >= 0 ? -1 : hasCart ? 0 : -1)),
        'Alt+b': () => hasCart && setBillFocus(f => Math.max(f, 0)),
        'Alt+h': () => hasCart && hold(billStats(cart).pay),
        'Alt+o': () => HELD.length > 0 && setPop({ t: 'held' }),
        D: () => { if (!(e.target instanceof HTMLInputElement)) setCart(DEMO_CART) }, // prototype: Shift+D seeds the Figma 03 bill
      }
      if (global[k]) { stop(); return global[k]() }
      // Shift + arrows: the sub-category rail (↑ ↓ move, ← hide, → show), without leaving the search box
      if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && billFocus < 0) {
        const rail: Record<string, () => void> = { ArrowDown: () => melt(() => moveSub(1)), ArrowUp: () => melt(() => moveSub(-1)), ArrowLeft: () => showSubs(false), ArrowRight: () => showSubs(true) }
        if (rail[e.key]) { stop(); return rail[e.key]() }
      }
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
          e: () => setPop({ t: 'price', id }), E: () => bill.e(),
          Delete: () => { update(id, () => null); setBillFocus(f => (lineIds.length > 1 ? Math.min(f, lineIds.length - 2) : -1)) },
          Escape: () => setBillFocus(-1),
        }
        if (bill[e.key]) { stop(); bill[e.key]() }
        return
      }

      // a row holds the selection: / hands it back to the box instead of typing a slash, Space opens its batches
      if (e.key === '/' && hi >= 0) { stop(); return backToSearch() }
      if (e.key === ' ' && hiBatch) { stop(); return act.batches(hiBatch) }
      const box = e.target === inputRef.current ? inputRef.current : null, whole = !!box && allSelected(box)
      // just after adding, a comma still means more options, not a new search
      if (e.key === ',' && box && whole) { if (picked) { stop(); return clearOptions() } box.setSelectionRange(box.value.length, box.value.length) }
      const step = view === 'grid' ? tilesPerRow() : 1
      const keys: Record<string, () => void> = {
        // one selection at a time: ↓ from the box goes onto the first row, ↑ past the top row hands it back to the box
        ArrowDown: () => setHi(i => Math.min(i + (i < 0 ? 1 : step), rows.length - 1)),
        ArrowUp: () => setHi(i => (i - step < 0 ? -1 : i - step)),
        // Enter in the box adds a lone match straight away; with several it steps down to the first (Checkout is Ctrl Enter)
        Enter: () => (hiRow ? act.add(hiRow) : rows.length === 1 ? act.add(rows[0]) : rows.length > 1 ? setHi(0) : otherFound && searchOther()),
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
        if (!el || whole || (right ? el.selectionStart === el.value.length : el.selectionEnd === 0)) { stop(); setHi(i => (right ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0))) }
        return
      }
      if (keys[e.key]) { stop(); keys[e.key]() }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })

  const total = picked?.variants?.length ?? 0
  const hidden = picked && filters.length ? total - allVariantRows.length : 0
  // e.g. "S, Maroon" from the first variant, so the comma syntax is easy to copy
  const example = picked?.variants?.[0]?.tags.slice(0, 2).join(', ')

  const weighPopup = (id: string, done: () => void) => {
    const p = byId[id] as Product & { kind: 'weight' }
    return <LineWeight id={id} line={cart[id]} onClose={done} onSave={grams => { update(id, l => ({ unit: p.perKg, ...l, qty: 1, grams })); warnOut(id); done(); nextSearch() }} />
  }

  return (
    <Canvas overlay>
      {!direct && (
        <div role="main" aria-label="New Order" className="whole-page flex flex-col gap-[16px] px-[24px] pb-[16px] pt-[24px] [animation:fadeIn_.18s_ease-out]">
          <div className="relative shrink-0">
            <TopBar title={addingMore ? 'Add items' : 'New Order'}
              subtitle={addingMore ? <>Pick items to add to this bill<span data-kbd> · Esc goes back to checkout</span></> : <>Bill {billNo}{!HELD.length && !tablet && <span data-kbd> · type, use arrows, press Enter</span>}</>}
              onBack={picked ? backToList : exit} backKey="Esc"
              right={
                <span className="mr-[8px] flex gap-[8px] tablet-no-keys">
                  {HELD.length > 0 && <HeaderPill icon="/figma/pause-circle.svg" label="On hold" title="Orders on hold" count={HELD.length} keys={['Alt', 'O']} onClick={() => setPop({ t: 'held' })} />}
                  <HeaderPill icon="/figma/nb-rupee-add.svg" label="By amount" title="Add one item to this bill by its amount" keys={['Alt', 'A']} onClick={() => setPop({ t: 'amount' })} />
                  <HeaderPill icon="/figma/hg-add-01-navy.svg" label="New product" keys={['Alt', '+']} onClick={() => setPop({ t: 'newproduct' })} />
                  <HeaderPill icon="/figma/nb-scan.svg" label="Scan item" keys={['Alt', 'S']} onClick={() => setPop({ t: 'scanner' })} />
                  <HeaderPill icon="/figma/nb-quickbill.svg" label="Quick bill" title="A bill with only the amount, no items" keys={['Alt', 'Q']} onClick={() => setPop({ t: 'quick', calc: false })} />
                </span>
              } />
          </div>

          <div className="flex min-h-0 flex-1 gap-[24px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
              <SearchBox
                label="Product"
                value={text}
                placeholder="Type a product, then options with commas — e.g. polo, s, maroon"
                ghost={picked && !filters.length && text.trimEnd().endsWith(',') ? `${text.endsWith(' ') ? '' : ' '}e.g. ${example}` : undefined}
                on={billFocus < 0 && focus === 0 && hi < 0}
                inputRef={inputRef}
                onChange={type}
                onFocus={() => { setFocus(0); setBillFocus(-1) }}
                onClear={() => { unpick(); inputRef.current?.focus() }}
                onDeselect={clearSelection}
                showClear={!picked}
                onEsc={escape}
                onClearOptions={picked && filters.length ? clearOptions : undefined}
                onReselect={billFocus < 0 ? backToSearch : undefined}
              />
              <p className="-mt-[12px] text-body-small leading-[14px] text-placeholder">
                {picked
                  ? `Add a comma and any ${dims.join(', ')} to narrow, in any order (e.g. ${example}).`
                  : <>Type a product, then a comma and its options to narrow: polo, s, maroon.<span data-kbd> Arrows move, Enter adds, type a number to set qty.</span></>}
              </p>
              {/* as tall as the buttons, so the gaps around them are a true 16px (the List / Grid switch is taller) */}
              {PRODUCTS.length > 0 && <div className="flex h-[32px] shrink-0 items-center gap-[16px]">
                {picked ? (
                  // the picked product's options as chips, multi-select: tap S then Black, or type "s, black"
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-[8px]">
                      {/* in the place of Hide / Show, so the way back by mouse is always in the same spot */}
                      <SlotButton icon="/figma/stk-back-arrow.svg" label="Back" title="Back to all items (Esc)" k="Esc" on onClick={backToList} />
                      <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar"><FilterChips
                        options={[
                          ...(inBillCount ? [{ id: IN_BILL, label: `In bill · ${inBillCount}` }] : []),
                          { id: ALL, label: `All · ${total}` },
                          ...optChips.map(t => ({ id: t, label: `${t} · ${optCount(t)}` })),
                        ]}
                        value={billOnly && inBillCount ? [IN_BILL, ...onOpts] : onOpts.length ? onOpts : ALL} onChange={toggleOpt} /></div>
                    </div>
                  </>
                ) : (
                  // many categories: the chip row scrolls sideways
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-[8px]">
                      <SlotButton icon="/figma/hg-sidebar-left-navy.svg" label={subsOpen ? 'Hide' : 'Show'} on={subsOpen}
                        title={`${subsOpen ? 'Hide' : 'Show'} sub-categories (Shift ${subsOpen ? '←' : '→'})`} onClick={() => showSubs(!subsOpen)} />
                      <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar"><FilterChips options={chips} value={chip} onChange={setChip} /></div>
                    </div>
                  </>
                )}
                <ViewSwitch view={view} onChange={setView} />
              </div>}
              <div className="flex min-h-0 flex-1">
                {PRODUCTS.length > 0 && <SubCategoryRail category={chip} subs={subs} open={subsOpen} value={sub} onChange={s => melt(() => pickSub(s))} />}
                {/* a new category or sub-category fades in from the top of its list */}
                <div key={`${chip}/${sub}/${picked?.id ?? ''}`} className="fade-in flex min-h-0 min-w-0 flex-1 flex-col gap-[16px]">
                  {/* whose variants these are; the rows below then only need the options */}
                  {picked && top && (
                    <div className="flex shrink-0 items-center gap-[8px]">
                      <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={top.img} />
                      <div className="flex min-w-0 flex-col gap-[4px]">
                        <h2 title={picked.name} className="truncate text-body-large font-medium leading-[20px] text-primary">{picked.name}</h2>
                        <p className="text-body-small leading-[14px] text-slate-540">{total} variants</p>
                      </div>
                    </div>
                  )}
                  {rows.length ? (
                    <Results key={`${view}/${head.trim()}`} /* a new search starts at the top */ rows={rows} cart={cart} hi={inBill ? -1 : Math.min(hi, rows.length - 1)} view={view} variantMode={!!picked} act={act} onHover={setHi} />
                  ) : !PRODUCTS.length && !text.trim() ? (
                    <EmptyState art={<ProductsArt />} title="Add your first product" text="Add what you sell once, then bill it in one tap. You can also bill by amount with Alt A.">
                      <Button size="md" icon="/figma/cust-add.svg" keys="Alt +" onClick={() => setPop({ t: 'newproduct', name: '' })}>Add product</Button>
                    </EmptyState>
                  ) : (
                    <div className="flex flex-1 flex-col items-center gap-[8px] pt-[64px] text-center">
                      <p className="text-body-large font-medium text-default">No match for “{text.trim()}”</p>
                      <p data-kbd className="text-body-small-plus text-slate-540">{macKeys('Press Esc to clear, Alt A to add it by amount, or Alt + for a new product')}</p>
                      {otherFound && <Button size="md" keys="Enter" className="mt-[8px]" onClick={searchOther}>Search “{other}” instead</Button>}
                      <Button size="md" variant="secondary" icon="/figma/hg-add-01-navy.svg" className={otherFound ? '' : 'mt-[8px]'}
                        onClick={() => setPop({ t: 'newproduct', name: picked ? '' : head.trim() })}>
                        {picked ? 'Add a new product' : `Add “${head.trim()}” as new product`}
                        <span className="ml-[8px] inline-flex gap-[4px] align-middle"><Kbd>Alt</Kbd><Kbd>+</Kbd></span>
                      </Button>
                    </div>
                  )}
                  {hidden > 0 && (
                    <div className="flex shrink-0 items-center gap-[16px] rounded-[16px] bg-neutral-30 p-[16px]">
                      <p className="flex-1 text-body-medium font-medium text-label">{hidden} more variants hidden by {filters.join(' + ')}</p>
                      <KbdHint k={['Shift', 'Esc']} label="Clear options" onClick={clearOptions} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <BillPanel cart={cart} focus={billFocus}
              onInc={id => (cart[id].grams != null ? setPop({ t: 'weight', id }) : incKey(id, cart[id].unit))} onDec={decKey}
              onSet={(id, n) => setKey(id, n, cart[id].unit)} onWeight={id => setPop({ t: 'weight', id })} onPrice={id => setPop({ t: 'price', id })}
              onHold={() => hold(billStats(cart).pay)} onCheckout={checkout}
              onGoToBill={() => setBillFocus(0)} onBackToProducts={() => setBillFocus(-1)} />
          </div>

          <div data-kbd className="flex shrink-0 flex-wrap items-center gap-[16px]">
            {billFocus >= 0 ? (
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k={['←', '→']} label="Qty" /><KbdHint k="E" label="Edit price" /><KbdHint k="Del" label="Remove" />
                <KbdHint k="Tab" label="Back to products" onClick={() => setBillFocus(-1)} />
                <KbdHint k={['Ctrl', 'Enter']} label="Checkout" onClick={checkout} />
              </>
            ) : (
              // only keys that no button on screen already shows (Scan, Quick bill, New product, Deselect and Esc carry theirs)
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k="Enter" label="Add" />
                {subsOpen && <KbdHint k={['Shift', '↑', '↓']} label="Sub-category" />}
                <KbdHint k={['Shift', subsOpen ? '←' : '→']} label={subsOpen ? 'Hide sub-categories' : 'Sub-categories'} onClick={() => showSubs(!subsOpen)} />
                <KbdHint k={view === 'list' ? ['←', '→'] : ['+', '−']} label="Qty · or type" />
                <KbdHint k="Space" label="Pick batch" disabled={!hiBatch} onClick={() => hiBatch && act.batches(hiBatch)} />
                <KbdHint k="," label="Narrow options" />
                <KbdHint k="Tab" label="Bill" disabled={!hasCart} onClick={() => setBillFocus(0)} />
                <KbdHint k="?" label="All shortcuts" onClick={() => setPop({ t: 'keys' })} />
              </>
            )}
          </div>
        </div>
      )}

      {pop?.t === 'weight' && byId[pop.id]?.kind === 'weight' && weighPopup(pop.id, close)}
      {pop?.t === 'price' && cart[pop.id] && <EditPriceModal cart={cart} id={pop.id} onClose={close} onSave={v => { setCart(c => withPrice(c, pop.id, v)); close() }} />}
      {pop?.t === 'batch' && (
        <BatchModal row={pop.row} cart={cart} onClose={close}
          onAdd={qty => { for (const b of pop.row.batches ?? []) setKey(batchLine(pop.row.key, b), qty[b.no], b.price); close(); nextSearch() }}
          onWeigh={no => setPop({ t: 'weight', id: batchLine(pop.row.key, pop.row.batches!.find(b => b.no === no)!) })} />
      )}
      {pop?.t === 'scanner' && (
        <ScannerModal cart={cart} initialCode={firstScan} paused={discardScan || !!weighScan} onScan={scan} onScanBatch={(line, b) => incKey(batchLine(line, b), b.price)} onInc={id => incKey(id, cart[id]?.unit ?? 0)} onDec={decKey} onClose={close}
          onNewProduct={() => setPop({ t: 'newproduct' })} onCheckout={() => { setDirect(null); setPop({ t: 'checkout' }) }} />
      )}
      {weighScan && weighPopup(weighScan, () => setWeighScan(null))}
      {pop?.t === 'newproduct' && (
        <Suspense fallback={null}>
          <AddProductModal
            name={pop.name}
            onClose={close}
            onSave={draft => {
              const created = productFromDraft(draft)
              products.set(l => [created, ...l]) // Products has it too, and New Order sells what Products holds
              setText(created.name)
              setFocus(0)
              setHi(-1)
              setNote({ title: 'Product added', detail: `${created.name} is now ready to add to your bill` })
              close()
            }}
          />
        </Suspense>
      )}
      {note && (
        <Toast
          key={note.title + note.detail}
          title={note.title}
          detail={note.detail}
          icon={note.icon}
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
          if (pop.back) setPop({ t: 'checkout' }); else { close(); nextSearch() }
        }} />
      )}
      {pop?.t === 'quick' && <QuickBillModal startInCalc={pop.calc} startAmount={direct ? firstAmount : null}
        onAddProducts={line => { setCart(c => ({ ...c, ...line })); setDirect(null); setPop(null); setFocus(0); requestAnimationFrame(() => inputRef.current?.focus()) }}
        onClose={close} onPaid={close} onHeld={openHeld} onNewOrder={startNew}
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
          action={<button type="button" className="press text-body-medium font-medium text-brand hover:underline" onClick={() => { HELD.splice(HELD.indexOf(toastHeld), 1); setCart(c => ({ ...c, ...toastHeld.cart })); setToastHeld(null) }}>Undo</button>} />
      )}
    </Canvas>
  )
}
