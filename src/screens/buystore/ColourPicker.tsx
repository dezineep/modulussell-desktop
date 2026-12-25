// "Pick any colour" (Figma 2241:7943), opened from the "Your own" tile: drag in the box and the rainbow bar, or type a colour code.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cleanHex, fromHsv, isTooLight, storeShades, storeTheme, toHsv, type Hsv } from '../../data/storeTheme'
import { TextField } from '../../components/ui/Field'
import Button from '../../components/ui/Button'
import LabeledField from '../../components/ui/LabeledField'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import { StagePortal } from '../../nav'

const RAINBOW = 'linear-gradient(to right,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)'
const KNOB = 'pointer-events-none absolute size-[24px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface shadow-[0_1px_4px_--alpha(var(--color-black)/35%)]'
const unit = (n: number) => Math.min(1, Math.max(0, n))
/** Knobs stay fully inside their box, so 0 and 1 sit half a knob in from the edges. */
const HALF = 12
const along = (at: number, start: number, size: number) => unit((at - start - HALF) / (size - HALF * 2))
const spot = (n: number) => `calc(${HALF}px + (100% - ${HALF * 2}px) * ${n})`

function Picker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current!.focus(), [])
  // the hue is kept here: greys and black have none of their own, so the knob would jump to red
  const [own, setOwn] = useState<Hsv>(() => toHsv(value))
  const hsv = fromHsv(own) === value ? own : toHsv(value)
  const [typed, setTyped] = useState<string | null>(null)

  const set = (p: Partial<Hsv>) => { const next = { ...hsv, ...p }; setOwn(next); setTyped(null); onChange(fromHsv(next)) }
  const drag = (apply: (x: number, y: number) => void) => {
    const at = (e: PointerEvent<HTMLElement>) => { const b = e.currentTarget.getBoundingClientRect(); const k = b.width / e.currentTarget.offsetWidth; apply(along(e.clientX / k, b.left / k, b.width / k), along(e.clientY / k, b.top / k, b.height / k)) }
    return {
      onPointerDown: (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); at(e) },
      onPointerMove: (e: PointerEvent<HTMLElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e) },
    }
  }
  const arrows = (move: (dx: number, dy: number) => void) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 5 : 1
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key]
    if (!d) return
    e.preventDefault(); move(d[0], d[1])
  }
  const bad = typed !== null && !cleanHex(typed)
  const main = storeTheme(value).main

  return (
    <div className="flex w-full flex-col gap-[24px]">
      <div ref={box} role="slider" tabIndex={0} aria-label="Colour strength and brightness" aria-valuenow={Math.round(hsv.s * 100)} aria-valuetext={value}
        className="relative h-[240px] w-full shrink-0 cursor-crosshair touch-none rounded-[16px] -outline-offset-2 outline-brand focus-visible:outline-2"
        style={{ background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hsv.h} 100% 50%))` }}
        {...drag((x, y) => set({ s: x, v: 1 - y }))}
        onKeyDown={arrows((dx, dy) => set({ s: unit(hsv.s + dx / 100), v: unit(hsv.v + dy / 100) }))}>
        <span className={KNOB} style={{ left: spot(hsv.s), top: spot(1 - hsv.v), background: value }} />
      </div>
      <div role="slider" tabIndex={0} aria-label="Colour" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(hsv.h)}
        className="relative h-[24px] w-full shrink-0 cursor-pointer touch-none rounded-full -outline-offset-2 outline-brand focus-visible:outline-2"
        style={{ background: RAINBOW }}
        {...drag(x => set({ h: Math.min(359, x * 360) }))}
        onKeyDown={arrows((dx, dy) => set({ h: Math.min(359, Math.max(0, hsv.h + (dx || dy) * 2)) }))}>
        <span className={`${KNOB} top-1/2`} style={{ left: spot(hsv.h / 360), background: `hsl(${hsv.h} 100% 50%)` }} />
      </div>
      {/* fixed height: the error and the light-colour note come and go without resizing the pop-up */}
      <div className="flex h-[88px] w-full items-start gap-[24px]">
        <div className="w-[208px] shrink-0">
          <LabeledField label="Colour code" helperTone={bad ? 'error' : 'muted'} helper={bad ? 'Use a code like #1F8A84' : undefined}>
            <TextField value={typed ?? value.toUpperCase()} placeholder="#1F8A84"
              onChange={v => { setTyped(v); const hex = cleanHex(v); if (hex) onChange(hex) }}
              prefix={<span className="size-[24px] shrink-0 rounded-full" style={{ background: value }} />}
              inputProps={{ 'aria-label': 'Colour code', 'aria-invalid': bad, maxLength: 7, spellCheck: false, autoCapitalize: 'none', onFocus: e => e.currentTarget.select(), onBlur: () => setTyped(null) }} />
          </LabeledField>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
          <LabeledField label="Shades made for your store">
            <div className="flex h-[16px] w-full overflow-hidden rounded-full">{storeShades(value).map((s, i) => <span key={i} className="flex-1 transition-colors duration-200" style={{ background: s }} />)}</div>
          </LabeledField>
          <p aria-hidden={!isTooLight(value)} className={`flex items-center gap-[8px] whitespace-nowrap text-body-small leading-[1.2] text-secondary transition-opacity duration-200 ${isTooLight(value) ? '' : 'opacity-0'}`}>
            <span className="size-[16px] shrink-0 rounded-full" style={{ background: main }} />Light colour, so buttons use this shade
          </p>
        </div>
      </div>
    </div>
  )
}

export default function ColourPicker({ start, onUse, onClose }: { start: string; onUse: (hex: string) => void; onClose: () => void }) {
  const [hex, setHex] = useState(start)
  const use = () => { onUse(hex); onClose() }
  return (
    <StagePortal>
      <ModalShell width={560} fits title="Pick any colour" subtitle="Drag in the box and the bar, or type a colour code" onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<Button keys="Enter" onClick={use}>Use this colour</Button>} />}>
        {/* Enter on a half-typed code stays in the field, so its error stays on screen */}
        <div data-nodirty className="w-full" onKeyDown={e => {
          if (e.key !== 'Enter') return
          e.preventDefault(); e.stopPropagation()
          if ((e.target as Element).getAttribute('aria-invalid') !== 'true') use()
        }}>
          <Picker value={hex} onChange={setHex} />
        </div>
      </ModalShell>
    </StagePortal>
  )
}
