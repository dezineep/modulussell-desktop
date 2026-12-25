// Add UPI ID: its own sheet over the page or pop-up that opened it (mobile DP-U3 2647:17997): UPI ID, bank name, Make it default.
// Opened by Select payment method (Checkout, Quick bill). Settings has its own page, UpiIdsView.
import { useState } from 'react'
import UpiEndings, { cleanUpi } from './UpiEndings'
import Button from './ui/Button'
import { TextField } from './ui/Field'
import { KBD_ENTER } from './ui/Kbd'
import PopupFooter from './ui/PopupFooter'
import Toggle from './ui/Toggle'
import { Modal, ModalHeader, useKeys } from '../screens/newbill/parts'
import { addUpi, upiIdError, useSettingsState } from '../screens/settings/settingsState'

const LABEL = 'text-body-medium font-medium leading-[1.2] text-secondary'
const HELP = 'text-body-small leading-[1.2] text-placeholder'

export default function AddUpiSheet({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string, isDefault: boolean) => void }) {
  const { storeDetails } = useSettingsState(), first = !storeDetails.upiId // the first one is the default
  const [id, setId] = useState('')
  const [bank, setBank] = useState('')
  const [isDefault, setDefault] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const add = () => {
    const v = id.trim(), err = upiIdError(v, storeDetails)
    if (err) return setError(err)
    addUpi({ id: v, bank: bank.trim() || undefined }, isDefault)
    onAdded(v, isDefault || first)
  }
  useKeys({ Escape: onClose, Enter: e => { if (!(e.target instanceof HTMLButtonElement)) { e.preventDefault(); add() } } })

  return (
    <Modal width={480} gap={24} onClose={onClose}>
      <ModalHeader title="Add UPI ID" subtitle="Customers pay you directly on this ID" onClose={onClose} />
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full flex-col gap-[8px]">
          <p className={LABEL}>UPI ID</p>
          <div className="flex w-full flex-col gap-[4px]">
            <TextField value={id} onChange={v => { setId(cleanUpi(v)); setError(null) }} placeholder="name@bank"
              inputProps={{ autoFocus: true, 'aria-label': 'UPI ID', 'aria-invalid': !!error, autoCapitalize: 'none', spellCheck: false }} />
            <p role={error ? 'alert' : undefined} className={error ? 'text-body-small leading-[1.2] text-danger' : HELP}>{error ?? 'Find it in your UPI app under Profile'}</p>
          </div>
          <UpiEndings value={id} onPick={v => { setId(v); setError(null) }} />
        </div>
        <div className="flex w-full flex-col gap-[8px]">
          <p className={LABEL}>Bank name <span className="font-normal text-placeholder">(Optional)</span></p>
          <div className="flex w-full flex-col gap-[4px]">
            <TextField value={bank} onChange={setBank} placeholder="e.g. Kotak Mahindra Bank" inputProps={{ 'aria-label': 'Bank name' }} />
            <p className={HELP}>So you know which bank account each payment went to</p>
          </div>
        </div>
        {!first && <div className="flex w-full items-center gap-[16px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <p className="text-body-large font-medium leading-[1.2] text-default">Make it default</p>
            <p className={`truncate ${HELP}`}>{isDefault ? (id ? `${id} will be on your QR` : 'This UPI ID will be on your QR') : `${storeDetails.upiId} stays on your QR`}</p>
          </div>
          <Toggle on={isDefault} onChange={setDefault} />
        </div>}
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }, { icon: KBD_ENTER, label: 'Add' }]}
        actions={<>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!id} onClick={add}>Add this UPI ID</Button>
        </>} />
    </Modal>
  )
}
