// 04b · Bill paid pop-up body (Figma 3233:37808, updated Dec): Paid card + customer left, bill summary right; details fade in
// (keyframes from get_motion_context, 2.5s timeline — played once here; see checkout.css).
import { Line } from './parts'
import { HeldRow } from '../HeldOrdersModal'

const img = {
  illus: "/figma/7ba48320-f0c8-4c5d-a7ce-a43e009dfe21.svg",
  check: "/figma/efe5b151-bec7-4ffa-9f09-1fbd7f5e5c64.svg",
  copy: "/figma/74b48bef-f9a8-4f64-9e89-7ce8d6422a5a.svg",
  user: "/figma/c698660a-ccd1-4f68-a725-5c9d6179c6d1.svg",
  line: "/figma/15b314d3-a3eb-4fd2-ac8e-96ea393d7d1e.svg",
}

type Item = { qty: number; name: string; rate: string; price: string; was?: string }
const ITEMS: Item[] = [
  { qty: 2, name: 'Amul Taaza Milk · 1 L', rate: '₹68 / L', price: '₹136' },
  { qty: 2, name: 'Amul Masti Dahi · 400 g', rate: '₹112.50 / kg', price: '₹90', was: '₹120' },
  { qty: 1, name: 'Amul Butter · 100 g', rate: '₹580 / kg', price: '₹58' },
]
type Row = { label: string; value: string; green?: boolean }
const TOTALS: Row[] = [
  { label: 'Items total', value: '₹1,745' },
  { label: 'Product Discount', value: '−₹30', green: true },
  { label: 'Flat Discount', value: '−₹15', green: true },
  { label: 'GST included', value: '₹6.21' },
]

/** 04b left column (Figma 5300:120935): white Paid card, illustration + amount + status, time, order ID. */
function PaidCard({ method, amount }: { method: string; amount: string }) {
  return (
    <div className="bg-white border border-[#e4e4e4] flex flex-col items-center px-[20px] py-[24px] rounded-[20px] w-full">
      <div className="flex flex-col gap-[8px] items-center">
        <div className="h-[96px] relative w-[120px]">
          <img alt="" className="co-illus absolute block h-[96px] left-0 top-0 w-[120px]" src={img.illus} />
          <img alt="" className="co-check absolute block left-[66px] size-[40px] top-[48px]" src={img.check} />
        </div>
        <div className="co-fade flex flex-col font-semibold gap-[8px] items-center text-center">
          <p className="leading-none text-[40px] text-black tracking-[-1.2px]">{amount}</p>
          <p className="leading-[1.2] text-[#01ae0f] text-[16px] tracking-[-0.32px]">Bill paid · {method}</p>
        </div>
        <p className="co-fade font-medium leading-[1.2] text-[#939393] text-[12px] text-center tracking-[-0.24px] whitespace-nowrap">11 Nov at 10:42 AM</p>
        <div className="co-fade bg-[rgba(38,31,142,0.1)] flex gap-[8px] items-center px-[8px] py-[4px] rounded-[40px]">
          <p className="font-normal leading-[normal] text-[#261f8e] text-[12px] whitespace-nowrap">Order ID : 2026072700001</p>
          <img alt="" className="block size-[14px]" src={img.copy} />
        </div>
      </div>
    </div>
  )
}

