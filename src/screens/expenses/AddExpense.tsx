// Add expense pop-up: 19a pick a category (3381:52192, 760 wide at 340,117) → the category's form
// (19b–19l 680 wide at 380,98 · 19m stock purchase at 380,96). "Change" goes back to the picker.
// Built from the house pieces: CloseButton / Overlay / PopupFooter / Button, AP fields, chips, toggle, vendor picker.
import DateRangeModal, { fmtDate, isCalendarOpen, parseDate } from '../../components/ui/DateRangeModal'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import { KBD_ENTER, KbdHint } from '../../components/ui/Kbd'
import { useExit } from '../../components/ui/useExit'
import CloseButton from '../../components/ui/CloseButton'
import { Chip, FieldLabel, TextField } from '../products/addproduct/parts/fields'
import DottedLine from '../../components/ui/DottedLine'
import { InlineInput, SelectField } from '../../components/ui/Field'
import SelectMenu from '../../components/ui/SelectMenu'
import ToggleCard from '../../components/ui/ToggleCard'
import type { Vendor } from '../vendors/data'
import { patchSettings, useSettingsState, type TeamMember } from '../settings/settingsState'
import { addVendor, getNextPoId, recordPurchase, useVendorsState } from '../vendors/vendorsState'
import type { Product } from '../products/data'
import { products } from '../products/store'
import ChooseProductsModal from '../offers/ChooseProductsModal'
import { withExtras, type Extras } from '../newbill/checkout/extras'
import PoTotals from '../vendors/PoTotals'
import { VendorDropdown, VendorField } from './vendors'
import {
  CATEGORIES, DATES, OTHER_NAME, PAY_MODES, catByKey, inr, num,
  type Category, type Expense, type PayMode, type PoItem,
} from './data'

const AddVendorModal = lazy(() => import('../vendors/AddVendorModal'))
const AddMemberModal = lazy(() => import('../settings/AddMemberModal'))

/** how a person shows in the Payroll list: "Anirban Nandy · Manager" */
const staffLabel = (m: TeamMember) => `${m.name} · ${m.role}`

export type Prefill = { cat: string; name?: string; amount?: string; note?: string; recurring?: boolean; date?: string; via?: PayMode | 'Unpaid'; items?: PoItem[]; extras?: Extras; vendor?: string }
/** a purchase order for stock just added on Products: what it is for is already decided */
const isStockOrder = (p?: Prefill) => !!p?.items && !p.name
/** a new expense is paid today by card; an edited one keeps its own day and payment */
const startOf = (p?: Prefill): Common => ({ date: !p?.date || p.date === 'Today' ? DATES[0] : p.date, paid: p?.via !== 'Unpaid', via: p?.via && p.via !== 'Unpaid' ? p.via : 'Card' })
export type Draft = Omit<Expense, 'id' | 'icon'>
/** Saves a draft; each form sets `current` to a function that builds its draft (used by Save and Ctrl+Enter). */
type Submit = ((e: Draft) => void) & { current?: () => void }

/* ---------- small pieces ---------- */

/** Label row: "Service *" / "Mobile no (Optional)" with an optional navy link on the right ("+ Add new"). */
function LabelRow({ children, optional, link, onLink }: { children: ReactNode; optional?: boolean; link?: string; onLink?: () => void }) {
  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex-1 min-w-0"><FieldLabel optional={optional}>{children}</FieldLabel></div>
      {link && <button onClick={onLink} className="press font-medium leading-[normal] text-brand text-body-small-plus whitespace-nowrap hover:underline">{link}</button>}
    </div>
  )
}

const Col = ({ children, className = 'flex-1 min-w-px' }: { children: ReactNode; className?: string }) =>
  <div className={`flex flex-col gap-[4px] items-start self-stretch ${className}`}>{children}</div>

