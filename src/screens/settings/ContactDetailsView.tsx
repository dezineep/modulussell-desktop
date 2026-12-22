// Contact details: a full page like Store address. Left = up to 5 phone numbers and the store email; right = where customers see them.
// The main number prints on bills; every number shows in the BUY store.
import { useRef, useState } from 'react'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { DeleteIconButton } from '../../components/ui/IconButton'
import LabeledField from '../../components/ui/LabeledField'
import { useKeys } from '../newbill/parts'
import SubHeader from './SubHeader'
import { patchSettings, useSettingsState } from './settingsState'

const MAX_PHONES = 5
type Row = { key: number; number: string; use: string; main: boolean }

/** digits only; a pasted +91 or 91 in front of a mobile number is dropped */
const digitsOf = (v: string) => { const d = v.replace(/\D/g, ''); return (d.length === 12 && d.startsWith('91') ? d.slice(2) : d).slice(0, 11) }
const isLandline = (d: string) => d.startsWith('0')
const isPhone = (d: string) => /^[6-9]\d{9}$/.test(d) || /^0\d{9,10}$/.test(d)
const pretty = (d: string) => (isLandline(d) ? d : `+91 ${d.slice(0, 5)} ${d.slice(5)}`)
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
    if (!isPhone(r.number)) return 'Type a 10-digit mobile number, or a landline with its STD code'
    if (rows.find(x => x.number === r.number)?.key !== r.key) return 'This number is already added'
  }
  const mail = email.trim()
  const emailError = mail && !isEmail(mail) ? 'Check the email, e.g. store@example.com' : undefined
  const good = rows.filter(r => r.number && !errorOf(r))
  const main = good.find(r => r.main)

  const save = () => {
    if (rows.some(errorOf) || emailError || !main) return setChecked(true)
    const others = good.filter(r => !r.main).map(r => ({ number: pretty(r.number), use: r.use.trim() || undefined }))
    patchSettings(p => ({ ...p, storeDetails: { ...p.storeDetails, contactPhone: pretty(main.number), contactUse: main.use.trim() || undefined, otherPhones: others, contactEmail: mail } }))
    onToast({ title: 'Contact details saved', detail: `${pretty(main.number)}${others.length ? ` and ${others.length} more` : ''}` })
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
                        <button type="button" onClick={() => makeMain(r.key)} className="shrink-0 whitespace-nowrap text-[12px] font-medium text-[#261f8e] hover:underline">Make main</button>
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
              : <p className="text-[12px] leading-[1.2] text-[#8a8989]">You can add up to {MAX_PHONES} numbers</p>}
          </div>
          <LabeledField label="Store email (optional)" helper={(checked && emailError) || undefined} helperTone="error">
            <TextField value={email} onChange={setEmail} placeholder="store@example.com" inputProps={{ type: 'email', 'aria-label': 'Store email' }} />
          </LabeledField>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-[24px]">
          <div className="flex w-full flex-col gap-[8px]">
            <p className="text-[14px] font-medium leading-[1.2] text-[#646464]">On your bills</p>
            <div className="flex w-full flex-col items-center gap-[4px] rounded-[16px] border border-[#e4e4e4] bg-white p-[24px] text-center">
              <p className="text-[16px] font-medium leading-[1.2] text-[#2b2b2b]">{shopName}</p>
              <p className="text-[12px] leading-[1.4] text-[#8a8989]">{[address.shopNo, address.road, address.pincode].filter(Boolean).join(', ')}</p>
              <p className="text-[12px] font-medium leading-[1.4] text-[#2b2b2b]">{main ? `Ph: ${pretty(main.number)}` : 'Your main number shows here'}</p>
            </div>
          </div>
          <div className="flex w-full flex-col gap-[8px]">
            <p className="text-[14px] font-medium leading-[1.2] text-[#646464]">On your BUY store</p>
            <div className="flex w-full flex-col rounded-[16px] border border-[#e4e4e4] bg-white px-[16px]">
              {shown.length || mail ? <>
                {shown.map(r => <Line key={r.key} value={pretty(r.number)} note={r.use.trim() || (r.main ? 'Main number' : 'Phone')} />)}
                {mail && !emailError && <Line value={mail} note="Email" />}
              </> : <p className="py-[16px] text-[12px] leading-[1.2] text-[#8a8989]">Numbers you add show here</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Line({ value, note }: { value: string; note: string }) {
  return (
    <div className="flex items-center gap-[8px] border-b border-dashed border-[#e4e4e4] py-[16px] last:border-0">
      <p className="min-w-0 flex-1 truncate text-[14px] leading-[1.2] text-[#2b2b2b]">{value}</p>
      <p className="shrink-0 text-[12px] leading-[1.2] text-[#8a8989]">{note}</p>
    </div>
  )
}
