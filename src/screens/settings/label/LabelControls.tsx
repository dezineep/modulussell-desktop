// The bar under the label: width, height, side and reset of the detail that is picked.
// Always the same height, so the label never jumps when something is picked.
import Button from '../../../components/ui/Button'
import Stepper from '../../../components/ui/Stepper'
import TabSwitcher from '../../../components/ui/TabSwitcher'
import { DETAIL, NO_WIDTH, SIDES, itemStart, type LabelItemKey } from './labelData'
import { resize, widen, withItem, type LabelDraft } from './useLabelDraft'

const SIDE_NAME = { left: 'Left', center: 'Middle', right: 'Right' }

export default function LabelControls({ draft: { design: d, change }, selected, onReset }: { draft: LabelDraft; selected: LabelItemKey | null; onReset: () => void }) {
  const it = d.items.find(i => i.id === selected && i.visible)
  if (!it) return (
    <div className={`${BAR} items-center justify-center`}>
      <p className="text-center text-body-medium leading-[1.4] text-tertiary">Click anything on the label to change its size or place</p>
    </div>
  )
  const { id } = it, start = itemStart(d, id)
  const moved = [it.x && `${Math.abs(it.x)} mm ${it.x < 0 ? 'left' : 'right'}`, it.y && `${Math.abs(it.y)} mm ${it.y < 0 ? 'up' : 'down'}`].filter(Boolean).join(', ')
  const thin = id === 'barcode' && it.widthPct < 60
  const same = (Object.keys(start) as (keyof typeof start)[]).every(k => it[k] === start[k])

  return (
    <div data-panel={id} className={BAR}>
      <div className="flex items-center gap-[8px]">
        <img alt="" src={`/figma/${DETAIL[id].icon}.svg`} className="size-[22px] shrink-0" />
        <div className="flex min-w-0 flex-1 items-baseline gap-[8px]">
          <p className="shrink-0 text-body-large font-medium leading-[1.2] text-black">{DETAIL[id].title}</p>
          <p className={`min-w-0 flex-1 truncate text-body-small leading-[1.2] ${thin ? 'text-warning-770' : 'text-tertiary'}`}>{thin ? 'Too thin, may not scan' : moved ? `Moved ${moved}` : 'In its place'}</p>
        </div>
        <Button variant="secondary" keys="0" disabled={same} onClick={onReset} aria-label={`Reset ${DETAIL[id].title}`}>Reset</Button>
      </div>
      <div className="flex items-center gap-[8px]">
        {!NO_WIDTH.includes(id) && (
          <Stepper name="Width" value={`${it.widthPct}%`} onMinus={() => change(x => widen(x, id, -5), `${id}-width`)} onPlus={() => change(x => widen(x, id, 5), `${id}-width`)} />
        )}
        <Stepper name={id === 'barcode' ? 'Height' : 'Size'} value={`${it.sizePct}%`} onMinus={() => change(x => resize(x, id, -5), `${id}-size`)} onPlus={() => change(x => resize(x, id, 5), `${id}-size`)} />
        <TabSwitcher tabs={SIDES} value={it.align} onChange={v => change(x => withItem(x, id, { align: v }))} className="ml-auto w-[148px]"
          label={a => <img alt={SIDE_NAME[a]} title={SIDE_NAME[a]} src={`/figma/hg-text-align-${a}.svg`} className="size-[18px]" />} />
      </div>
    </div>
  )
}

const BAR = 'flex h-[132px] w-full shrink-0 flex-col justify-between rounded-[12px] border border-default p-[16px]'
