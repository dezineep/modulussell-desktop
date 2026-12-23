import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PickListModal from '../../components/ui/PickListModal'
import Button from '../../components/ui/Button'
import { SearchField } from '../../components/ui/Field'
import PopupFooter from '../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import { StagePortal } from '../../nav'
import { addCustomer } from '../customers/customersState'
import { CUSTOMERS } from '../customers/data'
import { useSettingsState } from '../settings/settingsState'
import Avatar from '../../components/ui/Avatar'
import { Modal, ModalHeader, Radio, useKeys } from './parts'

const AddCustomerModal = lazy(() => import('../customers/AddCustomerModal'))

export type BillCustomer = { name: string; phone: string; sub: string; business?: boolean }

/** Customers to pick on a bill: from the customer list (mock CUSTOMERS → GET /customers). */
export const BILL_CUSTOMERS: BillCustomer[] = CUSTOMERS.map(c => ({
  name: c.name, phone: c.phone, business: c.type === 'Business',
  sub: `${c.type === 'Business' ? 'Business · ' : ''}Last bill ${c.lastOrder.replace(/, \d{4}$/, '')}`,
}))

/** Avatar · Person / Avatar · Business (Figma 5583:58285 / 5583:58318) */
const CustomerIcon = ({ business }: { business?: boolean }) => (
  <span className="flex size-[40px] shrink-0 items-center justify-center rounded-full bg-[#261f8e1a] p-[8px]">
    <img alt="" className="block size-[24px]" src={business ? '/figma/avatar-business.svg' : '/figma/avatar-person.svg'} />
  </span>
)
const same = (a: BillCustomer | null, b: BillCustomer | null) => !!a && !!b && a.name === b.name && a.phone === b.phone

