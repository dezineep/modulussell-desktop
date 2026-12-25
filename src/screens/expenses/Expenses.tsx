// 19 · Expenses (Figma 3163:32001): total + range switch + 7-point trend + growth, Add expense; Recent expenses table
// (Orders table kit, no checkboxes) with category chips and footer; "Where the money went" donut card (Reports kit).
// Add expense / a row → AddExpense pop-up (19a picker → 19b–19m forms). Keys: N add, ↑ ↓ move, ↵ open.
import PoCreated from './PoCreated'
import { lazy, Suspense, useMemo, useState } from 'react'
import { useTableKeys } from '../../components/ui/useTableKeys'
import { Stage, useAddIntent, useNav } from '../../nav'
import Kbd from '../../components/ui/Kbd'
import { openReportsTab } from '../reports/openTab'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { ExpensesArt } from '../../components/ui/EmptyArt'
import RangeSwitch from '../../components/ui/RangeSwitch'
import Toast from '../../components/ui/Toast'
import { AmountCell, FiltersRow, NoRows, OrdersTable, TwoLine, type Column } from '../orders/OrdersViews'
import TableFooter, { type Hint } from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { ICON } from '../orders/assets'
import { Card, Donut, LegendItem, MiniStats, Rule, type Dot } from '../reports/cards'
import { EXPENSE_CATS, THIS_MONTH, TODAY, changePct, dayExpenses, lastDays, totalsFor, useLedger } from '../reports/ledger'
import Rolling, { useTween } from '../../components/ui/Rolling'
import { curve } from '../home/EarningsChart'
import { addExpense, expenseDay, expenses } from './store'
import {
  FILTERS, FILTER_CAT, ICON_BY_CAT, IMG, RANGES, catByKey, inr, type Expense, type Filter, type Range,
} from './data'
import type { Draft, Prefill } from './AddExpense'

const AddExpense = lazy(() => import('./AddExpense'))

const Lead = ({ icon }: { icon: string }) => (
  <span className="bg-brand-soft flex items-center justify-center rounded-[999px] shrink-0 size-[40px]">
    <img alt="" className="block size-[18px]" src={icon} />
  </span>
)

const Text = ({ children, tone = 'text-ink' }: { children: string; tone?: string }) =>
  <p className={`font-normal leading-[normal] text-body-medium whitespace-nowrap overflow-hidden text-ellipsis ${tone}`}>{children}</p>

/** Figma cells: Expense fill · Category 120 · Paid via 100 · Date 90 · Amount 90 (+ chevron 18). */
const COLS: Column<Expense>[] = [
  { head: 'Expense', width: 'minmax(0,1fr)', cell: e => (
    <div className="flex flex-1 gap-[12px] items-center min-w-0">
      <Lead icon={e.icon} />
      {e.sub ? <TwoLine main={e.name} sub={e.sub} /> : <Text>{e.name}</Text>}
    </div>
  ) },
  { head: 'Category', width: '120px', cell: e => <Text tone="text-label">{catByKey(e.cat).short}</Text> },
  { skip: 'tablet', head: 'Paid via', width: '100px', cell: e => <Text tone={e.via === 'Unpaid' ? 'text-danger-500' : 'text-ink'}>{e.via}</Text> },
  { head: 'Date', width: '104px', cell: e => <Text tone="text-placeholder">{e.date}</Text> },
  { head: 'Amount', width: '90px', end: true, cell: e => <AmountCell>{inr(e.amount)}</AmountCell> },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kEnter }], label: 'Open' },
  { keys: [{ text: 'N' }], label: 'Add expense' },
]

const DAYS: Record<Range, number> = { Today: 1, '1 Week': 7, '1 Month': 30 }
const VS: Record<Range, string> = { Today: 'from yesterday', '1 Week': 'from the week before', '1 Month': 'from the 30 days before' }

