// The two on/off switches in the app.
// Toggle: navy 44×24 switch (settings rows, More details, Offers, Delivery…).
// BuyToggle: red "Feature on BUY" switch with the BUY mark (65px).
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export default function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={cx('relative h-[24px] w-[44px] shrink-0 rounded-[999px] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#261f8e] focus-visible:ring-offset-2', on ? 'bg-[#261f8e]' : 'bg-[#d1d1d1]')}>
      <span className={cx('absolute top-[2px] size-[20px] rounded-[10px] bg-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.1)] transition-[left] duration-200 ease-[cubic-bezier(.3,.7,.2,1)]', on ? 'left-[22px]' : 'left-[2px]')} />
    </button>
  )
}

const imgToggleA = '/figma/183dc3da-5ae7-4c45-ae35-6ab374f346f4.svg'
const imgToggleB = '/figma/a29f0221-ac09-457c-a321-abe43472252f.svg'
const imgToggleC = '/figma/7343a8ed-da9f-4c82-a50b-efc4cd7be8dc.svg'

/** disabled: greyed out and can't be turned on (e.g. a variant with no stock, Figma D1c) */
export function BuyToggle({ on = true, onChange, disabled, label }: { on?: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange?.(!on)}
      className={`flex flex-col items-start p-[4px] rounded-[20px] shrink-0 w-[65px] transition-colors duration-200 disabled:cursor-not-allowed ${disabled ? 'bg-[#d9d9d9] opacity-40' : on ? 'bg-[#a52226]' : 'bg-[#e4e4e4]'}`}>
      {/* knob glides 24px (65 - 2x4 padding - 33 knob) */}
      <div className={`bg-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.1)] flex items-start px-[8px] py-[4px] rounded-[16px] transition-transform duration-200 ease-[cubic-bezier(.3,.7,.2,1)] ${on && !disabled ? 'translate-x-[24px]' : ''}`}>
        <div className="relative h-[13.997px] w-[16.993px]">
          <img alt="" className="absolute left-0 top-0 h-[13.997px] w-[16.993px]" src={imgToggleB} />
          <img alt="" className="absolute left-[4px] top-[2.77px] h-[7.76px] w-[8.744px]" src={imgToggleA} />
          <img alt="" className="absolute left-[9.94px] top-[7.51px] h-[2.401px] w-[2.428px]" src={imgToggleC} />
        </div>
      </div>
    </button>
  )
}
