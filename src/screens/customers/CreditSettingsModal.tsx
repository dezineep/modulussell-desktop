// 18g · Credit settings modal (Figma 5449:128177) — reuses shared CreditSettingsFields.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import CreditSettingsFields, { type CreditConfig } from '../../components/ui/CreditSettingsFields'
import ModalShell from '../../components/ui/ModalShell'
import { firstName, inr, type Customer } from './data'

export default function CreditSettingsModal({
  customer: c,
  onClose,
  onSave,
}: {
  customer: Customer
  onClose: () => void
  onSave: (credit: CreditConfig) => void
}) {
  const [draft, setDraft] = useState<CreditConfig>(() =>
    c.credit ? { ...c.credit } : { enabled: true, limit: 5000, settleDay: 5, whatsappReminder: true },
  )

  const used = c.due?.amount ?? 0
  const subtitle = used > 0 ? `${c.name} · using ${inr(used)} now` : `${c.name} · no credit used yet`

  return (
    <ModalShell
      width={540}
      zClass="z-[60]"
      title="Credit settings"
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-[8px] w-full pt-[4px]">
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="md" onClick={() => onSave(draft)}>
            Save
          </Button>
        </div>
      }
    >
      <CreditSettingsFields customerName={firstName(c.name)} value={draft} onChange={setDraft} />
    </ModalShell>
  )
}
