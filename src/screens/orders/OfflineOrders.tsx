// 06 · Orders · Offline (Figma 3157:28962) and its states:
// 06d (3433:58480) rows selected → bulk bar · 06e (3436:59679) receipts snack bar · 06f (3435:60395) cancel pop-up.
// Clicking a row (not its checkbox) opens the order details flow owned by details/OrderDetailsFlow.tsx.
import { exportOffline } from './sheet'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { StagePortal } from '../../nav'
import {
  AmountCell, BulkBar, FiltersRow, IdCell, OrdersPage, OrdersTable, PlainCell, StatusPill, orderKeys, TwoLine, WithLead, type Column,
} from './OrdersViews'
import CancelBillsPopup from './CancelPopup'
import ReceiptsSnackBar from './ReceiptsSnackBar'
import TableFooter from '../../components/ui/TableFooter'
import { usePages } from '../../components/ui/usePages'
import { useSelection } from './useSelection'
import { useRowKeys } from './useRowKeys'
import { ICON } from './assets'
import { rupees, type Order } from './data'
import { cancelBill } from '../newbill/saveBill'
import type { OrderSummary } from './details/OrderDetailsFlow'

// Details (06b) + print (06c) pop-ups — owned by details/; brings its own Overlay + FrameBox.
const OrderDetailsFlow = lazy(() => import('./details/OrderDetailsFlow'))

const FILTERS = ['All', 'Paid', 'UPI', 'Cash', 'Cancelled'] as const
type Filter = (typeof FILTERS)[number]

const matches = (o: Order, f: Filter) =>
  f === 'All' ? true : f === 'Cancelled' ? !!o.cancelled : f === 'Paid' ? !o.cancelled : o.payment === f

/** Figma cells: Bill 130 · Customer fill · Items 240 · Payment 120 · Status 110 · Amount 90. */
const COLS: Column<Order>[] = [
  { head: 'Bill', width: '130px', cell: o => <IdCell id={o.id} time={o.time} /> },
  { head: 'Customer', width: 'minmax(0,1fr)', cell: o => (
    <WithLead lead={<img alt="" className="block size-[30px] shrink-0" src={o.icon} />}><TwoLine main={o.customer} sub={o.kind} /></WithLead>
  ) },
  { skip: 'tall', head: 'Items', width: '240px', cell: o => <TwoLine main={`${o.items} items`} sub={o.itemsDetail} /> },
  { head: 'Payment', width: '120px', cell: o => <PlainCell>{o.payment}</PlainCell> },
  { head: 'Status', width: '110px', cell: o => o.cancelled
    ? <StatusPill icon={ICON.cancelCircle} label="Cancelled" tone="p-[4px] bg-[rgba(199,41,41,0.1)] text-[#c72929]" />
    : <StatusPill icon={ICON.paid} label="Paid" tone="p-[4px] bg-[rgba(0,189,16,0.1)] text-[#01ae0f]" /> },
  { head: 'Amount', width: '90px', end: true, cell: o => <AmountCell>{rupees(o.amount)}</AmountCell> },
]

export default function OfflineOrders({ orders, toolbar }: {
  orders: Order[]; toolbar: ReactNode
}) {
  const [filter, setFilter] = useState<Filter>('All')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [snack, setSnack] = useState<string[] | null>(null)
  const [open, setOpen] = useState<OrderSummary | null>(null)

  const visible = useMemo(() => orders.filter(o => matches(o, filter)), [orders, filter])
  const { shown, scroller, paging } = usePages(visible, filter)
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
      <OrdersPage scroller={scroller} toolbar={toolbar} bar={bar} selecting={selected.size > 0} footer={<TableFooter noun="bills" paging={paging} total={orders.length} keys={orderKeys('Open bill')} />}>
        <OrdersTable rows={shown} cols={COLS} selected={selected} active={cursor} dim={o => !!o.cancelled} onToggle={toggle} onToggleAll={togglePage}
          onOpen={setOpen} />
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
