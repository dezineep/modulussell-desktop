// Right column of the Checkout pop-up: 03c/03d single payment, 03e split payment, 04 UPI QR inline.
import TabSwitcher from '../../../components/ui/TabSwitcher'
import { Fragment } from 'react'
import Button from '../../../components/ui/Button'
import { Card, IMG, Line, MethodLabel, Radio, SectionTitle } from './parts'

export type Method = 'upi1' | 'upi2' | 'cash' | 'card'
type Option = { id: Method; icon: string; title: string; caption: string; badge?: string }

const UPI: Option[] = [
  { id: 'upi1', icon: IMG.qr, title: '7578145126@ybl', caption: 'PhonePe · personal UPI', badge: 'Default' },
  { id: 'upi2', icon: IMG.qr, title: 'rahulstores@okhdfcbank', caption: 'Google Pay · business UPI' },
]
const RECORD: Option[] = [
  { id: 'cash', icon: IMG.cash, title: 'Cash', caption: 'We show the change to return' },
  { id: 'card', icon: IMG.card, title: 'Card', caption: 'Swipe on your own card machine' },
]
export const isUpi = (m: Method) => m === 'upi1' || m === 'upi2'
export const upiId = (m: Method) => UPI.find(u => u.id === m)?.title ?? UPI[0].title

const Title = () => <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">Payment method</p>

const MODES = ['single', 'split'] as const
const Tabs = ({ split, onChange }: { split: boolean; onChange: (split: boolean) => void }) => (
  <TabSwitcher tabs={MODES} value={split ? 'split' : 'single'} onChange={m => onChange(m === 'split')}
    label={m => (m === 'split' ? 'Split payment' : 'Single payment')} />
)

function OptionList({ options, value, onChange }: { options: Option[]; value: Method; onChange: (m: Method) => void }) {
  return options.map((o, i) => (
    <Fragment key={o.id}>
      {i > 0 && <Line />}
      <button onClick={() => onChange(o.id)} className="flex items-center justify-between w-full text-left cursor-pointer">
        <MethodLabel icon={o.icon} title={o.title} caption={o.caption} badge={o.badge} />
        <Radio on={value === o.id} />
      </button>
    </Fragment>
  ))
}

/** 03c (UPI selected) / 03d (Cash or Card selected). */
export function SinglePayment({ method, onMethod, onSplit, onCollect }: { method: Method; onMethod: (m: Method) => void; onSplit: () => void; onCollect: () => void }) {
  return (
    <div className="flex flex-col gap-[16px] items-start w-full">
      <Title />
      <div className="flex flex-col gap-[16px] items-start w-full">
        <Tabs split={false} onChange={s => s && onSplit()} />
        <div className="flex flex-col gap-[4px] items-start w-full">
          <SectionTitle title="UPI · paid to you directly" />
          <div className="flex flex-col gap-[8px] items-start w-full">
            <Card>
              <OptionList options={UPI} value={method} onChange={onMethod} />
              <Line />
              <div className="flex font-medium gap-[12px] items-center leading-[normal] text-[#261f8e] w-full">
                <p className="h-[24px] shrink-0 text-[20px] text-center w-[22px]">+</p>
                <p className="text-[14px] whitespace-nowrap">Add another UPI ID</p>
              </div>
            </Card>
            <div className="bg-[rgba(64,64,64,0.05)] p-[8px] rounded-[15px] w-full">
              <p className="font-normal text-[#404040] text-[12px] tracking-[-0.3px] leading-[1.4]">
                <span className="text-[rgba(64,64,64,0.68)]">{'These QRs can’t confirm on their own — you check your UPI app and mark it paid. Card without a machine needs Digital Payments. '}</span>
                <span className="font-semibold">Turn on Digital Payments</span>
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-[4px] items-start w-full">
          <SectionTitle title="Record payment" aside="You collect · Sell records it" />
          <Card><OptionList options={RECORD} value={method} onChange={onMethod} /></Card>
        </div>
      </div>
      <Button className="w-full" onClick={onCollect}>{isUpi(method) ? 'Show UPI QR · ₹1,700' : 'Received ₹1,700'}</Button>
    </div>
  )
}

type Part = { icon: string; title: string; caption: string; amount: number; gap: number }
export const SPLIT: Part[] = [
  { icon: IMG.qr, title: 'UPI QR', caption: 'Paid to you directly · check your UPI app', amount: 900, gap: 8 },
  { icon: IMG.card, title: 'Card', caption: 'Swipe on your own card machine', amount: 500, gap: 12 },
  { icon: IMG.cash, title: 'Cash', caption: 'We show the change next', amount: 300, gap: 12 },
]

