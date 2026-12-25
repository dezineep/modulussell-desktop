// The crop window: drag to move the photo, pinch, scroll or slide to zoom. Shared by the computer's pop-up (SquareCrop)
// and the phone's full screen (screens/scan/PhoneCrop).
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { smallPhoto } from '../../data/photo'

type Point = { x: number; y: number }
const MAX = 3
const between = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** `bw` × `bh`: size of the window in px. */
export default function useCrop(src: string, bw: number, bh: number) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [view, setView] = useState({ zoom: 1, x: 0.5, y: 0.5 }) // the point of the photo (0 to 1) in the middle of the window
  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = src
    return () => { i.onload = null }
  }, [src])

  const iw = img?.naturalWidth ?? bw, ih = img?.naturalHeight ?? bh
  const base = Math.max(bw / iw, bh / ih) // covers the window at zoom 1
  const settle = (v: typeof view) => {
    const zoom = between(v.zoom, 1, MAX), mx = bw / (iw * base * zoom) / 2, my = bh / (ih * base * zoom) / 2
    return { zoom, x: between(v.x, mx, 1 - mx), y: between(v.y, my, 1 - my) }
  }
  const { zoom, x, y } = settle(view)
  const w = iw * base * zoom, h = ih * base * zoom
  const setZoom = (z: number) => setView(v => settle({ ...settle(v), zoom: z }))

  const fingers = useRef(new Map<number, Point>())
  const spread = () => { const [a, b] = [...fingers.current.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const up = (e: RPointerEvent) => { fingers.current.delete(e.pointerId) }
  const bind = {
    onPointerDown: (e: RPointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) },
    onPointerMove: (e: RPointerEvent) => {
      const f = fingers.current, was = f.get(e.pointerId)
      if (!was) return
      const s = e.currentTarget.getBoundingClientRect().width / bw // the desktop screen may be scaled
      const n = f.size, dx = (e.clientX - was.x) / s / n, dy = (e.clientY - was.y) / s / n, before = spread()
      f.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const k = before ? spread() / before : 1
      setView(v => { const c = settle(v); return settle({ zoom: c.zoom * k, x: c.x - dx / (iw * base * c.zoom), y: c.y - dy / (ih * base * c.zoom) }) })
    },
    onPointerUp: up,
    onPointerCancel: up,
    onWheel: (e: React.WheelEvent) => setZoom(zoom - e.deltaY / 500),
  }
  return {
    ready: !!img, zoom, setZoom, max: MAX, bind,
    /** where the photo sits in the window */
    style: { left: bw / 2 - x * w, top: bh / 2 - y * h, width: w, height: h },
    /** what is in the window, as a small photo */
    cut: () => smallPhoto(img!, { x: x * iw - bw / (base * zoom) / 2, y: y * ih - bh / (base * zoom) / 2, w: bw / (base * zoom), h: bh / (base * zoom) }),
  }
}
