// The two on/off switches in the app.
// Toggle: navy 44×24 switch (settings rows, More details, Offers, Delivery…).
// BuyToggle: "Feature on BUY" switch in the store's BUY colour, with the BUY mark (65px).
import { BuyMark } from './BuyImg'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export default function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx('relative h-[24px] w-[44px] shrink-0 rounded-[999px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2', on ? 'bg-brand' : 'bg-neutral-300')}>
      <span className={cx('absolute top-[2px] size-[20px] rounded-[10px] bg-surface shadow-[0px_1px_2px_0px_--alpha(var(--color-black)/10%)] transition-[left] duration-200 ease-[cubic-bezier(.3,.7,.2,1)]', on ? 'left-[22px]' : 'left-[2px]')} />
    </button>
  )
}

/** disabled: greyed out and can't be turned on (e.g. a variant with no stock, Figma D1c) */
export function BuyToggle({ on = true, onChange, disabled, label }: { on?: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange?.(!on)}
      className={`flex flex-col items-start p-[4px] rounded-[20px] shrink-0 w-[65px] transition-colors duration-200 disabled:cursor-not-allowed ${disabled ? 'bg-neutral-270 opacity-40' : on ? 'bg-buy' : 'bg-neutral-200'}`}>
      {/* knob glides 24px (65 - 2x4 padding - 33 knob) */}
      <div className={`bg-surface drop-shadow-[0px_1px_1px_--alpha(var(--color-black)/10%)] flex items-start px-[8px] py-[4px] rounded-[16px] transition-transform duration-200 ease-[cubic-bezier(.3,.7,.2,1)] ${on && !disabled ? 'translate-x-[24px]' : ''}`}>
        <BuyMark />
      </div>
    </button>
  )
}
