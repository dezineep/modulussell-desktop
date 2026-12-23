import { usePhoneScan } from '../../../components/phoneScanner'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import DateField from '../../../components/ui/DateField'
import { AUTO_BARCODE } from './addProductState'
import Button from '../../../components/ui/Button'
import { Keys } from '../../../components/ui/Kbd'
import { FrameBox, StagePortal } from '../../../nav'
import Overlay from '../../../components/ui/Overlay'
import CloseButton from '../../../components/ui/CloseButton'
import { useExit } from '../../../components/ui/useExit'
import { barcodeOwner } from './barcodeOwner'
import { type BatchItem } from './addProductState'
import DottedLine from '../../../components/ui/DottedLine'

const imgArrow = '/figma/prod-link-arrow.svg'
const imgPlus = '/figma/ap-plus-navy-14.svg'
const imgTrash = '/icons/trash.svg'
const imgChevron = '/figma/ap-chevron-right.svg'
const EASE = 'cubic-bezier(.3,.7,.2,1)'

/** 10/20 · 14px pop-up buttons (pop-up over the Add product modal). */
function PopBtn({ primary, disabled, onClick, keys, children }: { primary?: boolean; disabled?: boolean; onClick: () => void; keys?: string; children: ReactNode }) {
  return <Button size="md" variant={primary ? 'primary' : 'secondary'} disabled={disabled} onClick={onClick} keys={keys}>{children}</Button>
}

function PopHeader({ title, subtitle, onClose }: { title: string; subtitle: string; onClose: () => void }) {
  return (
    <div className="flex gap-[8px] items-center w-full shrink-0">
      <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
        <p className="font-medium text-[20px] text-black tracking-[-0.4px]">{title}</p>
        <p className="font-normal text-[#757575] text-[12px] tracking-[-0.24px]">{subtitle}</p>
      </div>
      <CloseButton onClick={onClose} />
    </div>
  )
}

const newBatch = (n: number, qty = ''): BatchItem =>
  ({ id: `b-${Date.now()}-${n}`, batch: n ? `B-${2041 + n * 17}` : '', qty, expiry: '', purchasePrice: '' })

/**
 * Stock pop-up: 1z2/1c Add stock (480) ⇄ 1z3/1z4 Batch-wise stock (720) in ONE card.
 * Switching morphs the card width + height and cross-fades the content (handoff §5.2).
 */
