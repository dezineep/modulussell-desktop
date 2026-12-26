import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { GLIDE, isTablet, useView } from './components/device'

export type Route =
  | 'home' | 'newbill' | 'products' | 'orders'
  | 'customers' | 'vendors' | 'offers' | 'expenses' | 'reports' | 'buystore' | 'delivery' | 'settings' | 'help' | 'welcome' | 'newstore'

type NavCtx = {
  route: Route
  /** page shown behind New Order (the pop-up opens over the page you came from) */
  base: Exclude<Route, 'newbill'>
  /** `add`: open the page's add flow on arrival (sidebar hover "+": Add product / customer / offer / expense) */
  go: (r: Route, opts?: { toast?: 'productAdded'; add?: boolean }) => void
  toast: null | 'productAdded'
  dismissToast: () => void
  /** page whose add flow was requested and not yet opened */
  addIntent?: Route | null
  clearAddIntent?: () => void
  /** Add expense over the current page, with the amount filled in (Home's Calculator) */
  addExpense: (amount?: string) => void
  /** Add product over the current page (Home's start guide) */
  addProduct: () => void
}
export const Nav = createContext<NavCtx>(null as unknown as NavCtx)
export const useNav = () => useContext(Nav)

/** Run `onAdd` when the sidebar's "+" asks this page to open its add flow (also when already on the page). */
export function useAddIntent(route: Route, onAdd: () => void) {
  const { addIntent, clearAddIntent } = useNav()
  const cb = useRef(onAdd)
  cb.current = onAdd
  useEffect(() => {
    if (addIntent !== route) return
    clearAddIntent?.()
    cb.current()
  }, [addIntent, route, clearAddIntent])
}

const FRAME_W = 1440

type StageSize = {
  width: number
  /** what can be seen: ends at the top of a tablet's on-screen keyboard */ height: number
  /** the part under that keyboard */ hidden: number
  /** that keyboard is coming or going */ gliding: boolean
  frameHeight: number; scale: number; portal?: HTMLElement | null
}
const StageCtx = createContext<StageSize>({ width: FRAME_W, height: 1024, hidden: 0, gliding: false, frameHeight: 1024, scale: 1 })
/** Logical size of the current stage (width >= 1440, or >= 1180 / 1000 on a tablet; grows with the window). */
export const useStage = () => useContext(StageCtx)

/** Shortest logical canvas we lay pages out on. Below this the whole UI shrinks instead of getting cramped. */
const MIN_H = 800
/** Tablet canvas: narrower, so the same 14px text shows about a fifth bigger. Pages fit it because the sidebar is a rail there. */
const TABLET = { wide: 1180, tall: 1000, minH: 700 }

/**
 * Scale the UI with the device: the 1440-wide Figma layout always spans the window width (bigger screens →
 * bigger text, buttons and cards), unless the window is too short — then the scale is capped so the logical
 * canvas is at least MIN_H tall. The logical canvas then fills the window exactly (no letterboxing).
 */
function useFill() {
  const { w: vw, h: vh, keyboard, gliding } = useView()
  // a hidden/minimised window can report 0 × 0 — fall back to 1 instead of dividing by 0
  const scale = vw > 0 && vh > 0 ? isTablet() ? Math.min(vw / (isTablet() === 'wide' ? TABLET.wide : TABLET.tall), vh / TABLET.minH) : Math.min(vw / FRAME_W, vh / MIN_H) : 1
  return { scale, width: vw / scale, full: vh / scale, hidden: keyboard / scale, gliding }
}

/** A page's place on the canvas: only says how tall its Figma frame is, for <FrameBox>. The canvas around it stays as pages change. */
export function Stage({ height = 1024, children }: { height?: number; children: ReactNode }) {
  const canvas = useStage()
  return <StageCtx.Provider value={useMemo(() => ({ ...canvas, frameHeight: height }), [canvas, height])}>{children}</StageCtx.Provider>
}

/**
 * Responsive artboard. It fills the whole window and scales uniformly with the window width (see calcFill).
 * The logical canvas is >= 1440 wide and >= MIN_H tall, so page layout must be fluid: anchor to edges
 * (left-[298px] right-[16px], top/bottom) and let long content scroll. `height` is the Figma frame height,
 * used by <FrameBox> for pop-ups positioned in Figma frame coordinates.
 * A tablet's on-screen keyboard makes the page (not `side`, the sidebar) end at its top edge, so the buttons at the bottom come up with it.
 */
export function Canvas({ height = 1024, overlay, side, children }: { height?: number; overlay?: boolean; side?: ReactNode; children: ReactNode }) {
  const { scale, width, full, hidden, gliding } = useFill()
  const h = full - hidden
  // overlay: a transparent stage layered over another screen (New Order pop-up) — no white page, no second portal
  const bg = overlay ? '' : 'bg-surface'
  // each canvas owns its pop-up layer, so pop-ups opened inside the overlay one (New Order) stay on top of it
  const [portal, setPortal] = useState<HTMLElement | null>(null)
  return (
    <StageCtx.Provider value={useMemo(() => ({ width, height: h, hidden, gliding, frameHeight: height, scale, portal }), [width, h, hidden, gliding, height, scale, portal])}>
      {/* overflow-clip (not hidden): the scaled stage is wider than its box in layout terms, and focusing a control
          inside a hidden-overflow box scrolls it, shifting the whole screen */}
      <div className={`fixed inset-0 overflow-clip ${bg} ${overlay ? 'z-30' : ''}`}>
        <div
          className={`relative ${bg} overflow-clip origin-top-left`}
          style={{ width, height: full, transform: scale === 1 ? undefined : `scale(${scale})` }}
        >
          {side}
          <div className="absolute inset-x-0 top-0" style={{ height: h, transition: gliding ? `height ${GLIDE}` : undefined }}>
            {children}
            {/* screen-level layer for stacked pop-ups / overlays rendered from deep inside a screen */}
            <div ref={setPortal} id={overlay ? undefined : 'stage-portal'} data-stage-portal className="absolute inset-0 z-50 pointer-events-none [&>*]:pointer-events-auto" />
          </div>
        </div>
      </div>
    </StageCtx.Provider>
  )
}

