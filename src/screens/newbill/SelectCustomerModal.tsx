import { Fragment, lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import PickListModal from '../../components/ui/PickListModal'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { SearchField, TextField } from '../../components/ui/Field'
import PopupFooter from '../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import { nameOrPhone } from '../../data/phone'
import { StagePortal } from '../../nav'
import type { Customer } from '../customers/data'
import { addCustomer, useCustomersState, useCustomerWith } from '../customers/customersState'
import { useSettingsState } from '../settings/settingsState'
import Avatar from '../../components/ui/Avatar'
import { Modal, ModalHeader, Radio, useKeys } from './parts'

const AddCustomerModal = lazy(() => import('../customers/AddCustomerModal'))

export type BillCustomer = { name: string; phone: string; sub: string; business?: boolean; /** no bills before this one */ isNew?: boolean }

const forBill = (c: Customer): BillCustomer => ({
  name: c.name, phone: c.phone, business: c.type === 'Business',
  sub: `${c.type === 'Business' ? 'Business · ' : ''}${c.orders ? `Last bill ${c.lastOrder.replace(/, \d{4}$/, '')}` : 'No bills yet'}`, isNew: !c.orders,
})
/** The customer already on a saved bill (Edit order). A new bill has none until one is picked. */
export function useCustomerOf(on?: { name: string; phone?: string } | null): BillCustomer | null {
  const known = useCustomersState().customers.find(c => c.name === on?.name && (!on.phone || c.phone === on.phone))
  return known ? forBill(known) : on ? { name: on.name, phone: on.phone ?? '', sub: '' } : null
}

/** Avatar · Person / Avatar · Business (Figma 5583:58285 / 5583:58318) */
const CustomerIcon = ({ business }: { business?: boolean }) => (
  <span className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-brand/10 p-[8px]">
    <img alt="" className="block size-[24px]" src={business ? '/figma/avatar-business.svg' : '/figma/avatar-person.svg'} />
  </span>
)
const same = (a: BillCustomer | null, b: BillCustomer | null) => !!a && !!b && a.name === b.name && a.phone === b.phone

/** Saved customers whose name or phone has `q` in it. `digits`: the number typed ('' while a name is typed). */
function useCustomerSearch(q: string) {
  const { customers, totalCount } = useCustomersState()
  const t = q.trim().toLowerCase(), digits = /^[\d\s+()-]+$/.test(t) ? t.replace(/\D/g, '').replace(/^0+/, '') : ''
  const found = customers.map(forBill).filter(c => !t || c.name.toLowerCase().includes(t) || (!!digits && c.phone.replace(/\D/g, '').includes(digits)))
  return { found, digits, totalCount }
}

const CustomerLine = ({ c }: { c: BillCustomer }) => (
  <>
    <CustomerIcon business={c.business} />
    <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
      <span className="truncate text-body-large font-medium leading-[1.2] text-primary">{c.name}</span>
      <span className="truncate text-body-small text-placeholder">{c.phone} · {c.sub}</span>
    </span>
  </>
)

/** Add new customer, with the name or number typed so far already filled in; once saved, that customer is on the bill. */
export function AddBillCustomer({ typed, onClose, onPick }: { typed: string; onClose: () => void; onPick: (c: BillCustomer) => void }) {
  const { digits } = useCustomerSearch(typed)
  return (
    <StagePortal>
      <Suspense fallback={null}>
        <AddCustomerModal zClass="z-[70]" initialPhone={digits.slice(-10)} initialName={digits ? '' : typed.trim()} onClose={onClose} onSave={input => onPick(forBill(addCustomer(input)))} />
      </Suspense>
    </StagePortal>
  )
}

export default function SelectCustomerModal({ current, forDues, onClose, onPick }: {
  current: BillCustomer | null; /** Pay later: someone must be picked */ forDues?: boolean; onClose: () => void; onPick: (c: BillCustomer | null) => void
}) {
  const [q, setQ] = useState('')
  const [pick, setPick] = useState<BillCustomer | null>(current)
  const [addOpen, setAddOpen] = useState(false)
  const { found, digits, totalCount } = useCustomerSearch(q)
  const hits = found.filter(c => !same(c, current))
  const top = current && (!q || hits.length || current.name.toLowerCase().includes(q.toLowerCase())) ? current : null
  const none = q.length > 0 && hits.length === 0 && !top
  const addNew = () => setAddOpen(true)
  const done = () => onPick(pick)
  // ↑ ↓ walk the list and pick the row under the highlight; Enter finishes
  const rows = [...(top ? [top] : []), ...hits]
  const at = rows.findIndex(c => same(c, pick))
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.querySelector('[data-hi]')?.scrollIntoView({ block: 'nearest' }) }, [at])
  const move = (d: number) => (e: KeyboardEvent) => {
    if (!rows.length) return
    e.preventDefault()
    setPick(rows[at < 0 ? (d > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, at + d))])
  }
  useKeys(addOpen ? {} : { 'Alt+a': addNew, 'Alt+x': () => setPick(null), Escape: onClose, ArrowDown: move(1), ArrowUp: move(-1), Enter: () => (none ? addNew() : pick || !forDues ? done() : undefined) })

  const row = (c: BillCustomer, i: number) => (
    <button key={c.name} type="button" data-hi={same(pick, c) || undefined} onClick={() => setPick(p => (same(p, c) ? null : c))}
      className={`press flex w-full items-center gap-[16px] rounded-[12px] p-[8px] text-left ${same(pick, c) ? 'bg-brand/6' : ''} ${i ? 'border-t border-dashed border-default' : ''}`}>
      <CustomerLine c={c} />
      <Radio on={same(pick, c)} />
    </button>
  )

  return (
    <Modal width={640} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Select customer" subtitle={forDues ? 'Who pays later? The bill goes on their dues' : 'Optional · shown on the bill'} onClose={onClose}
        action={
          <button type="button" onClick={addNew} className="press flex items-center gap-[8px] rounded-[30px] bg-brand/8 px-[16px] py-[8px] text-body-medium font-medium text-brand hover:bg-brand/12">
            <img alt="" className="block size-[24px]" src="/figma/add-customer.svg" />Add new<Keys k={['Alt', 'A']} />
          </button>
        } />
      <SearchField size="popup" autoFocus value={q} onChange={v => setQ(nameOrPhone(v))} placeholder="Search by name or phone number" />

      {none ? (
        <div className="flex h-[400px] w-full flex-col items-center justify-center gap-[8px] text-center">
          <img alt="" src="/figma/new-customer.svg" className="mb-[16px] h-[180px] w-[260px]" />
          <p className="text-heading-h3 font-medium leading-[1.2] text-primary">No saved customer with this {digits ? 'number' : 'name'}</p>
          <p className="max-w-[360px] text-body-small leading-[1.4] text-tertiary">Add {q} as a new customer — the name is optional, you can add it later.</p>
          <Button size="md" className="mt-[16px]" onClick={addNew}>Add as new customer</Button>
        </div>
      ) : (
        <div ref={list} className="flex h-[400px] w-full flex-col gap-[8px] overflow-y-auto slim-scrollbar edge-bar">
          {top && (
            <>
              <p className="text-body-small text-tertiary">Selected for this bill</p>
              {row(top, 0)}
            </>
          )}
          <div className="flex justify-between text-body-small text-tertiary"><span>{q ? 'Matches' : 'All customers'}</span><span className="text-placeholder">{q ? hits.length : `${totalCount} saved`}</span></div>
          <div className="flex flex-col">{hits.map(row)}</div>
        </div>
      )}

      <PopupFooter
        hints={[{ k: 'Esc', label: 'Close' }, ...(none ? [] : [{ k: ['↑', '↓'], label: 'Move' }]), { icon: KBD_ENTER, label: none ? 'Add customer' : pick || forDues ? 'Done' : 'Continue' }]}
        actions={pick && !none
          ? <><Button size="md" variant="secondary" keys="Alt X" onClick={() => setPick(null)}>Unselect</Button><Button size="md" onClick={done}>Done</Button></>
          : forDues ? <Button size="md" disabled>Done</Button>
          : <Button size="md" variant="secondary" onClick={() => onPick(null)}>Continue without customer</Button>} />
      {addOpen && <AddBillCustomer typed={q} onClose={() => setAddOpen(false)} onPick={onPick} />}
    </Modal>
  )
}

