import { tr } from '../../../i18n/i18n'
import { getUnitShort, usualMin } from '../../../data/units'
import { useEffect, useRef, useState } from 'react'
import { FrameBox, StagePortal } from '../../../nav'
import Button from '../../../components/ui/Button'
import { Keys, NavyKeys } from '../../../components/ui/Kbd'
import Overlay from '../../../components/ui/Overlay'
import { markDirty } from '../../../components/ui/discardGuard'
import Toast, { type ToastNote } from '../../../components/ui/Toast'
import { usePhoneScan } from '../../../components/phoneScanner'
import useFormScan from '../../../components/useFormScan'
import { usePhotoPick } from '../../../components/ui/usePhotoPick'
import { useExit } from '../../../components/ui/useExit'
import CloseButton from '../../../components/ui/CloseButton'
import { BuyToggle } from './parts/ui'
import { moveByArrow } from '../../../components/ui/arrowFields'
import type { Product } from '../data'
import { draftFromProduct } from '../fromDraft'
import { barcodeOwner } from './barcodeOwner'
import BasicDetailsTab from './BasicDetailsTab'
import DiscountsTab from './DiscountsTab'
import VariantsTab from './VariantsTab'
import StockTab from './stock/StockTab'
import MoreDetailsTab from './finish/MoreDetailsTab'
import BuyTab from './finish/BuyTab'
import {
  createInitialDraft,
  rangeFilled,
  type AddProductDraft,
  type ProductTab,
} from './addProductState'

const SIDEBAR_TABS: {
  id: ProductTab
  label: string
  off: string
  on: string
}[] = [
  { id: 'basic', label: 'Basic details', off: '/figma/ap-tab-basic-off.svg', on: '/figma/ap-tab-basic-on.svg' },
  { id: 'discounts', label: 'Discounts', off: '/figma/ap-tab-discounts-off.svg', on: '/figma/ap-tab-discounts-on.svg' },
  { id: 'variants', label: 'Variants', off: '/figma/ap-tab-variants-off.svg', on: '/figma/ap-tab-variants-on.svg' },
  { id: 'more', label: 'More details', off: '/figma/ap-tab-more-off.svg', on: '/figma/ap-tab-more-on.svg' },
  { id: 'buy', label: 'BUY settings', off: '/figma/ap-tab-buy-off.svg', on: '/figma/ap-tab-buy-on.svg' },
]

