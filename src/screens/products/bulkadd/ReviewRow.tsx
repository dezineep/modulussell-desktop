// One product of the list: name, prices and stock typed over in place, each variant on its own row; the rest unfolds under it. Figma 8f / 8g (6033:165674, 6033:167327).
import { memo, useRef, useState, type ReactNode } from 'react'
import DateField from '../../../components/ui/DateField'
import DottedLine from '../../../components/ui/DottedLine'
import Expand from '../../../components/ui/Expand'
import ProductPhoto from '../../../components/ui/ProductPhoto'
import { ROW_ON } from '../../../components/ui/rowStyles'
import SelectMenu from '../../../components/ui/SelectMenu'
import { InlineInput } from '../../../components/ui/Field'
import Toggle from '../../../components/ui/Toggle'
import { UNITS, getUnitShort } from '../../../data/units'
import { FieldLabel, SelectField, TextField, UnitSwitch } from '../addproduct/parts/fields'
import { Helper } from '../addproduct/parts/pricing'
import type { AddProductDraft } from '../addproduct/addProductState'
import { rupeeSpan } from '../fromDraft'
import { ItemCell, UnfoldButton, selectKeys } from '../sheetRows'
import { inDetails, type Problem, type ProblemField } from './check'
import { numbersOf, setBatch, setCost, setDiscount, setGst, setMrp, setSell, setStock, setUnit, type Numbers } from './edit'
import type { BulkRow, Unclear } from './toRow'

export const COLS = 'grid grid-cols-[1fr_112px_112px_112px_104px_56px] gap-[16px]'
const RED = '!border-[#e20013]'

/** What a row can ask for; the same object for every row, so a row is drawn again only when it changes. */
export type RowActions = {
  edit: (id: string, change: (d: AddProductDraft) => AddProductDraft, settled?: keyof Unclear) => void
  /** the details */ toggle: (id: string) => void
  /** the variant rows */ fold: (id: string) => void
  /** `at`: the photo of that variant */
  open: (what: 'category' | 'variants' | 'photo' | 'remove', id: string, at?: number) => void
}
export const removeId = (row: string) => `bulk-${row}-remove`
/** its photo */
export const photoId = (row: string) => `bulk-${row}-photo`
export const fieldId = (row: string, field: ProblemField, at?: number) => `bulk-${row}-${field}${at == null ? '' : `-${at}`}`

