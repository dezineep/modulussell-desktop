// 3g Product images (x400 y203 w640): drop zone, main photos (hover ← ★ →, trash), variant photos card.
import { useEffect, useRef, useState } from 'react'
import { ic, pic } from './assets'
import { PopBtn, VarPopup } from './bits'
import type { DraftVariant } from '../addProductState'
import { useSquareCrop } from '../../../../components/ui/SquareCrop'
import { Keys } from '../../../../components/ui/Kbd'

const badge = 'absolute left-[6px] flex items-center rounded-[31px] bg-white px-[8px] py-[4px] shadow-[2px_3px_0_0_rgba(0,0,0,0.04)]'
const Inline = ({ src }: { src: string }) => <img alt="" src={src} className="inline-block size-[12px] align-[-2px] opacity-70" />

export function ProductImagesPopup({ photos, variants, onChangePhotos, onOpenVariantPhotos, onClose }: {
  photos: string[]; variants: DraftVariant[]; onChangePhotos: (next: string[]) => void; onOpenVariantPhotos: () => void; onClose: () => void
}) {
  const list = photos
  const withPhoto = variants.filter(v => v.img).length
  const varPhotos = withPhoto
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; onChangePhotos(n)
  }
  const cover = (i: number) => onChangePhotos([list[i], ...list.filter((_, k) => k !== i)])
  // drop zone opens the file picker; picked photos are added to Main photos
  const fileRef = useRef<HTMLInputElement>(null)
  const add = () => fileRef.current?.click()
  const [cropEl, cropSquare] = useSquareCrop()
  const onFiles = (files: FileList | null) => cropSquare(files, urls => onChangePhotos([...list, ...urls]))
  const thumbs = variants.filter(v => v.img).slice(0, 3)
  const [confirmAll, setConfirmAll] = useState(false)
  // Enter = Done; with no photos yet Enter browses files instead (Ctrl Shift U skips this pop-up when it can: Windows
  // browsers block the file picker on Alt keys, Enter is allowed). Nothing while delete-all is open.
  const doneRef = useRef(onClose); doneRef.current = confirmAll ? () => {} : list.length ? onClose : add
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); doneRef.current() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <VarPopup width={640} title="Product images" subtitle={`${list.length} main · ${varPhotos} variant photos`} onClose={onClose}
      left={list.length > 0 && (
        <button type="button" onClick={() => setConfirmAll(true)} className="press flex items-center gap-[8px] rounded-[30px] px-[16px] py-[8px] text-[14px] font-medium text-[#a52226] hover:bg-[rgba(165,34,38,0.06)]">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19.5 5.5 18.9 15.2c-.2 2.5-.2 3.8-.9 4.7-.3.4-.7.8-1.2 1-1 .6-2.3.6-4.8.6s-3.8 0-4.8-.6c-.5-.3-.9-.6-1.2-1-.7-.9-.7-2.2-.9-4.7L4.5 5.5M3 5.5h18M16.1 5.5l-.7-1.4c-.5-.9-.7-1.4-1.1-1.7-.1-.1-.2-.1-.3-.2-.5-.2-1-.2-2-.2s-1.6 0-2 .2c-.1.1-.2.1-.3.2-.4.3-.6.8-1.1 1.7l-.7 1.4M9.5 16.5v-6M14.5 16.5v-6" /></svg>
          Delete all photos
        </button>
      )}
      actions={close => <PopBtn onClick={close} keys={list.length ? 'Enter' : undefined}>Done</PopBtn>}>
      {confirmAll && (
        <VarPopup width={440} title="Delete all photos?" subtitle={`${list.length} main ${list.length === 1 ? 'photo' : 'photos'}`} onClose={() => setConfirmAll(false)} submit={{ run: close => { onChangePhotos([]); close() } }}
          actions={close => <>
            <PopBtn variant="secondary" keys="Esc" onClick={close}>Cancel</PopBtn>
            <PopBtn variant="danger" keys="Enter" onClick={() => { onChangePhotos([]); close() }}>Delete all</PopBtn>
          </>}>
          <p className="w-full text-[14px] leading-[1.4] text-[#424242]">All main photos of this product will be removed. Variant photos stay.</p>
        </VarPopup>
      )}
      <div className="flex w-full flex-col gap-[8px]">
        {cropEl}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" multiple hidden
          onChange={e => { onFiles(e.target.files); e.target.value = '' }} />
        <button type="button" autoFocus={!list.length} onClick={add} className="press flex w-full flex-col items-center gap-[8px] rounded-[15px] border border-dashed border-[#bfbddb] bg-[#fafaff] px-[24px] py-[24px] hover:border-[#261f8e]">
          <img alt="" src={ic.image02} className="block size-[28px]" />
          <p className="flex items-center gap-[8px] text-[14px] font-medium leading-[normal] text-[#2b2b2b]"><span>Drop photos here or <span className="font-semibold text-[#261f8e] underline">browse files</span></span>{!list.length && <Keys k={['Enter']} />}</p>
          <p className="text-[12px] leading-[normal] text-[#737373]">JPG or PNG · up to 5 MB each · first photo is the thumbnail</p>
        </button>

        {list.length > 0 && <>
        <p className="text-[12px] font-medium leading-[normal] text-[#2b2b2b]">Main photos</p>
        <div className="flex w-full flex-wrap gap-[8px]">
          {list.map((src, i) => (
            <div key={src + i} className="add-in group relative size-[121px] shrink-0 overflow-clip rounded-[15px]">
              <img alt="" src={src} className="block size-full object-cover" />
              {i === 0 && <span className={`${badge} top-[6px] text-[10px] font-medium leading-[normal] text-[#261f8e]`}>Thumbnail</span>}
              <div className="absolute inset-0 hidden items-center justify-center gap-[8px] bg-[rgba(0,0,0,0.35)] group-hover:flex">
                {[{ s: ic.arrowLeft, f: () => move(i, -1), l: 'Move left' }, { s: ic.star, f: () => cover(i), l: 'Make cover' }, { s: ic.arrowRight, f: () => move(i, 1), l: 'Move right' }].map(b => (
                  <button key={b.l} type="button" aria-label={b.l} onClick={b.f} className="press flex size-[28px] items-center justify-center rounded-full bg-white">
                    <img alt="" src={b.s} className="block size-[16px]" />
                  </button>
                ))}
              </div>
              <button type="button" aria-label="Remove photo" onClick={() => onChangePhotos(list.filter((_, k) => k !== i))} className={`${badge} press top-[87px] p-[4px]`}>
                <img alt="" src={ic.photoTrash} className="block size-[20px]" />
              </button>
            </div>
          ))}
        </div>
        <p className="px-[8px] py-[4px] text-[12px] leading-[normal] text-[#757575]">
          Hover a photo · use <Inline src={ic.arrowLeft} /> <Inline src={ic.arrowRight} /> to reorder, <Inline src={ic.star} /> to make it the cover
        </p>
        </>}

        {variants.length > 0 && (
          <div className="flex w-full flex-col gap-[8px] pt-[8px]">
            <p className="text-[12px] font-medium leading-[normal] text-[#2b2b2b]">Variant photos</p>
            <button type="button" onClick={onOpenVariantPhotos} className="press flex w-full flex-col gap-[12px] rounded-[20px] border border-[#e4e4e4] px-[16px] py-[16px] text-left hover:border-[#261f8e]">
              <div className="flex w-full items-center gap-[12px]">
                <div className="flex shrink-0 pr-[14px]">
                  {(thumbs.length ? thumbs.map(t => t.img!) : [pic.cookerBlack]).map((s, k) => (
                    <img key={k} alt="" src={s} className="mr-[-14px] block size-[40px] rounded-[10px] border-2 border-white object-cover" />
                  ))}
                </div>
                <div className="flex min-w-px flex-1 flex-col gap-[4px]">
                  <p className="text-[16px] font-medium leading-[normal] text-[#2b2b2b]">Photos for each variant</p>
                  <p className="text-[12px] leading-[normal] text-[#8a8989]">{variants.length} variants</p>
                </div>
                <img alt="" src={ic.chevron24} className="block size-[24px] shrink-0" />
              </div>
              <div className="h-[6px] w-full overflow-clip rounded-[3px] bg-[#ededf2]">
                <div className="h-full rounded-[3px] bg-[#01ae0f] transition-[width] duration-300" style={{ width: `${(withPhoto / variants.length) * 100}%` }} />
              </div>
              <div className="flex w-full justify-between text-[12px] leading-[normal]">
                <p className="font-medium text-[#2b2b2b]">{withPhoto} of {variants.length} variants have a photo</p>
                <p className="text-[#8a8989]">{variants.length - withPhoto} use main photo</p>
              </div>
            </button>
          </div>
        )}
      </div>
    </VarPopup>
  )
}