/** Puts the keyboard on the form's first field when it opens, so ↑ ↓ ← → carry on from there. */
function useFirstField() {
  const box = useRef<HTMLDivElement>(null)
  const focus = () => box.current?.querySelector<HTMLElement>('button, input')?.focus()
  useEffect(focus, [])
  return { box, focus }
}

/** Category strip at the top of a form: illustration · title / description · Change. */
function CategoryBanner({ cat, desc, onChange }: { cat: Category; desc?: string; onChange: () => void }) {
  return (
    <div className="bg-brand/5 flex gap-[10px] items-center overflow-clip px-[12px] py-[10px] rounded-[15px] shrink-0 w-full">
      <img alt="" className="block size-[32px] shrink-0" src={cat.illus} />
      <div className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
        <p className="font-medium text-body-medium text-ink">{cat.title}</p>
        <p className="font-normal text-neutral-590 text-body-small">{desc ?? cat.desc}</p>
      </div>
      <button onClick={onChange} className="press font-medium leading-[normal] text-brand text-body-small-plus underline whitespace-nowrap">Change</button>
    </div>
  )
}

/** Date chips: Today / Yesterday / + Select date (opens the calendar pop-up). */
function DateChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const custom = !(DATES as readonly string[]).includes(value)
  const picked = custom ? parseDate(value) : undefined
  return (
    <div className="flex flex-col gap-[4px] items-start w-full">
      <FieldLabel>Date</FieldLabel>
      <div className="flex gap-[8px] items-start">
        {DATES.map(d => <Chip key={d} selected={d === value} onClick={() => onChange(d)}>{d}</Chip>)}
        <Chip selected={custom} onClick={() => setOpen(true)}>{custom ? value : '+ Select date'}</Chip>
      </div>
      {open && (
        <DateRangeModal single title="Expense date" clearable={false} value={picked ? { start: picked, end: picked } : null}
          onClose={() => setOpen(false)}
          onApply={r => { if (r) onChange(fmtDate(r.start).split(',')[0]); setOpen(false) }} />
      )}
    </div>
  )
}

function PaidCard({ paid, onPaid, via, onVia }: { paid: boolean; onPaid: (v: boolean) => void; via: PayMode; onVia: (v: PayMode) => void }) {
  return (
    <ToggleCard title="Mark as paid" sub="Leave off if you will pay this later" on={paid} onChange={onPaid}>
      <div className="flex flex-col gap-[4px] items-start pt-[12px]">
        <FieldLabel>Paid via</FieldLabel>
        <div className="flex gap-[8px] items-start">
          {PAY_MODES.map(m => <Chip key={m} selected={m === via} onClick={() => onVia(m)}>{m}</Chip>)}
        </div>
      </div>
    </ToggleCard>
  )
}

/* ---------- 19a · pick a category ---------- */

/** 3 across; ←→↑↓ move the navy outline, Enter picks (mouse still works) */
const GRID_COLS = 3
function CategoryGrid({ onPick }: { onPick: (c: Category) => void }) {
  const [at, setAt] = useState(0)
  const atRef = useRef(at)
  atRef.current = at
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const n = CATEGORIES.length, i = atRef.current
      const next = ({ ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + GRID_COLS, ArrowUp: i - GRID_COLS } as Record<string, number>)[e.key]
      if (next !== undefined) {
        e.preventDefault(); e.stopImmediatePropagation()
        if (next >= 0 && next < n) { atRef.current = next; setAt(next) }
      } else if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); onPick(CATEGORIES[i]) }
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [onPick])
  return (
    <div className="flex flex-col gap-[16px] w-full">
    <div className="flex flex-wrap gap-[8px] items-start w-full">
      {CATEGORIES.map((c, i) => (
        <button key={c.key} onClick={() => onPick(c)} onMouseEnter={() => setAt(i)} style={{ animationDelay: `${i * 18}ms` }} aria-current={i === at || undefined}
          className={`row-in press group bg-surface border hover:border-brand hover:bg-brand/2 transition-colors flex flex-col gap-[4px] h-[120px] items-start overflow-clip p-[16px] rounded-[15px] shrink-0 w-[229px] text-left ${i === at ? 'border-brand outline outline-1 outline-brand bg-brand/2' : 'border-default'}`}>
          <img alt="" className="block size-[32px] shrink-0 transition-transform duration-200 group-hover:scale-[1.06]" src={c.illus} />
          <span className="h-[4px] w-px shrink-0" />
          <p className="font-medium leading-[normal] text-body-medium text-ink w-full">{c.title}</p>
          <p className="font-normal leading-[normal] text-neutral-590 text-body-small w-full">{c.desc}</p>
        </button>
      ))}
    </div>
    <div className="flex items-center justify-end gap-[16px]">
      <KbdHint k={['↑', '↓', '←', '→']} label="Move" />
      <KbdHint k={['']} icon={KBD_ENTER} label="Pick" />
    </div>
    </div>
  )
}