/** A price or stock box. It keeps exactly what is typed until the cursor leaves ("12." while typing 12.5). */
function NumberBox({ id, label, values, prefix, off, error, onType }: { id: string; label: string; values: string[]; prefix?: string; off?: boolean; error?: string; onType: (v: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null)
  const one = values.every(v => v === values[0]), numbers = values.map(Number).filter(n => n > 0)
  return (
    <InlineInput label={label} prefix={prefix} value={typed ?? (one ? values[0] : '')} placeholder={!one && numbers.length ? rupeeSpan(numbers, '').slice(1) : '0'} error={error}
      onChange={v => { setTyped(v); onType(v) }} suffix={!prefix && values.length > 1 && one ? <span className="text-[12px] text-[#8a8989]">each</span> : undefined}
      inputProps={{ id, disabled: off, ...selectKeys, onBlur: () => setTyped(null) }} />
  )
}

/** Its photo, or a tile to add one; a press picks a picture. */
const PhotoButton = ({ id, src, of, marked, onClick }: { id?: string; src?: string; of: string; marked?: boolean; onClick: () => void }) => (
  <button id={id} type="button" aria-label={`Photo of ${of}`} title="Add photo" onClick={onClick} className="press flex size-[40px] shrink-0 items-center justify-center overflow-clip rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[#261f8e]">
    {src ? <ProductPhoto src={src} className="size-full" /> : <span className={`flex size-full items-center justify-center rounded-[10px] border bg-white ${marked ? 'border-[#261f8e]' : 'border-[#e4e4e4]'}`}><img alt="" src="/icons/image-add.svg" className="size-[20px]" /></span>}
  </button>
)

const Labelled = ({ label, error, className = '', children }: { label: string; error?: string; className?: string; children: ReactNode }) => (
  <div className={`flex min-w-0 flex-col gap-[4px] ${className}`}><FieldLabel>{label}</FieldLabel>{children}{error && <Helper danger>{error}</Helper>}</div>
)

/** Slides open and shut. What is inside is drawn from the first opening on, so it is still there to slide away. */
function Fold({ open, children }: { open: boolean; children: () => ReactNode }) {
  const seen = useRef(open)
  seen.current ||= open
  return <Expand open={open}>{seen.current && children()}</Expand>
}

const COLUMNS: { key: keyof Numbers; label: string; set: typeof setMrp }[] = [
  { key: 'mrp', label: 'MRP', set: setMrp }, { key: 'sell', label: 'Selling price', set: setSell }, { key: 'cost', label: 'Purchase price', set: setCost }, { key: 'stock', label: 'Stock', set: setStock },
]

/** Typed details of a product; `clean` keeps only what the field can hold. */
type Extra = { key: 'brand' | 'hsn' | 'gstPct' | 'lowAlert' | 'minQty' | 'buyDescription'; label: string; hint?: string; clean?: (v: string) => string; unit?: (d: AddProductDraft) => string }
const number = (v: string) => v.replace(/[^\d.]/g, ''), short = (d: AddProductDraft) => getUnitShort(d.unit)
const EXTRAS: Extra[] = [
  { key: 'brand', label: 'Brand', hint: 'e.g. Amul' },
  { key: 'hsn', label: 'HSN code', hint: '4 to 8 digits', clean: v => v.replace(/\D/g, '').slice(0, 8) },
  { key: 'gstPct', label: 'GST rate', hint: '0', clean: number, unit: () => '%' },
  { key: 'lowAlert', label: 'Low stock alert', hint: '5', clean: number, unit: short },
  { key: 'minQty', label: 'Minimum sell quantity', hint: '1', clean: number, unit: short },
]
const ABOUT: Extra = { key: 'buyDescription', label: 'Description', clean: v => v.slice(0, 300) }

function ReviewRow({ row, problems, open, unfolded, marked, act }: { row: BulkRow; problems: Problem[]; /** details shown */ open: boolean; /** variants shown */ unfolded: boolean; /** the next photo goes here */ marked: boolean; act: RowActions }) {
  const { id, draft: d } = row, numbers = numbersOf(d), who = d.name || 'this product'
  // what is wrong in a part that is folded away shows on the product itself
  const errorOf = (f: ProblemField, at?: number) => problems.find(p => p.field === f && (p.at === at || (at == null && !unfolded)))?.text
  const folded = problems.find(p => (p.at == null ? !open && inDetails(p) : !unfolded && p.field === 'barcode'))
  const small = [d.category.split(' › ')[0], d.unit].filter(Boolean).join(' · ')
  const nameError = errorOf('name'), variantText = d.attrDefs.map(a => `${a.name}: ${a.values.join(', ')}`).join(' · ')
  const ownCode = !d.variants.length || !!d.barcode || 'barcode' in row.unclear // variants have theirs on their own rows
  const mixed = Object.keys(d.variantDiscounts).length > 0
  /** the four boxes of the product (all its variants at once), or of one variant */
  const boxes = (whose: string, at?: number) => COLUMNS.map(({ key, label, set }) => {
    const values = at == null ? numbers[key] : [numbers[key][at]], mrp = at == null ? numbers.mrp : [numbers.mrp[at]]
    return <NumberBox key={key} id={fieldId(id, key, at)} label={`${label} of ${whose}`} prefix={key === 'stock' ? '' : '₹'} values={values} off={key === 'sell' && !mrp.every(Number)} error={errorOf(key, at)}
      onType={v => act.edit(id, x => set(x, at == null ? v : numbersOf(x)[key].map((old, i) => (i === at ? v : old))), key === 'cost' || key === 'stock' ? key : undefined)} />
  })
  const extra = ({ key, label, hint, clean = v => v, unit }: Extra) => {
    const field = key === 'brand' || key === 'buyDescription' ? undefined : key, error = field && errorOf(field)
    return (
      <Labelled key={key} label={label} error={error}>
        <TextField value={d[key]} placeholder={hint} className={error ? RED : ''} onChange={v => act.edit(id, x => (key === 'gstPct' ? setGst(x, clean(v)) : { ...x, [key]: clean(v) }), field)}
          inputProps={{ id: field && fieldId(id, field), 'aria-label': label, ...(unit && { inputMode: 'decimal' }), ...(key === 'hsn' && { 'data-scan-strict': '' }) }}
          suffix={unit && <span className="text-[14px] text-[#8a8989]">{unit(d)}</span>} />
      </Labelled>
    )
  }
  return (
    <div>
      <DottedLine />
      <div className={`${COLS} min-h-[76px] items-start py-[8px] transition-colors ${marked ? ROW_ON : ''}`}>
        <div className="flex min-w-0 gap-[8px]">
          <PhotoButton id={photoId(id)} marked={marked} src={d.photos[0]} of={who} onClick={() => act.open('photo', id)} />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <input id={fieldId(id, 'name')} aria-label="Product name" aria-invalid={!!nameError || undefined} autoComplete="off" value={d.name} placeholder="Product name" onChange={e => act.edit(id, x => ({ ...x, name: e.target.value }))}
              className={`h-[40px] w-full min-w-0 rounded-[10px] border-2 bg-white px-[8px] text-[16px] text-black caret-[#261f8e] outline-none transition-colors placeholder:text-[#8c8c8c] ${nameError ? 'border-[#e20013]' : 'border-transparent hover:border-[#c4c4c4] focus:border-[#261f8e]'}`} />
            <div className="flex min-w-0 items-center gap-[8px] px-[8px] text-[12px] leading-[16px]">
              {d.variants.length > 0 && <UnfoldButton open={unfolded} onClick={() => act.fold(id)}>{d.variants.length === 1 ? '1 variant' : `${d.variants.length} variants`}</UnfoldButton>}
              <p className={`truncate ${nameError || folded ? 'text-[#e20013]' : 'text-[#757575]'}`}>{nameError ?? (folded ? folded.text : small)}</p>
              {marked && <p className="whitespace-nowrap font-medium text-[#261f8e]">Next photo comes here</p>}
            </div>
          </div>
        </div>
        {boxes(who)}
        <div className="flex h-[40px] items-center gap-[8px]">
          <button type="button" aria-expanded={open} aria-label={`More details of ${who}`} title="More details" onClick={() => act.toggle(id)} className="press flex size-[24px] items-center justify-center rounded-full outline-none hover:bg-[#261f8e0d] focus-visible:bg-[#261f8e1a]">
            <img alt="" src="/figma/ap-chevron-right.svg" className={`size-[16px] transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
          </button>
          <button type="button" id={removeId(id)} aria-label={`Remove ${who}`} title="Remove" onClick={() => act.open('remove', id)} className="press flex size-[24px] items-center justify-center rounded-full outline-none hover:bg-[#261f8e0d] focus-visible:bg-[#261f8e1a]">
            <img alt="" src="/icons/close.svg" className="size-[16px] opacity-60" />
          </button>
        </div>
      </div>
      <Fold open={open}>{() => (
        <div className="grid grid-cols-3 gap-[16px] pt-[8px] pb-[24px] pl-[48px]">
          <Labelled label="Category & Sub-category" error={errorOf('category')}>
            <div id={fieldId(id, 'category')}><SelectField value={d.category || 'Select category'} muted={!d.category} className={errorOf('category') ? RED : ''} onClick={() => act.open('category', id)} /></div>
          </Labelled>
          <Labelled label="Unit" error={errorOf('unit')}>
            <div id={fieldId(id, 'unit')}><SelectMenu plain label="Unit" value={d.unit as (typeof UNITS)[number]} options={UNITS} onChange={unit => act.edit(id, x => setUnit(x, unit), 'unit')} /></div>
          </Labelled>
          {ownCode && <Labelled label="Barcode" error={errorOf('barcode')}>
            <TextField value={d.barcode} placeholder="Type or scan" className={errorOf('barcode') ? RED : ''} onChange={v => act.edit(id, x => ({ ...x, barcode: v.replace(/\s/g, '') }), 'barcode')} inputProps={{ id: fieldId(id, 'barcode'), 'aria-label': 'Barcode' }} />
          </Labelled>}
          <Labelled label="Discount" error={errorOf('discount')}>
            <TextField value={mixed ? '' : d.regularDiscount} placeholder={mixed ? 'Different for each variant' : '0'} className={errorOf('discount') ? RED : ''} onChange={v => act.edit(id, x => setDiscount(x, v.replace(/[^\d.]/g, '')), 'discount')}
              inputProps={{ id: fieldId(id, 'discount'), inputMode: 'decimal', 'aria-label': 'Discount' }}
              suffix={<UnitSwitch value={d.regularUnit} label="Discount in" onChange={u => act.edit(id, x => setDiscount(x, x.regularDiscount, u))} />} />
          </Labelled>
          <Labelled label="Variants" error={errorOf('variants')} className={ownCode ? 'col-span-2' : 'col-span-3'}>
            <div id={fieldId(id, 'variants')}><SelectField value={<span className="block truncate">{variantText || 'Add variants'}</span>} muted={!variantText} className={errorOf('variants') ? RED : ''} onClick={() => act.open('variants', id)} /></div>
          </Labelled>
          {EXTRAS.map(extra)}
          <Labelled label="Price includes GST">
            <div className="flex h-[44px] items-center"><Toggle label="Price includes GST" on={d.taxInclusive} onChange={taxInclusive => act.edit(id, x => ({ ...x, taxInclusive }))} /></div>
          </Labelled>
          <Labelled label="Batch no.">
            <TextField value={d.batches[0].batch} placeholder="e.g. B-2041" onChange={batch => act.edit(id, x => setBatch(x, { batch }))} inputProps={{ 'aria-label': 'Batch no.', 'data-scan-strict': '' }} />
          </Labelled>
          <Labelled label="Expiry date" error={errorOf('expiry')}>
            <div id={fieldId(id, 'expiry')}><DateField value={d.batches[0].expiry} title="Select Expiry Date" clearable className={errorOf('expiry') ? RED : ''} onChange={expiry => act.edit(id, x => setBatch(x, { expiry }), 'expiry')} /></div>
          </Labelled>
          {extra(ABOUT)}
        </div>
      )}</Fold>
      {d.variants.length > 0 && <Fold open={unfolded}>{() => d.variants.map((v, i) => {
        const whose = `${who} ${v.attrs.join(' / ')}`, codeError = errorOf('barcode', i)
        return (
          <div key={v.id}>
            <DottedLine />
            <div className={`${COLS} min-h-[76px] items-start py-[8px] pl-[24px]`}>
              <ItemCell photo={<PhotoButton src={v.img ?? d.photos[0]} of={whose} onClick={() => act.open('photo', id, i)} />} name={d.name} values={v.attrs}>
                <input id={fieldId(id, 'barcode', i)} aria-label={`Barcode of ${whose}`} aria-invalid={!!codeError || undefined} autoComplete="off" value={v.barcode} placeholder="Barcode"
                  onChange={e => { const barcode = e.target.value.replace(/\s/g, ''); act.edit(id, x => ({ ...x, variants: x.variants.map((y, n) => (n === i ? { ...y, barcode } : y)) })) }}
                  className={`w-[160px] bg-transparent text-[12px] leading-[16px] caret-[#261f8e] outline-none placeholder:text-[#8c8c8c] hover:underline focus:underline ${codeError ? 'text-[#e20013]' : 'text-[#757575]'}`} />
                {codeError && <p className="text-[12px] leading-[16px] text-[#e20013]">{codeError}</p>}
              </ItemCell>
              {boxes(whose, i)}
            </div>
          </div>
        )
      })}</Fold>}
    </div>
  )
}
export default memo(ReviewRow)
