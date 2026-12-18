// 03u Orders on hold (Figma 5611:100225; mobile H3 5161:53461): resume or delete a parked bill. Kept till end of day.
// HeldRow is mobile's "N orders on hold · Tap to resume" row (5173:53671), shown on New Order and Bill paid.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import { Modal, ModalHeader, useKeys } from './parts'
import { HELD, type HeldOrder } from './held'
import { rupees } from './data'

/** "2 orders on hold · Alt O to resume · ₹1,700 and ₹245": renders nothing when no bill is on hold. */
export function HeldRow({ onOpen }: { onOpen: () => void }) {
  if (!HELD.length) return null
  const n = HELD.length
  const sums = HELD.map(h => rupees(h.total))
  return (
    <button type="button" onClick={onOpen}
      className="press flex w-full shrink-0 items-center gap-[8px] rounded-[16px] border border-[#e4e4e4] bg-white px-[16px] py-[8px] text-left transition-colors hover:border-[#261f8e]/40">
      <img alt="" className="block size-[20px] shrink-0" src="/figma/pause-circle.svg" />
      <span className="flex min-w-px flex-1 flex-col gap-[4px] leading-[normal]">
        <span className="text-[12px] font-medium text-[#261f8e]">{n} order{n > 1 ? 's' : ''} on hold</span>
        <span className="truncate text-[10px] text-[#737373]">Resume · {sums.length > 1 ? `${sums.slice(0, -1).join(', ')} and ${sums[sums.length - 1]}` : sums[0]}</span>
      </span>
      <Keys k={['Alt', 'O']} />
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
    </button>
  )
}

export default function HeldOrdersModal({ onClose, onResume }: { onClose: () => void; onResume: (h: HeldOrder) => void }) {
  const [hi, setHi] = useState(0)
  const [, bump] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.children[hi]?.scrollIntoView({ block: 'nearest' }) }, [hi])
  const remove = (h: HeldOrder) => {
    HELD.splice(HELD.indexOf(h), 1)
    if (!HELD.length) return onClose()
    setHi(i => Math.min(i, HELD.length - 1)); bump(n => n + 1)
  }
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); f() }
  useKeys({
    Escape: onClose,
    ArrowDown: go(() => setHi(i => Math.min(i + 1, HELD.length - 1))), ArrowUp: go(() => setHi(i => Math.max(i - 1, 0))),
    Enter: go(() => HELD[hi] && onResume(HELD[hi])), Delete: go(() => HELD[hi] && remove(HELD[hi])),
  })
  return (
    <Modal width={560} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Orders on hold" subtitle="Resume one to finish billing · kept till end of day" onClose={onClose} />
      <div ref={list} className="flex max-h-[480px] w-full flex-col overflow-y-auto no-scrollbar">
        {HELD.map((h, i) => (
          <div key={h.id} onMouseEnter={() => setHi(i)}
            className={`flex w-full items-center gap-[16px] rounded-[12px] p-[8px] py-[16px] ${i === hi ? 'bg-[rgba(38,31,142,0.06)]' : ''} ${i ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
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
      <PopupFooter hints={[{ k: 'Esc', label: 'Close' }, { k: ['↑', '↓'], label: 'Move' }, { icon: KBD_ENTER, label: 'Resume' }, { k: 'Del', label: 'Delete' }]}
        actions={<Button size="md" variant="secondary" onClick={onClose}>Close</Button>} />
    </Modal>
  )
}
