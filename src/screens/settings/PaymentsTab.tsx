// 17 · Payments (Figma 3160:32507) — Razorpay Connected status + Manage on Razorpay links.
import { useState } from 'react'
import { useSettingsState } from './settingsState'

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
  const { profile } = useSettingsState()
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

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-[20px] text-black leading-[normal]">Payments</h2>
          <p className="font-normal text-[12px] text-[#8b8b8b] leading-[normal]">
            Online payments on your BUY store, through Razorpay
          </p>
        </div>
      </div>

      <div className="flex gap-[20px] items-start w-full">
        {/* Left: Status */}
        <div className="flex flex-1 flex-col gap-[16px] min-w-0">
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col gap-[14px] items-center w-full">
            <div className="flex items-center justify-between w-full">
              <img alt="Razorpay" src={A.razorpayLogo} className="h-[24px] w-[113px]" />
              <div className="bg-[#00bd101a] flex items-center gap-[4px] px-[8px] py-[4px] rounded-[46px]">
                <img alt="" src={A.statusTick} className="size-[14px]" />
                <span className="font-medium text-[12px] text-[#00bd10] tracking-[-0.12px] leading-[1.1]">
                  Connected
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-[4px] w-full">
              <p className="font-medium text-[16px] text-black">Razorpay is connected</p>
              <p className="font-normal text-[13px] text-[#8a8989] leading-[1.45]">
                Customers can pay online on your BUY store. Money goes to your Razorpay account and settles to your bank.
              </p>
              <p className="font-normal text-[12px] text-[#8a8989]">
                Connected on 12 Nov 2026 · by {firstName}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openDashboard()}
              className="press bg-[#261f8e] hover:bg-[#1f1978] text-white font-medium text-[16px] tracking-[-0.48px] px-[24px] py-[12px] rounded-[30px] cursor-pointer transition-colors"
            >
              {opening ? 'Opening Razorpay…' : 'Open Razorpay Dashboard'}
            </button>
          </div>

          <div className="bg-[#261f8e0d] flex items-start gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoCircle} className="size-[18px] shrink-0 mt-px" />
            <p className="font-normal text-[12px] text-[#261f8e] leading-[1.4] tracking-[-0.3px]">
              Sell can’t see your Razorpay data. Log in with the Razorpay account you connected — you stay logged in for next time.
            </p>
          </div>
        </div>

        {/* Right: Manage on Razorpay */}
        <div className="flex flex-1 flex-col gap-[6px] min-w-0">
          <p className="font-medium text-[14px] text-[#646464] tracking-[-0.28px] leading-[1.2]">
            Manage on Razorpay
          </p>
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
            {MANAGE_ROWS.map((row, i) => (
              <div key={row.title}>
                {i > 0 && <div className="h-px w-full bg-[#e4e4e4]/80" />}
                <button
                  type="button"
                  onClick={() => openDashboard(row.title)}
                  className="flex items-center gap-[12px] py-[10px] w-full text-left hover:bg-[#fafafe] -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
                >
                  <img alt="" src={row.icon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-[16px] text-black">{row.title}</p>
                    <p className="font-normal text-[12px] text-[#8a8989]">{row.subtitle}</p>
                  </div>
                  <img alt="" src={A.arrowUpRight} className="size-[20px] shrink-0" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
