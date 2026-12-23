import { getUnitShort, usualMin } from '../../../data/units'
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { AUTO_BARCODE } from './addProductState'
import { useSquareCrop } from '../../../components/ui/SquareCrop'
import { Keys } from '../../../components/ui/Kbd'
import { FieldLabel, ScreenHeader, SelectField, TextField } from './parts/fields'
import { Helper, PLACEHOLDER, Rupee, UnitSelect, UnitSuffix } from './parts/pricing'
import CategoryPicker from './CategoryPicker'
import { AddBarcodePopup, StockPopup } from './StockAndBarcodePopups'
import { ApplyValuePopup, ProductImagesPopup, ScanVariantBarcodesPopup, VariantPhotosPopup } from './VariantsPopups'
import {
  getBatchStats,
  type AddProductDraft,
} from './addProductState'


// Figma 1z / 1 / 1d–1h icons (Hugeicons exports)
const imgChevron16 = '/figma/ap-chevron-right.svg'
const imgChevron24 = '/figma/ap-chevron-right-24.svg'
const imgBarcode = '/figma/ap-barcode.svg'
const imgImage02 = '/figma/ap-img-02.svg'
const imgCategory = '/figma/ap-cat-icon.svg'

// Field look shared by every input in this tab (AP/Field): focus = 1.5px navy, placeholder #9e9e9e.
const FOCUS = '' // focus look (2px navy + 1px ring) now lives in TextField

/** Grey "(Optional)" style section label used above the barcode / photo cards (12px #404040). */
function SectionLabel({ children, note }: { children: ReactNode; note: string }) {
  return (
    <p className="font-normal leading-[normal] text-[#404040] text-[12px] whitespace-nowrap">
      {children} <span className="text-[#8a8989]">{note}</span>
    </p>
  )
}

/** Small helper line under a field (12px #646464, red for errors). */

/** Barcode set (mobile 4635:48241): green "Barcode added" + tick; a generated one gets its number when the product is saved. */
function BarcodeAdded({ code }: { code: string }) {
  return (
    <>
      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
        <p className="font-medium leading-[1.4] text-[#01960f] text-[14px]">Barcode added</p>
        <p className="font-normal leading-[1.3] text-[#737373] text-[12px]">{code === AUTO_BARCODE ? 'Barcode number will be created after you save' : code}</p>
      </div>
      <svg aria-hidden className="shrink-0 size-[24px]" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#01ae0f" /><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </>
  )
}

/** Card with a 44px icon box + text (Add barcode / Add photos, Figma p8 r16). */
function IconCard({
  icon, title, sub, dashed, onClick, children, keys,
}: { icon: string; title?: ReactNode; sub?: ReactNode; dashed?: boolean; onClick: () => void; children?: ReactNode; keys?: string[] }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`row-in bg-white border ${dashed ? 'border-dashed border-[#cccccc]' : 'border-[#e4e4e4]'} hover:border-[#261f8e] hover:bg-[rgba(38,31,142,0.04)] transition-colors flex gap-[8px] items-center p-[8px] rounded-[16px] w-full text-left`}
    >
      <div className="flex items-center justify-center shrink-0 size-[44px]">
        <img alt="" className="block size-[28px]" src={icon} />
      </div>
      {children ?? (
        <div className="flex flex-1 flex-col gap-[4px] min-w-0 whitespace-nowrap">
          <p className="flex items-center gap-[8px] font-medium leading-[1.4] text-[#1a1a1a] text-[14px]"><span className="truncate">{title}</span>{keys && <Keys k={keys} />}</p>
          <p className="font-normal leading-[normal] text-[#737373] text-[12px] truncate">{sub}</p>
        </div>
      )}
    </button>
  )
}

/** Product Name keeps scanned digits out of the box (see useFormScan) */
const SCAN_HOLD = { 'data-scan-hold': '' }