/** 03e — split payment across UPI QR, Card and Cash. */
export function SplitPayment({ onSingle, onUse }: { onSingle: () => void; onUse: () => void }) {
  return (
    <div className="flex flex-col gap-[16px] items-start w-full">
      <Title />
      <div className="flex flex-col gap-[16px] items-start w-full">
        <Tabs split onChange={s => !s && onSingle()} />
        <div className="bg-white border border-[#e4e4e4] flex flex-col gap-[10px] items-start p-[14px] rounded-[12px] w-full">
          <div className="flex items-center w-full">
            <p className="flex-[1_0_0] font-normal leading-[normal] min-w-px text-[#4d4d4d] text-[16px]">₹1,700 of ₹1,700 added</p>
            <span className="bg-[rgba(1,174,15,0.1)] px-[8px] py-[4px] rounded-[33px] font-normal leading-[normal] text-[#01ae0f] text-[10px] whitespace-nowrap">All set</span>
          </div>
          <div className="bg-[#01ae0f] h-[6px] rounded-[3px] w-full" />
        </div>
        <div className="flex flex-col gap-[16px] items-start w-full">
          {SPLIT.map((p, i) => (
            <Fragment key={p.title}>
              <div className="flex gap-[12px] items-center w-full">
                <MethodLabel icon={p.icon} title={p.title} caption={p.caption} gap={p.gap} />
                <label className={`bg-white border flex gap-[6px] items-center leading-[normal] px-[14px] py-[12px] rounded-[20px] shrink-0 text-[16px] w-[120px] ${i === 0 ? 'border-[#261f8e]' : 'border-[#bdbdbd]'}`}>
                  <span className="font-normal text-[#8f8f8f]">₹</span>
                  <input defaultValue={p.amount} inputMode="numeric" className="font-medium text-black w-full min-w-0 outline-none bg-transparent p-0" />
                </label>
              </div>
              {i === 0 && <Line />}
            </Fragment>
          ))}
        </div>
        <div className="bg-[rgba(38,31,142,0.05)] p-[8px] rounded-[15px] w-full font-normal leading-[1.6] text-[#261f8e] text-[12px] tracking-[-0.3px] whitespace-pre-wrap">
          <p>Sell collects one by one</p>
          {SPLIT.map((p, i) => <p key={p.title}>{`${i + 1}  ${p.title} · ₹${p.amount}${i === SPLIT.length - 1 ? ' — check each one and mark it received' : ''}`}</p>)}
        </div>
      </div>
      <Button className="w-full" onClick={onUse}>Use Split Payment</Button>
    </div>
  )
}

// UPI QR mock (Figma 3266:37890): 21×21 modules, 8.2px each on an 8.4px pitch, 4px quiet zone.
const QR_ROWS = [
  '111111101000001111111', '100000111001101000001', '101110100101001011101', '101110101100101011101',
  '101110101100101011101', '100000101001001000001', '111111101010011111111', '011000000111000010000',
  '100111111110000011010', '010010110011000111101', '000011100000000010001', '000000101011100010000',
  '010011100110110110011', '111110011101100110001', '111111110100100100001', '100000101011010001100',
  '101110100000001011000', '101110100011010001001', '101110111011000011100', '100000100111101011100',
  '111111111001111100001',
]

function QrMock() {
  return (
    <div className="bg-white relative shrink-0 size-[180px]">
      {QR_ROWS.flatMap((row, y) => [...row].map((c, x) => c === '1' &&
        <div key={`${x}-${y}`} className="absolute bg-[#111] size-[8.2px]" style={{ left: 4 + x * 8.4, top: 4 + y * 8.4 }} />))}
    </div>
  )
}

/** 04 — UPI QR shown inline in the right column. */
export function UpiQr({ payTo, amount, onBack, onCancel, onReceived }: { payTo: string; amount: string; onBack: () => void; onCancel: () => void; onReceived: () => void }) {
  return (
    <div className="flex flex-col gap-[16px] items-start w-full">
      <div className="flex gap-[8px] items-center overflow-clip w-full">
        <button onClick={onBack} aria-label="Back" className="cursor-pointer shrink-0"><img alt="" className="block size-[18px] rotate-180" src={IMG.back} /></button>
        <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
          <p className="font-medium text-[14px] text-black">Scan to Pay · UPI</p>
          <p className="font-normal text-[#8b8b8b] text-[12px]">Paying to {payTo}</p>
        </div>
        <button onClick={onBack} className="font-medium leading-[normal] text-[#352bca] text-[14px] whitespace-nowrap cursor-pointer">Change</button>
      </div>
      <div className="flex flex-col gap-[16px] items-start w-full">
        <div className="flex flex-col gap-[10px] items-center p-[16px] rounded-[20px] w-full">
          <QrMock />
          <p className="font-normal leading-[1.2] text-[#6b6b6b] text-[11px] tracking-[-0.22px] whitespace-nowrap">GPay · PhonePe · Paytm · any UPI app</p>
          <p className="bg-[rgba(38,31,142,0.06)] px-[12px] py-[8px] rounded-[30px] font-medium leading-[1.2] text-[#261f8e] text-[12px] tracking-[-0.24px] whitespace-nowrap">Check your UPI app before confirming</p>
        </div>
        <p className="bg-[rgba(38,31,142,0.05)] p-[8px] rounded-[15px] w-full font-normal leading-[1.4] text-[#261f8e] text-[12px] tracking-[-0.3px]">
          {'This QR can’t confirm on its own. Mark it paid only after you see '}{amount} in your UPI app or SMS.
        </p>
      </div>
      <div className="flex gap-[8px] items-start w-full">
        <Button variant="secondary" size="md" fill onClick={onCancel}>Cancel payment</Button>
        <Button size="md" fill onClick={onReceived}>Received · {amount}</Button>
      </div>
    </div>
  )
}
