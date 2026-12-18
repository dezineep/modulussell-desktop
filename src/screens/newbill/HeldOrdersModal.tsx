// 03u Orders on hold (Figma 5290:120773): resume or delete a parked bill. Kept till end of day.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { Modal, ModalHeader, useKeys } from './parts'
import { HELD, type HeldOrder } from './held'
import { rupees } from './data'

export default function HeldOrdersModal({ onClose, onResume }: { onClose: () => void; onResume: (h: HeldOrder) => void }) {
  const [, bump] = useState(0)
  useKeys({ Escape: onClose })
  const remove = (h: HeldOrder) => { HELD.splice(HELD.indexOf(h), 1); if (!HELD.length) onClose(); else bump(n => n + 1) }
  return (
    <Modal width={560} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Orders on hold" subtitle="Resume one to finish billing · kept till end of day" onClose={onClose} />
      <div className="flex w-full flex-col">
        {HELD.map((h, i) => (
          <div key={h.id} className={`flex w-full items-center gap-[16px] py-[16px] ${i ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#261f8e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2z" /><path d="M9 9h6M9 13h4" /></svg>
            <div className="flex flex-1 flex-col gap-[4px]">
              <p className="text-[14px] font-medium leading-[1.2] text-[#2b2b2b]">{h.id}</p>
              <p className="text-[12px] text-[#8c8c8c]">{rupees(h.total)} · {h.items} items · Walk-in · {h.at}</p>
            </div>
            <Button size="md" variant="secondary" onClick={() => onResume(h)}>Resume</Button>
            <button type="button" aria-label={`Delete ${h.id}`} onClick={() => remove(h)} className="press rounded-[30px] p-[8px] text-[#c62828] hover:bg-[rgba(198,40,40,0.06)]">
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
            </button>
          </div>
        ))}
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Close' }]} actions={<Button size="md" variant="secondary" onClick={onClose}>Close</Button>} />
    </Modal>
  )
}
