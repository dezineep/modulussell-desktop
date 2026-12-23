// Scanner page for phones without the Android app, mainly iPhones (iOS 16.4+). Opened by the link in the iPhone QR of
// Connect phone. Same screen and rules as "Modulus Scan Desktop" (Figma 5905:56406, MS1 to MS5); internet only.
import { useCallback, useEffect, useRef, useState } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import ScanArt from '../../components/ui/ScanArt'
import Steps from '../../components/ui/Steps'
import { secretOf } from '../../components/phoneSecret'
import { beepFailed, beepTaken, wakeSound } from './beep'
import ScanSheet from './ScanSheet'
import useCamera, { type CameraState } from './useCamera'
import useScanLink, { newId, type LinkState, type Result } from './useScanLink'

type Status = 'sending' | 'sent' | 'waiting' | 'failed'
type Scan = { key: string; id: string; code: string; format: string; time: string; at: number; status: Status }
const MAX_ROWS = 100
/** a code scanned during a short drop is sent by itself on reconnect; an older one waits for a tap, so nothing lands in a later bill */
const AUTO_SEND = 30_000
/** what Sell accepts, so a printed link or message is never sent as a product */
const isCode = (s: string) => /^[0-9A-Za-z-]{3,48}$/.test(s)

const LINE: Record<LinkState, string> = {
  none: 'Not connected to a computer', linking: 'Connecting to Sell…', offline: 'No internet', on: 'Connected to Sell', failed: 'Could not reach Sell',
}
const PROBLEM: Record<Exclude<Result, 'sent'>, string> = {
  offline: 'No internet. Sent when it is back, or tap Send', limit: 'Today’s free scans are used up. Try again tomorrow', failed: 'Could not send. Try again',
}
const CAMERA: Partial<Record<CameraState, string>> = {
  off: 'Tap Start scanning to turn on the camera', starting: 'Starting the camera…',
  blocked: 'The camera is blocked. In Safari, tap the button beside the address, then Website Settings › Camera › Allow.',
  failed: 'The camera could not start. Close other camera apps and try again.', none: 'This browser cannot use the camera. Open this page in Safari.',
}
const STEPS = ['Open Sell on your computer', 'Press Connect phone, then iPhone', 'Point this phone at the QR code']
const GLASS = 'press flex items-center justify-center rounded-full bg-[rgba(38,38,38,0.6)] backdrop-blur-[8px]'

const Icon = ({ src, size }: { src: string; size: number }) => <img alt="" className="block shrink-0" style={{ width: size, height: size }} src={src} />

