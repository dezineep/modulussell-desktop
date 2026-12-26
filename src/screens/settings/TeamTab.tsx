// 16 · Team (3160:31941); Add member lives in AddMemberModal.tsx (also used to add a delivery partner),
// 16b · Compare roles (3426:59187), 16d · Manager permissions (3650:73699).
import { useEffect, useState } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Avatar from '../../components/ui/Avatar'
import ModalShell from '../../components/ui/ModalShell'
import PersonList, { PersonRow } from '../../components/ui/PersonList'
import { DeleteIconButton } from '../../components/ui/IconButton'
import { useKeys } from '../newbill/parts'
import Expand from '../../components/ui/Expand'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import CloseButton from '../../components/ui/CloseButton'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import AddMemberModal from './AddMemberModal'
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
  roleOwner: '/figma/st-9d8bcedc6c9cff3e.svg',
  roleManager: '/figma/st-325f00c9f1a679f4.svg',
  roleEmployee: '/figma/st-e141978bf7a8eca7.svg',
  roleDelivery: '/figma/st-1570311aee3aeed1.svg',
  roleManagerActive: '/figma/st-e56f6b787c738647.svg',
  roleEmployeeInactive: '/figma/st-5154d5a865cf1153.svg',
  infoGray: '/figma/st-7d93035ad4e68dd1.svg',
  permIcon: '/figma/st-b95614fee9c99c84.svg',
  checkGreen: '/figma/st-dfb05a0ce71204b5.svg',
  locked: '/figma/st-5976cfdd3f6cf754.svg',
  ownerBadgeIcon: '/figma/st-ea30d8acad723f8b.svg',
}

type RoleRowSpec = {
  role: TeamRole
  heading: string
  subtitle: (count: number) => string
}

