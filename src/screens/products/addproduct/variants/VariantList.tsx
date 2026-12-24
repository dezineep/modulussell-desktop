// Variants 3 (table) and 3b (rows ticked → bulk bar). Figma 3297:39128 / 3315:39396.
import Rolling from '../../../../components/ui/Rolling'
import { SelectSwap } from '../../../../components/ui/SelectMotion'
import type { ReactNode } from 'react'
import { SearchField } from '../../../../components/ui/Field'
import { Checkbox } from '../parts/fields'
import { KbdHint } from '../../../../components/ui/Kbd'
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
      className="press add-in flex shrink-0 items-center gap-[4px] rounded-[20px] border border-[#c4c4c4] bg-white px-[16px] py-[8px] text-[12px] font-medium leading-[1.2] text-[#646464] hover:border-[#261f8e]">
      {children}
    </button>
  )
}

/** Inline cell input (r10, px12 py8, 14px). Zero stock turns the box and number red. */
function CellInput({ value, onChange, suffix, danger, label }: { value: string; onChange: (v: string) => void; suffix?: string; danger?: boolean; label: string }) {
  return (
    <label className={`flex min-w-px flex-1 items-center gap-[8px] overflow-clip rounded-[10px] border bg-white px-[12px] py-[8px] focus-within:border-[#261f8e] ${danger ? 'border-[#f0bebe]' : 'border-[#e4e4e4]'}`}>
      <input aria-label={label} value={value} inputMode="numeric" placeholder="Add"
        onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))}
        className={`w-full min-w-px flex-1 bg-transparent text-[16px] leading-[normal] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c] ${danger ? 'text-[#d62828]' : 'text-black'}`} />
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
  // Spreadsheet keys: ↑↓ / Enter same field in the next row (↑ from row 1 → search). On a row, plain letters
  // (the MRP / stock fields take numbers only, so letters never need typing): X tick this row, A tick all, and
  // with rows ticked M / T / B / I = bulk MRP / Stock / Barcode / Image. No Alt: Alt letters don't reach the page on the owner's machine.
  const BULK_KEYS: Record<string, BulkKind> = { KeyM: 'mrp', KeyT: 'stock', KeyB: 'barcode', KeyI: 'image' }
  const focusCell = (row: number, cell: string, box: HTMLElement) =>
    box.querySelector<HTMLInputElement>(`[data-vrow="${row}"] [data-vcell="${cell}"] input`)?.focus()
  const onKeys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const box = e.currentTarget, el = e.target as HTMLElement
    const rowEl = el.closest<HTMLElement>('[data-vrow]'), cell = el.closest<HTMLElement>('[data-vcell]')?.dataset.vcell
    const i = rowEl ? Number(rowEl.dataset.vrow) : -1
    const run = (f: () => void) => { e.preventDefault(); e.stopPropagation(); f() }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (i >= 0) {
      if (e.code === 'KeyX') return run(() => toggle(variants[i].id))
      if (e.code === 'KeyA') return run(toggleAll)
      if (BULK_KEYS[e.code] && selected.size) return run(() => onBulk(BULK_KEYS[e.code]))
    }
    if (el.closest('[data-vsearch-wrap]') && (e.key === 'ArrowDown' || e.key === 'Enter') && variants.length) return run(() => focusCell(0, 'mrp', box))
    if (!cell) return
    if (e.key === 'ArrowDown' || e.key === 'Enter') { if (i < variants.length - 1) run(() => focusCell(i + 1, cell, box)); return }
    if (e.key === 'ArrowUp') return run(() => (i > 0 ? focusCell(i - 1, cell, box) : box.querySelector<HTMLInputElement>('[data-vsearch-wrap] input')?.focus()))
  }

  return (
    <div className="flex w-full flex-col gap-[16px]" onKeyDown={onKeys}>
      <span data-vsearch-wrap className="flex w-full"><SearchField size="popup" value={search} onChange={setSearch} placeholder="Search variants" /></span>

      <SelectSwap on={selected.size > 0}>{selected.size ? (
        <div className="flex w-full items-center justify-between gap-[8px]">
          <div className="flex items-center gap-[8px]">
            <button type="button" aria-label="Clear selection" onClick={() => setSelected(new Set())}
              className="press flex shrink-0 items-center rounded-[50px] border border-[#c4c4c4] bg-white px-[16px] py-[8px] hover:border-[#261f8e]">
              <img alt="" src={ic.clearX} className="block size-[18px]" />
            </button>
            <div className="flex flex-col text-[12px] font-medium leading-[1.4] text-[#424242]">
              <p>{total} Variants</p>
              <p><Rolling>{`${selected.size} selected`}</Rolling></p>
            </div>
          </div>
          <div className="flex items-center gap-[8px]">
            {BULK.map(b => (
              <Pill key={b.kind} onClick={() => onBulk(b.kind)}>
                <img alt="" src={b.icon} className="block size-[16px]" />
                {b.label}
              </Pill>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex w-full items-start gap-[8px] text-[14px] font-medium leading-[1.2]">
          <p className="min-w-px flex-1 text-[#424242]">{total} Variants</p>
          <button type="button" onClick={onEditAttrs} className="whitespace-nowrap text-[#261f8e] hover:underline">Edit attributes</button>
          <button type="button" onClick={toggleAll} className="whitespace-nowrap text-[#261f8e] underline">Select</button>
        </div>
      )}</SelectSwap>

      <div className="flex w-full flex-col">
        <div className="flex w-full items-center gap-[12px] py-[12px] text-[12px] font-medium leading-[normal] text-[#8a8989]">
          <span className="flex w-[18px] shrink-0"><Checkbox value={allOn ? true : someOn ? 'mixed' : false} onChange={toggleAll} /></span>
          <p className="min-w-px flex-1">Variant</p>
          <p className="w-[160px] shrink-0">MRP</p>
          <p className="w-[140px] shrink-0">Stock</p>
          <span className="w-[62px] shrink-0" />
        </div>
        {variants.map((v, i) => (
          <div key={v.id} data-vrow={i} className="row-in flex w-full flex-col">
            <DottedLine />
            <div className="group/vrow -mx-[8px] flex w-[calc(100%+16px)] items-center gap-[12px] rounded-[12px] px-[8px] py-[12px] focus-within:bg-[#eeedfb]">
              <span className="relative flex w-[18px] shrink-0">
                <Checkbox value={selected.has(v.id)} onChange={() => toggle(v.id)} />
                <span aria-hidden className="pointer-events-none absolute left-0 -top-[12px] hidden h-[16px] items-center justify-center whitespace-nowrap rounded-[4px] bg-[#261f8e] px-[4px] text-[10px] font-medium leading-none text-white group-focus-within/vrow:flex">X</span>
              </span>
              <div className="flex min-w-px flex-1 items-center gap-[12px] overflow-clip">
                <Thumb src={v.img} />
                <ValueChips values={v.attrs} />
              </div>
              <div data-vcell="mrp" className="flex w-[160px] shrink-0">
                <CellInput label={`MRP for ${v.attrs.join(' / ')}`} value={v.mrp ? `₹${v.mrp}` : ''} onChange={x => onUpdate(v.id, { mrp: x })} />
              </div>
              <div data-vcell="stock" className="flex w-[140px] shrink-0">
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
        {variants.length > 0 && (
          <div data-kbd className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] pt-[12px]">
            <KbdHint k={['↑', '↓']} label="Row" />
            <KbdHint k={['X']} label="Select row" />
            <KbdHint k={['A']} label="Select all" />
            {selected.size > 0 && <>
              <KbdHint k={['M']} label="MRP" />
              <KbdHint k={['T']} label="Stock" />
              <KbdHint k={['B']} label="Barcode" />
              <KbdHint k={['I']} label="Image" />
            </>}
          </div>
        )}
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
