// 20d · Reports · Profit (Figma 5385:124380): daily shop cost, break-even, a usual day, profit goal, rank. The profit itself is the card above (analytics.tsx).
import { useState, type ReactNode } from 'react'
import DottedLine from '../../components/ui/DottedLine'
import { useProfit } from '../home/data'
import { PROFIT_MONTH } from './data'
import { inr } from './ledger'

const NAVY = '#261f8e', AMBER = '#c98a00', GREEN = '#178554', GREY = '#a9a9a9'

const { goals: GOALS } = PROFIT_MONTH

const Box = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`row-in flex flex-col gap-[16px] rounded-[16px] border border-[#e4e4e4] bg-white p-[16px] ${className}`}>{children}</section>
)
const Head = ({ icon, title, right }: { icon: ReactNode; title: string; right?: ReactNode }) => (
  <div className="flex w-full items-center gap-[8px]">
    <span className="text-[#261f8e]">{icon}</span>
    <p className="flex-1 text-[14px] font-medium leading-[1.2] text-[#111]">{title}</p>
    {right}
  </div>
)
const Legend = ({ c, label, value, green }: { c: string; label: string; value: string; green?: boolean }) => (
  <div className="flex flex-col gap-[4px]">
    <p className="flex items-center gap-[4px] text-[12px] text-[#767676]"><span className="size-[6px] rounded-full" style={{ background: c }} />{label}</p>
    <p className={`text-[16px] font-medium leading-[1.2] ${green ? 'text-[#178554]' : 'text-[#111]'}`}>{value}</p>
  </div>
)
const Bar = ({ parts }: { parts: [number, string][] }) => (
  <div className="flex h-[8px] w-full gap-[4px]">
    {parts.map(([v, c], i) => <span key={i} className="h-full rounded-[8px]" style={{ flex: v, background: c }} />)}
  </div>
)
const Dash = () => <DottedLine />
const svg = (d: string) => <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>

