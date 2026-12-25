import { phoneLinkOpen, showPhoneLink, usePhoneScan } from '../../../components/phoneScanner'
import useScanStatus from '../../../components/useScanStatus'
import Badge from '../../../components/ui/Badge'
import ScanArt from '../../../components/ui/ScanArt'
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
        <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">{title}</p>
        <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">{subtitle}</p>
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
  const cell = 'min-w-0 w-full bg-surface border-2 border-strong focus-within:border-brand flex gap-[4px] h-[40px] items-center px-[12px] rounded-[10px]'
  const cellInput = 'flex-1 min-w-0 bg-transparent outline-none text-body-large text-neutral-930 placeholder:text-placeholder'
  const cols = batches.length > 1 ? 'grid-cols-[repeat(4,minmax(0,1fr))_24px]' : 'grid-cols-[repeat(4,minmax(0,1fr))]'

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-surface overflow-clip rounded-[28px] ${closing ? 'pop-out' : 'pop-in'}`}
            style={{ width: W, height: h, transition: `width .32s ${EASE}, height .32s ${EASE}` }}>
            <div ref={inner} key={view} className="fade-in flex flex-col gap-[24px] p-[24px]" style={{ width: W }}>
              {view === 'single' ? (
                <>
                  <PopHeader title="Add stock" subtitle="How much do you have right now?" onClose={close} />
                  <div className="flex flex-col gap-[16px] w-full">
                    <div className="flex gap-[16px] items-start w-full">
                      {[{ label: 'Stock in hand', v: stock, set: setStock, ph: '0', auto: true }, { label: 'Low stock alert', v: alert, set: setAlert, ph: 'Optional' }].map(f => (
                        <div key={f.label} className="flex flex-1 flex-col gap-[4px] min-w-0">
                          <p className="font-medium leading-[1.2] text-secondary text-body-medium tracking-[-0.24px]">{f.label}</p>
                          <label className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                            <input autoFocus={f.auto} value={f.v} placeholder={f.ph}
                              onChange={e => f.set(e.target.value.replace(/[^0-9.]/g, ''))}
                              className="flex-1 min-w-0 bg-transparent outline-none leading-[1.2] text-default text-body-large placeholder:text-placeholder" />
                            <span className="leading-[1.2] text-muted text-body-small-plus">{unitShort}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                    <p key={alert ? 'a' : 'n'} className="fade-in font-normal leading-[1.2] text-muted text-body-small">
                      {alert.trim() ? `We'll remind you when stock drops to ${alert} ${unitShort}.` : 'Set an alert to get reminded before you run out.'}
                    </p>
                    <button onClick={toBatch} className="group flex gap-[4px] items-center self-start font-medium text-primary-610 text-body-small-plus">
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
                      <p className="font-normal text-secondary text-body-small-plus">
                        <span className="font-medium text-neutral-930 text-heading-h3">{totalQty} {unitShort}</span>{'  '}in {valid.length} {valid.length === 1 ? 'batch' : 'batches'}
                      </p>
                    ) : <p className="font-medium text-neutral-930 text-body-small-plus">Stock in hand</p>}
                    <p className={`text-body-small ${valid.some(b => b.expiry) ? 'text-warning-620' : 'text-neutral-440'}`}>
                      {valid.some(b => b.expiry) ? `Next expiry ${valid.find(b => b.expiry)?.expiry} · billed first` : 'Billing sells the earliest expiry first'}
                    </p>
                  </div>
                  <div className="flex flex-col w-full -mt-[8px]">
                    <div className="flex flex-col max-h-[264px] overflow-y-auto slim-scrollbar edge-bar">
                      <div className={`sticky -top-px z-[1] shrink-0 bg-surface grid ${cols} gap-[16px] text-secondary text-body-small`}>
                        <p>Batch no.</p><p>Quantity *</p><p>Expiry date</p><p>Purchase price</p>{batches.length > 1 && <span />}
                      </div>
                      {batches.map((b, i) => {
                        const up = (patch: Partial<BatchItem>) => setBatches(prev => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)))
                        return (
                          <div key={b.id} className={`row-in grid ${cols} gap-[16px] items-center py-[4px]`}>
                            <label className={cell}><input value={b.batch} onChange={e => up({ batch: e.target.value })} placeholder="e.g. B-2041" className={cellInput} /></label>
                            <label className={cell}>
                              <input autoFocus={i === batches.length - 1} value={b.qty} onChange={e => up({ qty: e.target.value.replace(/[^0-9.]/g, '') })} className={cellInput} />
                              <span className="text-neutral-440 text-body-small shrink-0">{unitShort}</span>
                            </label>
                            <label className={cell}>
                              <DateField cell value={b.expiry} onChange={v => up({ expiry: v })} title="Select Expiry Date" clearable
                                trailing={b.daysLeft && <span className="text-warning-620 text-caption-plus font-medium shrink-0">{b.daysLeft}</span>} />
                            </label>
                            <label className={cell}>
                              <span className={`text-body-medium shrink-0 ${b.purchasePrice ? 'text-neutral-930' : 'text-neutral-440'}`}>₹</span>
                              <input value={b.purchasePrice} onChange={e => up({ purchasePrice: e.target.value.replace(/[^0-9.]/g, '') })} placeholder="Optional" className={cellInput} />
                            </label>
                            {batches.length > 1 && (
                              <button onClick={() => setBatches(prev => prev.filter((_, j) => j !== i))} aria-label="Remove batch"
                                className="press flex items-center justify-center size-[24px] rounded-[8px] hover:bg-danger/8">
                                <img alt="" className="size-[18px]" src={imgTrash} />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex items-center justify-between pt-[8px] w-full">
                      <button onClick={addBatch} className="press flex gap-[4px] items-center font-medium text-primary-610 text-body-small-plus">
                        <img alt="" className="size-[14px]" src={imgPlus} />Add batch
                      </button>
                      <p className="text-secondary text-body-small">Total {totalQty} {unitShort}</p>
                    </div>
                  </div>
                  <div className="flex gap-[24px] items-end w-full">
                    <div className="flex flex-col gap-[4px] w-[300px]">
                      <p className="text-secondary text-body-small">Low stock alert</p>
                      <label className="bg-surface border-2 border-strong focus-within:border-brand flex gap-[8px] h-[44px] items-center px-[16px] rounded-[14px]">
                        <input value={alert} onChange={e => setAlert(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Optional" className={cellInput} />
                        <span className="text-neutral-440 text-body-small">{unitShort}</span>
                      </label>
                    </div>
                    <button onClick={() => setView('single')} className="group flex gap-[4px] h-[48px] items-center font-medium text-brand text-body-small-plus tracking-[-0.39px]">
                      Switch to single stock
                      <img alt="" className="size-[16px] transition-transform group-hover:translate-x-[4px]" src={imgArrow} />
                    </button>
                  </div>
                  <DottedLine />
                  <div className="flex gap-[16px] items-center justify-between w-full">
                    <p className="text-neutral-440 text-body-small whitespace-pre">
                      {valid.length > 1 ? <>Click a batch to edit<span data-kbd>  ·  Enter  new batch</span></> : <span data-kbd>Tab  next field  ·  Enter  new batch</span>}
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
  const scannerRef = useRef<(() => void) | null>(null) // U = Use a scanner, the same way
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phoneLinkOpen()) return // the Connect phone pop-up on top has the keys
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return }
      const run = e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ? null : e.code === 'KeyG' ? genRef.current : e.code === 'KeyU' ? scannerRef.current : null
      if (run) { e.preventDefault(); e.stopPropagation(); run() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  usePhoneScan(true, setCode)

  const trimmed = code.trim()
  const duplicateProduct = barcodeOwner(trimmed)
  const scannedOk = trimmed.length >= 6 && !duplicateProduct

  const status = useScanStatus()
  // a USB / Bluetooth scanner can't be seen before its first scan, so choosing it waits for one
  const [viaScanner, setViaScanner] = useState(false)
  const pickScanner = () => { setViaScanner(true); input.current?.focus() }
  const connect = !status.ready && !scannedOk && !duplicateProduct
  const reconnecting = status.phone === 'waiting' && !viaScanner, waiting = viaScanner || reconnecting
  const by = status.scanner || (viaScanner && status.phone !== 'on') ? 'scanner' : status.phone === 'on' || reconnecting ? 'phone' : scannedOk ? 'scanner' : 'none'
  const [title, help] = duplicateProduct ? ['Scan a different pack', 'Or type another number below.']
    : scannedOk ? (status.ready ? ['Barcode scanned · EAN-13', 'Scan again to replace it.'] : ['Barcode added', 'Type again to change it.'])
    : status.ready ? ['Ready to scan', by === 'phone' ? 'Scan the barcode on the pack with your phone.' : 'Scan the barcode on the pack.']
    : viaScanner ? ['Scan the barcode now', 'Plug in your USB scanner, or pair it in your computer’s Bluetooth settings.']
    : reconnecting ? ['Reconnecting phone', 'Open the Modulus Scan Desktop app on your phone.']
    : ['Nothing to scan with yet', 'Connect your phone, or use a USB or Bluetooth scanner.']

  const simulateScan = () => setCode('8901526300143')
  // no number yet: it is generated after the product is saved
  const generateCode = () => { onSaveBarcode(AUTO_BARCODE); close() }
  scannerRef.current = connect && !viaScanner && /^\d*$/.test(trimmed) ? pickScanner : null
  genRef.current = !scannedOk && /^\d*$/.test(trimmed) ? generateCode : null

  return (
    <StagePortal>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={closing ? 'fade-out' : ''}><Overlay onClick={close} /></div>
        <FrameBox className="flex items-center justify-center">
          <div className={`relative bg-surface flex flex-col gap-[24px] p-[24px] rounded-[28px] w-[480px] h-[610px] max-h-[calc(100%-36px)] ${closing ? 'pop-out' : 'pop-in'}`}>
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1]">
                <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Add barcode</p>
                <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">One barcode for this product</p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex flex-1 flex-col gap-[8px] min-h-0 w-full">
              <div className="flex w-full flex-col gap-[16px] rounded-[16px] border border-default bg-surface p-[16px]">
                <button type="button" title="Simulate a scan" onClick={simulateScan} className="flex w-full items-center gap-[16px] text-left">
                  <span className="shrink-0 rounded-[12px] bg-brand-tint"><ScanArt kind={by} live={status.ready && !scannedOk} done={scannedOk} /></span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
                    <span className="text-body-medium-plus font-semibold text-neutral-930">{title}</span>
                    <span className="text-body-small leading-[1.4] text-tertiary">{help}</span>
                  </span>
                  {(scannedOk || status.ready || waiting) && <Badge tone={scannedOk || status.ready ? 'green' : 'amber'}>{scannedOk ? (status.ready ? 'Scanned' : 'Added') : status.ready ? 'Listening' : 'Waiting'}</Badge>}
                </button>
                {connect && (
                  // data-connect-phone: Ctrl B works over this pop-up
                  <div data-connect-phone className="flex w-full gap-[8px]">
                    <Button size="md" fill keys="Ctrl B" onClick={() => showPhoneLink(true)}>Connect phone</Button>
                    {!viaScanner && <Button size="md" variant="secondary" fill keys="U" onClick={pickScanner}>Use a scanner</Button>}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-[8px] pt-[8px] w-full">
                <p className="text-secondary text-body-small">
                  {scannedOk && !duplicateProduct ? 'Barcode number' : 'Or type the number under the bars'}
                </p>
                <label className={`bg-surface flex gap-[8px] h-[44px] items-center px-[16px] rounded-[14px] ${
                  duplicateProduct
                    ? 'border-[1.5px] border-danger'
                    : scannedOk
                    ? 'border-2 border-strong focus-within:border-primary-610 focus-within:shadow-[0_0_0_1px_var(--color-primary-610)]'
                    : 'border-[1.5px] border-primary-610'
                }`}>
                  {(scannedOk || duplicateProduct) && (
                    <img alt="" className="size-[18px] shrink-0" src="/figma/ap-barcode.svg" />
                  )}
                  <input
                    ref={input}
                    autoFocus
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    placeholder="e.g. 8901 0382 1544 7"
                    className="flex-1 min-w-0 bg-transparent outline-none text-neutral-930 text-body-large placeholder:text-placeholder"
                  />
                </label>
                {duplicateProduct && (
                  <div className="flex flex-col gap-[2px] text-body-small">
                    <p className="text-danger">
                      Already used by {duplicateProduct}. Scan a different code.
                    </p>
                    <button onClick={close} className="text-brand font-medium self-start hover:underline">
                      Open that product <img alt="" className="inline size-[12px] align-[-2px]" src={imgChevron} />
                    </button>
                  </div>
                )}
              </div>

              {!scannedOk && (
                <>
                  <div className="flex gap-[8px] items-center py-[8px] w-full">
                    <div className="flex-1 h-px bg-neutral-200" />
                    <span className="text-neutral-440 text-body-small">or</span>
                    <div className="flex-1 h-px bg-neutral-200" />
                  </div>

                  <div className="bg-surface border border-default flex gap-[16px] items-center p-[16px] rounded-[16px] w-full">
                    <div className="relative shrink-0 size-[64px] rounded-[12px] overflow-hidden">
                      <img alt="" className="absolute left-[6.22px] top-[6.22px] size-[51.556px]" src="/figma/ap-gen-bg.svg" />
                      <img alt="" className="absolute left-[10.26px] top-[15.95px] w-[38.083px] h-[23.931px] ill-tag-tilt" src="/figma/ap-gen-tag.svg" />
                      <img alt="" className="absolute left-[45.33px] top-[11.11px] size-[9.778px] ill-twinkle" src="/figma/ap-gen-sp.svg" />
                    </div>
                    <div className="flex flex-1 flex-col gap-[6px] min-w-0">
                      <p className="font-medium text-neutral-930 text-body-medium">No barcode on the pack?</p>
                      <p className="text-tertiary text-body-small">We&apos;ll create one. Print it later from Products.</p>
                      <button
                        type="button"
                        onClick={generateCode}
                        className="press self-start flex items-center gap-[8px] bg-surface border border-brand h-[36px] px-[16px] rounded-[30px] font-medium text-brand text-body-medium"
                      >
                        Generate<Keys k={['G']} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="h-px bg-neutral-200 w-full shrink-0" />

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
