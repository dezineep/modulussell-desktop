// Add photos, only while a phone is connected (Figma V4a "Product Images", made for the desktop): from this computer, or from the phone.
import { useState } from 'react'
import { StagePortal } from '../../nav'
import { dropPhoto, usePhonePhotos } from '../phonePhotos'
import Button from './Button'
import { Keys } from './Kbd'
import ModalShell from './ModalShell'
import PhotoArt from './PhotoArt'
import ProgressBar from './ProgressBar'

const CARD = 'press flex flex-1 basis-0 flex-col items-center justify-center gap-[8px] rounded-[16px] border border-default bg-surface p-[16px] hover:border-brand'

export default function PhotoSheet({ single, note, onComputer, onUse, onClose }: { single?: boolean; note: string; onComputer: () => void; onUse: () => void; onClose: () => void }) {
  const { photos, now, failed } = usePhonePhotos()
  const [phone, setPhone] = useState(photos.length > 0 || !!now)
  const n = photos.length, onPhone = phone || n > 0 || !!now
  const use = () => { if (n && !now) onUse() }
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return false
    if (e.key === '1') onComputer()
    else if (e.key === '2' && !onPhone) setPhone(true)
    else if (e.key === 'Enter' && onPhone) use()
    else return false
    return true
  }
  return (
    <StagePortal>
      <ModalShell title="Add photos" zClass="z-[200]" width={480} heightClass="h-[424px]" fits onTop={onKey} onClose={onClose}
        subtitle={!onPhone ? 'From this computer or your phone' : now ? (now.of > 1 ? `Photo ${now.n} of ${now.of} is coming` : 'Your photo is coming') : n ? (n === 1 ? '1 photo from your phone' : `${n} photos from your phone`) : 'Waiting for your phone'}
        footer={onPhone && (
          <div className="flex w-full gap-[8px]">
            <Button variant="secondary" fill keys="1" onClick={onComputer}>From computer</Button>
            <Button fill keys="Enter" disabled={!n || !!now} onClick={use}>{single || n < 2 ? 'Use photo' : `Use ${n} photos`}</Button>
          </div>
        )}>
        {!onPhone ? (
          <div className="flex flex-1 flex-col gap-[16px]">
            <div className="flex flex-1 gap-[8px]">
              <button type="button" autoFocus onClick={onComputer} className={CARD}>
                <img alt="" src="/figma/ap-var-image02.svg" className="block size-[32px]" />
                <span className="text-center text-body-medium font-medium leading-[1.4] text-default">Upload from computer</span>
                <Keys k="1" />
              </button>
              <button type="button" onClick={() => setPhone(true)} className={CARD}>
                <span aria-hidden className="block size-[32px] bg-brand [mask:url(/figma/apbuy-photo-camera.svg)_center/contain_no-repeat]" />
                <span className="text-center text-body-medium font-medium leading-[1.4] text-default">Take photo from phone</span>
                <Keys k="2" />
              </button>
            </div>
            <p className="text-body-small leading-[1.4] text-tertiary">{note}</p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-[16px]">
            {(now || !n) && (
              <div role="status" className={`flex w-full flex-col items-center justify-center gap-[16px] rounded-[16px] bg-brand-subtle p-[16px] text-center ${n ? 'shrink-0' : 'flex-1'}`}>
                <PhotoArt part={now?.part} width={n ? 120 : 200} />
                {now ? <ProgressBar tone="navy" label="Photos from your phone" part={(now.n - 1 + now.part) / now.of} /> : (
                  <div className="flex flex-col gap-[4px]">
                    <p className="text-body-medium font-medium leading-[1.4] text-default">On your phone, tap Photo</p>
                    <p className="text-body-small leading-[1.4] text-tertiary">Take a photo or choose from the gallery. It comes here by itself.</p>
                  </div>
                )}
              </div>
            )}
            {failed && !now && <p role="alert" className="text-body-small font-medium leading-[1.4] text-danger">A photo did not arrive. Send it again from the phone.</p>}
            {n > 0 && (
              <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-4 gap-[8px] overflow-y-auto slim-scrollbar edge-bar">
                {photos.map(p => (
                  <div key={p.id} className="add-in relative aspect-square overflow-clip rounded-[12px] border border-default">
                    <img alt="Photo from your phone" src={p.url} className="block size-full object-cover" />
                    <button type="button" aria-label="Remove photo" onClick={() => dropPhoto(p.id)} className="press absolute right-[4px] top-[4px] flex size-[28px] items-center justify-center rounded-full bg-surface">
                      <img alt="" src="/icons/trash.svg" className="block size-[16px]" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </ModalShell>
    </StagePortal>
  )
}
