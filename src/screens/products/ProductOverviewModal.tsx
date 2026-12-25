import ProductPhoto from '../../components/ui/ProductPhoto'
import BuyImg from '../../components/ui/BuyImg'
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import Kbd, { NavyKeys } from '../../components/ui/Kbd'
import { FIT_MARGIN, FrameBox, StagePortal, useStage } from '../../nav'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import { BuyToggle } from '../../components/ui/Toggle'
import DottedLine from '../../components/ui/DottedLine'
import BuyVariantsModal from './BuyVariantsModal'
import ProductPhotosModal, { shotsOf } from './ProductPhotosModal'
import { ic } from './addproduct/variants/assets'
import { bulkPrice } from '../../data/pricing'
import { productPrice, variantsOf, type Product, type VariantOption } from './data'
import { vendorForProduct } from '../vendors/vendorsState'
import { VIMG } from '../vendors/data'
import { openWhatsapp } from '../../components/whatsapp'

type Props = {
  product: Product
  onClose: () => void
  onToggleBuy: (id: string, val: boolean) => void
  onDelete: (id: string) => void
  /** true while a confirm sits on top: this pop-up ignores keys */
  keysPaused?: boolean
  onPrintBarcode: () => void
  onAddStock: () => void
  onEdit: () => void
  onAddToBill: () => void
  onShare?: () => void
  /** saves which variants show on BUY (Feature on BUY · choose variants) */
  onSaveVariants?: (id: string, variants: VariantOption[]) => void
  onSavePhotos: (id: string, photos: string[]) => void
  /** Vendor card › View vendor: opens Vendors on that vendor */
  onViewVendor?: (vendorId: string) => void
}

