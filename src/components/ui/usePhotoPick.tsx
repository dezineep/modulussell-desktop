// Every "add a photo" in Sell. No phone connected: the computer's file picker opens straight away. Phone connected: a sheet
// asks first, computer or phone. Each photo is then cropped to shape; a phone photo that already has it goes straight in.
import { useRef, useState } from 'react'
import { toDataUrl } from '../../data/photo'
import { takePhotos, useTakePhotos } from '../phonePhotos'
import { usePhoneStatus } from '../PhoneLink'
import PhotoComing from './PhotoComing'
import PhotoSheet from './PhotoSheet'
import { useSquareCrop, type CropOpts } from './SquareCrop'

type Opts = CropOpts & {
  /** one photo only */
  single?: boolean
  /** photos sent from the phone go straight in, without the sheet */
  auto?: boolean
}

/** `popup`: render it. `busy`: it asks something, not only a photo on its way. `pick()`: ask for photos. `browse()`: the computer's file picker, without asking. `add(files)`: dropped or already picked files. */
/** `direct`: sent from the phone without anyone asking for a photo here (`auto`) */
export function usePhotoPick(done: (urls: string[], direct?: boolean) => void, { single, auto = false, ...crop }: Opts = {}) {
  const phone = usePhoneStatus() === 'on'
  const [sheet, setSheet] = useState(false)
  const [cropper, cut] = useSquareCrop()
  const live = useRef(done)
  live.current = done
  const add = (files: Iterable<File> | null | undefined, direct = false) => cut([...(files ?? [])].slice(0, single ? 1 : undefined), urls => live.current(urls, direct), crop)

  const input = useRef<HTMLInputElement>() // kept, so the browser doesn't drop it while its window is open
  const browse = (one = single) => {
    const i = input.current = document.createElement('input')
    i.type = 'file'
    i.accept = 'image/png,image/jpeg,image/webp'
    i.multiple = !one
    i.onchange = () => { setSheet(false); add(i.files) }
    i.click()
  }
  const use = async () => {
    const all = takePhotos().slice(single ? -1 : 0)
    setSheet(false)
    const ready = (crop.aspect ?? 1) === 1 ? all.filter(p => p.square) : []
    if (ready.length) live.current(await Promise.all(ready.map(p => toDataUrl(p.file))), !sheet)
    add(all.filter(p => !ready.includes(p)).map(p => p.file), !sheet)
  }
  useTakePhotos(auto || sheet, () => { if (!sheet) void use() }) // the sheet shows them first
  const close = () => { takePhotos(); setSheet(false) }
  const popup = cropper || (sheet && (
    <PhotoSheet single={single} onComputer={() => browse()} onUse={() => void use()} onClose={close}
      note={crop.note ?? (single ? 'This photo shows for this item in Sell and on BUY.' : 'The first photo shows in your product list and on BUY. Others show as a slideshow.')} />
  )) || (auto && <PhotoComing />) || null
  return { popup, pick: () => (phone ? setSheet(true) : browse()), browse, add, busy: !!cropper || sheet }
}
