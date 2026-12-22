// 03f / 03f1 / 03f2 / 03g · Barcode scanner pop-up — Figma section 3465:62414.
// 03f1 connected, nothing scanned · 03f last scanned item · 03f2 no scanner connected · 03g new product found.
import { useEffect, useRef, useState } from 'react'
import useScanBurst from '../../components/useScanBurst'
import { usePhoneLink, usePhoneScan } from '../../components/phoneScanner'
import { usePhoneBluetooth } from '../../components/phoneBluetooth'
import PhoneLinkModal from '../../components/PhoneLinkModal'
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
import { DEMO_SCAN, batchLine, batchesOf, byId, expShort, fmtWeight, linePrice, lineTotal, rupees, type Batch, type Cart } from './data'
import { resolveScan } from './scanLookup'
import { Modal, ModalHeader, useKeys } from './parts'
import './newbill.css'

function ScannerIllustration({ beam, onClick }: { beam: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} title="Simulate a scan" className="h-[140px] overflow-clip relative shrink-0 w-[200px]">
      <Fill box="17.86% 3.5% 19.29% 52%" pad="-1.14% -1.12%" src={S.laptop} />
      <Fill box="50% 40.5% 27.86% 46%" pad="-4.03% -3.7% -3.23% -4.63%" src={S.cable} />
      <Fill box="49.29% 64.5% 7.14% 8%" pad="-1.64% -1.82%" src={S.box} />
      {beam && <Fill box="35% 77% 22.86% 10.5%" pad="-1.02% -2.4%" src={S.beam} />}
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
        <div className="absolute bg-[#f06262] h-[2.5px] left-[-4px] rounded-[2px] shadow-[0px_0px_6px_0px_rgba(240,98,98,0.6)] top-[20px] w-[82px] np-anim np-scan" />
      </div>
      <img alt="" className="absolute block left-0 top-0 h-[143.84px] w-[161.2px]" src={N.brackets} />
    </div>
  )
}

const STATUS = {
  ready: { bg: 'bg-[rgba(0,161,8,0.08)] text-[#00a108]', dot: ICON.dotGreen, label: 'Scanner connected · Ready', help: 'Point your scanner at a barcode. Each scan adds 1 to the bill.' },
  offline: { bg: 'bg-[rgba(180,83,9,0.1)] text-[#b45309]', dot: ICON.dotAmber, label: 'No scanner connected', help: 'Plug in or pair a scanner below, then scan any barcode to start.' },
}

const TIPS = [
  ['USB scanner', 'Plug it into your computer — it works right away, nothing to install'],
  ['Bluetooth scanner', 'Pair it once from your computer’s Bluetooth settings'],
  ['Keep this window open', 'Scans go into the bill only while Sell is open on screen'],
]

