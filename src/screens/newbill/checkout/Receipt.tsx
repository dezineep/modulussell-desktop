/** @jsxImportSource react */ // the bill prints the same in every app language
// The 3-inch bill as it prints (Figma 3275:38176).
import DottedLine from '../../../components/ui/DottedLine'
import { useActiveStore } from '../../../data/activeStore'
import { NO_PAYMENT, creditDue, splitLines } from '../payments'
import { hasTime } from '../../../data/today'
import { useSettingsState } from '../../settings/settingsState'
import type { PaidBill } from './BillPaid'

const LINES: [string, number, number][] = [
  ['Amul Taaza Milk 1 L', 2, 68], ['Amul Masti Dahi 400 g', 2, 60], ['Amul Butter 100 g', 1, 58], ['Tata Tea Gold 1 kg', 1, 590],
  ['Bengali Rasgulla 1 kg', 1, 340], ['Sugar 5 kg', 1, 245], ['Parle-G 100 g', 3, 10], ['Fortune Sunflower Oil 1 L', 1, 226],
]
/** A sample order's receipt (Orders 06c); the parts not given are the 04c checkout bill's. A bill made here prints itself. */
export type ReceiptInfo = { billNo: string; dateTime: string; customer: string; total: string; lines: [string, number, number][] }
const DEFAULT_RECEIPT: ReceiptInfo = { billNo: 'B-2042', dateTime: '23/11/2026 · 3:04 pm', customer: 'Rahul Kumar', total: '₹1,700', lines: LINES }
const SUMS: [string, string, boolean?][] = [['Gross Amount', '1,745'], ['Product discount', '−30'], ['Flat discount', '−15'], ['CGST included', '3.11', true], ['SGST included', '3.11', true]]

const Dash = () => <DottedLine />
const Pair = ({ l, r, className = 'font-normal text-neutral-920 text-micro' }: { l: string; r: string; className?: string }) => (
  <div className={`flex items-start justify-between leading-[normal] overflow-clip w-full whitespace-nowrap ${className}`}><p>{l}</p><p className="text-right">{r}</p></div>
)
const Cols = ({ c, className }: { c: (string | number)[]; className: string }) => (
  <div className={`flex gap-[4px] items-start leading-[normal] overflow-clip text-neutral-920 text-micro w-full ${className}`}>
    <p className="shrink-0 w-[14px]">{c[0]}</p>
    <p className="flex-[1_0_0] min-w-px">{c[1]}</p>
    <p className="shrink-0 text-right w-[24px]">{c[2]}</p>
    <p className="shrink-0 text-right w-[36px]">{c[3]}</p>
    <p className="shrink-0 text-right w-[40px]">{c[4]}</p>
  </div>
)

const SMALL = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const UNITS: [number, string][] = [[1e7, 'Crore'], [1e5, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]
/** 1700 → "One Thousand Seven Hundred" */
function spell(n: number): string {
  const u = UNITS.find(([v]) => n >= v)
  if (u) return [spell(Math.floor(n / u[0])), u[1], spell(n % u[0])].filter(Boolean).join(' ')
  return n < 20 ? SMALL[n] : [TENS[Math.floor(n / 10)], SMALL[n % 10]].filter(Boolean).join(' ')
}
const plain = (s = '') => s.replace('₹', '')

/** What prints for one bill, whichever kind it is */
function printed(receipt?: Partial<ReceiptInfo>, bill?: PaidBill) {
  if (!bill) {
    const r = { ...DEFAULT_RECEIPT, ...receipt }
    return { ...r, phone: '+91 98450 12345', lines: r.lines.map(([name, qty, rate]) => [name, qty, rate, qty * rate] as (string | number)[]), sums: SUMS, words: 'One Thousand Seven Hundred', paid: 'Paid by UPI', ways: [] }
  }
  const { at } = bill, toPay = `To pay by ${creditDue(at)}`, total = `₹${bill.amount.toLocaleString('en-IN')}`
  // each way of a split, and what the customer still has to pay
  const ways = bill.method === 'Pay later' && !bill.settled ? [{ label: toPay, value: total }] : splitLines(bill.split, at, bill.settled).map(w => (w.due ? { ...w, label: toPay } : w))
  return {
    billNo: bill.id, dateTime: `${at.toLocaleDateString('en-GB')}${hasTime(at) ? ` · ${at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : ''}`,
    customer: bill.customer?.name ?? 'Walk-in', phone: bill.customer?.phone ?? '', total,
    lines: bill.lines.length ? bill.lines.map(l => [l.name, l.chip.replace(/x$/, ''), plain(l.rate).replace(/ \/ kg$/, ''), plain(l.price)]) : [[bill.note ?? 'Quick bill', 1, plain(`${bill.amount}`), plain(`${bill.amount}`)]],
    sums: bill.rows.map((x): [string, string, boolean?] => [x.label, plain(x.value), x.label.includes('GST')]),
    words: spell(Math.round(bill.amount)) || 'Zero', ways, paid: ways.length ? '' : bill.settled ? 'Dues paid' : bill.method === NO_PAYMENT ? bill.method : `Paid by ${bill.method}${bill.payRef ? ` · ${bill.payRef}` : ''}`,
  }
}

export default function Receipt({ receipt, bill }: { receipt?: Partial<ReceiptInfo>; bill?: PaidBill }) {
  const r = printed(receipt, bill), store = useActiveStore()
  const { storeDetails, address: a, docs, printBill } = useSettingsState()
  return (
    <div className="bg-surface border border-neutral-120 flex flex-col gap-[8px] items-start overflow-clip px-[16px] py-[16px] rounded-[4px] w-[272px]">
      <p className="font-medium leading-[normal] text-caption-plus text-ink text-center w-full">{storeDetails.businessName || store.name}</p>
      <div className="font-normal leading-[normal] text-neutral-740 text-micro text-center w-full"><p>{a.shopNo}, {a.road}, {a.city} {a.pincode}</p><p>{a.state} · {storeDetails.contactPhone}</p>{printBill.showGstin && docs.gstin && <p>GSTIN: {docs.gstin}</p>}</div>
      <Dash />
      <Pair l={`Bill No: ${r.billNo}`} r={r.dateTime} />
      <Pair l={`Customer: ${r.customer}`} r={r.phone} />
      <Dash />
      <Cols className="font-medium" c={['SN', 'Items', 'Qty', 'Rate', 'Amt']} />
      <Dash />
      {r.lines.map((l, i) => <Cols key={i} className="font-normal" c={[i + 1, ...l]} />)}
      <Dash />
      {r.sums.map(([l, r, grey]) => <Pair key={l} l={l} r={r} className={`font-normal text-micro ${grey ? 'text-tertiary' : 'text-neutral-920'}`} />)}
      <Dash />
      <Pair l="Net Amount" r={r.total} className="font-medium text-caption-plus text-ink" />
      {r.ways.map(w => <Pair key={w.label} l={w.label} r={w.value} />)}
      <div className="font-normal leading-[normal] text-neutral-860 text-micro text-center w-full"><p>Rupees: {r.words} Only</p>{r.paid && <p>{r.paid}</p>}</div>
      <p className="font-normal leading-[normal] text-neutral-740 text-micro text-center w-full">Thank you… Visit again</p>
      <Dash />
      <p className="font-medium leading-[normal] text-micro text-ink text-center w-full">Modulus Sell</p>
    </div>
  )
}
