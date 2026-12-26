// 16 · Team (3160:31941): a row a role, opening to a card a person; the card opens Edit member (AddMemberModal.tsx),
// 16b · Compare roles (3426:59187), 16d · Manager permissions (3650:73699).
import { useState } from 'react'
import { StagePortal } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Avatar from '../../components/ui/Avatar'
import ModalShell from '../../components/ui/ModalShell'
import { PersonRow } from '../../components/ui/PersonList'
import { VENDOR_ICONS } from '../../components/ui/icons'
import { moveByArrow } from '../../components/ui/arrowFields'
import { useKeys } from '../newbill/parts'
import Expand from '../../components/ui/Expand'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import PopupFooter from '../../components/ui/PopupFooter'
import AddMemberModal from './AddMemberModal'
import { ROLES } from './roles'
import Toggle from '../../components/ui/Toggle'
import {
  patchSettings,
  useSettingsState,
  type ManagerPermissionKey,
  type ManagerPermissions,
  type TeamMember,
  type TeamRole,
} from './settingsState'

const A = {
  addMember: '/figma/st-7f17915c3d309694.svg',
  chevron: '/figma/st-8d46db565dbc9104.svg',
  infoGray: '/figma/st-7d93035ad4e68dd1.svg',
  checkGreen: '/figma/st-dfb05a0ce71204b5.svg',
  locked: '/figma/st-5976cfdd3f6cf754.svg',
  ownerBadgeIcon: '/figma/st-ea30d8acad723f8b.svg',
}

/** One person: the whole card opens Edit member */
function MemberCard({ m, onEdit }: { m: TeamMember; onEdit: () => void }) {
  return (
    <button type="button" aria-label={`Edit ${m.name}`} onClick={onEdit}
      className="flex min-w-0 cursor-pointer items-center gap-[8px] rounded-[16px] border border-default bg-surface p-[8px] pr-[16px] text-left transition-colors hover:border-brand focus-visible:border-brand">
      <Avatar name={m.name} size="md" />
      <span className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.2]">
        <span className="truncate text-body-medium font-medium text-primary">{m.name}</span>
        <span className="truncate text-body-small text-tertiary">{m.phone}</span>
      </span>
      <img alt="" src={VENDOR_ICONS.edit} className="size-[16px] shrink-0" />
    </button>
  )
}

function RemoveMember({ m, onRemove, onClose }: { m: TeamMember; onRemove: () => void; onClose: () => void }) {
  const go = () => { onRemove(); onClose() }
  useKeys({ Enter: e => { e.preventDefault(); go() } })
  return (
    <StagePortal>
      <ModalShell width={480} zClass="z-[60]" title="Remove from team?" subtitle="They lose access to this store right away. Past bills and orders keep their name." onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<>
          <Button variant="secondary" keys="Esc" onClick={onClose}>Cancel</Button>
          <Button variant="danger" keys="Enter" onClick={go}>Remove</Button>
        </>} />}>
        <PersonRow name={m.name} sub={`${m.phone} · ${m.role}`} />
      </ModalShell>
    </StagePortal>
  )
}

