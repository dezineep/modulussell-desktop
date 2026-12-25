// Crop screen for a photo picked from the gallery: the square is what gets sent.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import CropGrid from '../../components/ui/CropGrid'
import useCrop from '../../components/ui/useCrop'

export default function PhoneCrop({ file, onUse, onClose }: { file: File; onUse: (b: Blob) => void; onClose: () => void }) {
  const [src] = useState(() => URL.createObjectURL(file))
  useEffect(() => () => URL.revokeObjectURL(src), [src])
  const [size] = useState(() => Math.min(480, window.innerWidth, window.innerHeight - 250) - 32)
  const crop = useCrop(src, size, size), busy = useRef(false)
  const use = async () => {
    if (!crop.ready || busy.current) return
    busy.current = true
    onUse(await crop.cut())
  }
  return (
    <div role="dialog" aria-modal aria-label="Crop photo" className="fade-in absolute inset-0 z-20 flex flex-col gap-[16px] bg-surface px-[16px] pb-[max(16px,env(safe-area-inset-bottom))] pt-[calc(16px+env(safe-area-inset-top))]">
      <div className="flex items-center gap-[8px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h2 className="m-0 text-heading-h2 font-medium leading-[1.2] tracking-[-0.4px] text-ink">Crop photo</h2>
          <p className="m-0 text-body-small leading-[1.4] text-tertiary">Product photos are square</p>
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-[16px]">
        <div {...crop.bind} className="relative touch-none select-none overflow-hidden rounded-[16px] bg-neutral-60" style={{ width: size, height: size }}>
          {crop.ready && <img alt="" draggable={false} src={src} className="pointer-events-none absolute max-w-none" style={crop.style} />}
          <CropGrid />
        </div>
        <p className="m-0 text-center text-body-medium leading-[1.4] text-neutral-760">Drag to move, pinch to zoom</p>
      </div>
      <Button className="w-full" disabled={!crop.ready} onClick={() => void use()}>Send photo</Button>
    </div>
  )
}
