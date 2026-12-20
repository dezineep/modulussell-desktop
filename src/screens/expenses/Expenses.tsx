// 19 · Expenses (Figma 3163:32001): total + range switch + 7-point trend + growth, Add expense; Recent expenses table
// (Orders table kit, no checkboxes) with category chips and footer; "Where the money went" donut card (Reports kit).
// Add expense / a row → AddExpense pop-up (19a picker → 19b–19m forms). Keys: N add, ↑ ↓ move, ↵ open.
import PoCreated from './PoCreated'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Stage, useAddIntent, useNav } from '../../nav'
import Kbd from '../../components/ui/Kbd'
import { openReportsTab } from '../reports/openTab'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import RangeSwitch from '../../components/ui/RangeSwitch'
import Toast from '../../components/ui/Toast'
import { AmountCell, FiltersRow, OrdersTable, TableFooter, TwoLine, type Column, type Hint } from '../orders/OrdersViews'
import { ICON } from '../orders/assets'
import { Card, Donut, LegendItem, MiniStats, Rule } from '../reports/cards'
import {
  BREAKDOWN, EXPENSES, FILTERS, FILTER_CAT, ICON_BY_CAT, IMG, RANGES, SUMMARY, catByKey, inr,
  type Expense, type Filter, type Range, poHandoff, savedExpenses,
} from './data'
import type { Draft, Prefill } from './AddExpense'

const AddExpense = lazy(() => import('./AddExpense'))

const Lead = ({ icon }: { icon: string }) => (
  <span className="bg-[#e9e9f4] flex items-center justify-center rounded-[999px] shrink-0 size-[40px]">
    <img alt="" className="block size-[18px]" src={icon} />
  </span>
)

const Text = ({ children, tone = 'text-black' }: { children: string; tone?: string }) =>
  <p className={`font-normal leading-[normal] text-[14px] whitespace-nowrap overflow-hidden text-ellipsis ${tone}`}>{children}</p>

/** Figma cells: Expense fill · Category 120 · Paid via 100 · Date 90 · Amount 90 (+ chevron 18). */
const COLS: Column<Expense>[] = [
  { head: 'Expense', width: 'minmax(0,1fr)', cell: e => (
    <div className="flex flex-1 gap-[12px] items-center min-w-0">
      <Lead icon={e.icon} />
      {e.sub ? <TwoLine main={e.name} sub={e.sub} /> : <Text>{e.name}</Text>}
    </div>
  ) },
  { head: 'Category', width: '120px', cell: e => <Text tone="text-[#404040]">{catByKey(e.cat).short}</Text> },
  { head: 'Paid via', width: '100px', cell: e => <Text tone={e.via === 'Unpaid' ? 'text-[#f20004]' : 'text-black'}>{e.via}</Text> },
  { head: 'Date', width: '90px', cell: e => <Text tone="text-[#8b8b8b]">{e.date}</Text> },
  { head: 'Amount', width: '90px', end: true, cell: e => <AmountCell>{inr(e.amount)}</AmountCell> },
]

const KEYS: Hint[] = [
  { keys: [{ icon: ICON.kEnter }], label: 'Open' },
  { keys: [{ text: 'N' }], label: 'Add expense' },
]

function Summary() {
  const [range, setRange] = useState<Range>('Today')
  const s = SUMMARY[range]
  return (
    <div className="flex gap-[24px] items-end w-[940px] max-w-full">
      <div className="flex flex-col gap-[16px] items-start justify-center shrink-0">
        <div className="flex flex-col gap-[4px] items-start">
          <p className="font-medium leading-[1.2] text-[#8c8c8c] text-[14px] tracking-[-0.35px] whitespace-nowrap">Total Expenses</p>
          <p key={range} className="fade-in font-semibold leading-none text-[#131313] text-[25px] tracking-[-1.25px] whitespace-nowrap">{inr(s.total)}</p>
        </div>
        <RangeSwitch options={RANGES} value={range} onChange={setRange} />
      </div>
      <div className="pr-[8px] pt-[8px] shrink-0">
        <div className="relative h-[92px] w-[380px]">
          <img key={range} alt="" className="chart-draw absolute left-0 top-0 block h-[70px] w-[380px] max-w-none" src={IMG.chart} />
          <div className="absolute left-0 top-[76px] flex h-[16px] w-[380px] justify-between font-normal leading-[12.6px] text-[#767676] text-[10px] whitespace-nowrap">
            {s.x.map(l => <p key={l}>{l}</p>)}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-[8px] items-end justify-end shrink-0">
        <div className="flex gap-[4px] items-center">
          <div className="h-[22px] relative shrink-0 w-[28px]">
            <div className="absolute bottom-[26.53%] left-[15.65%] right-[13.21%] top-1/4"><img alt="" className="absolute inset-0 block size-full max-w-none" src={IMG.growth} /></div>
          </div>
          <p key={range} className="fade-in font-medium leading-none text-[#f20004] text-[20px] tracking-[-0.2px] whitespace-nowrap">{s.pct}</p>
        </div>
        <p className="font-normal leading-none text-[#8b8b8b] text-[12px] text-right tracking-[-0.12px] whitespace-nowrap">{s.vs}</p>
      </div>
    </div>
  )
}

