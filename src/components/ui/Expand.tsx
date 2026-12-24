// The one open / close motion for rows that expand (Team roles, FAQs, Count notes, customer Details…): the height
// slides and the content fades. Closed content stays mounted but can't be clicked or reached with the keyboard.
import type { ReactNode } from 'react'

export default function Expand({ open, children, className = '' }: { open: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={`grid w-full transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'} ${className}`}>
      <div ref={el => { if (el) el.inert = !open }} className="min-h-0 overflow-hidden has-[[data-menu]]:overflow-visible">{/* an open list may hang out below */}{children}</div>
    </div>
  )
}
