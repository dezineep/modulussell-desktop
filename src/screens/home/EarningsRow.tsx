// Home · Earnings graph + side column (Figma 3168:32090), 1132×421, gap 8.
import TabSwitcher from '../../components/ui/TabSwitcher'
import { ProductCell } from '../products/ProductViews'
import DottedLine from '../../components/ui/DottedLine'
import { CHANNELS, CHANNEL_PERIODS, TOP_PRODUCTS, inr, type ChannelPeriod } from './data'
import PeriodMenu from '../../components/ui/PeriodMenu'
import RangeSwitch from '../../components/ui/RangeSwitch'
import { Fragment, useState, type ReactNode } from 'react'
import EarningsChart, { useEarnings } from './EarningsChart'

const imgChevron = "/figma/c17b3c15-0961-443b-ba52-899c5c97957a.svg";
const imgGrowthIcon = "/figma/d7440bba-bab9-4abc-951b-db0278bfe139.svg";
const imgDotNavy = "/figma/e65e078d-560d-4f1b-a110-f22f8375e89d.svg";
const imgDotRed = "/figma/5936f25c-0dcf-4cc9-bd26-1aca223b47e8.svg";

const TABS = ['Profit', 'Sales', 'Expenses'] as const
const RANGES = ['Today', '1 Week', '1 Month'] as const

function Legend({ dot, label, pct, amount }: { dot: string; label: string; pct: string; amount: string }) {
  return (
    <div className="flex gap-[8px] items-center overflow-clip shrink-0 w-full">
      <img alt="" className="block shrink-0 size-[8px]" src={dot} />
      <p className="flex-[1_0_0] font-normal leading-[normal] min-w-px text-[#434343] text-[14px]">{label}</p>
      <p className="font-normal leading-[normal] shrink-0 text-[#8b8b8b] text-[12px] whitespace-nowrap">{pct}</p>
      <p className="font-medium leading-[normal] shrink-0 text-[14px] text-black whitespace-nowrap">{amount}</p>
    </div>
  )
}

const CardTitle = ({ children }: { children: ReactNode }) => (
  <p className="flex-[1_0_0] font-medium leading-[19.2px] min-w-px text-[#111] text-[16px]">{children}</p>
)

// the right column is as tall as the graph: Top selling takes the spare height, shared by its rows
export default function EarningsRow({ onProducts }: { onProducts: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Profit')
  const [range, setRange] = useState<(typeof RANGES)[number]>('Today')
  const [channelPeriod, setChannelPeriod] = useState<ChannelPeriod>('Today')
  const ch = CHANNELS[channelPeriod]
  const counterPct = Math.round((ch.counter / Math.max(1, ch.counter + ch.buy)) * 100)
  const earn = useEarnings(tab, range)
  const top = TOP_PRODUCTS.Today.items.slice(0, 3)
  return (
    <div className="flex gap-[8px] items-start h-[421px] w-full">
      <div className="bg-white border border-[#e4e4e4] border-solid flex flex-[1_0_0] flex-col gap-[18px] items-start min-w-px overflow-clip p-[20px] rounded-[15px] self-stretch">
        <div className="flex items-center justify-between overflow-clip shrink-0 w-full">
          <TabSwitcher tabs={TABS} value={tab} onChange={setTab} className="w-[372px]" />
          <RangeSwitch options={RANGES} value={range} onChange={setRange} className="w-[191px]" />
        </div>
        <div className="flex items-start justify-between overflow-clip shrink-0 w-full">
          <div className="flex flex-col gap-[4px] items-start shrink-0">
            <div className="flex items-center shrink-0 w-full">
              <p className="font-medium leading-[1.2] text-[#8c8c8c] text-[14px] text-center tracking-[-0.35px] whitespace-nowrap">{earn.meta.label}</p>
              <img alt="" className="block shrink-0 size-[18px]" src={imgChevron} />
            </div>
            <p className="font-semibold leading-none text-[#131313] text-[25px] tracking-[-1.25px] whitespace-nowrap">{earn.total.replace('₹', '₹ ')}</p>
          </div>
          <div className="flex flex-col gap-[8px] items-end justify-end shrink-0">
            <div className="flex gap-[4px] items-center shrink-0">
              <div className="h-[22px] overflow-clip relative shrink-0 w-[28px]">
                <div className="absolute bottom-[26.53%] left-[15.65%] right-[13.21%] top-1/4">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={imgGrowthIcon} />
                </div>
              </div>
              <p className="font-medium leading-none text-[#00a108] text-[20px] tracking-[-0.2px] whitespace-nowrap">{earn.meta.pct}</p>
            </div>
            <p className="font-normal leading-none text-[#8b8b8b] text-[12px] text-right tracking-[-0.12px] whitespace-nowrap">{earn.range.vs}</p>
          </div>
        </div>
        <EarningsChart e={earn} />
      </div>
      <div className="flex flex-col gap-[8px] items-start self-stretch overflow-clip shrink-0 w-[360px]">
        <button type="button" onClick={onProducts} aria-label="Top selling products: see all" className="bg-white border border-[#e4e4e4] flex flex-[1_0_0] flex-col gap-[16px] min-h-px overflow-clip p-[16px] rounded-[16px] text-left w-full hover:border-[#d1d1d1]">
          <div className="flex items-center shrink-0 w-full"><CardTitle>Top selling today</CardTitle><img alt="" className="block shrink-0 size-[18px]" src={imgChevron} /></div>
          <div className="flex flex-1 flex-col justify-between min-h-px w-full">
            {top.length === 0 && <p className="text-[#767676] text-[14px]">No sales yet today.</p>}
            {top.map((p, i) => (
              <Fragment key={p.name}>
                {i > 0 && <DottedLine />}
                <div className="flex gap-[8px] items-center w-full">
                  <div className="flex-1 min-w-px"><ProductCell img={p.img} name={p.name} sub={p.category} /></div>
                  <p className="font-medium shrink-0 text-[#111] text-[14px]">{p.sold.toLocaleString('en-IN')} <span className="font-normal text-[#767676] text-[12px]">sold</span></p>
                </div>
              </Fragment>
            ))}
          </div>
        </button>
        <div className="bg-white border border-[#e4e4e4] border-solid flex flex-col gap-[14px] items-start p-[16px] rounded-[15px] shrink-0 w-full">
          <div className="flex gap-[10px] items-center shrink-0 w-full">
            <CardTitle>Sales by channel</CardTitle>
            <PeriodMenu value={channelPeriod} options={CHANNEL_PERIODS} onChange={setChannelPeriod} />
          </div>
          <div className="flex gap-[3px] items-start overflow-clip shrink-0 w-full">
            <div className="bg-[#261f8e] h-[10px] rounded-[5px] shrink-0" style={{ width: `${counterPct}%` }} />
            <div className="bg-[#a52226] flex-[1_0_0] h-[10px] min-w-px rounded-[5px]" />
          </div>
          <Legend dot={imgDotNavy} label="Offline (Counter)" pct={`${counterPct}%`} amount={inr(ch.counter)} />
          <Legend dot={imgDotRed} label="Online (BUY)" pct={`${100 - counterPct}%`} amount={inr(ch.buy)} />
        </div>
      </div>
    </div>
  )
}
