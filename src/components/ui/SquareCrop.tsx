// Every photo upload goes through this crop pop-up first: square for products and logos, wide for banners.
// Drag to move the photo, slider (or scroll) to zoom; output is an 800px-wide JPEG data URL.
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Overlay from './Overlay'
import Button from './Button'
import CloseButton from './CloseButton'
import PopupFooter from './PopupFooter'

const BOX = 464 // crop window width = card 512 − 2×24 padding, so it fills the card
const OUT = 800 // exported width, px

export type CropOpts = { aspect?: number; note?: string }

function CropPopup({ src, index, total, aspect = 1, note = 'Product photos are square', onCrop, onCancel }: { src: string; index: number; total: number; onCrop: (url: string) => void; onCancel: () => void } & CropOpts) {
  const BH = BOX / aspect
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 }) // top-left of the photo inside the window
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = src
  }, [src])

  // photo scaled to cover the window at zoom 1
  const base = img ? Math.max(BOX / img.naturalWidth, BH / img.naturalHeight) : 1
  const w = img ? img.naturalWidth * base * zoom : BOX
  const h = img ? img.naturalHeight * base * zoom : BH
  const clamp = (p: { x: number; y: number }) => ({ x: Math.min(0, Math.max(BOX - w, p.x)), y: Math.min(0, Math.max(BH - h, p.y)) })
  // keep the photo centred when it loads, and inside the window when zoom changes
  useEffect(() => { if (img) setPos({ x: (BOX - w) / 2, y: (BH - h) / 2 }) }, [img]) // eslint-disable-line react-hooks/exhaustive-deps
  const setZoomAround = (z: number) => {
    const nz = Math.min(3, Math.max(1, z))
    const k = nz / zoom
    setZoom(nz)
    setPos(p => {
      const nw = w * k, nh = h * k
      const x = BOX / 2 - (BOX / 2 - p.x) * k, y = BH / 2 - (BH / 2 - p.y) * k
      return { x: Math.min(0, Math.max(BOX - nw, x)), y: Math.min(0, Math.max(BH - nh, y)) }
    })
  }

  const down = (e: RPointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y } }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    // the stage may be scaled; convert screen px to frame px
    const s = (e.currentTarget as HTMLElement).getBoundingClientRect().width / BOX
    setPos(clamp({ x: d.px + (e.clientX - d.x) / s, y: d.py + (e.clientY - d.y) / s }))
  }

  const save = () => {
    if (!img) return
    const c = document.createElement('canvas')
    c.width = OUT
    c.height = Math.round(OUT / aspect)
    const r = OUT / BOX
    c.getContext('2d')!.drawImage(img, pos.x * r, pos.y * r, w * r, h * r)
    onCrop(c.toDataURL('image/jpeg', 0.9))
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); save() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  })

  return (
    <div className="absolute bg-white flex flex-col gap-[24px] p-[24px] rounded-[28px] pop-in" style={{ left: 464, top: 120, width: 512 }}>
      <div className="flex gap-[16px] items-center w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1] whitespace-nowrap">
          <p className="font-medium text-[20px] text-black tracking-[-0.4px]">Crop photo</p>
          <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{note} · drag to move{total > 1 ? ` · photo ${index + 1} of ${total}` : ''}</p>
        </div>
        <CloseButton onClick={onCancel} />
      </div>
      <div className="flex flex-col gap-[16px] items-center w-full">
        <div onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)}
          onWheel={e => setZoomAround(zoom - e.deltaY / 500)}
          className="relative overflow-hidden rounded-[16px] bg-[#f4f4f6] cursor-grab active:cursor-grabbing touch-none select-none" style={{ width: BOX, height: BH }}>
          {img && <img alt="" draggable={false} src={src} className="absolute max-w-none pointer-events-none" style={{ left: pos.x, top: pos.y, width: w, height: h }} />}
          {/* thirds grid + square frame */}
          <div className="pointer-events-none absolute inset-0 rounded-[16px] border-2 border-white shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]" />
          <div className="pointer-events-none absolute inset-y-0 left-1/3 right-1/3 border-x border-white/60" />
          <div className="pointer-events-none absolute inset-x-0 top-1/3 bottom-1/3 border-y border-white/60" />
        </div>
        <label className="flex items-center gap-[16px] w-full">
          <span className="text-[14px] text-[#646464]">Zoom</span>
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={e => setZoomAround(Number(e.target.value))} className="flex-1 accent-[#261f8e]" />
        </label>
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }]} actions={<>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button onClick={save} disabled={!img} keys="Enter">{index + 1 < total ? 'Crop & next' : 'Use photo'}</Button>
      </>} />
    </div>
  )
}

type Job = { srcs: string[]; i: number; out: string[]; done: (urls: string[]) => void; opts?: CropOpts }

/** `[popup, crop]`: render `popup`, call `crop(files, urls => …)`; each file is cropped square in turn. Cancel keeps the ones already cropped. */
export function useSquareCrop() {
  const [job, setJob] = useState<Job | null>(null)
  const crop = (files: File[] | FileList | null | undefined, done: (urls: string[]) => void, opts?: CropOpts) => {
    const list = Array.from(files ?? []).filter(f => f.type.startsWith('image/'))
    if (list.length) setJob({ srcs: list.map(f => URL.createObjectURL(f)), i: 0, out: [], done, opts })
  }
  const finish = (j: Job, out: string[]) => { setJob(null); if (out.length) j.done(out) }
  // Esc cancels the crop only, not the pop-up underneath
  useEffect(() => {
    if (!job) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); finish(job, job.out) } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  })
  const popup = job && (
    <StagePortal>
      <div className="absolute inset-0 z-[200]">
        <Overlay />
        <FrameBox>
          <CropPopup key={job.i} src={job.srcs[job.i]} index={job.i} total={job.srcs.length} {...job.opts} onCancel={() => finish(job, job.out)}
            onCrop={url => {
              const out = [...job.out, url]
              if (job.i + 1 < job.srcs.length) setJob({ ...job, i: job.i + 1, out })
              else finish(job, out)
            }} />
        </FrameBox>
      </div>
    </StagePortal>
  )
  return [popup, crop] as const
}
