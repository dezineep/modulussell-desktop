// Product overview › photo: every photo of the product, one large with the rest below it. Main photos first, then the
// variants' own. A photo sent from the phone while this is open goes straight into the product.
import { useEffect, useRef, useState } from 'react'
import Button from '../../components/ui/Button'
import IconButton from '../../components/ui/IconButton'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import ProductPhoto from '../../components/ui/ProductPhoto'
import { usePhotoPick } from '../../components/ui/usePhotoPick'
import { ic } from './addproduct/variants/assets'
import { ProductImagesPopup } from './addproduct/variants/ProductImagesPopup'
import { mainPhotos, type Product } from './data'

/** `of`: the variant it belongs to, empty for a main photo */
type Shot = { src: string; of: string }

/** Main photos, then each variant photo once. One shared by several variants is named by what they have in common ("White"). */
export function shotsOf(p: Product): Shot[] {
  const main = mainPhotos(p), byPhoto = new Map<string, string[][]>()
  for (const v of p.variants ?? []) if (v.img && !main.includes(v.img)) byPhoto.set(v.img, [...(byPhoto.get(v.img) ?? []), v.attrs])
  return [
    ...main.map(src => ({ src, of: '' })),
    ...[...byPhoto].map(([src, sets]) => ({ src, of: sets[0].filter(a => sets.every(s => s.includes(a))).join(' · ') || 'Variants' })),
  ]
}

export default function ProductPhotosModal({ product: p, onSave, onClose }: {
  product: Product; onSave: (photos: string[]) => void; onClose: () => void
}) {
  const main = mainPhotos(p), shots = shotsOf(p)
  const [picked, setPicked] = useState(0)
  const [editing, setEditing] = useState(false)
  const at = Math.min(picked, Math.max(0, shots.length - 1)), shot = shots[at]
  const photos = usePhotoPick(urls => { onSave([...main, ...urls]); setPicked(main.length) }, { auto: true })
  const turn = (by: number) => setPicked((at + by + shots.length) % shots.length)

  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => { strip.current?.children[at]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }) }, [at])

  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelectorAll('[aria-modal]').length > 1) return
    const act = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), e: () => setEditing(true), a: photos.pick }[e.key.length === 1 ? e.key.toLowerCase() : e.key]
    if (!act || (!shots.length && e.key.startsWith('Arrow')) || (!main.length && e.key.toLowerCase() === 'e')) return
    e.preventDefault()
    act()
  }
  useEffect(() => {
    if (editing) return
    const on = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [editing])

  if (editing) return <ProductImagesPopup photos={main} variants={[]} onChangePhotos={onSave} onOpenVariantPhotos={() => {}} onClose={() => setEditing(false)} />
  return (
    <ModalShell width={520} heightClass="h-[756px]" gapClass="gap-[16px]" zClass="z-[60]" fits onClose={onClose}
      title="Photos" subtitle={p.name}
      footer={<PopupFooter hints={shots.length > 1 ? [{ k: ['←', '→'], label: 'Move' }] : []}
        actions={<>
          {main.length > 0 && <Button variant="secondary" keys="E" onClick={() => setEditing(true)}>Edit photos</Button>}
          <Button keys="A" onClick={photos.pick}>Add photos</Button>
        </>} />}>
      {photos.popup}
      <div className="flex min-h-0 flex-1 flex-col gap-[16px]">
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[20px] border border-[#e4e4e4] bg-white">
          {shot ? <img key={shot.src} alt="" src={shot.src} className="fade-in block size-full object-cover" />
            : <div className="flex flex-col items-center gap-[8px]">
                <img alt="" src={ic.image02} className="block size-[32px]" />
                <p className="text-[16px] font-medium leading-[1.2] text-[#2b2b2b]">No photos yet</p>
                <p className="text-[14px] leading-[1.2] text-[#757575]">Add one so it is easy to spot</p>
              </div>}
          {shots.length > 1 && <>
            <span className="absolute left-[16px] top-1/2 -translate-y-1/2 rounded-full bg-white"><IconButton label="Previous photo" icon={ic.arrowLeft} onClick={() => turn(-1)} /></span>
            <span className="absolute right-[16px] top-1/2 -translate-y-1/2 rounded-full bg-white"><IconButton label="Next photo" icon={ic.arrowRight} onClick={() => turn(1)} /></span>
            <span className="absolute bottom-[16px] rounded-[30px] bg-[rgba(0,0,0,0.6)] px-[16px] py-[8px] text-[12px] font-medium leading-[1.2] text-white">{at + 1} of {shots.length}</span>
          </>}
        </div>
        {shot && (
          <div ref={strip} className="slim-scrollbar flex shrink-0 gap-[8px] overflow-x-auto pb-[8px]">
            {shots.map((s, i) => (
              <button key={s.src + i} type="button" onClick={() => setPicked(i)} aria-label={`Photo ${i + 1}`} aria-current={i === at || undefined} className="press flex w-[72px] shrink-0 flex-col items-center gap-[4px]">
                <ProductPhoto src={s.src} className={`size-[72px] rounded-[16px] border-2 transition-colors ${i === at ? 'border-[#261f8e]' : 'border-[#e4e4e4]'}`} />
                <span className={`w-full truncate text-center text-[12px] leading-[1.2] ${i === at ? 'font-medium text-[#261f8e]' : 'text-[#757575]'}`}>{s.of || (i ? 'Main' : 'Thumbnail')}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  )
}