/** R (or the link) opens Reports › Expenses, the detailed expense report */
const openExpenseReport = (go: (r: 'reports') => void) => { openReportsTab('Expenses'); go('reports') }

function MoneyWent() {
  const { go } = useNav()
  return (
    <Card title="Where the money went" period="This month" headerH fixed={400} className="!self-start !p-[18px]">
      <div className="flex gap-[20px] items-center w-full">
        <Donut src={IMG.donut} size={150} value="₹26.8K" caption="total" />
        <div className="flex flex-1 flex-col gap-[9px] min-w-px">
          {BREAKDOWN.map((b, i) => <div key={b.label} className="row-in" style={{ animationDelay: `${i * 30}ms` }}><LegendItem {...b} /></div>)}
        </div>
      </div>
      <Rule src={IMG.line} />
      <MiniStats items={[['₹26,830', 'This month'], ['+5.1%', 'vs October'], ['6.9%', 'of sales']]} />
      <button type="button" onClick={() => openExpenseReport(go)} className="press flex w-fit items-center gap-[8px] text-[14px] font-medium leading-[1.25] text-[#261f8e] hover:underline">
        See expense report
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 6 6 6-6 6" /></svg>
        <Kbd>R</Kbd>
      </button>
    </Card>
  )
}

export default function Expenses() {
  const { go } = useNav()
  const [rows, setRows] = useState<Expense[]>(() => [...savedExpenses, ...EXPENSES])
  const [filter, setFilter] = useState<Filter>('All')
  const [cursor, setCursor] = useState<string | undefined>()
  const [modal, setModal] = useState<{ prefill?: Prefill; edit?: string } | null>(null)
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null)
  const [poDone, setPoDone] = useState<Expense | null>(null)

  const visible = useMemo(() => rows.filter(r => filter === 'All' || r.cat === FILTER_CAT[filter]), [rows, filter])
  const open = (e: Expense) => {
    setCursor(e.id)
    const recurring = e.sub === 'repeats monthly'
    setModal({ edit: e.id, prefill: { cat: e.cat, name: e.name, amount: e.amount.toLocaleString('en-IN'), note: recurring ? '' : e.sub, recurring } })
  }
  const save = (d: Draft, edit?: string) => {
    const e: Expense = { ...d, id: edit ?? 'n' + Date.now(), icon: ICON_BY_CAT[d.cat] ?? IMG.package1 }
    setRows(l => (edit ? l.map(r => (r.id === edit ? e : r)) : [e, ...l]))
    if (!edit) setFilter('All')
    setCursor(e.id)
    // a new purchase order gets the PO created pop-up (19o), like a bill gets Bill paid; everything else a toast
    if (e.po && !edit) setPoDone(e)
    else setToast({ title: edit ? 'Expense updated' : 'Expense saved', detail: `${inr(e.amount)} · ${catByKey(e.cat).title}` })
  }

  // a hand-off from Product added opens straight on Stock purchase
  useAddIntent('expenses', () => setModal(poHandoff.item ? { prefill: { cat: 'stock' } } : {}))

  // N add · ↑ ↓ move · ↵ open (Figma footer hints)
  const ref = useRef({ visible, cursor, modal, poDone })
  ref.current = { visible, cursor, modal, poDone }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { visible: list, cursor: cur, modal: m } = ref.current
      if (m || ref.current.poDone || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey) return
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setModal({}) }
      if (!e.altKey && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); openExpenseReport(go) }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = list.findIndex(r => r.id === cur)
        const n = e.key === 'ArrowDown' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1)
        setCursor(list[n]?.id)
        requestAnimationFrame(() => document.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }))
      }
      if (e.key === 'Enter') { const r = list.find(x => x.id === cur); if (r) open(r) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
        <TopBar title="Expenses" subtitle="Track what you spend — it comes out of your profit" calculator />
        <div className="flex items-start justify-between gap-[16px] w-full">
          <Summary />
          <Button size="md" icon="/figma/cust-add.svg" keys="Alt E" onClick={() => setModal({})}>Add expense</Button>
        </div>
        <div className="flex flex-1 gap-[20px] items-start min-h-0 w-full">
          <section className="flex flex-1 flex-col gap-[16px] min-w-px self-stretch min-h-0">
            <FiltersRow title="Recent expenses" options={FILTERS} value={filter} onChange={setFilter} />
            <div className="flex flex-1 flex-col min-h-0">
              <div key={filter} className="fade-in min-h-0 overflow-y-auto no-scrollbar">
                <OrdersTable rows={visible} cols={COLS} active={cursor} onOpen={open} />
                {!visible.length && <p className="fade-in py-[40px] text-center font-normal text-[#8b8b8b] text-[14px]">No {filter.toLowerCase()} expenses this month</p>}
              </div>
              <TableFooter noun="expenses this month" openLabel="Open" total={49 + rows.length - EXPENSES.length} keys={KEYS} />
              <div className="flex-1" />
            </div>
          </section>
          <MoneyWent />
        </div>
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
