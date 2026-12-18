// 06b · Orders · Bill details pop-up (Figma 3223:33830): header with Options + Close, printed receipt hero
// (animated print-out, see details.css) and the customer / items / totals column.
import type { ReactNode } from 'react'
import { IMG, Line } from '../../newbill/checkout/parts'
import type { OrderSummary } from './OrderDetailsFlow'

const img = {
  options: "/figma/e6526cc7-807b-42bc-8b27-56480b0b644e.svg",
  chevron: "/figma/e02c4c52-f4a4-476b-abe8-7456585f2a89.svg",
  receipt: "/figma/2d6793c2-74e1-4912-a6f1-823adc9f6420.svg",
  illus: "/figma/1d53b670-09de-4d39-aa89-43de8e62fddb.svg",
  check: "/figma/e6d39792-936e-42a2-84b9-0da2373d5d8a.svg",
  copy: "/figma/34c6a9da-711c-4737-9855-e3c5ded4e20c.svg",
  printer: "/figma/e78e0ab9-f889-42a5-9ffc-aabff8250059.svg",
  download: "/figma/51055767-ccd3-4282-af51-ebd94855110f.svg",
  share: "/figma/8d8f8e81-7de1-43b5-bfc9-6dbf2a78f330.svg",
  user: "/figma/6818a6bb-91b8-4e40-aa53-53f3c0cb50f9.svg",
  call: "/figma/08d0fb6b-0cfc-41d1-b71d-1cc01a64fa31.svg",
  more: "/figma/8c45bf69-6eb6-4af2-970e-03411f603cce.svg",
  line: "/figma/469c7668-b651-4e3b-904e-00c751bf0f9d.svg",
}

// --- static order data (Figma) ---------------------------------------------
const PAID_BY = 'UPI'
const PAID_AT = '11 Nov at 10:42 AM'
const PHONE = '+91 98450 12345'
type Item = { qty: number; name: string; rate: string; price: string; was?: string }
const ITEMS: Item[] = [
  { qty: 2, name: 'Amul Taaza Milk · 1 L', rate: '₹68 / pack', price: '₹136' },
  { qty: 2, name: 'Amul Masti Dahi · 400 g', rate: '₹60/ pack', price: '₹90', was: '₹120' },
  { qty: 1, name: 'Local Butter', rate: '₹58 / kg', price: '₹58' },
]
type Row = { label: string; value: string; green?: boolean }
const TOTALS: Row[] = [
  { label: 'Items total', value: '₹1,745' },
  { label: 'Product Discount', value: '−₹30', green: true },
  { label: 'Flat Discount', value: '−₹15', green: true },
  { label: 'GST included', value: '₹6.21' },
]

// --- header ------------------------------------------------------------------
/** Round lavender header chip (Options / Close). */
function HeaderChip({ className, children, ...rest }: { className: string; children: ReactNode; onClick?: () => void; 'aria-label'?: string }) {
  return <button {...rest} className={`flex h-[42px] items-center justify-center rounded-[50px] shrink-0 cursor-pointer ${className}`}>{children}</button>
}

function Header({ customer, onClose }: { customer: string; onClose: () => void }) {
  return (
    <div className="flex gap-[12px] items-center w-full">
      <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
        <p className="font-semibold text-[20px] text-black">Order details</p>
        <p className="font-normal text-[#8b8b8b] text-[12px]">{customer} · Bill paid</p>
      </div>
      <HeaderChip aria-label="Order options" className="bg-[rgba(33,27,126,0.06)] gap-[4px] px-[14px] py-[8px]">
        <img alt="" className="block size-[20px]" src={img.options} />
        <span className="font-medium leading-[normal] text-[#261f8e] text-[13px] whitespace-nowrap">Options</span>
        <img alt="" className="block size-[16px]" src={img.chevron} />
      </HeaderChip>
      <HeaderChip aria-label="Close" onClick={onClose} className="bg-[rgba(38,31,142,0.1)] p-[8px] w-[60px]">
        <img alt="" className="block size-[20px]" src={IMG.close} />
      </HeaderChip>
    </div>
  )
}

