// The real BUY app running in a phone, with this shop's products, name and colour: customers' whole journey, from
// browsing to a placed order, which comes to Orders. The app is packed into public/buy by scripts/buy-app.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { takeBuyOrder, type BuyOrder } from '../orders/buyOrders'
import { useBuyShop } from './buyShop'

export type StorePage = 'Store home' | 'Product page'
export const STORE_PAGES: readonly StorePage[] = ['Store home', 'Product page']
const nameOf = (page: StorePage) => (page === 'Product page' ? 'product' : 'home')

type BuyFrame = HTMLIFrameElement & {
  buyShop?: ReturnType<typeof useBuyShop>; buyColour?: string; buyPage?: string; buyOrdering?: boolean
  contentWindow: (Window & { buyApp?: { colour: (hex: string) => void; open: (page: string) => void; ordering: (on: boolean) => void } }) | null
}

/** a real phone's shape (412 × 892 inside), scaled to the space it is given */
const EDGE = 8, W = 412 + EDGE * 2, H = 892 + EDGE * 2

/** `start`: the page the phone opens on; a new `start` object opens that page again. `onPage` tells which of the two is
 *  showing, `onOrder` that an order came in. `demo`: a sample shop, for owners without a store; its orders go nowhere. */
export function StorePhone({ colour, start, onPage, onOrder, ordering = true, demo }: { colour: string; start: { page: StorePage }; onPage?: (p: StorePage) => void; onOrder?: (o: BuyOrder) => void; ordering?: boolean; demo?: boolean }) {
  const shop = useBuyShop(demo)
  const box = useRef<HTMLDivElement>(null), frame = useRef<BuyFrame>(null)
  const [scale, setScale] = useState(0)
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    const el = box.current!, fit = () => setScale(Math.min(el.offsetWidth / W, el.offsetHeight / H))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // read by the app when it starts
  useLayoutEffect(() => { Object.assign(frame.current!, { buyShop: shop, buyColour: colour, buyPage: nameOf(start.page), buyOrdering: ordering }) })
  const app = () => frame.current?.contentWindow?.buyApp
  useEffect(() => app()?.colour(colour), [colour])
  useEffect(() => app()?.ordering(ordering), [ordering])
  const opened = useRef(start)
  useEffect(() => { if (opened.current !== start) { opened.current = start; app()?.open(nameOf(start.page)) } }, [start])

  const tell = useRef({ onPage, onOrder })
  tell.current = { onPage, onOrder }
  useEffect(() => {
    const el = frame.current!, page = (e: Event) => { setReady(true); tell.current.onPage?.((e as CustomEvent<string>).detail === 'product' ? 'Product page' : 'Store home') }
    const order = (e: Event) => { const o = (e as CustomEvent<BuyOrder>).detail; if (!demo && takeBuyOrder(o)) tell.current.onOrder?.(o) }
    el.addEventListener('buypage', page)
    el.addEventListener('buyorder', order)
    return () => { el.removeEventListener('buypage', page); el.removeEventListener('buyorder', order) }
  }, [demo])

  return (
    <div ref={box} className="relative min-h-0 w-full flex-1">
      <div className="absolute left-1/2 top-0 origin-top-left overflow-hidden rounded-[56px] border-solid border-black bg-surface"
        style={{ width: W, height: H, borderWidth: EDGE, marginLeft: (-W * scale) / 2, transform: `scale(${scale})` }}>
        <iframe ref={frame} title={demo ? 'A sample BUY store' : 'Your BUY store on a phone'} src="/buy/index.html" className={`block size-full border-0 transition-opacity duration-300 ${ready ? '' : 'opacity-0'}`} />
      </div>
    </div>
  )
}

const STARTS = STORE_PAGES.map(page => ({ page }))

/** Store home and product page side by side. For the sample shop, the second phone shows where there is room. */
export function StorePhones({ className, ...phone }: { className: string; colour: string; onOrder?: (o: BuyOrder) => void; ordering?: boolean; demo?: boolean }) {
  return (
    <div className={`flex gap-[24px] rounded-[24px] bg-buy/5 p-[24px] ${className}`}>
      {STARTS.map((start, i) => (
        <div key={start.page} className={`aspect-[428/908] h-full flex-col ${phone.demo && i ? 'hidden [@media(min-aspect-ratio:17/10)]:flex' : 'flex'}`}><StorePhone {...phone} start={start} /></div>
      ))}
    </div>
  )
}
