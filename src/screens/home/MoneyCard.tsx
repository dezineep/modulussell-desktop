// Home · Today's money (Figma 01l): sales, profit or expenses, how it changed, and its graph.
// It never opens on ₹0 (01j, 01k): yesterday's line to beat, how much more to sell, or the week when the shop is shut. Before the first bill, StartGuide takes its place.
import { useState } from 'react'
import { useNav } from '../../nav'
import { openReportsTab } from '../reports/openTab'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { ExpensesArt, ReportsArt } from '../../components/ui/EmptyArt'
import RangeSwitch from '../../components/ui/RangeSwitch'
import Rolling from '../../components/ui/Rolling'
import TabSwitcher from '../../components/ui/TabSwitcher'
import EarningsChart from './EarningsChart'
import { MONEY, MONEY_RANGES, inr, useDay, useMoney, useProfit, type Money, type MoneyRange } from './data'

const imgChevron = "/figma/c17b3c15-0961-443b-ba52-899c5c97957a.svg";
const imgGrowthIcon = "/figma/d7440bba-bab9-4abc-951b-db0278bfe139.svg";

const LABEL: Record<MoneyRange, Record<Money, string>> = {
  Today: { Sales: 'Today’s sales', Profit: 'Today’s profit', Expenses: 'Today’s expenses' },
  '1 Week': { Sales: 'Sales in the last 7 days', Profit: 'Profit in the last 7 days', Expenses: 'Expenses in the last 7 days' },
  '1 Month': { Sales: 'Sales in the last 30 days', Profit: 'Profit in the last 30 days', Expenses: 'Expenses in the last 30 days' },
}
/** no bills yet today: yesterday's figures, as something to beat */
const BEAT: Record<Money, string> = { Sales: 'Beat yesterday’s sales', Profit: 'Beat yesterday’s profit', Expenses: 'Yesterday’s expenses' }
/** in place of ₹0 */
const NONE: Record<Money, Record<MoneyRange | 'Yesterday', string>> = {
  Sales: { Today: 'No sales today', Yesterday: 'No sales yesterday', '1 Week': 'No sales in the last 7 days', '1 Month': 'No sales in the last 30 days' },
  Profit: { Today: 'No profit today', Yesterday: 'No profit yesterday', '1 Week': 'No profit in the last 7 days', '1 Month': 'No profit in the last 30 days' },
  Expenses: { Today: 'No expenses today', Yesterday: 'No expenses yesterday', '1 Week': 'No expenses in the last 7 days', '1 Month': 'No expenses in the last 30 days' },
}
const VS: Record<MoneyRange, string> = { Today: 'from yesterday', '1 Week': 'from the week before', '1 Month': 'from the 30 days before' }
const CARD = 'flex min-w-px flex-[1_0_0] flex-col gap-[16px] self-stretch overflow-clip rounded-[16px] border border-default bg-surface p-[16px]'

/** ↗ 30.3% in green, ↘ in red */
const Growth = ({ pct, vs }: { pct: number; vs: string }) => (
  <div className="flex shrink-0 flex-col items-end gap-[4px] whitespace-nowrap leading-[1.2]">
    <span className={`flex items-center gap-[4px] text-heading-h3 font-medium ${pct < 0 ? 'text-danger' : 'text-success-560'}`}>
      <span className={`relative h-[22px] w-[28px] shrink-0 ${pct < 0 ? '-scale-y-100 hue-rotate-[235deg] saturate-[2]' : ''}`}>
        <img alt="" className="absolute bottom-[26.53%] left-[15.65%] top-1/4 block h-[48.5%] w-[71%] max-w-none" src={imgGrowthIcon} />
      </span>
      {Math.abs(pct).toFixed(1)}%
    </span>
    <span className="text-body-small text-tertiary">{vs}</span>
  </div>
)

export default function MoneyCard() {
  const { go, addExpense } = useNav()
  const day = useDay(), p = useProfit()
  const [tab, setTab] = useState<Money>('Sales')
  const [picked, setPicked] = useState<MoneyRange | null>(null)
  const range = picked ?? (day.shut ? '1 Week' : 'Today')
  const quiet = day.quiet && range === 'Today'
  const money = useMoney(range, day.quiet)
  // sold today, but the day's costs are not covered: the same goal as the Profit this month card
  const toSell = range === 'Today' && !quiet && money.profit <= 0 ? Math.max(0, p.breakEvenPerDay - p.soldToday) : 0
  const goal = toSell && tab === 'Profit' ? p.breakEvenPerDay : undefined
  const { total, change } = money[tab]
  const none = total === '₹0' && !goal
  return (
    <div className={CARD}>
      <div className="flex w-full shrink-0 items-center justify-between gap-[16px] tall:flex-col tall:items-stretch">
        <TabSwitcher tabs={MONEY} value={tab} onChange={setTab} className="w-[372px] tall:!w-full" />
        <RangeSwitch options={MONEY_RANGES} value={range} onChange={setPicked} className="min-w-[191px]" />
      </div>
      {none ? (
        <EmptyState inCard art={tab === 'Expenses' ? <ExpensesArt /> : <ReportsArt />} title={quiet && range === 'Today' ? NONE[tab].Yesterday : NONE[tab][range]}
          text={tab === 'Expenses' ? 'Add rent, salary or even a tea bill, and Sell shows the profit that is really yours.' : 'Make a bill and it shows here right away.'}>
          {tab === 'Expenses' ? <Button size="md" keys="Alt E" onClick={() => addExpense()}>Add expense</Button> : <Button size="md" keys="N" onClick={() => go('newbill')}>New Order (Bill)</Button>}
        </EmptyState>
      ) : <>
      <div className="flex w-full shrink-0 items-start justify-between gap-[16px]">
        {/* Reports opens on the same tab and dates, so it shows this same figure */}
        <button type="button" onClick={() => { openReportsTab(tab, money.dates); go('reports') }} title={`See ${tab.toLowerCase()} report`}
          className="press group flex min-w-0 flex-col items-start gap-[4px] whitespace-nowrap leading-[1.2]">
          <span className="flex items-center text-body-medium font-medium text-tertiary transition-colors group-hover:text-brand">
            {goal ? 'Sell this much more to start profit' : quiet ? BEAT[tab] : LABEL[range][tab]}
            <img alt="" className="block size-[18px] shrink-0 transition-transform group-hover:translate-x-[4px]" src={imgChevron} />
          </span>
          <span className="text-heading-h1 font-semibold text-primary"><Rolling>{goal ? inr(toSell) : total}</Rolling></span>
        </button>
        {!goal && change != null && <Growth pct={change} vs={VS[range]} />}
      </div>
      <EarningsChart of={goal ? 'Sales' : tab} range={range} quiet={day.quiet} goal={goal} />
      </>}
    </div>
  )
}