// --- receipt hero ------------------------------------------------------------
/** Small outlined pill (Print invoice / Download / Share). */
function OutlineButton({ icon, label, aria, onClick }: { icon: string; label?: string; aria?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} aria-label={aria}
      className={`bg-white border border-[#261f8e] flex items-center justify-center overflow-clip rounded-[30px] cursor-pointer ${label ? 'flex-[1_0_0] gap-[4px] min-w-px px-[16px] py-[8px]' : 'p-[8px] shrink-0'}`}>
      <img alt="" className="block size-[18px] shrink-0" src={icon} />
      {label && <span className="font-medium leading-[1.2] text-[#261f8e] text-[14px] tracking-[-0.42px] whitespace-nowrap">{label}</span>}
    </button>
  )
}

function ReceiptHero({ order, onPrint }: { order: OrderSummary; onPrint: () => void }) {
  return (
    <div className="flex flex-col items-center px-[14px] rounded-[20px] shrink-0 w-[400px]">
      <div className="flex flex-col items-center overflow-clip w-[310px]">
        {/* printer slot */}
        <div className="bg-[rgba(255,255,255,0.3)] h-[24px] mb-[-13px] relative rounded-[38px] w-full z-10">
          <div className="absolute bg-[rgba(0,0,0,0.3)] h-[12px] left-[8px] rounded-[38px] top-[6px] w-[326px]" />
        </div>
        <div className="h-[342px] overflow-clip relative w-full">
          <div className="od-print absolute flex h-[342px] items-end left-0 overflow-clip top-0">
            <div className="h-[342px] relative shrink-0 w-[310px]">
              <img alt="" className="absolute inset-0 block max-w-none size-full" src={img.receipt} />
              <div className="-translate-x-1/2 absolute flex flex-col gap-[16px] items-center left-1/2 top-[28px] w-[278px]">
                <div className="flex flex-col gap-[8px] items-center">
                  <div className="h-[96px] relative w-[120px]">
                    <img alt="" className="absolute block h-[96px] left-0 top-0 w-[120px]" src={img.illus} />
                    <img alt="" className="absolute block left-[66px] size-[40px] top-[48px]" src={img.check} />
                  </div>
                  <div className="flex flex-col gap-[8px] items-start text-center w-full">
                    <p className="font-semibold leading-none text-[35px] text-black tracking-[-1.05px] w-full">{order.amount}</p>
                    <p className="font-medium leading-[1.2] text-[#01ae0f] text-[12px] tracking-[-0.24px] w-full">Bill paid · {PAID_BY}</p>
                  </div>
                  <p className="font-medium leading-[1.2] text-[#939393] text-[12px] text-center tracking-[-0.24px] whitespace-nowrap">{PAID_AT}</p>
                  <div className="bg-[#f0f0f0] flex gap-[8px] items-center px-[12px] py-[6px] rounded-[40px] w-full">
                    <p className="font-normal leading-[normal] text-[#454545] text-[12px] whitespace-nowrap">Order ID : {order.id}</p>
                    <button aria-label="Copy order ID" className="relative shrink-0 size-[14px] cursor-pointer" onClick={() => navigator.clipboard?.writeText(order.id)}>
                      <img alt="" className="absolute inset-[7.14%_6.85%_3.26%_3.57%] block max-w-none" src={img.copy} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-[8px] items-start overflow-clip w-full">
                  <OutlineButton icon={img.printer} label="Print invoice" onClick={onPrint} />
                  <OutlineButton icon={img.download} aria="Download bill" />
                  <OutlineButton icon={img.share} aria="Share bill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- details column ------------------------------------------------------------
function ItemRow({ it }: { it: Item }) {
  return (
    <div className="flex gap-[10px] items-center overflow-clip py-[4px] w-full">
      <div className="flex flex-[1_0_0] gap-[8px] items-center min-w-px">
        <span className="bg-[#edecec] flex h-[24px] items-center justify-center overflow-clip px-[8px] py-[4px] rounded-[16px] shrink-0 w-[35px] font-medium leading-[normal] text-[#7a7a7a] text-[12px] whitespace-nowrap">{it.qty}x</span>
        <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[normal] min-w-px overflow-clip whitespace-nowrap">
          <p className="font-medium text-[#2c2c2c] text-[13px] tracking-[-0.325px]">{it.name}</p>
          <p className="font-normal text-[#8a8989] text-[10px]">{it.rate}</p>
        </div>
      </div>
      <div className="flex flex-col gap-[2px] items-end leading-[normal] overflow-clip shrink-0 whitespace-nowrap">
        {it.was && <p className="font-normal line-through text-[#8a8989] text-[11px]">{it.was}</p>}
        <p className={`font-medium text-[13px] ${it.was ? 'text-[#01960f]' : 'text-[#2c2c2c]'}`}>{it.price}</p>
      </div>
    </div>
  )
}

function TotalRow({ r }: { r: Row }) {
  return (
    <div className={`flex font-normal gap-[8px] items-start leading-[normal] overflow-clip text-[13px] w-full ${r.green ? 'text-[#01960f]' : ''}`}>
      <p className={`flex-[1_0_0] min-w-px tracking-[-0.325px] ${r.green ? '' : 'text-[#8a8989]'}`}>{r.label}</p>
      <p className={`shrink-0 whitespace-nowrap ${r.green ? '' : 'text-[#2c2c2c]'}`}>{r.value}</p>
    </div>
  )
}

function Details({ order }: { order: OrderSummary }) {
  return (
    <div className="od-details flex flex-[1_0_0] flex-col gap-[16px] items-center min-w-px self-stretch">
      <div className="flex flex-col gap-[8px] items-start w-full">
        <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[14px] tracking-[-0.14px] w-full">Customer</p>
        <div className="border border-[#dbdbdb] flex items-center justify-between p-[8px] rounded-[25px] w-full">
          <div className="flex gap-[4px] items-center">
            <img alt="" className="block m-[4px] size-[30px]" src={img.user} />
            <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
              <p className="font-medium text-[#261f8e] text-[16px] tracking-[-0.16px]">{order.customer}</p>
              <p className="font-normal text-[#9f9f9f] text-[12px] tracking-[-0.12px]">{PHONE}</p>
            </div>
          </div>
          <button aria-label="Call customer" className="bg-[rgba(38,31,142,0.1)] px-[16px] py-[8px] rounded-[35px] cursor-pointer">
            <img alt="" className="block size-[24px]" src={img.call} />
          </button>
        </div>
      </div>
      <div className="bg-white border border-[#ececec] flex flex-col gap-[10px] items-start overflow-clip p-[8px] rounded-[15px] w-full">
        <div className="flex flex-col gap-[8px] items-start w-full">
          <p className="font-medium leading-[normal] text-[#868686] text-[12px] tracking-[-0.3px] w-full">8 items · 12 qty</p>
          <div className="flex flex-col gap-[8px] items-start w-full">
            {ITEMS.map(it => <ItemRow key={it.name} it={it} />)}
            <button className="bg-[#f2f2f2] flex items-center px-[8px] py-[4px] rounded-[29px] cursor-pointer">
              <span className="font-normal leading-[normal] text-[#8a8989] text-[12px] whitespace-nowrap">5 more items</span>
              <img alt="" className="block size-[14px]" src={img.more} />
            </button>
          </div>
        </div>
        <Line src={img.line} />
        {TOTALS.map(r => <TotalRow key={r.label} r={r} />)}
        <Line src={img.line} />
        <div className="flex flex-col gap-[8px] items-start leading-[normal] w-full">
          <div className="flex font-semibold gap-[8px] items-start overflow-clip text-[#2c2c2c] text-[16px] w-full">
            <p className="flex-[1_0_0] min-w-px">Total paid</p>
            <p className="shrink-0 whitespace-nowrap">{order.amount}</p>
          </div>
          <p className="font-normal text-[#8a8989] text-[12px] tracking-[-0.3px] whitespace-nowrap">Paid by {PAID_BY}</p>
        </div>
      </div>
    </div>
  )
}

/** Header + body of the 06b pop-up (the shell lives in OrderDetailsFlow). */
export default function BillDetails({ order, onClose, onPrint }: { order: OrderSummary; onClose: () => void; onPrint: () => void }) {
  return (
    <>
      <Header customer={order.customer} onClose={onClose} />
      <div className="flex gap-[28px] items-start overflow-clip w-full">
        <ReceiptHero order={order} onPrint={onPrint} />
        <Details order={order} />
      </div>
    </>
  )
}