function ConnectTips() {
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <p className="font-medium leading-[normal] text-[14px] text-black">Connect a scanner</p>
      {TIPS.map(([t, d]) => (
        <div key={t} className="flex gap-[8px] items-center w-full">
          <img alt="" className="block shrink-0 size-[6px]" src={ICON.bullet} />
          <div className="flex flex-[1_0_0] flex-col gap-px items-start leading-[normal] min-w-px">
            <p className="font-medium text-[13px] text-black whitespace-nowrap">{t}</p>
            <p className="font-normal text-[#8b8b8b] text-[12px]">{d}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

const HEAD = 'text-[12px] font-medium text-[#8c8c8c]'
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
        topLeft={props.fresh && <span className="rounded-[8px] bg-white"><Badge tone="green">Just added</Badge></span>} bottom={action} />
    </div>
  )
}

/** Scanned line, same row as the New Order list (03b): # · image + name · variant · price · In bill. */
function ScannedRow(props: LineProps) {
  const { n, fresh, hi } = props
  const { p, l, tags, action } = lineParts(props)
  return (
    <div ref={intoView(hi)}
      className={`flex shrink-0 items-center gap-[8px] px-[16px] ${hi ? 'h-[60px] rounded-[12px] bg-[#eeedfb]' : 'h-[57px] border-b border-[#e4e4e4]'}`}>
      <span className={`w-[24px] shrink-0 text-[13px] font-medium ${hi ? 'text-[#261f8e]' : 'text-[#8c8c8c]'}`}>{n}</span>
      <span className="flex min-w-0 flex-1 items-center gap-[8px]">
        <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={p.img} />
        <span className="truncate text-[15px] font-medium text-[#2b2b2b]">{p.name}</span>
        {fresh && <Badge tone="green">Just added</Badge>}
      </span>
      <span className="flex w-[232px] shrink-0 gap-[8px] overflow-hidden">{tags.map(t => <Badge key={t} onTint={hi} tone="navy">{t}</Badge>)}</span>
      <span className="w-[96px] shrink-0"><Price {...linePrice(p, l)} stack="right" className="text-[15px] font-medium text-[#2b2b2b]" /></span>
      <span className="flex w-[120px] shrink-0 justify-end">{action}</span>
    </div>
  )
}

/** 03f-exp: a batch label whose batch has expired. Not added; offers the oldest batch still on the shelf. */
function ExpiredCard({ line, b, alt, onAdd, onDismiss }: { line: string; b: Batch; alt?: Batch; onAdd: () => void; onDismiss: () => void }) {
  const p = byId[line]
  const size = line.includes('~') ? p.tags.map(t => t[0]).join(' · ') : p.tags[0][0]
  return (
    <div role="alert" className="flex w-full items-center gap-[16px] rounded-[16px] border-2 border-[#d9363e] bg-white p-[16px] animate-[fadeIn_200ms_ease-out]">
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="text-[15px] font-medium leading-[1.2] text-[#d9363e]">{b.no} expired on {b.exp?.split(' ').slice(0, 2).join(' ')} · not added</p>
        <p className="text-[12px] leading-[1.4] text-[#646464]">{p.name} · {size}. Expired stock can’t be billed.</p>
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

export default function ScannerModal({ cart, initialCode, onScan, onScanBatch, onInc, onDec, onClose, onNewProduct, onCheckout, paused: covered, onSearch = onClose }: ScannerProps) {
  const phone = [usePhoneLink().phone, usePhoneBluetooth().state === 'on'].some(Boolean)
  const [linking, setLinking] = useState(false)
  const paused = covered || linking
  const [scanned, setScanned] = useState<string[]>([]) // newest first
  const [connected, setConnected] = useState(true)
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
    if (/^0+$/.test(c)) return setUnknown(c)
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
  usePhoneScan(!covered, c => { setLinking(false); setUnknown(null); setConnected(true); scan(c) })
  const firstDone = useRef(false) // StrictMode runs effects twice; add the first scan once
  useEffect(() => { if (initialCode && !firstDone.current) { firstDone.current = true; scan(initialCode) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Capture hardware / Barcode-to-PC keystrokes even if focus moved off the barcode input (e.g. clicking +/- or opening the sheet)
  const captureRef = useRef({ code, typed, unknown, connected, paused })
  captureRef.current = { code, typed, unknown, connected, paused }
  useEffect(() => {
    const onCapture = (e: KeyboardEvent) => {
      const s = captureRef.current
      if (s.paused || s.unknown || !s.connected || e.ctrlKey || e.metaKey || e.altKey) return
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
    'Shift+Enter': go(() => { if (!paused) setLinking(true) }), // Shift + a letter would clash with codes like P-123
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
            <p className="font-semibold leading-[normal] text-[#2c2c2c] text-[18px] text-center whitespace-nowrap">New product found</p>
            <p className="bg-[rgba(38,31,142,0.1)] font-medium leading-[normal] px-[8px] py-[4px] rounded-[8px] text-[#261f8e] text-[12px] whitespace-nowrap">Barcode · {unknown}</p>
            <p className="font-normal leading-[1.5] text-[#787878] text-[13px] text-center w-full">This barcode isn’t in your products yet. Add it once, next time it goes straight to the bill.</p>
          </div>
          <div className="flex gap-[8px] items-center w-full">
            <Button size="md" variant="secondary" fill onClick={() => { setUnknown(null); setCode('') }}>Scan again</Button>
            <Button size="md" fill onClick={onNewProduct}>Add new product</Button>
          </div>
        </div>
        <PopupFooter divider={false} hints={[{ icon: KBD_ENTER, label: 'Add new product' }, { k: 'Esc', label: 'Close' }]} />
      </Modal>
    )

  const st = STATUS[connected ? 'ready' : 'offline']
  const ids = scanned.filter(id => cart[id])
  const total = ids.reduce((t, id) => t + lineTotal(cart[id]), 0)
  const demo = () => { setCode(DEMO_SCAN.replace(/^(\d{7})/, '$1 ')); scan(DEMO_SCAN) }
  // Figma 03f / 03f1 / 03f2 / 03f-grid: status + typed barcode on top, scanned items below (list or grid)
  return (
    <>
    <Modal width={1040} gap={16} onClose={onClose} className="h-[720px] !p-[24px]">
      <ModalHeader big title="Barcode scanner" subtitle="Keeps scanning · batch labels add that exact batch" onClose={onClose} />
      <div className="flex w-full items-center gap-[8px]">
        {!connected && <ScannerIllustration beam={false} onClick={() => setConnected(true)} />}
        <button onClick={() => setConnected(c => !c)} title="Toggle scanner connection (prototype)"
          className={`flex shrink-0 items-center gap-[8px] rounded-[25px] px-[8px] py-[4px] ${st.bg}`}>
          <img alt="" className="block size-[8px]" src={st.dot} />
          <span className="whitespace-nowrap text-[12px] font-medium leading-[1.2]">{st.label}</span>
        </button>
        <p className="min-w-0 flex-1 text-[12px] leading-[1.2] text-[#8b8b8b]">{st.help}</p>
        <Button variant="secondary" keys="Shift Enter" onClick={() => setLinking(true)}>{phone ? 'Phone connected' : 'Connect phone'}</Button>
      </div>
      {!connected && <><ConnectTips /><div className="h-px w-full bg-[#e4e4e4]" /></>}
      <label className="flex w-full flex-col gap-[8px]">
        <span className="text-[14px] font-medium leading-[1.2] text-[#646464]">No scanner? Type the barcode</span>
        <span className="h-[44px] rounded-[14px] border-2 border-[#c4c4c4] bg-white px-[16px] text-[16px] leading-[1.2] flex w-full items-center transition-[border-color,box-shadow] duration-150 focus-within:border-[#261f8e]">
          <input data-nodirty ref={inputRef} autoFocus value={code} onChange={e => typed(e.target.value)} placeholder="8901725 121457"
            className="min-w-0 flex-1 bg-transparent text-[16px] leading-[1.2] text-[#2b2b2b] outline-none placeholder:text-[#8c8c8c]" />
        </span>
      </label>
      {connected && expired && <ExpiredCard {...expired} onAdd={addInstead} onDismiss={() => setExpired(null)} />}
      {!connected ? null : ids.length === 0 ? (
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[8px] animate-[fadeIn_200ms_ease-out]">
          <ScannerIllustration beam onClick={demo} />
          <p className="text-[16px] font-medium leading-[1.2] text-black">Nothing scanned yet</p>
          <p className="text-center text-[12px] leading-[1.4] text-[#777]">Scan a barcode or type it above.<br />Each item you scan shows up here.</p>
        </div>
      ) : (
        <div className="flex min-h-0 w-full flex-1 flex-col gap-[8px] animate-[fadeIn_200ms_ease-out]">
          <div className="flex w-full items-center justify-between gap-[8px]">
            <button type="button" onClick={demo} title="Simulate a scan (prototype)" className="text-[12px] font-medium text-[#01ae0f]">Added to bill · {ids.length} {ids.length === 1 ? 'product' : 'products'}</button>
            <span className="flex items-center gap-[8px]"><Keys k={['Alt', 'V']} /><ViewSwitch view={view} onChange={setView} /></span>
          </div>
          <div className="relative min-h-0 w-full flex-1">
            {view === 'grid' ? (
              <div ref={tilesRef} className={`${TILES} h-full pb-[24px]`}>
                {ids.map((id, i) => <ScannedTile key={id} id={id} n={i + 1} cart={cart} fresh={i === 0} hi={id === cur} onInc={() => onInc(id)} onDec={() => onDec(id)} />)}
              </div>
            ) : (
              <div className="flex h-full w-full flex-col overflow-y-auto slim-scrollbar pb-[24px]">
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
    {linking && <PhoneLinkModal onClose={() => setLinking(false)} />}
    </>
  )
}
