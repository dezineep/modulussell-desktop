// 3h Variant photos (x360 y125 w720) and 3h2 rows ticked → one upload for all of them.
// Figma draws 22px round checkboxes here; we use the house rounded-square Checkbox.
import { useRef, useState } from 'react'
import { SearchField } from '../../../../components/ui/Field'
import { Checkbox } from '../parts/fields'
import type { DraftVariant } from '../addProductState'
import { ic } from './assets'
import { DottedLine, PopBtn, Thumb, ValueChips, VarPopup } from './bits'
import { useSquareCrop } from '../../../../components/ui/SquareCrop'

type Filter = 'all' | 'none' | 'has'

export function VariantPhotosPopup({ variants, onUploadForIds, onClose, initialSelected }: {
  variants: DraftVariant[]; onUploadForIds: (ids: string[], img: string) => void; onClose: () => void; initialSelected?: string[]
}) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sel, setSel] = useState<Set<string>>(new Set(initialSelected))
  const has = variants.filter(v => v.img).length
  const shown = variants.filter(v => (filter === 'all' || (filter === 'has') === !!v.img) && v.attrs.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (id: string) => setSel(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  // Upload opens the file picker; the picked photo becomes the photo of those variants
  const fileRef = useRef<HTMLInputElement>(null)
  const pending = useRef<string[]>([])
  const upload = (ids: string[]) => { pending.current = ids; fileRef.current?.click() }
  const [cropEl, cropSquare] = useSquareCrop()
  const onFile = (f?: File) => {
    const ids = pending.current
    pending.current = []
    if (f && ids.length) cropSquare([f], ([url]) => onUploadForIds(ids, url))
  }
  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: `All ${variants.length}` }, { id: 'none', label: `No photo ${variants.length - has}` }, { id: 'has', label: `Has photo ${has}` },
  ]
  const n = sel.size
  const allOn = shown.length > 0 && shown.every(v => sel.has(v.id))

  return (
    <VarPopup width={720} title="Variant photos" onClose={onClose} submit={{ ctrl: true, run: close => (n ? upload([...sel]) : close()) }}
      subtitle={`${variants.length} variants · ${has} have a photo${n ? ` · ${n} selected` : ''}`}
      hints={[{ k: 'Esc', label: 'Close' }]}
      note={n ? `The same photos will be added to all ${n} selected variants` : undefined}
      actions={close => n
        ? <PopBtn keys="Ctrl Enter" onClick={() => upload([...sel])}>Upload photos for {n}</PopBtn>
        : <PopBtn keys="Ctrl Enter" onClick={close}>Done</PopBtn>}>
      <div className="flex w-full flex-col gap-[16px]">
        {cropEl}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden
            onChange={e => { onFile(e.target.files?.[0]); if (n) setSel(new Set()); e.target.value = '' }} />
        <SearchField size="popup" value={q} onChange={setQ} placeholder="Search variants" />
        <div className="flex gap-[4px]">
          {chips.map(c => (
            <button key={c.id} type="button" onClick={() => setFilter(c.id)}
              className={`press rounded-[15px] px-[16px] py-[8px] text-[12px] leading-[normal] ${filter === c.id ? 'bg-[#261f8e] font-medium text-white' : 'bg-[rgba(38,31,142,0.05)] text-[#261f8e]'}`}>{c.label}</button>
          ))}
        </div>
        <div className="flex h-[460px] w-full flex-col gap-[4px] overflow-y-auto slim-scrollbar edge-bar">
          <div className="flex w-full items-center gap-[12px] py-[4px]">
            <Checkbox value={allOn ? true : n ? 'mixed' : false} onChange={() => setSel(allOn ? new Set() : new Set(shown.map(v => v.id)))} />
            {n ? (
              <p key="n" className="row-in text-[14px] leading-[normal]">
                <span className="font-medium text-[#261f8e]">{n} of {variants.length} selected</span>{' '}
                <button type="button" onClick={() => setSel(new Set())} className="text-[#261f8e] underline">Clear selection</button>
              </p>
            ) : (
              <p key="0" className="row-in text-[14px] leading-[normal] text-[#2b2b2b]">
                Add photos to each variant, or pick only the ones without{' '}
                <button type="button" onClick={() => setSel(new Set(variants.filter(v => !v.img).map(v => v.id)))} className="font-medium text-[#261f8e] underline">Select Only Imageless</button>
              </p>
            )}
          </div>
          {shown.map(v => (
            <div key={v.id} className="row-in flex flex-col">
              <DottedLine />
              <div className="flex w-full items-center gap-[12px] py-[16px]">
                <Checkbox value={sel.has(v.id)} onChange={() => toggle(v.id)} />
                <Thumb src={v.img} size={48} />
                <div className="flex min-w-px flex-1 flex-col gap-[8px]">
                  <ValueChips values={v.attrs} />
                  <p className="text-[12px] leading-[normal] text-[#8a8989]">{v.img ? '1 photo' : 'No photo · uses main photo'}</p>
                </div>
                {!n && (
                  <button type="button" onClick={() => upload([v.id])}
                    className="press add-in flex h-[40px] shrink-0 items-center gap-[8px] rounded-[20px] border border-[#e4e4e4] bg-white pl-[12px] pr-[16px] text-[13px] leading-[normal] text-[#7d7d7d] hover:border-[#261f8e]">
                    <img alt="" src={ic.upload} className="block size-[18px]" />Upload
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </VarPopup>
  )
}
