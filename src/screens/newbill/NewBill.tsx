// New Order · full screen, keyboard first (Figma section 3465:62413: 03a, 03h, 03 grid, 03n, 03n-grid, 03s, 03x).
// Box 1 finds a product; boxes 2–4 then filter its variants. Arrows move, Enter adds, Tab moves box, Esc clears then goes back.
// Scanner (03f*, 03g), Quick bill (03i–03l) and Checkout (03c, 04) open on top; sidebar Scan item / Quick bill open them alone.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import Kbd, { KbdHint } from '../../components/ui/Kbd'
import ViewSwitch from '../../components/ui/ViewSwitch'
import FilterChips from '../../components/ui/FilterChips'
import TopBar from '../../components/TopBar'
import Toast from '../../components/ui/Toast'
import { Stage, useNav } from '../../nav'
import { clearDirect, peekDirect } from './direct'
import CheckoutFlow from './checkout/CheckoutFlow'
import EnterQuantityModal from './EnterQuantityModal'
import ScannerModal from './ScannerModal'
import AddByAmountModal from './AddByAmountModal'
import QuickBillModal from './QuickBillModal'
import HeldOrdersModal from './HeldOrdersModal'
import { getUnitShort, type AddProductDraft } from '../products/addproduct/addProductState'
import { ICON } from './assets'
import { HELD, park, type HeldOrder } from './held'
import { CATEGORIES, DEMO_CART, PRODUCTS, byId, rupees, variantKey, type Cart, type Product, type Tag } from './data'
import { Modal, useKeys } from './parts'
import FindBoxes, { type BoxSpec } from './order/FindBoxes'
import Results, { type RowActions } from './order/Results'
import BillPanel, { billStats } from './order/BillPanel'
import ShortcutsModal from './order/ShortcutsModal'
import { productRows, variantRows, type Row } from './order/rows'

const AddProductModal = lazy(() => import('../products/addproduct/AddProductModal'))

type View = 'grid' | 'list'
type Pop =
  | null
  | { t: 'weight'; id: string }
  | { t: 'scanner' }
  | { t: 'quick'; calc: boolean }
  | { t: 'clear'; back?: boolean }
  | { t: 'held' }
  | { t: 'amount' }
  | { t: 'newproduct' }
  | { t: 'keys' }
  | { t: 'checkout' }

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

/** 03x Clear this bill? — Esc keeps billing, Alt X clears. */
function ClearBillModal({ cart, onKeep, onClear }: { cart: Cart; onKeep: () => void; onClear: () => void }) {
  const { ids, pay } = billStats(cart)
  useKeys({ Escape: onKeep, 'Alt+x': e => { e.preventDefault(); onClear() } })
  return (
    <Modal width={420} gap={24} onClose={onKeep} className="!p-[24px]">
      <div className="flex w-full flex-col gap-[8px]">
        <p className="text-[20px] font-medium leading-[24px] text-[#1a1a1a]">Clear this bill?</p>
        <p className="text-[14px] leading-[18px] text-[#6b6b6b]">{ids.length} items worth {rupees(pay)} are in this bill. Closing will remove them, and this can’t be undone.</p>
      </div>
      <div className="flex w-full gap-[8px]">
        <div className="flex flex-1 flex-col items-center gap-[8px]">
          <Button variant="secondary" fill autoFocus onClick={onKeep} className="w-full">Keep billing</Button>
          <Kbd>Esc</Kbd>
        </div>
        <div className="flex flex-1 flex-col items-center gap-[8px]">
          <Button variant="danger" fill onClick={onClear} className="w-full">Clear bill</Button>
          <span className="flex gap-[4px]"><Kbd>Alt</Kbd><Kbd>X</Kbd></span>
        </div>
      </div>
    </Modal>
  )
}

