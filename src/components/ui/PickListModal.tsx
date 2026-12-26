// Shared one-choice picker pop-up: radio rows with dashed dividers, ↑ ↓ choose, Enter picks, Esc closes.
// Used by Billed By (C1e), the UPI ID of a bill and Settings › Language.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { StagePortal } from '../../nav'
import { Modal, ModalHeader, Radio } from '../../screens/newbill/parts'
import Kbd, { KbdHint } from './Kbd'
import DottedLine from './DottedLine'

export default function PickListModal<T>({ title, subtitle, items, value, row, onPick, onPoint, add, onClose }: {
  title: string; subtitle: string; items: readonly T[]; value: T
  row: (item: T) => ReactNode; onPick: (item: T) => void; onClose: () => void
  /** the highlight or the mouse is on this one: it may be picked next */ onPoint?: (item: T) => void
  /** last row (N): add one that is not in the list */ add?: { label: string; onAdd: () => void }
}) {
  const [at, setAt] = useState(Math.max(0, items.indexOf(value)))
  useEffect(() => onPoint?.(items[at]), [at]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = useRef<HTMLDivElement>(null)
  // braces matter: newer Chrome returns a promise from scrollIntoView, and an effect must return nothing
  const show = (i: number) => { list.current?.querySelectorAll('[role=radio]')[i]?.scrollIntoView({ block: 'nearest' }) }
  useEffect(() => show(at), []) // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef({ at, onPick, add, onClose }); ref.current = { at, onPick, add, onClose }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { at: i, onPick: pick, add: more, onClose: close } = ref.current
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const next = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))
        setAt(next); show(next)
      }
      else if (e.key === 'Enter') pick(items[i])
      else if (e.key === 'Escape') close()
      else if (more && e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey) more.onAdd()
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
        {/* rows reach 8px past the text, so the text lines up with the title and the radio with the close button.
            A long list scrolls: 5½ rows show, so it is clear there is more. */}
        <div ref={list} role="radiogroup" aria-label={title} className="slim-scrollbar -ml-[8px] -mr-[24px] flex max-h-[360px] flex-col gap-[4px] self-stretch overflow-y-auto pr-[8px] [scrollbar-gutter:stable] *:shrink-0">
          {items.map((it, i) => (
            <div key={i} className="contents">
              {i > 0 && <div className="px-[8px]"><DottedLine /></div>}
              <button role="radio" aria-checked={it === value} onClick={() => onPick(it)} onMouseEnter={() => setAt(i)}
                className={`flex min-h-[48px] w-full items-center gap-[16px] rounded-[16px] p-[8px] text-left ${i === at ? 'bg-brand/4' : ''}`}>
                {row(it)}
                <Radio on={it === value} />
              </button>
            </div>
          ))}
        </div>
        {add && <div className="-mx-[8px] -mt-[12px] flex flex-col gap-[4px] self-stretch">
            <div className="px-[8px]"><DottedLine /></div>
            <button type="button" onClick={add.onAdd} className="press flex min-h-[48px] w-full items-center gap-[8px] rounded-[16px] p-[8px] text-left text-body-large font-medium leading-[1.2] text-brand hover:bg-brand/4">
              <img alt="" className="block size-[16px]" src="/icons/add-16.svg" /><span className="flex-1">{add.label}</span><Kbd>N</Kbd>
            </button>
          </div>}
        {items.length > 1 && <span data-kbd className="flex items-center gap-[16px]"><KbdHint k={['↑', '↓']} label="Choose" /><KbdHint k="Enter" label="Select" /></span>}
      </Modal>
    </StagePortal>
  )
}
