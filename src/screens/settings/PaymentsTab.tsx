// 17 · Payments (Figma 3160:32507) — Razorpay Connected status + Manage on Razorpay links.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import { UpiArt } from '../../components/ui/EmptyArt'
import EmptyState from '../../components/ui/EmptyState'
import { longDay } from '../../data/today'
import { patchSettings, useSettingsState } from './settingsState'

const A = {
  razorpayLogo: '/figma/st-8ee1097a9bff5683.svg',
  statusTick: '/figma/st-0df2c3832c451145.svg',
  infoCircle: '/figma/st-d09b363b4ccfd250.svg',
  creditCard: '/figma/st-ea4644982fe3556a.svg',
  receiptDollar: '/figma/st-41e7d72feb5409e8.svg',
  moneyReceive: '/figma/st-c1fbc620b3dfdc79.svg',
  identityCard: '/figma/st-90ecab6db3d71601.svg',
  arrowUpRight: '/figma/st-d93096272beb4fd4.svg',
}

const MANAGE_ROWS = [
  {
    icon: A.creditCard,
    title: 'Payment methods',
    subtitle: 'See UPI, cards and net banking on your account',
  },
  {
    icon: A.receiptDollar,
    title: 'Payments & refunds',
    subtitle: 'See every online payment and issue refunds',
  },
  {
    icon: A.moneyReceive,
    title: 'Settlements',
    subtitle: 'See the money Razorpay sent to your bank',
  },
  {
    icon: A.identityCard,
    title: 'Account, bank & KYC',
    subtitle: 'Update bank account, GST and KYC documents',
  },
]

export default function PaymentsTab({
  onToast,
}: {
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { profile, storeDetails: { razorpay } } = useSettingsState()
  const [opening, setOpening] = useState(false)

  const firstName = profile.fullName.split(/\s+/)[0] || 'Souradeep'

  const openDashboard = (section?: string) => {
    setOpening(true)
    setTimeout(() => setOpening(false), 700)
    onToast({
      title: section ? `Opening Razorpay · ${section}` : 'Opening Razorpay Dashboard',
      detail: 'Connected BUY online store account',
    })
  }

  /** Prototype: Razorpay's own sign-in page comes here */
  const connect = () => {
    patchSettings(p => ({ ...p, storeDetails: { ...p.storeDetails, razorpay: longDay().replace(',', '') } }))
    onToast({ title: 'Razorpay connected', detail: 'Customers can now pay online on your BUY store' })
  }

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-heading-h2 text-ink leading-[normal]">Payments</h2>
          <p className="font-normal text-body-small text-placeholder leading-[normal]">
            Online payments on your BUY store, through Razorpay
          </p>
        </div>
      </div>

      {!razorpay ? (
        <EmptyState art={<UpiArt />} title="Accept online payments on your BUY store" text="Customers pay by UPI, cards and net banking on your BUY website. Razorpay settles the money to your bank."
          note="Takes about 10 minutes. Keep your PAN and business details ready.">
          <Button size="md" onClick={connect}>Connect Razorpay</Button>
        </EmptyState>
      ) : <div className="flex gap-[20px] items-start w-full">
        {/* Left: Status */}
        <div className="flex flex-1 flex-col gap-[16px] min-w-0">
          <div className="bg-surface border border-default rounded-[15px] p-[16px] flex flex-col gap-[14px] items-center w-full">
            <div className="flex items-center justify-between w-full">
              <img alt="Razorpay" src={A.razorpayLogo} className="h-[24px] w-[113px]" />
              <div className="bg-success-420/10 flex items-center gap-[4px] px-[8px] py-[4px] rounded-[46px]">
                <img alt="" src={A.statusTick} className="size-[14px]" />
                <span className="font-medium text-body-small text-success-420 tracking-[-0.12px] leading-[1.1]">
                  Connected
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-[4px] w-full">
              <p className="font-medium text-body-large text-ink">Razorpay is connected</p>
              <p className="font-normal text-body-small-plus text-muted leading-[1.45]">
                Customers can pay online on your BUY store. Money goes to your Razorpay account and settles to your bank.
              </p>
              <p className="font-normal text-body-small text-muted">
                Connected on {razorpay} · by {firstName}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openDashboard()}
              className="press bg-brand hover:bg-primary-730 text-inverse font-medium text-body-large tracking-[-0.48px] px-[24px] py-[12px] rounded-[30px] cursor-pointer transition-colors"
            >
              {opening ? 'Opening Razorpay…' : 'Open Razorpay Dashboard'}
            </button>
          </div>

          <div className="bg-brand/5 flex items-start gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoCircle} className="size-[18px] shrink-0 mt-px" />
            <p className="font-normal text-body-small text-brand leading-[1.4] tracking-[-0.3px]">
              Sell can’t see your Razorpay data. Log in with the Razorpay account you connected — you stay logged in for next time.
            </p>
          </div>
        </div>

        {/* Right: Manage on Razorpay */}
        <div className="flex flex-1 flex-col gap-[6px] min-w-0">
          <p className="font-medium text-body-medium text-secondary tracking-[-0.28px] leading-[1.2]">
            Manage on Razorpay
          </p>
          <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
            {MANAGE_ROWS.map((row, i) => (
              <div key={row.title}>
                {i > 0 && <div className="h-px w-full bg-neutral-200/80" />}
                <button
                  type="button"
                  onClick={() => openDashboard(row.title)}
                  className="flex items-center gap-[12px] py-[10px] w-full text-left hover:bg-neutral-30 -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
                >
                  <img alt="" src={row.icon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-body-large text-ink">{row.title}</p>
                    <p className="font-normal text-body-small text-muted">{row.subtitle}</p>
                  </div>
                  <img alt="" src={A.arrowUpRight} className="size-[20px] shrink-0" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>}
    </div>
  )
}
