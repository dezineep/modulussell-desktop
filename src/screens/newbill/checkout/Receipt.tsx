/** @jsxImportSource react */ // the bill prints the same in every app language
// The 3-inch bill as it prints (Figma 3275:38176).
import DottedLine from '../../../components/ui/DottedLine'

const LINES: [string, number, number][] = [
  ['Amul Taaza Milk 1 L', 2, 68], ['Amul Masti Dahi 400 g', 2, 60], ['Amul Butter 100 g', 1, 58], ['Tata Tea Gold 1 kg', 1, 590],
  ['Bengali Rasgulla 1 kg', 1, 340], ['Sugar 5 kg', 1, 245], ['Parle-G 100 g', 3, 10], ['Fortune Sunflower Oil 1 L', 1, 226],
]
/** Optional per-bill receipt values (defaults = the 04c checkout bill). Used by Orders 06c. */
export type ReceiptInfo = { billNo: string; dateTime: string; customer: string; total: string; lines: [string, number, number][] }
const DEFAULT_RECEIPT: ReceiptInfo = { billNo: 'B-2042', dateTime: '23/11/2026 · 3:04 pm', customer: 'Rahul Kumar', total: '₹1,700', lines: LINES }
const SUMS: [string, string, boolean?][] = [['Gross amount', '1,745'], ['Product discount', '−30'], ['Flat discount', '−15'], ['GST included', '6.21', true]]

const Dash = () => <DottedLine />
const Pair = ({ l, r, className = 'font-normal text-[#222] text-[9px]' }: { l: string; r: string; className?: string }) => (
  <div className={`flex items-start justify-between leading-[normal] overflow-clip w-full whitespace-nowrap ${className}`}><p>{l}</p><p className="text-right">{r}</p></div>
)
const Cols = ({ c, className }: { c: (string | number)[]; className: string }) => (
  <div className={`flex gap-[4px] items-start leading-[normal] overflow-clip text-[#222] text-[9px] w-full ${className}`}>
    <p className="shrink-0 w-[14px]">{c[0]}</p>
    <p className="flex-[1_0_0] min-w-px">{c[1]}</p>
    <p className="shrink-0 text-right w-[24px]">{c[2]}</p>
    <p className="shrink-0 text-right w-[36px]">{c[3]}</p>
    <p className="shrink-0 text-right w-[40px]">{c[4]}</p>
  </div>
)

export default function Receipt({ receipt }: { receipt?: Partial<ReceiptInfo> }) {
  const r = { ...DEFAULT_RECEIPT, ...receipt }
  return (
    <div className="bg-white border border-[#ececf1] flex flex-col gap-[8px] items-start overflow-clip px-[16px] py-[16px] rounded-[4px] w-[272px]">
      <p className="font-medium leading-[normal] text-[11px] text-black text-center w-full">Store M17 test</p>
      <div className="font-normal leading-[normal] text-[#555] text-[9px] text-center w-full"><p>English Bazar, Malda 732101</p><p>West Bengal · +91 90000 12345</p></div>
      <Dash />
      <Pair l={`Bill No: ${r.billNo}`} r={r.dateTime} />
      <Pair l={`Customer: ${r.customer}`} r="+91 98450 12345" />
      <Dash />
      <Cols className="font-medium" c={['SN', 'Items', 'Qty', 'Rate', 'Amt']} />
      <Dash />
      {r.lines.map(([name, q, rate], i) => <Cols key={name} className="font-normal" c={[i + 1, name, q, rate, q * rate]} />)}
      <Dash />
      {SUMS.map(([l, r, grey]) => <Pair key={l} l={l} r={r} className={`font-normal text-[9px] ${grey ? 'text-[#777]' : 'text-[#222]'}`} />)}
      <Dash />
      <Pair l="TOTAL" r={r.total} className="font-medium text-[11px] text-black" />
      <div className="font-normal leading-[normal] text-[#333] text-[9px] text-center w-full"><p>Rupees: One Thousand Seven Hundred Only</p><p>Paid by UPI</p></div>
      <p className="font-normal leading-[normal] text-[#555] text-[9px] text-center w-full">Thank you… Visit again</p>
      <Dash />
      <p className="font-medium leading-[normal] text-[9px] text-black text-center w-full">Modulus Sell</p>
    </div>
  )
}
