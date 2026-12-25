// Shared success pop-up (Figma 4195:100177 "Product added"): animated tick, title, one line, an optional card,
// then the actions. Keys come from each action (Enter on the primary, a letter on the others) and Esc closes.
// Used by Product added and Stock added. Every action plays the pop-out first, then runs.
import { useEffect, useRef, type ReactNode } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from './Overlay'
import { useExit } from './useExit'
import Button from './Button'
import './success.css'

/** illus/product-added (Figma 4195:100177): shadow, halo, badge, drawn tick, 7 confetti — one 2s loop (success.css). */
export function SuccessTick() {
  const rect = (left: number, top: number, w: number, h: number, bw: number, bh: number, color: string, deg: number, x: number, y: number, r: number, delay: number) => (
    <div aria-hidden className="absolute flex items-center justify-center" style={{ left, top, width: w, height: h }}>
      <div style={{ rotate: `${deg}deg` }}>
        <div className="pa-confetti rounded-[2px]" style={{ width: bw, height: bh, background: color, animationDelay: `${delay}ms`, ['--x' as string]: `${x}px`, ['--y' as string]: `${y}px`, ['--r' as string]: `${r}deg` }} />
      </div>
    </div>
  )
  const dot = (src: string, left: number, top: number, size: number, x: number, y: number, r: number, delay: number) => (
    <img alt="" className="pa-confetti absolute block" src={src}
      style={{ left, top, width: size, height: size, animationDelay: `${delay}ms`, ['--x' as string]: `${x}px`, ['--y' as string]: `${y}px`, ['--r' as string]: `${r}deg` }} />
  )
  return (
    <div className="h-[116px] relative shrink-0 w-[160px]">
      <img alt="" className="pa-shadow absolute block h-[6px] left-[50px] top-[106px] w-[60px]" src="/figma/ap-added-shadow.svg" />
      <img alt="" className="pa-halo absolute block left-[30px] size-[100px] top-[2px]" src="/figma/ap-added-halo.svg" />
      <img alt="" className="pa-badge absolute block left-[44px] size-[72px] top-[16px]" src="/figma/ap-added-badge.svg" />
      <svg className="pa-tick absolute left-[61px] top-[38px]" width="38" height="29" viewBox="0 0 38 29" fill="none" aria-hidden>
        <path d="M3 15L14 26L35 3.00002" pathLength={1} stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {rect(22, 20, 8.464, 10.66, 4, 10, '#9996ed', -30, 27, 13, 60, 0)}
      {rect(126.26, 18, 9.012, 10.486, 4, 10, '#f5c454', 35, -25, 14, -60, 40)}
      {dot('/figma/ap-added-c3.svg', 30, 70, 6, 24, -10, 60, 80)}
      {dot('/figma/ap-added-c4.svg', 128, 50, 5, -25, 0, -60, 120)}
      {rect(76, -0.69, 5.502, 9.558, 4, 9, '#1fa363', -10, 1, 24, 60, 160)}
      {dot('/figma/ap-added-c6.svg', 16, 46, 4, 31, 2, -60, 200)}
      {dot('/figma/ap-added-c7.svg', 112, 4, 5, -17, 23, 60, 240)}
    </div>
  )
}

type SuccessAction = { label: string; onClick: () => void; /** single key, e.g. 'P' (the primary always uses Enter) */ k?: string }

export default function SuccessModal({ title, subtitle, children, primary, secondary = [], closeLabel = 'Not now', onClose }: {
  title: string
  subtitle: string
  /** extra card under the title, e.g. "Live on your BUY store" */
  children?: ReactNode
  primary: SuccessAction
  secondary?: SuccessAction[]
  closeLabel?: string
  onClose: () => void
}) {
  const pending = useRef<(() => void) | null>(null)
  const [closing, close] = useExit(() => (pending.current ?? onClose)())
  const run = (fn: () => void) => { pending.current = fn; close() }
  const ref = useRef({ close, run, primary, secondary })
  ref.current = { close, run, primary, secondary }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const r = ref.current
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const hit = e.key === 'Escape' ? r.close
        : e.key === 'Enter' ? () => r.run(r.primary.onClick)
        : (() => { const s = r.secondary.find(x => x.k && x.k.toLowerCase() === e.key.toLowerCase()); return s && (() => r.run(s.onClick)) })()
      if (hit) { e.preventDefault(); e.stopPropagation(); hit() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div role="dialog" aria-modal aria-label={title}
            className={`relative bg-white flex flex-col gap-[16px] items-start pb-[24px] pt-[32px] px-[24px] rounded-[24px] w-[400px] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex flex-col gap-[8px] items-center w-full">
              <SuccessTick />
              <p className="font-medium leading-[1.2] text-heading-h2 text-black text-center">{title}</p>
              <p className="font-normal leading-[1.2] text-muted text-body-small-plus text-center">{subtitle}</p>
            </div>
            {children}
            {/* stacked, every button the same full width and height: the primary first, then extras, then Not now */}
            <div className="grid grid-cols-1 auto-rows-fr gap-[8px] w-full">
              <Button size="md" className="w-full" keys="Enter" onClick={() => run(primary.onClick)}>{primary.label}</Button>
              {secondary.map(s => <Button size="md" key={s.label} className="w-full" variant="secondary" keys={s.k} onClick={() => run(s.onClick)}>{s.label}</Button>)}
              <Button size="md" className="w-full" variant="secondary" keys="Esc" onClick={close}>{closeLabel}</Button>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
