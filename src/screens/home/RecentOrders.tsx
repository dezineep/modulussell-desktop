// Home · Recent orders table (Figma 3169:32055) — flat table, gradient separators.
import { Fragment } from 'react'

const imgChevronNavy = "/figma/6bdbee54-4242-462e-bf7a-0348cfc5234e.svg";
const imgRowChevron = "/figma/2e8909e5-a5ec-4a99-b8f5-ecf71f7236d4.svg";
const imgSeparator = "/figma/cbb5bcdc-5770-479d-9f4d-1fd307233a96.svg";

type Status = 'On the Way' | 'Paid' | 'Packed' | 'Delivered'
const STATUS: Record<Status, { icon: string; tone: 'navy' | 'green' }> = {
  'On the Way': { icon: "/figma/4429bbc6-545c-4e2b-aa95-16e55800e108.svg", tone: 'navy' },
  Paid: { icon: "/figma/accade58-45bd-4e64-ac08-85bc87aeacdc.svg", tone: 'green' },
  Packed: { icon: "/figma/e72e82da-80be-4c1e-8e6a-ad8ce859dbc7.svg", tone: 'navy' },
  Delivered: { icon: "/figma/a9b72279-b2f6-47f6-964f-88c4d8ca32b2.svg", tone: 'green' },
}
const TONE = {
  navy: 'bg-[rgba(38,31,142,0.1)] text-[#261f8e]',
  green: 'bg-[rgba(0,189,16,0.1)] text-[#00bd10]',
  red: 'bg-[rgba(165,34,38,0.1)] text-[#a52226]',
}

type Order = { id: string; time: string; initials: string; name: string; items: string; online: boolean; payment: string; status: Status; amount: string }
const ORDERS: Order[] = [
  { id: '#1052FG', time: '2:40 PM', initials: 'NR', name: 'Nishant Rao', items: '1x Prestige Mixer Grinder, 2x Elite Coffee Brewer', online: true, payment: 'Razorpay · UPI', status: 'On the Way', amount: '₹3,100' },
  { id: '#1051FG', time: '2:15 PM', initials: 'MD', name: 'Manisha Dubey', items: '2x Parle G Biscuits, 1x GoodDay +3 more', online: false, payment: 'Cash', status: 'Paid', amount: '₹2,200' },
  { id: '#1050FG', time: '1:58 PM', initials: 'RS', name: 'Rahul Sharma', items: '1x KitKat, 2x Lays +1 more', online: true, payment: 'Razorpay · Card', status: 'Packed', amount: '₹1,500' },
  { id: '#1049FG', time: '1:30 PM', initials: 'PD', name: 'Priya Das', items: '3x Amul Taaza 1L, 1x Bread', online: true, payment: 'Cash on delivery', status: 'Delivered', amount: '₹740' },
  { id: '#1048FG', time: '1:12 PM', initials: 'AM', name: 'Arjun Mehta', items: '2x Maggi Noodles, 1x Tata Salt', online: false, payment: 'UPI', status: 'Paid', amount: '₹480' },
  { id: '#1047FG', time: '12:50 PM', initials: 'SR', name: 'Sneha Roy', items: '1x Dettol Handwash, 2x Surf Excel +2 more', online: true, payment: 'Razorpay · UPI', status: 'Packed', amount: '₹1,260' },
  { id: '#1046FG', time: '12:20 PM', initials: 'VS', name: 'Vikram Singh', items: '1x Aashirvaad Atta 5kg, 1x Fortune Oil', online: true, payment: 'Razorpay · UPI', status: 'Delivered', amount: '₹2,050' },
  { id: '#1045FG', time: '11:45 AM', initials: 'AG', name: 'Ananya Ghosh', items: '4x Dairy Milk, 1x Pepsi 750ml', online: false, payment: 'Cash', status: 'Paid', amount: '₹320' },
  { id: '#1045FG', time: '11:45 AM', initials: 'AG', name: 'Ananya Ghosh', items: '4x Dairy Milk, 1x Pepsi 750ml', online: false, payment: 'Cash', status: 'Paid', amount: '₹320' },
  { id: '#1045FG', time: '11:45 AM', initials: 'AG', name: 'Ananya Ghosh', items: '4x Dairy Milk, 1x Pepsi 750ml', online: false, payment: 'Cash', status: 'Paid', amount: '₹320' },
]

