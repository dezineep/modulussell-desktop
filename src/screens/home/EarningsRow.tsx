// Home · Today's money and, beside it, the top sellers and where sales came from, or how customers paid (Figma 01l, 01k).
import { ProductCell } from '../products/ProductViews'
import DottedLine from '../../components/ui/DottedLine'
import { CHANNEL_PERIODS, QUIET_PERIODS, inr, useDay, useSalesSplit, useTopProducts, type ChannelPeriod, type Part } from './data'
import { qtyLabel } from '../reports/ledger'
import Rolling from '../../components/ui/Rolling'
import PeriodMenu from '../../components/ui/PeriodMenu'
import { Fragment, useState, type ReactNode } from 'react'
import MoneyCard from './MoneyCard'

const imgChevron = "/figma/c17b3c15-0961-443b-ba52-899c5c97957a.svg";

function Legend({ color, label, pct, amount }: { color: string; label: string; pct: string; amount: string }) {
  return (
    <div className="flex gap-[8px] items-center overflow-clip shrink-0 w-full">
      <span className="shrink-0 size-[8px] rounded-full" style={{ background: color }} />
      <p className="flex-[1_0_0] font-normal leading-[normal] min-w-px text-label text-body-medium">{label}</p>
      <p className="font-normal leading-[normal] shrink-0 text-placeholder text-body-small whitespace-nowrap">{pct}</p>
      <p className="font-medium leading-[normal] shrink-0 text-body-medium text-ink whitespace-nowrap"><Rolling>{amount}</Rolling></p>
    </div>
  )
}

const CardTitle = ({ children }: { children: ReactNode }) => (
  <p className="flex-[1_0_0] font-medium leading-[19.2px] min-w-px text-primary text-body-large">{children}</p>
)

/** whole percents that add up to 100: the biggest part takes what rounding leaves over */
function percents(parts: Part[]) {
  if (!parts.length) return []
  const all = parts.reduce((a, x) => a + x.amount, 0) || 1, out = parts.map(x => Math.round((x.amount / all) * 100))
  const big = parts.reduce((b, x, i) => (x.amount > parts[b].amount ? i : b), 0)
  if (parts[big].amount) out[big] += 100 - out.reduce((a, b) => a + b, 0)
  return out
}

// the right column is as tall as the graph: Top selling takes the spare height, shared by its rows
export default function EarningsRow({ onProducts }: { onProducts: () => void }) {
  const { quiet } = useDay(), day = quiet ? 'Yesterday' : 'Today'
  const [picked, setChannelPeriod] = useState<ChannelPeriod | null>(null)
  const periods = quiet ? QUIET_PERIODS : CHANNEL_PERIODS, channelPeriod = periods.find(x => x === picked) ?? day
  const split = useSalesSplit(channelPeriod), pcts = percents(split.parts)
  const top = useTopProducts(day).items.slice(0, 3)
  return (
    <div className="flex gap-[8px] items-start h-[421px] w-full">
      <MoneyCard />
      <div className="flex flex-col gap-[8px] items-start self-stretch overflow-clip shrink-0 w-[360px]">
        <button type="button" onClick={onProducts} aria-label="Top selling products: see all" className="bg-surface border border-default flex flex-[1_0_0] flex-col gap-[16px] min-h-px overflow-clip p-[16px] rounded-[16px] text-left w-full hover:border-neutral-300">
          <div className="flex items-center shrink-0 w-full"><CardTitle>{quiet ? 'Top selling yesterday' : 'Top selling today'}</CardTitle><img alt="" className="block shrink-0 size-[18px]" src={imgChevron} /></div>
          <div className="flex flex-1 flex-col justify-between min-h-px w-full">
            {top.length === 0 && <p className="text-tertiary text-body-medium">Add products to your bills and your best sellers show here</p>}
            {top.map((p, i) => (
              <Fragment key={p.id}>
                {i > 0 && <DottedLine />}
                <div className="flex gap-[8px] items-center w-full">
                  <div className="flex-1 min-w-px"><ProductCell img={p.img} name={p.name} sub={p.category} /></div>
                  <p className="font-medium shrink-0 text-primary text-body-medium">{qtyLabel(p.qty, p.unit)} <span className="font-normal text-tertiary text-body-small">sold</span></p>
                </div>
              </Fragment>
            ))}
          </div>
        </button>
        <div className="bg-surface border border-default border-solid flex flex-col gap-[14px] items-start p-[16px] rounded-[15px] shrink-0 w-full">
          <div className="flex gap-[10px] items-center shrink-0 w-full">
            <CardTitle>{split.title}</CardTitle>
            <PeriodMenu value={channelPeriod} options={periods} onChange={setChannelPeriod} />
          </div>
          {!split.parts.length ? <p className="text-tertiary text-body-medium">{split.empty}</p> : <>
          <div className="flex gap-[3px] items-start overflow-clip shrink-0 w-full">
            {split.parts.map(x => <div key={x.label} className="h-[10px] min-w-[4px] rounded-[5px]" style={{ flex: x.amount, background: x.color }} />)}
          </div>
          {split.parts.map((x, i) => <Legend key={x.label} color={x.color} label={x.label} pct={`${pcts[i]}%`} amount={inr(x.amount)} />)}
          </>}
        </div>
      </div>
    </div>
  )
}
