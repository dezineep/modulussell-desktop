// New Order pop-up · Pick items — Figma section 3465:62413 (opens over the current page; 03m bill-items sheet).
// 03h empty cart (start) → 03 grid with cart pill / 03 list view; 03a Choose option, 03b Enter quantity,
// Scanner pop-ups (03f*, 03g), Quick bill pop-ups (03i–03l), Checkout flow (checkout/CheckoutFlow).
import { useEffect, useState, type ReactNode } from 'react'
import Button from '../../components/ui/Button'
import { SearchField } from '../../components/ui/Field'
import ViewSwitch from '../../components/ui/ViewSwitch'
import FilterChips from '../../components/ui/FilterChips'
import { FrameBox, Stage, useNav } from '../../nav'
import { clearDirect, peekDirect } from './direct'
import Overlay from '../../components/ui/Overlay'
import { useExit } from '../../components/ui/useExit'
import CheckoutFlow from './checkout/CheckoutFlow'
import ChooseOptionModal from './ChooseOptionModal'
import EnterQuantityModal from './EnterQuantityModal'
import ScannerModal from './ScannerModal'
import AddByAmountModal from './AddByAmountModal'
import VariantPickerModal, { VariantTags } from './VariantPickerModal'
import QuickBillModal from './QuickBillModal'
import { ICON } from './assets'
import Toast from '../../components/ui/Toast'
import { HELD, nextBillNo, type HeldOrder } from './held'
import HeldOrdersModal from './HeldOrdersModal'
import { DEMO_CART, PRODUCTS, byId, lineTotal, rupees, variantKey, type Cart, type Product } from './data'
import { ModalHeader, ProductRow, ProductTile, useKeys, Modal, Tags, ItemAction } from './parts'

type View = 'grid' | 'list'
type Pop =
  | null
  | { t: 'option' | 'weight'; id: string }
  | { t: 'scanner' }
  | { t: 'quick'; calc: boolean }
  | { t: 'clear' }
  | { t: 'held' }
  | { t: 'amount' }
  | { t: 'variants'; id: string }
  | { t: 'checkout' }

// ── toolbar + filters ───────────────────────────────────────────────────────────

const CHIPS = ['All', 'Dairy, Bread & Eggs', 'Fruits & Vegetables', 'Atta, Rice & Dal', 'Snacks & Namkeen']

function FiltersRow({ chip, onChip }: { chip: string; onChip: (c: string) => void }) {
  return (
    <div className="flex gap-[16px] items-center w-full h-[29px] shrink-0">
      <FilterChips options={CHIPS} value={chip} onChange={onChip} />
      <div className="flex-[1_0_0]" />
      <p className="font-normal leading-[1.1] text-[#838383] text-[14px] tracking-[-0.42px] whitespace-nowrap">All products · 48</p>
      <button className="flex gap-[4px] items-center -ml-[16px]">
        <img alt="" className="block size-[18px]" src={ICON.sort} />
        <span className="font-medium leading-[1.1] text-[#261f8e] text-[14px] tracking-[-0.42px] whitespace-nowrap">Sort By</span>
      </button>
    </div>
  )
}

// ── footer (Figma "Footer" 3801:83757 / empty 3755:82256) ────────────────────────
const FOOT_ICON = { cart: '/figma/nb-cart.svg', chevronUp: '/figma/nb-chevron-up.svg', divider: '/figma/nb-divider.svg' }

const HOLD_ICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#261f8e" stroke-width="1.6" stroke-linecap="round"><circle cx="15" cy="15" r="9"/><path d="M12.5 11.5v7M17.5 11.5v7"/></svg>')

function FooterAction({ icon, title, sub, onClick }: { icon: string; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="bg-white border border-[#dedede] flex items-center overflow-clip px-[16px] py-[8px] rounded-[30px] shrink-0 hover:bg-[rgba(38,31,142,0.04)] transition-colors">
      <span className="flex gap-[4px] items-center py-[4px]">
        <img alt="" className="block size-[30px]" src={icon} />
        <span className="flex flex-col gap-[2px] items-start leading-[1.1] whitespace-nowrap">
          <span className="font-medium text-[#261f8e] text-[14px] tracking-[-0.35px]">{title}</span>
          <span className="font-normal text-[#8f8f8f] text-[10px] tracking-[-0.25px]">{sub}</span>
        </span>
      </span>
    </button>
  )
}

