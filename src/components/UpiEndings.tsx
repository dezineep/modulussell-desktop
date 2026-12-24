// Quick endings for a UPI ID being typed: "sharma" → @ybl, @okaxis… one tap finishes it. Used wherever a UPI ID is added.
import FilterChips from './ui/FilterChips'

const ENDINGS = ['ybl', 'okaxis', 'okhdfcbank', 'oksbi', 'okicici', 'paytm', 'upi', 'ibl', 'axl', 'apl', 'ptsbi', 'ptyes']

/** Pasted text often carries more than the ID: a payment link, "UPI ID: name@bank", spaces. */
export function cleanUpi(text: string) {
  const link = /[?&]pa=([^&\s]+)/i.exec(text)
  if (link) { try { return decodeURIComponent(link[1]) } catch { return link[1] } }
  return /[\w.-]{2,}@[a-z][a-z0-9]*/i.exec(text)?.[0] ?? text.replace(/\s/g, '')
}

export default function UpiEndings({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const [name, end] = value.split('@')
  const fits = end ? ENDINGS.filter(e => e.startsWith(end.toLowerCase())) : ENDINGS
  if (name.length < 2 || !fits.length || fits.includes(end?.toLowerCase())) return null
  return <FilterChips wrap still value="" options={fits.slice(0, 5).map(e => ({ id: e, label: `@${e}` }))} onChange={e => onPick(`${name}@${e}`)} />
}
