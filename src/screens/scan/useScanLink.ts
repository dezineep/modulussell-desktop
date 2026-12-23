// The phone's side of Connect phone: sends locked messages to the Sell page whose QR code was scanned.
// They go through this site's own api/scan, as ntfy.sh takes no messages from web pages.
// The secret stays in the page's address, so a bookmark or a Home Screen icon opens already connected.
import { useCallback, useEffect, useState } from 'react'
import type { PhoneMessage } from '../../components/phoneScanner'
import { channel, LINK, lock, secretOf } from '../../components/phoneSecret'

export type LinkState = 'none' | 'linking' | 'offline' | 'on' | 'failed'
export type Result = 'sent' | 'offline' | 'limit' | 'failed'
const KEY = 'sell.scanPage'

const saved = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const save = (s: string | null) => {
  try { if (s) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY) } catch { /* private mode */ }
  history.replaceState(null, '', LINK + (s ?? ''))
}
const phoneName = () => /iPhone|iPad|Android/.exec(navigator.userAgent)?.[0] ?? 'Phone'

async function tryPost(secret: string, m: PhoneMessage): Promise<Result> {
  try {
    const { topic, key } = await channel(secret)
    const body = await lock(JSON.stringify(m), key), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000)
    const r = await fetch(`/api/scan?to=${topic}`, { method: 'POST', body, signal: stop.signal }).finally(() => clearTimeout(timer))
    return r.ok ? 'sent' : r.status === 429 ? 'limit' : 'failed'
  } catch { return 'offline' }
}
let queue: Promise<unknown> = Promise.resolve() // one at a time keeps the scan order
function post(secret: string, m: PhoneMessage) {
  const done = queue.then(async () => {
    const r = await tryPost(secret, m)
    return r === 'offline' ? tryPost(secret, m) : r // a sleeping connection fails once; the id stops a double count
  })
  queue = done
  return done
}
export const newId = () => crypto.randomUUID()

export default function useScanLink() {
  const [secret, setSecret] = useState(() => secretOf(location.hash) ?? saved())
  const [online, setOnline] = useState(navigator.onLine)
  const [hello, setHello] = useState<Result | null>(null)

  useEffect(() => {
    const net = () => setOnline(navigator.onLine)
    const hash = () => { const s = secretOf(location.hash); if (s) setSecret(s) } // the QR was scanned again while this page was open
    window.addEventListener('online', net); window.addEventListener('offline', net); window.addEventListener('hashchange', hash)
    return () => { window.removeEventListener('online', net); window.removeEventListener('offline', net); window.removeEventListener('hashchange', hash) }
  }, [])

  const greet = useCallback(() => {
    if (!secret || !online) return
    let live = true
    setHello(null)
    // a moment later, so a quick re-run (React's double start in development) says hello once
    const timer = setTimeout(() => post(secret, { k: 'hello', i: newId(), n: phoneName() }).then(r => { if (live) setHello(r) }), 50)
    return () => { live = false; clearTimeout(timer) }
  }, [secret, online])
  useEffect(() => { if (secret) save(secret) }, [secret])
  useEffect(greet, [greet])
  // "online" can be wrong (Wi-Fi without internet), so keep trying until Sell's channel answers again
  useEffect(() => {
    if (hello !== 'offline' || !online || !secret) return
    const timer = setInterval(() => post(secret, { k: 'hello', i: newId(), n: phoneName() }).then(r => { if (r === 'sent') setHello(r) }), 5000)
    return () => clearInterval(timer)
  }, [hello, online, secret])

  const state: LinkState = !secret ? 'none' : !online || hello === 'offline' ? 'offline' : !hello ? 'linking' : hello === 'sent' ? 'on' : 'failed'
  return {
    state, limit: hello === 'limit',
    retry: () => { greet() },
    link: setSecret,
    disconnect: () => { if (secret) void post(secret, { k: 'bye', i: newId() }); save(null); setSecret(null) },
    /** the id stays the same when a scan is tried again, so Sell never counts it twice */
    send: async (code: string, id: string): Promise<Result> => {
      if (!secret) return 'failed'
      const r = await post(secret, { k: 'scan', i: id, c: code })
      if (r === 'offline') setHello(r)
      return r
    },
  }
}
