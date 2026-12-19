import { useEffect, useRef, useState } from 'react'
import { FrameBox, StagePortal } from '../../../nav'
import Button from '../../../components/ui/Button'
import { KbdHint, Keys } from '../../../components/ui/Kbd'
import Overlay from '../../../components/ui/Overlay'
import { useExit } from '../../../components/ui/useExit'
import CloseButton from '../../../components/ui/CloseButton'
import { BuyToggle } from './parts/ui'
import { moveByArrow } from '../../../components/ui/arrowFields'
import BasicDetailsTab from './BasicDetailsTab'
import DiscountsTab from './DiscountsTab'
import VariantsTab from './VariantsTab'
import StockTab from './stock/StockTab'
import MoreDetailsTab from './finish/MoreDetailsTab'
import BuyTab from './finish/BuyTab'
import {
  createInitialDraft,
  getUnitShort,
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
}: {
  onClose: () => void
  onSave: (draft?: AddProductDraft) => void
  /** New Order passes what was typed when the search found nothing */
  name?: string
}) {
  const [tab, setTab] = useState<ProductTab>('basic')
  const [stockSubView, setStockSubView] = useState(false)
  const [draft, setDraft] = useState<AddProductDraft>(() => ({ ...createInitialDraft(), name }))
  const [closing, close] = useExit(onClose)

  const patchDraft = (patch: Partial<AddProductDraft>) => setDraft(prev => ({ ...prev, ...patch }))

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

  const canSave = !costError && !discountError

  const started = Boolean(draft.name.trim() || draft.mrp)
  const tabSubtitle = (id: ProductTab): { text: string; danger?: boolean } => {
    if (id === 'basic') {
      if (draft.name || draft.mrp) {
        return { text: `${draft.name || 'New product'} · ₹${mrpNum.toLocaleString('en-IN')} / ${draft.unit}` }
      }
      return { text: 'Name, price & stock' }
    }
    if (id === 'discounts') {
      if (discountError) return { text: 'More than lowest MRP', danger: true }
      // The blank draft already carries 4 default bulk ranges and BUY chips, so those
      // summaries only show once the product has been started (1z shows the empty copy).
      const filled = draft.bulkRanges.filter(r => Number(r.qty) > 0 && Number(r.disc) > 0).length
      if (started && draft.discountMode === 'bulk' && filled > 0) {
        return { text: `Bulk order · ${filled} range${filled > 1 ? 's' : ''}${draft.variants.length ? ' · all variants' : ''}` }
      }
      if (started && draft.discountMode === 'regular' && draft.regularDiscount) {
        return { text: `${draft.regularDiscount}${draft.regularUnit} off` }
      }
      return { text: 'Bulk order or customer price' }
    }
    if (id === 'variants') {
      if (draft.variants.length > 0) {
        const attrNames = draft.attrDefs.map(a => a.name.toLowerCase()).join(' & ')
        return { text: `${draft.variants.length} variants${attrNames ? ` · ${attrNames}` : ''}` }
      }
      return { text: 'Size, colour, pack & more' }
    }
    if (id === 'more') return { text: 'Brand, min. qty, GST & HSN' }
    return {
      text: started && draft.buyQuickChips.length ? `Quick chips ${draft.buyQuickChips.join(', ')}` : 'Quick chips & online selling',
    }
  }

  const at = SIDEBAR_TABS.findIndex(t => t.id === tab)
  const nextTab = SIDEBAR_TABS[at + 1]
  const openTab = (i: number) => { const t = SIDEBAR_TABS[i]; if (t) { setTab(t.id); setStockSubView(false) } }
  const goTab = (d: number) => openTab(at + d)
  const save = () => { if (canSave) onSave(draft) }
  // Ctrl Enter (⌘ Enter) saves; Alt [ / Alt ] step to the previous / next section, Alt 1–5 jump to one (physical key, so Mac ⌥ works)
  const toggleBuy = () => patchDraft({ featuredOnBuy: !draft.featuredOnBuy })
  const keys = useRef({ save, goTab, openTab, toggleBuy })
  keys.current = { save, goTab, openTab, toggleBuy }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Section keys run first (capture phase), before any field: inside an input, Mac ⌥1–5 would otherwise type ¡ ™ £ ¢ ∞
      const digit = /^(Digit|Numpad)[1-5]$/.test(e.code) ? Number(e.code.slice(-1)) : 0
      if (e.altKey && !e.ctrlKey && !e.metaKey && digit) { e.preventDefault(); e.stopPropagation(); keys.current.openTab(digit - 1); return }
      if (e.altKey && (e.code === 'BracketLeft' || e.code === 'BracketRight')) { e.preventDefault(); e.stopPropagation(); keys.current.goTab(e.code === 'BracketRight' ? 1 : -1); return }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyB') { e.preventDefault(); e.stopPropagation(); keys.current.toggleBuy(); return }
      if (e.defaultPrevented) return
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); keys.current.save() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <StagePortal>
      <div data-popup aria-modal="true" role="dialog" aria-label="Add product" className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white flex flex-col gap-[16px] h-[800px] max-h-[calc(100%-36px)] w-[1120px] max-w-[calc(100%-36px)] overflow-clip p-[28px] rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}>
            {/* Header */}
            <div className="flex gap-[20px] items-center shrink-0 w-full">
              <div className="flex flex-1 flex-col gap-[2px] min-w-0 leading-[normal]">
                <p className="font-medium text-[22px] text-black">Add product</p>
                <p className="font-normal text-[#8a8989] text-[12px] truncate">
                  {draft.name || mrpNum
                    ? `${draft.name || 'New product'} · ₹${mrpNum.toLocaleString('en-IN')} / ${draft.unit}`
                    : 'New product'}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            {/* Body */}
            <div className="flex flex-1 min-h-0 overflow-clip w-full">
              {/* Left 5-tab sidebar */}
              <div className="border-r border-[#ececec] flex flex-col h-full justify-between pr-[16px] shrink-0 w-[304px]">
                <div className="flex flex-col gap-[4px] w-full">
                  {SIDEBAR_TABS.map((t, i) => {
                    const selected = t.id === tab
                    const sub = tabSubtitle(t.id)
                    return (
                      <button
                        key={t.id}
                        onClick={() => { setTab(t.id); setStockSubView(false) }}
                        className={`flex gap-[8px] h-[60px] items-center px-[12px] py-[10px] rounded-[12px] shrink-0 w-full text-left transition-colors ${
                          selected ? 'bg-[rgba(38,31,142,0.08)]' : 'hover:bg-[rgba(38,31,142,0.04)]'
                        }`}
                      >
                        <img alt="" className="size-[24px] shrink-0" src={selected ? t.on : t.off} />
                        <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                          <p className={`text-[16px] tracking-[-0.48px] leading-[1.2] font-normal ${selected ? 'text-[#261f8e]' : 'text-black'}`}>
                            {t.label}
                          </p>
                          <p className={`text-[12px] leading-[1.2] truncate ${sub.danger ? 'text-[#e20013] font-medium' : 'text-[#8a8989]'}`}>
                            {sub.text}
                          </p>
                        </div>
                        <span className="shrink-0"><Keys k={['Alt', String(i + 1)]} /></span>
                      </button>
                    )
                  })}
                </div>

                {/* Feature on BUY card at bottom of sidebar */}
                <div className="bg-white border border-[#e4e4e4] flex gap-[12px] items-center pl-[16px] pr-[12px] py-[12px] rounded-[12px] w-full shrink-0">
                  <div className="flex flex-1 flex-col gap-[2px] min-w-0 leading-[normal]">
                    <p className="flex items-center gap-[8px] font-medium text-black text-[14px]">Feature on BUY<Keys k={['Alt', 'B']} /></p>
                    <p className="text-[#8a8989] text-[12px]">Show in your online store</p>
                  </div>
                  <BuyToggle on={draft.featuredOnBuy} onChange={v => patchDraft({ featuredOnBuy: v })} />
                </div>
              </div>

              {/* Right tab workspace */}
              <div className="flex flex-1 flex-col h-full min-w-0 pl-[16px]" onKeyDown={moveByArrow}>
                {tab === 'basic' && stockSubView ? (
                  <StockTab
                    onBack={() => setStockSubView(false)}
                    draft={draft}
                    unitShort={unitShort}
                    onUpdateDraft={patchDraft}
                  />
                ) : tab === 'basic' ? (
                  <BasicDetailsTab
                    draft={draft}
                    onChange={patchDraft}
                    onOpenStockSubView={() => setStockSubView(true)}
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
                        const label = [...document.querySelectorAll('[aria-modal] p, [aria-modal] label')].find(l => l.textContent?.trim().startsWith(field))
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
            <div className="flex items-center justify-between pt-[16px] shrink-0 w-full border-t border-[#ececec]">
              <div className="flex items-center gap-[16px]">
                <p className="font-normal text-[#8a8989] text-[12px] whitespace-nowrap">
                  Only Basic details are required · you can add the rest later
                </p>
                <KbdHint k={['Alt', '1–5']} label="Section" />
                <KbdHint k={['Ctrl', 'Enter']} label="Save product" />
              </div>
              <div className="flex gap-[8px] items-center">
                {stockSubView && tab === 'basic' ? (
                  <Button variant="secondary" size="lg" onClick={() => { setStockSubView(false); setTab('more') }}>
                    Next: More details
                  </Button>
                ) : tab === 'buy' ? (
                  <Button variant="secondary" size="lg" onClick={() => setTab('more')}>
                    Back
                  </Button>
                ) : (
                  nextTab && (
                    <Button variant="secondary" size="lg" onClick={() => setTab(nextTab.id)}>
                      Next: {nextTab.label}
                    </Button>
                  )
                )}
                <Button
                  variant="primary"
                  size="lg"
                  className={!canSave ? 'opacity-40 pointer-events-none' : ''}
                  onClick={save}
                >
                  Save product
                </Button>
              </div>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
