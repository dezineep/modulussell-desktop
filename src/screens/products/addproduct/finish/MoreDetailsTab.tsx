// 5 More details (Figma 3301:39387 Product Info, 3951:87957 Tax).
import { useState } from 'react'
import { USUAL_GST } from '../../../../data/pricing'
import Button from '../../../../components/ui/Button'
import { DeleteIconButton } from '../../../../components/ui/IconButton'
import { FieldLabel, ScreenHeader, Segmented, SelectField, TextField } from '../parts/fields'
import { Toggle } from '../stock/parts'
import type { AddProductDraft, UnitConversion } from '../addProductState'
import { Helper } from './parts'
import QuickQtyChips from './QuickQtyChips'

const UNIT_CHOICES = ['Box', 'Bundle', 'Pack', 'Carton', 'Case', 'Dozen', 'Bag', 'Tray', 'Bottle', 'Tin', 'Pc', 'Kg', 'g', 'Litre', 'ml'] as const
const DEFAULT_FROM_ORDER = ['Box', 'Bundle', 'Pack', 'Carton', 'Case', 'Dozen'] as const

const baseUnitLabel = (raw = 'Piece') => (raw === 'Piece' ? 'Pc' : raw)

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
        size="sm"
        onClick={() => setOpen(o => !o)}
      />
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="pop-in absolute left-0 top-[46px] z-30 w-full max-h-[200px] overflow-y-auto slim-scrollbar bg-surface border border-default rounded-[16px] p-[4px] drop-shadow-[0_6px_18px_--alpha(var(--color-black)/8%)]">
            {options.map(u => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  onChange(u)
                  setOpen(false)
                }}
                className={`w-full text-left px-[14px] py-[8px] rounded-[12px] text-body-medium leading-[1.2] cursor-pointer ${
                  value === u ? 'bg-brand/8 text-brand font-medium' : 'text-default hover:bg-brand/4'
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

const imgPlus = '/figma/apmore-add-01.svg'

const GST_PRESETS = ['0', '5', '18', '40', 'custom'] as const

type Detail = { id: string; key: string; val: string; isNew?: boolean }

export default function MoreDetailsTab({
  draft,
  onChange,
}: {
  draft?: AddProductDraft
  onChange?: (patch: Partial<AddProductDraft>) => void
}) {
  const [sub, setSub] = useState<'info' | 'tax'>(draft?.moreSubTab ?? 'info')
  const [brand, setBrand] = useState(draft?.brand ?? '')
  const [minQty, setMinQty] = useState(draft?.minQty ?? '1')
  const [details, setDetails] = useState<Detail[]>([{ id: 'f1', key: '', val: '' }]) // one empty row; the owner adds more
  const [otherUnits, setOtherUnits] = useState<UnitConversion[]>(draft?.otherUnits ?? [])
  const [desc, setDesc] = useState(draft?.buyDescription ?? '')
  const isPreset = (v: string) => (GST_PRESETS as readonly string[]).includes(v)
  const [gstPreset, setGstPreset] = useState<string>(draft?.gstPct && !isPreset(draft.gstPct) ? 'custom' : draft?.gstPct ?? USUAL_GST)
  const [customGst, setCustomGst] = useState(draft?.gstPct && !isPreset(draft.gstPct) ? draft.gstPct : draft?.customGst || '3')
  const [inclGst, setInclGst] = useState(draft?.taxInclusive ?? true)
  const [hsn, setHsn] = useState(draft?.hsn ?? '0302')

  const mrpLabel = `₹${(Number(draft?.mrp) || 1100).toLocaleString('en-IN')}`
  const baseUnit = baseUnitLabel(draft?.unit)

  const setDetail = (id: string, patch: Partial<Detail>) => setDetails(prev => prev.map(f => (f.id === id ? { ...f, ...patch } : f)))
  const addDetail = () => setDetails(prev => [...prev, { id: `f${Date.now()}`, key: '', val: '', isNew: true }])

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
    <div className="flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar pb-[8px]">
      <ScreenHeader
        title="More details"
        subtitle={<span className="text-tertiary">Optional · brand, product details, tax and selling</span>}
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
          {/* Minimum sell quantity + Brand */}
          <div className="flex gap-[16px] items-start w-full">
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel>Minimum sell quantity</FieldLabel>
              <TextField
                value={minQty}
                onChange={v => { const c = v.replace(/[^0-9.]/g, ''); setMinQty(c); onChange?.({ minQty: c }) }}
                suffix={<span className="font-normal leading-[1.2] text-muted text-body-small-plus">{baseUnit}</span>}
              />
              <Helper>Customers can’t order less than this</Helper>
            </div>
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel>Brand</FieldLabel>
              <TextField value={brand} onChange={v => { setBrand(v); onChange?.({ brand: v }) }} placeholder="e.g. Amul" />
            </div>
          </div>

          <QuickQtyChips draft={draft} onChange={onChange} />

          {/* Product details: label + value fields per row */}
          <div className="flex flex-col gap-[8px] w-full">
            <div className="mb-[-4px]"><FieldLabel optional>Product details</FieldLabel></div>
            {details.map(f => (
              <div key={f.id} className={`flex gap-[8px] items-center w-full ${f.isNew ? 'row-in' : ''}`}>
                <TextField size="sm" value={f.key} onChange={key => setDetail(f.id, { key })} placeholder="e.g. Weight" className="!w-[200px] shrink-0"
                  inputProps={{ 'aria-label': 'Detail name', autoFocus: f.isNew }} />
                <TextField size="sm" value={f.val} onChange={val => setDetail(f.id, { val })} placeholder="e.g. 250 g" className="flex-1 min-w-0"
                  inputProps={{ 'aria-label': `${f.key || 'Detail'} value` }} />
                <DeleteIconButton label={`Remove ${f.key || 'detail'}`} onClick={() => setDetails(prev => prev.filter(x => x.id !== f.id))} />
              </div>
            ))}
            <div className="flex">
              <Button size="md" variant="secondary" icon={imgPlus} onClick={addDetail}>Add a detail</Button>
            </div>
            <Helper>Shown on BUY under the product</Helper>
          </div>

          {/* Other units */}
          <div className="flex flex-col gap-[8px] w-full">
            <div className="mb-[-4px]"><FieldLabel optional>Other units</FieldLabel></div>
            {otherUnits.length > 0 && (
              <div className="flex flex-col gap-[8px] w-full">
                {otherUnits.map(row => (
                  <div key={row.id} className="row-in flex items-center gap-[8px] w-full">
                    <span className="text-body-medium text-tertiary shrink-0">1</span>
                    <CompactUnitPicker
                      value={row.fromUnit}
                      options={UNIT_CHOICES}
                      onChange={v => syncOtherUnits(otherUnits.map(u => (u.id === row.id ? { ...u, fromUnit: v } : u)))}
                    />
                    <span className="text-body-medium text-tertiary shrink-0">=</span>
                    <TextField
                      value={row.qty}
                      onChange={v =>
                        syncOtherUnits(
                          otherUnits.map(u => (u.id === row.id ? { ...u, qty: v.replace(/[^0-9.]/g, '') } : u)),
                        )
                      }
                      placeholder="10"
                      size="sm"
                      className="!w-[98px] shrink-0"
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
                <p className="font-medium text-secondary text-body-medium tracking-[-0.24px]">Description</p>
                <p className="font-normal text-disabled text-caption-plus">(Shown on BUY)</p>
              </div>
              <p className="font-normal text-muted text-caption-plus">{desc.length}/300</p>
            </div>
            <textarea
              maxLength={300}
              value={desc}
              onChange={e => { setDesc(e.target.value); onChange?.({ buyDescription: e.target.value }) }}
              placeholder="Made fresh daily with pure ghee…"
              className="h-[96px] bg-surface border-2 border-strong focus:border-brand outline-none p-[16px] rounded-[14px] font-normal leading-[1.4] text-body-medium text-default placeholder:text-placeholder resize-none w-full transition-colors"
            />
          </div>
        </div>
      ) : (
        <div key="tax" className="tab-in flex flex-col gap-[24px] w-full">
          {/* GST rate chips */}
          <div className="flex flex-col gap-[16px] w-full">
            <p className="font-medium leading-[1.2] text-body-large text-ink">GST rate</p>
            <div className="flex flex-wrap gap-[8px] items-center">
              {GST_PRESETS.map(p => {
                const active = gstPreset === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setGstPreset(p); onChange?.({ gstPct: p === 'custom' ? customGst : p }) }}
                    className={`press flex items-center px-[16px] py-[8px] rounded-[30px] font-medium leading-[1.2] text-body-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-brand/10 border-[1.5px] border-brand text-brand'
                        : 'bg-surface border border-strong text-label hover:border-brand'
                    }`}
                  >
                    {p === 'custom' ? 'Custom' : `${p}%`}
                  </button>
                )
              })}
            </div>
          </div>

          {gstPreset === 'custom' && (
            <div className="row-in flex flex-col gap-[4px] w-full">
              <FieldLabel>Custom GST rate</FieldLabel>
              <TextField
                value={customGst}
                onChange={v => { const c = v.replace(/[^0-9.]/g, ''); setCustomGst(c); onChange?.({ customGst: c, gstPct: c }) }}
                suffix={<span className="font-normal leading-[1.2] text-muted text-body-small-plus">%</span>}
              />
              <Helper>Use for special rates like 3% on gold or 0.25% on diamonds.</Helper>
            </div>
          )}

          {/* Price includes GST */}
          <div className="bg-surface border border-default flex gap-[16px] items-center px-[16px] py-[16px] rounded-[20px] w-full">
            <div className="flex flex-1 flex-col gap-[4px] leading-[1.2] min-w-0">
              <p className="font-medium text-body-medium-plus text-ink">Price includes GST</p>
              <p className="font-normal text-muted text-body-small">
                {inclGst ? `${mrpLabel} is the final price at the counter` : `GST is added on top of ${mrpLabel} at billing`}
              </p>
            </div>
            <Toggle on={inclGst} onChange={v => { setInclGst(v); onChange?.({ taxInclusive: v }) }} />
          </div>

          {/* HSN */}
          <div className="flex flex-col gap-[4px] w-full">
            <FieldLabel>HSN code</FieldLabel>
            <TextField value={hsn} onChange={v => { const c = v.replace(/[^0-9]/g, '').slice(0, 8); setHsn(c); onChange?.({ hsn: c }) }} placeholder="e.g. 0302" inputProps={{ 'data-scan-strict': '' }} />
            <Helper>4 to 8 digits — fills in for most packed products.</Helper>
          </div>
        </div>
      )}
    </div>
  )
}
