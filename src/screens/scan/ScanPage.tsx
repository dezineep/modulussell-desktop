// Scan and photo page for phones without the Android app, mainly iPhones (iOS 16.4+). Opened by the link in the iPhone QR of
// Connect phone. Same screen and rules as "Modulus Scan Desktop" (Figma 5905:56406, MS1 to MS5); internet only.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import PhotoArt, { PhotoAlert } from '../../components/ui/PhotoArt'
import ProgressBar from '../../components/ui/ProgressBar'
import ScanArt from '../../components/ui/ScanArt'
import Steps from '../../components/ui/Steps'
import { secretOf } from '../../components/phoneSecret'
import { beepFailed, beepTaken, clickShutter, wakeSound } from '../../components/sound'
import ModeTabs, { type Mode } from './ModeTabs'
import PhoneCrop from './PhoneCrop'
import { closeLine, openLine } from './photoLine'
import ScanSheet from './ScanSheet'
import useCamera, { type CameraState } from './useCamera'
import usePhotos, { type Sending } from './usePhotos'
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
  off: 'Tap the button below to turn on the camera', starting: 'Starting the camera…',
  blocked: 'The camera is blocked. In Safari, tap the button beside the address, then Website Settings › Camera › Allow.',
  failed: 'The camera could not start. Close other camera apps and try again.', none: 'This browser cannot use the camera. Open this page in Safari.',
}
const STEPS = ['Open Sell on your computer', 'Press Connect phone, then iPhone', 'Point this phone at the QR code']
const GLASS = 'press flex items-center justify-center rounded-full bg-neutral-910/60 backdrop-blur-[8px]'

const Icon = ({ src, size }: { src: string; size: number }) => <img alt="" className="block shrink-0" style={{ width: size, height: size }} src={src} />

