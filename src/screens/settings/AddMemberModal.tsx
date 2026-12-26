// Add member and Edit member (Figma 16a / 16c · 3426:58293, 3650:73232). One sheet for every person in the shop:
// Team → Add member or a person's card, and Assign delivery partner → Add partner (opens with Delivery Partner picked).
import { useRef, useState } from 'react'
import { StagePortal } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import { digitsOf, prettyPhone } from '../../data/phone'
import { TODAY } from '../../data/today'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import LabeledField from '../../components/ui/LabeledField'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import { useKeys } from '../newbill/parts'
import { ROLES } from './roles'
import { useSettingsState, type TeamMember, type TeamRole } from './settingsState'

const A = {
  chevron: '/figma/st-8d46db565dbc9104.svg',
  infoGray: '/figma/st-7d93035ad4e68dd1.svg',
  permIcon: '/figma/st-b95614fee9c99c84.svg',
}

export default function AddMemberModal({
  onClose,
  onCompareRoles,
  onOpenPermissions,
  onSave,
  onRemove,
  member,
  initialRole = member?.role ?? 'Employee',
  initialName = member?.name ?? '',
  initialPhone = member?.phone ?? '',
  submitLabel = member ? 'Save' : 'Add member',
}: {
  onClose: () => void
  /** Team only: the Compare roles link and Manager permissions row */
  onCompareRoles?: () => void
  onOpenPermissions?: (name: string) => void
  onSave: (m: TeamMember) => void
  /** edits this person instead of adding one */
  member?: TeamMember
  /** asks first, then removes; not given for the last owner */
  onRemove?: () => void
  /** e.g. 'Delivery Partner' when opened from Assign delivery partner */
  initialRole?: TeamRole
  initialName?: string
  initialPhone?: string
  submitLabel?: string
}) {
  const store = useActiveStore()
  const { members, managerPerms } = useSettingsState()
  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState(digitsOf(initialPhone))
  const [title, setTitle] = useState(member?.title ?? '')
  const [role, setRole] = useState<TeamRole>(initialRole)
  const body = useRef<HTMLDivElement>(null)

  const enabledPermsCount = Object.values(managerPerms).filter(Boolean).length
  const taken = members.find(m => m.id !== member?.id && digitsOf(m.phone) === phone)
  const lastOwner = member?.role === 'Owner' && members.filter(m => m.role === 'Owner').length === 1
  const next: TeamMember = {
    id: member?.id ?? `m-${Date.now()}`,
    name: name.trim(),
    phone: prettyPhone(phone),
    role,
    title: title.trim() || undefined,
    joined: member?.joined ?? TODAY.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    active: member?.active ?? true,
  }
  const changed = !member || (['name', 'phone', 'role', 'title'] as const).some(k => next[k] !== member[k])
  const canSave = next.name.length >= 2 && /^[6-9]\d{9}$/.test(phone) && !taken && changed

  /** Compare roles, permissions or Remove may be open over this sheet; the keys are theirs then */
  const onTop = () => !![...document.querySelectorAll('[role="dialog"]')].pop()?.contains(body.current)
  const submit = () => { if (canSave) onSave(next) }
  useKeys({
    'Ctrl+Enter': e => { if (onTop()) { e.preventDefault(); submit() } },
    'Alt+r': e => { if (onRemove && onTop()) { e.preventDefault(); onRemove() } },
  })

  return (
    <StagePortal>
      <ModalShell width={880} title={member ? 'Edit member' : 'Add member'} onClose={onClose}
        subtitle={member ? `Joined ${member.joined}` : `${store.name} · ${members.length} members`}
        footer={<PopupFooter hints={[]}
          left={onRemove && <Button variant="stop" keys="Alt R" onClick={onRemove}>Remove</Button>}
          actions={<>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button disabled={!canSave} keys="Ctrl Enter" onClick={submit}>{submitLabel}</Button>
          </>} />}>
        <div ref={body} className="flex w-full flex-col gap-[16px]">
          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(224px,1fr))] items-start gap-[16px]">
            <LabeledField label="Full name">
              <TextField value={name} onChange={setName} placeholder="e.g. Priya Sharma" inputProps={{ autoFocus: true }} />
            </LabeledField>
            <LabeledField label="Mobile number" helperTone={taken ? 'error' : 'muted'}
              helper={taken ? `Already saved as ${taken.name}` : 'They’ll log in to SELL with this number'}>
              <TextField value={phone} onChange={v => setPhone(digitsOf(v).replace(/^0/, '').slice(0, 10))} prefix="+91" placeholder="98450 12345" inputProps={{ inputMode: 'tel' }} />
            </LabeledField>
            <LabeledField label="Title">
              <TextField value={title} onChange={setTitle} placeholder="e.g. Assistant Manager" />
            </LabeledField>
          </div>

          <div className="flex w-full flex-col gap-[8px]">
            <div className="flex items-center justify-between">
              <p className="text-body-large font-medium leading-[1.2] tracking-[-0.32px] text-ink">Role</p>
              {onCompareRoles && <button
                type="button"
                onClick={onCompareRoles}
                className="font-medium text-body-small-plus leading-[1.2] text-brand tracking-[-0.39px] border-b border-brand cursor-pointer"
              >
                Compare roles
              </button>}
            </div>
            <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(144px,1fr))] gap-[8px]">
              {ROLES.map(r => {
                const on = role === r.role
                return (
                  <button key={r.role} type="button" aria-pressed={on} disabled={lastOwner && !on} onClick={() => setRole(r.role)}
                    className={`flex cursor-pointer flex-col items-start gap-[8px] rounded-[16px] border p-[16px] text-left transition-colors disabled:cursor-default disabled:opacity-50 ${on ? 'border-brand bg-brand-tint' : 'border-default bg-surface enabled:hover:border-brand'}`}>
                    <img alt="" src={on ? r.iconOn : r.icon} className="size-[20px]" />
                    <span className="flex flex-col gap-[4px] leading-[1.2]">
                      <span className={`text-body-medium font-medium ${on ? 'text-brand' : 'text-secondary'}`}>{r.role}</span>
                      <span className="text-body-small text-muted">{r.can}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* one slot, one height: the sheet keeps its size when the role changes */}
          {role === 'Manager' && onOpenPermissions ? (
            <button type="button" onClick={() => onOpenPermissions(name.trim() || 'New member')}
              className="flex min-h-[64px] w-full cursor-pointer items-center gap-[8px] rounded-[16px] border border-default bg-surface px-[16px] py-[8px] text-left transition-colors hover:border-brand">
              <img alt="" src={A.permIcon} className="size-[24px] shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.2]">
                <span className="text-body-medium font-medium text-ink">Customise permissions</span>
                <span className="text-body-small text-muted">{enabledPermsCount} of 19 on · bills, online orders, stock and more</span>
              </span>
              <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
            </button>
          ) : (
            <div className="flex min-h-[64px] w-full items-center gap-[8px] rounded-[16px] border border-default px-[16px] py-[8px]">
              <img alt="" src={A.infoGray} className="size-[20px] shrink-0" />
              <p className="text-body-small leading-[1.4] text-muted">
                {lastOwner ? 'A shop needs at least one owner, so this role can’t be changed.' : 'Only you (Owner) can see payouts, bank details and Online Pay settings.'}
              </p>
            </div>
          )}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