const ROLE_ROWS: RoleRowSpec[] = [
  { role: 'Owner', heading: 'Owners', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · full access to store, team and settings` },
  { role: 'Manager', heading: 'Managers', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · can bill, edit products and see reports` },
  { role: 'Employee', heading: 'Employees', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · can bill at the counter` },
  {
    role: 'Delivery Partner',
    heading: 'Delivery partners',
    subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · deliver BUY orders`,
  },
]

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
  const [removing, setRemoving] = useState<TeamMember | null>(null)

  const staffCount = members.filter(m => m.role !== 'Delivery Partner').length
  const deliveryCount = members.filter(m => m.role === 'Delivery Partner').length

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center gap-[12px] w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-heading-h2 text-ink leading-[normal]">Team</h2>
          <p className="font-normal text-body-small text-placeholder leading-[normal]">
            {members.length} {members.length === 1 ? 'member' : 'members'} · {staffCount} staff &amp; {deliveryCount} delivery partners
          </p>
        </div>
        <Button icon={A.addMember} size="md" onClick={() => setAddOpen(true)} className="w-[180px]">
          Add member
        </Button>
      </div>

      {/* Role Summary Table */}
      <div className="flex flex-col w-full">
        <div className="flex items-center gap-[12px] py-[12px] w-full border-b border-default">
          <p className="w-[220px] shrink-0 font-medium text-body-small text-placeholder">Role</p>
          <p className="flex-1 min-w-0 font-medium text-body-small text-placeholder">Access</p>
          <p className="w-[180px] shrink-0 text-right font-medium text-body-small text-placeholder">People</p>
          <div className="w-[20px] shrink-0" />
        </div>

        {ROLE_ROWS.map((spec, idx) => {
          const list = members.filter(m => m.role === spec.role)
          const visibleAvatars = list.slice(0, 3)
          const extraCount = Math.max(0, list.length - 3)
          const open = expandedRole === spec.role

          return (
            <div key={spec.role} className={idx > 0 ? 'border-t border-default' : ''}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setExpandedRole(open ? null : spec.role)}
                className="flex items-center gap-[12px] py-[16px] w-full text-left hover:bg-neutral-30 -mx-[6px] px-[6px] rounded-[12px] transition-colors cursor-pointer"
              >
                <div className="w-[220px] shrink-0 flex items-center gap-[6px]">
                  <span className="font-medium text-body-large text-default">{spec.heading}</span>
                  <span className="bg-neutral-460/10 text-neutral-460 font-medium text-caption px-[8px] py-[2px] rounded-[10px]">
                    {list.length}
                  </span>
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
                  <p className="font-normal text-body-small text-muted">{spec.subtitle(list.length)}</p>
                </div>
                <div className="w-[180px] shrink-0 flex items-center justify-end">
                  <div className="flex items-center">
                    {visibleAvatars.map((m, i) => (
                      <Avatar key={m.id} name={m.name} className={`border-[2px] border-surface ${i < visibleAvatars.length - 1 || extraCount > 0 ? '-mr-[8px]' : ''}`} />
                    ))}
                    {extraCount > 0 && (
                      <Avatar name={`${extraCount} more`} className="border-[2px] border-surface">+{extraCount}</Avatar>
                    )}
                  </div>
                </div>
                <img
                  alt=""
                  src={A.chevron}
                  className={`size-[20px] shrink-0 transition-transform duration-300 ${open ? 'rotate-90' : ''}`}
                />
              </button>

              <Expand open={open}>
                <div className="mb-[16px] flex flex-col rounded-[16px] border border-default bg-surface px-[16px] py-[8px]">
                  <PersonList items={list} id={m => m.id} row={m => (
                    <PersonRow name={m.name} sub={`${m.phone} · Joined ${m.joined}`} right={<>
                      {m.role === 'Manager' && <Button size="md" variant="secondary" onClick={() => setPermsOpen(m.name)}>Permissions</Button>}
                      {m.role !== 'Owner' && <DeleteIconButton label={`Remove ${m.name}`} onClick={() => setRemoving(m)} />}
                    </>} />
                  )} />
                </div>
              </Expand>
            </div>
          )
        })}
      </div>

      {removing && <RemoveMember m={removing} onClose={() => setRemoving(null)} onRemove={() => {
        patchSettings(p => ({ ...p, members: p.members.filter(x => x.id !== removing.id) }))
        onToast({ title: `${removing.name} removed`, detail: removing.role })
      }} />}

      {addOpen && (
        <AddMemberModal
          onClose={() => setAddOpen(false)}
          onCompareRoles={() => setCompareOpen(true)}
          onOpenPermissions={name => setPermsOpen(name)}
          onAdded={m => {
            patchSettings(p => ({ ...p, members: [...p.members, m] }))
            onToast({ title: `${m.name} added to team`, detail: `${m.role} · ${m.phone}` })
            setAddOpen(false)
          }}
        />
      )}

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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const matrix = [
    { label: 'Billing & orders', mgr: true, emp: true, del: false },
    { label: 'Collect at counter', mgr: true, emp: true, del: false },
    { label: 'Products, prices & offers', mgr: true, emp: false, del: false },
    { label: 'Sales reports', mgr: true, emp: false, del: false },
    { label: 'Add or remove members', mgr: true, emp: false, del: false },
    { label: 'Deliver orders', mgr: false, emp: false, del: true },
  ]

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[540px] bg-surface rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
        <div className="flex items-center gap-[8px]">
          <div className="flex flex-1 flex-col gap-[4px]">
            <h3 className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">What each role can do</h3>
            <p className="text-body-small text-tertiary tracking-[-0.24px]">You can change a member’s role anytime</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex flex-col w-full">
          <div className="flex items-center py-[11px] border-b border-default">
            <span className="flex-1" />
            <span className="w-[62px] text-center font-medium text-caption-plus text-muted">Manager</span>
            <span className="w-[62px] text-center font-medium text-caption-plus text-muted">Employee</span>
            <span className="w-[62px] text-center font-medium text-caption-plus text-muted">Delivery</span>
          </div>
          {matrix.map(r => (
            <div key={r.label} className="flex items-center py-[11px] border-b border-default">
              <p className="flex-1 text-body-small-plus text-ink">{r.label}</p>
              <Cell ok={r.mgr} />
              <Cell ok={r.emp} />
              <Cell ok={r.del} />
            </div>
          ))}
          <div className="flex items-center gap-[8px] py-[11px]">
            <img alt="" src={A.locked} className="size-[16px]" />
            <p className="flex-1 text-body-small-plus text-ink">Online Pay &amp; Razorpay</p>
            <div className="bg-brand/10 flex items-center gap-[4px] px-[8px] py-[4px] rounded-[46px]">
              <img alt="" src={A.ownerBadgeIcon} className="size-[14px]" />
              <span className="font-medium text-body-small text-brand">Owner only</span>
            </div>
          </div>
        </div>

        <PopupFooter
          hints={[{ k: 'Esc', label: 'Close' }]}
          actions={<Button onClick={onClose}>Got it</Button>}
        />
        </div>
      </FrameBox>
    </StagePortal>
  )
}

function Cell({ ok }: { ok: boolean }) {
  return (
    <div className="w-[62px] h-[20px] flex items-center justify-center">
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') save()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[1120px] max-h-[calc(100%-40px)] bg-surface rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
        <div className="flex items-center gap-[8px] shrink-0">
          <div className="flex flex-1 flex-col gap-[4px]">
            <h3 className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Manager permissions</h3>
            <p className="text-body-small text-tertiary tracking-[-0.24px]">
              {memberName} · choose what they can do in {store.name}
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="grid grid-cols-3 gap-[20px] overflow-y-auto slim-scrollbar edge-bar">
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

        <PopupFooter
          hints={[
            { k: 'Esc', label: 'Cancel' },
            { k: 'Ctrl', icon: '/figma/st-8d331351c0189357.svg', label: 'Save' },
          ]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" onClick={save}>
                Save
              </Button>
            </>
          }
        />
        </div>
      </FrameBox>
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