/** Staff who can take credit for a sale (mobile C1e Billed By picker). */
/** People who can take credit for a bill, live from Settings → Team. The first is the signed-in owner. */
export const useStaff = () => useSettingsState().members.filter(m => m.active && m.role !== 'Delivery Partner').map((m, i) => ({ name: i === 0 ? `${m.name} (You)` : m.name, role: m.role }))

export type Staff = { name: string; role: string }

export const RoleChip = ({ role }: { role: string }) => (
  <span className="rounded-[30px] bg-brand/8 px-[8px] py-[4px] text-caption-plus font-medium leading-none text-brand">{role}</span>
)

/** C1e · Billed By picker: who gets the credit for this sale. ↑ ↓ choose · Enter pick · Esc close (keys stay inside, so Checkout's Enter never fires). */
/** Billed By (03c / 03i): who made the bill. Click or Alt Y opens the picker (C1e). */
export function BilledByRow({ by, onChange: setBy }: { by: Staff; onChange: (s: Staff) => void }) {
  const staff = useStaff()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex w-full flex-col gap-[4px]">
      <div className="label-row flex items-center justify-between"><p className="text-body-medium font-medium leading-[1.2] text-secondary">Billed By</p><Keys k={['Alt', 'Y']} /></div>
      <button id="billed-by" type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-[8px] rounded-[16px] border border-default px-[16px] py-[8px] text-left outline-none hover:border-brand focus:border-brand">
        <span className="truncate text-body-medium text-default">{by.name}</span>
        <RoleChip role={by.role} />
        <span className="flex-1" />
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-680)" strokeWidth="1.8" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && <PickListModal title="Billed By" subtitle="Who gets the credit for this sale" items={staff} value={staff.find(s => s.name === by.name) ?? by}
        row={s => (<>
          <Avatar name={s.name} size="md" />
          <span className="flex min-w-0 flex-1 items-center gap-[8px]">
            <span className="truncate text-body-large leading-[1.2] text-default">{s.name}</span>
            <RoleChip role={s.role} />
          </span>
        </>)}
        onPick={s => { setBy(s); setOpen(false); document.getElementById('billed-by')?.focus() }} onClose={() => setOpen(false)} />}
    </div>
  )
}

