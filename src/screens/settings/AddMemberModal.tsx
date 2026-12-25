// Add member (Figma 16a / 16c · 3426:58293, 3650:73232). One sheet for every new person in the shop:
// Team → Add member, and Assign delivery partner → Add partner (opens with Delivery Partner picked).
import { useEffect, useState } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { TextField } from '../../components/ui/Field'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import { useSettingsState, type TeamMember, type TeamRole } from './settingsState'

const A = {
  chevron: '/figma/st-8d46db565dbc9104.svg',
  roleOwner: '/figma/st-9d8bcedc6c9cff3e.svg',
  roleManager: '/figma/st-325f00c9f1a679f4.svg',
  roleEmployee: '/figma/st-e141978bf7a8eca7.svg',
  roleDelivery: '/figma/st-1570311aee3aeed1.svg',
  roleManagerActive: '/figma/st-e56f6b787c738647.svg',
  roleEmployeeInactive: '/figma/st-5154d5a865cf1153.svg',
  infoGray: '/figma/st-7d93035ad4e68dd1.svg',
  permIcon: '/figma/st-b95614fee9c99c84.svg',
}

export default function AddMemberModal({
  onClose,
  onCompareRoles,
  onOpenPermissions,
  onAdded,
  initialRole = 'Employee',
  initialName = '',
  initialPhone = '',
  submitLabel = 'Add member',
}: {
  onClose: () => void
  /** Team only: the Compare roles link and Manager permissions row */
  onCompareRoles?: () => void
  onOpenPermissions?: (name: string) => void
  onAdded: (m: TeamMember) => void
  /** e.g. 'Delivery Partner' when opened from Assign delivery partner */
  initialRole?: TeamRole
  initialName?: string
  initialPhone?: string
  submitLabel?: string
}) {
  const store = useActiveStore()
  const { members, managerPerms } = useSettingsState()
  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState(`+91 ${initialPhone}`.trimEnd() + ' ')
  const [title, setTitle] = useState('')
  const [role, setRole] = useState<TeamRole>(initialRole)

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
    { id: 'Delivery Partner', desc: 'Delivers BUY orders', icon: A.roleDelivery },
  ]

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[980px] bg-surface rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
        <div className="flex items-center gap-[8px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <h2 className="font-medium text-heading-h2 text-ink tracking-[-0.4px] leading-[1.1]">Add member</h2>
            <p className="font-normal text-body-small text-tertiary tracking-[-0.24px] leading-[1.1]">
              {store.name} · {members.length} members
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <div className="flex gap-[24px] items-start w-full">
          <div className="flex flex-col gap-[16px] w-[380px] shrink-0">
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-body-small text-secondary tracking-[-0.24px]">Full name</label>
              <TextField value={name} onChange={setName} placeholder="e.g. Priya Sharma" />
            </div>
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-body-small text-secondary tracking-[-0.24px]">Mobile number</label>
              <TextField value={phone} onChange={setPhone} placeholder="+91 98450 12345" />
              <p className="text-body-small text-muted tracking-[-0.24px]">They’ll log in to SELL with this number</p>
            </div>
            <div className="flex flex-col gap-[4px]">
              <label className="font-medium text-body-small text-secondary tracking-[-0.24px]">Title</label>
              <TextField value={title} onChange={setTitle} placeholder="Enter title..( e.g. Assistant Manager )" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-[20px] min-w-0">
            <div className="flex flex-col gap-[8px] w-full">
              <div className="flex items-center justify-between">
                <p className="font-medium text-body-large text-ink tracking-[-0.32px]">Role</p>
                {onCompareRoles && <button
                  type="button"
                  onClick={onCompareRoles}
                  className="font-medium text-body-small-plus text-brand tracking-[-0.39px] border-b border-brand cursor-pointer"
                >
                  Compare roles
                </button>}
              </div>
              <div className="grid grid-cols-4 gap-[8px] w-full">
                {roles.map(r => {
                  const selected = role === r.id
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id)}
                      className={`bg-surface border rounded-[15px] p-[10px] flex flex-col gap-[8px] items-start text-left cursor-pointer transition-colors ${
                        selected ? 'border-brand bg-neutral-20' : 'border-subtle hover:border-strong'
                      }`}
                    >
                      <img alt="" src={r.icon} className="size-[20px]" />
                      <div className="flex flex-col gap-[3px]">
                        <p className={`font-medium text-body-medium tracking-[-0.28px] ${selected ? 'text-brand' : 'text-placeholder'}`}>
                          {r.id}
                        </p>
                        <p className={`font-normal text-caption leading-[1.3] tracking-[-0.2px] ${selected ? 'text-secondary' : 'text-neutral-450'}`}>
                          {r.desc}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {role === 'Manager' && onOpenPermissions && (
              <div className="flex flex-col gap-[8px] w-full">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-body-large text-ink tracking-[-0.32px]">Permissions</p>
                  <p className="text-body-small text-muted">Manager · you can change these</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPermissions(name.trim() || 'Priya Sharma')}
                  className="bg-surface border border-default hover:border-brand/40 rounded-[15px] px-[16px] py-[12px] flex items-center gap-[12px] w-full text-left cursor-pointer transition-colors"
                >
                  <img alt="" src={A.permIcon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-body-large text-ink">Customise permissions</p>
                    <p className="text-body-small text-muted">
                      {enabledPermsCount} of 19 on · bills, online orders, stock and more
                    </p>
                  </div>
                  <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
                </button>
              </div>
            )}

            <div className="bg-surface border border-subtle rounded-[15px] px-[12px] py-[10px] flex items-center gap-[8px] w-full">
              <img alt="" src={A.infoGray} className="size-[18px] shrink-0" />
              <p className="text-body-small text-neutral-630 tracking-[-0.3px] leading-[1.4]">
                Only you (Owner) can see payouts, bank details and Online Pay settings.
              </p>
            </div>
          </div>
        </div>

        <PopupFooter
          hints={[]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" disabled={!canAdd} keys="Ctrl Enter" onClick={submit}>
                {submitLabel}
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
