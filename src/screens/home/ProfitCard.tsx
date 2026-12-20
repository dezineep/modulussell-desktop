// Home · Card "My profit this month" — Figma 3157:29510 (card under the earnings chart).
import { useNav } from '../../nav'
import { openReportsTab } from '../reports/openTab'
import { PROFIT, inr } from './data'

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-1 flex-col gap-[4px]">
    <p className="text-[13px] leading-[1.2] text-[#767676]">{label}</p>
    <p className="text-[18px] font-medium leading-[1.25] text-[#111]">{value}</p>
  </div>
)

export default function ProfitCard() {
  const { go } = useNav()
  const making = PROFIT.thisMonth > 0
  const goalPct = Math.min(100, Math.round((PROFIT.soldToday / Math.max(1, PROFIT.breakEvenPerDay)) * 100))
  return (
    <div className="flex w-full items-stretch gap-[24px] rounded-[16px] border border-[#e4e4e4] bg-white px-[24px] py-[16px]">
      <div className="flex w-[280px] shrink-0 flex-col gap-[8px]">
        <p className="text-[13px] leading-[1.2] text-[#767676]">My profit this month</p>
        <p className="text-[32px] font-semibold leading-[1.25] text-[#261f8e]">{inr(PROFIT.thisMonth)}</p>
        <span className="flex w-fit items-center gap-[4px] rounded-[50px] bg-[rgba(23,133,84,0.1)] px-[8px] py-[4px] text-[12px] font-medium leading-[1.2] text-[#178554]">
          <span className="size-[6px] rounded-full bg-[#178554]" />{making ? 'You are making profit' : 'Not in profit yet'}
        </span>
        <p className="text-[12px] leading-[1.2] text-[#767676]">profit so far · <span className="text-[#178554]">{PROFIT.vsLastMonthPct}% more than last month</span></p>
      </div>
      <div className="w-px shrink-0 bg-[#e4e4e4]" />
      <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
        <div className="flex gap-[16px]">
          <Stat label="Shop cost a day" value={inr(PROFIT.shopCostPerDay)} />
          <Stat label="Sell at least, a day" value={inr(PROFIT.breakEvenPerDay)} />
          <Stat label="You usually sell, a day" value={inr(PROFIT.usualPerDay)} />
        </div>
        <div className="flex items-center justify-between gap-[8px] text-[13px] leading-[1.2]">
          <span className="text-[#767676]">Today</span>
          <span className="font-medium text-[#111]">{inr(PROFIT.soldToday)} sold · goal {inr(PROFIT.breakEvenPerDay)}</span>
        </div>
        <div className="h-[6px] w-full overflow-hidden rounded-[99px] bg-[#ededf2]"><div className="h-full rounded-[99px] bg-[#178554]" style={{ width: `${goalPct}%` }} /></div>
        <p className="text-[12px] leading-[1.2] text-[#178554]">{goalPct >= 100 ? 'Goal reached. Every sale now adds to your profit.' : `${inr(PROFIT.breakEvenPerDay - PROFIT.soldToday)} more to cover today's costs`}</p>
      </div>
      <div className="w-px shrink-0 bg-[#e4e4e4]" />
      <div className="flex w-[210px] shrink-0 flex-col gap-[8px]">
        <p className="text-[13px] leading-[1.2] text-[#767676]">Your rank in India</p>
        <p className="text-[16px] font-medium leading-[1.25] text-[#111]">Better than {PROFIT.rankOutOf100} of 100 shops</p>
        <div className="flex gap-[4px]">
          {Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-[4px] flex-1 rounded-[9px] ${i < Math.floor(PROFIT.rankOutOf100 / 10) ? 'bg-[#261f8e]' : 'bg-[#ededf2]'}`} />)}
        </div>
        <div className="flex-1" />
        <button type="button" onClick={() => { openReportsTab('Profit'); go('reports') }} className="press flex w-fit items-center gap-[4px] text-[14px] font-medium leading-[1.25] text-[#261f8e] hover:underline">
          See profit details
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  )
}
