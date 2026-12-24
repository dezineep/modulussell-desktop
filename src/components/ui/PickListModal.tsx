// Shared one-choice picker pop-up: radio rows with dashed dividers, ↑ ↓ choose, Enter picks, Esc closes.
// Used by Billed By (C1e) and Settings › Language.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { StagePortal } from '../../nav'
import { Modal, ModalHeader, Radio } from '../../screens/newbill/parts'
import PopupFooter from './PopupFooter'
import { KBD_ENTER } from './Kbd'
import DottedLine from './DottedLine'

export default function PickListModal<T>({ title, subtitle, items, value, row, onPick, onPoint, onClose }: {
  title: string; subtitle: string; items: readonly T[]; value: T
  row: (item: T) => ReactNode; onPick: (item: T) => void; onClose: () => void
  /** the highlight or the mouse is on this one: it may be picked next */ onPoint?: (item: T) => void
}) {
  const [at, setAt] = useState(Math.max(0, items.indexOf(value)))
  useEffect(() => onPoint?.(items[at]), [at]) // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef({ at, onPick, onClose }); ref.current = { at, onPick, onClose }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { at: i, onPick: pick, onClose: close } = ref.current
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setAt(Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))))
      else if (e.key === 'Enter') pick(items[i])
      else if (e.key === 'Escape') close()
      else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [items])
  return (
    <StagePortal>
      <Modal width={480} gap={16} onClose={onClose}>
        <ModalHeader title={title} subtitle={subtitle} onClose={onClose} />
        <div role="radiogroup" aria-label={title} className="flex w-full flex-col">
          {items.map((it, i) => (
            <div key={i} className="contents">
              {i > 0 && <DottedLine />}
              <button role="radio" aria-checked={it === value} onClick={() => onPick(it)} onMouseEnter={() => setAt(i)}
                className={`flex w-full items-center gap-[16px] rounded-[16px] px-[8px] py-[8px] text-left ${i === at ? 'bg-[rgba(38,31,142,0.04)]' : ''}`}>
                {row(it)}
                <Radio on={it === value} />
              </button>
            </div>
          ))}
        </div>
        <PopupFooter hints={[{ k: ['↑', '↓'], label: 'Choose' }, { icon: KBD_ENTER, label: 'Select' }]} />
      </Modal>
    </StagePortal>
  )
}