/* ---------- 19b–19l · category forms ---------- */

type Common = { date: string; paid: boolean; via: PayMode }

function ExpenseForm({ cat, prefill, amount: given, onChangeCat, submit, onNested }: {
  cat: Category; prefill?: Prefill; amount?: string; onChangeCat: () => void; submit: Submit; onNested: (v: boolean) => void
}) {
  // an edited expense keeps its own name, even one that is not in the list ("Salaries · 7 staff")
  const own = prefill?.name && prefill.cat === cat.key ? prefill.name : undefined
  const services = own && !cat.services.includes(own) ? [own, ...cat.services] : cat.services
  const [service, setService] = useState(own ?? services[0])
  const [name, setName] = useState(prefill?.name ?? OTHER_NAME)
  const [amount, setAmount] = useState(prefill?.amount ?? given ?? cat.amount)
  const { members } = useSettingsState()
  const staff = members.filter(m => m.role !== 'Owner').map(staffLabel)
  const [employee, setEmployee] = useState(staff[0] ?? '')
  const [adding, setAdding] = useState(false) // Add member is open and has the keys
  useEffect(() => onNested(adding), [adding, onNested])
  const [mobile, setMobile] = useState('98300 12345')
  const [discount, setDiscount] = useState('')
  const [note, setNote] = useState(prefill?.note ?? cat.note)
  const [recurring, setRecurring] = useState(!!prefill?.recurring)
  const [c, setC] = useState<Common>(() => startOf(prefill))

  const first = useFirstField()

  const title = cat.kind === 'other' ? name : cat.kind === 'payroll' && employee && service !== own ? `${service} · ${employee.split(' · ')[0]}` : service
  submit.current = () => submit({
    name: title || cat.title, sub: recurring ? 'repeats monthly' : note || undefined, cat: cat.key,
    via: c.paid ? c.via : 'Unpaid', date: c.date.startsWith('Today') ? 'Today' : c.date, amount: Math.max(0, num(amount) - num(discount)),
  })

  return (
    <>
      <CategoryBanner cat={cat} onChange={onChangeCat} />
      <div ref={first.box} className="flex gap-[16px] items-start w-full">
        <Col>
          <LabelRow>{cat.kind === 'other' ? 'Expense name *' : 'Service *'}</LabelRow>
          {cat.kind === 'other'
            ? <TextField value={name} onChange={setName} placeholder="What did you pay for?" />
            : <SelectMenu plain label="Service" value={service} options={services} onChange={setService} />}
        </Col>
        <Col>
          <LabelRow>Total amount *</LabelRow>
          <TextField value={amount} onChange={setAmount} prefix="₹" placeholder="0" />
        </Col>
      </div>
      {cat.kind === 'payroll' ? (
        <Col className="w-full">
          <LabelRow link="+ Add new" onLink={() => setAdding(true)}>Employee</LabelRow>
          {staff.length > 0
            ? <SelectMenu plain label="Employee" value={employee} options={staff} onChange={setEmployee} />
            : <SelectField muted value="Add your first employee" onClick={() => setAdding(true)} />}
        </Col>
      ) : (
        <div className="flex gap-[16px] items-start w-full">
          <Col>
            <LabelRow optional>Mobile no</LabelRow>
            <TextField value={mobile} onChange={setMobile} prefix="+91" />
          </Col>
          <Col>
            <LabelRow optional>Flat discount</LabelRow>
            <TextField value={discount} onChange={setDiscount} prefix="₹" />
          </Col>
        </div>
      )}
      <Col className="w-full">
        <LabelRow optional>Description</LabelRow>
        <TextField value={note} onChange={setNote} placeholder="Add a note" />
      </Col>
      <DateChips value={c.date} onChange={date => setC(s => ({ ...s, date }))} />
      <div className="flex flex-col gap-[8px] w-full">
        <ToggleCard title="Recurring expense" sub="Repeats on the same date every month" on={recurring} onChange={setRecurring} />
        <PaidCard paid={c.paid} onPaid={paid => setC(s => ({ ...s, paid }))} via={c.via} onVia={via => setC(s => ({ ...s, via }))} />
      </div>
      {adding && <Suspense fallback={null}><AddMemberModal submitLabel="Add and select" onClose={() => setAdding(false)}
        onSave={m => { patchSettings(p => ({ ...p, members: [...p.members, m] })); setEmployee(staffLabel(m)); setAdding(false) }} /></Suspense>}
    </>
  )
}

