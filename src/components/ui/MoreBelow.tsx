// A list that scrolls in its own box and says how much is left: "N more items below" (New Order bill, bill details).
import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import { Keys } from './Kbd'

export default function MoreBelow({ list, className = '', arrow, of, children }: {
  /** the scrolling box */ list: RefObject<HTMLDivElement>
  className?: string
  /** ↓ scrolls it now: the pill shows its key */ arrow: boolean
  /** what the rows are made from: counted again when it changes */ of: unknown
  /** one element a row; a heading between rows has data-head */ children: ReactNode
}) {
  const [below, setBelow] = useState(0)
  useEffect(() => {
    const el = list.current
    if (!el) return
    // rows whose top edge is past the visible area
    const measure = () => setBelow([...el.children].filter(c => !c.hasAttribute('data-head') && (c as HTMLElement).offsetTop + 36 > el.scrollTop + el.clientHeight).length)
    measure()
    el.addEventListener('scroll', measure)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => { el.removeEventListener('scroll', measure); ro.disconnect() }
  }, [of, list])
  return (
    <div className="relative flex min-h-0 w-full flex-1 flex-col">
      <div ref={list} data-scroller tabIndex={-1} className={`min-h-0 flex-1 overflow-y-auto slim-scrollbar edge-bar outline-none ${className}`}>{children}</div>
      {below > 0 && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-white to-white/0" />
          <button type="button" onClick={() => { list.current?.scrollBy({ top: list.current.clientHeight - 72, behavior: 'smooth' }) }}
            className={`press absolute bottom-[8px] left-1/2 flex -translate-x-1/2 items-center gap-[8px] whitespace-nowrap rounded-full bg-surface py-[4px] pl-[16px] ${arrow ? 'pr-[8px] no-keys:pr-[16px]' : 'pr-[16px]'} text-body-small-plus font-medium text-brand shadow-[inset_0_0_0_1px_var(--color-neutral-200)]`}>
            {below} more item{below > 1 ? 's' : ''} below{arrow && <Keys k="↓" />}
          </button>
        </>
      )}
    </div>
  )
}
