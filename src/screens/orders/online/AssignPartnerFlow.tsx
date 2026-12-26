// 05d · Assign delivery partner (Figma 3435:59109, 600 wide at 420,232) → Assign and notify →
// 05e · N orders dispatched (Figma 3435:59919, 600 wide at 420,257). Both over the Overlay (#000 60%).
import { useMemo, useState } from 'react'
import Avatar from '../../../components/ui/Avatar'
import PersonList, { PersonRow } from '../../../components/ui/PersonList'
import { SearchField } from '../../../components/ui/Field'
import AddMemberModal from '../../settings/AddMemberModal'
import { patchSettings, type TeamMember } from '../../settings/settingsState'
import { KBD_ENTER, Keys } from '../../../components/ui/Kbd'
import { macKeys } from '../../../components/platform'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { ModalHeader, Radio } from '../../newbill/checkout/parts'
import DispatchedIllustration from './DispatchedIllustration'
import { OnlineModal, useKeys } from './parts'
import { OI } from './assets'
import { BUSY_LOAD, ORDER_EXTRA, clock, hashId, plural, usePartners, type Partner } from './data'
import { rupees, type OnlineOrder } from '../data'

// --- 05d ------------------------------------------------------------------------------
function LoadPill({ load }: { load: number }) {
  const busy = load >= BUSY_LOAD
  return (
    <span className={`flex items-center px-[8px] py-[3px] rounded-[8px] shrink-0 font-normal leading-[1.2] text-body-small whitespace-nowrap ${busy ? 'bg-danger-630/10 text-danger-630' : 'bg-success-590/10 text-success-590'}`}>
      {plural(load, 'delivery', 'deliveries')}
    </span>
  )
}

function PartnerRow({ p, on, onPick }: { p: Partner; on: boolean; onPick: () => void }) {
  return (
    <button role="radio" aria-checked={on} onClick={onPick} className="w-full cursor-pointer">
      <PersonRow name={p.name} sub={p.phone} leading={<><Radio on={on} /><Avatar name={p.name} size="md" /></>} right={<LoadPill load={p.load} />} />
    </button>
  )
}

type Adding = { name: string; phone: string }

/** Partner list with search; ↑ ↓ choose. Add new delivery partner opens the shared Add member sheet. */
function AssignBody({ list, q, setQ, selected, onPick, onAddNew }: {
  list: Partner[]; q: string; setQ: (v: string) => void; selected: string | null; onPick: (name: string) => void; onAddNew: () => void
}) {
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <SearchField size="popup" autoFocus value={q} onChange={setQ} placeholder="Search by name or phone number" ariaLabel="Search delivery partners" />
      {(
        <div role="radiogroup" aria-label="Delivery partners" className="flex flex-col items-start w-full max-h-[320px] overflow-y-auto slim-scrollbar edge-bar">
          <PersonList items={list} id={p => p.name} row={p => <PartnerRow p={p} on={p.name === selected} onPick={() => onPick(p.name)} />} />
          {list.length === 0 && (
            <p className="py-[16px] font-normal leading-[1.2] text-muted text-body-medium">No delivery partner matches “{q.trim()}”<span data-kbd> · {macKeys('press Alt A to add them')}</span></p>
          )}
        </div>
      )}
      {(
        <div className="flex items-start pt-[4px]">
          <button onClick={onAddNew} className="bg-surface border border-brand flex gap-[8px] items-center justify-center px-[20px] py-[10px] rounded-[30px] cursor-pointer">
            <img alt="" className="block size-[16px]" src={OI.plus} />
            <span className="font-medium leading-[17px] text-brand text-body-medium whitespace-nowrap">Add new delivery partner</span>
            <Keys k={['Alt', 'A']} />
          </button>
        </div>
      )}
    </div>
  )
}

/** What was typed in search seeds the new partner: digits → phone, words → name. */
const fromSearch = (q: string): Adding => (/\d/.test(q) ? { name: '', phone: q.replace(/[^\d]/g, '') } : { name: q.trim(), phone: '' })

