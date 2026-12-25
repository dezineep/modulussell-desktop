// UPI IDs: a full page like Contact details. Left = the shop's UPI IDs, with an empty field always ready for the next one;
// right = the real payment QR of the default ID. Any of them can be picked while billing.
import { useUnsaved } from '../../components/ui/discardGuard'
import { useRef, useState } from 'react'
import { useActiveStore } from '../../data/activeStore'
import UpiEndings, { cleanUpi } from '../../components/UpiEndings'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { DeleteIconButton } from '../../components/ui/IconButton'
import Kbd from '../../components/ui/Kbd'
import LabeledField from '../../components/ui/LabeledField'
import UpiQr from '../../components/ui/UpiQr'
import { useKeys } from '../newbill/parts'
import SubHeader from './SubHeader'
import { isUpiId, patchSettings, useSettingsState } from './settingsState'

const MAX_UPIS = 5
type Row = { key: number; id: string; bank: string }

export default function UpiIdsView({ onBack, onToast }: { onBack: () => void; onToast: (t: { title: string; detail?: string }) => void }) {
  const store = useActiveStore()
  const { storeDetails } = useSettingsState()
  const list = useRef<HTMLDivElement>(null)
  const nextKey = useRef(1)
  /** the last row is always the one empty row to type in, until the list is full */
  const withEmpty = (rs: Row[]) => {
    const [before, last] = rs.slice(-2)
    if (before && last && !before.id && !last.id) return rs.slice(0, -1)
    return rs.length < MAX_UPIS && (!rs.length || isUpiId(rs[rs.length - 1].id)) ? [...rs, { key: nextKey.current++, id: '', bank: '' }] : rs
  }
  const [rows, setRows] = useState<Row[]>(() => withEmpty([
    { id: storeDetails.upiId, bank: storeDetails.upiBank }, ...storeDetails.otherUpis,
  ].filter(u => u.id).map(u => ({ key: nextKey.current++, id: u.id, bank: u.bank ?? '' }))))
  /** ready to type on opening; rows that appear later must not take the cursor */
  const [firstEmpty] = useState(() => rows.find(r => !r.id)?.key)
  const [mainKey, setMainKey] = useState(rows[0].key)
  const [focused, setFocused] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  useUnsaved([rows.filter(r => r.id || r.bank).map(r => [r.id, r.bank]), mainKey])

  const set = (key: number, p: Partial<Row>) => setRows(rs => withEmpty(rs.map(r => (r.key === key ? { ...r, ...p } : r))))
  const remove = (key: number) => {
    const left = withEmpty(rows.filter(r => r.key !== key))
    setRows(left)
    if (key === mainKey) setMainKey(left[0].key)
  }
  const box = (key: number) => list.current?.querySelector<HTMLInputElement>(`[data-upi="${key}"] input`)
  const focusEmpty = () => { const last = rows[rows.length - 1]; box(last.key)?.focus() }

  // a row left empty is simply not saved; the default one must be filled in
  const errorOf = (r: Row) => {
    if (!r.id) return r.key === mainKey ? 'Type your UPI ID' : undefined
    if (!isUpiId(r.id)) return 'Type it like name@bank'
    if (rows.find(x => x.id.toLowerCase() === r.id.toLowerCase())?.key !== r.key) return 'This UPI ID is already added'
  }
  const good = rows.filter(r => r.id && !errorOf(r))
  const main = good.find(r => r.key === mainKey)

  const save = () => {
    const bad = rows.find(errorOf)
    if (bad || !main) { setChecked(true); if (bad) box(bad.key)?.focus(); return }
    const others = good.filter(r => r !== main).map(r => ({ id: r.id, bank: r.bank.trim() || undefined }))
    patchSettings(p => ({ ...p, storeDetails: { ...p.storeDetails, upiId: main.id, upiBank: main.bank.trim() || undefined, otherUpis: others } }))
    onToast({ title: 'UPI IDs saved', detail: `${main.id}${others.length ? ` and ${others.length} more` : ''}` })
    onBack()
  }
  useKeys({ 'Ctrl+s': e => { e.preventDefault(); save() }, 'Shift+Enter': e => { e.preventDefault(); focusEmpty() } })

  return (
    <div className="flex w-full flex-col items-start gap-[24px]">
      <SubHeader title="UPI IDs" subtitle="Customers pay you directly on these" onBack={onBack}
        action={<Button size="md" keys="Ctrl S" onClick={save}>Save UPI IDs</Button>} />

      <div className="flex w-full items-start gap-[24px]">
        <div ref={list} className="flex w-[560px] shrink-0 flex-col gap-[16px]">
          {rows.map((r, i) => {
            const isMain = r.key === mainKey, isNew = !r.id && i > 0
            const err = checked || (r.id && focused !== r.key) ? errorOf(r) : undefined
            return (
              <div key={r.key} data-upi={r.key} className="row-in flex w-full items-start gap-[8px]"
                onFocus={() => setFocused(r.key)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(f => (f === r.key ? null : f)) }}>
                <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
                  <LabeledField label={isNew ? 'Add another UPI ID' : i ? `UPI ID ${i + 1}` : 'UPI ID *'} helperTone={err ? 'error' : 'muted'}
                    helper={err ?? (isMain ? 'Default · on your payment QR and bills' : isNew ? 'Find it in your UPI app under Profile' : undefined)}>
                    <TextField value={r.id} onChange={v => set(r.key, { id: cleanUpi(v) })} placeholder="name@bank"
                      inputProps={{
                        autoFocus: r.key === firstEmpty, 'aria-label': isNew ? 'Add another UPI ID' : `UPI ID ${i + 1}`, 'aria-invalid': !!err, autoCapitalize: 'none', spellCheck: false,
                        onKeyDown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && isUpiId(r.id)) { e.preventDefault(); focusEmpty() } },
                      }}
                      suffix={isNew ? focused !== r.key && <Kbd>Shift Enter</Kbd> : !isMain && isUpiId(r.id) && (
                        <button type="button" onClick={() => setMainKey(r.key)} className="shrink-0 whitespace-nowrap text-body-small font-medium text-brand hover:underline">Make default</button>
                      )} />
                  </LabeledField>
                  {focused === r.key && <UpiEndings value={r.id} onPick={id => { set(r.key, { id }); box(r.key)?.focus() }} />}
                </div>
                <div className="flex w-[176px] shrink-0">
                  <LabeledField label="Bank name (optional)">
                    <TextField value={r.bank} onChange={v => set(r.key, { bank: v })} placeholder="e.g. Kotak" inputProps={{ 'aria-label': `Bank of UPI ID ${i + 1}`, maxLength: 32 }} />
                  </LabeledField>
                </div>
                {/* level with the box, under the label; rows without a bin keep the space so the boxes line up */}
                {isNew || (isMain && good.length < 2) ? <span className="w-[38px] shrink-0" /> : <DeleteIconButton size="md" label={`Delete UPI ID ${i + 1}`} onClick={() => remove(r.key)} className="mt-[21px]" />}
              </div>
            )
          })}
          {rows.length === MAX_UPIS && <p className="text-body-small leading-[1.2] text-muted">You can add up to {MAX_UPIS} UPI IDs</p>}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
          <p className="text-body-medium font-medium leading-[1.2] text-secondary">Your payment QR</p>
          <div className="flex w-full flex-col items-center gap-[16px] rounded-[16px] border border-default bg-surface p-[24px] text-center">
            {main ? <UpiQr upiId={main.id} amount={0} size={176} /> : <div className="flex size-[176px] items-center justify-center rounded-[12px] bg-surface-subtle p-[16px] text-body-small leading-[1.4] text-muted">Your QR shows here</div>}
            <div className="flex w-full flex-col gap-[4px]">
              <p className="text-body-large font-medium leading-[1.2] text-default">{storeDetails.businessName || store.name}</p>
              {main && <p className="break-all text-body-medium leading-[1.2] text-secondary">{main.id}</p>}
              <p className="text-body-small leading-[1.4] text-muted">{good.length > 1 ? 'You can pick another UPI ID while billing' : 'Scan it with any UPI app to check'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
