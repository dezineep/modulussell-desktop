// 04c · Print bill pop-up body (Figma 3275:38176): 3-inch receipt preview + paper size / print preference radios.
import { Fragment, useState } from 'react'
import { Line, Radio } from './parts'
import { useKeys } from '../parts'
import Receipt from './Receipt'
import { billNow, type PaidBill } from './BillPaid'
import { billById } from '../../../data/bills'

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

function Preview({ paper, bill }: { paper: Paper; bill: PaidBill }) {
  return (
    <div className="bg-neutral-60 flex flex-col gap-[8px] items-center overflow-clip p-[24px] rounded-[15px] w-[420px] h-[550px] shrink-0">
      <div className="slim-scrollbar min-h-0 overflow-y-auto"><Receipt bill={bill} /></div>
      <p className="font-normal leading-[normal] text-tertiary text-body-small text-center whitespace-nowrap">Preview · {PREVIEW_LABEL[paper]}</p>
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
      <p className="font-medium leading-[normal] text-body-large text-black whitespace-nowrap mb-[8px]">{title}</p>
      {options.map((o, i) => (
        <Fragment key={o.id}>
          {i > 0 && <Line src={img.separator} />}
          <button onClick={() => onChange(o.id)} className={`flex gap-[8px] items-center overflow-clip p-[8px] w-full text-left cursor-pointer rounded-[12px] ${hi === i ? 'bg-brand-tint' : ''}`}>
            <Radio on={value === o.id} />
            <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[normal] min-w-px whitespace-nowrap">
              <p className="font-medium text-body-medium text-black">{o.title}</p>
              <p className="font-normal text-tertiary text-body-small">{o.caption}</p>
            </div>
          </button>
        </Fragment>
      ))}
      {children}
    </div>
  )
}

/** `bill`: as it was made; after a return the bill as it stands now prints */
export default function PrintBillBody({ bill: made }: { bill: PaidBill }) {
  const saved = billById(made.id), bill = saved ? billNow(saved) : made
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
      <Preview paper={paper} bill={bill} />
      <div className="flex flex-col gap-[24px] items-start w-[380px]">
        <RadioGroup title="Bill paper size" options={PAPER} value={paper} onChange={setPaper} hi={hi} />
        <RadioGroup title="Print preference" options={PREF} value={pref} onChange={setPref} hi={hi - PAPER.length}>
          <p className="font-normal leading-[normal] text-tertiary text-body-small w-full">{'You can change this later in Settings › Print & bill.'}</p>
        </RadioGroup>
      </div>
    </div>
  )
}
