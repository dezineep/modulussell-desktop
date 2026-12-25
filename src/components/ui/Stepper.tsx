// − value + pill for settings values (text size, width, days…). Same look and Hugeicons as the Qty Input stepper.
// Keyboard: focus it (click or Tab), then ← lowers and → raises; the arrow caps show while it is focused.
import { Keys } from './Kbd'
const MINUS = '/figma/53926041-9842-414f-b64d-29b2e05add22.svg'
const PLUS = '/figma/5e031b61-de27-4366-a451-1876f43fbf57.svg'
const BTN = 'press flex size-[32px] items-center justify-center rounded-full hover:bg-brand/6'

export default function Stepper({ value, onMinus, onPlus, name, label = name?.toLowerCase() ?? 'value', disabled }: { value: string; onMinus: () => void; onPlus: () => void; /** its name inside the pill, when nothing beside it says it */ name?: string; label?: string; disabled?: boolean }) {
  return (
    <div data-stepper tabIndex={disabled ? -1 : 0} role="spinbutton" aria-label={label} aria-valuetext={value} aria-disabled={disabled || undefined} aria-keyshortcuts="ArrowLeft ArrowRight"
      onKeyDown={e => {
        if (disabled) return
        const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
        if (!d) return
        e.preventDefault(); e.stopPropagation()
        ;(d < 0 ? onMinus : onPlus)()
      }}
      className={`group relative flex h-[40px] shrink-0 items-center justify-between rounded-full bg-surface pr-[4px] ${name ? 'w-[164px] pl-[16px]' : 'w-[160px] pl-[4px]'} shadow-[inset_0_0_0_1.5px_var(--color-neutral-330)] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-brand)] focus:shadow-[inset_0_0_0_2px_var(--color-brand)]`}>
      {name ? <span className="text-body-medium font-medium text-secondary">{name}</span>
        : <span className="pointer-events-none absolute right-full mr-[8px] hidden group-focus:flex"><Keys k={['←', '→']} /></span>}
      <button type="button" disabled={disabled} onClick={onMinus} tabIndex={-1} aria-label={`Less ${label}`} className={BTN}><img alt="" className="block size-[16px]" src={MINUS} /></button>
      <span className="text-body-medium font-semibold text-brand">{value}</span>
      <button type="button" disabled={disabled} onClick={onPlus} tabIndex={-1} aria-label={`More ${label}`} className={BTN}><img alt="" className="block size-[16px]" src={PLUS} /></button>
    </div>
  )
}