export default function TeamTab({
  onToast,
}: {
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { members } = useSettingsState()
  const [expandedRole, setExpandedRole] = useState<TeamRole | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [permsOpen, setPermsOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<TeamMember | null>(null)
  const [removing, setRemoving] = useState<TeamMember | null>(null)

  const staffCount = members.filter(m => m.role !== 'Delivery Partner').length
  const deliveryCount = members.filter(m => m.role === 'Delivery Partner').length

  return (
    <div className="flex flex-col gap-[24px] items-start w-full">
      <div className="flex items-center gap-[16px] w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
          <h2 className="font-medium text-heading-h2 text-ink leading-[normal]">Team</h2>
          <p className="font-normal text-body-small text-placeholder leading-[normal]">
            {members.length} {members.length === 1 ? 'member' : 'members'} · {staffCount} staff &amp; {deliveryCount} delivery partners
          </p>
        </div>
        <Button icon={A.addMember} size="md" onClick={() => setAddOpen(true)} className="w-[180px]">
          Add member
        </Button>
      </div>

      <div onKeyDown={moveByArrow} className="flex w-full flex-col">
        {ROLES.map(r => ({ ...r, list: members.filter(m => m.role === r.role) })).filter(r => r.list.length).map(({ role, heading, can, list }, i) => {
          const open = expandedRole === role
          return (
            <div key={role} data-role={role}>
              {i > 0 && <DottedLine />}
              <button type="button" aria-expanded={open} onClick={() => setExpandedRole(open ? null : role)}
                onKeyDown={e => {
                  const first = open && e.key === 'ArrowDown' && e.currentTarget.nextElementSibling?.querySelector('button')
                  if (first) { e.preventDefault(); first.focus() }
                }}
                className="-mx-[8px] my-[4px] flex w-[calc(100%+16px)] cursor-pointer items-center gap-[16px] rounded-[12px] p-[8px] text-left transition-colors hover:bg-neutral-30">
                <span className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.2]">
                  <span className="text-body-large font-medium text-default">{heading}</span>
                  <span className="text-body-small text-muted">{can}</span>
                </span>
                <span className="text-body-small-plus text-secondary">{list.length} {list.length === 1 ? 'person' : 'people'}</span>
                <img alt="" src={A.chevron} className={`size-[20px] shrink-0 transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
              </button>
              <Expand open={open}>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,264px),1fr))] gap-[8px] pb-[16px] pt-[4px]">
                  {list.map(m => <MemberCard key={m.id} m={m} onEdit={() => setEditing(m)} />)}
                </div>
              </Expand>
            </div>
          )
        })}
      </div>

      {addOpen && (
        <AddMemberModal
          onClose={() => setAddOpen(false)}
          onCompareRoles={() => setCompareOpen(true)}
          onOpenPermissions={name => setPermsOpen(name)}
          onSave={m => {
            patchSettings(p => ({ ...p, members: [...p.members, m] }))
            onToast({ title: `${m.name} added to team`, detail: `${m.role} · ${m.phone}` })
            setAddOpen(false)
          }}
        />
      )}

      {editing && (
        <AddMemberModal
          member={editing}
          onClose={() => setEditing(null)}
          onCompareRoles={() => setCompareOpen(true)}
          onOpenPermissions={name => setPermsOpen(name)}
          onRemove={editing.role === 'Owner' && members.filter(m => m.role === 'Owner').length === 1 ? undefined : () => setRemoving(editing)}
          onSave={m => {
            patchSettings(p => ({ ...p, members: p.members.map(x => (x.id === m.id ? m : x)) }))
            setExpandedRole(m.role) // a new role moves them to its list
            onToast({ title: `${m.name} saved`, detail: `${m.role} · ${m.phone}` })
            setEditing(null)
          }}
        />
      )}

      {removing && <RemoveMember m={removing} onClose={() => setRemoving(null)} onRemove={() => {
        patchSettings(p => ({ ...p, members: p.members.filter(x => x.id !== removing.id) }))
        setEditing(null)
        onToast({ title: `${removing.name} removed`, detail: removing.role })
      }} />}

      {compareOpen && <CompareRolesModal onClose={() => setCompareOpen(false)} />}

      {permsOpen && (
        <ManagerPermissionsModal
          memberName={permsOpen}
          onClose={() => setPermsOpen(null)}
          onSaved={count => {
            onToast({ title: 'Manager permissions updated', detail: `${count} of 19 enabled for ${permsOpen}` })
            setPermsOpen(null)
          }}
        />
      )}
    </div>
  )
}

function CompareRolesModal({ onClose }: { onClose: () => void }) {
  const Y = true, N = false // Admin, Manager, Employee, Delivery: the same table as the phone app (A2)
  const matrix: [string, boolean[]][] = [
    ['Billing & orders', [Y, Y, N, N]],
    ['Collect at counter', [Y, Y, N, N]],
    ['Products & prices', [Y, Y, N, N]],
    ['Deliver orders', [Y, Y, N, Y]],
    ['Create offers', [Y, N, N, N]],
    ['All sales reports', [Y, N, N, N]],
    ['Add or remove members', [Y, N, N, N]],
  ]

  return (
    <StagePortal>
      <ModalShell width={540} zClass="z-[60]" title="What each role can do" subtitle="You can change a member’s role anytime" onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<Button keys="Esc" onClick={onClose}>Got it</Button>} />}>
        <div className="flex flex-col w-full">
          <div className="flex items-center gap-[8px] py-[8px]">
            <span className="flex-1" />
            {['Admin', 'Manager', 'Employee', 'Delivery'].map(r => <span key={r} className="w-[72px] text-center font-medium text-caption-plus text-muted">{r}</span>)}
          </div>
          {matrix.map(([label, can]) => (
            <div key={label}>
              <DottedLine />
              <div className="flex items-center gap-[8px] py-[8px]">
                <p className="flex-1 text-body-small-plus text-ink">{label}</p>
                {can.map((ok, i) => <Cell key={i} ok={ok} />)}
              </div>
            </div>
          ))}
          <DottedLine />
          <div className="flex items-center gap-[8px] pt-[8px]">
            <img alt="" src={A.locked} className="size-[16px]" />
            <p className="flex-1 text-body-small-plus text-ink">Online Pay &amp; Razorpay</p>
            <div className="bg-brand/10 flex items-center gap-[4px] px-[8px] py-[4px] rounded-[46px]">
              <img alt="" src={A.ownerBadgeIcon} className="size-[14px]" />
              <span className="font-medium text-body-small text-brand">Owner only</span>
            </div>
          </div>
        </div>
      </ModalShell>
    </StagePortal>
  )
}

function Cell({ ok }: { ok: boolean }) {
  return (
    <div className="w-[72px] h-[20px] flex items-center justify-center">
      {ok ? <img alt="Yes" src={A.checkGreen} className="size-[18px]" /> : <span className="text-body-medium text-neutral-330">—</span>}
    </div>
  )
}

/* ---------------- 16d · Modal · Manager permissions ---------------- */
const PERM_GROUPS_LEFT: {
  title: string
  rows: { key: ManagerPermissionKey; title: string; desc: string }[]
}[] = [
  {
    title: 'Billing & counter sales',
    rows: [
      { key: 'editBills', title: 'Edit bills', desc: 'Change items or quantities on a saved bill' },
      { key: 'cancelBills', title: 'Cancel bills', desc: 'Void a bill and put stock back' },
      { key: 'processReturns', title: 'Process returns & refunds', desc: 'Take items back and refund the customer' },
      { key: 'giveDiscounts', title: 'Give discounts at billing', desc: 'Apply a discount while making a bill' },
    ],
  },
  {
    title: 'Delivery',
    rows: [
      { key: 'assignDelivery', title: 'Assign delivery partners', desc: 'Pick who delivers each order' },
      { key: 'deliveryChargesAreas', title: 'Delivery charges & areas', desc: 'Change fees, distance and delivery slots' },
    ],
  },
]

const PERM_GROUPS_RIGHT: {
  title: string
  rows: { key: ManagerPermissionKey; title: string; desc: string }[]
}[] = [
  {
    title: 'BUY online orders',
    rows: [
      { key: 'acceptRejectOrders', title: 'Accept or reject orders', desc: 'Respond to new orders from the BUY app' },
      { key: 'updateOrderStatus', title: 'Update order status', desc: 'Mark orders packed, ready or picked up' },
      { key: 'cancelOnlineOrders', title: 'Cancel online orders', desc: 'Cancel an order and tell the customer' },
    ],
  },
  {
    title: 'Offers & customers',
    rows: [
      { key: 'createEditOffers', title: 'Create & edit offers', desc: 'Coupons, discounts and free items' },
      { key: 'seeCustomerPhones', title: 'See customer phone numbers', desc: 'Show full numbers in orders and customers' },
    ],
  },
  {
    title: 'Team',
    rows: [{ key: 'addTeamMembers', title: 'Add team members', desc: 'Invite employees and delivery partners' }],
  },
  {
    title: 'Products & stock',
    rows: [
      { key: 'addEditProducts', title: 'Add & edit products', desc: 'Names, photos, variants and categories' },
      { key: 'changePrices', title: 'Change prices', desc: 'Edit selling price and MRP' },
      { key: 'adjustStock', title: 'Adjust stock', desc: 'Add stock, batches and damage entries' },
      { key: 'featureOnBuy', title: 'Feature products on BUY', desc: 'Choose what shows first in your online store' },
    ],
  },
  {
    title: 'Reports & expenses',
    rows: [
      { key: 'viewSalesReports', title: 'View sales reports', desc: 'Sales, orders and product reports' },
      { key: 'viewProfit', title: 'View profit', desc: 'Profit and margins in reports' },
      { key: 'addExpenses', title: 'Add expenses', desc: 'Record store expenses by category' },
    ],
  },
]

function ManagerPermissionsModal({
  memberName,
  onClose,
  onSaved,
}: {
  memberName: string
  onClose: () => void
  onSaved: (count: number) => void
}) {
  const store = useActiveStore()
  const { managerPerms } = useSettingsState()
  const [draft, setDraft] = useState<ManagerPermissions>({ ...managerPerms })

  const toggle = (k: ManagerPermissionKey) => setDraft(d => ({ ...d, [k]: !d[k] }))

  const save = () => {
    patchSettings(p => ({ ...p, managerPerms: draft }))
    onSaved(Object.values(draft).filter(Boolean).length)
  }

  useKeys({ 'Ctrl+Enter': e => { e.preventDefault(); save() } })

  return (
    <StagePortal>
      <ModalShell fits width={1120} zClass="z-[60]" title="Manager permissions" onClose={onClose}
        subtitle={`${memberName} · choose what they can do in ${store.name}`}
        footer={<PopupFooter hints={[]} actions={<>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button keys="Ctrl Enter" onClick={save}>Save</Button>
        </>} />}>
        <div className="flex min-h-0 flex-1 flex-col gap-[16px]">
        <div className="grid min-h-0 grid-cols-3 gap-[24px] overflow-y-auto slim-scrollbar edge-bar">
          <div className="flex flex-col gap-[16px]">
            {PERM_GROUPS_LEFT.map(g => (
              <PermGroupCard key={g.title} group={g} draft={draft} onToggle={toggle} />
            ))}
          </div>
          <div className="flex flex-col gap-[16px]">
            {PERM_GROUPS_RIGHT.slice(0, 3).map(g => (
              <PermGroupCard key={g.title} group={g} draft={draft} onToggle={toggle} />
            ))}
          </div>
          <div className="flex flex-col gap-[16px]">
            {PERM_GROUPS_RIGHT.slice(3).map(g => (
              <PermGroupCard key={g.title} group={g} draft={draft} onToggle={toggle} />
            ))}
          </div>
        </div>

        <div className="bg-surface border border-subtle rounded-[15px] px-[12px] py-[10px] flex items-center gap-[8px] shrink-0">
          <img alt="" src={A.infoGray} className="size-[18px] shrink-0" />
          <p className="text-body-small text-neutral-630 tracking-[-0.3px]">
            Payouts, bank details, Online Pay (Razorpay) and your Sell plan always stay with you (Owner).
          </p>
        </div>
        </div>
      </ModalShell>
    </StagePortal>
  )
}

function PermGroupCard({
  group,
  draft,
  onToggle,
}: {
  group: { title: string; rows: { key: ManagerPermissionKey; title: string; desc: string }[] }
  draft: ManagerPermissions
  onToggle: (k: ManagerPermissionKey) => void
}) {
  return (
    <div className="flex flex-col gap-[8px]">
      <p className="font-medium text-body-medium text-tertiary">{group.title}</p>
      <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
        {group.rows.map((r, i) => (
          <div key={r.key}>
            {i > 0 && <DottedLine />}
            <div className="flex items-center gap-[12px] py-[10px]">
              <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                <p className="font-medium text-body-medium-plus text-ink">{r.title}</p>
                <p className="text-body-small text-muted">{r.desc}</p>
              </div>
              <Toggle on={draft[r.key]} onChange={() => onToggle(r.key)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