export function StockPopup({
  unitShort, initialView = 'single', initialStock, typed, initialAlert, initialBatches,
  onSaveSingle, onSaveBatches, onClose,
}: {
  unitShort: string
  initialView?: 'single' | 'batch'
  initialStock: string
  /** digits typed on the Stock field before it opened: they replace the old value */
  typed?: string
  initialAlert: string
  initialBatches: BatchItem[]
  onSaveSingle: (stock: string, alert: string) => void
  onSaveBatches: (batches: BatchItem[], alert: string) => void
  onClose: () => void
}) {
  const [closing, close] = useExit(onClose)
  const [view, setView] = useState(initialView)
  const [stock, setStock] = useState(typed ?? initialStock)
  const [alert, setAlert] = useState(initialAlert)
  const [batches, setBatches] = useState<BatchItem[]>(initialBatches.length ? initialBatches : [newBatch(0)])

  // height morph: measure the active content
  const inner = useRef<HTMLDivElement>(null)
  const [h, setH] = useState<number>()
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    setH(el.offsetHeight)
    return () => ro.disconnect()
  }, [view])

  const totalQty = batches.reduce((t, b) => t + (Number(b.qty) || 0), 0)
  const valid = batches.filter(b => Number(b.qty) > 0)
  const hasVal = stock.trim() !== '' && Number(stock) >= 0
  const saveSingle = () => { if (hasVal) { onSaveSingle(stock, alert); close() } }
  const saveBatches = () => { if (totalQty > 0) { onSaveBatches(batches, alert); close() } }
  const addBatch = () => setBatches(prev => [...prev, newBatch(prev.length)])
  const toBatch = () => {
    if (stock && !batches.some(b => b.qty)) setBatches([{ ...batches[0], qty: stock }])
    setView('batch')
  }

  const st = useRef({ view, saveSingle, saveBatches, addBatch, close })
  st.current = { view, saveSingle, saveBatches, addBatch, close }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const c = st.current
      if (e.key === 'Escape') { e.stopPropagation(); if (c.view === 'batch') setView('single'); else c.close() }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (c.view !== 'batch') c.saveSingle(); else if (e.ctrlKey || e.metaKey) c.saveBatches(); else c.addBatch() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  const W = view === 'single' ? 480 : 720
  const cell = 'min-w-0 w-full bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] flex gap-[4px] h-[40px] items-center px-[12px] rounded-[10px]'
  const cellInput = 'flex-1 min-w-0 bg-transparent outline-none text-[16px] text-[#1a1a1a] placeholder:text-[#8c8c8c]'
  const cols = batches.length > 1 ? 'grid-cols-[repeat(4,minmax(0,1fr))_24px]' : 'grid-cols-[repeat(4,minmax(0,1fr))]'

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white overflow-clip rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}
            style={{ width: W, height: h, transition: `width .32s ${EASE}, height .32s ${EASE}` }}>
            <div ref={inner} key={view} className="fade-in flex flex-col gap-[24px] p-[24px]" style={{ width: W }}>
              {view === 'single' ? (
                <>
                  <PopHeader title="Add stock" subtitle="How much do you have right now?" onClose={close} />
                  <div className="flex flex-col gap-[16px] w-full">
                    <div className="flex gap-[16px] items-start w-full">
                      {[{ label: 'Stock in hand', v: stock, set: setStock, ph: '0', auto: true }, { label: 'Low stock alert', v: alert, set: setAlert, ph: 'Optional' }].map(f => (
                        <div key={f.label} className="flex flex-1 flex-col gap-[4px] min-w-0">
                          <p className="font-medium leading-[1.2] text-[#646464] text-[14px] tracking-[-0.24px]">{f.label}</p>
                          <label className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] focus-within:border-[#261f8e] flex gap-[8px] items-center">
                            <input autoFocus={f.auto} value={f.v} placeholder={f.ph}
                              onChange={e => f.set(e.target.value.replace(/[^0-9.]/g, ''))}
                              className="flex-1 min-w-0 bg-transparent outline-none leading-[1.2] text-[#2b2b2b] text-[16px] placeholder:text-[#8c8c8c]" />
                            <span className="leading-[1.2] text-[#8a8989] text-[13px]">{unitShort}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                    <p key={alert ? 'a' : 'n'} className="fade-in font-normal leading-[1.2] text-[#8a8989] text-[12px]">
                      {alert.trim() ? `We'll remind you when stock drops to ${alert} ${unitShort}.` : 'Set an alert to get reminded before you run out.'}
                    </p>
                    <button onClick={toBatch} className="group flex gap-[4px] items-center self-start font-medium text-[#2a2580] text-[13px]">
                      Add batch-wise stock
                      <img alt="" className="size-[16px] transition-transform group-hover:translate-x-[4px]" src={imgArrow} />
                    </button>
                  </div>
                  <DottedLine />
                  <div className="flex gap-[16px] items-center justify-end w-full">
                    <div className="flex gap-[8px] items-center">
                      <PopBtn onClick={close} keys="Esc">Cancel</PopBtn>
                      <PopBtn primary disabled={!hasVal} onClick={saveSingle} keys="Enter">{initialStock ? 'Save stock' : 'Add stock'}</PopBtn>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <PopHeader title="Batch-wise stock" subtitle="Each delivery with its own expiry and purchase price" onClose={close} />
                  <div className="flex items-baseline justify-between w-full -mt-[4px]">
                    {totalQty > 0 ? (
                      <p className="font-normal text-[#636363] text-[13px]">
                        <span className="font-medium text-[#1a1a1a] text-[18px]">{totalQty} {unitShort}</span>{'  '}in {valid.length} {valid.length === 1 ? 'batch' : 'batches'}
                      </p>
                    ) : <p className="font-medium text-[#1a1a1a] text-[13px]">Stock in hand</p>}
                    <p className={`text-[12px] ${valid.some(b => b.expiry) ? 'text-[#c2730d]' : 'text-[#9e9e9e]'}`}>
                      {valid.some(b => b.expiry) ? `Next expiry ${valid.find(b => b.expiry)?.expiry} · billed first` : 'Billing sells the earliest expiry first'}
                    </p>
                  </div>
                  <div className="flex flex-col w-full -mt-[8px]">
                    <div className="flex flex-col max-h-[264px] overflow-y-auto slim-scrollbar edge-bar">
                      <div className={`sticky -top-px z-[1] shrink-0 bg-white grid ${cols} gap-[16px] pb-[8px] text-[#636363] text-[12px]`}>
                        <p>Batch no.</p><p>Quantity *</p><p>Expiry date</p><p>Purchase price</p>{batches.length > 1 && <span />}
                      </div>
                      {batches.map((b, i) => {
                        const up = (patch: Partial<BatchItem>) => setBatches(prev => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))
                        return (
                          <div key={b.id} className={`row-in grid ${cols} gap-[16px] items-center py-[4px]`}>
                            <label className={cell}><input value={b.batch} onChange={e => up({ batch: e.target.value })} placeholder="e.g. B-2041" className={cellInput} /></label>
                            <label className={cell}>
                              <input autoFocus={i === batches.length - 1} value={b.qty} onChange={e => up({ qty: e.target.value.replace(/[^0-9.]/g, '') })} className={cellInput} />
                              <span className="text-[#9e9e9e] text-[12px] shrink-0">{unitShort}</span>
                            </label>
                            <label className={cell}>
                              <DateField cell value={b.expiry} onChange={v => up({ expiry: v })} title="Select Expiry Date" clearable
                                trailing={b.daysLeft && <span className="text-[#c2730d] text-[11px] font-medium shrink-0">{b.daysLeft}</span>} />
                            </label>
                            <label className={cell}>
                              <span className={`text-[14px] shrink-0 ${b.purchasePrice ? 'text-[#1a1a1a]' : 'text-[#9e9e9e]'}`}>₹</span>
                              <input value={b.purchasePrice} onChange={e => up({ purchasePrice: e.target.value.replace(/[^0-9.]/g, '') })} placeholder="Optional" className={cellInput} />
                            </label>
                            {batches.length > 1 && (
                              <button onClick={() => setBatches(prev => prev.filter((_, j) => j !== i))} aria-label="Remove batch"
                                className="press flex items-center justify-center size-[24px] rounded-[8px] hover:bg-[rgba(226,0,19,0.08)]">
                                <img alt="" className="size-[18px]" src={imgTrash} />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex items-center justify-between pt-[8px] w-full">
                      <button onClick={addBatch} className="press flex gap-[4px] items-center font-medium text-[#2a2580] text-[13px]">
                        <img alt="" className="size-[14px]" src={imgPlus} />Add batch
                      </button>
                      <p className="text-[#636363] text-[12px]">Total {totalQty} {unitShort}</p>
                    </div>
                  </div>
                  <div className="flex gap-[24px] items-end w-full">
                    <div className="flex flex-col gap-[8px] w-[300px]">
                      <p className="text-[#636363] text-[12px]">Low stock alert</p>
                      <label className="bg-white border-2 border-[#c4c4c4] focus-within:border-[#261f8e] flex gap-[8px] h-[44px] items-center px-[16px] rounded-[14px]">
                        <input value={alert} onChange={e => setAlert(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Optional" className={cellInput} />
                        <span className="text-[#9e9e9e] text-[12px]">{unitShort}</span>
                      </label>
                    </div>
                    <button onClick={() => setView('single')} className="group flex gap-[4px] h-[48px] items-center font-medium text-[#261f8e] text-[13px] tracking-[-0.39px]">
                      Switch to single stock
                      <img alt="" className="size-[16px] transition-transform group-hover:translate-x-[4px]" src={imgArrow} />
                    </button>
                  </div>
                  <DottedLine />
                  <div className="flex gap-[16px] items-center justify-between w-full">
                    <p className="text-[#9e9e9e] text-[12px] whitespace-pre">
                      {valid.length > 1 ? 'Click a batch to edit  ·  Enter  new batch' : 'Tab  next field  ·  Enter  new batch'}
                    </p>
                    <div className="flex gap-[8px] items-center">
                      <PopBtn onClick={() => setView('single')} keys="Esc">Back</PopBtn>
                      <PopBtn primary disabled={totalQty <= 0} onClick={saveBatches} keys="Ctrl Enter">Save stock</PopBtn>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}

export function AddBarcodePopup({
  initialBarcode,
  onSaveBarcode,
  onClose,
}: {
  initialBarcode: string
  onSaveBarcode: (code: string) => void
  onClose: () => void
}) {
  const [closing, close] = useExit(onClose)
  const [code, setCode] = useState(initialBarcode === AUTO_BARCODE ? '' : initialBarcode)
  const closeRef = useRef(close)
  closeRef.current = close
  // G = Generate while it shows (barcodes are digits, so G is never typed into the number box)
  const genRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() }
      else if (e.code === 'KeyG' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && genRef.current) {
        e.preventDefault(); e.stopPropagation(); genRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  usePhoneScan(true, setCode)

  const trimmed = code.trim()
  const duplicateProduct = barcodeOwner(trimmed)
  const scannedOk = trimmed.length >= 6 && !duplicateProduct

  const simulateScan = () => setCode('8901526300143')
  // no number yet: it is generated after the product is saved
  const generateCode = () => { onSaveBarcode(AUTO_BARCODE); close() }
  genRef.current = !scannedOk && /^\d*$/.test(trimmed) ? generateCode : null

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-white flex flex-col gap-[24px] p-[24px] rounded-[28px] w-[480px] h-[610px] max-h-[calc(100%-36px)] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Add barcode</p>
                <p className="font-normal text-[#757575] text-[12px] tracking-[-0.24px]">One barcode for this product</p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex flex-1 flex-col gap-[8px] min-h-0 w-full">
              <button
                type="button"
                onClick={simulateScan}
                className="bg-white border border-[#e4e4e4] hover:border-[#261f8e]/40 flex gap-[14px] items-center pl-[12px] pr-[16px] py-[12px] rounded-[16px] shadow-[0_2px_8px_rgba(0,0,0,0.04)] w-full text-left transition-colors"
              >
                <div className="bg-[#eeedfb] rounded-[12px] shrink-0 size-[64px] relative overflow-hidden">
                  <div className="absolute h-[62.896px] left-[-3px] top-px w-[70.487px]">
                    <img alt="" className="absolute left-[10.84px] top-[54.22px] w-[48.799px] h-[6.507px]" src="/figma/ap-scan-shadow.svg" />
                    <img alt="" className="absolute left-[6.51px] top-[14.64px] size-[8.675px] ill-twinkle" src="/figma/ap-scan-sp1.svg" />
                    <img alt="" className="absolute left-[58.02px] top-[11.93px] size-[7.049px] ill-twinkle" style={{ animationDelay: '400ms' }} src="/figma/ap-scan-sp2.svg" />
                    <img alt="" className="absolute left-[58.02px] top-[43.92px] size-[4.88px] ill-twinkle" style={{ animationDelay: '200ms' }} src="/figma/ap-scan-dot1.svg" />
                    <img alt="" className="absolute left-[5.96px] top-[37.41px] size-[3.253px] ill-twinkle" style={{ animationDelay: '600ms' }} src="/figma/ap-scan-dot2.svg" />
                    <div className="absolute left-[19.52px] top-[22.77px] w-[35.244px] h-[35.786px] ill-float-slow">
                      <img alt="" className="absolute left-[1.75px] top-[1.75px] w-[29.82px] h-[29.82px]" src="/figma/ap-scan-v0.svg" />
                      <img alt="" className="absolute left-[1.75px] top-[7.17px] w-[25.48px] h-[25.48px]" src="/figma/ap-scan-v2.svg" />
                      <img alt="" className="absolute left-[26.15px] top-[1.75px] w-[6.51px] h-[30.91px]" src="/figma/ap-scan-v1.svg" />
                      <img alt="" className="absolute left-[1.75px] top-[1.75px] w-[30.82px] h-[6.33px]" src="/figma/ap-scan-lid.svg" />
                      <img alt="" className="absolute left-[4.4px] top-[14.1px] w-[3.8px] h-[2.71px]" src="/figma/ap-scan-v3.svg" />
                      <img alt="" className="absolute left-[19.6px] top-[14.1px] w-[3.8px] h-[2.71px]" src="/figma/ap-scan-v3.svg" />
                      <img alt="" className="absolute left-[6.8px] top-[11.2px] w-[2.71px] h-[2.71px]" src="/figma/ap-scan-v4.svg" />
                      <img alt="" className="absolute left-[18.3px] top-[11.2px] w-[2.71px] h-[2.71px]" src="/figma/ap-scan-v4.svg" />
                      <img alt="" className="absolute left-[11.1px] top-[12.8px] w-[5.86px] h-[2.06px]" src="/figma/ap-scan-v5.svg" />
                      <img alt="" className="absolute left-[5.25px] top-[18.37px] w-[17.49px] h-[10.49px]" src="/figma/ap-scan-sticker.svg" />
                      <span aria-hidden className="absolute left-[8.2px] top-[20.6px] w-[1.2px] h-[6px] bg-[#45416a]" />
                      <span aria-hidden className="absolute left-[10.6px] top-[20.6px] w-[2px] h-[6px] bg-[#45416a]" />
                      <span aria-hidden className="absolute left-[14px] top-[20.6px] w-[1px] h-[6px] bg-[#45416a]" />
                      <span aria-hidden className="absolute left-[16.4px] top-[20.6px] w-[1.8px] h-[6px] bg-[#45416a]" />
                      <span aria-hidden className="absolute left-[19.4px] top-[20.6px] w-[1px] h-[6px] bg-[#45416a]" />
                      <div className="absolute left-[-1.75px] w-[35.86px] h-[1.5px] bg-[#f06262] rounded-full shadow-[0_0_4px_#f06262] ill-box-scan" />
                    </div>
                    <img alt="" className="absolute left-0 top-0 w-[70.487px] h-[62.896px]" src="/figma/ap-scan-brackets.svg" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                  <p className="font-semibold text-[#1a1a1a] text-[15px]">
                    {duplicateProduct
                      ? 'Scan a different pack'
                      : scannedOk
                      ? 'Barcode scanned · EAN-13'
                      : 'Ready to scan'}
                  </p>
                  <p className="font-normal text-[#737373] text-[12px]">
                    {duplicateProduct
                      ? 'Or type another number below.'
                      : scannedOk
                      ? 'Scan again to replace it.'
                      : 'Scan the barcode on the pack.'}
                  </p>
                </div>
                <div className="bg-[#e8f7eb] flex gap-[6px] items-center px-[10px] py-[5px] rounded-[999px] shrink-0">
                  <span className="size-[6px] rounded-full bg-[#077a19]" />
                  <span className="font-medium text-[#077a19] text-[12px]">
                    {scannedOk ? 'Scanned' : 'Listening'}
                  </span>
                </div>
              </button>

              <div className="flex flex-col gap-[8px] pt-[8px] w-full">
                <p className="text-[#636363] text-[12px]">
                  {scannedOk && !duplicateProduct ? 'Barcode number' : 'Or type the number under the bars'}
                </p>
                <label className={`bg-white flex gap-[8px] h-[44px] items-center px-[16px] rounded-[14px] ${
                  duplicateProduct
                    ? 'border-[1.5px] border-[#e20013]'
                    : scannedOk
                    ? 'border-2 border-[#c4c4c4] focus-within:border-[#2a2580] focus-within:shadow-[0_0_0_1px_#2a2580]'
                    : 'border-[1.5px] border-[#2a2580]'
                }`}>
                  {(scannedOk || duplicateProduct) && (
                    <img alt="" className="size-[18px] shrink-0" src="/figma/ap-barcode.svg" />
                  )}
                  <input
                    autoFocus
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    placeholder="e.g. 8901 0382 1544 7"
                    className="flex-1 min-w-0 bg-transparent outline-none text-[#1a1a1a] text-[16px] placeholder:text-[#8c8c8c]"
                  />
                </label>
                {duplicateProduct && (
                  <div className="flex flex-col gap-[2px] text-[12px]">
                    <p className="text-[#e20013]">
                      Already used by {duplicateProduct}. Scan a different code.
                    </p>
                    <button onClick={close} className="text-[#261f8e] font-medium self-start hover:underline">
                      Open that product <img alt="" className="inline size-[12px] align-[-2px]" src={imgChevron} />
                    </button>
                  </div>
                )}
              </div>

              {!scannedOk && (
                <>
                  <div className="flex gap-[8px] items-center py-[8px] w-full">
                    <div className="flex-1 h-px bg-[#e4e4e4]" />
                    <span className="text-[#9e9e9e] text-[12px]">or</span>
                    <div className="flex-1 h-px bg-[#e4e4e4]" />
                  </div>

                  <div className="bg-white border border-[#e4e4e4] flex gap-[16px] items-center p-[16px] rounded-[16px] w-full">
                    <div className="relative shrink-0 size-[64px] rounded-[12px] overflow-hidden">
                      <img alt="" className="absolute left-[6.22px] top-[6.22px] size-[51.556px]" src="/figma/ap-gen-bg.svg" />
                      <img alt="" className="absolute left-[10.26px] top-[15.95px] w-[38.083px] h-[23.931px] ill-tag-tilt" src="/figma/ap-gen-tag.svg" />
                      <img alt="" className="absolute left-[45.33px] top-[11.11px] size-[9.778px] ill-twinkle" src="/figma/ap-gen-sp.svg" />
                    </div>
                    <div className="flex flex-1 flex-col gap-[6px] min-w-0">
                      <p className="font-medium text-[#1a1a1a] text-[14px]">No barcode on the pack?</p>
                      <p className="text-[#737373] text-[12px]">We&apos;ll create one. Print it later from Products.</p>
                      <button
                        type="button"
                        onClick={generateCode}
                        className="press self-start flex items-center gap-[8px] bg-white border border-[#261f8e] h-[36px] px-[16px] rounded-[30px] font-medium text-[#261f8e] text-[14px]"
                      >
                        Generate<Keys k={['G']} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="h-px bg-[#e4e4e4] w-full shrink-0" />

            <div className="flex items-center justify-end w-full">
              <div className="flex gap-[8px] items-center">
                <Button size="md" variant="secondary" onClick={close}>Cancel</Button>
                <Button size="md" disabled={!scannedOk} onClick={() => { onSaveBarcode(trimmed); close() }}>Save barcode</Button>
              </div>
            </div>
          </div>
        </FrameBox>
      </div>
    </StagePortal>
  )
}
