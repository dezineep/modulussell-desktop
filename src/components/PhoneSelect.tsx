// Phone number field that opens the shop's saved numbers (mobile "Select Phone No." 1633:12332): pick one, or Add new.
// The list is the one in Store info › Contact; a number added here is saved there too.
// Keys: Enter / Space opens · ↑ ↓ move · Enter picks · N adds · Esc goes back. `data-menu` keeps the page's own keys quiet.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MAX_PHONES, PHONE_ERROR, digitsOf, isLandline, isPhone, prettyPhone } from '../data/phone'
import { addPhone, useSettingsState } from '../screens/settings/settingsState'
import Button from './ui/Button'
import DottedLine from './ui/DottedLine'
import { SelectField, TextField } from './ui/Field'
import Kbd from './ui/Kbd'
import Radio from './ui/Radio'
import { markDirty } from './ui/discardGuard'

export default function PhoneSelect({ value, onChange, label, icon, buy }: {
  value: string; onChange: (phone: string) => void; label: string; icon: string
  /** on a BUY themed form "Change" is BUY red */
  buy?: boolean
}) {
  const { contactPhone, contactUse, otherPhones } = useSettingsState().storeDetails
  const picked = digitsOf(value)
  const saved = [{ d: digitsOf(contactPhone), use: contactUse ?? 'Main number' }, ...otherPhones.map(p => ({ d: digitsOf(p.number), use: p.use }))].filter(p => p.d)
  // the number in use stays in the list even after it was removed from Contact
  const rows = saved.some(p => p.d === picked) || !picked ? saved : [...saved, { d: picked, use: undefined }]
  const canAdd = saved.length < MAX_PHONES

  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState(false)
  const [hi, setHi] = useState(0)
  const [up, setUp] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  const show = () => { setHi(Math.max(0, rows.findIndex(p => p.d === picked))); setAdding(false); setUp(false); setOpen(true) }
  const close = () => { setOpen(false); box.current?.querySelector('button')?.focus() }
  const pick = (d: string) => { if (d !== picked) { onChange(prettyPhone(d)); markDirty(box.current) } close() }
  const startAdd = () => { setDraft(''); setError(false); setAdding(true) }
  const saveNew = () => {
    if (!isPhone(draft)) return setError(true)
    if (!rows.some(p => p.d === draft)) addPhone(prettyPhone(draft))
    pick(draft)
  }

  // no room below: open upwards
  useLayoutEffect(() => {
    const m = menu.current?.getBoundingClientRect(), b = box.current?.getBoundingClientRect()
    if (open && m && b && m.bottom > window.innerHeight - 16 && b.top > window.innerHeight - b.bottom) setUp(true)
  }, [open, adding])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const onButton = adding && e.target instanceof HTMLButtonElement
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (e.key === 'Escape') { if (adding) setAdding(false); else close() }
      else if (adding) { if (e.key !== 'Enter' || onButton) return; saveNew() }
      else if (e.key === 'Tab') return setOpen(false)
      else if (d) setHi(i => (i + d + rows.length) % rows.length)
      else if (e.key === 'Enter' || e.key === ' ') pick(rows[hi].d)
      else if (e.key.toLowerCase() === 'n' && canAdd) startAdd()
      else return
      e.preventDefault(); e.stopImmediatePropagation()
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => { window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('keydown', onKey, true) }
  })

  return (
    <div ref={box} role="group" aria-label={label} className="relative w-full">
      <SelectField icon={icon} onClick={() => (open ? setOpen(false) : show())} className={open ? 'border-brand!' : ''}
        value={<span className="flex items-center justify-between gap-[8px]">
          <span className="truncate">{picked ? prettyPhone(picked) : value}</span>
          <span className={`shrink-0 text-body-medium font-medium ${buy ? 'text-buy' : 'text-brand'}`}>Change</span>
        </span>} />
      {open && (
        <div ref={menu} data-menu data-nodirty className={`pop-in absolute left-0 z-30 flex w-full flex-col gap-[8px] rounded-[16px] border border-default bg-surface ${adding ? 'p-[16px]' : 'p-[8px]'} shadow-[0_8px_24px_--alpha(var(--color-black)/12%)] ${up ? 'bottom-[calc(100%+4px)]' : 'top-[calc(100%+4px)]'}`}>
          {adding && <div className="flex flex-col gap-[4px] leading-[1.2]">
            <p className="text-body-large font-medium text-ink">Add new number</p>
            <p className="text-body-small text-muted">Also saved in your Contact details</p>
          </div>}
          {adding ? (
            <div className="flex flex-col gap-[4px]">
              <TextField value={draft} onChange={v => { setDraft(digitsOf(v)); setError(false) }} placeholder="10-digit number" prefix={isLandline(draft) ? undefined : '+91'}
                inputProps={{ autoFocus: true, inputMode: 'tel', 'aria-label': 'New phone number', 'aria-invalid': error }} />
              {error && <p role="alert" className="text-body-small leading-[1.2] text-danger">{PHONE_ERROR}</p>}
              <div className="flex justify-end gap-[8px] pt-[4px]">
                <Button size="md" variant="secondary" keys="Esc" onClick={() => setAdding(false)}>Back</Button>
                <Button size="md" keys="Enter" onClick={saveNew}>Save number</Button>
              </div>
            </div>
          ) : (
            <div role="listbox" aria-label={label} className="flex flex-col gap-[4px]">
              {rows.map((p, i) => (
                <Fragment key={p.d}>
                  {i > 0 && <div className="px-[8px]"><DottedLine /></div>}
                  <button type="button" role="option" aria-selected={p.d === picked} onMouseEnter={() => setHi(i)} onClick={() => pick(p.d)}
                    className={`flex min-h-[40px] items-center gap-[8px] rounded-[12px] p-[8px] text-left ${i === hi ? 'bg-brand-tint' : ''}`}>
                    <span className="min-w-0 flex-1 truncate text-body-large leading-[1.2] text-default">{prettyPhone(p.d)}</span>
                    {p.use && <span className="shrink-0 text-body-small leading-[1.2] text-muted">{p.use}</span>}
                    <Radio on={p.d === picked} />
                  </button>
                </Fragment>
              ))}
              <div className="px-[8px]"><DottedLine /></div>
              {canAdd ? (
                <button type="button" onClick={startAdd} className="press flex min-h-[40px] items-center gap-[8px] rounded-[12px] p-[8px] text-left text-body-large font-medium leading-[1.2] text-brand hover:bg-brand/4">
                  <img alt="" className="block size-[16px]" src="/icons/add-16.svg" /><span className="flex-1">Add another number</span><Kbd>N</Kbd>
                </button>
              ) : <p className="p-[8px] text-body-small text-muted">You can save up to {MAX_PHONES} numbers</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
