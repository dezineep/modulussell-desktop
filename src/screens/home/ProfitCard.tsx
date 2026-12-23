// Home · "Left after costs this month" (Figma 3157:29510): the month's profit and today's goal. Costs, usual day and rank live in Reports, Profit.
import { useNav } from '../../nav'
import { openReportsTab } from '../reports/openTab'
import { inr, useProfit } from './data'

const imgChevronNavy = "/figma/6bdbee54-4242-462e-bf7a-0348cfc5234e.svg";

export default function ProfitCard() {
  const { go } = useNav()
  const p = useProfit()
  const making = p.thisMonth > 0
  const left = p.breakEvenPerDay - p.soldToday
  const goalPct = Math.min(100, Math.round((p.soldToday / Math.max(1, p.breakEvenPerDay)) * 100))
  return (
    <div className="flex w-full items-center gap-[32px] rounded-[16px] border border-[#e4e4e4] bg-white p-[16px]">
      <div className="flex shrink-0 flex-col gap-[4px]">
        <p className="text-[14px] font-medium leading-[1.2] text-[#5a5a5a]">Left after costs this month</p>
        <p className="flex items-baseline gap-[8px]">
          <span className="text-[24px] font-semibold leading-[1.2] text-[#111]">{inr(p.thisMonth)}</span>
          <span className={`text-[12px] leading-[1.2] ${making ? 'text-[#178554]' : 'text-[#767676]'}`}>{making ? 'Profit so far' : 'Not in profit yet'}</span>
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <div className="flex items-center justify-between gap-[8px] text-[14px] leading-[1.2]">
          <span className="text-[#5a5a5a]">{left <= 0 ? 'Today’s costs are covered' : `Sell ${inr(left)} more to cover today’s costs`}</span>
          <span className="text-[#767676]">{inr(p.soldToday)} of {inr(p.breakEvenPerDay)}</span>
        </div>
        <div className="h-[8px] w-full overflow-hidden rounded-[8px] bg-[#ededf2]"><div className="h-full rounded-[8px] bg-[#178554]" style={{ width: `${goalPct}%` }} /></div>
      </div>
      <button type="button" onClick={() => { openReportsTab('Profit'); go('reports') }} className="press flex shrink-0 items-center text-[14px] font-medium leading-[1.2] text-[#261f8e] hover:underline">
        See details<img alt="" className="block size-[18px]" src={imgChevronNavy} />
      </button>
    </div>
  )
}
