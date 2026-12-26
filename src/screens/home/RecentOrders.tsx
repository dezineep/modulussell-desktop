// Home · Recent orders table (Figma 3169:32055) — flat table, gradient separators.
import Avatar from '../../components/ui/Avatar'
import { Fragment } from 'react'
import { useNav } from '../../nav'
import { bills } from '../../data/bills'
import { rupees, type OnlineStatus, type OnlineOrder, type Order as CounterOrder } from '../orders/data'
import { owedFor } from '../customers/customersState'
import { counterOrders, onlineOrders } from '../orders/store'
import { YESTERDAY, lastDays, totalsFor, useLedger } from '../reports/ledger'
import { SAMPLE_YESTERDAY } from '../reports/sample'
import { useDay } from './data'

const imgChevronNavy = "/figma/6bdbee54-4242-462e-bf7a-0348cfc5234e.svg";
const imgRowChevron = "/figma/2e8909e5-a5ec-4a99-b8f5-ecf71f7236d4.svg";
const imgSeparator = "/figma/cbb5bcdc-5770-479d-9f4d-1fd307233a96.svg";

type Status = 'New' | 'On the Way' | 'Paid' | 'Due' | 'Packed' | 'Delivered'
const STATUS: Record<Status, { icon: string; tone: 'navy' | 'green' | 'amber' }> = {
  Due: { icon: "/figma/2c0710a7-1f8e-4e9f-bbf0-d349989642e3.svg", tone: 'amber' },
  New: { icon: "/figma/e72e82da-80be-4c1e-8e6a-ad8ce859dbc7.svg", tone: 'navy' },
  'On the Way': { icon: "/figma/4429bbc6-545c-4e2b-aa95-16e55800e108.svg", tone: 'navy' },
  Paid: { icon: "/figma/accade58-45bd-4e64-ac08-85bc87aeacdc.svg", tone: 'green' },
  Packed: { icon: "/figma/e72e82da-80be-4c1e-8e6a-ad8ce859dbc7.svg", tone: 'navy' },
  Delivered: { icon: "/figma/a9b72279-b2f6-47f6-964f-88c4d8ca32b2.svg", tone: 'green' },
}
const TONE = {
  navy: 'bg-brand/10 text-brand',
  green: 'bg-success-420/10 text-success-420',
  amber: 'bg-warning-530/8 text-warning-500',
  buy: 'bg-buy/10 text-buy',
}

type Order = { id: string; time: string; name: string; items: string; online: boolean; payment: string; status: Status; amount: string }
/** Latest counter + BUY orders, newest first: built from the shared Orders lists. */
const mins = (s: string) => { const [h, m] = s.split(/[: ]/).map(Number); return (h % 12) * 60 + m + (s.endsWith('PM') ? 720 : 0) }
const ONLINE_STATUS: Partial<Record<OnlineStatus, Status>> = { Awaiting: 'New', Packed: 'Packed', 'On the way': 'On the Way', Delivered: 'Delivered' }
const latest = (counter: CounterOrder[], online: OnlineOrder[], made: Set<string>): Order[] => [
  ...counter.filter(o => !o.cancelled).map(o => ({ id: o.id, time: o.time, name: o.customer, items: o.itemsDetail, online: false, payment: o.payment, status: (owedFor(o.id) ? 'Due' : 'Paid') as Status, amount: rupees(o.amount) })),
  ...online.filter(o => ONLINE_STATUS[o.status]).map(o => ({ id: o.id.split(' ')[0], time: o.time, name: o.customer, items: o.itemsDetail, online: true, payment: o.pay === 'COD' ? 'Cash on delivery' : 'Razorpay', status: ONLINE_STATUS[o.status]!, amount: rupees(o.amount) })),
].sort((x, y) => Number(made.has(y.id)) - Number(made.has(x.id)) || (made.has(x.id) ? 0 : mins(y.time) - mins(x.time))).slice(0, 5)

/** Column widths shared by header + rows (gap 12). */
const COLS = [
  { key: 'order', label: 'Order', w: 'w-[120px]' },
  { key: 'customer', label: 'Customer', w: 'w-[190px] tall:w-auto tall:flex-[1_0_0] tall:min-w-px' },
  { key: 'items', label: 'Items', w: 'flex-[1_0_0] min-w-px tall:hidden' },
  { key: 'channel', label: 'Channel', w: 'w-[100px]' },
  { key: 'payment', label: 'Payment', w: 'w-[130px] tall:w-[100px]' },
  { key: 'status', label: 'Status', w: 'w-[130px]' },
  { key: 'amount', label: 'Amount', w: 'w-[96px] justify-end' },
] as const

