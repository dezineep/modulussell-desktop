// Switches the phone page between scanning and photos: Sell's own mobile tab bar (Figma 6092:56762).
import { SlidingPill, useSlidingPill } from '../../components/ui/SlidingPill'

export type Mode = 'scan' | 'photo'
const TABS: { id: Mode; label: string; icon: string }[] = [
  { id: 'scan', label: 'Scan', icon: '/figma/ap-barcode.svg' }, { id: 'photo', label: 'Photo', icon: '/figma/apbuy-photo-camera.svg' },
]

export default function ModeTabs({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  const { track, box, animate } = useSlidingPill(value)
  return (
    <div role="tablist" className="flex rounded-[50px] border border-black bg-white p-[8px] drop-shadow-[2px_3px_0_black]">
      <div ref={track} className="relative flex gap-[4px]">
        <SlidingPill box={box} animate={animate} className="rounded-[50px] bg-[rgba(38,31,142,0.1)]" />
        {TABS.map(t => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === value} data-pill={t.id} onClick={() => onChange(t.id)}
            className={`relative flex w-[72px] flex-col items-center gap-[4px] rounded-[50px] p-[8px] transition-colors duration-200 ${t.id === value ? 'text-[#261f8e]' : 'text-[#5f5f5f]'}`}>
            <span aria-hidden className="size-[24px] bg-current" style={{ mask: `url(${t.icon}) center/contain no-repeat` }} />
            <span className="text-[10px] font-medium leading-[1.2]">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
