// Add expense pop-up: 19a pick a category (3381:52192, 760 wide at 340,117) → the category's form
// (19b–19l 680 wide at 380,98 · 19m stock purchase at 380,96). "Change" goes back to the picker.
// Built from the house pieces: CloseButton / Overlay / PopupFooter / Button, AP fields, chips, toggle, vendor picker.
import Expand from '../../components/ui/Expand'
import DateRangeModal, { fmtDate, isCalendarOpen, parseDate } from '../../components/ui/DateRangeModal'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import { KBD_ENTER, KbdHint } from '../../components/ui/Kbd'
import { useExit } from '../../components/ui/useExit'
import CloseButton from '../../components/ui/CloseButton'
import { Chip, FieldLabel, SelectField, TextField } from '../products/addproduct/parts/fields'
import { Sep } from '../products/addproduct/stock/parts'
import Toggle from '../../components/ui/Toggle'
import { AddVendorPopup, VENDORS, VendorDropdown, VendorField, type Vendor } from './vendors'
import {
  CATEGORIES, DATES, EMPLOYEES, OTHER_NAME, PAY_MODES, PO_ITEMS, catByKey, inr, num, poHandoff,
  type Category, type Expense, type PayMode, type PoItem,
} from './data'

export type Prefill = { cat: string; name?: string; amount?: string; note?: string; recurring?: boolean }
export type Draft = Omit<Expense, 'id' | 'icon'>
/** Saves a draft; each form sets `current` to a function that builds its draft (used by Save and Ctrl+Enter). */
type Submit = ((e: Draft) => void) & { current?: () => void }

/* ---------- small pieces ---------- */

/** Label row: "Service *" / "Mobile no (Optional)" with an optional navy link on the right ("+ Add new"). */
function LabelRow({ children, optional, link, onLink }: { children: ReactNode; optional?: boolean; link?: string; onLink?: () => void }) {
  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex-1 min-w-0"><FieldLabel optional={optional}>{children}</FieldLabel></div>
      {link && <button onClick={onLink} className="press font-medium leading-[normal] text-[#261f8e] text-[13px] whitespace-nowrap hover:underline">{link}</button>}
    </div>
  )
}

const Col = ({ children, className = 'flex-1 min-w-px' }: { children: ReactNode; className?: string }) =>
  <div className={`flex flex-col gap-[4px] items-start self-stretch ${className}`}>{children}</div>