export default function ProfitTab() {
  // the same figures as the Home card, worked out from the daily ledger
  const { monthDays: DAYS, shopCost: COST, shopCostPerDay: SHOP_DAY, breakEvenPerDay: MUST_SELL, margin: MARGIN, usualPerDay: USUAL, soldToday: TODAY, rankOutOf100: RANK } = useProfit()
  const USUAL_PROFIT = USUAL * MARGIN - SHOP_DAY
  const more = USUAL - MUST_SELL // usual sales over what covers the costs
  const [goal, setGoal] = useState(GOALS[0])
  const goalDay = (goal / DAYS + SHOP_DAY) / MARGIN
  return (
    <div className="grid w-full grid-cols-3 gap-[8px]">
      <Box>
        <Head icon={svg('M3 10l9-6 9 6v10H3zM9 20v-6h6v6')} title="Daily shop cost" right={<span className="text-[16px] font-medium text-[#111]">{inr(SHOP_DAY)} a day</span>} />
        <Bar parts={[[COST.Salary, NAVY], [COST['Rent & bills'], AMBER], [COST.Transport, GREEN], [COST.Other, GREY]]} />
        <div className="grid grid-cols-2 gap-[16px]">
          <Legend c={NAVY} label="Salary" value={inr(COST.Salary)} />
          <Legend c={AMBER} label="Rent & bills" value={inr(COST['Rent & bills'])} />
          <Legend c={GREEN} label="Transport" value={inr(COST.Transport)} />
          <Legend c={GREY} label="Other" value={inr(COST.Other)} />
        </div>
        <Dash />
        <p className="text-[12px] text-[#767676]">About {inr(SHOP_DAY * DAYS)} a month</p>
      </Box>

      <Box>
        <Head icon={svg('M12 3v4M12 17v4M3 12h4M17 12h4M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0')} title="To avoid loss" right={<span className="text-[16px] font-medium text-[#111]">Sell {inr(MUST_SELL)} a day</span>} />
        <div className="relative h-[8px] w-full rounded-[8px] bg-[#e4e4e4]">
          <span className="absolute inset-y-0 left-0 rounded-[8px] bg-[#178554]" style={{ width: `${(USUAL / Math.max(MUST_SELL, USUAL)) * 97}%` }} />
          <span className="absolute -top-[4px] h-[16px] w-[2px] bg-[#111]" style={{ left: `${(MUST_SELL / Math.max(MUST_SELL, USUAL)) * 97}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-[16px]">
          <Legend c={GREEN} label="Usual sale" value={inr(USUAL)} />
          <Legend c="#111" label="Must sell" value={inr(MUST_SELL)} />
        </div>
        <p className={`text-[12px] ${more >= 0 ? 'text-[#178554]' : 'text-[#e20013]'}`}>{more >= 0 ? `You usually sell ${inr(more)} more.` : `You usually sell ${inr(-more)} less.`}</p>
        <Dash />
        <div className="flex justify-between text-[12px]"><span className="text-[#2b2b2b]">Today</span><span className="text-[#111]">{inr(TODAY)} of {inr(MUST_SELL)}</span></div>
        <div className="h-[8px] w-full rounded-[8px] bg-[#e4e4e4]"><div className="h-full rounded-[8px] bg-[#178554]" style={{ width: `${Math.min(100, (TODAY / MUST_SELL) * 100)}%` }} /></div>
        <p className="text-[12px] text-[#767676]">{TODAY >= MUST_SELL ? 'Done for today. More sales now is profit.' : `${inr(MUST_SELL - TODAY)} more to cover today's cost.`}</p>
      </Box>

      <Box>
        <Head icon={svg('M12 7v5l3 2M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18')} title="A usual day" right={<span className="text-[16px] font-medium text-[#178554]">{Math.round((USUAL_PROFIT / USUAL) * 100)}% profit</span>} />
        <Bar parts={[[USUAL * (1 - MARGIN), GREY], [SHOP_DAY, AMBER], [Math.max(0, USUAL_PROFIT), GREEN]]} />
        <div className="grid grid-cols-2 gap-[16px]">
          <Legend c="transparent" label="Sales" value={inr(USUAL)} />
          <Legend c={GREY} label="Cost of items sold" value={inr(USUAL * (1 - MARGIN))} />
          <Legend c={AMBER} label="Shop cost" value={inr(SHOP_DAY)} />
          <Legend c={GREEN} label="Profit" value={inr(USUAL_PROFIT)} green />
        </div>
      </Box>

      <Box className="col-span-2">
        <Head icon={svg('M5 21V4h10l-1 4h6v8h-9l1-4H5')} title="My profit goal" right={<span className="text-[16px] font-medium text-[#178554]">Sell {inr(goalDay)} a day</span>} />
        <div className="flex flex-col gap-[8px]">
          <p className="text-[12px] text-[#767676]">Profit I want in a month</p>
          <div className="flex flex-wrap items-center gap-[8px]">
            <div className="flex items-center gap-[8px] rounded-[30px] border border-[#e4e4e4] bg-[rgba(38,31,142,0.06)] p-[4px]">
              <button type="button" aria-label="Lower goal" onClick={() => setGoal(g => Math.max(10000, g - 10000))} className="press flex size-[32px] items-center justify-center rounded-full bg-white text-[#261f8e]">{svg('M5 12h14')}</button>
              <span className="w-[136px] text-center text-[20px] font-medium text-[#261f8e]">{inr(goal)}</span>
              <button type="button" aria-label="Raise goal" onClick={() => setGoal(g => g + 10000)} className="press flex size-[32px] items-center justify-center rounded-full bg-white text-[#261f8e]">{svg('M12 5v14M5 12h14')}</button>
            </div>
            {GOALS.map(g => (
              <button key={g} type="button" onClick={() => setGoal(g)}
                className={`press rounded-[30px] border px-[16px] py-[8px] text-[14px] transition-colors ${goal === g ? 'border-[#261f8e] bg-[rgba(38,31,142,0.06)] text-[#261f8e]' : 'border-[#e4e4e4] text-[#2b2b2b] hover:border-[#c4c4c4]'}`}>{inr(g)}</button>
            ))}
          </div>
        </div>
        <Dash />
        <p className="text-[12px] text-[#767676]">{goalDay > USUAL ? `${inr(goalDay - USUAL)} more than a usual day. At your usual sales, a full month makes about ${inr(USUAL_PROFIT * DAYS)}.` : 'You already sell this much on a usual day.'}</p>
      </Box>

      <Box>
        <Head icon={svg('M4 20h16M7 16V9M12 16V5M17 16v-4')} title="Your rank in India" />
        <p className="text-[20px] font-medium leading-[1.2] text-[#111]">Better than {RANK} of 100 shops</p>
        <div className="flex h-[8px] w-full gap-[4px]">{Array.from({ length: 10 }, (_, i) => <span key={i} className="flex-1 rounded-[8px]" style={{ background: i < Math.floor(RANK / 10) ? NAVY : '#e4e4e4' }} />)}</div>
        <p className="text-[12px] text-[#2b2b2b]">{PROFIT_MONTH.rankNote}</p>
        <p className="text-[11px] text-[#8c8c8c]">This is an estimate. Updated {PROFIT_MONTH.rankUpdated}.</p>
      </Box>

      <section className="row-in col-span-3 flex flex-col gap-[8px] rounded-[16px] border border-[rgba(23,133,84,0.2)] bg-[rgba(23,133,84,0.08)] p-[16px]">
        <p className="flex items-center gap-[8px] text-[14px] font-medium text-[#178554]">{svg('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z')}<span>Your numbers are safe</span></p>
        <p className="text-[12px] leading-[1.4] text-[#2b2b2b]">Only you and your staff can see them. We never share them with anyone, not even the government. Your rank is worked out on your phone.</p>
      </section>
    </div>
  )
}