export default function ScanPage() {
  const link = useScanLink()
  const [scans, setScans] = useState<Scan[]>([])
  const [sheet, setSheet] = useState<'type' | 'computer' | null>(null)
  const [mode, setMode] = useState<Mode>('scan')
  const taking = mode === 'photo'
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
  }, !!sheet || taking, taking)

  // photos: the line to the computer opens with the tab, so the first photo leaves at once
  const photos = usePhotos(link.secret)
  const frame = useRef<HTMLDivElement>(null), gallery = useRef<HTMLInputElement>(null)
  const [flash, setFlash] = useState(0), [picked, setPicked] = useState<File | null>(null)
  const { secret, state: linked } = link
  useEffect(() => { if (taking && secret && linked === 'on') openLine(secret).catch(() => {}) }, [taking, secret, linked])
  useEffect(() => closeLine, [secret])
  const shutter = () => {
    if (camera.state !== 'on') return begin()
    if (linked === 'none') return setSheet('computer')
    const shot = camera.shoot(frame.current!)
    clickShutter()
    setFlash(f => f + 1)
    photos.add(() => shot)
  }
  const pick = () => (linked === 'none' ? setSheet('computer') : gallery.current?.click())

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
    <main data-input="mouse" className="fixed inset-0 mx-auto h-dvh max-w-[480px] overflow-hidden bg-surface">
      {/* camera: the top 45% of the screen while scanning, with the white panel over its corners; all of it for photos */}
      <section className={`absolute inset-x-0 top-0 overflow-hidden bg-slate-940 text-inverse transition-[height] duration-300 ease-out ${taking ? 'h-full' : 'h-[calc(45%+24px)]'}`}>
        <video ref={camera.video} muted playsInline aria-label="Camera" className={`absolute inset-0 size-full object-cover ${camera.state === 'on' ? '' : 'opacity-0'}`} />
        {!taking && CAMERA[camera.state] && <p role="status" className="absolute inset-x-[32px] top-1/2 z-10 m-0 -translate-y-1/2 text-center text-body-medium leading-[1.4]">{CAMERA[camera.state]}</p>}
        <div aria-hidden className="absolute inset-x-0 top-0 h-[160px] bg-gradient-to-b from-black/45 to-transparent" />
        <button type="button" aria-label={`Computer: ${LINE[link.state]}`} onClick={() => setSheet('computer')}
          className="absolute inset-x-[16px] top-[calc(16px+env(safe-area-inset-top))] z-10 flex items-center gap-[8px] text-left">
          <span className={`${GLASS} size-[44px] shrink-0`}><Icon src="/figma/hg-laptop.svg" size={20} /></span>
          <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <span className="text-heading-h2 font-medium leading-[1.1] tracking-[-0.4px]">{taking ? 'Take photos' : 'Scan items'}</span>
            <span className="flex items-center gap-[4px] text-body-small leading-[1.2]">
              <span className={`size-[8px] shrink-0 rounded-full ${link.state === 'on' ? 'bg-success' : 'bg-warning-440'}`} />{LINE[link.state]}
            </span>
          </span>
        </button>
        {!taking && (
          <div className="fade-in absolute inset-x-[16px] bottom-[40px] flex items-center justify-between">
            <TorchButton camera={camera} />
            <button type="button" onClick={() => { wakeSound(); setSheet('type') }} className={`${GLASS} h-[44px] gap-[8px] px-[16px] text-body-medium font-medium`}>
              <span aria-hidden className="size-[20px] bg-surface [mask:url(/figma/hg-keyboard.svg)_center/contain_no-repeat]" />Type barcode
            </button>
          </div>
        )}
        {taking && (
          <div className="fade-in absolute inset-0 flex flex-col px-[16px] pb-[calc(112px+max(16px,env(safe-area-inset-bottom)))] pt-[calc(76px+env(safe-area-inset-top))]">
            {/* square, like every product photo in Sell and BUY: what is inside is what gets sent */}
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[16px]">
              <div ref={frame} role="status" className="flex aspect-square max-h-full w-full shrink items-center justify-center rounded-[24px] p-[16px] text-center text-body-medium leading-[1.4] shadow-[inset_0_0_0_2px_var(--color-white),0_0_0_100vmax_--alpha(var(--color-black)/40%)]">{CAMERA[camera.state]}</div>
              <div className="flex h-[80px] w-full shrink-0 items-center justify-center">
                {photos.now.state === 'idle'
                  ? <p className="m-0 text-center text-body-medium leading-[1.4]">Keep the product inside the square</p>
                  : <SendCard now={photos.now} onAgain={photos.again} />}
              </div>
            </div>
            <div className="mt-[16px] flex shrink-0 items-center justify-between px-[16px]">
              <button type="button" aria-label="Choose from gallery" onClick={pick} className={`${GLASS} size-[52px]`}>
                <span aria-hidden className="size-[24px] bg-surface [mask:url(/figma/ap-var-image02.svg)_center/contain_no-repeat]" />
              </button>
              <button type="button" aria-label={camera.state === 'on' ? 'Take photo' : 'Turn on camera'} onClick={shutter}
                className="press flex size-[72px] items-center justify-center rounded-full border-4 border-surface"><span className="size-[56px] rounded-full bg-surface" /></button>
              <TorchButton camera={camera} big />
            </div>
          </div>
        )}
        {flash > 0 && <div key={flash} aria-hidden className="fade-out pointer-events-none absolute inset-0 bg-surface" />}
        <input ref={gallery} type="file" accept="image/*" hidden onChange={e => {
          const f = e.target.files?.[0]
          if (f?.type.startsWith('image/')) setPicked(f)
          e.target.value = ''
        }} />
      </section>

      <section {...{ inert: taking ? '' : undefined } /* React 18 has no inert prop */} className={`absolute inset-x-0 bottom-0 top-[45%] flex flex-col rounded-t-[24px] bg-surface pb-[calc(88px+max(16px,env(safe-area-inset-bottom)))] transition-transform duration-300 ease-out ${taking ? 'translate-y-full' : ''}`}>
        {scans.length > 0 && (
          <div className="flex items-center gap-[8px] px-[16px] pt-[8px]">
            <p role="status" className="m-0 min-w-0 flex-1 text-body-medium leading-[1.2] text-tertiary">Sent to Sell · {sent}{left > 0 && ` · ${left} not sent`}</p>
            <button type="button" onClick={() => setScans([])} className="press h-[44px] px-[8px] text-body-medium font-medium text-brand">Clear</button>
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-[16px]">
          {scans.length > 0 ? scans.map((s, i) => (
            <div key={s.key} className="row-in shrink-0">
              {i > 0 && <DottedLine />}
              <div className="flex items-center gap-[8px] py-[16px]">
                <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-brand-tint"><Icon src="/figma/ap-barcode.svg" size={24} /></span>
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <div className="flex gap-[4px]">
                    <Badge tone={s.status === 'sent' ? 'green' : s.status === 'sending' ? 'navy' : 'red'}>{s.status === 'sent' ? 'Sent' : s.status === 'sending' ? 'Sending…' : 'Not sent'}</Badge>
                    <Badge tone="navy">{s.format}</Badge>
                  </div>
                  <p className="m-0 truncate text-body-medium font-medium leading-[1.4] text-default">{s.code}</p>
                  <p className="m-0 text-body-small leading-[1.2] text-tertiary">{s.time}</p>
                </div>
                <Button size="md" variant="secondary" disabled={s.status === 'sending'} onClick={() => (link.state === 'on' ? void send(s) : setSheet('computer'))}>{s.status === 'sent' ? 'Send again' : 'Send'}</Button>
              </div>
            </div>
          )) : (
            <div className="m-auto flex w-full flex-col items-center gap-[16px] py-[16px]">
              <ScanArt kind="phone" live={camera.state === 'on'} size={120} />
              {link.state === 'none' ? (
                <>
                  <p className="m-0 text-body-large font-semibold leading-[1.2] text-neutral-930">Connect to your computer</p>
                  <div className="self-start"><Steps steps={STEPS} /></div>
                </>
              ) : (
                <div className="flex flex-col gap-[8px] text-center">
                  <p className="m-0 text-body-large font-semibold leading-[1.2] text-neutral-930">Nothing scanned yet</p>
                  <p className="m-0 max-w-[280px] text-body-medium leading-[1.4] text-tertiary">Point the camera at a barcode. Each item you scan goes to Sell on your computer.</p>
                </div>
              )}
            </div>
          )}
        </div>
        {main && <div className="px-[16px] pt-[8px]"><Button className="w-full" onClick={main.tap}>{main.label}</Button></div>}
      </section>

      {picked && <PhoneCrop file={picked} onUse={b => { setPicked(null); photos.add(async () => b) }} onClose={() => setPicked(null)} />}
      <div className="absolute inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] flex justify-center"><ModeTabs value={mode} onChange={m => { wakeSound(); setMode(m); if (m === 'photo' && camera.state === 'off') void camera.start() }} /></div>

      {toast && <p role="status" className="pop-in fixed inset-x-[16px] top-[calc(76px+env(safe-area-inset-top))] z-30 m-0 mx-auto w-fit max-w-[calc(100%-32px)] rounded-[16px] bg-neutral-900 px-[16px] py-[8px] text-center text-body-medium leading-[1.4] text-inverse">{toast}</p>}
      {sheet === 'type' && <TypeSheet onClose={() => setSheet(null)} onSend={code => { setSheet(null); beepTaken(); add(code, 'Typed') }} />}
      {sheet === 'computer' && (
        <ScanSheet title={link.state === 'none' ? 'Connect to computer' : 'Your computer'} subtitle={LINE[link.state]} onClose={() => setSheet(null)}>
          {link.state === 'none' ? <Steps steps={STEPS} /> : (
            <>
              <div className="flex flex-col items-center gap-[16px] rounded-[16px] bg-brand-subtle p-[16px] text-center">
                <PhotoArt done={link.state === 'on'} part={link.state === 'on' ? undefined : 0} width={160} />
                <p className="m-0 text-body-medium leading-[1.4] text-neutral-760">Keep Sell open on the computer. To open this page quickly, tap Share, then Add to Home Screen.</p>
              </div>
              <div className="flex gap-[8px]">
                <Button size="lg" variant="stop" fill className="!px-[16px]" onClick={() => { link.disconnect(); setSheet(null) }}>Disconnect</Button>
                <Button size="lg" fill className="!px-[16px]" onClick={() => { setSheet(null); if (camera.state !== 'on') begin() }}>{taking ? 'Take photos' : 'Start scanning'}</Button>
              </div>
            </>
          )}
        </ScanSheet>
      )}
    </main>
  )
}

