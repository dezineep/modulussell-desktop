// 03f / 03f1 / 03f2 / 03g · Barcode scanner pop-up — Figma section 3465:62414.
// 03f1 connected, nothing scanned · 03f last scanned item · 03f2 no phone or scanner connected · 03g new product found.
import { useEffect, useRef, useState } from 'react'
import useScanBurst from '../../components/useScanBurst'
import useScanStatus from '../../components/useScanStatus'
import ScanArt from '../../components/ui/ScanArt'
import { phoneLinkOpen, showPhoneLink, usePhoneScan } from '../../components/phoneScanner'
import Button from '../../components/ui/Button'
import PopupFooter from '../../components/ui/PopupFooter'
import { KBD_ENTER, Keys } from '../../components/ui/Kbd'
import Badge from '../../components/ui/Badge'
import ProductCard from '../../components/ui/ProductCard'
import ViewSwitch, { type ViewMode } from '../../components/ui/ViewSwitch'
import { TILES, tilesPerRow } from './order/Results'
import QtyInput from '../../components/ui/QtyInput'
import { ICON, NEW_ILLUS as N, SCAN_ILLUS as S } from './assets'
import Price from '../../components/ui/Price'
import { gstOf } from './gst'
import { DEMO_SCAN, batchLine, batchesOf, byId, expShort, fmtWeight, linePrice, lineTotal, rupees, type Batch, type Cart } from './data'
import { isNewCode, resolveScan } from './scanLookup'
import { Modal, ModalHeader, useKeys } from './parts'
import './newbill.css'

function ScannerIllustration({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} title="Simulate a scan" className="h-[140px] overflow-clip relative shrink-0 w-[200px]">
      <Fill box="17.86% 3.5% 19.29% 52%" pad="-1.14% -1.12%" src={S.laptop} />
      <Fill box="50% 40.5% 27.86% 46%" pad="-4.03% -3.7% -3.23% -4.63%" src={S.cable} />
      <Fill box="49.29% 64.5% 7.14% 8%" pad="-1.64% -1.82%" src={S.box} />
      <Fill box="35% 77% 22.86% 10.5%" pad="-1.02% -2.4%" src={S.beam} />
      <Fill box="12.29% 50.67% 45.95% 19%" pad="-1.71% -1.65%" src={S.scanner} />
    </button>
  )
}

/** Illustration layer: `box` = Figma frame inset, `pad` = vector bleed; the vector stretches to its bleed box (Figma: wrapper inset → img size-full). */
function Fill({ box, pad = '0', src, className = '' }: { box: string; pad?: string; src: string; className?: string }) {
  return (
    <div className={`absolute ${className}`} style={{ inset: box }}>
      <div className="absolute" style={{ inset: pad }}><img alt="" className="block size-full max-w-none" src={src} /></div>
    </div>
  )
}

function NewProductIllustration() {
  const abs = (l: number, t: number, w: number, h = w) => ({ left: l, top: t, width: w, height: h })
  const img = (src: string) => <img alt="" className="block size-full" src={src} />
  return (
    <div className="h-[143.84px] relative shrink-0 w-[161.2px]">
      <div className="absolute np-anim np-shadow" style={abs(24.8, 124, 111.6, 14.88)}>{img(N.shadow)}</div>
      <div className="absolute np-anim np-sparkle1" style={abs(14.88, 33.48, 19.84)}>{img(N.sparkle1)}</div>
      <div className="absolute np-anim np-sparkle2" style={abs(132.68, 27.28, 16.12)}>{img(N.sparkle2)}</div>
      <div className="absolute np-anim np-dot1" style={abs(132.68, 100.44, 11.16)}>{img(N.dot1)}</div>
      <div className="absolute np-anim np-dot2" style={abs(13.64, 85.56, 7.44)}>{img(N.dot2)}</div>
      <div className="absolute np-anim np-burst" style={abs(51.46, -7.44, 66.96, 57.04)}>{img(N.burst)}</div>
      <div className="absolute np-anim np-badge" style={abs(64.48, 6.2, 40.92)}>{img(N.badge)}</div>
      <div className="absolute np-anim np-box" style={abs(44.64, 52.08, 80.6, 81.84)}>
        <Fill box="9.85% 6.15% 6.82% 9.23%" src={N.v0} />
        <Fill box="4.55% 10.77% 12.12% 73.85%" pad="-1.82% -10%" src={N.v1} />
        <Fill box="19.7% 26.16% 12.12% 4.61%" pad="-2.22%" src={N.v2} />
        <Fill box="4px auto auto 4px" pad="-10.33% -1.82%" src={N.lid} className="h-[12px] w-[68px]" />
        <Fill box="36.66% 73.85% 55.77% 15.38%" src={N.v3} />
        <Fill box="36.66% 35.39% 55.77% 53.84%" src={N.v3} />
        <Fill box="28.1% 66.15% 64.32% 26.15%" src={N.v4} />
        <Fill box="28.1% 44.62% 64.32% 47.69%" src={N.v4} />
        <Fill box="40.32% 53.08% 56.65% 33.08%" pad="-45% -10%" src={N.v5} />
        <Fill box="42px auto auto 12px" src={N.sticker} className="h-[24px] w-[40px]" />
        <div className="absolute bg-danger-320 h-[2.5px] left-[-4px] rounded-[2px] shadow-[0px_0px_6px_0px_--alpha(var(--color-danger-320)/60%)] top-[20px] w-[82px] np-anim np-scan" />
      </div>
      <img alt="" className="absolute block left-0 top-0 h-[143.84px] w-[161.2px]" src={N.brackets} />
    </div>
  )
}

