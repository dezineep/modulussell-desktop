// The input fields for the whole app.
// TextField: form field (white, 2px #c4c4c4 border (Figma 1.5px; browsers round 1.5 down to 1), r20, p16, 16px; 2px navy border on focus; #8c8c8c placeholder), optional prefix/suffix.
// SelectField: field that opens a picker (value + arrow-down). UnitField: small number box with a unit.
// InlineInput: compact input inside tables and rows (r10, 14px).
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

export const imgArrowDown = '/figma/3a36bb9d-32f1-418a-8ea6-7b891cb3067e.svg'
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** AP/Field input box: white, 2px #c4c4c4 border (Figma 1.5px; browsers round 1.5 down to 1), r20, p16, 16px text. Optional prefix (₹ / icon) and suffix. */
export function TextField({ value, onChange, placeholder, prefix, suffix, className = '', inputClass = '', inputRef, inputProps }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; prefix?: ReactNode; suffix?: ReactNode; className?: string; inputClass?: string
  inputRef?: Ref<HTMLInputElement>
  /** extra native input props (readOnly, inputMode, onBlur, onKeyDown, autoFocus…) */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'placeholder' | 'className'>
}) {
  return (
    <label className={`bg-white border-2 border-[#c4c4c4] flex gap-[8px] items-center overflow-clip p-[16px] rounded-[20px] w-full focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e] ${className}`}>
      {typeof prefix === 'string' ? <span className="font-normal leading-[1.2] text-[#261f8e] text-[16px]">{prefix}</span> : prefix}
      <input ref={inputRef} {...inputProps} value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)}
        className={`flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-[#2b2b2b] text-[16px] tracking-[-0.32px] placeholder:text-[#8c8c8c] ${inputClass}`} />
      {suffix}
    </label>
  )
}

/** Dropdown-looking field (value + arrow-down). */
export function SelectField({ value, icon, muted, className = '', py = 'py-[16px]', onClick }: { value: ReactNode; icon?: string; muted?: boolean; className?: string; py?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`bg-white border-2 border-[#c4c4c4] hover:border-[#261f8e] transition-colors flex gap-[8px] items-center px-[16px] ${py} rounded-[20px] w-full ${className}`}>
      {icon && <img alt="" className="block size-[20px] shrink-0" src={icon} />}
      <p className={`flex-1 min-w-0 font-normal leading-[1.2] text-[16px] text-left ${muted ? 'text-[#8c8c8c]' : 'text-[#2b2b2b]'}`}>{value}</p>
      <img alt="" className="block size-[18px] shrink-0" src={imgArrowDown} />
    </button>
  )
}

/** Small inline numeric box with unit (Bulk ranges: "2 kg", "39 ₹ off / kg"). r16, h48, p14. */
export function UnitField({ value, onChange, unit, width, placeholder }: { value: string; onChange?: (v: string) => void; unit: string; width: number; placeholder?: string }) {
  return (
    <label className="bg-white border-2 border-[#c4c4c4] flex gap-[6px] h-[48px] items-center overflow-clip p-[14px] rounded-[16px] shrink-0 leading-[1.2] focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e]" style={{ width }}>
      <input value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)} className="flex-1 min-w-0 bg-transparent outline-none font-normal text-[#2b2b2b] text-[16px] placeholder:text-[#8c8c8c]" />
      <span className="font-normal text-[#8a8989] text-[13px] whitespace-nowrap">{unit}</span>
    </label>
  )
}

/** Small inline input used in tables / rows (rounded 10–16, 14–15px text). */
export function InlineInput({ value, onChange, placeholder, suffix, className, textClass = 'text-[14px]', danger, bare }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; suffix?: string
  className?: string; textClass?: string; danger?: boolean; bare?: boolean
}) {
  return (
    <div className={cx('flex min-w-px items-center gap-[6px] overflow-clip leading-[normal]',
      bare ? '' : 'border-2 border-[#c4c4c4] bg-white focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e]', className ?? 'flex-1 rounded-[10px] px-[12px] py-[8px]')}>
      <input value={value} placeholder={placeholder} readOnly={!onChange} onChange={e => onChange?.(e.target.value)}
        className={cx('min-w-px flex-1 bg-transparent p-0 leading-[normal] outline-none placeholder:text-[#8c8c8c]', textClass, danger ? 'text-[#d92d20]' : 'text-black')} />
      {suffix && <span className="shrink-0 whitespace-nowrap text-[12px] text-[#8b8b8b]">{suffix}</span>}
    </div>
  )
}

/** Search box (pg-icon/search-01). size "page" = toolbar search (h51, 18px icon); "popup" = inside pop-ups and dropdowns (py14, 20px icon).
 *  Width comes from `className` (default full width). `trailing` sits at the right end (e.g. mic). */
export function SearchField({ value, onChange, placeholder, size = 'page', className = 'w-full', inputRef, autoFocus, trailing, ariaLabel, onEnter }: {
  value?: string; onChange?: (v: string) => void; placeholder: string; size?: 'page' | 'popup'; className?: string
  inputRef?: Ref<HTMLInputElement>; autoFocus?: boolean; trailing?: ReactNode; ariaLabel?: string; onEnter?: () => void
}) {
  const page = size === 'page'
  return (
    <label className={cx('flex shrink-0 cursor-text items-center gap-[8px] rounded-[20px] border-2 border-[#c4c4c4] bg-white px-[16px] transition-colors focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e]',
      page ? 'h-[51px]' : 'py-[14px]', className)}>
      <img alt="" className={cx('block shrink-0', page ? 'size-[18px]' : 'size-[20px]')} src="/icons/search.svg" />
      <input ref={inputRef} autoFocus={autoFocus} value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder} aria-label={ariaLabel ?? placeholder}
        onKeyDown={onEnter && (e => { if (e.key === 'Enter') onEnter() })}
        className="min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-[1.2] tracking-[-0.16px] text-[#2b2b2b] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c]" />
      {trailing}
    </label>
  )
}
