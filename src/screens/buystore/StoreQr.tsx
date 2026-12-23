// The BUY store's own QR: opens the store link, in the store's colour, with the BUY mark in the middle.
import Qr from '../../components/ui/Qr'
import { BuyMark } from '../../components/ui/BuyImg'
import { useBuyColour } from '../../data/storeColour'

export default function StoreQr({ link, size }: { link: string; size: number }) {
  return (
    <div data-store-qr className="relative shrink-0" style={{ width: size, height: size }}>
      <Qr data={`https://${link}`} size={size} label="Your BUY Store QR code" colour={useBuyColour()} strong />
      <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[8px] bg-white p-[4px]"><BuyMark scale={1.8} /></span>
    </div>
  )
}

/** Saves the QR on the page as a large picture for printing. */
export function saveStoreQr(name: string) {
  const box = document.querySelector<HTMLElement>('[data-store-qr]')!, svg = box.querySelector('svg')!, side = 1024
  const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side }), g = canvas.getContext('2d')!
  const [x, , n] = svg.getAttribute('viewBox')!.split(' ').map(Number), path = svg.querySelector('path')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, side, side)
  g.setTransform(side / n, 0, 0, side / n, (-x * side) / n, (-x * side) / n)
  g.fillStyle = path.getAttribute('fill')!; g.fill(new Path2D(path.getAttribute('d')!))
  g.resetTransform()
  const page = box.getBoundingClientRect(), k = side / page.width
  const on = (el: Element) => { const b = el.getBoundingClientRect(); return [(b.left - page.left) * k, (b.top - page.top) * k, b.width * k, b.height * k] as const }
  g.fillStyle = '#fff'; g.fillRect(...on(box.querySelector('[data-buy-mark]')!.parentElement!))
  box.querySelectorAll('img').forEach(i => g.drawImage(i, ...on(i)))
  Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `${name} QR.png` }).click()
}
