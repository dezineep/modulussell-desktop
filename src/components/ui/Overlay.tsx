import { useEffect, useRef } from 'react'
import { guardClose } from './discardGuard'

// A key that closes a pop-up stops there. Without this, the Enter on "Done" would carry on to the page behind
// (Checkout took it as "Received" and made the bill), or press the button that opened the pop-up again.
let openAtKeydown: Element[] = []
window.addEventListener('keydown', () => { openAtKeydown = [...document.querySelectorAll('[data-overlay]')] }, true)
document.addEventListener('keydown', e => {
  if (openAtKeydown.every(o => o.isConnected)) return
  e.preventDefault()
  e.stopPropagation()
})

// Pop-up dim overlay (Figma "Overlay" rectangle: #000 at 60%), covering the 1440-wide Stage. On a tablet it carries on
// below the page, which ends at the top of the on-screen keyboard: no white shows there while the keyboard comes or goes.
export default function Overlay({ onClick, className = '' }: { onClick?: () => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  // The button that opened the pop-up lets go of the keyboard, or Enter would press it again behind the pop-up.
  // It gets the focus back on close.
  useEffect(() => {
    const opener = document.activeElement
    const behind = opener instanceof HTMLButtonElement && !!box.current && !!(opener.compareDocumentPosition(box.current) & Node.DOCUMENT_POSITION_FOLLOWING)
    if (!behind) return
    opener.blur()
    return () => { if (opener.isConnected && document.activeElement === document.body) opener.focus({ preventScroll: true }) }
  }, [])
  return <div ref={box} data-overlay onClick={onClick ? e => guardClose(e.currentTarget, onClick) : undefined} className={`absolute inset-0 tablet:-bottom-[600px] bg-[rgba(0,0,0,0.6)] fade-in ${className}`} />
}
