// 3c Apply MRP (x480 y355 w480) and 3d Delete variants (x500 y388 w440).
import { useState } from 'react'
import { PopBtn, VarPopup } from './bits'

export function ApplyValuePopup({ title, subtitle, label, prefix, suffix, ctaLabel, placeholder, onApply, onClose }: {
  title: string; subtitle: string; label: string; prefix?: string; suffix?: string; ctaLabel: string; placeholder?: string
  onApply: (val: string) => void; onClose: () => void
}) {
  const [val, setVal] = useState('')
  const ok = val.trim() !== ''
  const apply = (close: () => void) => { if (ok) { onApply(val.trim()); close() } }
  return (
    <VarPopup width={480} title={title} subtitle={subtitle} onClose={onClose} submit={{ run: apply }}
      actions={close => <>
        <PopBtn variant="secondary" keys="Esc" onClick={close}>Cancel</PopBtn>
        <PopBtn keys="Enter" disabled={!ok} onClick={() => apply(close)}>{ctaLabel}</PopBtn>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full flex-col gap-[8px]">
          <p className="text-[12px] font-medium leading-[normal] text-[#646464]">{label}</p>
          <label className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] flex w-full items-center gap-[8px] focus-within:border-[#261f8e]">
            {prefix && <span className="text-[14px] font-medium text-[#261f8e]">{prefix}</span>}
            <input autoFocus value={val} inputMode="numeric" placeholder={placeholder}
              onChange={e => setVal(e.target.value.replace(/[^\d.]/g, ''))}
              className="min-w-px flex-1 bg-transparent text-[16px] leading-[normal] text-black caret-[#261f8e] outline-none placeholder:text-[#8c8c8c]" />
            {suffix && <span className="text-[14px] text-[#8a8989]">{suffix}</span>}
          </label>
        </div>
        <p className="text-[12px] leading-[normal] text-[#8a8989]">Change any one later by typing on its row.</p>
      </div>
    </VarPopup>
  )
}

export function DeleteVariantsPopup({ names, onDelete, onClose }: { names: string[]; onDelete: () => void; onClose: () => void }) {
  const n = names.length
  const what = n === 1 ? 'variant' : `${n} variants`
  return (
    <VarPopup width={440} title={`Delete ${what}?`} subtitle={names.join(', ')} onClose={onClose} submit={{ run: close => { onDelete(); close() } }}
      actions={close => <>
        <PopBtn variant="secondary" keys="Esc" onClick={close}>Cancel</PopBtn>
        <PopBtn variant="danger" keys="Enter" onClick={() => { onDelete(); close() }}>Delete {what}</PopBtn>
      </>}>
      <p className="w-full text-[14px] leading-[1.4] text-[#424242]">
        {n === 1 ? 'This variant, with its MRP and stock, will be removed' : 'These variants, with their MRP and stock, will be removed'} from this product. This can't be undone.
      </p>
    </VarPopup>
  )
}
