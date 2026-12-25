import ProductPhoto from '../../components/ui/ProductPhoto'
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import { FrameBox, StagePortal } from '../../nav'
import { useSettingsState } from '../settings/settingsState'
import LabelDesignView from '../settings/label/LabelDesignView'
import { FittedLabel } from '../settings/label/LabelSticker'
import { productContent } from '../settings/label/labelData'
import { useShop } from '../settings/label/useShop'
import Toast from '../../components/ui/Toast'
import Overlay from '../../components/ui/Overlay'
import CloseButton from '../../components/ui/CloseButton'
import { useExit } from '../../components/ui/useExit'
import { KbdHint } from '../../components/ui/Kbd'
import type { Product } from './data'
import DottedLine from '../../components/ui/DottedLine'
import Stepper from '../../components/ui/Stepper'
import Toggle from '../../components/ui/Toggle'

type Props = {
  product: Product
  onSaveBarcode: (productId: string, barcode: string) => void
  onPrint: (count: number) => void
  onClose: () => void
}

export default function PrintBarcodeModal({ product: p, onSaveBarcode, onPrint, onClose }: Props) {
  const [closing, close] = useExit(onClose)
  const variants = p.variants && p.variants.length > 0 ? p.variants : null
  const [variantIdx, setVariantIdx] = useState(0)
  const [copies, setCopies] = useState(10)
  const [perStock, setPerStock] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanInput, setScanInput] = useState('')
  // the design comes from Settings › Barcode labels; a size typed here is for this print only
  const { labelDesign } = useSettingsState()
  const shop = useShop()
  const [size, setSize] = useState<{ w: string; h: string } | null>(null)
  const { w: widthMm, h: heightMm } = size ?? { w: String(labelDesign.widthMm), h: String(labelDesign.heightMm) }
  const design = { ...labelDesign, widthMm: Math.max(15, Number(widthMm) || 0), heightMm: Math.max(10, Number(heightMm) || 0) }
  // Label design opens its sheet right here
  const [designOpen, setDesignOpen] = useState(false)
  const openSettings = () => setDesignOpen(true)
  const designRef = useRef(false); designRef.current = designOpen // the sheet owns the keys while open
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)

  const currentVar = variants ? variants[variantIdx] : null
  const activeBarcode = currentVar?.barcode || p.barcode || ''
  const hasBarcode = Boolean(activeBarcode)
  const hasBarcodeRef = useRef(hasBarcode); hasBarcodeRef.current = hasBarcode
  const stockCount = variants ? variants.reduce((s, v) => s + Math.max(0, v.stock), 0) : Math.max(0, p.stock ?? 0)
  const printCount = perStock ? stockCount : copies

  const closeRef = useRef(close)
  closeRef.current = close
  const actionRef = useRef<() => void>(() => {})

  const handleGenerate = () => {
    const generated = `2 9 0 0 0 0 0 ${(1000 + Math.floor(Math.random() * 8999)).toString().split('').join(' ')}`
    onSaveBarcode(p.id, generated)
  }

  actionRef.current = () => {
    if (!hasBarcode) {
      handleGenerate()
    } else if (printCount > 0) {
      onPrint(printCount)
      close()
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (designRef.current) return
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
      if (e.altKey && e.code === 'KeyS' && !hasBarcodeRef.current) { e.preventDefault(); e.stopPropagation(); setScanning(true) }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); actionRef.current() }
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && document.activeElement instanceof HTMLInputElement) { // Enter: next field, then save
        const box = document.activeElement.closest('[role="dialog"], [aria-modal], form') ?? document.body
        const fields = [...box.querySelectorAll<HTMLInputElement>('input:not([type=checkbox]):not([type=radio]):not([disabled])')]
        const i = fields.indexOf(document.activeElement)
        e.preventDefault(); e.stopPropagation()
        if (i >= 0 && i < fields.length - 1) fields[i + 1].focus(); else actionRef.current()
      }
      if (variants && e.key === 'ArrowRight' && document.activeElement?.closest('[data-variant-pager]')) {
        e.preventDefault(); e.stopPropagation(); setVariantIdx(i => Math.min(variants.length - 1, i + 1))
      }
      if (variants && e.key === 'ArrowLeft' && document.activeElement?.closest('[data-variant-pager]')) {
        e.preventDefault(); e.stopPropagation(); setVariantIdx(i => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [variants])

  const displayPrice = currentVar ? `₹${currentVar.price}` : `₹${p.priceNum}`

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div role="dialog" aria-modal="true" className={`relative bg-surface flex flex-col gap-[24px] overflow-hidden p-[24px] rounded-[28px] w-[780px] max-h-[calc(100%-40px)] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full shrink-0">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Print barcode label</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">
                  {hasBarcode
                    ? 'For the shelf or the pack — scan it at billing'
                    : `${p.name} · no barcode yet`}
                </p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex gap-[16px] items-stretch w-full">
              {/* Preview pane */}
              <div className="flex flex-col w-[268px] shrink-0">
                {!hasBarcode ? (
                  <div className="bg-neutral-60 flex flex-1 flex-col gap-[6px] items-center justify-center p-[24px] rounded-[15px]">
                    <img alt="" className="size-[32px]" src="/figma/prod-barcode-empty.svg" />
                    <p className="font-medium text-default text-body-large">No barcode yet</p>
                    <p className="font-normal text-muted text-body-small text-center">
                      Add one to print labels for this product
                    </p>
                  </div>
                ) : (
                  <div className="border border-default flex flex-1 flex-col gap-[8px] items-center justify-center p-[16px] rounded-[15px]">
                    <div className="my-auto"><FittedLabel design={design} content={productContent(shop, p, currentVar)} maxW={234} maxH={200} /></div>
                    {variants && variants.length > 1 && (() => {
                      const MAX_DOTS = 7
                      const start = Math.max(0, Math.min(variants.length - MAX_DOTS, variantIdx - Math.floor(MAX_DOTS / 2)))
                      const shownDots = variants.slice(start, start + MAX_DOTS)
                      return (
                      <>
                        <DottedLine />
                        <div data-variant-pager className="flex w-full gap-[8px] items-center">
                          <button
                            onClick={() => setVariantIdx(i => Math.max(0, i - 1))}
                            disabled={variantIdx === 0}
                            className={`bg-brand/10 flex shrink-0 items-center justify-center p-[6px] rounded-[50px] size-[28px] ${variantIdx === 0 ? 'opacity-40' : 'hover:bg-brand/15'}`}
                          >
                            <img alt="Prev" className="size-[16px]" src="/figma/prod-prev-arrow.svg" />
                          </button>
                          <div className="flex min-w-0 flex-1 flex-col gap-[4px] items-center">
                            <p className="w-full truncate text-center font-medium text-brand text-body-small">
                              {currentVar?.label} · {variantIdx + 1} of {variants.length}
                            </p>
                            <div className="flex gap-[4px] items-center">
                              {shownDots.map((v, k) => {
                                const idx = start + k
                                return (
                                  <span
                                    key={v.id}
                                    className={`size-[5px] shrink-0 rounded-full transition-colors ${idx === variantIdx ? 'bg-brand' : 'bg-neutral-280'}`}
                                  />
                                )
                              })}
                            </div>
                          </div>
                          <button
                            onClick={() => setVariantIdx(i => Math.min(variants.length - 1, i + 1))}
                            disabled={variantIdx === variants.length - 1}
                            className={`bg-brand/10 flex shrink-0 items-center justify-center p-[6px] rounded-[50px] size-[28px] ${variantIdx === variants.length - 1 ? 'opacity-40' : 'hover:bg-brand/15'}`}
                          >
                            <img alt="Next" className="size-[16px] rotate-180" src="/figma/prod-next-arrow.svg" />
                          </button>
                        </div>
                      </>
                      )
                    })()}
                  </div>
                )}
              </div>

              {/* Print settings */}
              <div className="flex flex-1 flex-col gap-[16px] min-w-0 justify-center">
                <div className="bg-surface border border-default flex flex-col px-[16px] py-[2px] rounded-[15px] w-full">
                  <div className="flex gap-[12px] items-center py-[12px] w-full">
                    <ProductPhoto src={currentVar?.img || p.img} className="size-[40px] rounded-[12px]" />
                    <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                      <p className="font-medium text-default text-body-large truncate">
                        {!hasBarcode
                          ? p.name
                          : variants && variants.length > 1
                          ? `${variants.length} variants`
                          : currentVar?.label || p.name}
                      </p>
                      <div className="flex gap-[6px] items-center">
                        {!hasBarcode ? (
                          <p className="font-normal text-muted text-body-small">
                            {displayPrice} · No barcode yet
                          </p>
                        ) : variants && variants.length > 1 ? (
                          <p className="font-normal text-tertiary text-body-small truncate">
                            {variants.map(v => v.label).join(', ')}
                          </p>
                        ) : (
                          <>
                            <p className="font-normal text-tertiary text-body-small">{displayPrice}</p>
                            <div className="bg-surface-subtle flex items-center px-[4px] py-[2px] rounded-[8px]">
                              <img alt="" className="size-[14px]" src="/figma/prod-barcode-chip.svg" />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {hasBarcode && variants && variants.length > 1 && (
                      <button
                        onClick={() => setVariantIdx(i => (i + 1) % variants.length)}
                        className="flex gap-[2px] items-center shrink-0 rounded-[8px] px-[4px] py-[2px] font-medium text-brand text-body-medium outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                      >
                        Change
                        <img alt="" className="size-[16px]" src="/figma/prod-chevron-right.svg" />
                      </button>
                    )}
                  </div>

                  {scanning && !hasBarcode && (
                    <div className="pb-[12px] flex gap-[8px] items-center">
                      <input
                        autoFocus
                        value={scanInput}
                        onChange={e => setScanInput(e.target.value)}
                        placeholder="Scan or type 12–13 digit barcode"
                        className="flex-1 bg-surface border border-brand rounded-[12px] px-[12px] py-[8px] text-body-medium outline-none"
                      />
                      <button
                        onClick={() => {
                          if (scanInput.trim()) {
                            onSaveBarcode(p.id, scanInput.trim())
                            setScanning(false)
                          }
                        }}
                        className="press bg-brand text-inverse px-[14px] py-[8px] rounded-[12px] text-body-small-plus font-medium"
                      >
                        Save
                      </button>
                    </div>
                  )}

                  <DottedLine />

                  <div className={`flex items-center justify-between min-h-[56px] py-[10px] ${!hasBarcode ? 'opacity-30 pointer-events-none' : ''}`}>
                    <div className="flex flex-col gap-[2px]">
                      <p className="font-medium text-default text-body-medium">Label size</p>
                      <p className="font-normal text-tertiary text-body-small">Width × height, in mm</p>
                    </div>
                    <div className="flex gap-[6px] items-center">
                      <input
                        value={widthMm}
                        onChange={e => setSize({ w: e.target.value.replace(/\D/g, '').slice(0, 3), h: heightMm })} aria-label="Label width" inputMode="numeric"
                        className="bg-surface border-2 border-strong focus:border-brand outline-none text-center font-medium text-default text-body-large p-[8px] rounded-[10px] w-[68px]"
                      />
                      <span className="text-tertiary text-body-medium">×</span>
                      <input
                        value={heightMm}
                        onChange={e => setSize({ w: widthMm, h: e.target.value.replace(/\D/g, '').slice(0, 3) })} aria-label="Label height" inputMode="numeric"
                        className="bg-surface border-2 border-strong focus:border-brand outline-none text-center font-medium text-default text-body-large p-[8px] rounded-[10px] w-[68px]"
                      />
                    </div>
                  </div>

                  <DottedLine />

                  <div className={`flex items-center justify-between min-h-[56px] py-[10px] ${!hasBarcode ? 'opacity-30 pointer-events-none' : ''}`}>
                    <div className="flex flex-col gap-[2px]">
                      <p className="font-medium text-default text-body-medium">Print count as per stock</p>
                      <p className="font-normal text-tertiary text-body-small">
                        One label for each unit in stock · {stockCount} total
                      </p>
                    </div>
                    <Toggle on={perStock} onChange={setPerStock} />
                  </div>

                  <DottedLine />

                  <div className={`flex items-center justify-between min-h-[56px] py-[10px] ${!hasBarcode ? 'opacity-30 pointer-events-none' : perStock ? 'opacity-40 pointer-events-none' : ''}`}>
                    <div className="flex flex-col gap-[2px]">
                      <p className="font-medium text-default text-body-medium">Copies</p>
                      <p className="font-normal text-tertiary text-body-small">
                        {perStock
                          ? currentVar ? `${currentVar.stock} in stock for ${currentVar.label}` : `Using ${stockCount} in stock`
                          : variants ? 'For each variant' : 'Labels to print'}
                      </p>
                    </div>
                    <Stepper
                      label="copies"
                      disabled={perStock || !hasBarcode}
                      value={String(perStock ? (currentVar ? Math.max(0, currentVar.stock) : stockCount) : copies)}
                      onMinus={() => setCopies(c => Math.max(1, c - 1))}
                      onPlus={() => setCopies(c => c + 1)}
                    />
                  </div>

                  <DottedLine />

                  <button
                    onClick={openSettings}
                    className={`flex items-center justify-between min-h-[56px] py-[10px] w-full rounded-[10px] text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${!hasBarcode ? 'opacity-30 pointer-events-none' : ''}`}
                  >
                    <div className="flex flex-col gap-[2px]">
                      <p className="font-medium text-default text-body-medium">Label design</p>
                      <p className="font-normal text-tertiary text-body-small">Size, details and spacing on every label</p>
                    </div>
                    <img alt="" className="size-[16px]" src="/figma/prod-chevron-right.svg" />
                  </button>

                </div>

                {!hasBarcode && (
                  <p className="font-normal text-muted text-body-small leading-normal">
                    Generate: we make a new barcode for you, just print it. Scan: use the barcode already printed on the pack — with your USB or Bluetooth scanner, or type it in.
                  </p>
                )}
              </div>
            </div>

            <div className="h-[1px] bg-surface-muted w-full shrink-0" />

            <div className="flex gap-[16px] items-center w-full shrink-0">
              <KbdHint k="Enter" label="Next field" />
              <div className="ml-auto flex gap-[8px] items-center">
                {!hasBarcode ? (
                  <>
                    <Button size="md" variant="secondary" keys="Alt S" onClick={() => setScanning(true)}>
                      Scan barcode
                    </Button>
                    <Button size="md" keys="Ctrl Enter" onClick={handleGenerate}>
                      Generate barcode
                    </Button>
                  </>
                ) : (
                  <>
                    <Button size="md" variant="secondary" onClick={close}>
                      Cancel
                    </Button>
                    <Button size="md" disabled={printCount === 0} keys="Ctrl Enter" onClick={() => { onPrint(printCount); close() }}>
                      Print {printCount} {printCount === 1 ? 'label' : 'labels'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </FrameBox>
        {designOpen && <LabelDesignView onBack={() => { setDesignOpen(false); setSize(null) }} onToast={setToast} />}
        {toast && <Toast title={toast.title} detail={toast.detail} onClose={() => setToast(null)} className="absolute bottom-[32px] left-1/2 z-[60] -translate-x-1/2" />}
      </div>
    </StagePortal>
  )
}
