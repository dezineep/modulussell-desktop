// Add product · Variants step (Figma 3a–3h2). Attribute table → Generate → variants table with bulk actions.
import { useState } from 'react'
import { ScreenHeader } from './parts/fields'
import { ApplyValuePopup, DeleteVariantsPopup, ScanVariantBarcodesPopup, VariantPhotosPopup } from './VariantsPopups'
import { AddStockPopup } from './stock/BulkPopups'
import AttrEditor from './variants/AttrEditor'
import VariantList, { type BulkKind } from './variants/VariantList'
import type { AddProductDraft, AttrDef, DraftVariant } from './addProductState'

export default function VariantsTab({ draft, onChange }: { draft: AddProductDraft; onChange: (patch: Partial<AddProductDraft>) => void }) {
  const [editing, setEditing] = useState(() => draft.variants.length === 0)
  const [attrs, setAttrsState] = useState<AttrDef[]>(() => (draft.attrDefs.length ? draft.attrDefs : [{ id: 'a1', name: '', values: [] }]))
  const setAttrs = (fn: (p: AttrDef[]) => AttrDef[]) => setAttrsState(fn)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [popup, setPopup] = useState<BulkKind | null>(null)
  const [deleteIds, setDeleteIds] = useState<string[]>([])

  const generate = (combos: string[][]) => {
    const next: DraftVariant[] = combos.map((c, i) =>
      draft.variants.find(v => v.attrs.join('|') === c.join('|')) ??
      { id: `v-${i}-${c.join('-')}`, attrs: c, mrp: draft.mrp || '', stock: '', barcode: '', featuredOnBuy: true })
    onChange({ attrDefs: attrs.filter(a => a.name.trim() && a.values.length), variants: next })
    setEditing(false)
    setSelected(new Set())
  }

  const subtitle = editing ? 'Optional · sell one product in different sizes, colours or flavours' : 'Optional · each option can have its own price and stock'
  const patchMany = (ids: Set<string> | string[], p: Partial<DraftVariant> | ((v: DraftVariant) => Partial<DraftVariant>)) => {
    const s = new Set(ids)
    onChange({ variants: draft.variants.map(v => (s.has(v.id) ? { ...v, ...(typeof p === 'function' ? p(v) : p) } : v)) })
  }
  const q = search.trim().toLowerCase()
  const shown = draft.variants.filter(v => !q || v.attrs.join(' ').toLowerCase().includes(q))
  const picked = draft.variants.filter(v => selected.has(v.id))
  const n = picked.length
  const onBulk = (k: BulkKind) => (k === 'delete' ? setDeleteIds([...selected]) : setPopup(k))
  const doDelete = () => {
    const s = new Set(deleteIds)
    const left = draft.variants.filter(v => !s.has(v.id))
    onChange({ variants: left })
    setSelected(new Set([...selected].filter(id => !s.has(id))))
    if (!left.length) setEditing(true)
  }

  return (
    <div className="tab-in flex min-h-0 flex-1 flex-col gap-[16px] overflow-y-auto slim-scrollbar edge-bar">
      <ScreenHeader title="Variants" subtitle={subtitle} />
      {editing || !draft.variants.length ? (
        <AttrEditor attrs={attrs} setAttrs={setAttrs} onGenerate={generate} onBack={draft.variants.length ? () => setEditing(false) : undefined} />
      ) : (
        <VariantList variants={shown} total={draft.variants.length} search={search} setSearch={setSearch}
          selected={selected} setSelected={setSelected} onBulk={onBulk}
          onUpdate={(id, p) => patchMany([id], p)} onDeleteRow={id => setDeleteIds([id])} onEditAttrs={() => setEditing(true)} />
      )}

      {popup === 'mrp' && (
        <ApplyValuePopup title="Apply MRP" subtitle={`One MRP for the ${n} selected variant${n === 1 ? '' : 's'}`} label="MRP" prefix="₹"
          ctaLabel={`Apply to ${n} variant${n === 1 ? '' : 's'}`} onApply={mrp => patchMany(selected, { mrp })} onClose={() => setPopup(null)} />
      )}
      {popup === 'stock' && (
        <AddStockPopup count={n} onClose={() => setPopup(null)}
          onApply={r => patchMany(selected, v => ({ stock: String((Number(v.stock) || 0) + (Number(r.stock) || 0)) }))} />
      )}
      {popup === 'barcode' && (
        <ScanVariantBarcodesPopup variants={picked} onClose={() => setPopup(null)}
          onSaveBarcodes={map => onChange({ variants: draft.variants.map(v => (map[v.id] ? { ...v, barcode: map[v.id] } : v)) })} />
      )}
      {popup === 'image' && (
        <VariantPhotosPopup variants={draft.variants} initialSelected={[...selected]} onClose={() => setPopup(null)}
          onUploadForIds={(ids, img) => patchMany(ids, { img })} />
      )}
      {deleteIds.length > 0 && (
        <DeleteVariantsPopup names={draft.variants.filter(v => deleteIds.includes(v.id)).map(v => v.attrs.join(' · '))}
          onDelete={doDelete} onClose={() => setDeleteIds([])} />
      )}
    </div>
  )
}
