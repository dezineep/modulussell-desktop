// 03m · 03n · 03o — Pick items · Variant picker for many-variant products (Figma 4962:110695, 4965:110931, 4965:112717).
// List of variants with filter chips + search; quantities are a draft until "Add to bill". Reopening shows what is already in the bill.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { SearchField } from '../../components/ui/Field'
import { KbdHint, KBD_ENTER } from '../../components/ui/Kbd'
import { ItemAction, Modal, ModalHeader, useKeys } from './parts'
import { rupees, variantKey, type Cart, type Product } from './data'

export function VariantTags({ tags, hit }: { tags: string[]; hit?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-[4px]">
      {tags.map(t => (
        <span key={t} className={`rounded-[30px] px-[8px] py-[4px] text-[10px] font-medium leading-[1.2] ${hit && t.toLowerCase().includes(hit) ? 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'bg-[#f3f3f3] text-[#2b2b2b]'}`}>{t}</span>
      ))}
    </div>
  )
}

export default function VariantPickerModal({ p, cart, onClose, onApply }: { p: Product; cart: Cart; onClose: () => void; onApply: (qty: Record<string, number>) => void }) {
  const variants = p.variants ?? []
  const [draft, setDraft] = useState<Record<string, number>>(() =>
    Object.fromEntries(variants.map((_, i) => [variantKey(p.id, i), cart[variantKey(p.id, i)]?.qty ?? 0])))
  const [chip, setChip] = useState('All')
  // the list keeps the height of the full ("All") list, so filtering never makes the pop-up jump
  const listRef = useRef<HTMLDivElement>(null)
  const [listH, setListH] = useState<number>()
  useLayoutEffect(() => { if (listRef.current) setListH(Math.min(420, Math.max(120, listRef.current.scrollHeight))) }, [])
  const [query, setQuery] = useState('')

  const chips = useMemo(() => {
    const m = new Map<string, number>()
    variants.forEach(v => m.set(v.tags[0], (m.get(v.tags[0]) ?? 0) + 1))
    return [['All', variants.length] as const, ...m.entries()]
  }, [variants])
  // Figma 4962:111827 / 4965:113845 (mobile VS2–VS4): "In bill · N" chip shows only the variants picked so far
  const keys = variants.map((_, i) => variantKey(p.id, i))
  const inBill = keys.filter(k => draft[k] > 0).length
  const inCart = keys.filter(k => (cart[k]?.qty ?? 0) > 0).length
  const active = chip === 'In bill' && !inBill ? 'All' : chip
  const q = query.trim().toLowerCase()
  const shown = variants.map((v, i) => ({ v, key: variantKey(p.id, i) }))
    .filter(({ v, key }) => (active === 'All' || (active === 'In bill' ? draft[key] > 0 : v.tags[0] === active)) && (!q || v.tags.join(' ').toLowerCase().includes(q)))

  const set = (k: string, n: number) => setDraft(d => ({ ...d, [k]: Math.max(0, n) }))
  const priceOf = (k: string) => variants[Number(k.split('~')[1])].price
  const items = Object.values(draft).reduce((s, n) => s + n, 0)
  const total = Object.entries(draft).reduce((s, [k, n]) => s + n * priceOf(k), 0)
  const changed = variants.some((_, i) => (cart[variantKey(p.id, i)]?.qty ?? 0) !== draft[variantKey(p.id, i)])
  const apply = () => { if (changed) onApply(draft) }
  useKeys({ Escape: onClose, Enter: apply })

  return (
    <Modal width={720} gap={16} onClose={onClose}>
      <ModalHeader title={p.name} subtitle={inCart ? `${inCart} ${inCart === 1 ? 'variant' : 'variants'} in bill · change or add more` : `${variants.length} variants · most sold first`} onClose={onClose} />
      <SearchField value={query} onChange={setQuery} placeholder="Search variants · e.g. kesar 500 g" className="w-full" />
      <div className="flex flex-wrap gap-[8px]">
        {(inBill ? [['In bill', inBill] as const, ...chips] : chips).map(([c, n]) => (
          <button key={c} type="button" onClick={() => setChip(c)}
            className={`press rounded-[30px] border px-[12px] py-[8px] text-[12px] font-medium leading-[1.2] transition-colors ${active === c ? 'border-transparent bg-[rgba(38,31,142,0.1)] text-[#261f8e]' : 'border-[#e4e4e4] bg-white text-[#2b2b2b] hover:border-[#c4c4c4]'}`}>
            {c} · {n}
          </button>
        ))}
      </div>
      <div ref={listRef} style={{ height: listH }} className="flex max-h-[420px] min-h-[120px] w-full shrink-0 flex-col overflow-y-auto no-scrollbar">
        {shown.length === 0 && <p className="py-[24px] text-center text-[14px] text-[#8b8b8b]">No variant matches “{query}”</p>}
        {shown.map(({ v, key }, i) => {
          const n = draft[key]
          return (
            <div key={key} className={`flex w-full items-center gap-[16px] py-[16px] ${i > 0 ? 'border-t border-dashed border-[#e4e4e4]' : ''}`}>
              <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
                <VariantTags tags={v.tags} hit={q || undefined} />
                <p className="text-[14px] leading-[1.2] text-[#2b2b2b]"><span className="font-semibold">{rupees(v.price)}</span><span className="text-[12px] text-[#8b8b8b]"> · {v.stock} in stock</span></p>
              </div>
              <div className="flex flex-col items-end gap-[4px]">
                <ItemAction line={n ? { qty: n, unit: v.price } : undefined} onAdd={() => set(key, 1)} onDec={() => set(key, n - 1)} onInc={() => set(key, n + 1)} />
                {n > 0 && <span className="text-[11px] font-semibold text-[#261f8e]">{rupees(n * v.price)}</span>}
              </div>
            </div>
          )
        })}
      </div>
      <div className="h-px w-full border-t border-dashed border-[#e4e4e4]" />
      <div className="flex w-full items-center gap-[16px]">
        <div className="flex flex-1 items-center gap-[16px]">
          <KbdHint k="Esc" label="Close" />
          <KbdHint icon={KBD_ENTER} label="Add to bill" />
        </div>
        <Button size="md" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button size="md" disabled={!changed} onClick={apply}>{items ? `Add ${items} items · ${rupees(total)}` : 'Update bill'}</Button>
      </div>
    </Modal>
  )
}