/** the state in words */
function useScanText() {
  const { phone, scanner, ready } = useScanStatus()
  return {
    ready, byPhone: phone === 'on' && !scanner,
    label: phone === 'on' && scanner ? 'Phone and scanner connected · Ready' : phone === 'on' ? 'Phone connected · Ready' : scanner ? 'Scanner connected · Ready'
      : phone === 'waiting' ? 'Reconnecting phone' : 'No phone or scanner connected',
    help: ready ? 'Point it at a barcode. Each scan adds 1 to the bill.'
      : phone === 'waiting' ? 'Open the Modulus Scan Desktop app on your phone.' : 'Connect your phone, or plug in a scanner and scan any barcode.',
  }
}

const WAYS = [
  ['Phone', 'Press Connect phone above, then scan the code with the Modulus Scan Desktop app'],
  ['USB scanner', 'Plug it into your computer — it works right away, nothing to install'],
  ['Bluetooth scanner', 'Pair it once from your computer’s Bluetooth settings'],
]

function ConnectTips() {
  return (
    <div className="flex w-full flex-col items-center gap-[24px] text-center leading-[1.3]">
      <p className="text-body-large font-medium text-ink">Ways to scan</p>
      <ul className="grid w-full max-w-[880px] grid-cols-3 gap-[32px]">
        {WAYS.map(([title, text]) => (
          <li key={title} className="flex flex-col gap-[4px]">
            <p className="text-body-medium font-medium text-ink">{title}</p>
            <p className="text-body-small-plus text-tertiary">{text}</p>
          </li>
        ))}
      </ul>
      <p className="text-body-small text-tertiary">Scans go into the bill only while Sell is open on screen</p>
    </div>
  )
}

const HEAD = 'text-body-small font-medium text-placeholder'
type LineProps = { id: string; n: number; cart: Cart; fresh: boolean; hi: boolean; onInc: () => void; onDec: () => void }