function TorchButton({ camera, big }: { camera: ReturnType<typeof useCamera>; big?: boolean }): ReactNode {
  const box = big ? 'size-[52px]' : 'size-[44px]'
  if (camera.state !== 'on' || camera.torch === null) return <span className={box} />
  return (
    <button type="button" aria-label={camera.torch ? 'Turn torch off' : 'Turn torch on'} aria-pressed={camera.torch} onClick={() => camera.setTorch(!camera.torch)}
      className={`${GLASS} ${box} ${camera.torch ? 'ring-2 ring-white' : ''}`}><Icon src="/figma/hg-torch.svg" size={big ? 24 : 22} /></button>
  )
}

/** The photo flying to the computer, with the real progress under it. */
function SendCard({ now, onAgain }: { now: Sending; onAgain: () => void }) {
  const { state, n, of, part, left } = now
  return (
    <div role="status" className="pop-in flex w-full items-center gap-[16px] rounded-[16px] bg-surface p-[16px]">
      {state === 'failed' ? <PhotoAlert /> : <PhotoArt width={88} done={state === 'done'} part={part * of - (n - 1)} />}
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <p className="m-0 text-body-medium font-medium leading-[1.2] text-default">
          {state === 'sending' ? (of > 1 ? `Sending photo ${n} of ${of}` : 'Sending photo') : state === 'done' ? (of === 1 ? 'Photo sent' : `${of} photos sent`) : left === 1 ? 'Photo not sent' : `${left} photos not sent`}
        </p>
        {state === 'failed' ? <p className="m-0 text-body-small leading-[1.2] text-tertiary">{now.shut ? 'Open Add product on the computer' : 'Use the same Wi-Fi as Sell'}</p> : <ProgressBar part={part} label="Sending" tone={state === 'done' ? 'green' : 'navy'} />}
      </div>
      {state === 'failed' && <Button size="md" variant="secondary" onClick={onAgain}>Try again</Button>}
    </div>
  )
}