/** Dropdown field: the AP select look + a small option menu (closes on outside click). */
function Select({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('mousedown', h)
    return () => window.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div ref={ref} className="relative w-full">
      <SelectField value={value} onClick={() => setOpen(o => !o)} className={open ? '!border-[#261f8e]' : ''} />
      {open && (
        <div className="pop-in absolute left-0 top-[calc(100%+6px)] z-10 w-full flex flex-col p-[6px] rounded-[15px] border border-[#e4e4e4] bg-white shadow-[0px_8px_24px_0px_rgba(0,0,0,0.08)]">
          {options.map(o => (
            <button key={o} onClick={() => { onChange(o); setOpen(false) }}
              className={`text-left px-[12px] py-[10px] rounded-[10px] font-normal leading-[1.2] text-[15px] transition-colors hover:bg-[rgba(38,31,142,0.05)] ${o === value ? 'text-[#261f8e] font-medium' : 'text-[#2b2b2b]'}`}>
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Category strip at the top of a form: illustration · title / description · Change. */
function CategoryBanner({ cat, desc, onChange }: { cat: Category; desc?: string; onChange: () => void }) {
  return (
    <div className="bg-[rgba(38,31,142,0.05)] flex gap-[10px] items-center overflow-clip px-[12px] py-[10px] rounded-[15px] shrink-0 w-full">
      <img alt="" className="block size-[32px] shrink-0" src={cat.illus} />
      <div className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
        <p className="font-medium text-[14px] text-black">{cat.title}</p>
        <p className="font-normal text-[#787878] text-[12px]">{desc ?? cat.desc}</p>
      </div>
      <button onClick={onChange} className="press font-medium leading-[normal] text-[#261f8e] text-[13px] underline whitespace-nowrap">Change</button>
    </div>
  )
}

const SmallLabel = ({ children }: { children: ReactNode }) =>
  <p className="font-normal leading-[normal] text-[#545454] text-[12px] whitespace-nowrap">{children}</p>

/** Date chips: Today / Yesterday / + Select date (opens the calendar pop-up). */
function DateChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const custom = !(DATES as readonly string[]).includes(value)
  const picked = custom ? parseDate(value) : undefined
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <SmallLabel>Date</SmallLabel>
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

/** Bordered row with a title / caption and a PG/Toggle; extra content slides open while it is on. */
function ToggleCard({ title, sub, on, onChange, children }: { title: string; sub: string; on: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <div className="bg-white border border-[#dfdfdf] flex flex-col items-start px-[16px] py-[12px] rounded-[15px] shrink-0 w-full">
      <div className="flex gap-[12px] items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
          <p className="font-medium text-[14px] text-black">{title}</p>
          <p className="font-normal text-[#787878] text-[12px]">{sub}</p>
        </div>
        <Toggle on={on} onChange={onChange} />
      </div>
      {children && (
        <Expand open={on}>{children}</Expand>
      )}
    </div>
  )
}

function PaidCard({ paid, onPaid, via, onVia }: { paid: boolean; onPaid: (v: boolean) => void; via: PayMode; onVia: (v: PayMode) => void }) {
  return (
    <ToggleCard title="Mark as paid" sub="Leave off if you will pay this later" on={paid} onChange={onPaid}>
      <div className="flex flex-col gap-[8px] items-start pt-[12px]">
        <SmallLabel>Paid via</SmallLabel>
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
          className={`row-in press group bg-white border hover:border-[#261f8e] hover:bg-[rgba(38,31,142,0.02)] transition-colors flex flex-col gap-[4px] h-[120px] items-start overflow-clip p-[16px] rounded-[15px] shrink-0 w-[229px] text-left ${i === at ? 'border-[#261f8e] outline outline-1 outline-[#261f8e] bg-[rgba(38,31,142,0.02)]' : 'border-[#e4e4e4]'}`}>
          <img alt="" className="block size-[32px] shrink-0 transition-transform duration-200 group-hover:scale-[1.06]" src={c.illus} />
          <span className="h-[4px] w-px shrink-0" />
          <p className="font-medium leading-[normal] text-[14px] text-black w-full">{c.title}</p>
          <p className="font-normal leading-[normal] text-[#787878] text-[12px] w-full">{c.desc}</p>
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

function ExpenseForm({ cat, prefill, amount: given, onChangeCat, submit }: {
  cat: Category; prefill?: Prefill; amount?: string; onChangeCat: () => void; submit: Submit
}) {
  const [service, setService] = useState(prefill?.name && cat.services.includes(prefill.name) ? prefill.name : cat.services[0])
  const [name, setName] = useState(prefill?.name ?? OTHER_NAME)
  const [amount, setAmount] = useState(prefill?.amount ?? given ?? cat.amount)
  const [employee, setEmployee] = useState(EMPLOYEES[0])
  const [mobile, setMobile] = useState('98300 12345')
  const [discount, setDiscount] = useState('')
  const [note, setNote] = useState(prefill?.note ?? cat.note)
  const [recurring, setRecurring] = useState(!!prefill?.recurring)
  const [c, setC] = useState<Common>({ date: DATES[0], paid: true, via: 'Card' })

  const title = cat.kind === 'other' ? name : cat.kind === 'payroll' ? `${service} · ${employee.split(' · ')[0]}` : service
  submit.current = () => submit({
    name: title || cat.title, sub: recurring ? 'repeats monthly' : note || undefined, cat: cat.key,
    via: c.paid ? c.via : 'Unpaid', date: c.date.startsWith('Today') ? 'Today' : c.date, amount: Math.max(0, num(amount) - num(discount)),
  })

  return (
    <>
      <CategoryBanner cat={cat} onChange={onChangeCat} />
      <div className="flex gap-[16px] items-start w-full">
        <Col>
          <LabelRow>{cat.kind === 'other' ? 'Expense name *' : 'Service *'}</LabelRow>
          {cat.kind === 'other'
            ? <TextField value={name} onChange={setName} placeholder="What did you pay for?" />
            : <Select value={service} options={cat.services} onChange={setService} />}
        </Col>
        <Col>
          <LabelRow>Total amount *</LabelRow>
          <TextField value={amount} onChange={setAmount} prefix="₹" placeholder="0" />
        </Col>
      </div>
      {cat.kind === 'payroll' ? (
        <Col className="w-full">
          <LabelRow link="+ Add new">Employee</LabelRow>
          <Select value={employee} options={EMPLOYEES} onChange={setEmployee} />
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
    </>
  )
}

/* ---------- 19m · stock purchase ---------- */

/** Qty / price box in the items table: r10, 14px value + 12px grey unit. */
function UnitBox({ value, onChange, unit, prefix, w }: { value: string; onChange: (v: string) => void; unit: string; prefix?: string; w: number }) {
  return (
    <label style={{ width: w }} className="bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] transition-colors flex gap-[4px] items-center overflow-clip px-[10px] py-[8px] rounded-[10px] shrink-0 whitespace-nowrap leading-[normal]">
      {prefix && <span className="text-[14px] text-black">{prefix}</span>}
      <input value={value} onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))} size={Math.max(1, value.length)}
        className="bg-transparent outline-none p-0 text-[14px] text-black min-w-0 [field-sizing:content]" />
      <span className="text-[#787878] text-[12px]">{unit}</span>
    </label>
  )
}

const EXTRA: PoItem = { id: 'milk', name: 'Amul Taaza Milk · 1 L', sub: 'in stock 54 pcs', qty: '1', unit: 'pcs', price: '54', per: '/pc' }

function StockForm({ cat, onChangeCat, submit, onNested }: {
  cat: Category; onChangeCat: () => void; submit: Submit; onNested: (v: boolean) => void
}) {
  const [vendors, setVendors] = useState<Vendor[]>(VENDORS)
  const [vendor, setVendor] = useState<Vendor | null>(VENDORS[0])
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [items, setItems] = useState<PoItem[]>(() => (poHandoff.item ? [poHandoff.item] : PO_ITEMS))
  useEffect(() => { poHandoff.item = null }, []) // used once (cleared after mount, so dev double-render still sees it)
  const [c, setC] = useState<Common>({ date: DATES[0], paid: true, via: 'Card' })
  const total = items.reduce((s, i) => s + num(i.qty) * num(i.price), 0)
  const set = (id: string, k: 'qty' | 'price') => (v: string) => setItems(l => l.map(i => (i.id === id ? { ...i, [k]: v } : i)))
  useEffect(() => onNested(adding), [adding, onNested])

  submit.current = () => submit({
    name: 'Purchase order · PO-1025', sub: `${vendor?.name ?? 'No vendor'} · ${items.length} items`, cat: cat.key,
    via: c.paid ? c.via : 'Unpaid', date: c.date.startsWith('Today') ? 'Today' : c.date, amount: total,
    po: { vendor: vendor?.name ?? 'No vendor', phone: vendor?.phone ?? '', items: items.filter(i => num(i.qty) > 0) },
  })

  return (
    <>
      <CategoryBanner cat={cat} desc="Buy inventory from a vendor · adds stock too" onChange={onChangeCat} />
      <Col className="w-full">
        <LabelRow link="+ Add new vendor" onLink={() => { setOpen(false); setAdding(true) }}>Vendor *</LabelRow>
        <VendorField vendor={vendor} open={open} label={false} onClick={() => setOpen(o => !o)}>
          {open && <VendorDropdown vendors={vendors} selectedId={vendor?.id ?? null}
            onPick={v => { setVendor(v); setOpen(false) }} onClear={() => { setVendor(null); setOpen(false) }}
            onAddNew={() => { setOpen(false); setAdding(true) }} />}
        </VendorField>
      </Col>
      <div className="flex flex-col items-start w-full">
        <div className="flex items-center justify-between leading-[normal] pb-[8px] w-full whitespace-nowrap">
          <SmallLabel>Items</SmallLabel>
          <button onClick={() => setItems(l => (l.some(i => i.id === EXTRA.id) ? l : [...l, EXTRA]))}
            className="press font-medium text-[#261f8e] text-[13px] hover:underline">+ Add item</button>
        </div>
        <div className="flex gap-[12px] items-center leading-[normal] py-[8px] text-[#787878] text-[12px] w-full">
          <p className="flex-1 min-w-px">Item</p><p className="shrink-0 w-[110px]">Qty</p>
          <p className="shrink-0 w-[130px]">Purchase price</p><p className="shrink-0 text-right w-[90px]">Amount</p>
        </div>
        {items.map(i => (
          <div key={i.id} className="w-full">
            <Sep />
            <div className="row-in flex gap-[12px] items-center leading-[normal] py-[10px] w-full">
              <div className="flex flex-1 flex-col gap-[2px] items-start min-w-px whitespace-nowrap">
                <p className="font-medium text-[14px] text-black">{i.name}</p>
                <p className="font-normal text-[#787878] text-[12px]">{i.sub}</p>
              </div>
              <UnitBox value={i.qty} onChange={set(i.id, 'qty')} unit={i.unit} w={110} />
              <UnitBox value={i.price} onChange={set(i.id, 'price')} unit={i.per} prefix="₹" w={130} />
              <p className="font-medium text-[14px] text-black text-right w-[90px] shrink-0">{inr(num(i.qty) * num(i.price))}</p>
            </div>
          </div>
        ))}
        <Sep />
        <div className="flex font-medium items-center justify-between leading-[normal] pt-[10px] text-black w-full whitespace-nowrap">
          <p className="text-[13px]">Order total · {items.length} items</p>
          <p key={total} className="fade-in text-[18px]">{inr(total)}</p>
        </div>
      </div>
      <p className="font-normal leading-[normal] text-[#787878] text-[12px] w-full">
        Saving adds this stock to each product and records {inr(total)} in Expenses.
      </p>
      <DateChips value={c.date} onChange={date => setC(s => ({ ...s, date }))} />
      <PaidCard paid={c.paid} onPaid={paid => setC(s => ({ ...s, paid }))} via={c.via} onVia={via => setC(s => ({ ...s, via }))} />
      {adding && <AddVendorPopup onClose={() => setAdding(false)}
        onSave={v => { setVendors(l => [...l, v]); setVendor(v); setAdding(false) }} />}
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
  const [closing, close] = useExit(onClose)
  const submit = useRef<Submit>(Object.assign((e: Draft) => { onSave(e); close() }, {})).current
  const save = () => submit.current?.()

  const keys = useRef({ close, save, nested, picking: !cat })
  keys.current = { close, save, nested, picking: !cat }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = keys.current
      if (s.nested || isCalendarOpen()) return // the Add vendor / calendar pop-up handles its own keys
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
            className={`relative z-10 bg-white flex flex-col gap-[24px] items-start max-h-[calc(100%-40px)] p-[24px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[4px] items-start min-w-px leading-[1.1] whitespace-nowrap">
                <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Add expense</p>
                <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">
                  {!cat ? 'Pick a category' : stock ? 'Creates purchase order PO-1025' : 'Fill in what you paid'}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>
            {!cat ? <CategoryGrid onPick={setCat} /> : (
              <>
                <div className="flex flex-col gap-[16px] items-start min-h-0 overflow-y-auto slim-scrollbar w-full">
                  {stock
                    ? <StockForm cat={cat} onChangeCat={() => setCat(null)} submit={submit} onNested={setNested} />
                    : <ExpenseForm cat={cat} amount={amount} prefill={prefill?.cat === cat.key ? prefill : undefined} onChangeCat={() => setCat(null)} submit={submit} />}
                </div>
                <PopupFooter divider={false}
                  hints={[{ k: 'Esc', label: 'Cancel' }, { k: 'Ctrl', icon: KBD_ENTER, label: saveLabel }]}
                  actions={<>
                    <Button variant="secondary" onClick={close}>Cancel</Button>
                    <Button onClick={save}>{saveLabel}</Button>
                  </>} />
              </>
            )}
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
