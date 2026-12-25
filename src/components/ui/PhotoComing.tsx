// A photo from the phone on its way into the open screen: the phone-to-computer drawing and how much is here.
import { useEffect, useState } from 'react'
import { takePhotos, usePhonePhotos } from '../phonePhotos'
import PhotoArt from './PhotoArt'
import ProgressBar from './ProgressBar'
import Toast from './Toast'

export default function PhotoComing() {
  const { now, failed } = usePhonePhotos()
  const [hidden, setHidden] = useState(false)
  const coming = !!now
  useEffect(() => { if (!coming) setHidden(false) }, [coming])
  if (now && !hidden) return (
    <Toast className="z-[80]" autoDismissMs={null} onClose={() => setHidden(true)} art={<PhotoArt part={now.part} width={96} />}
      title={now.of > 1 ? `Photo ${now.n} of ${now.of} is coming` : 'Your photo is coming'}
      detail={<span className="block pt-[8px]"><ProgressBar tone="navy" label="Photos from your phone" part={(now.n - 1 + now.part) / now.of} /></span>} />
  )
  return failed && !now ? <Toast className="z-[80]" icon="/icons/info-circle.svg" title="Photo not added" detail="A photo did not arrive. Send it again from the phone." onClose={takePhotos} /> : null
}
