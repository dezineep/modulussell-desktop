// Home · "Profit this month" (Figma 3157:29510): the month's profit and today's goal (navy while filling, green once covered). Costs, usual day and rank live in Reports, Profit.
import { useNav } from '../../nav'
import Button from '../../components/ui/Button'
import { openReportsTab } from '../reports/openTab'
import { inr, useDay, useProfit } from './data'
import { Go } from './NeedsYou'

export default function ProfitCard() {
  const { go, addExpense } = useNav()
  const p = useProfit(), { quiet } = useDay()
  const left = p.breakEvenPerDay - p.soldToday
  const goalPct = Math.min(100, Math.round((p.soldToday / Math.max(1, p.breakEvenPerDay)) * 100))
  return (
    <div className="flex w-full items-center gap-[32px] rounded-[16px] border border-default bg-surface p-[16px]">
      <div className="flex shrink-0 flex-col gap-[4px]">
        <p className="text-body-medium font-medium leading-[1.2] text-neutral-710">{p.thisMonth < 0 ? 'Loss' : 'Profit'} this month</p>
        <p className="flex items-baseline gap-[8px]">
          <span className="text-heading-h1 font-semibold leading-[1.2] text-primary">{inr(Math.abs(p.thisMonth))}</span>
          <span className="text-body-small leading-[1.2] text-tertiary">{p.shopCostPerDay ? 'after stock, rent and salary' : 'after stock'}</span>
        </p>
      </div>
      {!p.shopCostPerDay ? <p className="min-w-0 flex-1 text-body-medium leading-[1.2] text-neutral-710">Add your rent and salary to see your real profit</p> : <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
        <div className="flex items-center justify-between gap-[8px] text-body-medium leading-[1.2]">
          <span className="text-neutral-710">{left <= 0 ? 'Today’s costs are covered' : quiet ? `Sell ${inr(left)} today to cover the day’s costs` : `Sell ${inr(left)} more to cover today’s costs`}</span>
          <span className="shrink-0 text-tertiary">{quiet ? 'No bills yet today' : <>Sold {inr(p.soldToday)} · needed {inr(p.breakEvenPerDay)}</>}</span>
        </div>
        <div className="h-[8px] w-full overflow-hidden rounded-[8px] bg-neutral-120"><div className={`h-full rounded-[8px] ${left <= 0 ? 'bg-success-670' : 'bg-brand'}`} style={{ width: `${goalPct}%` }} /></div>
      </div>}
      {p.shopCostPerDay ? <button type="button" onClick={() => { openReportsTab('Profit'); go('reports') }} className="press shrink-0 hover:underline">
        <Go>See details</Go>
      </button> : <Button size="md" variant="secondary" keys="Alt E" onClick={() => addExpense()}>Add expense</Button>}
    </div>
  )
}