const CUSTOMER_BOX = 'bill-customer'
/** Alt U: the cursor in the search box, or Select customer when one is already on the bill. */
export function openBillCustomer() {
  const el = document.getElementById(CUSTOMER_BOX)
  if (el instanceof HTMLInputElement) el.focus()
  else el?.click()
}

/** Customer on Checkout / Quick bill: type a name or phone number and pick from the list under it, or add them as new.
 *  A chosen customer shows as a card; it opens Select customer. */
export function CustomerRow({ customer, onPick, onAdd, onChange }: {
  customer: BillCustomer | null; onPick: (c: BillCustomer) => void
  /** nobody saved: add what was typed as a new customer */ onAdd: (typed: string) => void
  /** Select customer, to swap or take off the one on the bill */ onChange: () => void
}) {
  return (
    <div className="flex w-full flex-col gap-[4px]">
      <div className="label-row flex items-center justify-between"><p className="text-body-medium font-medium leading-[1.2] text-secondary">Customer</p><span className="flex items-center gap-[8px] text-body-small text-placeholder">Optional<Keys k={['Alt', 'U']} /></span></div>
      {customer ? (
        <button id={CUSTOMER_BOX} type="button" onClick={onChange} className="press flex w-full items-center gap-[16px] rounded-[16px] border border-default px-[16px] py-[8px] text-left transition-colors hover:border-brand">
          <img alt="" className="block size-[24px]" src="/figma/avatar-person.svg" />
          <span className="flex flex-1 flex-col gap-[4px]"><span className="text-body-medium font-medium leading-[1.2] text-brand">{customer.name}</span><span className="text-caption-plus text-placeholder">{customer.phone}</span></span>
          <span className="text-body-small font-medium text-brand">Change ›</span>
        </button>
      ) : <CustomerSearch onPick={onPick} onAdd={onAdd} />}
    </div>
  )
}

