// 3c Apply MRP (x480 y355 w480) and 3d Delete variants (x500 y388 w440).
import { useState } from 'react'
import { PopBtn, VarPopup } from './bits'

export function ApplyValuePopup({ title, subtitle, label, prefix, suffix, ctaLabel, placeholder, onApply, onClose }: {
  title: string; subtitle: string; label: string; prefix?: string; suffix?: string; ctaLabel: string; placeholder?: string
  onApply: (val: string) => void; onClose: () => void
}) {
  const [val, setVal] = useState('')
  const ok = val.trim() !== ''
  return (
    <VarPopup x={480} y={355} width={480} title={title} subtitle={subtitle} onClose={onClose}
      actions={close => <>
        <PopBtn variant="secondary" onClick={close}>Cancel</PopBtn>
        <PopBtn disabled={!ok} onClick={() => { onApply(val.trim()); close() }}>{ctaLabel}</PopBtn>
      </>}>
      <div className="flex w-full flex-col gap-[16px]">
        <div className="flex w-full flex-col gap-[8px]">
          <p className="text-[12px] font-medium leading-[normal] text-[#646464]">{label}</p>
          <label className="flex w-full items-center gap-[8px] rounded-[20px] border-2 border-[#c4c4c4] bg-white p-[16px] focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e]">
            {prefix && <span className="text-[16px] font-medium text-[#261f8e]">{prefix}</span>}
            <input autoFocus value={val} inputMode="numeric" placeholder={placeholder}
              onChange={e => setVal(e.target.value.replace(/[^\d.]/g, ''))}
              onKeyDown={e => { if (e.key === 'Enter' && ok) { onApply(val.trim()); onClose() } }}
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
    <VarPopup x={500} y={388} width={440} title={`Delete ${what}?`} subtitle={names.join(', ')} onClose={onClose}
      actions={close => <>
        <PopBtn variant="secondary" onClick={close}>Cancel</PopBtn>
        <PopBtn variant="danger" onClick={() => { onDelete(); close() }}>Delete {what}</PopBtn>
      </>}>
      <p className="w-full text-[14px] leading-[1.4] text-[#424242]">
        {n === 1 ? 'This variant, with its MRP and stock, will be removed' : 'These variants, with their MRP and stock, will be removed'} from this product. This can't be undone.
      </p>
    </VarPopup>
  )
}