/* ---------- 19m · stock purchase ---------- */

const UnitText = ({ children }: { children: ReactNode }) => <span className="shrink-0 text-body-small-plus text-tertiary">{children}</span>
const ITEM_COLS = 'grid w-full grid-cols-[minmax(0,1fr)_120px_144px_88px] items-center gap-[16px]'

/** a product as a purchase line, at its last purchase price */
const lineOf = (p: Product): PoItem => ({ id: p.id, name: p.name, sub: `in stock ${p.stock ?? 0} ${p.unit}`, qty: '1', unit: p.unit, price: String(p.costNum ?? ''), per: `/${p.unit}` })

function StockForm({ cat, prefill, onChangeCat, submit, onNested, onReady }: {
  cat: Category; prefill?: Prefill; onChangeCat: () => void; submit: Submit; onNested: (v: boolean) => void; onReady: (v: boolean) => void
}) {
  const { vendors } = useVendorsState()
  const [vendor, setVendor] = useState<Vendor | null>(() => vendors.find(v => prefill?.vendor === v.name) ?? (prefill?.name ? null : vendors[0] ?? null))
  const shop = products.use()
  const plain = useMemo(() => new Set(shop.filter(p => !p.variants?.length).map(p => p.id)), [shop]) // one stock figure each
  const [choosing, setChoosing] = useState(false)
  const [open, setOpen] = useState(false)
  const first = useFirstField()
  const closeList = () => { setOpen(false); first.focus() }
  const [adding, setAdding] = useState(false)
  const [items, setItems] = useState<PoItem[]>(() => prefill?.items ?? [])
  const [c, setC] = useState<Common>(() => startOf(prefill))
  const itemsTotal = items.reduce((s, i) => s + num(i.qty) * num(i.price), 0)
  const [extras, setExtras] = useState<Extras>(() => prefill?.extras ?? {})
  const [sheet, setSheet] = useState(false)
  const total = withExtras(itemsTotal, extras)
  const set = (id: string, k: 'qty' | 'price') => (v: string) => setItems(l => l.map(i => (i.id === id ? { ...i, [k]: v } : i)))
  useEffect(() => onNested(adding || choosing || sheet), [adding, choosing, sheet, onNested])
  const bought = items.filter(i => num(i.qty) > 0)
  useEffect(() => { onReady(bought.length > 0); return () => onReady(true) }, [bought.length, onReady])

  submit.current = () => bought.length && submit({
    // an edited one keeps its order; a new one goes to the vendor, and its stock to Products
    name: prefill?.name ?? `Purchase order · ${recordPurchase({ vendorId: vendor?.id, paid: c.paid, extras, items: bought.map(i => ({ productId: i.id, name: i.name, orderedQty: num(i.qty), price: num(i.price), unit: i.unit, unitPlural: i.unit === 'pc' ? 'pcs' : i.unit, stockLeftNote: i.sub, inStock: i.inStock })) })}`,
    sub: `${vendor?.name ?? 'No vendor'} · ${bought.length} ${bought.length === 1 ? 'item' : 'items'}`, cat: cat.key,
    via: c.paid ? c.via : 'Unpaid', date: c.date.startsWith('Today') ? 'Today' : c.date, amount: total,
    po: { vendor: vendor?.name ?? 'No vendor', phone: vendor?.phone ?? '', items: bought, ...extras },
  })

  return (
    <>
      {!isStockOrder(prefill) && <CategoryBanner cat={cat} desc="Buy inventory from a vendor · adds stock too" onChange={onChangeCat} />}
      <Col className="w-full">
        <LabelRow link="+ Add new vendor" onLink={() => { setOpen(false); setAdding(true) }}>Vendor *</LabelRow>
        <div ref={first.box} className="w-full">
        <VendorField vendor={vendor} open={open} onClick={() => setOpen(o => !o)}>
          {open && <VendorDropdown vendors={vendors} selectedId={vendor?.id ?? null}
            onClose={closeList} onPick={v => { setVendor(v); closeList() }} onClear={() => { setVendor(null); closeList() }}
            onAddNew={() => { setOpen(false); setAdding(true) }} />}
        </VendorField>
        </div>
      </Col>
      <div className="flex flex-col items-start w-full">
        <div className="flex items-center justify-between leading-[normal] pb-[8px] w-full whitespace-nowrap">
          <FieldLabel>Items</FieldLabel>
          <button onClick={() => setChoosing(true)}
            className="press font-medium text-brand text-body-small-plus hover:underline">+ Add item</button>
        </div>
        <div className={`${ITEM_COLS} pb-[8px] text-body-small font-medium text-muted`}><p>Item</p><p>Qty</p><p>Purchase price</p><p className="text-right">Amount</p></div>
        {!items.length && <><DottedLine /><p className="w-full py-[16px] text-center text-body-medium text-slate-540">Add the products you bought</p></>}
        {items.map(i => (
          <div key={i.id} className="w-full">
            <DottedLine />
            <div className={`row-in ${ITEM_COLS} py-[8px]`}>
              <div className="flex min-w-0 flex-col gap-[4px]">
                <p className="truncate text-body-medium font-medium text-ink">{i.name}</p>
                <p className="truncate text-body-small text-neutral-590" title={i.sub}>{i.sub}</p>
              </div>
              <InlineInput label={`Quantity of ${i.name}`} prefix="" value={i.qty} onChange={set(i.id, 'qty')} placeholder="0" suffix={<UnitText>{i.unit}</UnitText>} />
              <InlineInput label={`Purchase price of ${i.name}`} value={i.price} onChange={set(i.id, 'price')} placeholder="0" suffix={<UnitText>{i.per}</UnitText>} />
              <p className="text-right text-body-medium font-medium text-ink">{inr(num(i.qty) * num(i.price))}</p>
            </div>
          </div>
        ))}
        <DottedLine />
        <PoTotals items={itemsTotal} count={items.length} value={extras} onChange={setExtras} paused={adding || choosing} onSheet={setSheet} />
      </div>
      <p className="font-normal leading-[normal] text-neutral-590 text-body-small w-full">
        {items.length > 0 && items.every(i => i.inStock) ? 'This stock is already added. Saving records' : 'Saving adds this stock to each product and records'} {inr(total)} in Expenses.
      </p>
      <DateChips value={c.date} onChange={date => setC(s => ({ ...s, date }))} />
      <PaidCard paid={c.paid} onPaid={paid => setC(s => ({ ...s, paid }))} via={c.via} onVia={via => setC(s => ({ ...s, via }))} />
      {adding && <StagePortal><Suspense fallback={null}><AddVendorModal onClose={() => setAdding(false)}
        onSave={input => { setVendor(addVendor(input)); setAdding(false) }} /></Suspense></StagePortal>}
      {choosing && <StagePortal><ChooseProductsModal only={plain} subtitle="Products you bought in this order" value={items.map(i => i.id)} onClose={() => setChoosing(false)}
        onSave={ids => { setItems(l => ids.flatMap(id => { const have = l.find(i => i.id === id), p = shop.find(x => x.id === id); return have ? [have] : p ? [lineOf(p)] : [] })); setChoosing(false) }} /></StagePortal>}
    </>
  )
}

