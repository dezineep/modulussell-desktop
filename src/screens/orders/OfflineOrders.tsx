// 06 · Orders · Offline (Figma 3157:28962) and its states:
// 06d (3433:58480) rows selected → bulk bar · 06e (3436:59679) receipts snack bar · 06f (3435:60395) cancel pop-up.
// Clicking a row (not its checkbox) opens the order details flow owned by details/OrderDetailsFlow.tsx.
import { exportOffline } from './sheet'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { StagePortal, useNav } from '../../nav'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { BillsArt } from '../../components/ui/EmptyArt'
import {
  AmountCell, BulkBar, FiltersRow, IdCell, NoRows, OrdersPage, OrdersTable, PlainCell, StatusPill, orderKeys, TwoLine, WithLead, type Column,
} from './OrdersViews'
import CancelBillsPopup from './CancelPopup'
import ReceiptsSnackBar from './ReceiptsSnackBar'
import TableFooter from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { useSelection } from './useSelection'
import { useRowKeys } from './useRowKeys'
import { ICON } from './assets'
import { rupees, type Order } from './data'
import { owedFor } from '../customers/customersState'
import { cancelBill } from '../newbill/saveBill'
import type { OrderSummary } from './details/OrderDetailsFlow'

// Details (06b) + print (06c) pop-ups — owned by details/; brings its own Overlay + FrameBox.
const OrderDetailsFlow = lazy(() => import('./details/OrderDetailsFlow'))

const FILTERS = ['All', 'Paid', 'UPI', 'Cash', 'Cancelled'] as const
type Filter = (typeof FILTERS)[number]

const matches = (o: Order, f: Filter) =>
  f === 'All' ? true : f === 'Cancelled' ? !!o.cancelled : f === 'Paid' ? !o.cancelled && !owedFor(o.id) : o.payment === f

/** Figma cells: Bill 130 · Customer fill · Items 240 · Payment 120 · Status 110 · Amount 90. */
const COLS: Column<Order>[] = [
  { head: 'Bill', width: '130px', cell: o => <IdCell id={o.id} time={o.time} /> },
  { head: 'Customer', width: 'minmax(0,1fr)', cell: o => (
    <WithLead lead={<img alt="" className="block size-[30px] shrink-0" src={o.icon} />}><TwoLine main={o.customer} sub={o.kind} /></WithLead>
  ) },
  { skip: 'tall', head: 'Items', width: '240px', cell: o => <TwoLine main={`${o.items} ${o.items === 1 ? 'item' : 'items'}`} sub={o.itemsDetail} /> },
  { head: 'Payment', width: '120px', cell: o => <PlainCell>{o.payment}</PlainCell> },
  { head: 'Status', width: '110px', cell: o => o.cancelled
    ? <StatusPill icon={ICON.cancelCircle} label="Cancelled" tone="p-[4px] bg-danger-650/10 text-danger-650" />
    : o.returned ? <StatusPill icon={ICON.returned} label="Returned" tone="p-[4px] bg-brand/10 text-brand" />
    : owedFor(o.id) ? <StatusPill icon={ICON.awaiting} label="Due" tone="p-[4px] bg-warning-530/8 text-warning-500" />
    : <StatusPill icon={ICON.paid} label="Paid" tone="p-[4px] bg-success-420/10 text-success" /> },
  { head: 'Amount', width: '90px', end: true, cell: o => <AmountCell>{rupees(o.amount)}</AmountCell> },
]

export default function OfflineOrders({ orders, found, query, toolbar }: {
  orders: Order[]; /** those the search leaves */ found: Order[]; query: string; toolbar: ReactNode
}) {
  const { go } = useNav()
  const [filter, setFilter] = useState<Filter>('All')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [snack, setSnack] = useState<string[] | null>(null)
  const [open, setOpen] = useState<OrderSummary | null>(null)

  const visible = useMemo(() => found.filter(o => matches(o, filter)), [found, filter])
  const { shown, scroller, paging } = usePages(visible, `${filter}|${query}`)
  const { selected, toggle, toggleAll, togglePage, clear } = useSelection(visible.map(o => o.id), shown.map(o => o.id))
  const cursor = useRowKeys({ rows: shown, paging, onOpen: setOpen, onToggle: toggle, onToggleAll: toggleAll, blocked: !!open || cancelOpen, selectedCount: selected.size })
  const picked = orders.filter(o => selected.has(o.id))

  const download = () => { setSnack(picked.map(o => o.id)); clear() }
  const confirmCancel = () => {
    selected.forEach(cancelBill)
    setCancelOpen(false)
    clear()
  }

  const bar = selected.size > 0
    ? <BulkBar count={selected.size} noun="bill" onClear={clear} actions={[
        { label: 'Download receipt', icon: ICON.download, onClick: download, k: 'R' },
        { label: 'Download Excel sheet', icon: ICON.download, onClick: () => { exportOffline(orders.filter(o => selected.has(o.id))); clear() }, k: 'E' },
        { label: 'Cancel order', icon: ICON.cancelCircle, danger: true, onClick: () => setCancelOpen(true), k: 'C' },
      ]} />
    : <FiltersRow options={FILTERS} value={filter} onChange={setFilter} />

  return (
    <>
      <OrdersPage scroller={scroller} toolbar={toolbar} bar={orders.length > 0 && bar} selecting={selected.size > 0} footer={orders.length > 0 && <TableFooter noun="bills" paging={paging} total={orders.length} keys={orderKeys('Open bill')} />}>
        {!orders.length ? (
          <EmptyState art={<BillsArt />} title="Make your first bill" text="Every bill you make is kept here, so you can print it, share it or take back a return any time.">
            <Button size="md" icon="/figma/cust-add.svg" keys="N" onClick={() => go('newbill')}>New Order (Bill)</Button>
          </EmptyState>
        ) : <OrdersTable rows={shown} cols={COLS} selected={selected} active={cursor} dim={o => !!o.cancelled} onToggle={toggle} onToggleAll={togglePage}
          onOpen={setOpen} />}
        {orders.length > 0 && !visible.length && <NoRows>{query.trim() ? `No match for “${query.trim()}”` : 'No orders match'}</NoRows>}
      </OrdersPage>
      {snack && <ReceiptsSnackBar key={snack.join()} ids={snack} onClose={() => setSnack(null)} />}
      {cancelOpen && picked.length > 0 && <CancelBillsPopup bills={picked} onKeep={() => setCancelOpen(false)} onConfirm={confirmCancel} />}
      {open && (
        // portal so the overlay also dims the sidebar (z-10)
        <StagePortal>
          <Suspense fallback={null}>
            <OrderDetailsFlow order={open} onClose={() => setOpen(null)} />
          </Suspense>
        </StagePortal>
      )}
    </>
  )
}