/** What a scanned line shows, in the list and in the grid: size tags and the quantity control. */
function lineParts({ id, cart, onInc, onDec }: LineProps) {
  const p = byId[id], l = cart[id]
  // a batch-label scan (line@B-1187) also shows its batch no. and expiry, like the mobile scanner
  const [base, no] = id.split('@'), b = no ? batchesOf(base)?.find(x => x.no === no) : undefined
  const tags = [...(id.includes('~') ? p.tags.map(t => t[0]) : [p.tags[0][0]]), ...(no ? [no] : []), ...(b && expShort(b) ? [expShort(b)!] : [])]
  const w = l.grams != null ? fmtWeight(l.grams).split(' ') : null
  return { p, l, tags, action: w ? <QtyInput weight={[w[0], w[1]]} onAdd={onInc} /> : <QtyInput qty={l.qty} onAdd={onInc} onInc={onInc} onDec={onDec} /> }
}
const intoView = (hi: boolean) => (hi ? (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' }) : undefined)

/** Scanned item as the New Order photo tile. */
function ScannedTile(props: LineProps) {
  const { p, l, tags, action } = lineParts(props)
  return (
    <div ref={intoView(props.hi)} className="min-w-0 [&>*]:h-full">
      <ProductCard framed active={props.hi} img={p.img} name={p.name} price={<Price {...linePrice(p, l)} stack="left" />} meta={tags.join(' · ')} onClick={props.onInc}
        topLeft={props.fresh && <span className="rounded-[8px] bg-surface"><Badge tone="green">Just added</Badge></span>} bottom={action} />
    </div>
  )
}

/** Scanned line, same row as the New Order list (03b): # · image + name · variant · price · In bill. */
function ScannedRow(props: LineProps) {
  const { n, fresh, hi } = props
  const { p, l, tags, action } = lineParts(props)
  return (
    <div ref={intoView(hi)}
      className={`flex shrink-0 items-center gap-[8px] px-[16px] ${hi ? 'h-[60px] rounded-[12px] bg-brand-tint' : 'h-[57px] border-b border-default'}`}>
      <span className={`w-[24px] shrink-0 text-body-small-plus font-medium ${hi ? 'text-brand' : 'text-placeholder'}`}>{n}</span>
      <span className="flex min-w-0 flex-1 items-center gap-[8px]">
        <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={p.img} />
        <span className="truncate text-body-medium-plus font-medium text-default">{p.name}</span>
        {fresh && <Badge tone="green">Just added</Badge>}
      </span>
      <span className="flex w-[232px] shrink-0 gap-[8px] overflow-hidden">{tags.map(t => <Badge key={t} onTint={hi} tone="navy">{t}</Badge>)}</span>
      <span className="w-[96px] shrink-0"><Price {...linePrice(p, l)} stack="right" className="text-body-medium-plus font-medium text-default" /></span>
      <span className="flex w-[120px] shrink-0 justify-end">{action}</span>
    </div>
  )
}

/** 03f-exp: a batch label whose batch has expired. Not added; offers the oldest batch still on the shelf. */
function ExpiredCard({ line, b, alt, onAdd, onDismiss }: { line: string; b: Batch; alt?: Batch; onAdd: () => void; onDismiss: () => void }) {
  const p = byId[line]
  const size = line.includes('~') ? p.tags.map(t => t[0]).join(' · ') : p.tags[0][0]
  return (
    <div role="alert" className="flex w-full items-center gap-[16px] rounded-[16px] border-2 border-danger-540 bg-surface p-[16px] animate-[fadeIn_200ms_ease-out]">
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="text-body-medium-plus font-medium leading-[1.2] text-danger-540">{b.no} expired on {b.exp?.split(' ').slice(0, 2).join(' ')} · not added</p>
        <p className="text-body-small leading-[1.4] text-secondary">{p.name} · {size}. Expired stock can’t be billed.</p>
      </div>
      <Button size="md" variant="secondary" keys="Alt X" onClick={onDismiss}>Dismiss</Button>
      {alt && <Button size="md" keys="Alt A" onClick={onAdd}>Add from {alt.no} instead</Button>}
    </div>
  )
}

type ScannerProps = {
  cart: Cart
  /** a barcode already scanned on another screen; added once when the sheet opens */
  initialCode?: string | null
  onScan: (id: string, choice?: number) => void
  /** a batch label: adds that exact batch (its own bill line, the batch's MRP and price) */
  onScanBatch: (lineKey: string, b: Batch) => void
  onInc: (id: string) => void
  onDec: (id: string) => void
  onClose: () => void
  onNewProduct: () => void
  onCheckout: () => void
  /** paused when a confirmation modal (e.g. Clear this bill?) is stacked on top */
  paused?: boolean
  /** back to New Order search to pick items by name */
  onSearch?: () => void
}

export default function ScannerModal({ cart, initialCode, onScan, onScanBatch, onInc, onDec, onClose, onNewProduct, onCheckout, paused, onSearch = onClose }: ScannerProps) {
  const [scanned, setScanned] = useState<string[]>([]) // newest first
  const status = useScanText()
  const [view, setView] = useState<ViewMode>('list')
  const tilesRef = useRef<HTMLDivElement>(null)
  const [code, setCode] = useState('')
  const [unknown, setUnknown] = useState<string | null>(null)
  // a scanned batch label whose batch has expired: not added; offers the oldest batch still on the shelf
  const [expired, setExpired] = useState<{ line: string; b: Batch; alt?: Batch } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const cartRef = useRef(cart)
  cartRef.current = cart
  const lastBurstAt = useRef(0)

  const scan = (raw: string, byBurst = false) => {
    burst.cancel() // scanned by Enter: the pause timer must not add it a second time
    const c = raw.replace(/\s/g, '')
    if (!c) return
    if (byBurst) lastBurstAt.current = performance.now()
    if (isNewCode(c)) return setUnknown(c)
    const { id, choice, line, batch, expired: old } = resolveScan(c, cartRef.current)
    let key = line // variants are their own cart line, so the list shows that line
    setExpired(null)
    if (old) setExpired({ line, b: old, alt: batchesOf(line)?.[0] })
    else if (batch) { onScanBatch(line, batch); key = batchLine(line, batch) }
    else onScan(id, choice) // plain barcode, or a batch no. we don't know: billed oldest-first as usual
    if (!old) setScanned(l => [key, ...l.filter(x => x !== key)])
    setCode('')
    if (inputRef.current) inputRef.current.value = ''
    setHi(0) // the newest scan is first and highlighted
    if (byId[line].kind !== 'weight') requestAnimationFrame(() => inputRef.current?.focus()) // loose: the weight pop-up on top keeps the cursor
  }
  // a scanner that sends no Enter: a fast burst into the box, then a short pause, adds the code by itself
  const burst = useScanBurst(c => scan(c, true))
  const typed = (v: string) => { setCode(v); burst.typed(v) }
  usePhoneScan(!paused, c => { setUnknown(null); scan(c) })
  const firstDone = useRef(false) // StrictMode runs effects twice; add the first scan once
  useEffect(() => { if (initialCode && !firstDone.current) { firstDone.current = true; scan(initialCode) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Capture hardware / Barcode-to-PC keystrokes even if focus moved off the barcode input (e.g. clicking +/- or opening the sheet)
  const captureRef = useRef({ code, typed, unknown, paused })
  captureRef.current = { code, typed, unknown, paused }
  useEffect(() => {
    const onCapture = (e: KeyboardEvent) => {
      const s = captureRef.current
      if (s.paused || phoneLinkOpen() || s.unknown || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el === inputRef.current || el?.closest('input, textarea')) return
      const isChar = /^[0-9A-Za-z]$/.test(e.key) || (e.key === '-' && s.code.length > 0)
      if (!isChar) return
      e.preventDefault()
      e.stopPropagation()
      const next = (inputRef.current?.value ?? s.code) + e.key
      if (inputRef.current) {
        inputRef.current.focus()
        inputRef.current.value = next
      }
      s.typed(next)
    }
    window.addEventListener('keydown', onCapture, true)
    return () => window.removeEventListener('keydown', onCapture, true)
  }, [])
  const ready = scanned.some(id => cart[id])
  // keyboard: arrows move the highlight over scanned items (← → only while the barcode box is empty), + − change its qty
  const [hi, setHi] = useState(0)
  const live = scanned.filter(id => cart[id])
  const cur = live[Math.min(hi, live.length - 1)]
  const move = (d: number) => (e: KeyboardEvent) => {
    if (!live.length) return
    e.preventDefault(); setHi(h => Math.max(0, Math.min(live.length - 1, Math.min(h, live.length - 1) + d)))
  }
  const qty = (f: (id: string) => void) => (e: KeyboardEvent) => { if (!paused && cur) { e.preventDefault(); f(cur) } }
  // ← →: quantity in the list; in the grid they step to the next photo (+ − change the quantity there)
  const side = (d: number) => (e: KeyboardEvent) => {
    if (paused || !cur) return
    if ((inputRef.current?.value ?? code).length > 0) return
    if (view === 'grid') return move(d)(e)
    e.preventDefault()
    if (d > 0) onInc(cur)
    else onDec(cur)
  }
  const upDown = () => (view === 'grid' ? tilesPerRow(tilesRef.current) : 1)
  const go = (f: () => void) => (e: KeyboardEvent) => { e.preventDefault(); f() }
  const addInstead = () => {
    if (!expired?.alt) return
    const key = batchLine(expired.line, expired.alt)
    onScanBatch(expired.line, expired.alt)
    setScanned(l => [key, ...l.filter(x => x !== key)]); setHi(0); setExpired(null)
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  useKeys({
    'Alt+a': go(() => { if (!paused) addInstead() }), 'Alt+x': go(() => { if (!paused) setExpired(null) }),
    // Enter reads the live DOM box value first so fast scanners never fall through to incrementing `cur`;
    // a trailing Enter right after useScanBurst auto-submitted is ignored rather than double-incrementing.
    Escape: e => { if (paused) return; e.preventDefault(); e.stopPropagation(); onClose() },
    Enter: e => {
      if (paused) return
      if (unknown) { onNewProduct(); return }
      const liveCode = (inputRef.current?.value ?? code).trim()
      if (liveCode) { e.preventDefault(); scan(liveCode); return }
      if (performance.now() - lastBurstAt.current < 500) { e.preventDefault(); lastBurstAt.current = 0; return }
      if (cur) onInc(cur)
    },
    F9: go(() => !paused && ready && !unknown && onCheckout()), 'Ctrl+Enter': go(() => !paused && ready && !unknown && onCheckout()),
    '/': go(() => { if (!paused) onSearch() }), // Alt F would open the browser menu on Windows
    ArrowUp: e => { if (!paused) move(-upDown())(e) }, ArrowDown: e => { if (!paused) move(upDown())(e) },
    ArrowRight: side(1), ArrowLeft: side(-1), 'Alt+v': go(() => { if (!paused) setView(v => (v === 'list' ? 'grid' : 'list')) }),
    '+': qty(onInc), '=': qty(onInc), '-': qty(onDec),
  })

  if (unknown)
    return (
      <Modal width={520} cy={501.5} gap={18} onClose={onClose}>
        <ModalHeader big title="Barcode scanner" subtitle="Scan products straight into the bill" onClose={onClose} />
        <div className="flex flex-col gap-[8px] items-center pt-[4px] w-full">
          <NewProductIllustration />
          <div className="flex flex-col gap-[8px] items-center w-full">
            <p className="font-semibold leading-[normal] text-default text-heading-h3 text-center whitespace-nowrap">New product found</p>
            <p className="bg-brand/10 font-medium leading-[normal] px-[8px] py-[4px] rounded-[8px] text-brand text-body-small whitespace-nowrap">Barcode · {unknown}</p>
            <p className="font-normal leading-[1.5] text-neutral-590 text-body-small-plus text-center w-full">This barcode isn’t in your products yet. Add it once, next time it goes straight to the bill.</p>
          </div>
          <div className="flex gap-[8px] items-center w-full">
            <Button size="md" variant="secondary" fill onClick={() => { setUnknown(null); setCode('') }}>Scan again</Button>
            <Button size="md" fill onClick={onNewProduct}>Add new product</Button>
          </div>
        </div>
        <PopupFooter divider={false} hints={[{ icon: KBD_ENTER, label: 'Add new product' }, { k: 'Esc', label: 'Close' }]} />
      </Modal>
    )

  const ids = scanned.filter(id => cart[id])
  const total = ids.reduce((t, id) => t + lineTotal(cart[id]), 0) + gstOf(Object.fromEntries(ids.map(id => [id, cart[id]]))).added
  const demo = () => { setCode(DEMO_SCAN.replace(/^(\d{7})/, '$1 ')); scan(DEMO_SCAN) }
  // Figma 03f / 03f1 / 03f2 / 03f-grid: status + typed barcode on top, scanned items below (list or grid)
  return (
    <Modal width={1040} gap={16} onClose={onClose} className="h-[720px] !p-[24px]">
      <ModalHeader big title="Barcode scanner" subtitle="Keeps scanning · batch labels add that exact batch" onClose={onClose} />
      <div className="flex w-full items-center gap-[8px]">
        <p role="status" className={`flex shrink-0 items-center gap-[8px] rounded-[25px] px-[8px] py-[4px] ${status.ready ? 'bg-success-560/8 text-success-560' : 'bg-warning-710/10 text-warning-710'}`}>
          <img alt="" className="block size-[8px]" src={status.ready ? ICON.dotGreen : ICON.dotAmber} />
          <span className="whitespace-nowrap text-body-small font-medium leading-[1.2]">{status.label}</span>
        </p>
        <p className="min-w-0 flex-1 text-body-small leading-[1.2] text-placeholder">{status.help}</p>
        {!status.ready && !paused && <span data-connect-phone><Button size="md" variant="secondary" keys="Ctrl B" onClick={() => showPhoneLink(true)}>Connect phone</Button></span>}
      </div>
      <label className="flex w-full flex-col gap-[4px]">
        <span className="text-body-medium font-medium leading-[1.2] text-secondary">No scanner? Type the barcode</span>
        <span className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] flex w-full items-center transition-[border-color,box-shadow] duration-150 focus-within:border-brand">
          <input data-nodirty ref={inputRef} autoFocus value={code} onChange={e => typed(e.target.value)} placeholder="8901725 121457"
            className="min-w-0 flex-1 bg-transparent text-body-large leading-[1.2] text-default outline-none placeholder:text-placeholder" />
        </span>
      </label>
      {expired && <ExpiredCard {...expired} onAdd={addInstead} onDismiss={() => setExpired(null)} />}
      {ids.length === 0 ? (
        <div className={`flex min-h-0 w-full flex-1 flex-col items-center justify-center ${status.ready ? 'gap-[8px]' : 'gap-[16px]'} animate-[fadeIn_200ms_ease-out]`}>
          {status.ready && !status.byPhone ? <ScannerIllustration onClick={demo} />
            : <button type="button" onClick={demo} title="Simulate a scan"><ScanArt kind={status.ready ? 'phone' : 'none'} live={status.ready} size={140} /></button>}
          {status.ready ? <>
          <p className="text-body-large font-medium leading-[1.2] text-ink">Nothing scanned yet</p>
          <p className="text-center text-body-small leading-[1.4] text-tertiary">Scan a barcode or type it above.<br />Each item you scan shows up here.</p>
          </> : <ConnectTips />}
        </div>
      ) : (
        <div className="flex min-h-0 w-full flex-1 flex-col gap-[8px] animate-[fadeIn_200ms_ease-out]">
          <div className="flex w-full items-center justify-between gap-[8px]">
            <button type="button" onClick={demo} title="Simulate a scan (prototype)" className="text-body-small font-medium text-success">Added to bill · {ids.length} {ids.length === 1 ? 'product' : 'products'}</button>
            <span className="flex items-center gap-[8px]"><Keys k={['Alt', 'V']} /><ViewSwitch view={view} onChange={setView} /></span>
          </div>
          <div className="relative min-h-0 w-full flex-1">
            {view === 'grid' ? (
              <div ref={tilesRef} className={`${TILES} h-full pb-[24px]`}>
                {ids.map((id, i) => <ScannedTile key={id} id={id} n={i + 1} cart={cart} fresh={i === 0} hi={id === cur} onInc={() => onInc(id)} onDec={() => onDec(id)} />)}
              </div>
            ) : (
              <div className="flex h-full w-full flex-col overflow-y-auto slim-scrollbar edge-bar pb-[24px]">
                <div className="flex h-[30px] shrink-0 items-center gap-[8px] px-[16px]">
                  <span className={`w-[24px] shrink-0 ${HEAD}`}>#</span>
                  <span className={`min-w-0 flex-1 ${HEAD}`}>Item</span>
                  <span className={`w-[232px] shrink-0 ${HEAD}`}>Variant</span>
                  <span className={`w-[96px] shrink-0 text-right ${HEAD}`}>Price</span>
                  <span className={`w-[120px] shrink-0 text-right ${HEAD}`}>In bill</span>
                </div>
                {ids.map((id, i) => <ScannedRow key={id} id={id} n={i + 1} cart={cart} fresh={i === 0} hi={id === cur} onInc={() => onInc(id)} onDec={() => onDec(id)} />)}
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[32px] bg-gradient-to-t from-white to-white/0" />
          </div>
        </div>
      )}
      <PopupFooter divider={false} hints={[{ icon: KBD_ENTER, label: ids.length ? 'Add code · or one more' : 'Add typed code' }, { k: 'Esc', label: 'Close' }, ...(view === 'grid' ? [{ k: ['↑', '↓', '←', '→'], label: 'Move' }, { k: ['+', '−'], label: 'Qty' }] : [{ k: ['↑', '↓'], label: 'Move' }, { k: ['←', '→'], label: 'Qty' }]), { k: 'Ctrl', icon: KBD_ENTER, label: 'Continue to checkout' }]}
        actions={<><Button variant="secondary" size="md" keys="/" onClick={onSearch}>Search more products</Button><Button size="md" disabled={!ids.length} onClick={onCheckout}>{ids.length ? `Continue to checkout · ${rupees(total)}` : 'Continue to checkout'}</Button></>} />
    </Modal>
  )
}
