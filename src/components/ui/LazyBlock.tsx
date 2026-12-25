// A long list that stays quick: more of it is loaded as its end comes near, and parts far from the screen are only an empty space of the same height.
// They go anywhere inside the element that scrolls (overflow-y-auto).
import { startTransition, useEffect, useRef, useState, type ReactNode } from 'react'

/** Calls back when the element comes within `margin` px of what is on screen, and when it leaves. */
function useNear(margin: number, onChange: (near: boolean, el: HTMLElement) => void) {
  const ref = useRef<HTMLDivElement>(null), say = useRef(onChange)
  say.current = onChange
  useEffect(() => {
    const el = ref.current!
    // a transition: a click or a key goes before drawing more rows
    const seen = new IntersectionObserver(all => startTransition(() => say.current(all[all.length - 1].isIntersecting, el)), { root: el.closest('.overflow-y-auto'), rootMargin: `${margin}px 0px` })
    seen.observe(el)
    return () => seen.disconnect()
  }, [margin])
  return ref
}

export default function LazyBlock({ height, keep, first, children }: { /** how tall it is while empty */ height: number; /** drawn wherever it is: the cursor is about to go there */ keep: boolean; /** at the top: there from the first moment */ first?: boolean; children: () => ReactNode }) {
  const [near, setNear] = useState(!!first)
  /** how tall it really was when it left the screen, so nothing moves when it is emptied */
  const was = useRef({ said: height, px: height })
  // the block being typed in stays, or the cursor would be lost
  const ref = useNear(1000, (is, el) => {
    if (!is && el.childElementCount) was.current = { said: height, px: el.offsetHeight }
    setNear(is || el.contains(document.activeElement))
  })
  const drawn = near || keep
  return <div ref={ref} className="shrink-0" style={drawn ? undefined : { height: was.current.said === height ? was.current.px : height }}>{drawn && children()}</div>
}

/** The end of what is loaded so far. Give it a new `key` for each part, so it asks again when it is still in sight. */
export function LoadMore({ onNear, children }: { onNear: () => void; children: ReactNode }) {
  const ref = useNear(600, is => { if (is) onNear() })
  return <div ref={ref} className="shrink-0 py-[16px] text-center text-body-small text-tertiary">{children}</div>
}

/** products loaded at a time while scrolling down */
const PART = 60

/** The rows of a long product list: 60 first, the next 60 as the end comes near, drawn in blocks of `size`. */
export function LazyRows({ count, size, height, hi = -1, all, children }: {
  count: number; size: number; /** px of a block with this many rows */ height: (rows: number) => number
  /** the row the keys are on: always drawn */ hi?: number
  /** load everything at once: the list is short */ all?: boolean
  children: (from: number, to: number) => ReactNode
}) {
  const [loaded, setLoaded] = useState(PART)
  if (hi >= loaded) setLoaded(hi + PART) // the arrow keys went past the end
  const end = all ? count : Math.min(loaded, count)
  return <>
    {Array.from({ length: Math.ceil(end / size) }, (_, b) => {
      const from = b * size, to = Math.min(from + size, end)
      return <LazyBlock key={b} first={from < 24} keep={hi >= from && hi < to} height={height(to - from)}>{() => children(from, to)}</LazyBlock>
    })}
    {end < count && <LoadMore key={end} onNear={() => setLoaded(end + PART)}>{`Showing ${end} of ${count} products`}</LoadMore>}
  </>
}