export default function SelectCustomerModal({ current, onClose, onPick }: {
  current: BillCustomer | null; onClose: () => void; onPick: (c: BillCustomer | null) => void
}) {
  const [q, setQ] = useState('')
  const [pick, setPick] = useState<BillCustomer | null>(current)
  const [addOpen, setAddOpen] = useState(false)
  const digits = q.replace(/\D/g, '')
  const hits = BILL_CUSTOMERS.filter(c => !same(c, current) && (!q || c.name.toLowerCase().includes(q.toLowerCase()) || (digits.length > 0 && c.phone.replace(/\D/g, '').includes(digits))))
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
  useKeys(addOpen ? {} : { 'Alt+a': addNew, 'Alt+x': () => setPick(null), Escape: onClose, ArrowDown: move(1), ArrowUp: move(-1), Enter: () => (none ? addNew() : pick ? done() : onPick(null)) })

  const row = (c: BillCustomer, i: number) => (
    <button key={c.name} type="button" data-hi={same(pick, c) || undefined} onClick={() => setPick(p => (same(p, c) ? null : c))}
      className={`press flex w-full items-center gap-[16px] rounded-[12px] p-[8px] text-left ${same(pick, c) ? 'bg-[rgba(38,31,142,0.06)]' : ''} ${i ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
      <CustomerIcon business={c.business} />
      <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <span className="truncate text-[16px] font-medium leading-[1.2] text-[#111]">{c.name}</span>
        <span className="truncate text-[12px] text-[#8c8c8c]">{c.phone} · {c.sub}</span>
      </span>
      <Radio on={same(pick, c)} />
    </button>
  )

  return (
    <Modal width={640} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Select customer" subtitle="Optional · shown on the bill" onClose={onClose}
        action={
          <button type="button" onClick={addNew} className="press flex items-center gap-[8px] rounded-[30px] bg-[rgba(38,31,142,0.08)] px-[16px] py-[8px] text-[14px] font-medium text-[#261f8e] hover:bg-[rgba(38,31,142,0.12)]">
            <img alt="" className="block size-[24px]" src="/figma/add-customer.svg" />Add new<Keys k={['Alt', 'A']} />
          </button>
        } />
      <SearchField size="popup" autoFocus value={q} onChange={setQ} placeholder="Search by name or phone number" />

      {none ? (
        <div className="flex h-[400px] w-full flex-col items-center justify-center gap-[8px] text-center">
          <img alt="" src="/figma/new-customer.svg" className="mb-[16px] h-[180px] w-[260px]" />
          <p className="text-[18px] font-medium leading-[1.2] text-[#111]">No saved customer with this {digits.length >= 5 ? 'number' : 'name'}</p>
          <p className="max-w-[360px] text-[12px] leading-[1.4] text-[#767676]">Add {q} as a new customer — the name is optional, you can add it later.</p>
          <Button size="md" className="mt-[16px]" onClick={addNew}>Add as new customer</Button>
        </div>
      ) : (
        <div ref={list} className="flex h-[400px] w-full flex-col gap-[8px] overflow-y-auto slim-scrollbar edge-bar">
          {top && (
            <>
              <p className="text-[12px] text-[#767676]">Selected for this bill</p>
              {row(top, 0)}
            </>
          )}
          <div className="flex justify-between text-[12px] text-[#767676]"><span>{q ? 'Matches' : 'All customers'}</span><span className="text-[#8c8c8c]">{q ? hits.length : `${BILL_CUSTOMERS.length + 14} saved`}</span></div>
          <div className="flex flex-col">{hits.map(row)}</div>
        </div>
      )}

      <PopupFooter
        hints={[{ k: 'Esc', label: 'Close' }, ...(none ? [] : [{ k: ['↑', '↓'], label: 'Move' }]), { icon: KBD_ENTER, label: none ? 'Add customer' : pick ? 'Done' : 'Continue' }]}
        actions={pick && !none
          ? <><Button size="md" variant="secondary" keys="Alt X" onClick={() => setPick(null)}>Unselect</Button><Button size="md" onClick={done}>Done</Button></>
          : <Button size="md" variant="secondary" onClick={() => onPick(null)}>Continue without customer</Button>} />
      {addOpen && (
        <StagePortal>
          <Suspense fallback={null}>
            <AddCustomerModal
              zClass="z-[70]"
              initialPhone={digits.slice(-10)}
              initialName={digits.length ? '' : q}
              onClose={() => setAddOpen(false)}
              onSave={input => {
                const created = addCustomer(input)
                const billCust: BillCustomer = {
                  name: created.name,
                  phone: created.phone,
                  sub: 'Added just now',
                  business: created.type === 'Business',
                }
                BILL_CUSTOMERS.unshift(billCust)
                setAddOpen(false)
                onPick(billCust)
              }}
            />
          </Suspense>
        </StagePortal>
      )}
    </Modal>
  )
}

/** Customer card on Checkout / Quick bill: shows the chosen customer, or "Add customer". Opens Select customer. */
/** Staff who can take credit for a sale (mobile C1e Billed By picker). */
/** People who can take credit for a bill, live from Settings → Team. The first is the signed-in owner. */
export const useStaff = () => useSettingsState().members.filter(m => m.active && m.role !== 'Delivery Partner').map((m, i) => ({ name: i === 0 ? `${m.name} (You)` : m.name, role: m.role }))

export type Staff = { name: string; role: string }

export const RoleChip = ({ role }: { role: string }) => (
  <span className="rounded-[30px] bg-[rgba(38,31,142,0.08)] px-[8px] py-[4px] text-[11px] font-medium leading-none text-[#261f8e]">{role}</span>
)

/** C1e · Billed By picker: who gets the credit for this sale. ↑ ↓ choose · Enter pick · Esc close (keys stay inside, so Checkout's Enter never fires). */
/** Billed By (03c / 03i): who made the bill. Click or Alt Y opens the picker (C1e). */
export function BilledByRow({ by, onChange: setBy }: { by: Staff; onChange: (s: Staff) => void }) {
  const staff = useStaff()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex w-full flex-col gap-[8px]">
      <div className="flex items-center justify-between"><p className="text-[14px] font-medium leading-[1.2] text-[#646464]">Billed By</p><Keys k={['Alt', 'Y']} /></div>
      <button id="billed-by" type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-[8px] rounded-[16px] border border-[#e4e4e4] px-[16px] py-[8px] text-left outline-none hover:border-[#261f8e] focus:border-[#261f8e]">
        <span className="text-[14px] text-[#2b2b2b]">{by.name}</span>
        <RoleChip role={by.role} />
        <span className="flex-1" />
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#646464" strokeWidth="1.8" strokeLinecap="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && <PickListModal title="Billed By" subtitle="Who gets the credit for this sale" items={staff} value={by}
        row={s => (<>
          <Avatar name={s.name} size="md" />
          <span className="flex min-w-0 flex-1 items-center gap-[8px]">
            <span className="truncate text-[16px] leading-[1.2] text-[#2b2b2b]">{s.name}</span>
            <RoleChip role={s.role} />
          </span>
        </>)}
        onPick={s => { setBy(s); setOpen(false); document.getElementById('billed-by')?.focus() }} onClose={() => setOpen(false)} />}
    </div>
  )
}

export function CustomerRow({ customer, onOpen, keys }: { customer: BillCustomer | null; onOpen: () => void; keys?: string[] }) {
  return (
    <div className="flex w-full flex-col gap-[8px]">
      <div className="flex justify-between"><p className="text-[14px] font-medium leading-[1.2] text-[#646464]">Customer</p><p className="text-[12px] text-[#8c8c8c]">Optional</p></div>
      <button type="button" onClick={onOpen} className="press flex w-full items-center gap-[16px] rounded-[16px] border border-[#e4e4e4] px-[16px] py-[8px] text-left transition-colors hover:border-[#261f8e]">
        <img alt="" className="block size-[24px]" src="/figma/avatar-person.svg" />
        {customer
          ? <span className="flex flex-1 flex-col gap-[4px]"><span className="text-[14px] font-medium leading-[1.2] text-[#261f8e]">{customer.name}</span><span className="text-[11px] text-[#8c8c8c]">{customer.phone}</span></span>
          : <span className="flex flex-1 flex-col gap-[4px]"><span className="text-[14px] font-medium leading-[1.2] text-[#261f8e]">Add customer</span><span className="text-[11px] text-[#8c8c8c]">Name or phone, shown on the bill</span></span>}
        {keys && <Keys k={keys} />}
        <span className="text-[12px] font-medium text-[#261f8e]">{customer ? 'Change ›' : 'Select ›'}</span>
      </button>
    </div>
  )
}