export const FIT_MARGIN = 16

/** Union (in frame coordinates) of the visible pop-up boxes inside a FrameBox. Full-frame layers are looked through. */
function popupBounds(root: HTMLElement, frameH: number) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
  const origin = (n: HTMLElement) => {
    let x = 0, y = 0, c: HTMLElement | null = n
    while (c && c !== root) { x += c.offsetLeft; y += c.offsetTop; c = c.offsetParent as HTMLElement | null }
    return { x, y }
  }
  const visit = (n: Element, depth: number) => {
    for (const c of Array.from(n.children)) {
      if (!(c instanceof HTMLElement) || c.offsetParent === null || !c.offsetWidth || !c.offsetHeight) continue
      const full = c.offsetWidth >= FRAME_W - 1 && c.offsetHeight >= frameH - 1
      if (full) { if (depth < 3) visit(c, depth + 1); continue } // backdrop / wrapper: look inside
      const { x, y } = origin(c)
      l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + c.offsetWidth); b = Math.max(b, y + c.offsetHeight)
    }
  }
  visit(root, 0)
  return l === Infinity ? null : { l, t, r, b }
}

/**
 * A 1440 × frameHeight box (Figma frame coordinates) centred in the stage. Put pop-ups positioned in Figma
 * frame coordinates (e.g. `absolute left-[160px] top-[116px]`) inside it. When the stage is shorter than the
 * frame and a pop-up would be cut off, the box shifts so the pop-ups stay fully visible. A card marked `pop-card` (header,
 * body, footer) that is taller than the window scrolls its body at full size; only one without the mark is shrunk, as a last resort.
 * The box itself ignores clicks; its children receive them.
 */
export function FrameBox({ children, className }: { children: ReactNode; className?: string }) {
  const { frameHeight: figmaHeight, width, height, hidden, gliding } = useStage()
  // a centred pop-up (flex) is never taller than the window: its max-h then follows the window and its body scrolls at full size
  const frameHeight = className?.includes('items-center') ? Math.min(figmaHeight, height) : figmaHeight
  const ref = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ s: 1, x: 0, y: (height - frameHeight) / 2 })

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const centred = (height - frameHeight) / 2
      const top = height + hidden - 2 * FIT_MARGIN
      el.style.setProperty('--pop-max', `${top}px`)
      el.querySelectorAll<HTMLElement>('.pop-card').forEach(card => {
        const body = card.children[card.children.length - 2] as HTMLElement | undefined
        if (!body) return
        const on = card.hasAttribute('data-tall'), tall = card.offsetHeight + (on ? body.scrollHeight - body.clientHeight : 0) > top + 1
        if (tall !== on) { card.toggleAttribute('data-tall', tall); body.toggleAttribute('data-scrolls', tall) }
      })
      const box = popupBounds(el, frameHeight)
      // every pop-up sits vertically centred in the window (its Figma top only sets the order of stacked parts);
      // a pop-up with no scroll area that is still taller than the window is scaled down to fit
      let next = { s: 1, x: 0, y: centred }
      if (box) {
        const room = width - 2 * FIT_MARGIN // a tablet stage is narrower than the frame: a wide pop-up scales, an off-centre one moves in
        const s = Math.min(1, top / (box.b - box.t), room / (box.r - box.l))
        const mid = ((box.l + box.r) / 2 - FRAME_W / 2) * s, slack = Math.max(0, (room - (box.r - box.l) * s) / 2)
        // above the keyboard, one that doesn't fit keeps its buttons in sight
        next = { s, x: Math.max(-slack, Math.min(slack, mid)) - mid, y: Math.min(height / 2 - ((box.t + box.b) / 2) * s, height - FIT_MARGIN - box.b * s) }
      }
      setFit(f => (Math.abs(f.s - next.s) < 0.001 && Math.abs(f.y - next.y) < 0.5 && Math.abs(f.x - next.x) < 0.5 ? f : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    const watch = () => { ro.disconnect(); el.querySelectorAll('*').forEach(n => ro.observe(n)) }
    watch()
    const mo = new MutationObserver(() => { watch(); measure() })
    mo.observe(el, { childList: true, subtree: true })
    return () => { ro.disconnect(); mo.disconnect() }
  }, [frameHeight, width, height, hidden])

  return (
    <div
      ref={ref}
      data-framebox
      className={`absolute left-0 top-0 origin-top pointer-events-none [&>*]:pointer-events-auto ${className ?? ''}`}
      // inline pointer-events beats the portal's `[&>*]:pointer-events-auto`, so clicks reach the overlay behind
      style={{
        width: FRAME_W, height: frameHeight, pointerEvents: 'none',
        transform: `translate(${(width - FRAME_W) / 2 + fit.x}px, ${fit.y}px)${fit.s < 1 ? ` scale(${fit.s})` : ''}`,
        transition: gliding ? `transform ${GLIDE}` : undefined,
      }}
    >
      {children}
    </div>
  )
}

/** Render children at Stage level (covers the whole stage; wrap frame-positioned pop-ups in <FrameBox>). */
export function StagePortal({ children }: { children: ReactNode }) {
  const { portal } = useStage()
  const [el, setEl] = useState<HTMLElement | null>(null)
  useEffect(() => setEl(document.getElementById('stage-portal')), [])
  const target = portal ?? el
  return target ? createPortal(children, target) : null
}
