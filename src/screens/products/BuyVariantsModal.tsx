// Feature on BUY · choose variants (mobile D1c 3912:34578). Opened from the product pop-up's
// "Variants featured on BUY" row. A variant with no stock can't be turned on.
// Keys: ↑ ↓ move, Space turns the row on/off, / search, Ctrl Enter save, Esc back.
import { useEffect, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { SearchField } from '../../components/ui/Field'
import { BuyToggle } from '../../components/ui/Toggle'
import type { Product, VariantOption } from './data'

type Props = {
  product: Pick<Product, 'name' | 'unit' | 'img'>
  variants: VariantOption[]
  onSave: (variants: VariantOption[]) => void
  /** a variant with no stock: go straight to adding it; `list` = what was turned on or off so far */
  onAddStock: (list: VariantOption[]) => void
  onClose: () => void
}

export default function BuyVariantsModal({ product: p, variants, onSave, onAddStock, onClose }: Props) {
  const [list, setList] = useState(variants)
  const [q, setQ] = useState('')
  const [cur, setCur] = useState(0)
  const unit = p.unit === 'pc' ? 'pcs' : p.unit

  const ready = list.filter(v => v.stock > 0)
  const needStock = list.length - ready.length
  const allOn = ready.length > 0 && ready.every(v => v.featuredOnBuy)
  const shown = list.filter(v => !q.trim() || v.label.toLowerCase().includes(q.trim().toLowerCase()))

  const set = (id: string, on: boolean) => setList(l => l.map(v => (v.id === id && v.stock > 0 ? { ...v, featuredOnBuy: on } : v)))
  const setAll = (on: boolean) => setList(l => l.map(v => (v.stock > 0 ? { ...v, featuredOnBuy: on } : v)))
  const save = () => { onSave(list); onClose() }

  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); save(); return }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const typing = (e.target as HTMLElement | null)?.tagName === 'INPUT'
    // row 0 is "Turn on all ready variants", then one row per shown variant
    const rows = shown.length + 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setCur(c => Math.min(rows - 1, c + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCur(c => Math.max(0, c - 1)) }
    else if ((e.key === ' ' || e.code === 'KeyF') && !typing) {
      e.preventDefault()
      if (cur === 0) setAll(!allOn)
      else { const v = shown[cur - 1]; if (v && v.stock <= 0) onAddStock(list); else if (v) set(v.id, !v.featuredOnBuy) }
    }
  }
  useEffect(() => {
    const k = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => { setCur(c => Math.min(c, shown.length)) }, [shown.length])

  const hi = (i: number) => (cur === i ? 'bg-[rgba(38,31,142,0.04)]' : '')

  return (
    <ModalShell width={560} onClose={onClose} zClass="z-[60]"
      title="Feature on BUY"
      subtitle={`${p.name} · ${list.length} variants`}
      footer={<PopupFooter hints={[{ k: ['↑', '↓'], label: 'Move' }, { k: 'Space', label: 'Turn on/off' }]}
        actions={<Button size="md" keys="Ctrl Enter" onClick={save}>Save</Button>} />}>
      <div className="flex w-full flex-col gap-[16px]">
        <SearchField size="popup" value={q} onChange={setQ} placeholder="Search variants" />

        <div className={`flex w-full items-center gap-[8px] rounded-[12px] px-[8px] py-[4px] ${hi(0)}`} onMouseEnter={() => setCur(0)}>
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <p className="text-[14px] font-medium text-black">Turn on all ready variants</p>
            <p className="text-[12px] text-[#757575]">
              {ready.length} of {list.length} ready{needStock > 0 ? ` · ${needStock} need${needStock === 1 ? 's' : ''} stock` : ''}
            </p>
          </div>
          <BuyToggle on={allOn} disabled={!ready.length} label="Turn on all ready variants" onChange={setAll} />
        </div>

        <DottedLine />

        <div className="flex w-full flex-col">
          {shown.length === 0 && <p className="py-[16px] text-center text-[14px] text-[#757575]">No variant matches “{q}”</p>}
          {shown.map((v, i) => {
            const noStock = v.stock <= 0
            const off = v.mrp && v.mrp > v.price ? Math.round(((v.mrp - v.price) / v.mrp) * 100) : 0
            return (
              <div key={v.id}>
                {i > 0 && <DottedLine />}
                <div className={`flex w-full items-center gap-[16px] rounded-[12px] px-[8px] py-[16px] ${hi(i + 1)} ${noStock ? 'cursor-pointer' : ''}`}
                  onMouseEnter={() => setCur(i + 1)} onClick={noStock ? () => onAddStock(list) : undefined}
                  role={noStock ? 'button' : undefined} aria-label={noStock ? `Add stock for ${v.label}` : undefined}>
                  {v.img ?? p.img
                    ? <img alt="" className="size-[48px] shrink-0 rounded-[12px] object-cover" src={(v.img ?? p.img)!} />
                    : <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[#eeedf8]"><img alt="" src="/icons/package.svg" className="size-[24px]" /></span>}
                  <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
                    <div className="flex gap-[8px]">
                      {v.attrs.map(a => (
                        <span key={a} className="rounded-[8px] bg-[#f2f2f6] px-[8px] py-[4px] text-[12px] font-medium leading-[1.2] text-[#424242]">{a}</span>
                      ))}
                    </div>
                    {noStock
                      ? <p className="text-[12px] leading-[1.2] text-[#e20013]">No stock · <span className="underline underline-offset-2">add stock</span> to turn on</p>
                      : <p className="truncate text-[12px] leading-[1.2] text-[#8a8989]">{v.price > 0 ? `₹${v.price}` : 'No price yet'}{off ? ` · ${off}% off` : ''}  |  {v.stock} {unit}</p>}
                  </div>
                  <BuyToggle on={v.featuredOnBuy && !noStock} disabled={noStock} label={`${v.label} on BUY`} onChange={on => set(v.id, on)} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </ModalShell>
  )
}