/** At most this many in the list: typing one more letter narrows it. */
const MOST = 50

/** ↑ ↓ move, Enter picks, Esc clears and leaves. `data-menu` keeps the page's own keys quiet while the list is open. */
function CustomerSearch({ onPick, onAdd }: { onPick: (c: BillCustomer) => void; onAdd: (typed: string) => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const typed = q.trim(), search = useCustomerSearch(q), found = search.found.slice(0, MOST)
  const canAdd = !useCustomerWith(search.digits) && !!typed // a number already saved can't be added again
  const last = found.length - (canAdd ? 0 : 1) // the row after the customers is "Add as new customer"
  const menu = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) menu.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [open])
  useEffect(() => { menu.current?.querySelector('[data-hi]')?.scrollIntoView({ block: 'nearest' }) }, [hi])

  const type = (v: string) => { const t = nameOrPhone(v); setQ(t); setOpen(true); setHi(t.trim() ? 0 : -1) }
  /** Esc, or the button in the box: first clears what is typed, then leaves the box */
  const clearOrLeave = () => (q ? type('') : box.current?.blur())
  const choose = (i: number) => (found[i] ? onPick(found[i]) : onAdd(typed))
  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return
    e.stopPropagation() // letters, + and − typed here are not checkout shortcuts
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setHi(i => Math.min(last, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))))
    else if (e.key === 'Enter' && hi >= 0) choose(hi)
    else if (e.key === 'Escape') clearOrLeave()
    else if (e.key === 'Enter') e.currentTarget.blur()
    else return
    e.preventDefault()
  }
  const row = (i: number) => ({
    type: 'button' as const, role: 'option', 'aria-selected': i === hi, tabIndex: -1, 'data-hi': i === hi || undefined, onClick: () => choose(i), onMouseMove: () => setHi(i),
    className: `flex w-full items-center gap-[16px] rounded-[12px] p-[8px] text-left ${i === hi ? 'bg-brand-tint' : ''}`,
  })

  return (
    <div className="relative w-full">
      <TextField value={q} inputRef={box} onChange={type} placeholder="Search by name or phone number"
        prefix={<img alt="" className="block size-[24px]" src="/figma/avatar-person.svg" />}
        suffix={(open || q) && (
          <button type="button" tabIndex={-1} onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); clearOrLeave() }} className="press flex shrink-0 items-center gap-[8px] text-body-medium font-medium text-brand">
            {q ? 'Clear' : 'Close'}<Keys k="Esc" />
          </button>
        )}
        inputProps={{ id: CUSTOMER_BOX, role: 'combobox', 'aria-label': 'Customer', 'aria-expanded': open, autoComplete: 'off', onFocus: () => setOpen(true), onBlur: () => setOpen(false), onKeyDown }} />
      {open && (
        // a press in the list must not take the cursor out of the box
        <div ref={menu} data-menu onMouseDown={e => e.preventDefault()}
          className="pop-in absolute left-0 top-[calc(100%+8px)] z-10 flex w-full scroll-mb-[16px] flex-col gap-[8px] rounded-[16px] border border-default bg-surface p-[8px] shadow-[0px_8px_24px_0px_--alpha(var(--color-black)/8%)]">
          {found.length > 0 && (
            <div role="listbox" className={`flex max-h-[232px] flex-col ${found.length > 3 ? 'overflow-y-auto slim-scrollbar' : ''}`}>
              {found.map((c, i) => <Fragment key={c.name + c.phone}>{i > 0 && <DottedLine />}<button {...row(i)}><CustomerLine c={c} /></button></Fragment>)}
            </div>
          )}
          {canAdd && <>
            {found.length > 0 ? <DottedLine /> : <p className="px-[8px] pt-[8px] text-body-small text-tertiary">No customers match “{typed}”</p>}
            <button {...row(found.length)}>
              <span className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-brand/10"><img alt="" className="block size-[24px]" src="/figma/add-customer.svg" /></span>
              <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <span className="text-body-large font-medium leading-[1.2] text-brand">Add as new customer</span>
                <span className="truncate text-body-small text-placeholder">{typed}</span>
              </span>
            </button>
          </>}
        </div>
      )}
    </div>
  )
}
