// 05d · Assign delivery partner (Figma 3435:59109, 600 wide at 420,232) → Assign and notify →
// 05e · N orders dispatched (Figma 3435:59919, 600 wide at 420,257). Both over the Overlay (#000 60%).
import { useMemo, useState } from 'react'
import { SearchField } from '../../../components/ui/Field'
import AddMemberModal from '../../settings/AddMemberModal'
import { patchSettings, type TeamMember } from '../../settings/settingsState'
import { KBD_ENTER, Keys } from '../../../components/ui/Kbd'
import Overlay from '../../../components/ui/Overlay'
import Button from '../../../components/ui/Button'
import PopupFooter from '../../../components/ui/PopupFooter'
import { Line, ModalHeader, Radio } from '../../newbill/checkout/parts'
import DispatchedIllustration from './DispatchedIllustration'
import { OnlineModal, useKeys } from './parts'
import { OI } from './assets'
import { BUSY_LOAD, DEFAULT_PARTNER, ORDER_EXTRA, PARTNERS, clock, hashId, plural, type Partner } from './data'
import type { OnlineOrderSummary } from './OnlineOrderDetails'

// --- 05d ------------------------------------------------------------------------------
function LoadPill({ load }: { load: number }) {
  const busy = load >= BUSY_LOAD
  return (
    <span className={`flex items-center px-[8px] py-[3px] rounded-[8px] shrink-0 font-normal leading-[1.2] text-[12px] whitespace-nowrap ${busy ? 'bg-[rgba(204,38,38,0.1)] text-[#cc2626]' : 'bg-[rgba(33,153,64,0.1)] text-[#219940]'}`}>
      {plural(load, 'delivery', 'deliveries')}
    </span>
  )
}

function PartnerRow({ p, on, onPick }: { p: Partner; on: boolean; onPick: () => void }) {
  return (
    <button role="radio" aria-checked={on} onClick={onPick} className="flex gap-[12px] items-center py-[12px] w-full text-left cursor-pointer">
      <Radio on={on} />
      <span className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[1.2] min-w-px whitespace-nowrap">
        <span className="font-medium text-[#656565] text-[16px]">{p.name}</span>
        <span className="font-normal text-[#8a8989] text-[12px]">{p.phone}</span>
      </span>
      <LoadPill load={p.load} />
    </button>
  )
}

type Adding = { name: string; phone: string }

/** Partner list with search; ↑ ↓ choose. Add new delivery partner opens the shared Add member sheet. */
function AssignBody({ list, q, setQ, selected, onPick, onAddNew }: {
  list: Partner[]; q: string; setQ: (v: string) => void; selected: string | null; onPick: (name: string) => void; onAddNew: () => void
}) {
  return (
    <div className="flex flex-col gap-[8px] items-start overflow-clip w-full">
      <SearchField size="popup" autoFocus value={q} onChange={setQ} placeholder="Search by name or phone number" ariaLabel="Search delivery partners" />
      {(
        <div role="radiogroup" aria-label="Delivery partners" className="flex flex-col items-start w-full max-h-[320px] overflow-y-auto">
          {list.map((p, i) => (
            <div key={p.name} className="contents">
              {i > 0 && <Line src={OI.dashed} />}
              <PartnerRow p={p} on={p.name === selected} onPick={() => onPick(p.name)} />
            </div>
          ))}
          {list.length === 0 && (
            <p className="py-[16px] font-normal leading-[1.2] text-[#8a8989] text-[14px]">No delivery partner matches “{q.trim()}” · press <span className="text-[#261f8e]">Alt A</span> to add them</p>
          )}
        </div>
      )}
      {(
        <div className="flex items-start pt-[4px]">
          <button onClick={onAddNew} className="bg-white border border-[#261f8e] flex gap-[8px] items-center justify-center px-[20px] py-[10px] rounded-[30px] cursor-pointer">
            <img alt="" className="block size-[16px]" src={OI.plus} />
            <span className="font-medium leading-[17px] text-[#261f8e] text-[14px] whitespace-nowrap">Add new delivery partner</span>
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
function DispatchedRow({ o }: { o: OnlineOrderSummary }) {
  const extra = ORDER_EXTRA[o.id.replace(/^#/, '')]
  return (
    <div className="flex items-center leading-[1.1] overflow-clip py-[12px] w-full whitespace-nowrap">
      <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start min-w-px overflow-clip">
        <p className="font-medium text-[#261f8e] text-[14px] tracking-[-0.28px]">{hashId(o.id)}{extra && ` • ${extra.tag}`}</p>
        <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{o.customer}{extra && ` · ${extra.area}`}</p>
      </div>
      <p className="font-medium shrink-0 text-[15px] text-black tracking-[-0.3px]">{o.amount}</p>
    </div>
  )
}

function DispatchedBody({ orders, at }: { orders: OnlineOrderSummary[]; at: string }) {
  const n = orders.length
  return (
    <div className="flex flex-col gap-[16px] items-center overflow-clip w-full">
      <DispatchedIllustration />
      <p className="font-medium leading-[1.1] text-[20px] text-black text-center tracking-[-0.4px] whitespace-nowrap">
        {n === 1 ? '1 order is on the way' : `${n} orders are on the way`}
      </p>
      <p className="font-normal leading-[1.1] text-[#777] text-[13px] text-center tracking-[-0.26px] whitespace-nowrap">
        Marked dispatched today at {at} · the partner has been notified
      </p>
      <div className="border border-[#e4e4e4] flex flex-col items-start overflow-clip px-[16px] py-[4px] rounded-[16px] w-full">
        {orders.map((o, i) => (
          <div key={o.id} className="contents">
            {i > 0 && <div className="bg-[#e4e4e4] h-px shrink-0 w-full" />}
            <DispatchedRow o={o} />
          </div>
        ))}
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
  orders: OnlineOrderSummary[]; onAssigned: (partner: string) => void; onClose: () => void
}) {
  const [selected, setSelected] = useState<string | null>(DEFAULT_PARTNER)
  const [done, setDone] = useState<{ partner: string; at: string } | null>(null)
  const [partners, setPartners] = useState(PARTNERS)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState<Adding | null>(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase(), digits = t.replace(/\D/g, '')
    return t ? partners.filter(p => p.name.toLowerCase().includes(t) || (digits && p.phone.replace(/\D/g, '').includes(digits))) : partners
  }, [q, partners])

  const assign = () => {
    if (!selected) return
    onAssigned(selected)
    setDone({ partner: selected, at: clock() })
  }
  // a new partner joins the Team too, then is picked for these orders
  const addPartner = (m: TeamMember) => {
    patchSettings(s => ({ ...s, members: [...s.members, m] }))
    setPartners(l => [{ name: m.name, phone: m.phone, load: 0 }, ...l]); setSelected(m.name); setQ(''); setAdding(null)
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
          submitLabel="Add and select" onClose={() => setAdding(null)} onAdded={addPartner} />
      )}
    </>
  )
}
