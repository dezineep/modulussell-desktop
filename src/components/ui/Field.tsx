// The input fields for the whole app.
// TextField: form field, desktop size (44px tall, r14, 16px text, 2px #c4c4c4 border, navy on focus, #8c8c8c placeholder), optional prefix/suffix.
// FIELD_BOX: the same box for hand-built fields, so every field has one height.
// SelectField: field that opens a picker (value + arrow-down). UnitField: small number box with a unit.
// InlineInput: compact input inside tables and rows (r10, 14px).
import { useEffect, useRef, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import Kbd from './Kbd'

const imgArrowDown = '/figma/3a36bb9d-32f1-418a-8ea6-7b891cb3067e.svg'
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** The field box. Desktop is 44px tall, close to the 41px buttons; the 55px mobile field is a finger size. */
export const FIELD_BOX = 'h-[44px] rounded-[14px] border-2 border-input-border bg-surface px-[16px] text-body-large leading-[1.2]'
/** The same field, but it grows when what is inside wraps (value pills). */
export const FIELD_BOX_GROW = 'min-h-[44px] rounded-[14px] border-2 border-input-border bg-surface focus-within:border-input-border-focus'

/** Field sizes. md = form fields; sm = rows of several fields (Product details, Other units): same size, thin light border. */
type FieldSize = 'md' | 'sm'
const FIELD_SIZE: Record<FieldSize, string> = {
  md: FIELD_BOX,
  sm: 'h-[44px] rounded-[14px] border border-neutral-300 bg-surface px-[16px] text-body-large leading-[1.2]',
}

/** AP/Field input box. Optional prefix (₹ / icon) and suffix. */
export function TextField({ value, onChange, placeholder, prefix, suffix, size = 'md', className = '', inputClass = '', inputRef, inputProps }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; prefix?: ReactNode; suffix?: ReactNode; size?: FieldSize; className?: string; inputClass?: string
  inputRef?: Ref<HTMLInputElement>
  /** extra native input props (readOnly, inputMode, onBlur, onKeyDown, autoFocus…) */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'placeholder' | 'className'> & { /** see useFormScan */ 'data-scan-hold'?: string; 'data-scan-strict'?: string }
}) {
  return (
    <label className={`flex gap-[8px] items-center overflow-clip w-full focus-within:border-input-border-focus ${FIELD_SIZE[size]} ${className}`}>
      {typeof prefix === 'string' ? <span className="font-normal leading-[1.2] text-brand text-body-large">{prefix}</span> : prefix}
      <input ref={inputRef} {...inputProps} value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)}
        className={`flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-input-text text-body-large placeholder:text-input-placeholder ${inputClass}`} />
      {suffix}
    </label>
  )
}

