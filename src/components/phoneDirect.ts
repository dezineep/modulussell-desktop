// Sell's end of the direct photo line (rtc.ts). The phone asks with an 'offer'; per photo it sends its details as text,
// then the picture in pieces, and waits for "ok <id>", "no <id>" or "shut <id>" (nothing open here can use it).
import { arriving, type PhoneMessage } from './phonePhotos'
import { relay } from './phoneSecret'
import { newLine, setupText } from './rtc'

const MAX = 2_000_000
let line: RTCPeerConnection | null = null, answered = ''
export const hangUp = () => { line?.close(); line = null }

export async function answerOffer(m: PhoneMessage, secret: string) {
  if (m.i === answered) return // the same offer again: the line it asked for is already there
  answered = m.i ?? ''
  hangUp()
  const pc = line = newLine()
  pc.ondatachannel = ({ channel }) => {
    channel.binaryType = 'arraybuffer'
    let now: { m: PhoneMessage; photo: Exclude<ReturnType<typeof arriving>, 'refused'>; size: number; got: number; parts: ArrayBuffer[] } | null = null
    channel.onclose = () => { void now?.photo?.done(null); now = null }
    channel.onmessage = async ({ data }: MessageEvent<string | ArrayBuffer>) => {
      if (typeof data === 'string') {
        const next = JSON.parse(data) as PhoneMessage, size = Number(next.s)
        if (!(size > 0 && size <= MAX)) return channel.send(`no ${next.i}`)
        const photo = arriving(next)
        if (photo === 'refused') { now = null; return channel.send(`shut ${next.i}`) }
        now = { m: next, photo, size, got: 0, parts: [] }
        return
      }
      if (!now) return
      now.parts.push(data)
      now.got += data.byteLength
      now.photo?.got(now.got / now.size)
      if (now.got < now.size) return
      const { m: { i }, photo, parts } = now
      now = null
      const ok = !photo || await photo.done(new Blob(parts, { type: 'image/jpeg' })) // no photo: it came before, sent again
      if (channel.readyState === 'open') channel.send(`${ok ? 'ok' : 'no'} ${i}`)
    }
  }
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp: String(m.s) })
    await pc.setLocalDescription()
    await relay(secret, { k: 'answer', i: m.i, s: await setupText(pc) })
  } catch { if (line === pc) hangUp() }
}