export default function ProductOverviewModal({
  product: p,
  onClose,
  onToggleBuy,
  onDelete,
  keysPaused,
  onPrintBarcode,
  onAddStock,
  onEdit,
  onAddToBill,
  onShare,
  onSaveVariants,
  onSavePhotos,
  onViewVendor,
}: Props) {
  const [closing, close] = useExit(onClose)
  const { frameHeight, height: stageH } = useStage() // cap at the window so the body scrolls instead of FrameBox shrinking the pop-up
  const closeRef = useRef(close)
  closeRef.current = close
  const [variantsOpen, setVariantsOpen] = useState(false)
  const [photosOpen, setPhotosOpen] = useState(false)
  const pausedRef = useRef(false)
  pausedRef.current = variantsOpen || photosOpen || !!keysPaused // a pop-up on top (variants, photos, delete confirm) answers its own keys
  const keyActs = useRef<Record<string, () => void>>({})
  keyActs.current = {
    n: () => { close(); onAddToBill() },
    p: () => { close(); onPrintBarcode() },
    a: () => { close(); onAddStock() },
    e: () => { close(); onEdit() },
    v: () => { if (hasVariants) setVariantsOpen(true) },
    i: () => setPhotosOpen(true),
    f: () => onToggleBuy(p.id, !p.featuredOnBuy),
    w: () => { if (supplier) openWhatsapp(supplier.vendor.phone) },
    o: () => { if (supplier && onViewVendor) { close(); onViewVendor(supplier.vendor.id) } },
  }
  const supplier = vendorForProduct(p)
  const shots = shotsOf(p).length

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
      // N add to bill, P print barcode, A add stock, E edit, V variants on BUY, I photos, F feature on BUY (plain letters: nothing to type in here)
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement | null)?.tagName === 'INPUT') return
      const act = keyActs.current[e.key.toLowerCase()]
      if (act) { e.preventDefault(); e.stopPropagation(); act() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const buyVariants = variantsOf(p)
  const hasVariants = buyVariants.length > 0
  const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const marginRs = p.costNum != null ? Math.max(0, p.priceNum - p.costNum) : null
  const marginPct = marginRs != null && p.priceNum > 0 ? Math.round((marginRs / p.priceNum) * 100) : null
  const featuredVariantsCount = buyVariants.filter(v => v.featuredOnBuy && v.stock > 0).length
  const stockLabel = p.stock == null || p.stock <= 0 ? 'Out of stock' : `In stock · ${p.stock} ${p.unit === 'pc' ? 'pcs' : p.unit}`
  const stockGreen = p.stock != null && p.stock > 0

  const price = productPrice(p)
  const unitName = p.unit === 'pc' ? 'pcs' : p.unit
  // bulk discount: the usual price first, then one row per range
  const steps = (p.bulk ?? []).map((t, i, all) => ({
    range: all[i + 1] ? `${t.from} → ${all[i + 1].from - 1} ${unitName}` : `${t.from} ${unitName} & above`,
    badge: t.unit === '%' ? `${t.off}% off` : `₹${t.off} off`, note: '', priceLabel: `₹${bulkPrice(p.priceNum, p.bulk, t.from)} / ${p.unit}`,
  }))
  const tiers = [
    ...(!steps.length || p.bulk![0].from > 1 ? [{ range: steps.length ? `1 → ${p.bulk![0].from - 1} ${unitName}` : `1 ${p.unit} & above`, badge: '', note: 'Regular', priceLabel: steps.length ? `₹${p.priceNum} / ${p.unit}` : price.price }] : []),
    ...steps,
  ]

  const buyCard = (
    <div className="flex flex-col gap-[4px] w-full">
      <div className="flex items-center justify-between w-full">
        <p className="font-medium text-default text-body-small">BUY store</p>
      </div>
      <div className="bg-surface border border-default flex flex-col px-[16px] rounded-[20px] w-full">
        <div className="flex gap-[8px] items-center min-h-[64px] py-[12px] w-full">
          <div className="flex flex-1 flex-col gap-[4px] min-w-0">
            <p className="flex items-center gap-[8px] font-medium text-secondary text-body-large leading-[1.2]">Feature on BUY<Kbd>F</Kbd></p>
            <p className="font-light text-buy text-body-small leading-[1.2] truncate">
              buy.example.com/sharma-super-mart/{slug}
            </p>
          </div>
          <div className="flex gap-[6px] items-center shrink-0">
            <button
              onClick={onShare}
              aria-label="Share on BUY"
              className="press bg-buy/10 hover:bg-buy/15 flex items-center px-[12px] py-[6px] rounded-[58px]"
            >
              <BuyImg className="size-[20px]" src="/figma/prod-sent.svg" />
            </button>
            <BuyToggle on={p.featuredOnBuy} onChange={v => onToggleBuy(p.id, v)} />
          </div>
        </div>
        {hasVariants && (
          <>
            <DottedLine />
            <button type="button" onClick={() => setVariantsOpen(true)}
              className="group flex items-center justify-between py-[16px] w-full text-left">
              <p className="flex items-center gap-[8px] font-normal text-label text-body-medium">Variants featured on BUY<Kbd>V</Kbd></p>
              <div className="flex gap-[4px] items-center">
                <p className={`font-medium text-body-medium ${featuredVariantsCount ? 'text-success' : 'text-tertiary'}`}>
                  {featuredVariantsCount} of {buyVariants.length}
                </p>
                <img alt="" className="size-[20px] transition-transform group-hover:translate-x-[4px]" src="/figma/prod-arrow-right-round.svg" />
              </div>
            </button>
          </>
        )}
      </div>
    </div>
  )

  const variantsCard = (
    <div className="flex flex-col gap-[4px] w-full">
      <div className="flex items-center justify-between text-body-small w-full">
        <p className="font-medium text-default">Variants</p>
        <p className="font-normal text-tertiary">{p.options > 1 ? `${p.options} variants` : 'Single item'}</p>
      </div>
      <div className="bg-surface border border-default flex flex-col px-[16px] py-[2px] rounded-[15px] w-full">
        {(p.attrRows ?? [{ name: 'Pack', values: p.variantsSubtitle }]).map((row, idx) => (
          <div key={row.name}>
            {idx > 0 && <DottedLine />}
            <div className="flex items-center justify-between py-[14px] w-full">
              <p className="font-normal text-label text-body-medium">{row.name}</p>
              <p className="font-medium text-default text-body-medium">{row.values}</p>
            </div>
          </div>
        ))}
        <DottedLine />
        <div className="flex items-center justify-between py-[14px] w-full">
          <p className="font-normal text-label text-body-medium">Barcodes</p>
          <p className={`font-medium text-body-medium ${p.barcode ? 'text-success' : 'text-tertiary'}`}>
            {p.barcode ? (p.options > 1 ? `All ${p.options} added` : p.barcode) : 'Not added'}
          </p>
        </div>
      </div>
    </div>
  )

  // Every variant with its own price and stock (only when there is more than one)
  const vs = p.variants ?? []
  const unit = p.unit === 'pc' ? 'pcs' : p.unit
  const variantTable = vs.length > 1 && (
    <div className="flex flex-col gap-[4px] w-full">
      <div className="flex items-center justify-between text-body-small w-full">
        <p className="font-medium text-default">All variants</p>
        <p className="font-normal text-tertiary">{vs.length} variants</p>
      </div>
      <div className="bg-surface border border-default rounded-[15px] px-[16px] w-full">
        <div className="grid grid-cols-[2fr_2fr_1fr_1fr_1fr_1fr] gap-[16px] py-[8px] text-body-small text-tertiary border-b border-dashed border-default">
          <p>Variant</p><p>Barcode</p><p className="text-right">MRP</p><p className="text-right">Selling price</p><p className="text-right">Purchase price</p><p className="text-right">Stock</p>
        </div>
        {vs.map((v, i) => (
          <div key={v.id} className={`grid grid-cols-[2fr_2fr_1fr_1fr_1fr_1fr] gap-[16px] py-[8px] text-body-medium ${i < vs.length - 1 ? 'border-b border-dashed border-default' : ''}`}>
            <p className="font-medium text-default truncate">{v.label}</p>
            <p className="text-label truncate">{v.barcode ?? '—'}</p>
            <p className="text-right text-label">{v.mrp != null ? `₹${v.mrp}` : '—'}</p>
            <p className="text-right font-medium text-default">₹{v.price}</p>
            <p className="text-right text-label">{p.cost}</p>
            <p className={`text-right font-medium ${v.stock > 0 ? 'text-default' : 'text-danger-560'}`}>{v.stock} {unit}</p>
          </div>
        ))}
      </div>
    </div>
  )

  // Vendor card: who you buy this from, last buy, WhatsApp / View vendor
  const v = supplier?.vendor
  const lastBuy = supplier?.item ? supplier.item.lastBoughtNote.replace(/^Last bought at /, '') : v ? `${p.cost} · ${v.lastBought.replace(/, \d{4}$/, '')}` : ''
  const vendorCard = (
    <div className="flex flex-col gap-[4px] w-full">
      <div className="flex items-center justify-between text-body-small w-full">
        <p className="font-medium text-default">Vendor</p>
        {v && <p className="font-normal text-tertiary">Bought {v.timesBought30Days} {v.timesBought30Days === 1 ? 'time' : 'times'} · last 30 days</p>}
      </div>
      <div className="bg-surface border border-default flex gap-[16px] items-center p-[16px] rounded-[15px] w-full">
        {v ? (
          <>
            <img alt="" className="block size-[40px] shrink-0 rounded-full bg-primary-90 p-[8px]" src="/figma/hg-van.svg" />
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <p className="font-medium text-default text-body-large leading-[1.2] truncate">{v.name}</p>
              <p className="font-normal text-tertiary text-body-small leading-[1.2] truncate">{v.area} · {v.phone} · {supplier?.item?.linked ? 'not bought yet' : `last bought at ${lastBuy}`}</p>
            </div>
            <div className="flex gap-[8px] items-center shrink-0">
              <Button size="md" variant="secondary" icon={VIMG.whatsapp} keys="W" onClick={() => openWhatsapp(v.phone)}>WhatsApp</Button>
              {onViewVendor && <Button size="md" variant="secondary" keys="O" onClick={() => { close(); onViewVendor(v.id) }}>View vendor</Button>}
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-[4px]">
            <p className="font-medium text-default text-body-medium leading-[1.2]">No vendor yet</p>
            <p className="font-normal text-tertiary text-body-small leading-[1.2]">Add it to a vendor or buy it once, and the vendor shows here.</p>
          </div>
        )}
      </div>
    </div>
  )

  const discountCard = (
    <div className="flex flex-1 flex-col gap-[4px] w-full">
      <p className="font-medium leading-[1.2] text-default text-body-small">Discount</p>
      <div className="bg-surface border border-default flex flex-1 flex-col rounded-[15px] w-full overflow-hidden">
        <div className="flex gap-[8px] items-center leading-[1.2] px-[16px] py-[14px] w-full">
          <p className="flex-1 font-normal text-default text-body-medium">
            {tiers.length > 1 ? `${tiers.length} prices by quantity` : 'Standard price'}
          </p>
          {p.hasDiscount && (
            <p className="font-medium text-success text-body-small whitespace-nowrap">
              {tiers[tiers.length - 1]?.badge ? `Up to ${tiers[tiers.length - 1].badge}` : 'Discount active'}
            </p>
          )}
        </div>
        <div className="flex flex-col px-[16px] pb-[4px] w-full">
          {tiers.map((t, i) => (
            <div key={i}>
              <DottedLine />
              <div className="flex items-center justify-between py-[14px] w-full whitespace-nowrap">
                <p className="font-normal text-label text-body-medium">{t.range}</p>
                <div className="flex gap-[6px] items-center">
                  {t.note && <p className="font-normal text-muted text-body-small">{t.note}</p>}
                  {t.badge && <p className="font-medium text-success text-body-small">{t.badge}</p>}
                  <p className="font-medium text-default text-body-medium">{t.priceLabel}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div style={{ maxHeight: Math.min(frameHeight - 40, stageH - 2 * FIT_MARGIN) }} className={`relative bg-surface flex flex-col gap-[24px] overflow-hidden p-[24px] rounded-[28px] w-[880px] ${closing ? 'pop-out' : 'pop-in'}`}>
            {/* Header */}
            <div className="flex gap-[16px] items-center w-full shrink-0">
              <div className="flex flex-1 gap-[16px] items-center min-w-0">
                <button type="button" onClick={() => setPhotosOpen(true)} aria-label="Photos" className="press shrink-0 rounded-[14px]">
                  <ProductPhoto src={p.img} className="size-[64px] rounded-[14px] border border-default transition-colors hover:border-brand" />
                </button>
                <div className="flex flex-1 flex-col gap-[6px] min-w-0">
                  <p className="font-medium leading-[1.2] text-heading-h2 text-ink truncate">{p.name}</p>
                  <div className="flex flex-wrap gap-[10px] items-center">
                    <p className="font-normal leading-[1.2] text-muted text-body-small">
                      {p.category || 'Uncategorised'}
                    </p>
                    {p.barcode && (
                      <div className="bg-neutral-790/5 flex gap-[6px] items-center px-[8px] py-[4px] rounded-[36px]">
                        <img alt="" className="size-[16px]" src="/figma/prod-barcode-sm.svg" />
                        <p className="font-normal text-neutral-790 text-body-small whitespace-nowrap">{p.barcode}</p>
                      </div>
                    )}
                    <button type="button" onClick={() => setPhotosOpen(true)} className="press flex items-center gap-[4px] rounded-[36px] bg-brand/10 px-[8px] py-[4px] text-body-small font-medium leading-[1.2] text-brand hover:bg-brand/15">
                      <img alt="" src={ic.image02} className="block size-[16px]" />
                      <span>{shots === 0 ? 'Add photos' : shots === 1 ? '1 photo' : `${shots} photos`}</span><Kbd>I</Kbd>
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex gap-[8px] items-center shrink-0">
                {/* destructive action always comes first */}
                <button
                  onClick={() => onDelete(p.id)}
                  aria-label="Delete product"
                  className="press bg-danger/10 hover:bg-danger/16 flex h-[42px] items-center justify-center rounded-[50px] w-[60px]"
                >
                  <img alt="" className="size-[20px]" src="/icons/trash.svg" />
                </button>
                <CloseButton onClick={close} />
              </div>
            </div>

            <div className="h-[1px] bg-surface-muted w-full shrink-0" />

            {/* Body */}
            <div className="flex flex-col gap-[24px] overflow-y-auto slim-scrollbar edge-bar flex-1 min-h-0">
              {hasVariants ? (
                <div className="flex gap-[24px] items-start w-full">
                  <div className="flex flex-1 flex-col gap-[24px] min-w-0">
                    {buyCard}
                    <div className="flex flex-col gap-[4px] w-full">
                      <div className="flex items-center justify-between text-body-small w-full">
                        <p className="font-medium text-default">Price &amp; stock</p>
                        <p className="font-normal text-tertiary">Purchase price is only shown to you</p>
                      </div>
                      <div className="bg-surface border border-default flex flex-col px-[16px] py-[2px] rounded-[15px] w-full">
                        <div className="flex items-center justify-between py-[14px]">
                          <p className="font-normal text-label text-body-medium">Selling price</p>
                          <p className="font-medium text-default text-body-medium">{price.price}{price.was && <span className="ml-[4px] text-body-small font-normal text-placeholder line-through">{price.was}</span>}</p>
                        </div>
                        <DottedLine />
                        <div className="flex items-center justify-between py-[14px]">
                          <p className="font-normal text-label text-body-medium">Purchase price</p>
                          <p className="font-medium text-default text-body-medium">{p.cost}</p>
                        </div>
                        <DottedLine />
                        <div className="flex items-center justify-between py-[14px]">
                          <p className="font-normal text-label text-body-medium">Margin</p>
                          <div className="flex gap-[6px] items-center">
                            <p className="font-normal text-tertiary text-body-small">
                              {marginRs != null ? `₹${marginRs} per ${p.unit}` : '—'}
                            </p>
                            {marginPct != null && <p className="font-medium text-success text-body-medium">{marginPct}%</p>}
                          </div>
                        </div>
                        <DottedLine />
                        <div className="flex items-center justify-between py-[14px]">
                          <p className="font-normal text-label text-body-medium">Stock in hand</p>
                          <p className={`font-medium text-body-medium ${stockGreen ? 'text-success' : 'text-danger-560'}`}>
                            {stockLabel}
                          </p>
                        </div>
                        <DottedLine />
                        <div className="flex items-center justify-between py-[14px]">
                          <p className="font-normal text-label text-body-medium">Low stock alert</p>
                          <p className="font-medium text-default text-body-medium">
                            Below {p.lowAlert ?? 5} {p.unit === 'pc' ? 'pcs' : p.unit}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-[24px] min-w-0 self-stretch">
                    {variantsCard}
                    {discountCard}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-[4px] w-full">
                    <div className="flex items-center justify-between text-body-small w-full">
                      <p className="font-medium text-default">Price &amp; stock</p>
                      <p className="font-normal text-tertiary">Purchase price is only shown to you</p>
                    </div>
                    <div className="bg-surface border border-default flex items-stretch rounded-[15px] w-full overflow-hidden">
                      <div className="flex flex-1 flex-col gap-[6px] px-[20px] py-[16px]">
                        <p className="text-tertiary text-body-small">Selling price</p>
                        <p className="font-medium text-default text-body-large">{price.price}{price.was && <span className="ml-[4px] text-body-small font-normal text-placeholder line-through">{price.was}</span>}</p>
                      </div>
                      <div className="bg-neutral-200 w-px" />
                      <div className="flex flex-1 flex-col gap-[6px] px-[20px] py-[16px]">
                        <p className="text-tertiary text-body-small">Purchase price</p>
                        <p className="font-medium text-default text-body-large">{p.cost}</p>
                      </div>
                      <div className="bg-neutral-200 w-px" />
                      <div className="flex flex-1 flex-col gap-[6px] px-[20px] py-[16px]">
                        <p className="text-tertiary text-body-small">Margin</p>
                        <div className="flex gap-[6px] items-center">
                          <p className="text-tertiary text-body-small">{marginRs != null ? `₹${marginRs} per ${p.unit}` : '—'}</p>
                          {marginPct != null && <p className="font-medium text-success text-body-large">{marginPct}%</p>}
                        </div>
                      </div>
                      <div className="bg-neutral-200 w-px" />
                      <div className="flex flex-1 flex-col gap-[6px] px-[20px] py-[16px]">
                        <p className="text-tertiary text-body-small">Stock in hand</p>
                        <p className={`font-medium text-body-large ${stockGreen ? 'text-success' : 'text-danger-560'}`}>
                          {p.stock ?? 0} {p.unit === 'pc' ? 'pcs' : p.unit}
                        </p>
                        <p className="text-tertiary text-body-small">Alert below {p.lowAlert ?? 5} {p.unit === 'pc' ? 'pcs' : p.unit}</p>
                      </div>
                    </div>
                  </div>
                  {buyCard}
                  <div className="flex gap-[24px] items-start w-full">
                    <div className="flex-1 min-w-0">{variantsCard}</div>
                    <div className="flex-1 min-w-0 flex">{discountCard}</div>
                  </div>
                </>
              )}
              {vendorCard}
              {variantTable}
            </div>

            <div className="h-[1px] bg-surface-muted w-full shrink-0" />

            {/* Footer */}
            <div className="flex items-center justify-between w-full shrink-0">
              <div className="flex gap-[8px] items-center">
                <button
                  onClick={() => { close(); onPrintBarcode() }}
                  className="press bg-surface border border-brand flex gap-[8px] h-[42px] items-center justify-center px-[20px] rounded-[30px] text-brand font-medium text-body-medium"
                >
                  <img alt="" className="size-[18px]" src="/figma/prod-printer.svg" />
                  Print Barcode<Kbd>P</Kbd>
                </button>
                <button
                  onClick={() => { close(); onAddStock() }}
                  className="press bg-surface border border-brand flex gap-[8px] h-[42px] items-center justify-center px-[20px] rounded-[30px] text-brand font-medium text-body-medium"
                >
                  <img alt="" className="size-[18px]" src="/figma/prod-package.svg" />
                  Add New Stock<Kbd>A</Kbd>
                </button>
                <button
                  onClick={() => { close(); onAddToBill() }}
                  className="press bg-surface border border-brand flex gap-[8px] h-[42px] items-center justify-center px-[20px] rounded-[30px] text-brand font-medium text-body-medium"
                >
                  <img alt="" className="size-[18px]" src="/figma/hg-add-01-navy.svg" />
                  Add to bill<Kbd>N</Kbd>
                </button>
              </div>
              <Button size="md" icon="/figma/prod-edit.svg" onClick={() => { close(); onEdit() }}>Edit Product Details<span className="ml-[8px] inline-flex align-middle"><NavyKeys k="E" /></span></Button>
            </div>
          </div>
        </FrameBox>
      </div>
      {photosOpen && <ProductPhotosModal product={p} onSave={list => onSavePhotos(p.id, list)} onClose={() => setPhotosOpen(false)} />}
      {variantsOpen && (
        <BuyVariantsModal product={p} variants={buyVariants}
          onSave={vs => onSaveVariants?.(p.id, vs)} onClose={() => setVariantsOpen(false)}
          onAddStock={() => { setVariantsOpen(false); close(); onAddStock() }} />
      )}
    </StagePortal>
  )
}