/** Column widths shared by header + rows (gap 12). */
const COLS = [
  { key: 'order', label: 'Order', w: 'w-[120px]' },
  { key: 'customer', label: 'Customer', w: 'w-[190px]' },
  { key: 'items', label: 'Items', w: 'flex-[1_0_0] min-w-px' },
  { key: 'channel', label: 'Channel', w: 'w-[100px]' },
  { key: 'payment', label: 'Payment', w: 'w-[130px]' },
  { key: 'status', label: 'Status', w: 'w-[130px]' },
  { key: 'amount', label: 'Amount', w: 'w-[96px] justify-end' },
] as const

export function Separator() {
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
      <p className="font-medium leading-[1.1] text-[12px] tracking-[-0.12px] whitespace-nowrap">{children}</p>
    </div>
  )
}

function Row({ o }: { o: Order }) {
  const s = STATUS[o.status]
  return (
    <div className="flex gap-[12px] items-center py-[16px] w-full cursor-pointer">
      <div className={`${COLS[0].w} flex flex-col gap-[2px] items-start leading-[normal] overflow-clip shrink-0 whitespace-nowrap`}>
        <p className="text-[#261f8e] text-[14px]">{o.id}</p>
        <p className="text-[#8b8b8b] text-[12px]">{o.time}</p>
      </div>
      <div className={`${COLS[1].w} flex gap-[8px] items-center overflow-clip shrink-0`}>
        <div className="bg-[rgba(33,27,126,0.06)] flex items-center justify-center rounded-[16px] shrink-0 size-[32px]">
          <p className="font-medium leading-[normal] text-[#261f8e] text-[12px]">{o.initials}</p>
        </div>
        <p className="leading-[normal] text-[14px] text-black whitespace-nowrap">{o.name}</p>
      </div>
      <div className={`${COLS[2].w} flex items-center overflow-clip`}>
        <p className="flex-[1_0_0] leading-[normal] min-w-px overflow-hidden text-[#5a5a5a] text-[14px] text-ellipsis whitespace-nowrap">{o.items}</p>
      </div>
      <div className={`${COLS[3].w} flex items-center overflow-clip shrink-0`}>
        <Pill tone={o.online ? 'red' : 'navy'}>{o.online ? 'Online' : 'Offline'}</Pill>
      </div>
      <div className={`${COLS[4].w} flex items-center overflow-clip shrink-0`}>
        <p className="leading-[normal] text-[14px] text-black whitespace-nowrap">{o.payment}</p>
      </div>
      <div className={`${COLS[5].w} flex items-center overflow-clip shrink-0`}>
        <Pill tone={s.tone} icon={s.icon}>{o.status}</Pill>
      </div>
      <div className={`${COLS[6].w} flex items-center overflow-clip shrink-0`}>
        <p className="font-medium leading-[normal] text-[15px] text-black whitespace-nowrap">{o.amount}</p>
      </div>
      <img alt="" className="block shrink-0 size-[18px]" src={imgRowChevron} />
    </div>
  )
}

export default function RecentOrders() {
  return (
    <div className="flex flex-col items-start w-full">
      <div className="flex gap-[16px] items-center pb-[12px] w-full">
        <div className="flex flex-col gap-[2px] items-start leading-[normal] overflow-clip shrink-0 whitespace-nowrap">
          <p className="font-medium text-[16px] text-black">Recent Orders</p>
          <p className="text-[#8b8b8b] text-[12px]">Today · 56 orders</p>
        </div>
        <div className="flex-[1_0_0] h-px min-w-px" />
        <button className="flex items-center overflow-clip pl-[8px] shrink-0">
          <p className="font-medium leading-[normal] text-[#261f8e] text-[14px] whitespace-nowrap">View all orders</p>
          <img alt="" className="block shrink-0 size-[18px]" src={imgChevronNavy} />
        </button>
      </div>
      <Separator />
      <div className="flex gap-[12px] items-center py-[12px] w-full">
        {COLS.map(c => (
          <div key={c.key} className={`${c.w} flex items-center overflow-clip shrink-0`}>
            <p className="font-medium leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">{c.label}</p>
          </div>
        ))}
        <div className="h-[10px] shrink-0 w-[18px]" />
      </div>
      {ORDERS.map((o, i) => (
        <Fragment key={i}>
          <Separator />
          <Row o={o} />
        </Fragment>
      ))}
    </div>
  )
}
