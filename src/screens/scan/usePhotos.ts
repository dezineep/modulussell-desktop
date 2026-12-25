// Photos on their way from this phone: made small, sent one after another, with one progress for the whole go.
import { useRef, useState } from 'react'
import { beepFailed, successSound } from '../../components/sound'
import { sendPhoto } from './photoLine'
import { newId } from './useScanLink'

type Item = { id: string; make: () => Promise<Blob>; photo?: Blob; n: number; of: number }
export type Sending = { state: 'idle' | 'sending' | 'done' | 'failed'; n: number; of: number; part: number; left: number
  /** Sell is on a screen that takes no photos */
  shut?: boolean }
const IDLE: Sending = { state: 'idle', n: 0, of: 0, part: 0, left: 0 }

export default function usePhotos(secret: string | null) {
  const [now, setNow] = useState(IDLE)
  const queue = useRef<Item[]>([]), failed = useRef<Item[]>([]), busy = useRef(false), clear = useRef(0)
  const live = useRef(secret)
  live.current = secret

  const run = async () => {
    if (busy.current) return
    busy.current = true
    clearTimeout(clear.current)
    failed.current = []
    let sent = 0, shut = false
    for (let it; (it = queue.current.shift());) {
      const { n, of } = it
      setNow({ state: 'sending', n, of, part: (n - 1) / of, left: 0 })
      try {
        it.photo ??= await it.make()
        const said = live.current && await sendPhoto(live.current, it.photo, { i: it.id, n, t: of }, p => setNow(s => ({ ...s, part: (n - 1 + p) / of })))
        if (said === 'ok') sent++; else failed.current.push(it)
        shut = said === 'shut'
      } catch { failed.current.push(it) }
    }
    busy.current = false
    const left = failed.current.length
    setNow({ state: left ? 'failed' : 'done', n: sent, of: sent, part: 1, left, shut })
    if (left) return beepFailed()
    successSound()
    clear.current = window.setTimeout(() => setNow(IDLE), 4000)
  }
  /** A photo taken while others still go joins them. */
  const add = (make: () => Promise<Blob>) => {
    const all = queue.current
    if (!busy.current) all.push(...failed.current.map((x, i) => ({ ...x, n: i + 1 }))) // the ones that did not get through go along
    const of = (busy.current ? now.of : all.length) + 1
    all.push({ id: newId(), make, n: of, of })
    all.forEach(x => { x.of = of })
    void run()
  }
  const again = () => { queue.current.push(...failed.current.map((x, i, a) => ({ ...x, n: i + 1, of: a.length }))); void run() }
  return { now, add, again }
}
