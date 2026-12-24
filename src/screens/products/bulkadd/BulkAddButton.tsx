// "Add from Excel": the button beside Add product on the Products page, and its key (U for upload).
// The sheet itself is loaded only when it is about to be opened.
import { Suspense, lazy, useEffect, useState } from 'react'
import Button from '../../../components/ui/Button'
import { StagePortal } from '../../../nav'

const load = () => import('./BulkAddSheet')
const BulkAddSheet = lazy(load)

export default function BulkAddButton({ onAdded }: { /** the sheet closed after adding this many */ onAdded: (count: number) => void }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code !== 'KeyU' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('[aria-modal], [data-overlay], [data-popup], [role="menu"], [role="listbox"]')) return // not behind a pop-up
      e.preventDefault(); e.stopPropagation(); setOpen(true)
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])
  return (
    <div className="flex shrink-0" onPointerEnter={() => void load()}>
      <Button size="md" variant="secondary" icon="/icons/file-upload.svg" keys="U" aria-label="Add from Excel" title="Add from Excel" onClick={() => setOpen(true)}>
        {/* shorter in half a window */}
        <span className="tall:hidden">Add from Excel</span><span className="hidden tall:inline">Excel</span>
      </Button>
      {open && (
        <StagePortal>
          {/* own layer, so pop-ups opened from the sheet come above it */}
          <div className="absolute inset-0 isolate"><Suspense fallback={null}>
            <BulkAddSheet onClose={() => setOpen(false)} onAdded={n => { setOpen(false); onAdded(n) }} />
          </Suspense></div>
        </StagePortal>
      )}
    </div>
  )
}