export default function BasicDetailsTab({
  draft,
  onChange,
  onOpenStockSubView,
  focusNext,
  variantScan,
  onVariantScanned,
}: {
  draft: AddProductDraft
  onChange: (patch: Partial<AddProductDraft>) => void
  onOpenStockSubView: () => void
  /** back from the stock sub-view: keyboard focus goes on to the next field (Category) */
  focusNext?: boolean
  /** a barcode scanned on the form of a product with variants: the variant list opens with it */
  variantScan: string
  onVariantScanned: () => void
}) {
  const [catOpen, setCatOpen] = useState(false)
  // After stock is added (pop-up or sub-view), keep typing flow: focus moves to the next field, Category
  const catRef = useRef<HTMLDivElement>(null)
  const nextAfterStock = () => requestAnimationFrame(() => catRef.current?.querySelector('button')?.focus())
  useEffect(() => { if (focusNext) nextAfterStock() }, [focusNext])
  const [stockPopOpen, setStockPopOpen] = useState(false)
  // a digit typed on the Stock field opens Add stock with that digit already in "Stock in hand"
  const [stockSeed, setStockSeed] = useState<string | null>(null)
  const [barcodePopOpen, setBarcodePopOpen] = useState(false)
  const [variantBarcodesOpen, setVariantBarcodesOpen] = useState(!!variantScan)
  useEffect(() => { if (variantScan) setVariantBarcodesOpen(true) }, [variantScan])
  const [costAllOpen, setCostAllOpen] = useState(false)
  const [imagesOpen, setImagesOpen] = useState(false)
  const [varPhotosOpen, setVarPhotosOpen] = useState(false)

  // 1z: Product Name is focused on open (1.5px navy border).
  const nameRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!draft.name && !variantScan) nameRef.current?.querySelector('input')?.focus()
    // only on first mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const unitShort = getUnitShort(draft.unit)
  const unitLower = draft.unit.toLowerCase() // "/piece", "/kg" (Figma suffix)
  const qtyUnit = draft.unit === 'Piece' ? 'pcs' : unitShort
  const mrpNum = Number(draft.mrp) || 0
  const costNum = Number(draft.purchasePrice) || 0
  const hasVariants = draft.variants.length > 0
  const isBatch = !hasVariants && draft.stockMode === 'batch'
  const costOverMrp = !isBatch && mrpNum > 0 && costNum > mrpNum
  const batchStats = getBatchStats(draft.batches)
  const variantStock = draft.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)
  const barcodesDone = draft.variants.filter(v => v.barcode).length
  const photosDone = draft.variants.filter(v => v.img).length

  // "Add product photos": click opens the file picker, or drop images on the card
  const photoInput = useRef<HTMLInputElement>(null)
  const handleAddSamplePhoto = () => photoInput.current?.click()
  // every photo is cropped square first (crop pop-up), then added
  const [cropEl, cropSquare] = useSquareCrop()
  const addPhotoFiles = (files: FileList | null) =>
    cropSquare(Array.from(files ?? []).filter(f => /^image\/(png|jpe?g)$/.test(f.type)), urls => onChange({ photos: [...draft.photos, ...urls] }))
  const photoDrop = {
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => { e.preventDefault(); addPhotoFiles(e.dataTransfer.files) },
  }

  // Ctrl Shift U: system file picker (Alt letters other than R don't reach the page on the owner's machine) · Alt R: add barcode (F is Feature on BUY) — only while no pop-up is open over this tab
  const openBarcode = () => (hasVariants ? setVariantBarcodesOpen(true) : setBarcodePopOpen(true))
  const popOpen = catOpen || stockPopOpen || barcodePopOpen || variantBarcodesOpen || costAllOpen || imagesOpen || varPhotosOpen
  const openImages = () => setImagesOpen(true)
  // Ctrl Shift U opens the system file picker straight away (the key press counts as a user gesture on Mac).
  // Where the browser doesn't count Alt keys as a gesture (some Windows setups), fall back to the Product images pop-up.
  const pickPhotos = () => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return openImages()
    photoInput.current?.click()
  }
  const cardKeys = useRef({ photo: pickPhotos, barcode: openBarcode, popOpen })
  cardKeys.current = { photo: pickPhotos, barcode: openBarcode, popOpen }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (cardKeys.current.popOpen) return
      const photo = (e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyU'
      const barcode = e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyR'
      if (!photo && !barcode) return
      e.preventDefault(); e.stopPropagation()
      if (photo) cardKeys.current.photo()
      else cardKeys.current.barcode()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const rupee = (filled: boolean, muted?: boolean) => <Rupee filled={filled} muted={muted} />
  const unitSuffix = (muted?: boolean) => <UnitSuffix unit={unitLower} muted={muted} />

  // Stock button-field text
  const stockText = hasVariants
    ? (variantStock ? `${variantStock} ${qtyUnit}` : '')
    : draft.stockMode === 'single'
    ? `${draft.singleStock || 0} ${qtyUnit}`
    : draft.stockMode === 'batch'
    ? `${batchStats.totalQty} ${qtyUnit}`
    : ''

  const costRange = batchStats.minCost === batchStats.maxCost
    ? String(batchStats.minCost || '—')
    : `${batchStats.minCost} – ${batchStats.maxCost}`

  return (
    <div className="tab-in flex flex-col gap-[24px] flex-1 min-h-0 overflow-y-auto slim-scrollbar edge-bar pb-[8px]">
      <ScreenHeader
        title="Basic details"
        subtitle="Add name, details, pricing, stock and more"
      />

      <div className="flex gap-[24px] items-start w-full">
        {/* Left form (472) */}
        <div className="flex flex-1 flex-col gap-[24px] min-w-0">
          <div ref={nameRef} className="flex flex-col gap-[4px]">
            <FieldLabel required>Product Name</FieldLabel>
            <TextField
              value={draft.name}
              onChange={v => onChange({ name: v })}
              placeholder="e.g. Kaju Katli"
              inputProps={SCAN_HOLD}
              className={FOCUS}
              inputClass={PLACEHOLDER}
            />
          </div>

          <div className="flex gap-[8px] items-start w-full relative">
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel required>MRP / Rate</FieldLabel>
              <TextField
                value={draft.mrp}
                onChange={v => onChange({ mrp: v.replace(/[^0-9.]/g, '') })}
                prefix={rupee(!!draft.mrp)}
                placeholder="Enter MRP"
                className={FOCUS}
                inputClass={PLACEHOLDER}
              />
            </div>

            <UnitSelect value={draft.unit} onChange={u => onChange({ unit: u, ...(draft.minQty === usualMin(draft.unit) ? { minQty: usualMin(u) } : {}) })} />
          </div>


          <div className="flex gap-[8px] items-start w-full">
            {/* Purchase Price */}
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel>Purchase Price</FieldLabel>
              {isBatch ? (
                // 1f: cost comes from the batches → read-only grey field
                <div className="h-[44px] bg-[#f2f2f6] flex gap-[8px] items-center px-[16px] rounded-[14px] w-full">
                  {rupee(true, true)}
                  <p className="flex-1 min-w-0 leading-[1.2] text-[#aaa] text-[16px] truncate">{costRange}</p>
                  {unitSuffix(true)}
                </div>
              ) : hasVariants ? (
                // 1g / 1h: one cost for all variants, set in a pop-up
                <>
                  <button
                    type="button"
                    onClick={() => setCostAllOpen(true)}
                    className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] hover:border-[rgba(38,31,142,0.45)] hover:bg-[rgba(38,31,142,0.04)] transition-colors flex gap-[8px] items-center w-full text-left"
                  >
                    {draft.purchasePrice && rupee(true)}
                    <p className={`flex-1 min-w-0 leading-[1.2] text-[16px] truncate ${draft.purchasePrice ? 'text-[#2b2b2b]' : 'text-[#8c8c8c]'}`}>
                      {draft.purchasePrice || 'Enter cost'}
                    </p>
                    <img alt="" className="block size-[16px] shrink-0" src={imgChevron16} />
                  </button>
                  <Helper>{draft.purchasePrice ? `Across ${draft.variants.length} variants` : `Same for all ${draft.variants.length} variants`}</Helper>
                </>
              ) : (
                <>
                  <TextField
                    value={draft.purchasePrice}
                    onChange={v => onChange({ purchasePrice: v.replace(/[^0-9.]/g, '') })}
                    prefix={rupee(!!draft.purchasePrice)}
                    placeholder="Enter cost"
                    suffix={unitSuffix()}
                    className={costOverMrp ? 'border-[1.5px] border-[#e20013] focus-within:border-[#e20013]' : FOCUS}
                    inputClass={PLACEHOLDER}
                  />
                  {costOverMrp && <Helper danger>More than MRP (₹{mrpNum.toLocaleString('en-IN')})</Helper>}
                </>
              )}
            </div>

            {/* Stock button-field */}
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel>Stock</FieldLabel>
              <button
                type="button"
                onClick={() => {
                  if (hasVariants || draft.stockMode === 'batch') onOpenStockSubView()
                  else setStockPopOpen(true)
                }}
                onKeyDown={e => {
                  if (!/^[0-9]$/.test(e.key) || e.ctrlKey || e.altKey || e.metaKey) return
                  e.preventDefault(); e.stopPropagation()
                  if (hasVariants || draft.stockMode === 'batch') return onOpenStockSubView()
                  setStockSeed(e.key); setStockPopOpen(true)
                }}
                className={`group h-[44px] border-2 flex gap-[8px] items-center px-[16px] rounded-[14px] w-full text-left transition-colors ${
                  isBatch
                    ? 'bg-[#f2f2f6] border-transparent'
                    : 'bg-white border-[#c4c4c4] hover:border-[rgba(38,31,142,0.45)] hover:bg-[rgba(38,31,142,0.04)]'
                }`}
              >
                <p className={`flex-1 min-w-0 text-[16px] leading-[1.2] truncate ${
                  stockText ? 'text-[#2b2b2b]' : 'text-[#8c8c8c] group-hover:text-[#261f8e]'
                }`}>
                  {stockText || 'Add stock'}
                </p>
                <img alt="" className="block size-[16px] shrink-0" src={imgChevron16} />
              </button>
              {hasVariants ? (
                <Helper>{variantStock ? `Total of ${draft.variants.length} variants` : `For ${draft.variants.length} variants`}</Helper>
              ) : draft.stockMode === 'batch' ? (
                <Helper>{batchStats.count} batches</Helper>
              ) : draft.stockMode === 'single' && draft.lowAlert ? (
                <Helper>Alert at {draft.lowAlert} {qtyUnit}</Helper>
              ) : null}
            </div>
          </div>

          {/* Category */}
          <div ref={catRef} className="flex flex-col gap-[4px]">
            <div className="flex gap-[4px] items-start leading-[1.2] whitespace-nowrap">
              <p className="font-medium text-[#646464] text-[14px] tracking-[-0.24px]">Category &amp; Sub-category</p>
              <p className="font-normal text-[#e20013] text-[11px]">*</p>
            </div>
            <SelectField
              icon={imgCategory}
              value={draft.category || 'Select category'}
              muted={!draft.category}
              onClick={() => setCatOpen(true)}
            />
          </div>
        </div>

        {/* Right photos + barcode column (280) */}
        <div className="flex flex-col gap-[24px] w-[280px] shrink-0">
          {cropEl /* the crop pop-up, for the first photo and for "Add more photos" */}
          {draft.photos.length === 0 && !hasVariants && !draft.barcode ? (
            // 1z empty: two plain cards, no section labels
            <div className="flex flex-col gap-[8px] w-full">
              <input ref={photoInput} type="file" accept="image/png,image/jpeg" multiple hidden
                onChange={e => { addPhotoFiles(e.target.files); e.target.value = '' }} />
              <div {...photoDrop}><IconCard dashed icon={imgImage02} title="Add photos" sub="Drop here or browse · JPG or PNG" onClick={handleAddSamplePhoto} keys={['Ctrl', 'Shift', 'U']} /></div>
              <IconCard icon={imgBarcode} title="Add barcode" sub="Scan any time, or generate one" onClick={() => setBarcodePopOpen(true)} keys={['Alt', 'R']} />
            </div>
          ) : (
            <>
              {/* Barcode */}
              <div className="flex flex-col gap-[8px] w-full">
                <SectionLabel note="(Optional)">{hasVariants ? 'Variant barcodes' : 'Product barcode'}</SectionLabel>
                {hasVariants ? (
                  <IconCard icon={imgBarcode} onClick={() => setVariantBarcodesOpen(true)}>
                    <div className="flex flex-1 flex-col gap-[8px] min-w-0">
                      <p className="flex items-center gap-[8px] font-medium leading-[normal] text-[#1a1a1a] text-[14px] whitespace-nowrap">
                        {barcodesDone} of {draft.variants.length} barcodes added<Keys k={['Alt', 'R']} />
                      </p>
                      <div className="bg-[#e4e4e4] h-[6px] overflow-clip rounded-[3px] w-full">
                        <div
                          className="bg-[#01ae0f] h-full rounded-[3px] transition-[width] duration-500"
                          style={{ width: `${Math.round((barcodesDone / draft.variants.length) * 100)}%` }}
                        />
                      </div>
                      <p className="font-medium leading-[normal] text-[#261f8e] text-[12px]">
                        {barcodesDone ? 'Continue scanning' : 'Start scanning'}
                      </p>
                    </div>
                  </IconCard>
                ) : (
                  <IconCard icon={imgBarcode} onClick={() => setBarcodePopOpen(true)}>
                    {draft.barcode ? <BarcodeAdded code={draft.barcode} /> : (
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0 whitespace-nowrap">
                        <p className="flex items-center gap-[8px] font-medium leading-[1.4] text-[#1a1a1a] text-[14px]">Add barcode<Keys k={['Alt', 'R']} /></p>
                        <p className="font-normal leading-[normal] text-[#737373] text-[12px]">Scan, type or generate one</p>
                      </div>
                    )}
                  </IconCard>
                )}
              </div>

              {/* Photos */}
              <div className="flex flex-col gap-[8px] w-full">
                <SectionLabel note="(Needed for BUY)">Photos</SectionLabel>
                {draft.photos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setImagesOpen(true)}
                    className="row-in relative aspect-[280/176] border border-[#e4e4e4] flex flex-col items-end justify-end overflow-clip p-[8px] rounded-[20px] w-full"
                  >
                    <img alt="" className="absolute inset-0 size-full object-cover pointer-events-none rounded-[20px]" src={draft.photos[0]} />
                    <span className="relative bg-[rgba(0,0,0,0.45)] px-[8px] py-[4px] rounded-[20px] font-medium leading-[1.2] text-[11px] text-white whitespace-nowrap">
                      {draft.photos.length} {draft.photos.length === 1 ? 'image' : 'images'}
                    </span>
                  </button>
                )}
                <input ref={photoInput} type="file" accept="image/png,image/jpeg" multiple hidden
                  onChange={e => { addPhotoFiles(e.target.files); e.target.value = '' }} />
                <div {...photoDrop}>
                  <IconCard
                    dashed
                    icon={imgImage02}
                    title={draft.photos.length ? 'Add more photos' : 'Add photos'}
                    sub="Drop here or browse · JPG or PNG"
                    onClick={handleAddSamplePhoto}
                    keys={['Ctrl', 'Shift', 'U']}
                  />
                </div>
              </div>

              {/* Variant photos (frame 1) */}
              {hasVariants && (
                <button
                  type="button"
                  onClick={() => setVarPhotosOpen(true)}
                  className="row-in bg-white border border-[#e4e4e4] hover:border-[#261f8e] transition-colors flex flex-col gap-[16px] px-[16px] py-[16px] rounded-[20px] w-full text-left"
                >
                  <div className="flex gap-[16px] items-center w-full">
                    <div className="flex items-start shrink-0">
                      {draft.variants.slice(0, 2).map((v, i) => (
                        <img
                          key={v.id}
                          alt=""
                          className={`size-[40px] rounded-[10px] border-2 border-white object-cover bg-[#eeedf8] ${i === 0 ? 'mr-[-16px] relative z-[1]' : ''}`}
                          src={v.img || draft.photos[0] || '/figma/ap-kaju-katli.jpg'}
                        />
                      ))}
                    </div>
                    <div className="flex flex-1 flex-col gap-[2px] min-w-0 leading-[normal]">
                      <p className="font-medium text-[#2b2b2b] text-[16px]">Variant photos</p>
                      <p className="text-[#8a8989] text-[12px] truncate">
                        {draft.attrDefs.map(a => `${a.name} ${a.values.length}`).join(' × ') || `${draft.variants.length} variants`}
                      </p>
                    </div>
                    <img alt="" className="block size-[24px] shrink-0" src={imgChevron24} />
                  </div>
                  <div className="flex flex-col gap-[8px] w-full">
                    <div className="bg-[#e4e4e4] h-[6px] overflow-clip rounded-[3px] w-full">
                      <div
                        className="bg-[#01ae0f] h-full rounded-[3px] transition-[width] duration-500"
                        style={{ width: `${Math.round((photosDone / draft.variants.length) * 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between leading-[normal] text-[12px] w-full whitespace-nowrap">
                      <span className="font-medium text-[#2b2b2b]">{photosDone} of {draft.variants.length} have a photo</span>
                      <span className="text-[#8a8989]">{draft.variants.length - photosDone} use main photo</span>
                    </div>
                  </div>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {catOpen && (
        <CategoryPicker
          value={draft.category}
          onPick={c => onChange({ category: c })}
          onClose={() => setCatOpen(false)}
        />
      )}


      {stockPopOpen && (
        <StockPopup
          unitShort={qtyUnit}
          initialStock={draft.singleStock}
          typed={stockSeed ?? undefined}
          initialAlert={draft.lowAlert}
          initialBatches={draft.batches}
          onSaveSingle={(st, a) => onChange({ stockMode: 'single', singleStock: st, lowAlert: a })}
          onSaveBatches={(batches, a) => onChange({ stockMode: 'batch', batches, lowAlert: a })}
          onClose={() => { setStockPopOpen(false); setStockSeed(null); nextAfterStock() }}
        />
      )}

      {barcodePopOpen && (
        <AddBarcodePopup
          initialBarcode={draft.barcode}
          onSaveBarcode={code => onChange({ barcode: code })}
          onClose={() => setBarcodePopOpen(false)}
        />
      )}

      {variantBarcodesOpen && (
        <ScanVariantBarcodesPopup
          firstCode={variantScan}
          variants={draft.variants}
          onSaveBarcodes={map =>
            onChange({
              variants: draft.variants.map(v => (map[v.id] !== undefined ? { ...v, barcode: map[v.id] } : v)),
            })
          }
          onClose={() => { setVariantBarcodesOpen(false); onVariantScanned() }}
        />
      )}

      {costAllOpen && (
        <ApplyValuePopup
          title="Purchase price"
          subtitle={`Same cost for all ${draft.variants.length} variants`}
          label="Purchase Price"
          prefix="₹"
          suffix={`/${unitLower}`}
          ctaLabel="Apply to all"
          placeholder="Enter cost"
          onApply={val => onChange({ purchasePrice: val })}
          onClose={() => setCostAllOpen(false)}
        />
      )}

      {imagesOpen && (
        <ProductImagesPopup
          photos={draft.photos}
          variants={draft.variants}
          onChangePhotos={next => onChange({ photos: next })}
          onOpenVariantPhotos={() => { setImagesOpen(false); setVarPhotosOpen(true) }}
          onClose={() => setImagesOpen(false)}
        />
      )}

      {varPhotosOpen && (
        <VariantPhotosPopup
          variants={draft.variants}
          onUploadForIds={(ids, img) =>
            onChange({ variants: draft.variants.map(v => (ids.includes(v.id) ? { ...v, img } : v)) })
          }
          onClose={() => setVarPhotosOpen(false)}
        />
      )}
    </div>
  )
}
