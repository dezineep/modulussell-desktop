// Photos are made small before they travel or are kept: quick to send, still sharp full-width on a BUY product page.
// (A phone shows a product photo about 1080 px wide.)
/** px of the short and the long side, at most */
const SHORT = 1200, LONG = 2400
const LIGHT = 400_000 // bytes
/** best first; the last one still looks clean */
const QUALITY = [0.86, 0.78, 0.7]

type Frame = { x: number; y: number; w: number; h: number }
const jpeg = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('no picture'))), 'image/jpeg', q))

/** Never enlarges. `frame`: only this part of the picture. */
export async function smallPhoto(from: HTMLImageElement | HTMLVideoElement, frame?: Frame) {
  const video = from instanceof HTMLVideoElement
  const f = frame ?? { x: 0, y: 0, w: video ? from.videoWidth : from.naturalWidth, h: video ? from.videoHeight : from.naturalHeight }
  const k = Math.min(1, SHORT / Math.min(f.w, f.h), LONG / Math.max(f.w, f.h))
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = Math.round(f.w * k); c.height = Math.round(f.h * k)
  g.imageSmoothingQuality = 'high'
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height) // a see-through PNG gets a white background, not black
  g.drawImage(from, f.x, f.y, f.w, f.h, 0, 0, c.width, c.height)
  let out = await jpeg(c, QUALITY[0])
  for (const q of QUALITY.slice(1)) if (out.size > LIGHT) out = await jpeg(c, q)
  return out
}

/** Opens a picture file; rejects when it is not one this browser can show. */
export async function openPhoto(file: Blob) {
  const img = new Image(), url = URL.createObjectURL(file)
  img.src = url
  try { await img.decode(); return img } finally { URL.revokeObjectURL(url) }
}
export const toDataUrl = (b: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader()
  r.onload = () => ok(r.result as string)
  r.onerror = () => no(r.error)
  r.readAsDataURL(b)
})