function TypeSheet({ onClose, onSend }: { onClose: () => void; onSend: (code: string) => void }) {
  const [code, setCode] = useState('')
  const [letters, setLetters] = useState(false) // most barcodes are digits only, so the number keyboard comes first
  const input = useRef<HTMLInputElement>(null)
  return (
    <ScanSheet title="Type barcode" subtitle="Enter the number printed under the barcode" onClose={onClose}>
      <form className="flex flex-col gap-[16px]" onSubmit={e => { e.preventDefault(); if (isCode(code)) onSend(code) }}>
        <label className="flex h-[52px] items-center gap-[8px] rounded-[16px] border-2 border-strong bg-surface pl-[16px] pr-[8px] focus-within:border-brand">
          <input ref={input} autoFocus aria-label="Barcode number" value={code} onChange={e => setCode(e.target.value.replace(/[^0-9A-Za-z-]/g, '').toUpperCase().slice(0, 48))}
            inputMode={letters ? 'text' : 'numeric'} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" placeholder="Usually 13 digits"
            className="min-w-0 flex-1 bg-transparent text-body-large leading-[1.2] text-default outline-none placeholder:text-placeholder" />
          <button type="button" aria-label={letters ? 'Number keyboard' : 'Letter keyboard'} onClick={() => { setLetters(v => !v); input.current?.focus() }}
            className="press h-[36px] rounded-[12px] bg-brand-soft px-[16px] text-body-medium font-medium text-brand">{letters ? '123' : 'ABC'}</button>
        </label>
        <Button type="submit" disabled={!isCode(code)}>Send to computer</Button>
      </form>
    </ScanSheet>
  )
}
