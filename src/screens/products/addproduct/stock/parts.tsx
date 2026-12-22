// Building blocks for the Stock & finish tabs. Generic pieces come from src/components/ui (Button, Kbd, Overlay,
// PopupFooter) and the Products agent's addproduct/parts (ScreenHeader, FieldLabel, TextField, Segmented, Chip,
// CloseButton); this file only adapts them and adds what those don't have (checkbox with the
// 4b/4c table look, radio, toggle, stacked pop-up shell with custom hints, Esc / Ctrl+Enter keys).
import { isCalendarOpen } from '../../../../components/ui/DateRangeModal'
import { useEffect, useRef, type ReactNode } from 'react'
import SharedCheckbox from '../../../../components/ui/Checkbox'
import { FrameBox, StagePortal } from '../../../../nav'
import UiButton from '../../../../components/ui/Button'
import { KBD_ENTER } from '../../../../components/ui/Kbd'
import UiOverlay from '../../../../components/ui/Overlay'
import PopupFooter from '../../../../components/ui/PopupFooter'
import { FieldLabel, TextField } from '../parts/fields'
import CloseButton from '../../../../components/ui/CloseButton'
import { useModalLayer } from '../../../../components/ui/ModalShell'
import { useExit } from '../../../../components/ui/useExit'
import { ic } from './assets'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- keyboard ---------- */
/** Esc / Ctrl+Enter handlers; only the top-most pop-up should pass active=true. */
export function useKeys(active: boolean, keys: { esc?: () => void; ctrlEnter?: () => void; enter?: () => void }) {
  const ref = useRef(keys)
  ref.current = keys
  useEffect(() => {
    if (!active) return
    const h = (e: KeyboardEvent) => {
      const k = ref.current
      if (isCalendarOpen()) return
      if (e.key === 'Escape' && k.esc) { e.preventDefault(); e.stopPropagation(); k.esc() }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && k.ctrlEnter) { e.preventDefault(); k.ctrlEnter() }
      else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && k.enter && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); k.enter() }
    }
    // capture phase: Add product listens to Esc in the bubble phase and was registered first, so a pop-up stacked
    // on it must take Esc before it does, or both close (and the draft is lost)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [active])
}

/* ---------- lines (Figma lines are 0-tall and paint 1px above their slot) ---------- */
export const Sep = ({ color = '#e4e4e4', className }: { color?: string; className?: string }) => (
  <div className={cx('relative h-0 w-full shrink-0', className)}>
    <div className="absolute inset-x-0 top-[-1px] h-px" style={{ background: color }} />
  </div>
)
/** Dotted row divider (Figma "Separator": #E4E4E4, dash 8 / gap 8), 0 tall like the Figma line. */
export const DotSep = () => (
  <div aria-hidden className="relative h-0 w-full shrink-0">
    <div className="absolute inset-x-0 top-[-1px] h-px bg-[repeating-linear-gradient(90deg,#e4e4e4_0_8px,transparent_8px_16px)]" />
  </div>
)
/** Dashed divider (Figma exports it as an SVG line). */
export const Dashed = ({ src = ic.dashLine }: { src?: string }) => (
  <div className="relative h-0 w-full shrink-0">
    <img alt="" src={src} className="absolute inset-x-0 top-[-1px] block h-px w-full" />
  </div>
)

/* ---------- typography ---------- */
export const Label = ({ text, optional, required }: { text: string; optional?: boolean; required?: boolean }) => (
  <FieldLabel optional={optional} required={required}>{text}</FieldLabel>
)

/* ---------- AP/Field ---------- */
type FieldProps = {
  label?: string; optional?: boolean; required?: boolean
  value: string; onChange?: (v: string) => void; placeholder?: string
  prefix?: string; suffix?: string; className?: string; autoFocus?: boolean
}
export function Field({ label, optional, required, value, onChange, placeholder, prefix, suffix, className, autoFocus }: FieldProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (autoFocus) ref.current?.querySelector('input')?.focus() }, [autoFocus])
  return (
    <div ref={ref} className={cx('flex flex-col gap-[4px] leading-[1.2]', className ?? 'w-full')}>
      {label && <Label text={label} optional={optional} required={required} />}
      <TextField value={value} onChange={onChange} placeholder={placeholder} prefix={prefix} className="flex-1"
        suffix={suffix && <span className="shrink-0 whitespace-nowrap text-[13px] text-[#8a8989]">{suffix}</span>} />
    </div>
  )
}

/* ---------- controls ---------- */
export { default as Toggle } from '../../../../components/ui/Toggle'
export type CheckState = 'checked' | 'unchecked' | 'indeterminate'
export function Checkbox({ state, onClick, size = 18 }: { state: CheckState; onClick?: () => void; size?: number }) {
  return <SharedCheckbox value={state === 'indeterminate' ? 'mixed' : state === 'checked'} onChange={onClick} size={size} />
}

export { default as Radio } from '../../../../components/ui/Radio'

/* ---------- PG/Button, hints ---------- */
/** Pop-ups over the Add product modal use the md button (10/20 padding, 14px / -0.42 label, Figma 4d–4h). */
export function Button({ children, variant = 'primary', size = 'md', onClick, icon }: {
  children: ReactNode; variant?: 'primary' | 'secondary' | 'danger'; size?: 'lg' | 'md'; onClick?: () => void; icon?: string
}) {
  return <UiButton variant={variant} size={size} onClick={onClick} icon={icon}>{children}</UiButton>
}
type Hint = { k?: string; enter?: boolean; label: string }
const toFooterHints = (hints: Hint[]) => hints.map(h => ({ k: h.k, icon: h.enter ? KBD_ENTER : undefined, label: h.label }))
const Footer = ({ hints, actions, divider = true }: { hints: Hint[]; actions: ReactNode; divider?: boolean }) => (
  <PopupFooter hints={toFooterHints(hints)} actions={actions} divider={divider} />
)

/* ---------- pop-up shell (rendered at Stage level) ---------- */
const Overlay = ({ onClick }: { onClick?: () => void }) => (
  <UiOverlay onClick={onClick} />
)

export function Popup({ x, y, w, title, subtitle, onClose, hints, actions, divider = true, children }: {
  x: number; y: number; w: number; title: string; subtitle: string; onClose: () => void
  hints: Hint[]; actions: ReactNode; divider?: boolean; children: ReactNode
}) {
  const [closing, close] = useExit(onClose)
  useModalLayer() // so Add product underneath doesn't close on the same Esc
  return (
    <StagePortal>
      {/* own layer, so the unsaved-changes guard forgets it when it closes */}
      <div className="absolute inset-0">
      <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
      <FrameBox>
      <div className={`${closing ? 'pop-out' : 'pop-in'} absolute flex flex-col gap-[24px] rounded-[28px] bg-white p-[24px]`} style={{ left: x, top: y, width: w }}>
        <div className="flex w-full items-center gap-[12px]">
          <div className="flex min-w-px flex-1 flex-col gap-[4px] whitespace-nowrap leading-[1.1]">
            <p className="text-[20px] font-medium tracking-[-0.4px] text-black">{title}</p>
            <p className="text-[12px] tracking-[-0.24px] text-[#757575]">{subtitle}</p>
          </div>
          <CloseButton onClick={close} />
        </div>
        {children}
        <Footer hints={hints} actions={actions} divider={divider} />
      </div>
      </FrameBox>
      </div>
    </StagePortal>
  )
}
