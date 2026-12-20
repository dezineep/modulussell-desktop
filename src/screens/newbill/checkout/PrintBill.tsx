// 04c · Print bill pop-up body (Figma 3275:38176): 3-inch receipt preview + paper size / print preference radios.
import { Fragment, useState } from 'react'
import { Line, Radio } from './parts'
import { useKeys } from '../parts'
import DottedLine from '../../../components/ui/DottedLine'

const img = {
  dashed: "/figma/4f347db5-26fa-407b-bb45-0f72725b59ef.svg",
  separator: "/figma/b18c6db0-da9a-477f-b795-125fbb7b3abe.svg",
}

type Paper = 'a4' | '2in' | '3in'
type Pref = 'ask' | 'always'
type Choice<T> = { id: T; title: string; caption: string }
const PAPER: Choice<Paper>[] = [
  { id: 'a4', title: 'A4', caption: 'Regular office printer' },
  { id: '2in', title: '2 inch', caption: '58 mm thermal printer' },
  { id: '3in', title: '3 inch', caption: '80 mm thermal printer' },
]
const PREF: Choice<Pref>[] = [
  { id: 'ask', title: 'Ask every time', caption: 'Show this pop-up after each bill' },
  { id: 'always', title: 'Always print', caption: 'Print straight away with these settings' },
]
const PREVIEW_LABEL: Record<Paper, string> = { a4: 'A4 paper', '2in': '2 inch (58 mm) thermal paper', '3in': '3 inch (80 mm) thermal paper' }

// --- receipt preview -------------------------------------------------------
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

function Preview({ paper, r }: { paper: Paper; r: ReceiptInfo }) {
  return (
    <div className="bg-[#f6f6f8] flex flex-col gap-[8px] items-center overflow-clip p-[24px] rounded-[15px] w-[420px] h-[550px] shrink-0">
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
      <p className="font-normal leading-[normal] text-[#777] text-[12px] text-center whitespace-nowrap">Preview · {PREVIEW_LABEL[paper]}</p>
    </div>
  )
}

// --- settings ----------------------------------------------------------------
function RadioGroup<T extends string>({ title, options, value, onChange, hi, children }: {
  title: string; options: Choice<T>[]; value: T; onChange: (v: T) => void
  /** option the ↑ ↓ keys are on (-1: none in this group) */
  hi: number
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-[4px] items-start overflow-clip w-full">
      <p className="font-medium leading-[normal] text-[16px] text-black whitespace-nowrap mb-[8px]">{title}</p>
      {options.map((o, i) => (
        <Fragment key={o.id}>
          {i > 0 && <Line src={img.separator} />}
          <button onClick={() => onChange(o.id)} className={`flex gap-[8px] items-center overflow-clip p-[8px] w-full text-left cursor-pointer rounded-[12px] ${hi === i ? 'bg-[#eeedfb]' : ''}`}>
            <Radio on={value === o.id} />
            <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[normal] min-w-px whitespace-nowrap">
              <p className="font-medium text-[14px] text-black">{o.title}</p>
              <p className="font-normal text-[#777] text-[12px]">{o.caption}</p>
            </div>
          </button>
        </Fragment>
      ))}
      {children}
    </div>
  )
}

export default function PrintBillBody({ receipt }: { receipt?: Partial<ReceiptInfo> } = {}) {
  const [paper, setPaper] = useState<Paper>('3in')
  const [pref, setPref] = useState<Pref>('ask')
  // ↑ ↓ walk all five options (paper sizes, then preferences) and pick the one they land on, like radio buttons
  const [hi, setHi] = useState(PAPER.findIndex(o => o.id === paper))
  const move = (d: number) => (e: KeyboardEvent) => {
    e.preventDefault()
    const n = Math.max(0, Math.min(PAPER.length + PREF.length - 1, hi + d))
    setHi(n)
    if (n < PAPER.length) setPaper(PAPER[n].id)
    else setPref(PREF[n - PAPER.length].id)
  }
  useKeys({ ArrowDown: move(1), ArrowUp: move(-1) })
  return (
    <div className="flex gap-[24px] items-start overflow-clip w-full">
      <Preview paper={paper} r={{ ...DEFAULT_RECEIPT, ...receipt }} />
      <div className="flex flex-col gap-[24px] items-start w-[380px]">
        <RadioGroup title="Bill paper size" options={PAPER} value={paper} onChange={setPaper} hi={hi} />
        <RadioGroup title="Print preference" options={PREF} value={pref} onChange={setPref} hi={hi - PAPER.length}>
          <p className="font-normal leading-[normal] text-[#777] text-[12px] w-full">{'You can change this later in Settings › Print & bill.'}</p>
        </RadioGroup>
      </div>
    </div>
  )
}