// --- 05e ------------------------------------------------------------------------------
function DispatchedRow({ o }: { o: OnlineOrder }) {
  const extra = ORDER_EXTRA[o.id.replace(/^#/, '')]
  return (
    <div className="flex items-center leading-[1.1] overflow-clip py-[12px] w-full whitespace-nowrap">
      <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start min-w-px overflow-clip">
        <p className="font-medium text-brand text-body-medium tracking-[-0.28px]">{hashId(o.id)}{extra && ` • ${extra.tag}`}</p>
        <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">{o.customer}{extra && ` · ${extra.area}`}</p>
      </div>
      <p className="font-medium shrink-0 text-body-medium-plus text-ink tracking-[-0.3px]">{rupees(o.amount)}</p>
    </div>
  )
}

function DispatchedBody({ orders, at }: { orders: OnlineOrder[]; at: string }) {
  const n = orders.length
  return (
    <div className="flex flex-col gap-[16px] items-center overflow-clip w-full">
      <DispatchedIllustration />
      <p className="font-medium leading-[1.1] text-heading-h2 text-ink text-center tracking-[-0.4px] whitespace-nowrap">
        {n === 1 ? '1 order is on the way' : `${n} orders are on the way`}
      </p>
      <p className="font-normal leading-[1.1] text-tertiary text-body-small-plus text-center tracking-[-0.26px] whitespace-nowrap">
        Marked dispatched today at {at} · the partner has been notified
      </p>
      <div className="border border-default flex flex-col items-start overflow-clip py-[4px] pl-[16px] pr-[8px] rounded-[16px] w-full">
        <div data-scroller tabIndex={-1} className="flex flex-col items-start max-h-[320px] overflow-y-auto slim-scrollbar outline-none w-full">
          {orders.map((o, i) => (
            <div key={o.id} className={`shrink-0 w-full ${i ? 'border-t border-default' : ''}`}><DispatchedRow o={o} /></div>
          ))}
        </div>
      </div>
    </div>
  )
}

// --- flow -----------------------------------------------------------------------------
/** '7 orders selected · #2026-015, #2026-792 +5 more': at most two order numbers so the line never runs past the close button */
const orderSummary = (ids: string[]) => {
  const nums = ids.map(id => hashId(id.split(' •')[0].trim()))
  const more = nums.length - 2
  return `${plural(ids.length, 'order', 'orders')} selected · ${nums.slice(0, 2).join(', ')}${more > 0 ? ` +${more} more` : ''}`
}

export default function AssignPartnerFlow({ orders, onAssigned, onClose }: {
  orders: OnlineOrder[]; onAssigned: (partner: Partner) => void; onClose: () => void
}) {
  const partners = usePartners()
  const [selected, setSelected] = useState<string | null>(() => [...partners].sort((a, b) => a.load - b.load)[0]?.name ?? null) // least busy first
  const [done, setDone] = useState<{ partner: string; at: string } | null>(null)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState<Adding | null>(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase(), digits = t.replace(/\D/g, '')
    return t ? partners.filter(p => p.name.toLowerCase().includes(t) || (digits && p.phone.replace(/\D/g, '').includes(digits))) : partners
  }, [q, partners])

  const assign = () => {
    const p = partners.find(x => x.name === selected)
    if (!p) return
    onAssigned(p)
    setDone({ partner: p.name, at: clock() })
  }
  // a new partner joins the Team too, then is picked for these orders
  const addPartner = (m: TeamMember) => {
    patchSettings(s => ({ ...s, members: [...s.members, m] }))
    setSelected(m.name); setQ(''); setAdding(null)
  }
  // ↑ ↓ choose a partner · Enter assign · Alt A add partner · Esc back / close
  const move = (d: number) => {
    if (!list.length) return
    const i = list.findIndex(p => p.name === selected)
    const next = list[i < 0 ? 0 : Math.max(0, Math.min(list.length - 1, i + d))]
    setSelected(next.name)
    requestAnimationFrame(() => document.querySelector('[role=radio][aria-checked=true]')?.scrollIntoView({ block: 'nearest' }))
  }

  useKeys(e => {
    if (adding) return // the Add member sheet handles its own keys
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    if (done) { if (e.key === 'Enter') { e.preventDefault(); onClose() } return }
    if (e.altKey && e.code === 'KeyA') { e.preventDefault(); setAdding(fromSearch(q)); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1) }
    if (e.key === 'Enter') { e.preventDefault(); assign() }
  })

  return (
    <>
      <Overlay onClick={onClose} className="fade-in" />
      {done ? (
        <OnlineModal key="done" left={420} top={257} width={600} label="Orders dispatched">
          <ModalHeader size="sm" title="Orders dispatched" subtitle={`Assigned to ${done.partner}`} onClose={onClose} />
          <DispatchedBody orders={orders} at={done.at} />
          <PopupFooter
            hints={[{ icon: KBD_ENTER, label: 'Back to orders' }, { k: 'Esc', label: 'Close' }]}
            actions={<>
              <Button variant="secondary" onClick={onClose}>View assigned deliveries</Button>
              <Button onClick={onClose}>Back to orders</Button>
            </>}
          />
        </OnlineModal>
      ) : (
        <OnlineModal key="assign" left={420} top={232} width={600} label="Assign delivery partner">
          <ModalHeader size="sm" title="Assign delivery partner"
            subtitle={orderSummary(orders.map(o => o.id))} onClose={onClose} />
          <AssignBody list={list} q={q} setQ={setQ} selected={selected} onPick={setSelected} onAddNew={() => setAdding(fromSearch(q))} />
          {(
            <PopupFooter
              hints={[{ k: ['↑', '↓'], label: 'Choose' }, { icon: KBD_ENTER, label: 'Assign' }, { k: ['Alt', 'A'], label: 'Add partner' }]}
              actions={<>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button onClick={assign} disabled={!selected}>Assign and notify</Button>
              </>}
            />
          )}
        </OnlineModal>
      )}
      {adding && (
        <AddMemberModal initialRole="Delivery Partner" initialName={adding.name} initialPhone={adding.phone}
          submitLabel="Add and select" onClose={() => setAdding(null)} onSave={addPartner} />
      )}
    </>
  )
}