function Separator() {
  return (
    <div className="relative h-0 w-full shrink-0">
      <img alt="" className="absolute block left-0 top-[-1px] h-[1px] w-full max-w-none" src={imgSeparator} />
    </div>
  )
}

function Pill({ tone, icon, children }: { tone: keyof typeof TONE; icon?: string; children: string }) {
  return (
    <div className={`${TONE[tone]} flex gap-[4px] items-center justify-center px-[8px] py-[4px] rounded-[27px] shrink-0`}>
      {icon && <img alt="" className="block shrink-0 size-[14px]" src={icon} />}
      <p className="font-medium leading-[1.1] text-body-small tracking-[-0.12px] whitespace-nowrap">{children}</p>
    </div>
  )
}

function Row({ o }: { o: Order }) {
  const s = STATUS[o.status]
  return (
    <div className="flex gap-[12px] items-center py-[16px] w-full cursor-pointer">
      <div className={`${COLS[0].w} flex flex-col gap-[2px] items-start leading-[normal] overflow-clip shrink-0 whitespace-nowrap`}>
        <p className="text-brand text-body-medium">{o.id}</p>
        <p className="text-placeholder text-body-small">{o.time}</p>
      </div>
      <div className={`${COLS[1].w} flex gap-[8px] items-center overflow-clip shrink-0`}>
        <Avatar name={o.name} />
        <p className="leading-[normal] text-body-medium text-ink whitespace-nowrap">{o.name}</p>
      </div>
      <div className={`${COLS[2].w} flex items-center overflow-clip`}>
        <p className="flex-[1_0_0] leading-[normal] min-w-px overflow-hidden text-neutral-710 text-body-medium text-ellipsis whitespace-nowrap">{o.items}</p>
      </div>
      <div className={`${COLS[3].w} flex items-center overflow-clip shrink-0`}>
        <Pill tone={o.online ? 'buy' : 'navy'}>{o.online ? 'Online' : 'Offline'}</Pill>
      </div>
      <div className={`${COLS[4].w} flex items-center overflow-clip shrink-0`}>
        <p className="leading-[normal] text-body-medium text-ink whitespace-nowrap">{o.payment}</p>
      </div>
      <div className={`${COLS[5].w} flex items-center overflow-clip shrink-0`}>
        <Pill tone={s.tone} icon={s.icon}>{o.status}</Pill>
      </div>
      <div className={`${COLS[6].w} flex items-center overflow-clip shrink-0`}>
        <p className="font-medium leading-[normal] text-body-medium-plus text-ink whitespace-nowrap">{o.amount}</p>
      </div>
      <img alt="" className="block shrink-0 size-[18px]" src={imgRowChevron} />
    </div>
  )
}

export default function RecentOrders() {
  const { go } = useNav()
  useLedger()
  const { never, quiet } = useDay(), counter = counterOrders.use(), online = onlineOrders.use()
  const count = totalsFor(quiet ? YESTERDAY : lastDays(1)).bills
  // none yet today: yesterday's last ones (GET /orders?date=yesterday)
  const list = latest(quiet ? SAMPLE_YESTERDAY.counter : counter, quiet ? SAMPLE_YESTERDAY.online : online, new Set(bills.get().filter(b => !b.sample).map(b => b.id))) // bills just made come first
  if (never) return null // the money card already asks for the first bill
  return (
    <div className="flex flex-col items-start w-full">
      <div className="flex gap-[16px] items-center pb-[12px] w-full">
        <div className="flex flex-col gap-[2px] items-start leading-[normal] overflow-clip shrink-0 whitespace-nowrap">
          <p className="font-medium text-body-large text-ink">Recent Orders</p>
          <p className="text-placeholder text-body-small">{quiet ? 'Yesterday' : 'Today'} · {count} {count === 1 ? 'order' : 'orders'}</p>
        </div>
        <div className="flex-[1_0_0] h-px min-w-px" />
        <button type="button" onClick={() => go('orders')} className="flex items-center overflow-clip pl-[8px] shrink-0">
          <p className="font-medium leading-[normal] text-brand text-body-medium whitespace-nowrap">View all orders</p>
          <img alt="" className="block shrink-0 size-[18px]" src={imgChevronNavy} />
        </button>
      </div>
      <Separator />
      <div className="flex gap-[12px] items-center py-[12px] w-full">
        {COLS.map(c => (
          <div key={c.key} className={`${c.w} flex items-center overflow-clip shrink-0`}>
            <p className="font-medium leading-[normal] text-placeholder text-body-small whitespace-nowrap">{c.label}</p>
          </div>
        ))}
        <div className="h-[10px] shrink-0 w-[18px]" />
      </div>
      {list.map((o, i) => (
        <Fragment key={i}>
          <Separator />
          <Row o={o} />
        </Fragment>
      ))}
    </div>
  )
}