const CheckoutButton = ({ disabled, onClick }: { disabled?: boolean; onClick?: () => void }) => (
  <button disabled={disabled} onClick={onClick}
    className={`flex items-center justify-center px-[32px] py-[16px] rounded-[30px] shrink-0 font-medium leading-[1.2] text-[16px] text-white tracking-[-0.48px] whitespace-nowrap transition-colors ${disabled ? 'bg-[#d9d9de] cursor-default' : 'bg-[#261f8e] hover:bg-[#1e1873]'}`}>
    Go to checkout
  </button>
)

const cartStats = (cart: Cart) => {
  const ids = Object.keys(cart)
  return {
    ids,
    total: ids.reduce((s, id) => s + lineTotal(cart[id]), 0),
    items: ids.reduce((s, id) => s + (cart[id].grams != null ? 1 : cart[id].qty), 0),
  }
}

function Footer({ cart, open, popover, onScan, onQuick, onToggleCart, onCheckout, onHeld }: {
  cart: Cart; open: boolean; popover?: ReactNode; onScan: () => void; onQuick: () => void; onToggleCart: () => void; onCheckout: () => void; onHeld: () => void
}) {
  const { ids, total, items } = cartStats(cart)
  const scan = <FooterAction icon={ICON.scan} title="Scan items" sub="Adds the exact size" onClick={onScan} />
  if (!ids.length)
    return (
      <div className="border-t border-[#ededed] flex gap-[12px] items-center pt-[16px] shrink-0 w-full">
        <div className="flex gap-[8px] items-center">
          {scan}
          <FooterAction icon={ICON.quickBill} title="Quick bill" sub="Amount only, no items" onClick={onQuick} />
          {HELD.length > 0 && (
            <FooterAction icon={HOLD_ICON} title={`${HELD.length} order${HELD.length > 1 ? 's' : ''} on hold`} sub={'Resume · ' + HELD.map(h => rupees(h.total)).join(', ')} onClick={onHeld} />
          )}
        </div>
        <div className="flex-1" />
        <p className="font-normal leading-[normal] text-[#8a8a8a] text-[12px] whitespace-nowrap">Cart is empty · add items to start a bill</p>
        <CheckoutButton disabled />
      </div>
    )
  return (
    <div className="border-t border-[#ededed] flex items-center justify-between pt-[16px] shrink-0 w-full">
      {scan}
      {/* cart summary pill + checkout (Figma 3798:86454); the Bill items popover anchors to this group's right edge */}
      <div className="relative flex gap-[8px] items-center">
        {popover}
        <button onClick={onToggleCart} aria-expanded={open} aria-label="Bill items"
          className={`press border flex gap-[8px] items-center px-[16px] py-[8px] rounded-[50px] shrink-0 transition-colors ${open ? 'border-[#261f8e] bg-[rgba(38,31,142,0.04)]' : 'border-[#e6e6e6] hover:bg-[rgba(38,31,142,0.04)]'}`}>
          <span className="flex gap-[4px] items-center">
            <img alt="" className="block size-[30px]" src={FOOT_ICON.cart} />
            <span className="flex flex-col gap-[2px] items-start text-left whitespace-nowrap">
              <span className="font-semibold leading-[1.1] text-[#606060] text-[16px] tracking-[-0.4px]">{rupees(total)}</span>
              <span className="font-normal leading-[1.2] text-[#929292] text-[10px] tracking-[-0.2px]">{items} items</span>
            </span>
          </span>
          <span className="flex items-center">
            {ids.slice(0, 2).map(id => (
              <img key={id} alt="" className="block bg-white border border-[#261f8e] mr-[-6px] object-cover rounded-[30px] shrink-0 size-[30px]" src={byId[id].img} />
            ))}
            {ids.length > 2 && (
              <span className="bg-[#eae9f4] border border-[#261f8e] flex items-center justify-center p-[8px] rounded-[30px] shrink-0 font-medium leading-[normal] text-[#261f8e] text-[12px] whitespace-nowrap">+{ids.length - 2}</span>
            )}
          </span>
          <img alt="" className={`block size-[24px] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} src={FOOT_ICON.chevronUp} />
        </button>
        <CheckoutButton onClick={onCheckout} />
      </div>
    </div>
  )
}

type RowProps = Parameters<typeof ProductRow>[0]

/** 03m · Bill items popover (Figma 3803:84813): 440 × ≤470, 8px above the cart pill, right-aligned with the footer;
 *  scales / fades out of the pill. Rows reuse the list-view row. */
function BillItemsSheet({ cart, itemProps, closing, onClose, onByAmount }: { cart: Cart; itemProps: (p: Product) => RowProps; closing: boolean; onClose: () => void; onByAmount: () => void }) {
  const { ids, items } = cartStats(cart)
  const qty = ids.reduce((s, id) => s + cart[id].qty, 0)
  return (
    <div role="dialog" aria-label="Bill items"
      className={`${closing ? 'popover-out' : 'popover-in'} absolute right-0 bottom-[calc(100%+8px)] origin-[30%_100%] w-[440px] max-h-[470px] bg-white border border-[#e6e6e6] flex flex-col gap-[12px] items-start overflow-clip pb-[8px] pt-[20px] px-[20px] rounded-[20px] shadow-[0px_12px_40px_0px_rgba(38,31,142,0.16)] z-10`}>
      <ModalHeader big title={<span className="text-[18px]">Bill items</span>} subtitle={`Bill #B-2042 · ${items} items · ${qty} qty`} onClose={onClose} />
      <button type="button" onClick={onByAmount}
        className="press flex w-full shrink-0 items-center gap-[16px] rounded-[16px] border border-[#e4e4e4] bg-white px-[16px] py-[8px] text-left transition-colors hover:border-[rgba(38,31,142,0.45)] hover:bg-[rgba(38,31,142,0.04)]">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
        <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <span className="text-[12px] font-medium leading-[1.2] text-[#261f8e]">Item not in list? Add by amount</span>
          <span className="text-[10px] leading-[1.2] text-[#8b8b8b]">Type a name and price · no need to save it</span>
        </span>
        <img alt="" className="block size-[16px] shrink-0 opacity-60" src="/figma/prod-chevron-right.svg" />
      </button>
      <div className="flex flex-col gap-[12px] items-start min-h-0 overflow-y-auto no-scrollbar w-full">
        {ids.map((id, i) => (
          <div key={id} className="flex flex-col gap-[12px] w-full">
            {i > 0 && <img alt="" className="block h-px w-full" src={FOOT_ICON.divider} />}
            <ProductRow inCart {...itemProps(byId[id])} />
          </div>
        ))}
      </div>
    </div>
  )
}

// ── screen ──────────────────────────────────────────────────────────────────────
export default function NewBill() {
  const { go, base } = useNav()
  const [sheet, setSheet] = useState(false)
  const [sheetClosing, closeSheet] = useExit(() => setSheet(false), 160)
  const [cart, setCart] = useState<Cart>({})
  const [held, setHeld] = useState<HeldOrder | null>(null) // last parked bill, for the toast's Undo
  const hold = (total: number) => {
    const h: HeldOrder = { id: nextBillNo(), cart, total, items: Object.keys(cart).length, at: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase() }
    HELD.unshift(h); setHeld(h); setCart({}); setDirect(null); setPop(null)
  }
  const [view, setView] = useState<View>('grid')
  const [chip, setChip] = useState('Dairy, Bread & Eggs')
  const [query, setQuery] = useState('')
  // opened from the sidebar's Scan item / Quick bill: show only that, New Order stays hidden
  const [direct, setDirect] = useState(peekDirect)
  useEffect(() => clearDirect(), [])
  const [pop, setPop] = useState<Pop>(() => (direct === 'quick' ? { t: 'quick', calc: false } : direct === 'scan' ? { t: 'scanner' } : null))
  const close = () => {
    if (!direct) return setPop(null)
    // scanned items stay: reveal New Order with them; otherwise go back to the page underneath
    if (pop?.t === 'scanner' && Object.keys(cart).length) { setDirect(null); setPop(null) } else go(base)
  }

  /** Functional cart update for one product (null removes the line). */
  const update = (id: string, fn: (l: Cart[string] | undefined) => Cart[string] | null) =>
    setCart(c => { const n = { ...c }; const l = fn(c[id]); if (l) n[id] = l; else delete n[id]; return n })
  const setLine = (id: string, line: Cart[string] | null) => update(id, () => line)

  const add = (p: Product) => {
    if (p.variants) return setPop({ t: 'variants', id: p.id })
    if (p.kind === 'single') return setLine(p.id, { qty: 1, unit: p.unit })
    setPop({ t: p.kind === 'options' ? 'option' : 'weight', id: p.id })
  }
  const inc = (id: string) => {
    const l = cart[id]
    if (!l) return add(byId[id])
    if (l.grams != null) return setPop({ t: 'weight', id })
    update(id, c => (c ? { ...c, qty: c.qty + 1 } : null))
  }
  const dec = (id: string) => update(id, l => (l && l.qty > 1 ? { ...l, qty: l.qty - 1 } : null))
  const addVariant = (id: string, label: string, unit: number) =>
    update(id, l => (l?.label === label ? { ...l, qty: l.qty + 1 } : { qty: 1, label, unit }))
  const scan = (id: string, choice?: number) => {
    const p = byId[id]
    if (p.kind === 'single') return update(id, l => ({ qty: (l?.qty ?? 0) + 1, unit: p.unit }))
    if (p.variants) return update(variantKey(id, choice ?? 0), l => ({ qty: (l?.qty ?? 0) + 1, unit: p.variants![choice ?? 0].price }))
    if (p.kind === 'options') {
      const last = p.groups.length - 1
      const picks = p.groups.map((g, i) => g.choices[i === last ? choice ?? g.def : g.def])
      addVariant(id, picks.map(c => c.label).join(' · '), picks[last].price!)
    }
  }

  const leave = () => go(base)
  // 03x: closing with items asks first
  // opened from checkout's "Add more items": closing goes back to checkout, no Clear bill warning
  const [addingMore, setAddingMore] = useState(false)
  const exit = () => (addingMore ? (setAddingMore(false), setPop({ t: 'checkout' })) : Object.keys(cart).length ? setPop({ t: 'clear' }) : leave())
  // Esc collapses the bill-items sheet, then closes New Order (pop-ups on top handle their own Esc)
  useKeys({ Escape: () => { if (pop?.t === 'clear') return close(); if (pop) return; if (sheet) closeSheet(); else exit() } })

  // Shift+D seeds the Figma "03" cart (prototype shortcut for reviewing the cart state)
  useKeys({ D: e => { if (!pop && !(e.target instanceof HTMLInputElement)) setCart(DEMO_CART) } })

  const q = query.trim().toLowerCase()
  const variantHits = (p: Product) => (q && p.variants ? p.variants.map((v, i) => ({ v, key: variantKey(p.id, i) })).filter(({ v }) => v.tags.join(' ').toLowerCase().includes(q)) : [])
  const items = PRODUCTS.filter(p => p.name.toLowerCase().includes(q) || variantHits(p).length > 0)
  // 03p: a search that matches variants lists them under their product
  const variantBlock = (p: Product) => {
    const hits = variantHits(p)
    if (!hits.length) return null
    return (
      <div className="flex w-full flex-col gap-[8px]">
        <div className="flex w-full items-center gap-[16px]">
          <img alt="" className="block size-[56px] shrink-0 rounded-[12px] object-cover" src={p.img} />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <Tags tags={p.tags} />
            <p className="text-[14px] leading-[1.2] text-[#2b2b2b]">{p.name}</p>
            <p className="text-[12px] font-semibold leading-[1.2] text-[#2b2b2b]">{p.price}</p>
          </div>
          <button type="button" onClick={() => setPop({ t: 'variants', id: p.id })} className="press flex items-center gap-[4px] text-[12px] font-medium text-[#261f8e] hover:underline">
            All {p.variants!.length}<svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
          </button>
        </div>
        <div className="ml-[28px] flex flex-col border-l border-dashed border-[#c4c4c4] pl-[16px]">
          {hits.map(({ v, key }) => {
            const l = cart[key]
            return (
              <div key={key} className="flex w-full items-center gap-[16px] py-[8px]">
                <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
                  <VariantTags tags={v.tags} hit={q} />
                  <p className="text-[14px] leading-[1.2] text-[#2b2b2b]"><span className="font-semibold">{rupees(v.price)}</span><span className="text-[12px] text-[#8b8b8b]"> · {v.stock} in stock</span></p>
                </div>
                <div className="flex flex-col items-end gap-[4px]">
                  <ItemAction line={l} onAdd={() => setLine(key, { qty: 1, unit: v.price })} onDec={() => dec(key)} onInc={() => setLine(key, { qty: (l?.qty ?? 0) + 1, unit: v.price })} />
                  {l && <span className="text-[11px] font-semibold text-[#261f8e]">{rupees(lineTotal(l))}</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }
  const empty = Object.keys(cart).length === 0
  const itemProps = (p: Product) => ({ p, line: cart[p.id], onAdd: () => add(p), onInc: () => inc(p.id), onDec: () => dec(p.id) })
  const popProduct = pop && 'id' in pop ? byId[pop.id] : null

  return (
    // New Order pop-up (Figma 3754:81627: 1120 x 920 at 160,52, r28, p28) over the page it was opened from
    <Stage overlay>
      {!direct && <>
      <Overlay onClick={exit} className="[animation:fadeIn_.18s_ease-out]" />
      <FrameBox>
        <div role="dialog" aria-modal aria-label="New Order"
          className="absolute left-[160px] top-[52px] w-[1120px] h-[920px] bg-white flex flex-col gap-[16px] items-start p-[28px] rounded-[28px] pop-in">
          <ModalHeader big title={addingMore ? 'Add more items' : 'New Order'} subtitle={addingMore ? 'Pick items to add to this bill · close to go back to checkout' : 'Search, scan or pick items to bill'} onClose={exit}
            action={
              <button type="button" onClick={() => go('products', { add: true })}
                className="press flex h-[42px] shrink-0 items-center gap-[8px] rounded-[30px] bg-[rgba(38,31,142,0.1)] px-[16px] text-[14px] font-medium leading-[1.2] text-[#261f8e] transition-colors hover:bg-[rgba(38,31,142,0.16)]">
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                New product
              </button>
            } />
          <div className="flex items-center justify-between w-full shrink-0">
            <SearchField value={query} onChange={setQuery} placeholder="Search product or barcode" className="w-[460px]" />
            <ViewSwitch view={view} onChange={setView} />
          </div>
          <FiltersRow chip={chip} onChip={setChip} />
          <div key={view} className="flex-[1_0_0] min-h-px overflow-y-auto no-scrollbar w-full pr-[8px] pb-[8px] animate-[fadeIn_200ms_ease-out]">
            {view === 'grid' ? (
              <div className="grid grid-cols-5 gap-[16px] items-start">
                {items.map(p => (variantHits(p).length ? <div key={p.id} className="col-span-5">{variantBlock(p)}</div> : <ProductTile key={p.id} {...itemProps(p)} />))}
              </div>
            ) : (
              <div className="flex flex-col gap-[16px] w-full">
                {items.map((p, i) => (
                  <div key={p.id} className="flex flex-col gap-[16px] w-full">
                    {i > 0 && (
                      <div className="h-0 relative w-full">
                        <div className="absolute inset-x-0 -top-px h-px bg-repeat-x" style={{ backgroundImage: `url(${ICON.listDivider})` }} />
                      </div>
                    )}
                    {variantBlock(p) ?? <ProductRow {...itemProps(p)} />}
                  </div>
                ))}
              </div>
            )}
          </div>
          <Footer cart={cart} open={sheet && !sheetClosing && !empty} onScan={() => setPop({ t: 'scanner' })} onQuick={() => setPop({ t: 'quick', calc: false })}
            onToggleCart={() => (sheet ? closeSheet() : setSheet(true))} onCheckout={() => { setSheet(false); setAddingMore(false); setPop({ t: 'checkout' }) }} onHeld={() => setPop({ t: 'held' })}
            popover={sheet && !empty && <BillItemsSheet cart={cart} itemProps={itemProps} closing={sheetClosing} onClose={closeSheet} onByAmount={() => setPop({ t: 'amount' })} />} />
        </div>
      </FrameBox>
      </>}

      {pop?.t === 'variants' && popProduct && (
        <VariantPickerModal p={popProduct} cart={cart} onClose={close} onApply={qty => {
          setCart(c => { const n = { ...c }; for (const [k, q] of Object.entries(qty)) { if (q) n[k] = { qty: q, unit: byId[k].kind === 'single' ? (byId[k] as { unit: number }).unit : 0 }; else delete n[k] } return n })
          close()
        }} />
      )}
      {pop?.t === 'option' && popProduct?.kind === 'options' && (
        <ChooseOptionModal p={popProduct} onClose={close} onAdd={(label, price) => { addVariant(popProduct.id, label, price); close() }} />
      )}
      {popProduct?.kind === 'weight' && (
        <EnterQuantityModal p={popProduct} grams={cart[popProduct.id]?.grams} onClose={close}
          onAdd={grams => { setLine(popProduct.id, { qty: 1, unit: popProduct.perKg, grams }); close() }} />
      )}
      {pop?.t === 'scanner' && <ScannerModal cart={cart} onScan={scan} onInc={inc} onDec={dec} onClose={close} onNewProduct={() => go('products')} onCheckout={() => { setDirect(null); setPop({ t: 'checkout' }) }} />}
      {pop?.t === 'held' && (
        <HeldOrdersModal onClose={() => setPop(null)} onResume={h => { HELD.splice(HELD.indexOf(h), 1); setCart(h.cart); setPop(null) }} />
      )}
      {held && (
        <Toast key={held.id} title="Order on hold" detail={`${held.id} · ${rupees(held.total)} · ${held.items} items`} onClose={() => setHeld(null)} autoDismissMs={5000}
          action={<button type="button" className="press text-[14px] font-medium text-[#261f8e] hover:underline" onClick={() => { HELD.splice(HELD.indexOf(held), 1); setCart(held.cart); setHeld(null) }}>Undo</button>}
          className="absolute right-[24px] top-[16px] z-[70]" />
      )}
      {pop?.t === 'clear' && (() => {
        const ids = Object.keys(cart)
        const worth = ids.reduce((s, id) => s + lineTotal(cart[id]), 0)
        return (
          <Modal width={420} gap={24} onClose={close} className="!p-[24px]">
            <div className="flex w-full flex-col gap-[8px]">
              <p className="text-[20px] font-medium leading-[1.2] text-[#1a1a1a]">Clear this bill?</p>
              <p className="text-[14px] leading-[1.3] text-[#6b6b6b]">{ids.length} items worth {rupees(worth)} are in this bill. Closing will remove them, and this can’t be undone.</p>
            </div>
            <div className="flex w-full gap-[8px]">
              <Button variant="secondary" fill autoFocus onClick={close}>Keep billing</Button>
              <Button variant="danger" fill onClick={() => { setCart({}); close(); leave() }}>Clear bill</Button>
            </div>
          </Modal>
        )
      })()}
      {pop?.t === 'amount' && (
        <AddByAmountModal onClose={close} onAdd={(amount, qty, name) => {
          const id = `amt-${Date.now()}`
          // one-off line: registered as a plain product so the cart, sheet and checkout can show it
          byId[id] = { id, name: name || 'Item', img: ICON.quickBill, tags: [['By amount', 'navy']], price: rupees(amount), kind: 'single', unit: amount }
          setCart(c => ({ ...c, [id]: { qty, unit: amount } }))
          close()
        }} />
      )}
      {pop?.t === 'quick' && <QuickBillModal startInCalc={pop.calc} onClose={close} onPaid={close} />}
      {pop?.t === 'checkout' && (
        <div className="absolute inset-0 z-20">
          <CheckoutFlow cart={cart} setCart={setCart} onHold={hold} onClose={close} onAddMore={() => { setAddingMore(true); close() }} onDone={() => { setCart({}); close() }} />
        </div>
      )}
    </Stage>
  )
}