/** Dropdown-looking field (value + arrow-down). */
export function SelectField({ value, icon, muted, open, size = 'md', className = '', onClick }: { value: ReactNode; icon?: string; muted?: boolean; /** its list is showing */ open?: boolean; size?: FieldSize; className?: string; onClick?: () => void }) {
  return (
    <button type="button" aria-expanded={open} onClick={onClick} className={`hover:border-brand focus-visible:border-input-border-focus outline-none transition-colors flex gap-[8px] items-center w-full ${FIELD_SIZE[size]} ${open ? '!border-brand' : ''} ${className}`}>
      {icon && <img alt="" className="block size-[20px] shrink-0" src={icon} />}
      <p className={`flex-1 min-w-0 font-normal leading-[1.2] text-body-large text-left ${muted ? 'text-input-placeholder' : 'text-input-text'}`}>{value}</p>
      <img alt="" className={`block size-[18px] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} src={imgArrowDown} />
    </button>
  )
}

/** Small inline numeric box with unit (Bulk ranges: "2 kg", "39 ₹ off / kg"). */
export function UnitField({ value, onChange, unit, width, placeholder }: { value: string; onChange?: (v: string) => void; unit: string; width: number; placeholder?: string }) {
  return (
    <label className={`${FIELD_BOX} flex shrink-0 items-center gap-[8px] overflow-clip focus-within:border-input-border-focus`} style={{ width }}>
      <input value={value} placeholder={placeholder} onChange={e => onChange?.(e.target.value)} className="flex-1 min-w-0 bg-transparent outline-none font-normal text-input-text text-body-large placeholder:text-input-placeholder" />
      <span className="font-normal text-muted text-body-small-plus whitespace-nowrap">{unit}</span>
    </label>
  )
}

/** Compact field inside a table row (40px, r10). Money by default: ₹, digits and one dot. `error` turns it red and says why, right under it; `warn` only says it. */
export function InlineInput({ value, onChange, onClick, label, placeholder, prefix = '₹', suffix, invalid, error, warn, inputProps }: {
  value: string; onChange?: (v: string) => void; onClick?: () => void; label: string; placeholder?: string; prefix?: string; suffix?: ReactNode; invalid?: boolean; error?: string; warn?: string
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'placeholder' | 'className'> & { 'data-price'?: string }
}) {
  const bad = invalid || !!error, off = inputProps?.disabled
  return (
    <div className="relative w-full min-w-px">
    <label onClick={onClick} className={cx('flex h-[40px] w-full min-w-px items-center gap-[4px] overflow-clip rounded-[10px] border-2 px-[8px] transition-colors',
      off ? 'cursor-default' : onClick ? 'cursor-pointer' : 'cursor-text',
      off ? 'border-default bg-neutral-50' : bad ? 'border-input-border-error bg-surface' : 'border-input-border bg-surface hover:border-brand/50 focus-within:border-input-border-focus')}>
      {prefix && <span className="shrink-0 text-body-large leading-[normal] text-muted">{prefix}</span>}
      <input aria-label={label} aria-invalid={bad || undefined} inputMode="decimal" autoComplete="off" {...inputProps} value={value} placeholder={placeholder}
        onChange={e => onChange?.(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))}
        className={cx('w-full min-w-px flex-1 bg-transparent text-body-large leading-[normal] text-ink caret-brand outline-none placeholder:text-input-placeholder', onClick && 'cursor-pointer')} />
      {suffix}
    </label>
    {(error || warn) && <p role={error ? 'alert' : 'status'} className={cx('absolute left-0 top-full whitespace-nowrap pt-[4px] text-body-small leading-[12px]', error ? 'text-danger' : 'text-warning-710')}>{error || warn}</p>}
    </div>
  )
}

/** Search box (pg-icon/search-01). size "page" = toolbar search (h51, 18px icon); "popup" = inside pop-ups and dropdowns (44px, like the form fields).
 *  Width comes from `className` (default full width). `trailing` sits at the right end (e.g. mic). */
/** Search bar: lighter than form fields, same 1px #e4e4e4 border as the toolbar buttons beside it (category, date);
 *  soft navy on hover, navy while focused. */
export function SearchField({ value, onChange, placeholder, size = 'page', className = 'w-full', inputRef, autoFocus, trailing, ariaLabel, onEnter }: {
  value?: string; onChange?: (v: string) => void; placeholder: string; size?: 'page' | 'popup'; className?: string
  inputRef?: Ref<HTMLInputElement>; autoFocus?: boolean; trailing?: ReactNode; ariaLabel?: string; onEnter?: () => void
}) {
  const page = size === 'page'
  // Every search bar shows a / cap, and / focuses it (not while typing text; with a pop-up open, only the one in the top pop-up).
  // With text in it, every search bar shows a × that clears it. On a page Esc clears too, and once empty Esc lets go of the box;
  // in a pop-up Esc closes the pop-up.
  const own = useRef<HTMLInputElement | null>(null)
  const setRef = (el: HTMLInputElement | null) => {
    own.current = el
    if (typeof inputRef === 'function') inputRef(el)
    else if (inputRef) (inputRef as { current: HTMLInputElement | null }).current = el
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement, el = own.current
      if (e.key !== '/' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !el || t.closest('input:not([inputmode="decimal"], [inputmode="numeric"]), textarea, [contenteditable]')) return
      const menu = document.querySelector('[data-menu]')
      if (page ? document.querySelector('[aria-modal], [data-overlay]') : menu && !menu.contains(el)) return
      const top = [...document.querySelectorAll('[data-overlay]')].pop()
      if (top && el.compareDocumentPosition(top) & Node.DOCUMENT_POSITION_FOLLOWING) return // another pop-up is over this one
      e.preventDefault(); el.focus()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [page])
  const clear = useRef(() => {})
  clear.current = () => onChange?.('')
  const filled = !!value && !!onChange
  useEffect(() => {
    if (!page || !filled) return
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[aria-modal], [data-overlay], [data-popup], [data-menu], [role="menu"], [role="listbox"]')) return
      setTimeout(() => { if (!e.defaultPrevented) clear.current() }) // ticked rows, the marked row and Back use Esc first
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [page, filled])
  return (
    <label className={cx('group/search flex shrink-0 cursor-text items-center gap-[8px] border border-default bg-surface px-[16px] transition-colors hover:not-focus-within:border-brand/50 focus-within:border-brand',
      page ? 'h-[51px] rounded-[20px]' : 'h-[44px] rounded-[14px]', className)}>
      {/* masked so it takes the text colour: placeholder grey while empty, text colour once typed in */}
      <span aria-hidden className={cx('block shrink-0 bg-neutral-490 transition-colors [mask:url(/icons/search.svg)_center/contain_no-repeat] group-has-[input:not(:placeholder-shown)]/search:bg-neutral-900 size-[18px]')} />
      <input data-nodirty ref={setRef} autoFocus={autoFocus} value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder} aria-label={ariaLabel ?? placeholder}
        onKeyDown={e => {
          if (e.key === 'Enter') onEnter?.()
          if (page && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (filled) clear.current(); else e.currentTarget.blur() }
        }}
        className={cx('min-w-0 flex-1 bg-transparent font-normal leading-[1.2] text-input-text caret-brand outline-none placeholder:text-input-placeholder', page ? 'text-body-large' : 'text-body-large')} />
      {trailing ?? (page && <>
        <span className="flex group-focus-within/search:hidden"><Kbd>/</Kbd></span>
        <button type="button" tabIndex={-1} data-kbd onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); if (filled) clear.current(); else own.current?.blur() }}
          className="press hidden shrink-0 items-center gap-[4px] text-body-small leading-[16px] text-slate-540 group-focus-within/search:flex">
          <Kbd>Esc</Kbd>{filled ? 'Clear' : 'Deselect'}
        </button>
      </>)}
      {!page && !trailing && <span className="flex group-focus-within/search:hidden"><Kbd>/</Kbd></span>}
      {filled && (
        <button type="button" aria-label="Clear search" title="Clear" onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); clear.current(); own.current?.focus() }}
          className="press -mr-[8px] flex size-[32px] shrink-0 items-center justify-center rounded-full hover:bg-neutral-90">
          <img alt="" className="block size-[18px]" src="/icons/close.svg" />
        </button>
      )}
    </label>
  )
}
