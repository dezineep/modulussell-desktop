// Back: the lavender 42px round arrow with its Esc cap underneath, used on every page / sub-screen header.
// `listen`: the button also owns the Esc key (screens with no Esc handling of their own). It stands aside while a
// pop-up is open or a field has a value being typed, so Esc there still closes the pop-up / leaves the field first.
import { useEffect, useRef } from 'react'
import Kbd from './Kbd'
import { leavePage } from './discardGuard'

const ARROW = '/figma/6dc15152-867c-4a4d-a744-645792a710e2.svg'

export default function BackButton({ onClick, label = 'Back', keys = 'Esc', listen }: {
  onClick: () => void; label?: string
  /** key cap shown under the arrow; pass null when the screen has no back key */
  keys?: string | null
  listen?: boolean
}) {
  const ref = useRef(onClick)
  ref.current = onClick
  useEffect(() => {
    if (!listen) return
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[aria-modal], [data-overlay]')) return
      const t = e.target as HTMLElement | null
      if (t?.closest('input, textarea, [contenteditable]')) { t.blur(); return }
      e.preventDefault(); leavePage(ref.current)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [listen])
  return (
    <button type="button" onClick={e => leavePage(onClick, e.currentTarget)} aria-label={label} title={keys ? `${label} (${keys})` : label}
      className="press relative flex size-[42px] shrink-0 items-center justify-center rounded-[50px] bg-[rgba(38,31,142,0.1)] transition-[filter] hover:brightness-95">
      <img alt="" className="block size-[20px]" src={ARROW} />
      {keys && <span className="absolute -bottom-[8px] left-1/2 flex w-max -translate-x-1/2"><Kbd>{keys}</Kbd></span>}
    </button>
  )
}
