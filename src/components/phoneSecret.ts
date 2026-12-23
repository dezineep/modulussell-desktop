// The secret in the Connect phone QR: it names the private channel on the relay and locks every message, so ntfy.sh
// cannot read them. Shared by Sell (phoneScanner.ts) and the scanner page for iPhones (screens/scan).
export const RELAY = 'https://ntfy.sh/'
/** the Android app's QR; an iPhone's QR is a link, so its own camera opens it */
export const QR = 'SELLSCAN1:', LINK = '#/scan/'

/** the scanner page needs the camera, so https: from a local copy of Sell the link goes to the live site */
const SITE = 'https://modulussell-desktop.vercel.app'
export const scanLink = (secret: string) => `${location.protocol === 'https:' ? location.origin : SITE}/${LINK}${secret}`

/** the secret in a scanned QR of either kind */
export const secretOf = (text: string) => /(?:^SELLSCAN1:|#\/scan\/)([A-Za-z0-9_-]{43})$/.exec(text)?.[1] ?? null

/** encryption needs https (or localhost) */
export const canLock = typeof crypto !== 'undefined' && !!crypto.subtle

const hash = (s: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
export async function channel(secret: string) {
  const [t, k] = await Promise.all([hash(secret + ':topic'), hash(secret + ':key')])
  return {
    topic: 'sellscan-' + [...new Uint8Array(t)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join(''),
    key: await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt']),
  }
}
export const toText = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
const toBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

/** a message on the relay: base64url(12-byte iv + AES-GCM) */
export async function lock(message: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(message)))
  return toText(new Uint8Array([...iv, ...body]))
}
export async function unlock(text: string, key: CryptoKey) {
  const b = toBytes(text)
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))
}
