// 5 More details (Figma 3301:39387 Product Info, 3951:87957 Tax).
import { useState } from 'react'
import { FieldLabel, ScreenHeader, Segmented, TextField } from '../parts/fields'
import { Toggle } from '../stock/parts'
import type { AddProductDraft } from '../addProductState'
import { DashedLine, Helper } from './parts'
import QuickQtyChips from './QuickQtyChips'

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
  const [desc, setDesc] = useState(draft?.buyDescription ?? '')
  const isPreset = (v: string) => (GST_PRESETS as readonly string[]).includes(v)
  const [gstPreset, setGstPreset] = useState<string>(draft?.gstPct && !isPreset(draft.gstPct) ? 'custom' : draft?.gstPct ?? '5')
  const [customGst, setCustomGst] = useState(draft?.customGst || '3')
  const [inclGst, setInclGst] = useState(draft?.taxInclusive ?? true)
  const [hsn, setHsn] = useState(draft?.hsn ?? '0302')

  const mrpLabel = `₹${(Number(draft?.mrp) || 1100).toLocaleString('en-IN')}`
  const unit = draft?.unit && draft.unit !== 'Piece' ? draft.unit : 'Kg'

  const addFact = () => setFacts(prev => [...prev, { id: `f${Date.now()}`, key: '', val: '', placeholder: 'e.g. Pure ghee', isNew: true }])

  return (
    <div className="flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto no-scrollbar pb-[8px]">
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
              className="h-[96px] bg-white border-2 border-[#c4c4c4] focus:border-[#261f8e] focus:shadow-[0_0_0_1px_#261f8e] outline-none p-[16px] rounded-[20px] font-normal leading-[1.2] text-[16px] text-[#2b2b2b] tracking-[-0.32px] placeholder:text-[#8c8c8c] resize-none w-full transition-colors"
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
