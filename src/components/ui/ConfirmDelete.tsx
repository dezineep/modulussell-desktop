// "Delete this?" / "Remove this?" question before something goes, with what will go listed in it.
// Enter goes ahead, Esc keeps it. A held-down Enter, or the Enter a barcode scanner sends after its digits, does not count.
import { useEffect, useRef, type ReactNode } from 'react'
import { StagePortal } from '../../nav'
import { SCAN_GAP } from '../barcodeScanner'
import Button from './Button'
import ModalShell from './ModalShell'
import PopupFooter from './PopupFooter'

export default function ConfirmDelete({ title, subtitle, action, onDelete, onClose, children }: {
  title: string; subtitle: string; /** the red button's words */ action: string
  onDelete: () => void; onClose: () => void; children: ReactNode
}) {
  const go = () => { onDelete(); onClose() }
  const live = useRef(go), body = useRef<HTMLDivElement>(null)
  live.current = go
  useEffect(() => {
    let digitAt = -SCAN_GAP
    const k = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) digitAt = e.timeStamp
      if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey) return
      const at = document.activeElement
      if (at instanceof HTMLButtonElement && body.current?.closest('[aria-modal]')?.contains(at) && !e.repeat) return // the button the cursor is on: Cancel, or ×
      e.preventDefault(); e.stopPropagation()
      if (!e.repeat && e.timeStamp - digitAt >= SCAN_GAP) live.current()
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  return (
    <StagePortal>
      <ModalShell fits width={480} zClass="z-[60]" title={title} subtitle={subtitle} onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<>
          <Button variant="secondary" keys="Esc" onClick={onClose}>Cancel</Button>
          <Button variant="danger" keys="Enter" onClick={go}>{action}</Button>
        </>} />}>
        <div ref={body} className="flex min-h-0 max-h-[320px] w-full flex-col overflow-y-auto slim-scrollbar edge-bar">{children}</div>
      </ModalShell>
    </StagePortal>
  )
}