export default function ScanPage() {
  const link = useScanLink()
  const [scans, setScans] = useState<Scan[]>([])
  const [sheet, setSheet] = useState<'type' | 'computer' | null>(null)
  const [toast, setToast] = useState('')
  const say = useCallback((t: string) => setToast(t), [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  // the whole iPhone screen, also under the notch, on this page only
  useEffect(() => {
    document.title = 'Sell scanner'
    new Image().src = '/figma/ap-barcode.svg' // ready before the internet can drop
    document.querySelector('meta[name=viewport]')?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover')
  }, [])

  const send = async (s: Scan) => {
    const paint = (to: Partial<Scan>) => setScans(all => all.map(x => (x.key === s.key ? { ...x, ...to } : x)))
    if (link.state !== 'on') return paint({ status: 'waiting' })
    paint({ status: 'sending' })
    const r = await link.send(s.code, s.id)
    // Send again is a new scan; a failed one keeps its id, so Sell counts it once
    if (r === 'sent') return paint({ status: 'sent', id: newId() })
    paint({ status: r === 'offline' ? 'waiting' : 'failed' })
    beepFailed()
    say(PROBLEM[r])
  }
  const add = (code: string, format: string) => {
    const s: Scan = { key: newId(), id: newId(), code, format, at: Date.now(), status: 'waiting', time: new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) }
    setScans(all => [s, ...all].slice(0, MAX_ROWS))
    if (link.state !== 'on') beepFailed() // the two low beeps: it did not go out
    void send(s)
  }
  const camera = useCamera((code, format) => {
    const secret = secretOf(code)
    if (secret) { beepTaken(); link.link(secret); return }
    if (!isCode(code)) { beepFailed(); return say(`${format} read, but it is not a product code`) }
    beepTaken()
    add(code, format)
  }, !!sheet)

  const live = useRef({ scans, send })
  live.current = { scans, send }
  const was = useRef(link.state)
  useEffect(() => {
    if (link.state === 'on') {
      if (was.current !== 'on') say('Connected to Sell')
      ;[...live.current.scans].reverse().forEach(s => { if (s.status === 'waiting' && Date.now() - s.at < AUTO_SEND) void live.current.send(s) })
    } else if (link.state === 'failed') say(link.limit ? PROBLEM.limit : 'Could not reach Sell. Try again')
    was.current = link.state
  }, [link.state, link.limit, say])

  const begin = () => { wakeSound(); void camera.start() }
  const sent = scans.filter(s => s.status === 'sent').length, left = scans.filter(s => s.status === 'waiting' || s.status === 'failed').length
  const main = camera.state === 'off' ? { label: 'Start scanning', tap: begin }
    : camera.state === 'blocked' || camera.state === 'failed' ? { label: 'Try camera again', tap: begin }
    : link.state === 'failed' ? { label: 'Connect again', tap: link.retry } : null

  return (
    <main data-input="mouse" className="fixed inset-0 mx-auto flex h-dvh max-w-[480px] flex-col overflow-hidden bg-white">
      {/* camera: the top 45% of the screen; the white panel overlaps it by its corner radius */}
      <section className="relative h-[calc(45%+24px)] shrink-0 overflow-hidden bg-[#1b1b22] text-white">
        <video ref={camera.video} muted playsInline aria-label="Camera" className={`absolute inset-0 size-full object-cover ${camera.state === 'on' ? '' : 'opacity-0'}`} />
        {CAMERA[camera.state] && <p role="status" className="absolute inset-x-[32px] top-1/2 m-0 -translate-y-1/2 text-center text-[14px] leading-[1.4]">{CAMERA[camera.state]}</p>}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[160px] bg-gradient-to-b from-black/45 to-transparent" />
        <button type="button" aria-label={`Computer: ${LINE[link.state]}`} onClick={() => setSheet('computer')}
          className="absolute inset-x-[16px] top-[calc(16px+env(safe-area-inset-top))] flex items-center gap-[8px] text-left">
          <span className={`${GLASS} size-[44px] shrink-0`}><Icon src="/figma/hg-laptop.svg" size={20} /></span>
          <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <span className="text-[20px] font-medium leading-[1.1] tracking-[-0.4px]">Scan items</span>
            <span className="flex items-center gap-[4px] text-[12px] leading-[1.2]">
              <span className={`size-[8px] shrink-0 rounded-full ${link.state === 'on' ? 'bg-[#01ae0f]' : 'bg-[#f6a723]'}`} />{LINE[link.state]}
            </span>
          </span>
        </button>
        <div className="absolute inset-x-[16px] bottom-[40px] flex items-center justify-between">
          {camera.state === 'on' && camera.torch !== null ? (
            <button type="button" aria-label={camera.torch ? 'Turn torch off' : 'Turn torch on'} aria-pressed={camera.torch} onClick={() => camera.setTorch(!camera.torch)}
              className={`${GLASS} size-[44px] ${camera.torch ? 'ring-2 ring-white' : ''}`}><Icon src="/figma/hg-torch.svg" size={22} /></button>
          ) : <span />}
          <button type="button" onClick={() => { wakeSound(); setSheet('type') }} className={`${GLASS} h-[44px] gap-[8px] px-[16px] text-[14px] font-medium`}>
            <span aria-hidden className="size-[20px] bg-white [mask:url(/figma/hg-keyboard.svg)_center/contain_no-repeat]" />Type barcode
          </button>
        </div>
      </section>

      <section className="relative -mt-[24px] flex min-h-0 flex-1 flex-col rounded-t-[24px] bg-white pb-[max(16px,env(safe-area-inset-bottom))]">
        {scans.length > 0 && (
          <div className="flex items-center gap-[8px] px-[16px] pt-[8px]">
            <p role="status" className="m-0 min-w-0 flex-1 text-[14px] leading-[1.2] text-[#757575]">Sent to Sell · {sent}{left > 0 && ` · ${left} not sent`}</p>
            <button type="button" onClick={() => setScans([])} className="press h-[44px] px-[8px] text-[14px] font-medium text-[#261f8e]">Clear</button>
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-[16px]">
          {scans.length > 0 ? scans.map((s, i) => (
            <div key={s.key} className="row-in shrink-0">
              {i > 0 && <DottedLine />}
              <div className="flex items-center gap-[8px] py-[16px]">
                <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[#eeedfb]"><Icon src="/figma/ap-barcode.svg" size={24} /></span>
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <div className="flex gap-[4px]">
                    <Badge tone={s.status === 'sent' ? 'green' : s.status === 'sending' ? 'navy' : 'red'}>{s.status === 'sent' ? 'Sent' : s.status === 'sending' ? 'Sending…' : 'Not sent'}</Badge>
                    <Badge tone="navy">{s.format}</Badge>
                  </div>
                  <p className="m-0 truncate text-[14px] font-medium leading-[1.4] text-[#2b2b2b]">{s.code}</p>
                  <p className="m-0 text-[12px] leading-[1.2] text-[#757575]">{s.time}</p>
                </div>
                <Button size="md" variant="secondary" disabled={s.status === 'sending'} onClick={() => (link.state === 'on' ? void send(s) : setSheet('computer'))}>{s.status === 'sent' ? 'Send again' : 'Send'}</Button>
              </div>
            </div>
          )) : (
            <div className="m-auto flex w-full flex-col items-center gap-[16px] py-[16px]">
              <ScanArt kind="phone" live={camera.state === 'on'} size={120} />
              {link.state === 'none' ? (
                <>
                  <p className="m-0 text-[16px] font-semibold leading-[1.2] text-[#1a1a1a]">Connect to your computer</p>
                  <div className="self-start"><Steps steps={STEPS} /></div>
                </>
              ) : (
                <div className="flex flex-col gap-[8px] text-center">
                  <p className="m-0 text-[16px] font-semibold leading-[1.2] text-[#1a1a1a]">Nothing scanned yet</p>
                  <p className="m-0 max-w-[280px] text-[14px] leading-[1.4] text-[#757575]">Point the camera at a barcode. Each item you scan goes to Sell on your computer.</p>
                </div>
              )}
            </div>
          )}
        </div>
        {main && <div className="px-[16px] pt-[8px]"><Button className="w-full" onClick={main.tap}>{main.label}</Button></div>}
      </section>

      {toast && <p role="status" className="pop-in fixed inset-x-[16px] top-[calc(76px+env(safe-area-inset-top))] z-30 m-0 mx-auto w-fit max-w-[calc(100%-32px)] rounded-[16px] bg-[#2b2b2b] px-[16px] py-[8px] text-center text-[14px] leading-[1.4] text-white">{toast}</p>}
      {sheet === 'type' && <TypeSheet onClose={() => setSheet(null)} onSend={code => { setSheet(null); beepTaken(); add(code, 'Typed') }} />}
      {sheet === 'computer' && (
        <ScanSheet title={link.state === 'none' ? 'Connect to computer' : 'Your computer'} subtitle={LINE[link.state]} onClose={() => setSheet(null)}>
          {link.state === 'none' ? <Steps steps={STEPS} /> : (
            <>
              <Steps steps={['Keep Sell open on the computer while you scan', 'To open this page quickly next time, tap Share, then Add to Home Screen']} />
              <div className="flex gap-[8px]">
                <Button variant="secondary" fill onClick={() => { link.disconnect(); setSheet(null) }}>Disconnect</Button>
                <Button fill onClick={() => { setSheet(null); if (camera.state !== 'on') begin() }}>Start scanning</Button>
              </div>
            </>
          )}
        </ScanSheet>
      )}
    </main>
  )
}

function TypeSheet({ onClose, onSend }: { onClose: () => void; onSend: (code: string) => void }) {
  const [code, setCode] = useState('')
  const [letters, setLetters] = useState(false) // most barcodes are digits only, so the number keyboard comes first
  const input = useRef<HTMLInputElement>(null)
  return (
    <ScanSheet title="Type barcode" subtitle="Enter the number printed under the barcode" onClose={onClose}>
      <form className="flex flex-col gap-[16px]" onSubmit={e => { e.preventDefault(); if (isCode(code)) onSend(code) }}>
        <label className="flex h-[52px] items-center gap-[8px] rounded-[16px] border-2 border-[#c4c4c4] bg-white pl-[16px] pr-[8px] focus-within:border-[#261f8e]">
          <input ref={input} autoFocus aria-label="Barcode number" value={code} onChange={e => setCode(e.target.value.replace(/[^0-9A-Za-z-]/g, '').toUpperCase().slice(0, 48))}
            inputMode={letters ? 'text' : 'numeric'} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" placeholder="Usually 13 digits"
            className="min-w-0 flex-1 bg-transparent text-[16px] leading-[1.2] text-[#2b2b2b] outline-none placeholder:text-[#8c8c8c]" />
          <button type="button" aria-label={letters ? 'Number keyboard' : 'Letter keyboard'} onClick={() => { setLetters(v => !v); input.current?.focus() }}
            className="press h-[36px] rounded-[12px] bg-[#e7e6f1] px-[16px] text-[14px] font-medium text-[#261f8e]">{letters ? '123' : 'ABC'}</button>
        </label>
        <Button type="submit" disabled={!isCode(code)}>Send to computer</Button>
      </form>
    </ScanSheet>
  )
}
