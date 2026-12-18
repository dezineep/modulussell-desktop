// Variants 3 (table) and 3b (rows ticked → bulk bar). Figma 3297:39128 / 3315:39396.
import type { ReactNode } from 'react'
import { SearchField } from '../../../../components/ui/Field'
import { Checkbox } from '../parts/fields'
import type { DraftVariant } from '../addProductState'
import { ic } from './assets'
import { DottedLine, Thumb, ValueChips } from './bits'

export type BulkKind = 'mrp' | 'stock' | 'barcode' | 'image' | 'delete'

const BULK: { kind: BulkKind; label: string; icon: string }[] = [
  { kind: 'mrp', label: 'MRP', icon: ic.rupee },
  { kind: 'stock', label: 'Stock', icon: ic.packageIc },
  { kind: 'barcode', label: 'Barcode', icon: ic.barcode },
  { kind: 'image', label: 'Image', icon: ic.imageUpload },
  { kind: 'delete', label: 'Delete', icon: ic.trash16 },
]

function Pill({ onClick, children, label }: { onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="press add-in flex shrink-0 items-center gap-[4px] rounded-[20px] border border-[#e5e5e5] bg-white px-[16px] py-[8px] text-[12px] font-medium leading-[1.2] text-[#646464] hover:border-[#261f8e]">
      {children}
    </button>
  )
}

/** Inline cell input (r10, px12 py8, 14px). Zero stock turns the box and number red. */
function CellInput({ value, onChange, suffix, danger, label }: { value: string; onChange: (v: string) => void; suffix?: string; danger?: boolean; label: string }) {
  return (
    <label className={`flex min-w-px flex-1 items-center gap-[8px] overflow-clip rounded-[10px] border bg-white px-[12px] py-[8px] focus-within:border-[#261f8e] focus-within:shadow-[0_0_0_1px_#261f8e] ${danger ? 'border-[#f0bebe]' : 'border-[#e4e4e4]'}`}>
      <input aria-label={label} value={value} inputMode="numeric" placeholder="Add"
        onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))}
        className={`w-full min-w-px flex-1 bg-transparent text-[14px] leading-[normal] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c] ${danger ? 'text-[#d62828]' : 'text-black'}`} />
      {suffix && <span className="shrink-0 whitespace-nowrap text-[12px] leading-[normal] text-[#8a8989]">{suffix}</span>}
    </label>
  )
}

export default function VariantList({ variants, total, search, setSearch, selected, setSelected, onUpdate, onBulk, onDeleteRow, onEditAttrs }: {
  variants: DraftVariant[]
  total: number
  search: string
  setSearch: (s: string) => void
  selected: Set<string>
  setSelected: (s: Set<string>) => void
  onUpdate: (id: string, p: Partial<DraftVariant>) => void
  onBulk: (k: BulkKind) => void
  onDeleteRow: (id: string) => void
  onEditAttrs: () => void
}) {
  const allOn = variants.length > 0 && variants.every(v => selected.has(v.id))
  const someOn = variants.some(v => selected.has(v.id))
  const toggle = (id: string) => { const n = new Set(selected); if (n.has(id)) n.delete(id); else n.add(id); setSelected(n) }
  const toggleAll = () => setSelected(allOn ? new Set() : new Set([...selected, ...variants.map(v => v.id)]))

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <SearchField size="popup" value={search} onChange={setSearch} placeholder="Search variants" />

      {selected.size ? (
        <div key="bulk" className="row-in flex w-full items-center justify-between gap-[8px]">
          <div className="flex items-center gap-[8px]">
            <button type="button" aria-label="Clear selection" onClick={() => setSelected(new Set())}
              className="press flex shrink-0 items-center rounded-[50px] border border-[#e5e5e5] bg-white px-[16px] py-[8px] hover:border-[#261f8e]">
              <img alt="" src={ic.clearX} className="block size-[18px]" />
            </button>
            <div className="flex flex-col text-[12px] font-medium leading-[1.4] text-[#424242]">
              <p>{total} Variants</p>
              <p key={selected.size} className="check-in">{selected.size} selected</p>
            </div>
          </div>
          <div className="stagger flex items-center gap-[8px]">
            {BULK.map(b => (
              <Pill key={b.kind} onClick={() => onBulk(b.kind)}>
                <img alt="" src={b.icon} className="block size-[16px]" />
                {b.label}
              </Pill>
            ))}
          </div>
        </div>
      ) : (
        <div key="count" className="row-in flex w-full items-start gap-[8px] text-[14px] font-medium leading-[1.2]">
          <p className="min-w-px flex-1 text-[#424242]">{total} Variants</p>
          <button type="button" onClick={onEditAttrs} className="whitespace-nowrap text-[#261f8e] hover:underline">Edit attributes</button>
          <button type="button" onClick={toggleAll} className="whitespace-nowrap text-[#261f8e] underline">Select</button>
        </div>
      )}

      <div className="flex w-full flex-col">
        <div className="flex w-full items-center gap-[12px] py-[12px] text-[12px] font-medium leading-[normal] text-[#8a8989]">
          <span className="flex w-[18px] shrink-0"><Checkbox value={allOn ? true : someOn ? 'mixed' : false} onChange={toggleAll} /></span>
          <p className="min-w-px flex-1">Variant</p>
          <p className="w-[160px] shrink-0">MRP</p>
          <p className="w-[140px] shrink-0">Stock</p>
          <span className="w-[62px] shrink-0" />
        </div>
        {variants.map(v => (
          <div key={v.id} className="row-in flex w-full flex-col">
            <DottedLine />
            <div className={`flex w-full items-center gap-[12px] py-[12px]`}>
              <span className="flex w-[18px] shrink-0"><Checkbox value={selected.has(v.id)} onChange={() => toggle(v.id)} /></span>
              <div className="flex min-w-px flex-1 items-center gap-[12px] overflow-clip">
                <Thumb src={v.img} />
                <ValueChips values={v.attrs} />
              </div>
              <div className="flex w-[160px] shrink-0">
                <CellInput label={`MRP for ${v.attrs.join(' / ')}`} value={v.mrp ? `₹${v.mrp}` : ''} onChange={x => onUpdate(v.id, { mrp: x })} />
              </div>
              <div className="flex w-[140px] shrink-0">
                <CellInput label={`Stock for ${v.attrs.join(' / ')}`} value={v.stock} suffix="pcs" danger={v.stock !== '' && Number(v.stock) === 0} onChange={x => onUpdate(v.id, { stock: x })} />
              </div>
              <div className="flex shrink-0 items-center justify-end gap-[12px] pl-[16px]">
                <button type="button" aria-label="Delete variant" onClick={() => onDeleteRow(v.id)} className="press flex shrink-0 rounded-[6px] hover:bg-[rgba(226,0,19,0.08)]">
                  <img alt="" src={ic.trash18} className="block size-[18px]" />
                </button>
                <span className="flex shrink-0 items-center rounded-[42px]"><img alt="" src={ic.chevron16} className="block size-[16px]" /></span>
              </div>
            </div>
          </div>
        ))}
        {variants.length === 0 && (
          <>
            <DottedLine />
            <p className="row-in py-[24px] text-center text-[14px] text-[#8a8989]">No variant matches “{search}”</p>
          </>
        )}
      </div>
    </div>
  )
}
