// Contact details: a full page like Store address. Left = up to 5 phone numbers and the store email; right = where customers see them.
// The main number prints on bills; every number shows in the BUY store.
import { useUnsaved } from '../../components/ui/discardGuard'
import { useRef, useState } from 'react'
import { useActiveStore } from '../../data/activeStore'
import { MAX_PHONES, PHONE_ERROR, digitsOf, isLandline, isPhone, prettyPhone } from '../../data/phone'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { DeleteIconButton } from '../../components/ui/IconButton'
import LabeledField from '../../components/ui/LabeledField'
import { useKeys } from '../newbill/parts'
import SubHeader from './SubHeader'
import { patchSettings, useSettingsState } from './settingsState'

type Row = { key: number; number: string; use: string; main: boolean }

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

export default function ContactDetailsView({ onBack, onToast }: { onBack: () => void; onToast: (t: { title: string; detail?: string }) => void }) {
  const store = useActiveStore()
  const { storeDetails, address } = useSettingsState()
  const nextKey = useRef(1)
  const [rows, setRows] = useState<Row[]>(() => [
    { key: 0, number: digitsOf(storeDetails.contactPhone), use: storeDetails.contactUse ?? '', main: true },
    ...storeDetails.otherPhones.map(p => ({ key: nextKey.current++, number: digitsOf(p.number), use: p.use ?? '', main: false })),
  ])
  const [email, setEmail] = useState(storeDetails.contactEmail)
  const [checked, setChecked] = useState(false)
  useUnsaved([rows.map(r => [r.number, r.use, r.main]), email])

  const set = (key: number, p: Partial<Row>) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...p } : r)))
  const makeMain = (key: number) => setRows(rs => rs.map(r => ({ ...r, main: r.key === key })))
  const remove = (key: number) => setRows(rs => {
    const left = rs.filter(r => r.key !== key)
    return left.some(r => r.main) ? left : left.map((r, i) => ({ ...r, main: i === 0 }))
  })
  const canAdd = rows.length < MAX_PHONES
  const add = () => { if (canAdd) setRows(rs => [...rs, { key: nextKey.current++, number: '', use: '', main: false }]) }

  // an extra row left empty is simply not saved; the main one must have a number
  const errorOf = (r: Row) => {
    if (!r.number) return r.main ? 'Type the main phone number' : undefined
    if (!isPhone(r.number)) return PHONE_ERROR
    if (rows.find(x => x.number === r.number)?.key !== r.key) return 'This number is already added'
  }
  const mail = email.trim()
  const emailError = mail && !isEmail(mail) ? 'Check the email, e.g. store@example.com' : undefined
  const good = rows.filter(r => r.number && !errorOf(r))
  const main = good.find(r => r.main)

  const save = () => {
    if (rows.some(errorOf) || emailError || !main) return setChecked(true)
    const others = good.filter(r => !r.main).map(r => ({ number: prettyPhone(r.number), use: r.use.trim() || undefined }))
    patchSettings(p => ({ ...p, storeDetails: { ...p.storeDetails, contactPhone: prettyPhone(main.number), contactUse: main.use.trim() || undefined, otherPhones: others, contactEmail: mail } }))
    onToast({ title: 'Contact details saved', detail: `${prettyPhone(main.number)}${others.length ? ` and ${others.length} more` : ''}` })
    onBack()
  }
  useKeys({ 'Ctrl+s': e => { e.preventDefault(); save() }, 'Shift+Enter': e => { e.preventDefault(); add() } })

  const shopName = storeDetails.businessName || store.name
  const shown = [...good].sort((a, b) => Number(b.main) - Number(a.main))

  return (
    <div className="flex w-full flex-col items-start gap-[24px]">
      <SubHeader title="Contact details" subtitle="Shown on bills and your BUY store" onBack={onBack}
        action={<Button size="md" keys="Ctrl S" onClick={save}>Save contact</Button>} />

      <div className="flex w-full items-start gap-[24px]">
        <div className="flex w-[474px] shrink-0 flex-col gap-[24px]">
          <div className="flex w-full flex-col gap-[16px]">
            {rows.map((r, i) => {
              const err = checked || r.number.length >= 10 ? errorOf(r) : undefined
              return (
                <div key={r.key} className="row-in flex w-full items-start gap-[8px]">
                  <LabeledField label={i ? `Phone number ${i + 1}` : 'Phone number *'} helper={err ?? (r.main ? 'Main number · prints on bills' : undefined)} helperTone={err ? 'error' : 'muted'}>
                    <TextField value={r.number} onChange={v => set(r.key, { number: digitsOf(v) })} placeholder="10-digit number"
                      prefix={isLandline(r.number) ? undefined : '+91'}
                      inputProps={{ inputMode: 'tel', autoFocus: i > 0 && !r.number, 'aria-label': `Phone number ${i + 1}`, 'aria-invalid': !!err }}
                      suffix={!r.main && isPhone(r.number) && (
                        <button type="button" onClick={() => makeMain(r.key)} className="shrink-0 whitespace-nowrap text-body-small font-medium text-brand hover:underline">Make main</button>
                      )} />
                  </LabeledField>
                  <div className="flex w-[160px] shrink-0">
                    <LabeledField label="Used for (optional)">
                      <TextField value={r.use} onChange={v => set(r.key, { use: v })} placeholder="e.g. Billing" inputProps={{ 'aria-label': `Phone number ${i + 1} used for`, maxLength: 24 }} />
                    </LabeledField>
                  </div>
                  {/* level with the box, under the label */}
                  {rows.length > 1 && <DeleteIconButton size="md" label={`Delete phone number ${i + 1}`} onClick={() => remove(r.key)} className="mt-[21px]" />}
                </div>
              )
            })}
            {canAdd
              ? <Button size="md" variant="secondary" icon="/figma/hg-add-01-navy.svg" keys="Shift Enter" className="self-start" onClick={add}>Add another number</Button>
              : <p className="text-body-small leading-[1.2] text-muted">You can add up to {MAX_PHONES} numbers</p>}
          </div>
          <LabeledField label="Store email (optional)" helper={(checked && emailError) || undefined} helperTone="error">
            <TextField value={email} onChange={setEmail} placeholder="store@example.com" inputProps={{ type: 'email', 'aria-label': 'Store email' }} />
          </LabeledField>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-[24px]">
          <div className="flex w-full flex-col gap-[8px]">
            <p className="text-body-medium font-medium leading-[1.2] text-secondary">On your bills</p>
            <div className="flex w-full flex-col items-center gap-[4px] rounded-[16px] border border-default bg-surface p-[24px] text-center">
              <p className="text-body-large font-medium leading-[1.2] text-default">{shopName}</p>
              <p className="text-body-small leading-[1.4] text-muted">{[address.shopNo, address.road, address.pincode].filter(Boolean).join(', ')}</p>
              <p className="text-body-small font-medium leading-[1.4] text-default">{main ? `Ph: ${prettyPhone(main.number)}` : 'Your main number shows here'}</p>
            </div>
          </div>
          <div className="flex w-full flex-col gap-[8px]">
            <p className="text-body-medium font-medium leading-[1.2] text-secondary">On your BUY store</p>
            <div className="flex w-full flex-col rounded-[16px] border border-default bg-surface px-[16px]">
              {shown.length || mail ? <>
                {shown.map(r => <Line key={r.key} value={prettyPhone(r.number)} note={r.use.trim() || (r.main ? 'Main number' : 'Phone')} />)}
                {mail && !emailError && <Line value={mail} note="Email" />}
              </> : <p className="py-[16px] text-body-small leading-[1.2] text-muted">Numbers you add show here</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Line({ value, note }: { value: string; note: string }) {
  return (
    <div className="flex items-center gap-[8px] border-b border-dashed border-default py-[16px] last:border-0">
      <p className="min-w-0 flex-1 truncate text-body-medium leading-[1.2] text-default">{value}</p>
      <p className="shrink-0 text-body-small leading-[1.2] text-muted">{note}</p>
    </div>
  )
}