/* ---------- shell ---------- */


export default function AddExpense({ prefill, amount, onClose, onSave }: {
  /** a worked-out amount (Home's Calculator) for whichever category is picked */
  amount?: string
  prefill?: Prefill; onClose: () => void; onSave: (e: Draft) => void
}) {
  const [cat, setCat] = useState<Category | null>(prefill ? catByKey(prefill.cat) : null)
  const [nested, setNested] = useState(false)
  const [ready, setReady] = useState(true)
  const [poId] = useState(getNextPoId)
  const [closing, close] = useExit(onClose)
  const submit = useRef<Submit>(Object.assign((e: Draft) => { onSave(e); close() }, {})).current
  const save = () => submit.current?.()

  const keys = useRef({ close, save, nested, picking: !cat })
  keys.current = { close, save, nested, picking: !cat }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = keys.current
      if (s.nested || isCalendarOpen() || document.querySelector('[data-menu]')) return // the Add vendor / calendar pop-up or an open list handles its own keys
      if (e.key === 'Escape') { e.stopPropagation(); s.close() }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !s.picking) { e.preventDefault(); e.stopPropagation(); s.save() }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  const stock = cat?.kind === 'stock'
  // centred like ModalShell; on a short window the form scrolls between the header and the buttons
  const box: CSSProperties = { width: !cat ? 760 : 680 }
  const saveLabel = stock ? 'Save purchase order' : 'Save expense'

  return (
    <StagePortal>
      <div className="absolute inset-0">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div key={cat?.key ?? 'pick'} style={box}
            className={`relative z-10 bg-surface flex flex-col gap-[16px] items-start max-h-[calc(100%-40px)] p-[24px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[4px] items-start min-w-px leading-[1.1] whitespace-nowrap">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">{isStockOrder(prefill) ? 'Create purchase order' : 'Add expense'}</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">
                  {!cat ? 'Pick a category' : stock ? (prefill?.name ? prefill.name : isStockOrder(prefill) ? poId : `Creates purchase order ${poId}`) : 'Fill in what you paid'}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>
            {!cat ? <CategoryGrid onPick={setCat} /> : (
              <>
                <div className="flex flex-col gap-[16px] items-start min-h-0 overflow-y-auto slim-scrollbar edge-bar w-full">
                  {stock
                    ? <StockForm prefill={prefill} cat={cat} onChangeCat={() => setCat(null)} submit={submit} onNested={setNested} onReady={setReady} />
                    : <ExpenseForm cat={cat} amount={amount} prefill={prefill?.cat === cat.key ? prefill : undefined} onChangeCat={() => setCat(null)} submit={submit} onNested={setNested} />}
                </div>
                <PopupFooter divider={false}
                  hints={[{ k: 'Esc', label: 'Cancel' }, { k: 'Ctrl', icon: KBD_ENTER, label: saveLabel }]}
                  actions={<>
                    <Button variant="secondary" onClick={close}>Cancel</Button>
                    <Button disabled={!ready} onClick={save}>{saveLabel}</Button>
                  </>} />
              </>
            )}
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
