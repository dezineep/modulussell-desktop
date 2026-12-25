// The phone's end of the direct photo line (rtc.ts). One line stays open while the Photo tab is used; photos go one by one,
// each answered by Sell.
import type { PhoneMessage } from '../../components/phonePhotos'
import { channel, relay, RELAY, unlock } from '../../components/phoneSecret'
import { newLine, setupText } from '../../components/rtc'

const PIECE = 16 * 1024, FULL = 256 * 1024 // bytes waiting to go out
let line: { secret: string; pc: RTCPeerConnection; ready: Promise<RTCDataChannel> } | null = null

export function closeLine() { line?.pc.close(); line = null }

async function dial(secret: string, pc: RTCPeerConnection) {
  const wire = pc.createDataChannel('photos')
  wire.binaryType = 'arraybuffer'
  const { topic, key } = await channel(secret)
  const answers = new EventSource(`${RELAY}${topic}/sse`), id = crypto.randomUUID()
  let timer = 0, asked = false
  try {
    await new Promise<void>((ok, no) => {
      timer = window.setTimeout(() => no(new Error('no answer')), 15_000)
      wire.onopen = () => ok()
      pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') no(new Error('no way through')) }
      answers.onmessage = async e => {
        try {
          const m = JSON.parse(await unlock((JSON.parse(e.data) as { message: string }).message, key)) as PhoneMessage
          if (m.k === 'answer' && m.i === id) await pc.setRemoteDescription({ type: 'answer', sdp: String(m.s) })
        } catch { /* not for this page */ }
      }
      answers.addEventListener('open', async () => {
        if (asked) return // the relay also sends its own 'open' message right after
        asked = true
        try {
          await pc.setLocalDescription()
          if (!(await relay(secret, { k: 'offer', i: id, s: await setupText(pc) }))?.ok) no(new Error('relay'))
        } catch (x) { no(x as Error) }
      })
    })
    return wire
  } finally { clearTimeout(timer); answers.close() }
}

/** Opens the line ahead of the first photo; again after it dropped. */
export function openLine(secret: string) {
  if (line && line.secret === secret && !['failed', 'closed', 'disconnected'].includes(line.pc.connectionState)) return line.ready
  closeLine()
  const pc = newLine(), mine = line = { secret, pc, ready: dial(secret, pc) }
  mine.ready.catch(() => { if (line === mine) closeLine() })
  return mine.ready
}

type Answer = 'ok' | 'no' | 'shut'
/** Sends one photo; `part` hears how much is out (0 to 1). no: it did not arrive. shut: nothing open in Sell can use it. */
export async function sendPhoto(secret: string, photo: Blob, m: PhoneMessage, part: (p: number) => void): Promise<Answer> {
  try {
    const wire = await openLine(secret), data = await photo.arrayBuffer()
    const heard = new Promise<Answer>(done => {
      const timer = setTimeout(() => done('no'), 30_000)
      wire.onmessage = e => { const [said, id] = String(e.data).split(' '); if (id === m.i) { clearTimeout(timer); done(said as Answer) } }
      wire.onclose = () => { clearTimeout(timer); done('no') }
    })
    wire.bufferedAmountLowThreshold = FULL / 2
    wire.send(JSON.stringify({ ...m, k: 'photo', s: data.byteLength }))
    for (let at = 0; at < data.byteLength; at += PIECE) {
      if (wire.bufferedAmount > FULL) await new Promise<void>((ok, no) => { wire.onbufferedamountlow = () => ok(); wire.addEventListener('close', () => no(new Error('closed')), { once: true }) })
      wire.send(data.slice(at, at + PIECE))
      part(Math.max(0, at - wire.bufferedAmount) / data.byteLength)
    }
    const said = await heard
    if (said === 'ok') part(1)
    if (said === 'no') closeLine() // a fresh line for the next try
    return said
  } catch { closeLine(); return 'no' }
}
