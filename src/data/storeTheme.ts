// The BUY store's colour: one picked colour becomes every shade the store needs. Same maths as the BUY web app
// (sell-payments-prototype/src/theme.js), so the preview matches what customers see.
export const BUY_RED = '#a52226'

type StoreTheme = {
  /** buttons, icons and picked items: deep enough for white text */
  main: string
  /** soft fills behind the header and chips */
  pale: string; tint: string
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const toRgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const toHex = (rgb: number[]) => '#' + rgb.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')

function toHsl(hex: string) {
  const [r, g, b] = toRgb(hex).map(v => v / 255)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l * 100]
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, (l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)) * 100, l * 100]
}
function hsl(h: number, s: number, l: number) {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100, a = S * Math.min(L, 1 - L)
  const f = (n: number) => { const k = (n + h / 30) % 12; return (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255 }
  return toHex([f(0), f(8), f(4)])
}
/** WCAG contrast of a colour against white */
function onWhite(hex: string) {
  const [r, g, b] = toRgb(hex).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}
/** very strong colours are calmed down, near-greys stay grey */
const calm = (s: number) => (s < 8 ? s : clamp(s, 30, 85))

export function storeTheme(hex: string): StoreTheme {
  if (hex === BUY_RED) return { main: BUY_RED, pale: '#f4c8c9', tint: '#f9e7e8' }
  const [h, s0, l0] = toHsl(hex)
  const s = calm(s0), soft = Math.min(s, 75)
  let l = clamp(l0, 22, 46)
  while (l > 18 && onWhite(hsl(h, s, l)) < 4.6) l -= 1
  return { main: hsl(h, s, l), pale: hsl(h, soft, 87), tint: hsl(h, soft, 94.5) }
}

/** ten shades, light to dark */
export function storeShades(hex: string) {
  const [h, s0] = toHsl(hex)
  const s = calm(s0)
  return [96, 92, 86, 76, 64, 52, 44, 37, 28, 20].map((l, i) => hsl(h, i < 4 ? Math.min(s, 75) : s, l))
}
/** white text is hard to read on this colour, so buttons use a deeper shade */
export const isTooLight = (hex: string) => onWhite(hex) < 4.5

const [, S, L] = toHsl(BUY_RED)
/** BUY Red and the 14 suggested colours (Figma 2241:7794) */
export const STORE_COLOURS: { name: string; hex: string }[] = [
  { name: 'BUY Red', hex: BUY_RED },
  { name: 'Tangerine', hex: hsl(18, S, L + 2) }, { name: 'Amber', hex: hsl(34, S, L + 2) }, { name: 'Olive', hex: hsl(62, S * 0.7, L - 2) },
  { name: 'Forest', hex: hsl(138, S * 0.75, L - 6) }, { name: 'Emerald', hex: hsl(158, S * 0.85, L - 6) }, { name: 'Teal', hex: hsl(184, S * 0.85, L - 6) },
  { name: 'Ocean', hex: hsl(204, S, L) }, { name: 'Royal', hex: hsl(224, S, L + 2) }, { name: 'Indigo', hex: hsl(248, S * 0.8, L + 4) },
  { name: 'Violet', hex: hsl(270, S * 0.8, L + 2) }, { name: 'Plum', hex: hsl(294, S * 0.7, L) }, { name: 'Magenta', hex: hsl(322, S, L) },
  { name: 'Rose', hex: hsl(342, S, L + 4) }, { name: 'Slate', hex: hsl(215, 22, L - 4) },
]
export const colourName = (hex: string) => STORE_COLOURS.find(c => c.hex === hex)?.name ?? 'Your own colour'

/** "#3FC1C9", "3fc1c9" or "#3fc" → "#3fc1c9"; undefined while it is not a colour yet */
export function cleanHex(text: string) {
  const t = text.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(t)) return `#${t}`
  if (/^[0-9a-f]{3}$/.test(t)) return `#${[...t].map(c => c + c).join('')}`
}

/** hue 0–360, saturation and brightness 0–1: what the colour picker drags */
export type Hsv = { h: number; s: number; v: number }
export function toHsv(hex: string): Hsv {
  const rgb = toRgb(hex), mx = Math.max(...rgb), mn = Math.min(...rgb)
  return { h: toHsl(hex)[0], s: mx ? (mx - mn) / mx : 0, v: mx / 255 }
}
export function fromHsv({ h, s, v }: Hsv) {
  const f = (n: number) => { const k = (n + h / 60) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255 }
  return toHex([f(5), f(3), f(1)])
}
