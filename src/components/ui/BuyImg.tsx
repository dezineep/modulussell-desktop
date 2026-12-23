// An icon file drawn in BUY red, shown in the store's own BUY colour.
import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { useBuyColour } from '../../data/storeColour'
import { BUY_RED } from '../../data/storeTheme'

const files = new Map<string, Promise<string>>()
const made = new Map<string, string>()

function useBuyIcon(src: string) {
  const colour = useBuyColour(), key = colour + src
  const [, redraw] = useState('')
  useEffect(() => {
    if (colour === BUY_RED || made.has(key)) return
    let on = true
    if (!files.has(src)) files.set(src, fetch(src).then(r => r.text()))
    files.get(src)!.then(svg => {
      made.set(key, `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/#a52226/gi, colour))}`)
      if (on) redraw(key)
    }).catch(() => files.delete(src)) // the red file stays
    return () => { on = false }
  }, [colour, key, src])
  return colour === BUY_RED ? src : made.get(key) ?? src
}

export default function BuyImg({ src, alt = '', ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  return <img alt={alt} {...rest} src={useBuyIcon(src)} />
}

/** The small BUY mark on switches and QR codes (17 × 14, or `scale` times that). */
export function BuyMark({ scale = 1 }: { scale?: number }) {
  const at = (left: number, top: number, width: number, height: number) => ({ left: left * scale, top: top * scale, width: width * scale, height: height * scale })
  return (
    <span aria-hidden data-buy-mark className="relative block" style={at(0, 0, 16.993, 13.997)}>
      <BuyImg className="absolute max-w-none" style={at(0, 0, 16.993, 13.997)} src="/figma/a29f0221-ac09-457c-a321-abe43472252f.svg" />
      <BuyImg className="absolute max-w-none" style={at(4, 2.77, 8.744, 7.76)} src="/figma/183dc3da-5ae7-4c45-ae35-6ab374f346f4.svg" />
      <BuyImg className="absolute max-w-none" style={at(9.94, 7.51, 2.428, 2.401)} src="/figma/7343a8ed-da9f-4c82-a50b-efc4cd7be8dc.svg" />
    </span>
  )
}
