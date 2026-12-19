// − value + pill for settings values (text size, width, days…). Same look and Hugeicons as the Qty Input stepper.
// Keyboard: focus it (click or Tab), then ← ↓ lower and → ↑ raise; the arrow caps show while it is focused.
import { Keys } from './Kbd'
const MINUS = '/figma/53926041-9842-414f-b64d-29b2e05add22.svg'
const PLUS = '/figma/5e031b61-de27-4366-a451-1876f43fbf57.svg'
const BTN = 'press flex size-[32px] items-center justify-center rounded-full hover:bg-[rgba(38,31,142,0.06)]'

export default function Stepper({ value, onMinus, onPlus, label = 'value' }: { value: string; onMinus: () => void; onPlus: () => void; label?: string }) {
  return (
    <div data-stepper tabIndex={0} role="spinbutton" aria-label={label} aria-valuetext={value} aria-keyshortcuts="ArrowLeft ArrowRight"
      onKeyDown={e => {
        const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0
        if (!d) return
        e.preventDefault(); e.stopPropagation()
        ;(d < 0 ? onMinus : onPlus)()
      }}
      className="group relative flex h-[40px] w-[160px] shrink-0 items-center justify-between rounded-full bg-white px-[4px] shadow-[inset_0_0_0_1.5px_#c4c4c4] outline-none focus-visible:shadow-[inset_0_0_0_2px_#261f8e] focus:shadow-[inset_0_0_0_2px_#261f8e]">
      <span className="pointer-events-none absolute right-full mr-[8px] hidden group-focus:flex"><Keys k={['←', '→']} /></span>
      <button type="button" onClick={onMinus} tabIndex={-1} aria-label={`Less ${label}`} className={BTN}><img alt="" className="block size-[16px]" src={MINUS} /></button>
      <span className="text-[14px] font-semibold text-[#261f8e]">{value}</span>
      <button type="button" onClick={onPlus} tabIndex={-1} aria-label={`More ${label}`} className={BTN}><img alt="" className="block size-[16px]" src={PLUS} /></button>
    </div>
  )
}