export default function AddProductModal({
  onClose,
  onSave,
  name = '',
  product,
}: {
  onClose: () => void
  onSave: (draft: AddProductDraft) => void
  /** New Order passes what was typed when the search found nothing */
  name?: string
  /** Edit product: the form opens filled in and saves over it */
  product?: Product
}) {
  const [tab, setTab] = useState<ProductTab>('basic')
  const [stockSubView, setStockSubView] = useState(false)
  const [fromStock, setFromStock] = useState(false)
  const [draft, setDraft] = useState<AddProductDraft>(() => (product ? draftFromProduct(product) : { ...createInitialDraft(), name }))
  const [closing, close] = useExit(onClose)

  const patchDraft = (patch: Partial<AddProductDraft>) => setDraft(prev => ({ ...prev, ...patch }))

  const [note, setNote] = useState<ToastNote | null>(null)
  const [variantScan, setVariantScan] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const takeBarcode = (code: string) => {
    const owner = barcodeOwner(code)
    if (owner && !(product && owner.startsWith(product.name))) return setNote({ title: 'Barcode already used', detail: `${code} is on ${owner}. Not added` })
    if (draft.variants.length) {
      // each variant has its own barcode: carry on in the variant list, starting with this one
      if (draft.variants.some(v => v.barcode === code)) return setNote({ title: 'Barcode already added', detail: `${code} is on one of the variants` })
      if (draft.variants.every(v => v.barcode)) return setNote({ title: 'Every variant has a barcode', detail: `${code} was not added` })
      if (document.querySelectorAll('[data-overlay]').length > 1) return setNote({ title: 'Barcode not added', detail: 'Close this pop-up, then scan again' })
      setTab('basic'); setStockSubView(false); setVariantScan(code)
      return
    }
    setNote({ title: draft.barcode && draft.barcode !== code ? 'Barcode changed' : 'Barcode added', detail: code })
    patchDraft({ barcode: code })
    markDirty(panel.current) // closing now asks first, as after typing
  }
  useFormScan()
  usePhoneScan(!closing, takeBarcode)

  // photos sent from the phone go straight into this product, whichever section is open
  const { popup: fromPhone } = usePhotoPick(urls => {
    const n = draft.photos.length + urls.length
    setDraft(d => ({ ...d, photos: [...d.photos, ...urls] }))
    setNote({ title: urls.length > 1 ? 'Photos added' : 'Photo added', detail: n === 1 ? '1 photo on this product' : `${n} photos on this product` })
    markDirty(panel.current)
  }, { auto: !closing })

  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // bubble phase: stacked pop-ups handle Esc first (capture) and stop it, so Esc closes only the top layer
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.stopPropagation()
        if (stockSubView) setStockSubView(false)
        else closeRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stockSubView])

  const unitShort = getUnitShort(draft.unit)
  const mrpNum = Number(draft.mrp) || 0
  const costNum = Number(draft.purchasePrice) || 0
  const costError = draft.stockMode !== 'batch' && mrpNum > 0 && costNum > mrpNum

  const minVariantMrp = draft.variants.length
    ? Math.min(...draft.variants.map(v => Number(v.mrp) || Infinity))
    : mrpNum || 1100
  const discountError =
    draft.discountMode === 'regular' &&
    ((draft.regularUnit === '₹' && Number(draft.regularDiscount) > minVariantMrp) ||
      (draft.regularUnit === '%' && Number(draft.regularDiscount) > 100))

  const priced = draft.variants.length ? draft.variants.every(v => Number(v.mrp) > 0) || mrpNum > 0 : mrpNum > 0
  const canSave = !costError && !discountError && !!draft.name.trim() && priced

  const started = Boolean(draft.name.trim() || draft.mrp)
  // Subtitles stay fixed (the fill ring shows progress); only the discount error replaces one
  const SUBTITLES: Record<ProductTab, string> = {
    basic: 'Name, price & stock', discounts: 'Bulk order or customer price', variants: 'Size, colour, pack & more',
    more: 'Brand, min. qty, GST & HSN', buy: 'Quick chips & online selling',
  }
  const tabSubtitle = (id: ProductTab): { text: string; danger?: boolean } =>
    id === 'discounts' && discountError ? { text: 'More than lowest MRP', danger: true } : { text: SUBTITLES[id] }

  // How much of each section is filled: only the fields that matter (unit, toggles don't count);
  // a field counts once it holds something other than the blank draft's default (default min. qty, GST, notes don't)
  const has = (v: string, blank = '') => v.trim() !== '' && v !== blank
  const fill = (id: string): number => {
    const d = draft
    const parts: Record<string, boolean[]> = {
      basic: [has(d.name), has(d.mrp), has(d.purchasePrice), d.stockMode !== 'none', has(d.category), d.photos.length > 0, has(d.barcode)],
      discounts: [started && (d.discountMode === 'bulk' ? d.bulkRanges.some(rangeFilled) : has(d.regularDiscount))],
      variants: [d.variants.length > 0],
      more: [has(d.brand, BLANK.brand), has(d.minQty, usualMin(d.unit)), has(d.hsn, BLANK.hsn), has(d.gstPct, BLANK.gstPct)],
      buy: [has(d.buyDescription, BLANK.buyDescription), has(d.buyDeliveryNote, BLANK.buyDeliveryNote)],
    }
    const l = parts[id] ?? []
    return l.length ? l.filter(Boolean).length / l.length : 0
  }

  const at = SIDEBAR_TABS.findIndex(t => t.id === tab)
  const nextTab = SIDEBAR_TABS[at + 1]
  const openTab = (i: number) => { const t = SIDEBAR_TABS[i]; if (t) { setTab(t.id); setStockSubView(false) } }
  // Alt ] on the last section (Sell on BUY) wraps back to Basic details, like its Next button
  const goTab = (d: number) => openTab(d > 0 && at === SIDEBAR_TABS.length - 1 ? 0 : at + d)
  const save = () => { if (canSave) onSave(draft) }
  // Ctrl Enter (⌘ Enter) saves; Alt [ / Alt ] step to the previous / next section (physical key, so Mac ⌥ works)
  const toggleBuy = () => patchDraft({ featuredOnBuy: !draft.featuredOnBuy })
  const keys = useRef({ save, goTab, toggleBuy })
  keys.current = { save, goTab, toggleBuy }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.code === 'BracketLeft' || e.code === 'BracketRight')) { e.preventDefault(); e.stopPropagation(); keys.current.goTab(e.code === 'BracketRight' ? 1 : -1); return }
      // Ctrl Shift F (⌘ Shift F): Alt letters don't reach the page on the owner's machine
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && e.code === 'KeyF') { e.preventDefault(); e.stopPropagation(); keys.current.toggleBuy(); return }
      // a pop-up stacked on top (Add stock, Add barcode…) owns Ctrl Enter
      if (e.defaultPrevented || document.querySelectorAll('[data-overlay]').length > 1) return
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); keys.current.save() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <StagePortal>
      {fromPhone}
      {note && <Toast key={note.title + note.detail} title={note.title} detail={note.detail} onClose={() => setNote(null)} className="z-[80]" />}
      <div data-popup aria-modal="true" role="dialog" aria-label={product ? 'Edit product' : 'Add product'} className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div ref={panel} className={`relative bg-surface flex flex-col gap-[16px] h-[800px] max-h-[calc(100%-36px)] w-[1120px] max-w-[calc(100%-36px)] overflow-clip p-[24px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
            {/* Header */}
            <div className="flex gap-[8px] items-center shrink-0 w-full">
              <div className="flex flex-1 flex-col gap-[2px] min-w-0 leading-[normal]">
                <p className="font-medium text-heading-h2-plus text-ink">{product ? 'Edit product' : 'Add product'}</p>
                <p className="font-normal text-muted text-body-small truncate">
                  {draft.name || mrpNum
                    ? `${draft.name || 'New product'} · ₹${mrpNum.toLocaleString('en-IN')} / ${draft.unit}`
                    : 'New product'}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            {/* Body */}
            <div className="flex flex-1 min-h-0 overflow-y-clip w-full">
              {/* Left 5-tab sidebar */}
              <div className="border-r border-subtle flex flex-col h-full justify-between pr-[16px] shrink-0 w-[304px]">
                <div className="flex flex-col gap-[4px] w-full">
                  {SIDEBAR_TABS.map(t => {
                    const selected = t.id === tab
                    const sub = tabSubtitle(t.id)
                    return (
                      <button
                        key={t.id}
                        onClick={() => { setTab(t.id); setStockSubView(false) }}
                        className={`flex gap-[8px] h-[60px] items-center px-[12px] py-[10px] rounded-[12px] shrink-0 w-full text-left transition-colors ${
                          selected ? 'bg-brand/8' : 'hover:bg-brand/4'
                        }`}
                      >
                        <img alt="" className="size-[24px] shrink-0" src={selected ? t.on : t.off} />
                        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                          <p className={`text-body-large tracking-[-0.48px] leading-[1.2] font-normal ${selected ? 'text-brand' : 'text-ink'}`}>
                            {t.label}
                          </p>
                          <p className={`text-body-small leading-[1.2] truncate ${sub.danger ? 'text-danger font-medium' : 'text-muted'}`}>
                            {sub.text}
                          </p>
                        </div>
                        <FillRing value={fill(t.id)} />
                      </button>
                    )
                  })}
                </div>

                {/* Feature on BUY card at bottom of sidebar */}
                <div className="bg-surface border border-default flex gap-[12px] items-center pl-[16px] pr-[12px] py-[12px] rounded-[12px] w-full shrink-0">
                  <div className="flex flex-1 flex-col gap-[2px] min-w-0 leading-[normal]">
                    <p className="flex items-center gap-[8px] font-medium text-ink text-body-medium">Feature on BUY<Keys k={['Ctrl', 'Shift', 'F']} /></p>
                    <p className="text-muted text-body-small">Show in your online store</p>
                  </div>
                  <BuyToggle on={draft.featuredOnBuy} onChange={v => patchDraft({ featuredOnBuy: v })} />
                </div>
              </div>

              {/* Right tab workspace */}
              <div className="flex flex-1 flex-col h-full min-w-0 pl-[16px]" onKeyDown={moveByArrow}>
                {tab === 'basic' && stockSubView ? (
                  <StockTab
                    onBack={() => { setStockSubView(false); setFromStock(true) }}
                    draft={draft}
                    unitShort={unitShort}
                    onUpdateDraft={patchDraft}
                  />
                ) : tab === 'basic' ? (
                  <BasicDetailsTab
                    draft={draft}
                    onChange={patchDraft}
                    onOpenStockSubView={() => { setStockSubView(true); setFromStock(false) }}
                    focusNext={fromStock}
                    variantScan={variantScan}
                    onVariantScanned={() => setVariantScan('')}
                  />
                ) : tab === 'discounts' ? (
                  <DiscountsTab draft={draft} onChange={patchDraft} />
                ) : tab === 'variants' ? (
                  <VariantsTab draft={draft} onChange={patchDraft} />
                ) : tab === 'more' ? (
                  <MoreDetailsTab draft={draft} onChange={patchDraft} />
                ) : (
                  <BuyTab
                    draft={draft}
                    onChange={patchDraft}
                    onOpenVariants={() => setTab('variants')}
                    onOpenBasic={field => {
                      setTab('basic')
                      // put the cursor in the missing field (label text match), after Basic details renders
                      if (field) setTimeout(() => {
                        const label = [...document.querySelectorAll('[aria-modal] p, [aria-modal] label')].find(l => l.textContent?.trim().startsWith(tr(field)))
                        let up: HTMLElement | null | undefined = label?.parentElement, box: HTMLElement | null = null
                        for (let i = 0; up && !box && i < 4; i++, up = up.parentElement) box = up.querySelector<HTMLElement>('input, button')
                        box?.scrollIntoView({ block: 'center' }); box?.focus()
                        if (box?.tagName === 'BUTTON') box.click() // category / photo open their picker
                      }, 200)
                    }}
                  />
                )}

              </div>
            </div>

            {/* Footer spans the whole modal (1z) · lg buttons 16/32 · 16px */}
            <div className="flex items-center justify-between pt-[16px] shrink-0 w-full border-t border-subtle">
              <div className="flex items-center gap-[16px]">
                <p className="font-normal text-muted text-body-small whitespace-nowrap">
                  Only Basic details are required · you can add the rest later
                </p>
              </div>
              <div className="flex gap-[8px] items-center">
                {stockSubView && tab === 'basic' ? (
                  <Button variant="secondary" size="md" onClick={() => { setStockSubView(false); setTab('more') }}>
                    Next: More details
                  </Button>
                ) : tab === 'buy' ? (
                  <Button variant="secondary" size="md" onClick={() => openTab(0)}>
                    Next: {SIDEBAR_TABS[0].label}{<span className="ml-[8px] inline-flex align-middle"><Keys k={['Alt', ']']} /></span>}
                  </Button>
                ) : (
                  nextTab && (
                    <Button variant="secondary" size="md" onClick={() => setTab(nextTab.id)}>
                      Next: {nextTab.label}{<span className="ml-[8px] inline-flex align-middle"><Keys k={['Alt', ']']} /></span>}
                    </Button>
                  )
                )}
                <Button
                  variant="primary"
                  size="md"
                  className={!canSave ? 'opacity-40 pointer-events-none' : ''}
                  onClick={save}
                >
                  {product ? 'Save changes' : 'Save product'}<span className="ml-[8px] inline-flex align-middle"><NavyKeys k="Ctrl Enter" /></span>
                </Button>
              </div>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

const BLANK = createInitialDraft()

/** Small ring beside a section: how much of it is filled; a green tick when complete. */
function FillRing({ value }: { value: number }) {
  const c = 2 * Math.PI * 7
  const done = value >= 1
  // complete: a filled green tick, same as "Barcode added"
  if (done) return (
    <svg className="shrink-0 size-[18px] [animation:fadeIn_.18s_ease-out]" viewBox="0 0 24 24" role="img" aria-label="All filled">
      <circle cx="12" cy="12" r="12" fill="var(--color-success)" /><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="var(--color-white)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
  return (
    <svg className="shrink-0 size-[18px] -rotate-90" viewBox="0 0 18 18" role="img" aria-label={`${Math.round(value * 100)}% filled`}>
      <circle cx="9" cy="9" r="7" fill="none" stroke="var(--color-neutral-200)" strokeWidth="2.5" />
      {value > 0 && <circle cx="9" cy="9" r="7" fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinecap="round"
        strokeDasharray={`${c * value} ${c}`} className="transition-[stroke-dasharray] duration-300" />}
    </svg>
  )
}