function Summary() {
  useLedger()
  // opens on the shortest period with something in it
  const [range, setRange] = useState<Range>(() => RANGES.find(r => totalsFor(lastDays(DAYS[r])).expenses) ?? '1 Month')
  const n = DAYS[range], total = totalsFor(lastDays(n)).expenses, change = changePct(n, 'expenses')
  const days = totalsFor(lastDays(Math.max(7, n))).days // one day alone has no trend: show it after the 6 before
  const none = !days.some(dayExpenses)
  const v = useTween(days.map(dayExpenses)), max = Math.max(1, ...v)
  const line = curve(v.map((y, i) => [(i * 380) / (v.length - 1), 66 - (y / max) * 60]))
  const x = [0, 1 / 3, 2 / 3, 1].map(f => days[Math.round(f * (days.length - 1))].date)
  return (
    <div className="flex gap-[24px] items-end w-[940px] max-w-full">
      <div className="flex flex-col gap-[16px] items-start justify-center shrink-0">
        <div className="flex flex-col gap-[4px] items-start">
          <p className="font-medium leading-[1.2] text-placeholder text-body-medium tracking-[-0.35px] whitespace-nowrap">Total Expenses</p>
          <p className="font-semibold leading-none text-primary text-heading-h1-plus tracking-[-1.25px] whitespace-nowrap">{total ? <Rolling>{inr(total)}</Rolling> : range === 'Today' ? 'None today' : 'None yet'}</p>
        </div>
        <RangeSwitch options={RANGES} value={range} onChange={setRange} />
      </div>
      {!none && <div className="pr-[8px] pt-[8px] shrink-0">
        <div className="relative h-[92px] w-[380px]">
          <svg aria-hidden viewBox="0 0 380 70" className="absolute left-0 top-0 block h-[70px] w-[380px] overflow-visible" fill="none">
            <path d={line} stroke="var(--color-brand)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="absolute left-0 top-[76px] flex h-[16px] w-[380px] justify-between font-normal leading-[12.6px] text-tertiary text-caption whitespace-nowrap">
            {x.map(d => <p key={+d}>{+d === +TODAY ? 'Today' : d.toLocaleDateString('en-GB', n > 7 ? { day: 'numeric', month: 'short' } : { weekday: 'short' })}</p>)}
          </div>
        </div>
      </div>}
      {change != null && total > 0 && <div className="flex flex-col gap-[8px] items-end justify-end shrink-0">
        <div className="flex gap-[4px] items-center">
          <div className={`h-[22px] relative shrink-0 w-[28px] ${change < 0 ? '-scale-y-100 hue-rotate-[120deg]' : ''}`}>
            <div className="absolute bottom-[26.53%] left-[15.65%] right-[13.21%] top-1/4"><img alt="" className="absolute inset-0 block size-full max-w-none" src={IMG.growth} /></div>
          </div>
          <p className={`font-medium leading-none text-heading-h2 tracking-[-0.2px] whitespace-nowrap ${change < 0 ? 'text-success-560' : 'text-danger-500'}`}>{Math.abs(change).toFixed(1)}%</p>
        </div>
        <p className="font-normal leading-none text-placeholder text-body-small text-right tracking-[-0.12px] whitespace-nowrap">{VS[range]}</p>
      </div>}
    </div>
  )
}

/** R (or the link) opens Reports › Expenses, the detailed expense report */
const openExpenseReport = (go: (r: 'reports') => void) => { openReportsTab('Expenses'); go('reports') }

const LEGEND: Dot[] = ['brand', 'blue', 'green', 'amber', 'buy']

function MoneyWent() {
  const { go } = useNav()
  useLedger()
  const t = totalsFor(THIS_MONTH)
  const rows = EXPENSE_CATS.map((c, i) => ({ label: c, amount: t.exp[i], dot: LEGEND[i] })).filter(r => r.amount > 0).sort((a, b) => b.amount - a.amount)
  if (!t.expenses && !t.purchases) return null
  return (
    <Card title="Where the money went" fixed={400} className="!self-start tablet:!w-[352px] tall:!w-full">
      {rows.length > 0 && <div className="flex gap-[24px] items-center w-full">
        <Donut parts={rows} size={152} value={t.expenses >= 1000 ? `₹${+(t.expenses / 1000).toFixed(1)}K` : inr(t.expenses)} caption="this month" />
        <div className="flex flex-1 flex-col gap-[8px] min-w-px">
          {rows.map(b => <LegendItem key={b.label} dot={b.dot} label={b.label} value={inr(b.amount)} />)}
        </div>
      </div>}
      {rows.length > 0 && <Rule />}
      <MiniStats items={[[inr(t.expenses), 'This month'], [`${t.sales ? ((t.expenses / t.sales) * 100).toFixed(1) : 0}%`, 'of sales'], [inr(t.purchases), 'Stock bought']]} />
      <p className="text-body-small leading-[1.4] text-tertiary">Stock you buy is not in the total. It counts as a cost only when you sell it.</p>
      <button type="button" onClick={() => openExpenseReport(go)} className="press flex w-fit items-center gap-[8px] text-body-medium font-medium leading-[1.25] text-brand hover:underline">
        See expense report
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
        <Kbd>R</Kbd>
      </button>
    </Card>
  )
}

