// 16 · Team (3160:31941), 16a/16c · Add member (3426:58293, 3650:73232),
// 16b · Compare roles (3426:59187), 16d · Manager permissions (3650:73699).
import { useEffect, useState } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { TextField } from '../../components/ui/Field'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import Toggle from '../../components/ui/Toggle'
import {
  computeInitials,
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
  extra?: string
}

const ROLE_ROWS: RoleRowSpec[] = [
  { role: 'Owner', heading: 'Owners', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · full access to store, team and settings` },
  { role: 'Manager', heading: 'Managers', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · can bill, edit products and see reports` },
  { role: 'Employee', heading: 'Employees', subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · can bill at the counter` },
  {
    role: 'Delivery Partner',
    heading: 'Delivery partners',
    subtitle: c => `${c} ${c === 1 ? 'person' : 'people'} · deliver BUY orders`,
    extra: '₹9,360 COD to collect',
  },
]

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

  const staffCount = members.filter(m => m.role !== 'Delivery Partner').length
  const deliveryCount = members.filter(m => m.role === 'Delivery Partner').length

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center gap-[12px] w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-[20px] text-black leading-[normal]">Team</h2>
          <p className="font-normal text-[12px] text-[#8b8b8b] leading-[normal]">
            {members.length} members · {staffCount} staff &amp; {deliveryCount} delivery partners
          </p>
        </div>
        <Button icon={A.addMember} size="md" onClick={() => setAddOpen(true)} className="w-[180px]">
          Add member
        </Button>
      </div>

      {/* Role Summary Table */}
      <div className="flex flex-col w-full">
        <div className="flex items-center gap-[12px] py-[12px] w-full border-b border-[#e4e4e4]">
          <p className="w-[220px] shrink-0 font-medium text-[12px] text-[#8b8b8b]">Role</p>
          <p className="flex-1 min-w-0 font-medium text-[12px] text-[#8b8b8b]">Access</p>
          <p className="w-[180px] shrink-0 text-right font-medium text-[12px] text-[#8b8b8b]">People</p>
          <div className="w-[20px] shrink-0" />
        </div>

        {ROLE_ROWS.map((spec, idx) => {
          const list = members.filter(m => m.role === spec.role)
          const visibleAvatars = list.slice(0, 3)
          const extraCount = Math.max(0, list.length - 3)
          const open = expandedRole === spec.role

          return (
            <div key={spec.role} className={idx > 0 ? 'border-t border-[#e4e4e4]' : ''}>
              <button
                type="button"
                onClick={() => setExpandedRole(open ? null : spec.role)}
                className="flex items-center gap-[12px] py-[16px] w-full text-left hover:bg-[#fafafe] -mx-[6px] px-[6px] rounded-[12px] transition-colors cursor-pointer"
              >
                <div className="w-[220px] shrink-0 flex items-center gap-[6px]">
                  <span className="font-medium text-[16px] text-[#2c2c2c]">{spec.heading}</span>
                  <span className="bg-[#9696961a] text-[#969696] font-medium text-[10px] px-[8px] py-[2px] rounded-[10px]">
                    {list.length}
                  </span>
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
                  <p className="font-normal text-[12px] text-[#8a8989]">{spec.subtitle(list.length)}</p>
                  {spec.extra && <p className="font-medium text-[12px] text-[#c27c00]">{spec.extra}</p>}
                </div>
                <div className="w-[180px] shrink-0 flex items-center justify-end">
                  <div className="flex items-center">
                    {visibleAvatars.map((m, i) => (
                      <div
                        key={m.id}
                        title={m.name}
                        className={`bg-[#e9e8f2] border-[2.5px] border-white rounded-[17px] size-[34px] flex items-center justify-center ${
                          i < visibleAvatars.length - 1 || extraCount > 0 ? '-mr-[6px]' : ''
                        }`}
                      >
                        <span className="font-medium text-[12px] text-[#211b7e]">{computeInitials(m.name)}</span>
                      </div>
                    ))}
                    {extraCount > 0 && (
                      <div className="bg-[#ebeaf6] border-[2.5px] border-white rounded-[17px] size-[34px] flex items-center justify-center">
                        <span className="font-medium text-[12px] text-[#211b7e]">+{extraCount}</span>
                      </div>
                    )}
                  </div>
                </div>
                <img
                  alt=""
                  src={A.chevron}
                  className={`size-[20px] shrink-0 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
                />
              </button>

              {open && (
                <div className="bg-[#fafafe] border border-[#ecebf6] rounded-[12px] px-[16px] py-[8px] mb-[12px] flex flex-col divide-y divide-[#ecebf6]">
                  {list.map(member => (
                    <div key={member.id} className="flex items-center justify-between gap-[12px] py-[10px]">
                      <div className="flex items-center gap-[10px] min-w-0">
                        <div className="bg-[#e9e8f2] rounded-full size-[34px] flex items-center justify-center shrink-0">
                          <span className="font-medium text-[12px] text-[#211b7e]">{computeInitials(member.name)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[14px] text-black truncate">{member.name}</p>
                          <p className="text-[12px] text-[#8a8989]">
                            {member.phone} · Joined {member.joined}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-[8px] shrink-0">
                        {member.role === 'Manager' && (
                          <button
                            type="button"
                            onClick={() => setPermsOpen(member.name)}
                            className="text-[12px] font-medium text-[#261f8e] bg-white border border-[#261f8e]/25 rounded-[999px] px-[12px] py-[5px] hover:bg-[#efeefc] cursor-pointer"
                          >
                            Permissions
                          </button>
                        )}
                        {member.role !== 'Owner' && (
                          <button
                            type="button"
                            onClick={() => {
                              patchSettings(p => ({ ...p, members: p.members.filter(x => x.id !== member.id) }))
                              onToast({ title: `${member.name} removed`, detail: member.role })
                            }}
                            className="text-[12px] font-medium text-[#d92d20] hover:underline px-[6px] cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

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

/* ---------------- 16a / 16c · Add member modal ---------------- */
function AddMemberModal({
  onClose,
  onCompareRoles,
  onOpenPermissions,
  onAdded,
}: {
  onClose: () => void
  onCompareRoles: () => void
  onOpenPermissions: (name: string) => void
  onAdded: (m: TeamMember) => void
}) {
  const store = useActiveStore()
  const { members, managerPerms } = useSettingsState()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('+91 ')
  const [title, setTitle] = useState('')
  const [role, setRole] = useState<TeamRole>('Employee')

  const enabledPermsCount = Object.values(managerPerms).filter(Boolean).length
  const canAdd = name.trim().length >= 2 && phone.replace(/\D/g, '').length >= 10

  const submit = () => {
    if (!canAdd) return
    onAdded({
      id: `m-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      role,
      joined: 'Today',
      active: true,
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const roles: {
    id: TeamRole
    desc: string
    icon: string
  }[] = [
    { id: 'Owner', desc: 'Can manage and view everything. Full access over the shop', icon: A.roleOwner },
    { id: 'Manager', desc: 'Can manage users and products in the store', icon: role === 'Manager' ? A.roleManagerActive : A.roleManager },
    { id: 'Employee', desc: 'Can bill and collect at the counter', icon: role === 'Employee' ? A.roleEmployee : A.roleEmployeeInactive },
    { id: 'Delivery Partner', desc: 'Delivers BUY orders and collects COD', icon: A.roleDelivery },
  ]

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[980px] bg-white rounded-[28px] p-[28px] flex flex-col gap-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-center gap-[12px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <h2 className="font-medium text-[20px] text-black tracking-[-0.4px] leading-[1.1]">Add member</h2>
            <p className="font-normal text-[12px] text-[#777] tracking-[-0.24px] leading-[1.1]">
              {store.name} · {members.length} members
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex gap-[24px] items-start w-full">
          <div className="flex flex-col gap-[16px] w-[380px] shrink-0">
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px]">Full name</label>
              <TextField value={name} onChange={setName} placeholder="e.g. Priya Sharma" />
            </div>
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px]">Mobile number</label>
              <TextField value={phone} onChange={setPhone} placeholder="+91 98450 12345" />
              <p className="text-[12px] text-[#8a8989] tracking-[-0.24px]">They’ll log in to SELL with this number</p>
            </div>
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px]">Title</label>
              <TextField value={title} onChange={setTitle} placeholder="Enter title..( e.g. Assistant Manager )" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-[20px] min-w-0">
            <div className="flex flex-col gap-[8px] w-full">
              <div className="flex items-center justify-between">
                <p className="font-medium text-[16px] text-black tracking-[-0.32px]">Role</p>
                <button
                  type="button"
                  onClick={onCompareRoles}
                  className="font-medium text-[13px] text-[#261f8e] tracking-[-0.39px] border-b border-[#261f8e] cursor-pointer"
                >
                  Compare roles
                </button>
              </div>
              <div className="grid grid-cols-4 gap-[8px] w-full">
                {roles.map(r => {
                  const selected = role === r.id
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id)}
                      className={`bg-white border rounded-[15px] p-[10px] flex flex-col gap-[8px] items-start text-left cursor-pointer transition-colors ${
                        selected ? 'border-[#261f8e] bg-[#fafaff]' : 'border-[#ededed] hover:border-[#c4c4c4]'
                      }`}
                    >
                      <img alt="" src={r.icon} className="size-[20px]" />
                      <div className="flex flex-col gap-[3px]">
                        <p className={`font-medium text-[14px] tracking-[-0.28px] ${selected ? 'text-[#261f8e]' : 'text-[#8b8b8b]'}`}>
                          {r.id}
                        </p>
                        <p className={`font-normal text-[10px] leading-[1.3] tracking-[-0.2px] ${selected ? 'text-[#636363]' : 'text-[#9a9a9a]'}`}>
                          {r.desc}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {role === 'Manager' && (
              <div className="flex flex-col gap-[8px] w-full">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-[16px] text-black tracking-[-0.32px]">Permissions</p>
                  <p className="text-[12px] text-[#8a8989]">Manager · you can change these</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPermissions(name.trim() || 'Priya Sharma')}
                  className="bg-white border border-[#e4e4e4] hover:border-[#261f8e]/40 rounded-[15px] px-[16px] py-[12px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors"
                >
                  <img alt="" src={A.permIcon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-[16px] text-black">Customise permissions</p>
                    <p className="text-[12px] text-[#8a8989]">
                      {enabledPermsCount} of 19 on · bills, online orders, stock and more
                    </p>
                  </div>
                  <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
                </button>
              </div>
            )}

            <div className="bg-white border border-[#ededed] rounded-[15px] px-[12px] py-[10px] flex items-center gap-[8px] w-full">
              <img alt="" src={A.infoGray} className="size-[18px] shrink-0" />
              <p className="text-[12px] text-[#727272] tracking-[-0.3px] leading-[1.4]">
                Only you (Owner) can see payouts, bank details and Online Pay settings.
              </p>
            </div>
          </div>
        </div>

        <PopupFooter
          hints={[
            { k: 'Esc', label: 'Cancel' },
            { k: 'Ctrl', icon: '/figma/st-8d331351c0189357.svg', label: 'Add member' },
          ]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" disabled={!canAdd} onClick={submit}>
                Add member
              </Button>
            </>
          }
        />
        </div>
      </FrameBox>
    </StagePortal>
  )
}

/* ---------------- 16b · Modal · Compare roles ---------------- */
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
        <div className="relative z-10 w-[540px] bg-white rounded-[28px] p-[28px] flex flex-col gap-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-center gap-[12px]">
          <div className="flex flex-1 flex-col gap-[4px]">
            <h3 className="font-medium text-[20px] text-black tracking-[-0.4px]">What each role can do</h3>
            <p className="text-[12px] text-[#777] tracking-[-0.24px]">You can change a member’s role anytime</p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex flex-col w-full">
          <div className="flex items-center py-[11px] border-b border-[#e4e4e4]">
            <span className="flex-1" />
            <span className="w-[62px] text-center font-medium text-[11px] text-[#8a8989]">Manager</span>
            <span className="w-[62px] text-center font-medium text-[11px] text-[#8a8989]">Employee</span>
            <span className="w-[62px] text-center font-medium text-[11px] text-[#8a8989]">Delivery</span>
          </div>
          {matrix.map(r => (
            <div key={r.label} className="flex items-center py-[11px] border-b border-[#e4e4e4]">
              <p className="flex-1 text-[13px] text-black">{r.label}</p>
              <Cell ok={r.mgr} />
              <Cell ok={r.emp} />
              <Cell ok={r.del} />
            </div>
          ))}
          <div className="flex items-center gap-[8px] py-[11px]">
            <img alt="" src={A.locked} className="size-[16px]" />
            <p className="flex-1 text-[13px] text-black">Online Pay &amp; Razorpay</p>
            <div className="bg-[#261f8e1a] flex items-center gap-[4px] px-[8px] py-[4px] rounded-[46px]">
              <img alt="" src={A.ownerBadgeIcon} className="size-[14px]" />
              <span className="font-medium text-[12px] text-[#261f8e]">Owner only</span>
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
      {ok ? <img alt="Yes" src={A.checkGreen} className="size-[18px]" /> : <span className="text-[14px] text-[#c4c4c4]">—</span>}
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
        <div className="relative z-10 w-[1120px] max-h-[90vh] bg-white rounded-[28px] p-[28px] flex flex-col gap-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-center gap-[12px] shrink-0">
          <div className="flex flex-1 flex-col gap-[4px]">
            <h3 className="font-medium text-[20px] text-black tracking-[-0.4px]">Manager permissions</h3>
            <p className="text-[12px] text-[#777] tracking-[-0.24px]">
              {memberName} · choose what they can do in {store.name}
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="grid grid-cols-3 gap-[20px] overflow-y-auto pr-[4px]">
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

        <div className="bg-white border border-[#ededed] rounded-[15px] px-[12px] py-[10px] flex items-center gap-[8px] shrink-0">
          <img alt="" src={A.infoGray} className="size-[18px] shrink-0" />
          <p className="text-[12px] text-[#727272] tracking-[-0.3px]">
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
      <p className="font-medium text-[14px] text-[#777]">{group.title}</p>
      <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
        {group.rows.map((r, i) => (
          <div key={r.key}>
            {i > 0 && <div className="h-px w-full bg-[#e4e4e4]/80" />}
            <div className="flex items-center gap-[12px] py-[10px]">
              <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                <p className="font-medium text-[15px] text-black">{r.title}</p>
                <p className="text-[12px] text-[#8a8989]">{r.desc}</p>
              </div>
              <Toggle on={draft[r.key]} onChange={() => onToggle(r.key)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