function CustomerBlock() {
  return (
    <div className="flex flex-col gap-[8px] items-start w-full">
      <p className="font-medium leading-[1.1] text-[#2c2c2c] text-[14px] tracking-[-0.14px] w-full">Customer</p>
      <div className="border border-[#dbdbdb] flex items-center justify-between p-[8px] rounded-[20px] w-full">
        <div className="flex gap-[4px] items-center">
          <img alt="" className="block size-[30px] m-[4px]" src={img.user} />
          <div className="flex flex-col gap-[4px] items-start leading-[1.2] whitespace-nowrap">
            <p className="font-medium text-[#261f8e] text-[16px] tracking-[-0.16px]">Rahul Kumar</p>
            <p className="font-normal text-[#9f9f9f] text-[12px] tracking-[-0.12px]">+91 98450 12345</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Summary({ method }: { method: string }) {
  return (
    <div className="co-details flex flex-[1_0_0] flex-col gap-[16px] items-center min-w-px">
      <div className="bg-white border border-[#ececec] flex flex-col gap-[10px] items-start overflow-clip px-[16px] py-[14px] rounded-[15px] w-full">
        <p className="font-medium leading-[normal] text-[#2c2c2c] text-[14px] tracking-[-0.35px] w-full">8 items · 12 qty</p>
        {ITEMS.map(it => (
          <div key={it.name} className="flex gap-[10px] items-center overflow-clip py-[4px] w-full">
            <span className="bg-[#edecec] flex flex-col items-center px-[8px] py-[4px] rounded-[16px] shrink-0 w-[34px] font-medium leading-[normal] text-[#7a7a7a] text-[12px] whitespace-nowrap">{it.qty}x</span>
            <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
              <p className="font-medium text-[#2c2c2c] text-[13px]">{it.name}</p>
              <p className="font-normal text-[#8a8989] text-[12px]">{it.rate}</p>
            </div>
            <div className="flex flex-col gap-[2px] items-end leading-[normal] shrink-0 whitespace-nowrap">
              {it.was && <p className="font-normal line-through text-[#8a8989] text-[11px]">{it.was}</p>}
              <p className={`font-medium text-[13px] ${it.was ? 'text-[#01960f]' : 'text-[#2c2c2c]'}`}>{it.price}</p>
            </div>
          </div>
        ))}
        <p className="font-normal leading-[normal] text-[#8a8989] text-[12px] whitespace-nowrap">+ 5 more items</p>
        <Line src={img.line} />
        {TOTALS.map(r => (
          <div key={r.label} className={`flex font-normal gap-[8px] items-start leading-[normal] text-[13px] w-full ${r.green ? 'text-[#01960f]' : ''}`}>
            <p className={`flex-[1_0_0] min-w-px tracking-[-0.325px] ${r.green ? '' : 'text-[#8a8989]'}`}>{r.label}</p>
            <p className={`shrink-0 whitespace-nowrap ${r.green ? '' : 'text-[#2c2c2c]'}`}>{r.value}</p>
          </div>
        ))}
        <Line src={img.line} />
        <div className="flex flex-col gap-[8px] items-start leading-[normal] w-full">
          <div className="flex font-semibold gap-[8px] items-start text-[#2c2c2c] text-[16px] w-full">
            <p className="flex-[1_0_0] min-w-px">Total paid</p>
            <p className="shrink-0 whitespace-nowrap">₹1,700</p>
          </div>
          <p className="font-normal text-[#8a8989] text-[12px] tracking-[-0.3px] whitespace-nowrap">Paid by {method}</p>
        </div>
      </div>
    </div>
  )
}

/** Quick bill (amount only, no items): same pop-up, the summary card shows the amount and note instead of item lines. */
type QuickPaid = { amount: string; note?: string }

function QuickSummary({ method, quick }: { method: string; quick: QuickPaid }) {
  return (
    <div className="co-details flex flex-[1_0_0] flex-col gap-[16px] items-center min-w-px">
      <div className="bg-white border border-[#ececec] flex flex-col gap-[8px] items-start overflow-clip px-[16px] py-[16px] rounded-[15px] w-full">
        <p className="font-medium leading-[normal] text-[#2c2c2c] text-[14px] tracking-[-0.35px] w-full">Quick bill · no items</p>
        {quick.note && <p className="font-normal leading-[1.3] text-[#8a8989] text-[13px] w-full">Note: {quick.note}</p>}
        <Line src={img.line} />
        <div className="flex flex-col gap-[8px] items-start leading-[normal] w-full">
          <div className="flex font-semibold gap-[8px] items-start text-[#2c2c2c] text-[16px] w-full">
            <p className="flex-[1_0_0] min-w-px">Total paid</p>
            <p className="shrink-0 whitespace-nowrap">{quick.amount}</p>
          </div>
          <p className="font-normal text-[#8a8989] text-[12px] tracking-[-0.3px] whitespace-nowrap">Paid by {method}</p>
        </div>
      </div>
    </div>
  )
}

/** Bill paid body. `onHeld`: the orders-on-hold row under the receipt (mobile O12r), shown only when bills are on hold. */
export default function BillPaidBody({ method, quick, onHeld }: { method: string; quick?: QuickPaid; onHeld?: () => void }) {
  return (
    <div className="flex gap-[28px] items-start overflow-clip w-full">
      <div className="flex flex-col gap-[24px] shrink-0 w-[340px]">
        <PaidCard method={method} amount={quick?.amount ?? '₹1,700'} />
        {onHeld && <HeldRow onOpen={onHeld} />}
        <CustomerBlock />
      </div>
      {quick ? <QuickSummary method={method} quick={quick} /> : <Summary method={method} />}
    </div>
  )
}

export const PAID_ICONS = {
  download: "/figma/2c8d78db-0ad8-4394-b980-94b66243b957.svg",
  print: "/figma/525712ba-e818-421a-beef-e1ea7f743366.svg",
}
