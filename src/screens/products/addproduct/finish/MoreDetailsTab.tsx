// 5 More details (Figma 3301:39387 Product Info, 3951:87957 Tax).
import { useState } from 'react'
import Button from '../../../../components/ui/Button'
import { DeleteIconButton } from '../../../../components/ui/IconButton'
import { FieldLabel, ScreenHeader, Segmented, SelectField, TextField } from '../parts/fields'
import { Toggle } from '../stock/parts'
import type { AddProductDraft, UnitConversion } from '../addProductState'
import { DashedLine, Helper } from './parts'
import QuickQtyChips from './QuickQtyChips'

const UNIT_CHOICES = ['Box', 'Bundle', 'Pack', 'Carton', 'Case', 'Dozen', 'Bag', 'Tray', 'Bottle', 'Tin', 'Pc', 'Kg', 'g', 'Litre', 'ml'] as const
const DEFAULT_FROM_ORDER = ['Box', 'Bundle', 'Pack', 'Carton', 'Case', 'Dozen'] as const

const baseUnitLabel = (raw?: string) => {
  if (raw === 'Kg') return 'Kg'
  if (raw === 'Litre') return 'Litre'
  if (raw === 'Pack') return 'Pack'
  return 'Pc'
}

function CompactUnitPicker({
  value,
  options,
  onChange,
}: {
  value: string
  options: readonly string[]
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative w-[138px] shrink-0">
      <SelectField
        value={value}
        py="py-[10px]"
        className="!rounded-[14px] !border-[#d4d4d4] !border"
        onClick={() => setOpen(o => !o)}
      />
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="pop-in absolute left-0 top-[46px] z-30 w-full max-h-[200px] overflow-y-auto slim-scrollbar bg-white border border-[#e4e4e4] rounded-[16px] p-[4px] drop-shadow-[0_6px_18px_rgba(0,0,0,0.08)]">
            {options.map(u => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  onChange(u)
                  setOpen(false)
                }}
                className={`w-full text-left px-[14px] py-[8px] rounded-[12px] text-[14px] leading-[1.2] cursor-pointer ${
                  value === u ? 'bg-[rgba(38,31,142,0.08)] text-[#261f8e] font-medium' : 'text-[#2b2b2b] hover:bg-[rgba(38,31,142,0.04)]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const imgSelX = '/figma/apmore-sel-x.svg'
const imgPlus = '/figma/apmore-add-01.svg'

const GST_PRESETS = ['0', '5', '12', '18', '28', 'custom'] as const

type Fact = { id: string; key: string; val: string; placeholder: string; isNew?: boolean }

const DEFAULT_FACTS: Fact[] = [
  { id: 'f1', key: 'Grade', val: 'Premium', placeholder: 'e.g. Premium' },
  { id: 'f2', key: 'Shelf life', val: '', placeholder: 'e.g. 2 days' },
  { id: 'f3', key: 'Storage', val: 'Keep refrigerated', placeholder: 'e.g. Cool dry place' },
  { id: 'f4', key: 'Origin', val: '', placeholder: 'e.g. Kolkata' },
]

export default function MoreDetailsTab({
  draft,
  onChange,
}: {
  draft?: AddProductDraft
  onChange?: (patch: Partial<AddProductDraft>) => void
}) {
  const [sub, setSub] = useState<'info' | 'tax'>(draft?.moreSubTab ?? 'info')
  const [brand, setBrand] = useState(draft?.brand ?? '')
  const [minQty, setMinQty] = useState(draft?.minQty ?? '0.5')
  const [facts, setFacts] = useState<Fact[]>(DEFAULT_FACTS)
  const [otherUnits, setOtherUnits] = useState<UnitConversion[]>(draft?.otherUnits ?? [])
  const [desc, setDesc] = useState(draft?.buyDescription ?? '')
  const isPreset = (v: string) => (GST_PRESETS as readonly string[]).includes(v)
  const [gstPreset, setGstPreset] = useState<string>(draft?.gstPct && !isPreset(draft.gstPct) ? 'custom' : draft?.gstPct ?? '5')
  const [customGst, setCustomGst] = useState(draft?.customGst || '3')
  const [inclGst, setInclGst] = useState(draft?.taxInclusive ?? true)
  const [hsn, setHsn] = useState(draft?.hsn ?? '0302')

  const mrpLabel = `₹${(Number(draft?.mrp) || 1100).toLocaleString('en-IN')}`
  const unit = draft?.unit && draft.unit !== 'Piece' ? draft.unit : 'Kg'
  const baseUnit = baseUnitLabel(draft?.unit)

  const addFact = () => setFacts(prev => [...prev, { id: `f${Date.now()}`, key: '', val: '', placeholder: 'e.g. Pure ghee', isNew: true }])

  const syncOtherUnits = (next: UnitConversion[]) => {
    setOtherUnits(next)
    onChange?.({ otherUnits: next })
  }

  const addOtherUnit = () => {
    const used = new Set(otherUnits.map(u => u.fromUnit))
    const nextFrom = DEFAULT_FROM_ORDER.find(u => !used.has(u) && u !== baseUnit) ?? 'Box'
    syncOtherUnits([
      ...otherUnits,
      { id: `u-${Date.now()}`, fromUnit: nextFrom, qty: '', toUnit: baseUnit },
    ])
  }

  return (
    <div className="flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto slim-scrollbar pb-[8px]">
      <ScreenHeader
        title="More details"
        subtitle={<span className="text-[#757575]">Optional · brand, quick facts, tax and selling</span>}
        right={
          <Segmented
            width={380}
            value={sub}
            onChange={v => { setSub(v); onChange?.({ moreSubTab: v }) }}
            options={[
              { value: 'info', label: 'Product Info' },
              { value: 'tax', label: 'Tax' },
            ]}
          />
        }
      />

      {sub === 'info' ? (
        <div key="info" className="tab-in flex flex-col gap-[24px] w-full">
          {/* Brand + Minimum sell quantity */}
          <div className="flex gap-[16px] items-start w-full">
            <div className="flex flex-1 flex-col gap-[8px] min-w-0">
              <FieldLabel>Brand</FieldLabel>
              <TextField value={brand} onChange={v => { setBrand(v); onChange?.({ brand: v }) }} placeholder="e.g. Amul" />
            </div>
            <div className="flex flex-1 flex-col gap-[8px] min-w-0">
              <FieldLabel>Minimum sell quantity</FieldLabel>
              <TextField
                value={minQty}
                onChange={v => { const c = v.replace(/[^0-9.]/g, ''); setMinQty(c); onChange?.({ minQty: c }) }}
                suffix={<span className="font-normal leading-[1.2] text-[#8a8989] text-[13px]">{unit}</span>}
              />
              <Helper>Customers can’t order less than this</Helper>
            </div>
          </div>

          <QuickQtyChips draft={draft} onChange={onChange} />

          {/* Quick Facts */}
          <div className="flex flex-col gap-[8px] w-full">
            <div className="flex flex-col gap-[4px]">
              <div className="flex gap-[8px] items-center leading-[1.2] whitespace-nowrap">
                <p className="font-medium text-[16px] text-black">Quick Facts</p>
                <p className="font-normal text-[#aaa] text-[11px]">(Optional)</p>
              </div>
              <p className="font-normal leading-[1.2] text-[#8a8989] text-[12px]">Shown on BUY under the product</p>
            </div>
            <div className="bg-white border border-[#d1d1d1] rounded-[16px] px-[16px] w-full">
              {facts.map(f => (
                <div key={f.id} className={f.isNew ? 'row-in' : ''}>
                  <div className="flex gap-[8px] items-center py-[16px]">
                    {f.isNew ? (
                      <input
                        autoFocus
                        value={f.key}
                        placeholder="Label"
                        onChange={e => setFacts(prev => prev.map(x => (x.id === f.id ? { ...x, key: e.target.value } : x)))}
                        className="w-[110px] shrink-0 bg-transparent outline-none font-normal leading-[1.2] text-[#646464] text-[14px] placeholder:text-[#8c8c8c]"
                      />
                    ) : (
                      <p className="w-[110px] shrink-0 font-normal leading-[1.2] text-[#646464] text-[14px]">{f.key}</p>
                    )}
                    <input
                      value={f.val}
                      placeholder={f.placeholder}
                      onChange={e => setFacts(prev => prev.map(x => (x.id === f.id ? { ...x, val: e.target.value } : x)))}
                      className="flex-1 min-w-0 bg-transparent outline-none font-normal leading-[1.2] text-[#2b2b2b] text-[14px] placeholder:text-[#8c8c8c]"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${f.key || 'row'}`}
                      onClick={() => setFacts(prev => prev.filter(x => x.id !== f.id))}
                      className="press shrink-0 opacity-50 hover:opacity-100 transition-opacity"
                    >
                      <img alt="" className="block size-[16px]" src={imgSelX} />
                    </button>
                  </div>
                  <DashedLine />
                </div>
              ))}
              <button type="button" onClick={addFact} className="press flex gap-[8px] items-center py-[16px] w-full text-left">
                <img alt="" className="block size-[16px] shrink-0" src={imgPlus} />
                <span className="font-medium leading-[1.2] text-[#261f8e] text-[14px]">Add your own</span>
              </button>
            </div>
          </div>

          {/* Other units */}
          <div className="flex flex-col gap-[10px] w-full">
            <FieldLabel optional>Other units</FieldLabel>
            {otherUnits.length > 0 && (
              <div className="flex flex-col gap-[8px] w-full">
                {otherUnits.map(row => (
                  <div key={row.id} className="row-in flex items-center gap-[10px] w-full">
                    <span className="text-[14px] text-[#737373] shrink-0">1</span>
                    <CompactUnitPicker
                      value={row.fromUnit}
                      options={UNIT_CHOICES}
                      onChange={v => syncOtherUnits(otherUnits.map(u => (u.id === row.id ? { ...u, fromUnit: v } : u)))}
                    />
                    <span className="text-[14px] text-[#737373] shrink-0">=</span>
                    <TextField
                      value={row.qty}
                      onChange={v =>
                        syncOtherUnits(
                          otherUnits.map(u => (u.id === row.id ? { ...u, qty: v.replace(/[^0-9.]/g, '') } : u)),
                        )
                      }
                      placeholder="10"
                      className="!w-[98px] !py-[10px] !px-[14px] !rounded-[14px] !border !border-[#d4d4d4] shrink-0"
                      inputProps={{ inputMode: 'decimal', 'aria-label': `${row.fromUnit} conversion quantity` }}
                    />
                    <CompactUnitPicker
                      value={row.toUnit}
                      options={UNIT_CHOICES}
                      onChange={v => syncOtherUnits(otherUnits.map(u => (u.id === row.id ? { ...u, toUnit: v } : u)))}
                    />
                    <div className="flex-1" />
                    <DeleteIconButton
                      label={`Remove ${row.fromUnit}`}
                      onClick={() => syncOtherUnits(otherUnits.filter(u => u.id !== row.id))}
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="flex">
              <Button size="md" variant="secondary" icon={imgPlus} onClick={addOtherUnit}>
                Add a unit
              </Button>
            </div>
            <Helper>
              Units you buy or sell it in besides {baseUnit}, e.g. 1 Box = 10 Bundle. Billing and purchases can then use them; stock stays in {baseUnit}.
            </Helper>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-[8px] w-full">
            <div className="flex items-center justify-between gap-[8px] leading-[1.2] whitespace-nowrap">
              <div className="flex gap-[8px] items-center">
                <p className="font-medium text-[#646464] text-[14px] tracking-[-0.24px]">Description</p>
                <p className="font-normal text-[#aaa] text-[11px]">(Shown on BUY)</p>
              </div>
              <p className="font-normal text-[#8a8989] text-[11px]">{desc.length}/300</p>
            </div>
            <textarea
              maxLength={300}
              value={desc}
              onChange={e => { setDesc(e.target.value); onChange?.({ buyDescription: e.target.value }) }}
              placeholder="Made fresh daily with pure ghee…"
              className="h-[96px] bg-white border-2 border-[#c4c4c4] focus:border-[#261f8e] outline-none p-[16px] rounded-[20px] font-normal leading-[1.2] text-[16px] text-[#2b2b2b] tracking-[-0.32px] placeholder:text-[#8c8c8c] resize-none w-full transition-colors"
            />
          </div>
        </div>
      ) : (
        <div key="tax" className="tab-in flex flex-col gap-[24px] w-full">
          {/* GST rate chips */}
          <div className="flex flex-col gap-[16px] w-full">
            <p className="font-medium leading-[1.2] text-[16px] text-black">GST rate</p>
            <div className="flex flex-wrap gap-[8px] items-center">
              {GST_PRESETS.map(p => {
                const active = gstPreset === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setGstPreset(p); onChange?.({ gstPct: p === 'custom' ? customGst : p }) }}
                    className={`press flex items-center px-[16px] py-[8px] rounded-[30px] font-medium leading-[1.2] text-[14px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[rgba(38,31,142,0.1)] border-[1.5px] border-[#261f8e] text-[#261f8e]'
                        : 'bg-white border border-[#e4e4e4] text-[#424242] hover:border-[#261f8e]'
                    }`}
                  >
                    {p === 'custom' ? 'Custom' : `${p}%`}
                  </button>
                )
              })}
            </div>
          </div>

          {gstPreset === 'custom' && (
            <div className="row-in flex flex-col gap-[8px] w-full">
              <FieldLabel>Custom GST rate</FieldLabel>
              <TextField
                value={customGst}
                onChange={v => { const c = v.replace(/[^0-9.]/g, ''); setCustomGst(c); onChange?.({ customGst: c, gstPct: c }) }}
                suffix={<span className="font-normal leading-[1.2] text-[#8a8989] text-[13px]">%</span>}
              />
              <Helper>Use for special rates like 3% on gold or 0.25% on diamonds.</Helper>
            </div>
          )}

          {/* Price includes GST */}
          <div className="bg-white border border-[#e4e4e4] flex gap-[16px] items-center px-[16px] py-[16px] rounded-[20px] w-full">
            <div className="flex flex-1 flex-col gap-[4px] leading-[1.2] min-w-0">
              <p className="font-medium text-[15px] text-black">Price includes GST</p>
              <p className="font-normal text-[#8a8989] text-[12px]">
                {inclGst ? `${mrpLabel} is the final price at the counter` : `GST is added on top of ${mrpLabel} at billing`}
              </p>
            </div>
            <Toggle on={inclGst} onChange={v => { setInclGst(v); onChange?.({ taxInclusive: v }) }} />
          </div>

          {/* HSN */}
          <div className="flex flex-col gap-[8px] w-full">
            <FieldLabel>HSN code</FieldLabel>
            <TextField value={hsn} onChange={v => { const c = v.replace(/[^0-9]/g, '').slice(0, 8); setHsn(c); onChange?.({ hsn: c }) }} placeholder="e.g. 0302" />
            <Helper>4 to 8 digits — fills in for most packed products.</Helper>
          </div>
        </div>
      )}
    </div>
  )
}
