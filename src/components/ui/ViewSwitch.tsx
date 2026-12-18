// List / Grid switch (Products, New bill): white box #e4e4e4 r14 p4; the lavender pill slides, icons cross-fade.
import { SlidingPill, useSlidingPill } from './SlidingPill'

export type ViewMode = 'list' | 'grid'
const ICONS = {
  list: { off: '/figma/213eeecb-b70b-4b04-92cc-bc409611cb7c.svg', on: '/figma/821cfccf-efc1-44fd-9551-0eee6c4409fa.svg' },
  grid: { off: '/figma/3bbeb205-1b98-4d9f-afe3-231d8447b3b6.svg', on: '/figma/f6fc85cf-a553-4403-9a9d-2e1d5d5bed1e.svg' },
}

/** `memory` keeps the pill sliding when the switch remounts on change (Products). */
/** `height`: match neighbouring controls (Products toolbar uses 51 to line up with the search box). */
export default function ViewSwitch({ view, onChange, memory, height }: { view: ViewMode; onChange: (v: ViewMode) => void; memory?: string; height?: number }) {
  const { track, box, animate } = useSlidingPill(view, memory)
  return (
    <div ref={track} style={height ? { height } : undefined} className={`relative bg-white border border-[#e4e4e4] flex gap-[4px] overflow-clip p-[4px] shrink-0 ${height ? 'items-stretch rounded-[20px]' : 'items-center rounded-[14px]'}`}>
      <SlidingPill box={box} animate={animate} className={`bg-[rgba(33,27,126,0.06)] ${height ? 'rounded-[16px]' : 'rounded-[10px]'}`} />
      {(['list', 'grid'] as const).map(v => {
        const on = v === view
        return (
          <button key={v} type="button" data-pill={v} aria-pressed={on} onClick={() => onChange(v)}
            className={`relative flex gap-[4px] items-center px-[12px] shrink-0 ${height ? 'rounded-[16px]' : 'py-[8px] rounded-[10px]'}`}>
            <span className="relative block size-[16px]">
              <img alt="" className={`absolute inset-0 block size-[16px] transition-opacity duration-200 ${on ? 'opacity-0' : ''}`} src={ICONS[v].off} />
              <img alt="" className={`absolute inset-0 block size-[16px] transition-opacity duration-200 ${on ? '' : 'opacity-0'}`} src={ICONS[v].on} />
            </span>
            <span className={`font-medium leading-[14px] text-[12px] whitespace-nowrap transition-colors duration-200 ${on ? 'text-[#261f8e]' : 'text-[#8a8989]'}`}>{v === 'list' ? 'List' : 'Grid'}</span>
          </button>
        )
      })}
    </div>
  )
}
