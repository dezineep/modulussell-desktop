// Every photo upload goes through this crop pop-up first: square for products and logos, wide for banners.
// Drag to move the photo, slider (or scroll) to zoom; output is a small JPEG data URL (data/photo.ts).
import { useRef, useState } from 'react'
import { toDataUrl } from '../../data/photo'
import { FrameBox, StagePortal } from '../../nav'
import { useTopKeys } from '../topKeys'
import Overlay from './Overlay'
import Button from './Button'
import CloseButton from './CloseButton'
import CropGrid from './CropGrid'
import PopupFooter from './PopupFooter'
import useCrop from './useCrop'

const BOX = 464 // crop window width = card 512 − 2×24 padding, so it fills the card

export type CropOpts = { aspect?: number; note?: string }

function CropPopup({ src, index, total, aspect = 1, note = 'Product photos are square', onCrop, onCancel }: { src: string; index: number; total: number; onCrop: (url: string) => void; onCancel: () => void } & CropOpts) {
  const crop = useCrop(src, BOX, BOX / aspect), busy = useRef(false)
  const save = async () => {
    if (!crop.ready || busy.current) return
    busy.current = true
    onCrop(await toDataUrl(await crop.cut()))
  }

  useTopKeys(true, e => {
    if (e.key === 'Enter') void save()
    else if (e.key === 'Escape') onCancel() // the crop only, not the pop-up underneath
    else return false
    return true
  })

  return (
    <div className="absolute bg-surface flex flex-col gap-[24px] p-[24px] rounded-[28px] pop-in" style={{ left: 464, top: 120, width: 512 }}>
      <div className="flex gap-[8px] items-center w-full">
        <div className="flex flex-1 flex-col gap-[4px] min-w-0 leading-[1.1] whitespace-nowrap">
          <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Crop photo</p>
          <p className="font-normal text-tertiary text-body-small tracking-[-0.24px]">{note} · drag to move{total > 1 ? ` · photo ${index + 1} of ${total}` : ''}</p>
        </div>
        <CloseButton onClick={onCancel} />
      </div>
      <div className="flex flex-col gap-[16px] items-center w-full">
        <div {...crop.bind}
          className="relative overflow-hidden rounded-[16px] bg-neutral-60 cursor-grab active:cursor-grabbing touch-none select-none" style={{ width: BOX, height: BOX / aspect }}>
          {crop.ready && <img alt="" draggable={false} src={src} className="absolute max-w-none pointer-events-none" style={crop.style} />}
          <CropGrid />
        </div>
        <label className="flex items-center gap-[16px] w-full">
          <span className="text-body-medium text-secondary">Zoom</span>
          <input type="range" min={1} max={crop.max} step={0.01} value={crop.zoom} onChange={e => crop.setZoom(Number(e.target.value))} className="flex-1 accent-brand" />
        </label>
      </div>
      <PopupFooter hints={[{ k: 'Esc', label: 'Cancel' }]} actions={<>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button onClick={save} disabled={!crop.ready} keys="Enter">{index + 1 < total ? 'Crop & next' : 'Use photo'}</Button>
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
