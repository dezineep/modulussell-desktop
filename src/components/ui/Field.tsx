// The input fields for the whole app.
// TextField: form field (white, 2px #c4c4c4 border (Figma 1.5px; browsers round 1.5 down to 1), r20, p16, 16px; 2px navy border on focus; #8c8c8c placeholder), optional prefix/suffix.
// SelectField: field that opens a picker (value + arrow-down). UnitField: small number box with a unit.
// InlineInput: compact input inside tables and rows (r10, 14px).
import { useEffect, useRef, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import Kbd from './Kbd'

const imgArrowDown = '/figma/3a36bb9d-32f1-418a-8ea6-7b891cb3067e.svg'
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** Field sizes. md = form fields; sm = rows of several fields (Product details, Other units): 46px tall, r14, thin light border. */
type FieldSize = 'md' | 'sm'
const FIELD_SIZE: Record<FieldSize, string> = {
  md: 'border-2 border-[#c4c4c4] px-[16px] rounded-[20px]',
  sm: 'h-[46px] border border-[#d4d4d4] px-[16px] rounded-[14px]',
}

/** AP/Field input box: white, 2px #c4c4c4 border (Figma 1.5px; browsers round 1.5 down to 1), r20, p16, 16px text. Optional prefix (₹ / icon) and suffix. */
export function TextField({ value, onChange, placeholder, prefix, suffix, size = 'md', className = '', inputClass = '', inputRef, inputProps }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; prefix?: ReactNode; suffix?: ReactNode; size?: FieldSize; className?: string; inputClass?: string
  inputRef?: Ref<HTMLInputElement>
  /** extra native input props (readOnly, inputMode, onBlur, onKeyDown, autoFocus…) */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'placeholder' | 'className'>
}) {
  return (
    <label className={`bg-white flex gap-[8px] items-center overflow-clip w-full focus-within:border-[#261f8e] ${FIELD_SIZE[size]} ${size === 'md' ? 'py-[16px]' : ''} ${className}`}>
      {typeof prefix === 'string' ? <span className="font-normal leading-[1.2] text-[#261f8e] text-[16px]">{prefix}</span> : prefix}
      <input ref={inputRef} {...inputProps} value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)}
        className={`flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-[#2b2b2b] text-[16px] tracking-[-0.32px] placeholder:text-[#8c8c8c] ${inputClass}`} />
      {suffix}
    </label>
  )
}

/** Dropdown-looking field (value + arrow-down). */
export function SelectField({ value, icon, muted, size = 'md', className = '', py = 'py-[16px]', onClick }: { value: ReactNode; icon?: string; muted?: boolean; size?: FieldSize; className?: string; py?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`bg-white hover:border-[#261f8e] focus-visible:border-[#261f8e] outline-none transition-colors flex gap-[8px] items-center w-full ${FIELD_SIZE[size]} ${size === 'md' ? py : ''} ${className}`}>
      {icon && <img alt="" className="block size-[20px] shrink-0" src={icon} />}
      <p className={`flex-1 min-w-0 font-normal leading-[1.2] text-[16px] text-left ${muted ? 'text-[#8c8c8c]' : 'text-[#2b2b2b]'}`}>{value}</p>
      <img alt="" className="block size-[18px] shrink-0" src={imgArrowDown} />
    </button>
  )
}

/** Small inline numeric box with unit (Bulk ranges: "2 kg", "39 ₹ off / kg"). r16, h48, p14. */
export function UnitField({ value, onChange, unit, width, placeholder }: { value: string; onChange?: (v: string) => void; unit: string; width: number; placeholder?: string }) {
  return (
    <label className="bg-white border-2 border-[#c4c4c4] flex gap-[6px] h-[48px] items-center overflow-clip p-[14px] rounded-[16px] shrink-0 leading-[1.2] focus-within:border-[#261f8e]" style={{ width }}>
      <input value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)} className="flex-1 min-w-0 bg-transparent outline-none font-normal text-[#2b2b2b] text-[16px] placeholder:text-[#8c8c8c]" />
      <span className="font-normal text-[#8a8989] text-[13px] whitespace-nowrap">{unit}</span>
    </label>
  )
}

/** Search box (pg-icon/search-01). size "page" = toolbar search (h51, 18px icon); "popup" = inside pop-ups and dropdowns (py14, 20px icon).
 *  Width comes from `className` (default full width). `trailing` sits at the right end (e.g. mic). */
/** Search bar: lighter than form fields, same 1px #e4e4e4 border as the toolbar buttons beside it (category, date);
 *  soft navy on hover, navy while focused. */
export function SearchField({ value, onChange, placeholder, size = 'page', className = 'w-full', inputRef, autoFocus, trailing, ariaLabel, onEnter }: {
  value?: string; onChange?: (v: string) => void; placeholder: string; size?: 'page' | 'popup'; className?: string
  inputRef?: Ref<HTMLInputElement>; autoFocus?: boolean; trailing?: ReactNode; ariaLabel?: string; onEnter?: () => void
}) {
  const page = size === 'page'
  // Every page search bar shows a / cap, and / focuses it (not while typing or with a pop-up open); while selected it shows Esc Deselect
  const own = useRef<HTMLInputElement | null>(null)
  const setRef = (el: HTMLInputElement | null) => {
    own.current = el
    if (typeof inputRef === 'function') inputRef(el)
    else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = el
  }
  useEffect(() => {
    if (!page) return
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || t.closest('input, textarea, [contenteditable]') || document.querySelector('[aria-modal], [data-overlay]')) return
      e.preventDefault(); own.current?.focus()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [page])
  return (
    <label className={cx('group/search flex shrink-0 cursor-text items-center gap-[8px] rounded-[20px] border border-[#e4e4e4] bg-white px-[16px] transition-colors hover:not-focus-within:border-[#261f8e]/50 focus-within:border-[#261f8e]',
      page ? 'h-[51px]' : 'py-[14px]', className)}>
      {/* masked so it takes the text colour: placeholder grey while empty, text colour once typed in */}
      <span aria-hidden className={cx('block shrink-0 bg-[#8c8c8c] transition-colors [mask:url(/icons/search.svg)_center/contain_no-repeat] group-has-[input:not(:placeholder-shown)]/search:bg-[#2b2b2b]', page ? 'size-[18px]' : 'size-[20px]')} />
      <input data-nodirty ref={setRef} autoFocus={autoFocus} value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder} aria-label={ariaLabel ?? placeholder}
        onKeyDown={e => {
          if (e.key === 'Enter') onEnter?.()
          // Esc leaves the page search box (the text stays), so the list shortcuts work again
          if (page && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.currentTarget.blur() }
        }}
        className="min-w-0 flex-1 bg-transparent text-[16px] font-normal leading-[1.2] tracking-[-0.16px] text-[#2b2b2b] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c]" />
      {trailing ?? (page && <>
        <span className="flex group-focus-within/search:hidden"><Kbd>/</Kbd></span>
        <button type="button" tabIndex={-1} data-kbd onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); own.current?.blur() }}
          className="press hidden shrink-0 items-center gap-[4px] text-[12px] leading-[16px] text-[#737380] group-focus-within/search:flex">
          <Kbd>Esc</Kbd>Deselect
        </button>
      </>)}
    </label>
  )
}