export default function NewBill() {
  const { go, base } = useNav()
  const [cart, setCart] = useState<Cart>({})
  const [billNo] = useState('#B-2043')
  const [toastHeld, setToastHeld] = useState<HeldOrder | null>(null) // last parked bill, for the toast's Undo
  const [view, setView] = useState<View>('list')
  const [chip, setChip] = useState(ALL)
  const [boxes, setBoxes] = useState(['', '', '', ''])
  const [focus, setFocus] = useState(0)
  const [picked, setPicked] = useState<Product | null>(null)
  const [hi, setHi] = useState(0)
  const [billFocus, setBillFocus] = useState(-1)
  const [catalogVer, setCatalogVer] = useState(0)
  const [newProdToast, setNewProdToast] = useState<string | null>(null)
  const refs = useRef<(HTMLInputElement | null)[]>([])

  // opened from the sidebar's Scan item / Quick bill (or F4 / F8 elsewhere): show only that, New Order stays hidden
  const [direct, setDirect] = useState(peekDirect)
  useEffect(() => clearDirect(), [])
  const [pop, setPop] = useState<Pop>(() => (direct === 'quick' ? { t: 'quick', calc: false } : direct === 'scan' ? { t: 'scanner' } : null))
  // opened from checkout's "Add items": closing goes back to checkout, no Clear bill warning
  const [addingMore, setAddingMore] = useState(false)

  const close = () => {
    if (!direct) return setPop(null)
    // scanned items stay: reveal New Order with them; otherwise go back to the page underneath
    if (pop?.t === 'scanner' && Object.keys(cart).length) { setDirect(null); setPop(null) } else go(base)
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
    setCart({}); setPicked(null); setBoxes(['', '', '', '']); setFocus(0); setHi(0); setBillFocus(-1); setChip(ALL)
    setAddingMore(false); setDirect(null); setPop(null)
    requestAnimationFrame(() => refs.current[0]?.focus())
  }

  // ── boxes ──
  const pick = (p: Product) => { setPicked(p); setBoxes([p.name, '', '', '']); setFocus(1); setHi(0) }
  const unpick = () => { setPicked(null); setBoxes(['', '', '', '']); setFocus(0); setHi(0) }
  const setBox = (i: number, v: string) => {
    if (i === 0 && picked) setPicked(null) // editing the product box starts a new search
    setBoxes(b => (i === 0 && picked ? [v, '', '', ''] : b.map((x, j) => (j === i ? v : x))))
    setHi(0)
  }
  const dims = picked?.dims ?? []
  const specs: BoxSpec[] = [0, 1, 2, 3].map(i => {
    if (i === 0) return { label: picked ? `1 · Product · ${picked.name} · ${picked.variants!.length} variants` : '1 · Product', placeholder: 'Product name or barcode', disabled: false }
    const d = dims[i - 1]
    if (!picked || !d) return { label: `${i + 1} · Option`, placeholder: picked ? 'No more options' : 'Pick a product', disabled: true }
    const n = new Set(picked.variants!.map(v => v.tags[i - 1])).size
    return { label: `${i + 1} · ${d} · ${n} options`, placeholder: `Any ${d.toLowerCase()}`, disabled: false }
  })
  useEffect(() => { if (!pop) refs.current[focus]?.focus() }, [focus, pop])
  // in the bill the cursor leaves the search box (keys act on the picked line); back in products it returns
  const inBill = billFocus >= 0
  useEffect(() => {
    if (inBill) (document.activeElement as HTMLElement | null)?.blur()
    else if (!pop) refs.current[focus]?.focus()
  }, [inBill]) // eslint-disable-line react-hooks/exhaustive-deps

  const rows: Row[] = picked ? variantRows(picked, boxes.slice(1)) : productRows(boxes[0], chip)
  const chips = [{ id: ALL, label: `All · ${PRODUCTS.length}` }, ...Object.keys(CATEGORIES)]
  void catalogVer
  const hiRow = rows[Math.min(hi, rows.length - 1)]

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
  }

  // ── keyboard (pop-ups on top handle their own keys) ──
  const lineIds = Object.keys(cart)
  const hasCart = lineIds.length > 0
  const checkout = () => { if (hasCart) { setBillFocus(-1); setAddingMore(false); setPop({ t: 'checkout' }) } }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (pop || direct) return
      // Normalize Alt+<letter> using e.code so Windows AltGr, macOS Option, CapsLock and non-US layouts always match.
      const altChar = /^Key([A-Z])$/.test(e.code)
        ? e.code.slice(3).toLowerCase()
        : /^Digit([0-9])$/.test(e.code)
          ? e.code.slice(5)
          : e.key.toLowerCase()
      const k = e.altKey && !e.metaKey
        ? 'Alt+' + altChar
        : (e.ctrlKey ? 'Ctrl+' : '') + e.key
      const stop = () => { e.preventDefault(); e.stopPropagation() }
      const clearBox = (i: number) => {
        if (i === 0) unpick()
        else { setBox(i, ''); setFocus(i); requestAnimationFrame(() => refs.current[i]?.focus()) }
      }
      const clearSelection = () => {
        if (billFocus >= 0) setBillFocus(-1)
        else if (picked || boxes.some(Boolean)) unpick()
        else setHi(-1)
      }
      const global: Record<string, () => void> = {
        F2: () => {}, F4: () => setPop({ t: 'scanner' }), F8: () => setPop({ t: 'quick', calc: false }),
        F9: checkout, 'Ctrl+Enter': checkout, '?': () => setPop({ t: 'keys' }),
        'Alt+a': () => setPop({ t: 'amount' }), 'Alt+x': () => hasCart && setPop({ t: 'clear' }),
        'Alt+c': clearSelection,
        'Alt+p': () => setPop({ t: 'newproduct' }), 'Alt+v': () => setView(v => (v === 'list' ? 'grid' : 'list')),
        'Alt+b': () => hasCart && setBillFocus(f => (f >= 0 ? -1 : 0)),
        'Alt+h': () => hasCart && hold(billStats(cart).pay),
        'Alt+o': () => HELD.length > 0 && setPop({ t: 'held' }),
        D: () => { if (!(e.target instanceof HTMLInputElement)) setCart(DEMO_CART) }, // prototype: Shift+D seeds the Figma 03 bill
      }
      if (global[k]) { stop(); return global[k]() }
      if (e.ctrlKey || e.altKey || e.metaKey) return

      if (billFocus >= 0) { // Alt B: ↑↓ pick a bill line, Enter / + one more, − one less, Del removes it, Esc / ← back to products
        const id = lineIds[billFocus]
        const l = cart[id]
        const bill: Record<string, () => void> = {
          ArrowDown: () => setBillFocus(f => Math.min(f + 1, lineIds.length - 1)),
          ArrowUp: () => setBillFocus(f => Math.max(f - 1, 0)),
          '+': () => (l.grams != null ? setPop({ t: 'weight', id }) : incKey(id, l.unit)), '=': () => bill['+'](), Enter: () => bill['+'](),
          '-': () => decKey(id),
          Delete: () => { update(id, () => null); setBillFocus(f => (lineIds.length > 1 ? Math.min(f, lineIds.length - 2) : -1)) },
          Escape: () => setBillFocus(-1), ArrowLeft: () => setBillFocus(-1),
        }
        if (bill[e.key]) { stop(); bill[e.key]() }
        return
      }

      const step = view === 'grid' ? 2 : 1
      const box: Record<string, () => void> = {
        Tab: () => {
          const on = specs.map((s, i) => (!s.disabled ? i : -1)).filter(i => i >= 0)
          const at = on.indexOf(focus)
          setFocus(on[(at + (e.shiftKey ? on.length - 1 : 1)) % on.length])
        },
        ArrowDown: () => setHi(i => (i < 0 ? 0 : Math.min(i + step, rows.length - 1))),
        ArrowUp: () => setHi(i => (i < 0 ? 0 : Math.max(i - step, 0))),
        Enter: () => hiRow && act.add(hiRow),
        '+': () => hiRow && act.inc(hiRow), '=': () => hiRow && act.inc(hiRow),
        '-': () => hiRow && act.dec(hiRow),
        Escape: () => {
          if (boxes[focus] && !(focus === 0 && picked)) clearBox(focus)
          else if (picked) unpick()
          else if (hi >= 0 && rows.length > 0 && hasCart) setHi(-1)
          else exit()
        },
      }
      // ← → at the caret's edge jump to the previous / next open box; in grid, past the last box they move the tile
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const el = e.target instanceof HTMLInputElement ? e.target : null
        const right = e.key === 'ArrowRight'
        const atEdge = !el || (right ? el.selectionStart === el.value.length : el.selectionEnd === 0)
        const on = specs.map((s, i) => (!s.disabled ? i : -1)).filter(i => i >= 0)
        const next = on[on.indexOf(focus) + (right ? 1 : -1)]
        if (atEdge && next != null) { stop(); return setFocus(next) }
        if (atEdge && view === 'grid') { stop(); return setHi(i => (right ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0))) }
        return
      }
      if (box[e.key]) { stop(); box[e.key]() }
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })

  const total = picked?.variants?.length ?? 0
  const filtersOn = dims.filter((_, d) => boxes[d + 1].trim())
  const hidden = picked && filtersOn.length ? total - rows.length : 0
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
              onBack={exit}
              right={
                <span className="mr-[8px] flex gap-[8px]">
                  <HeaderPill icon="/figma/nb-rupee-add.svg" label="By amount" keys={['Alt', 'A']} onClick={() => setPop({ t: 'amount' })} />
                  <HeaderPill icon="/figma/nb-scan.svg" label="Scan item" keys={['F4']} onClick={() => setPop({ t: 'scanner' })} />
                  <HeaderPill icon="/figma/nb-quickbill.svg" label="Quick bill" keys={['F8']} onClick={() => setPop({ t: 'quick', calc: false })} />
                </span>
              } />
            <Kbd className="pointer-events-none absolute left-[16px] top-[35px]">Esc</Kbd>
          </div>

          <div className="flex min-h-0 flex-1 gap-[24px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
              <FindBoxes
                specs={specs}
                values={boxes}
                focus={billFocus >= 0 ? -1 : focus}
                refs={refs}
                onChange={setBox}
                onFocus={i => { setFocus(i); setBillFocus(-1) }}
                onClear={i => {
                  if (i === 0) unpick()
                  else { setBox(i, ''); setFocus(i); requestAnimationFrame(() => refs.current[i]?.focus()) }
                }}
              />
              {!picked && (
                <p className="-mt-[8px] text-[12px] leading-[14px] text-[#8c8c8c]">
                  Pick a product first; boxes 2–4 then show its own options (e.g. Flavour, Weight, Pack). Arrows move, Enter adds, type a number to set qty.
                </p>
              )}
              <div className="flex h-[42px] shrink-0 items-center gap-[16px]">
                {picked ? (
                  <span className="flex items-center gap-[16px]">
                    <span className="text-[14px] font-medium text-[#2b2b2b]">{rows.length} of {total} variants</span>
                    <span className="h-[16px] w-px bg-[#e4e4e4]" />
                    <KbdHint k={['↑', '↓']} label="Pick" /><KbdHint k="Enter" label="Add" />
                    <button
                      type="button"
                      onClick={() => (boxes[focus] && focus > 0 ? setBox(focus, '') : unpick())}
                      className="press flex cursor-pointer items-center gap-[6px] rounded-[8px] px-[6px] py-[2px] hover:bg-[#261f8e0a]"
                    >
                      <KbdHint k="Esc" label="Clear box" />
                    </button>
                    <button
                      type="button"
                      onClick={unpick}
                      className="press flex h-[28px] cursor-pointer items-center gap-[4px] rounded-full border border-[#e4e4e4] bg-white px-[10px] text-[12px] font-medium text-[#5f5f5f] hover:border-[#261f8e] hover:text-[#261f8e]"
                    >
                      <img alt="" className="block size-[12px] opacity-75" src="/figma/huge-cancel-01.svg" />
                      Clear product
                    </button>
                  </span>
                ) : (
                  // many categories: the chip row scrolls sideways
                  <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar"><FilterChips options={chips} value={chip} onChange={c => { setChip(c); setHi(0) }} /></div>
                )}
                {picked && <span className="flex-1" />}
                {viewSwitch}
              </div>
              {rows.length ? (
                <Results key={view + (picked?.id ?? '')} rows={rows} cart={cart} hi={inBill ? -1 : Math.min(hi, rows.length - 1)} view={view} variantMode={!!picked} act={act} onHover={setHi} />
              ) : (
                <div className="flex flex-1 flex-col items-center gap-[8px] pt-[64px] text-center">
                  <p className="text-[16px] font-medium text-[#2b2b2b]">No match for “{boxes[focus] || boxes[0]}”</p>
                  <p className="text-[13px] text-[#737380]">Press Esc to clear the box, Alt A to add it by amount, or Alt P for a new product</p>
                </div>
              )}
              {hidden > 0 && (
                <div className="flex shrink-0 items-center gap-[16px] rounded-[16px] bg-[#f7f7fb] p-[16px]">
                  <p className="flex-1 text-[14px] font-medium text-[#424242]">{hidden} more variants hidden by {filtersOn.join(' + ')}</p>
                  <KbdHint k={['Shift', 'Tab']} label="Back to a box" />
                  <KbdHint k="Esc" label="Clear the box you are in" />
                </div>
              )}
            </div>

            <BillPanel cart={cart} focus={billFocus} held={HELD.length}
              onInc={id => (cart[id].grams != null ? setPop({ t: 'weight', id }) : incKey(id, cart[id].unit))} onDec={decKey}
              onSet={(id, n) => setKey(id, n, cart[id].unit)} onWeight={id => setPop({ t: 'weight', id })}
              onHold={() => hold(billStats(cart).pay)} onCheckout={checkout} onHeld={() => setPop({ t: 'held' })}
              onGoToBill={() => setBillFocus(0)} onBackToProducts={() => setBillFocus(-1)} />
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-[16px]">
            {billFocus >= 0 ? (
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k="Enter" label="One more" /><KbdHint k={['+', '−']} label="Qty" /><KbdHint k="Del" label="Remove" />
                <button type="button" onClick={() => setBillFocus(-1)} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k="Esc" label="Back to products" />
                </button>
                <button type="button" onClick={checkout} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k={['Ctrl', 'Enter']} label="Checkout" />
                </button>
              </>
            ) : (
              <>
                <KbdHint k={['↑', '↓']} label="Move" /><KbdHint k="Enter" label="Add" />
                <KbdHint k={['+', '−']} label="Qty · or type" /><KbdHint k={['←', '→']} label="Box" /><KbdHint k="Tab" label="Next box" />
                <button type="button" disabled={!hasCart} onClick={() => hasCart && setBillFocus(0)} className={`press rounded-[8px] px-[4px] py-[2px] ${hasCart ? 'cursor-pointer hover:bg-[#261f8e0a]' : 'opacity-50'}`}>
                  <KbdHint k={['Alt', 'B']} label="Bill" />
                </button>
                <button type="button" onClick={() => setPop({ t: 'scanner' })} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k="F4" label="Scan" />
                </button>
                <button type="button" onClick={() => setPop({ t: 'quick', calc: false })} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k="F8" label="Quick bill" />
                </button>
                <button type="button" onClick={() => setPop({ t: 'keys' })} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k="?" label="All shortcuts" />
                </button>
                <button type="button" onClick={() => setPop({ t: 'newproduct' })} className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]">
                  <KbdHint k={['Alt', 'P']} label="New product" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (picked || boxes.some(Boolean)) unpick()
                    else setHi(-1)
                  }}
                  className="press flex cursor-pointer items-center gap-[4px] rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]"
                >
                  <img alt="" className="block size-[12px] opacity-65" src="/figma/huge-cancel-01.svg" />
                  <KbdHint k={['Alt', 'C']} label="Clear selection" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (boxes[focus] && !(focus === 0 && picked)) setBox(focus, '')
                    else if (picked) unpick()
                    else exit()
                  }}
                  className="press cursor-pointer rounded-[8px] px-[4px] py-[2px] hover:bg-[#261f8e0a]"
                >
                  <KbdHint k="Esc" label="Clear / back" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {pop?.t === 'weight' && byId[pop.id]?.kind === 'weight' && (() => {
        const p = byId[pop.id] as Product & { kind: 'weight' }
        return <EnterQuantityModal p={p} grams={cart[p.id]?.grams} onClose={close} onAdd={grams => { update(p.id, () => ({ qty: 1, unit: p.perKg, grams })); close() }} />
      })()}
      {pop?.t === 'scanner' && (
        <ScannerModal cart={cart} onScan={scan} onInc={id => incKey(id, cart[id]?.unit ?? 0)} onDec={decKey} onClose={close}
          onNewProduct={() => setPop({ t: 'newproduct' })} onCheckout={() => { setDirect(null); setPop({ t: 'checkout' }) }} />
      )}
      {pop?.t === 'newproduct' && (
        <Suspense fallback={null}>
          <AddProductModal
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
                setBoxes([name, '', '', ''])
                setPicked(null)
                setFocus(0)
                setHi(0)
                setNewProdToast(name)
              }
              close()
            }}
          />
        </Suspense>
      )}
      {newProdToast && (
        <Toast
          title="Product added"
          detail={`${newProdToast} is now ready to add to your bill`}
          onClose={() => setNewProdToast(null)}
          autoDismissMs={4000}
          style={{ left: 24, bottom: 64 }}
        />
      )}
      {pop?.t === 'held' && (
        <HeldOrdersModal onClose={() => setPop(null)} onResume={resume} />
      )}
      {pop?.t === 'keys' && <ShortcutsModal onClose={() => setPop(null)} />}
      {pop?.t === 'clear' && <ClearBillModal cart={cart} onKeep={() => setPop(pop.back ? { t: 'checkout' } : null)} onClear={() => { setCart({}); setPop(null); leave() }} />}
      {pop?.t === 'amount' && (
        <AddByAmountModal onClose={close} onAdd={(amount, qty, name) => {
          const id = `amt-${Date.now()}`
          // one-off line: registered as a plain product so the bill and checkout can show it
          byId[id] = { id, name: name || 'Item', img: ICON.quickBill, tags: [['By amount', 'navy']], price: rupees(amount), kind: 'single', unit: amount }
          setCart(c => ({ ...c, [id]: { qty, unit: amount } }))
          close()
        }} />
      )}
      {pop?.t === 'quick' && <QuickBillModal startInCalc={pop.calc} onClose={close} onPaid={close} onHeld={openHeld} />}
      {pop?.t === 'checkout' && (
        <div className="absolute inset-0 z-20">
          <CheckoutFlow cart={cart} setCart={setCart} onHold={hold} onClose={close} onCancel={() => setPop({ t: 'clear', back: true })}
            onAddMore={() => { setAddingMore(true); setPop(null) }} onScan={() => setPop({ t: 'scanner' })} onDone={fresh} onHeld={openHeld} />
        </div>
      )}
      {toastHeld && (
        <Toast key={toastHeld.id} title="Order on hold" detail={`${toastHeld.id} · ${rupees(toastHeld.total)} · ${toastHeld.items} item${toastHeld.items > 1 ? 's' : ''}`} onClose={() => setToastHeld(null)} autoDismissMs={5000}
          style={{ left: 24, bottom: 64 }} // full-screen page: no sidebar to clear, sits above the key hints row
          action={<button type="button" className="press text-[14px] font-medium text-[#261f8e] hover:underline" onClick={() => { HELD.splice(HELD.indexOf(toastHeld), 1); setCart(toastHeld.cart); setToastHeld(null) }}>Undo</button>} />
      )}
    </Stage>
  )
}