export default function Expenses() {
  const { go } = useNav()
  const all = expenses.use(), setRows = expenses.set
  const rows = useMemo(() => [...all].sort((a, b) => +expenseDay(b) - +expenseDay(a)), [all]) // newest day first
  const [filter, setFilter] = useState<Filter>('All')
  const [modal, setModal] = useState<{ prefill?: Prefill; edit?: string } | null>(null)
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null)
  const [poDone, setPoDone] = useState<Expense | null>(null)

  const visible = useMemo(() => rows.filter(r => filter === 'All' || r.cat === FILTER_CAT[filter]), [rows, filter])
  const { shown, scroller, paging } = usePages(visible, filter)
  const deleteExpense = (e: Expense) => {
    setRows(l => l.filter(r => r.id !== e.id))
    setToast({ title: 'Expense deleted', detail: e.name })
  }
  const { cursor, setCursor } = useTableKeys({
    rows: shown,
    paging,
    onOpen: e => open(e),
    onDelete: deleteExpense,
    onCreate: () => setModal({}),
    blocked: !!modal || !!poDone,
    onExtraKey: e => {
      if (e.code === 'KeyR' && !e.shiftKey) { e.preventDefault(); openExpenseReport(go); return true }
    },
  })
  const open = (e: Expense) => {
    setCursor(e.id)
    const recurring = e.sub === 'repeats monthly'
    setModal({ edit: e.id, prefill: { cat: e.cat, name: e.name, amount: e.amount.toLocaleString('en-IN'), note: recurring ? '' : e.sub, recurring, date: e.date, via: e.via,
      ...(e.cat === 'stock' && { vendor: e.po?.vendor, extras: e.po && { discount: e.po.discount, charges: e.po.charges }, items: e.po?.items ?? [{ id: e.id, name: 'Stock from this order', sub: e.sub ?? '', qty: '1', unit: 'order', price: String(e.amount), per: '' }] }) } })
  }
  const save = (d: Draft, edit?: string) => {
    const e: Expense = edit ? { ...d, id: edit, icon: ICON_BY_CAT[d.cat] ?? IMG.package1 } : addExpense(d)
    if (edit) setRows(l => l.map(r => (r.id === edit ? e : r)))
    if (!edit) setFilter('All')
    setCursor(e.id)
    // a new purchase order gets the PO created pop-up (19o), like a bill gets Bill paid; everything else a toast
    if (e.po && !edit) setPoDone(e)
    else setToast({ title: edit ? 'Expense updated' : 'Expense saved', detail: `${inr(e.amount)} · ${catByKey(e.cat).title}` })
  }

  useAddIntent('expenses', () => setModal({}))

  return (
    <Stage height={1032}>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px]">
        <TopBar title="Expenses" subtitle="Track what you spend — it comes out of your profit" />
        {!rows.length ? (
          <EmptyState art={<ExpensesArt />} title="See where your money goes" text="Add rent, salary or even a tea bill, and Sell shows the profit that is really yours.">
            <Button size="md" icon="/figma/cust-add.svg" keys="Alt E" onClick={() => setModal({})}>Add expense</Button>
          </EmptyState>
        ) : <>
        <div className="flex items-start justify-between gap-[16px] w-full">
          <Summary />
          <Button size="md" icon="/figma/cust-add.svg" keys="Alt E" onClick={() => setModal({})}>Add expense</Button>
        </div>
        {/* held upright: the money card sits above the list */}
        <div className="flex flex-1 gap-[20px] items-start min-h-0 w-full tall:flex-col-reverse tall:gap-[16px]">
          <section className="flex flex-1 flex-col gap-[16px] min-w-px self-stretch min-h-0">
            <FiltersRow title="Recent expenses" options={FILTERS} value={filter} onChange={setFilter} />
            <div className="flex flex-1 flex-col min-h-0">
              <div ref={scroller} className="min-h-0 overflow-y-auto slim-scrollbar edge-bar">
                <OrdersTable
                  rows={shown}
                  cols={COLS}
                  active={cursor}
                  onOpen={open}
                  onDelete={deleteExpense}
                />
                {!visible.length && <NoRows>No {filter.toLowerCase()} expenses yet</NoRows>}
              </div>
              <TableFooter noun="expenses" paging={paging} total={rows.length} keys={KEYS} />
              <div className="flex-1" />
            </div>
          </section>
          <MoneyWent />
        </div>
        </>}
      </main>
      {modal && (
        <Suspense fallback={null}>
          <AddExpense prefill={modal.prefill} onClose={() => setModal(null)} onSave={d => save(d, modal.edit)} />
        </Suspense>
      )}
      {poDone && <PoCreated po={poDone} onClose={() => setPoDone(null)} />}
      {toast && (
        <Toast key={toast.title + toast.detail} title={toast.title} detail={toast.detail} onClose={() => setToast(null)} />
      )}
    </Stage>
  )
}
