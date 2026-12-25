// The phone app over Bluetooth, for a phone with no internet. Web Serial (Chrome and Edge) opens the phone's own
// data channel, so scans arrive as data and are never typed. One message per line: { k, n, c, i }; every one is
// answered with "ok <id>", which is how the phone knows the scan really arrived ("no <id>": nothing open can use the photo). A photo is one message with its size,
// then its pieces.
import { useSyncExternalStore } from 'react'
import { arriving, type PhoneMessage } from './phonePhotos'
import { takeScan } from './phoneScanner'
import { toBytes } from './phoneSecret'

/** the same id as in the app's Blue.java */
const SERVICE = '5e11ca4e-0de5-4c1a-9b1e-5ca45e115ca4'
const KEY = 'sell.phoneBluetooth'
const AGAIN = [2000, 4000, 8000, 15000]

type Port = {
  open(o: { baudRate: number }): Promise<void>
  close(): Promise<void>
  getInfo(): { bluetoothServiceClassId?: string | number }
  readable: ReadableStream<Uint8Array> | null
  writable: WritableStream<Uint8Array> | null
}
type Serial = { requestPort(o: object): Promise<Port>; getPorts(): Promise<Port[]> }
const serial = (navigator as unknown as { serial?: Serial }).serial
export const bluetoothWorks = !!serial

type State = 'off' | 'connecting' | 'on' | 'failed'
type Snapshot = { phone: string; state: State }
const subs = new Set<() => void>()
let snap: Snapshot = { phone: (() => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } })(), state: 'off' }
const set = (next: Partial<Snapshot>) => { snap = { ...snap, ...next }; subs.forEach(f => f()) }
export const usePhoneBluetooth = () => useSyncExternalStore(f => (subs.add(f), () => { subs.delete(f) }), () => snap)
const remember = (phone: string) => {
  try { if (phone) localStorage.setItem(KEY, phone); else localStorage.removeItem(KEY) } catch { /* private mode */ }
  set({ phone })
}

let tries = 0
let timer = 0
let stop: (() => void) | null = null // ends the open connection

/** Reads the phone until it goes away. Returns whether it ever said hello. */
async function talk(port: Port) {
  await port.open({ baudRate: 115200 }) // the speed means nothing over Bluetooth, but it must be given
  const reader = port.readable!.getReader(), writer = port.writable!.getWriter()
  const end = () => { reader.cancel().catch(() => {}) }
  // a device that connects but never says hello is not the app
  const silent = setTimeout(end, 5000)
  stop = end
  let met = false, rest = ''
  let photo: { size: number; got: number; parts: BlobPart[]; to: Exclude<ReturnType<typeof arriving>, 'refused'> } | null = null
  const text = new TextDecoder()
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      const lines = (rest + text.decode(value, { stream: true })).split('\n')
      rest = lines.pop()!.slice(-40_000)
      for (const line of lines) {
        let m: PhoneMessage
        try { m = JSON.parse(line) } catch { continue }
        if (!m.i) continue
        const to = met && m.k === 'photo' ? arriving(m) : null
        await writer.write(new TextEncoder().encode(`${to === 'refused' ? 'no' : 'ok'} ${m.i}\n`))
        if (m.k === 'hello') { met = true; tries = 0; clearTimeout(silent); remember(String(m.n || 'Phone').slice(0, 40)); set({ state: 'on' }) }
        else if (m.k === 'bye') { remember(''); return met }
        else if (met && m.k === 'photo') photo = to === 'refused' ? null : { size: Number(m.s), got: 0, parts: [], to }
        else if (met && m.k === 'part' && photo) {
          const piece = toBytes(m.d ?? '')
          photo.parts.push(piece)
          photo.got += piece.length
          photo.to?.got(photo.got / photo.size)
          if (photo.got >= photo.size) { void photo.to?.done(new Blob(photo.parts, { type: 'image/jpeg' })); photo = null }
        }
        else if (met) takeScan(m)
      }
    }
  } finally {
    clearTimeout(silent)
    void photo?.to?.done(null)
    stop = null
    writer.releaseLock()
    reader.releaseLock()
    await port.close().catch(() => {})
  }
  return met
}

async function run(port: Port) {
  clearTimeout(timer)
  set({ state: 'connecting' })
  const met = await talk(port).catch(() => false)
  set({ state: met || snap.phone ? 'off' : 'failed' })
  if (snap.phone) again()
}

/** The phone went out of range or its app closed: look for it again, less and less often. */
function again() {
  clearTimeout(timer)
  timer = window.setTimeout(reconnect, AGAIN[Math.min(tries++, AGAIN.length - 1)])
}
async function reconnect() {
  if (!serial || !snap.phone || stop || snap.state === 'connecting') return
  if (document.hidden) return again() // the tab in use gets the phone
  const port = (await serial.getPorts()).find(p => String(p.getInfo().bluetoothServiceClassId).toLowerCase() === SERVICE)
  if (port) run(port)
}

/** Must be called from a click: the browser shows its own list of paired phones. */
export async function chooseBluetooth() {
  if (!serial) return
  clearTimeout(timer)
  let port: Port
  try {
    port = await serial.requestPort({ allowedBluetoothServiceClassIds: [SERVICE], filters: [{ bluetoothServiceClassId: SERVICE }] })
  } catch { return } // the list was closed
  tries = 0
  run(port)
}
export function forgetBluetooth() { clearTimeout(timer); remember(''); stop?.(); set({ state: 'off' }) }

reconnect()
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tries = 0; reconnect() } })
