// Sell Premium subscription modal (Figma 3260:36809, 3682:74843, 3773:84904, 3773:86120).
// Supports Monthly / Yearly billing toggle and Ultra / Max / Pro plan selection with synchronized
// comparison matrix highlights, promise card rows, and dynamic pricing CTA.
import { useEffect, useState } from 'react'
import { FrameBox } from '../nav'
import Overlay from './ui/Overlay'
import { SlidingPill, useSlidingPill } from './ui/SlidingPill'

export type PlanId = 'pro' | 'max' | 'ultra'
export type BillingCycle = 'monthly' | 'yearly'

type PlanMeta = {
  id: PlanId
  name: string
  tagline: string
  recommended?: boolean
  monthlyPrice: string
  yearlyPrice: string
  yearlyPerMonth: string
  yearlySave: string
  points: string[]
}

const PLANS: PlanMeta[] = [
  {
    id: 'ultra',
    name: 'Ultra',
    tagline: 'All of Max + store & delivery',
    recommended: true,
    monthlyPrice: '₹199',
    yearlyPrice: '₹1,990',
    yearlyPerMonth: '₹166/mo',
    yearlySave: 'Save ₹398',
    points: [
      'Your own BUY online store & website',
      'Doorstep delivery with partners & COD',
      'Multiple stores & unlimited team',
      'Priority support',
      'Everything in Max: payments, dues & reports',
    ],
  },
  {
    id: 'max',
    name: 'Max',
    tagline: 'Payments, dues & 10 staff',
    monthlyPrice: '₹149',
    yearlyPrice: '₹1,490',
    yearlyPerMonth: '₹124/mo',
    yearlySave: 'Save ₹298',
    points: [
      'Accept UPI, cards & payment links',
      'Credit & dues with WhatsApp reminders',
      'Up to 10 team members with roles',
      'Offers, vendor orders, profit & GST reports',
      'Everything in Pro: billing & stock',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Billing, stock & 2 staff',
    monthlyPrice: '₹49',
    yearlyPrice: '₹490',
    yearlyPerMonth: '₹41/mo',
    yearlySave: 'Save ₹98',
    points: [
      'Quick Bill with print & WhatsApp share',
      'Stock Watch with low-stock alerts',
      'Daily sales & expense reports',
      'Up to 2 team members',
    ],
  },
]

const COMPARE_COLS: { id: PlanId; label: string }[] = [
  { id: 'pro', label: 'Pro' },
  { id: 'max', label: 'Max' },
  { id: 'ultra', label: 'Ultra' },
]

type CompareCell = boolean | string

const COMPARE_ROWS: { label: string; pro: CompareCell; max: CompareCell; ultra: CompareCell }[] = [
  { label: 'Quick Bill & print', pro: true, max: true, ultra: true },
  { label: 'Stock & low-stock alerts', pro: true, max: true, ultra: true },
  { label: 'Sales & expense reports', pro: true, max: true, ultra: true },
  { label: 'Team members', pro: '2', max: '10', ultra: 'Unlimited' },
  { label: 'Online payments', pro: false, max: true, ultra: true },
  { label: 'Auto Bill', pro: false, max: true, ultra: true },
  { label: 'Credit & dues reminders', pro: false, max: true, ultra: true },
  { label: 'Offers & bulk discounts', pro: false, max: true, ultra: true },
  { label: 'Vendor purchase orders', pro: false, max: true, ultra: true },
  { label: 'Profit & GST reports', pro: false, max: true, ultra: true },
  { label: 'BUY store & website', pro: false, max: false, ultra: true },
  { label: 'Doorstep delivery & COD', pro: false, max: false, ultra: true },
  { label: 'Multiple stores', pro: false, max: false, ultra: true },
  { label: 'Priority support', pro: false, max: false, ultra: true },
]

export default function SellPremiumModal({
  onClose,
  onContinue,
  initialBilling = 'monthly',
  initialPlan = 'ultra',
}: {
  onClose: () => void
  onContinue?: (selection: { plan: PlanMeta; billing: BillingCycle }) => void
  initialBilling?: BillingCycle
  initialPlan?: PlanId
}) {
  const [billing, setBilling] = useState<BillingCycle>(initialBilling)
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan)
  const [closing, setClosing] = useState(false)

  const billingPill = useSlidingPill(billing)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 180)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activePlan = PLANS.find(p => p.id === selectedPlan) ?? PLANS[0]
  const activePrice = billing === 'monthly' ? activePlan.monthlyPrice : activePlan.yearlyPrice
  const periodUnit = billing === 'monthly' ? 'month' : 'year'

  return (
    <div className="fixed inset-0 z-50">
      <Overlay onClick={close} className={closing ? 'fade-out' : ''} />
      <FrameBox>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sell Premium plans"
          className={`absolute left-[160px] top-[39px] w-[1120px] bg-white flex flex-col gap-[16px] overflow-hidden px-[32px] py-[24px] rounded-[28px] shadow-[0_24px_64px_rgba(12,10,48,0.28)] ${
            closing ? 'pop-out' : 'pop-in'
          }`}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between w-full">
            <div className="flex gap-[4px] items-center justify-center rounded-[50px] shrink-0">
              <img alt="" className="size-[35px] shrink-0" src="/figma/sub-crown-indigo.svg" />
              <p className="font-medium text-[#261f8e] text-[25px] leading-[normal] tracking-[-0.625px] whitespace-nowrap">
                Sell Premium
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close plans"
              className="press bg-[#261f8e1a] hover:bg-[#261f8e26] flex h-[42px] w-[60px] items-center justify-center p-[8px] rounded-[50px] shrink-0 transition-colors cursor-pointer"
            >
              <img alt="" className="size-[20px]" src="/figma/sub-close-esc.svg" />
            </button>
          </div>

          {/* Body: Left (hero, billing toggle, plan cards) | Right (compare table, note, promise) */}
          <div className="flex gap-[32px] items-start w-full">
            {/* Left column */}
            <div className="flex flex-1 flex-col gap-[16px] items-center min-w-0">
              <div className="h-[160px] relative shrink-0 w-[161.214px]">
                <img
                  alt="Sell in your shop, online and at the doorstep"
                  className="block size-full object-contain ill-float-slow"
                  src="/figma/sub-shop-growth.svg"
                />
              </div>

              <div className="flex flex-col gap-[8px] items-center text-center w-full">
                <div className="font-medium text-[#111] text-[24px] leading-[31px]">
                  <p>Sell in your shop, online</p>
                  <p>and at the doorstep</p>
                </div>
                <p className="font-normal leading-[20px] text-[#737373] text-[14px] w-[340px]">
                  Billing, online payments and your own BUY store — in one app.
                </p>
              </div>

              <div className="flex flex-col gap-[8px] items-start w-full">
                {/* Billing toggle · Monthly / Yearly */}
                <div
                  ref={billingPill.track}
                  className="bg-[#eeedfa] flex gap-[4px] items-center p-[4px] relative rounded-[24px] w-full"
                >
                  <SlidingPill
                    box={billingPill.box}
                    animate={billingPill.animate}
                    className="bg-white rounded-[20px]"
                  />
                  <button
                    type="button"
                    data-pill="monthly"
                    onClick={() => setBilling('monthly')}
                    className="relative flex flex-1 h-[36px] items-center justify-center rounded-[20px] cursor-pointer"
                  >
                    <span
                      className={`font-medium text-[14px] whitespace-nowrap transition-colors ${
                        billing === 'monthly' ? 'text-[#261f8e]' : 'text-[#737373]'
                      }`}
                    >
                      Monthly
                    </span>
                  </button>
                  <button
                    type="button"
                    data-pill="yearly"
                    onClick={() => setBilling('yearly')}
                    className="relative flex flex-1 gap-[4px] h-[36px] items-center justify-center rounded-[20px] cursor-pointer"
                  >
                    <span
                      className={`font-medium text-[14px] whitespace-nowrap transition-colors ${
                        billing === 'yearly' ? 'text-[#261f8e]' : 'text-[#737373]'
                      }`}
                    >
                      Yearly
                    </span>
                    <span className="bg-[#01ae0f1a] text-[#01ae0f] px-[8px] py-[3px] rounded-[99px] text-[10px] font-semibold leading-[12px] whitespace-nowrap">
                      {activePlan.yearlySave}
                    </span>
                  </button>
                </div>

                {/* Plan cards */}
                <div className="flex flex-col gap-[8px] items-start pt-[8px] w-full">
                  {PLANS.map(plan => {
                    const isSelected = plan.id === selectedPlan
                    const priceText = billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`bg-white flex flex-col gap-[8px] items-start p-[16px] rounded-[18px] text-left w-full transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[1.5px] border-[#261f8e]'
                            : 'border border-[#e4e4e4] hover:border-[#c8c4e8]'
                        }`}
                      >
                        <div className="flex gap-[8px] items-center w-full">
                          <div className="flex flex-1 flex-col gap-[2px] items-start min-w-0">
                            <div className="flex gap-[8px] items-center">
                              <span className="font-medium text-[#111] text-[16px]">{plan.name}</span>
                              {plan.recommended && (
                                <span className="bg-[#261f8e] px-[8px] py-[4px] rounded-[50px] font-medium text-[10px] text-white whitespace-nowrap leading-none">
                                  Recommended
                                </span>
                              )}
                            </div>
                            <p className="text-[#737373] text-[12px]">{plan.tagline}</p>
                          </div>

                          <div className="flex flex-col gap-[2px] items-end shrink-0 whitespace-nowrap">
                            <div className="flex gap-[2px] items-end">
                              <span className="font-medium text-[#111] text-[18px] leading-tight">
                                {priceText}
                              </span>
                              <span className="text-[#737373] text-[11px] leading-tight">/{periodUnit}</span>
                            </div>
                            {billing === 'yearly' && (
                              <div className="flex gap-[4px] items-center text-[10px]">
                                <span className="text-[#737373]">{plan.yearlyPerMonth}</span>
                                <span className="font-medium text-[#19894d]">{plan.yearlySave}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <>
                            <img alt="" className="w-full h-px block" src="/figma/sub-line.svg" />
                            <div className="flex flex-col gap-[8px] items-start w-full">
                              {plan.points.map(pt => (
                                <div key={pt} className="flex gap-[8px] items-center">
                                  <img
                                    alt=""
                                    className="size-[14px] shrink-0"
                                    src="/figma/sub-tick-card.svg"
                                  />
                                  <span className="text-[#404040] text-[13px] whitespace-nowrap">{pt}</span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="flex flex-1 flex-col gap-[16px] items-start min-w-0">
              {/* Compare plans */}
              <div className="flex flex-col gap-[8px] items-start w-full">
                <div className="flex items-center justify-between text-[#737373] text-[12px] w-full whitespace-nowrap">
                  <p className="font-medium">Compare plans</p>
                  <p>What each plan unlocks</p>
                </div>

                <div className="bg-white border border-[#e4e4e4] flex flex-col p-[8px] rounded-[18px] w-full">
                  {/* Table Header */}
                  <div className="flex items-center w-full">
                    <div className="flex-1 min-w-0" />
                    {COMPARE_COLS.map(col => {
                      const activeCol = col.id === selectedPlan
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setSelectedPlan(col.id)}
                          className={`flex h-[40px] items-center justify-center shrink-0 w-[64px] cursor-pointer transition-colors ${
                            activeCol ? 'bg-[#261f8e0f] rounded-tl-[12px] rounded-tr-[12px]' : ''
                          }`}
                        >
                          <span
                            className={`font-medium text-[11px] whitespace-nowrap ${
                              activeCol ? 'text-[#111]' : 'text-[#737373]'
                            }`}
                          >
                            {col.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Comparison Rows */}
                  {COMPARE_ROWS.map((row, idx) => {
                    const isLast = idx === COMPARE_ROWS.length - 1
                    return (
                      <div key={row.label} className="flex items-center w-full">
                        <p className="flex-1 min-w-0 text-[#404040] text-[13px] truncate">{row.label}</p>
                        {COMPARE_COLS.map(col => {
                          const activeCol = col.id === selectedPlan
                          const val = row[col.id]
                          return (
                            <div
                              key={col.id}
                              onClick={() => setSelectedPlan(col.id)}
                              className={`flex h-[32px] items-center justify-center shrink-0 w-[64px] cursor-pointer transition-colors ${
                                activeCol ? 'bg-[#261f8e0f]' : ''
                              } ${activeCol && isLast ? 'rounded-bl-[12px] rounded-br-[12px]' : ''}`}
                            >
                              {typeof val === 'string' ? (
                                <span
                                  className={`font-medium whitespace-nowrap ${
                                    val === 'Unlimited' ? 'text-[11px]' : 'text-[13px]'
                                  } ${activeCol ? 'text-[#111]' : 'text-[#404040]'}`}
                                >
                                  {val}
                                </span>
                              ) : val ? (
                                <img
                                  alt="Included"
                                  className="size-[16px]"
                                  src={
                                    activeCol ? '/figma/sub-tick-green.svg' : '/figma/sub-tick-indigo.svg'
                                  }
                                />
                              ) : (
                                <span className="text-[#737373] text-[14px]">–</span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>

                <p className="text-[#737373] text-[12px] leading-[1.5]">
                  <span className="font-semibold text-[#111]">Prices don’t include GST.</span> Razorpay adds its own small fee on online payments — Sell adds nothing on top.
                </p>
              </div>

              {/* Our promise */}
              <div className="flex flex-col gap-[8px] items-start w-full">
                <div className="flex items-center justify-between text-[#737373] text-[12px] w-full whitespace-nowrap">
                  <p className="font-medium">Our promise</p>
                  <p>After you buy</p>
                </div>
                <div className="bg-white border border-[#e4e4e4] flex flex-col gap-[16px] p-[16px] rounded-[16px] w-full">
                  {billing === 'yearly' && (
                    <>
                      <div className="flex flex-col gap-[4px]">
                        <p className="font-medium text-[#111] text-[16px]">Get 1 extra month, free</p>
                        <p className="text-[#737373] text-[12px]">
                          Pay for 12 months and use Sell for 13. We’ll remind you before your plan renews.
                        </p>
                      </div>
                      <img alt="" className="w-full h-px block" src="/figma/sub-dashed-line.svg" />
                    </>
                  )}
                  <div className="flex flex-col gap-[4px]">
                    <p className="font-medium text-[#111] text-[16px]">Under 10 orders? Next month free</p>
                    <p className="text-[#737373] text-[12px]">
                      If you get fewer than 10 orders in the 30 days after you buy, your next month is on us.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-[#e4e4e4] flex gap-[16px] items-center pt-[16px] w-full">
            <p className="flex-1 min-w-0 text-[#737373] text-[12px]">
              {billing === 'monthly'
                ? 'Billed monthly with UPI AutoPay · cancel anytime'
                : `${activePlan.yearlyPrice} a year + 1 extra month free · cancel anytime`}
            </p>
            <button
              type="button"
              onClick={() => {
                onContinue?.({ plan: activePlan, billing })
                close()
              }}
              className="press bg-[#261f8e] hover:bg-[#1e1875] flex items-center justify-center p-[16px] rounded-[30px] shrink-0 w-[380px] text-white font-medium text-[16px] leading-[1.2] tracking-[-0.48px] whitespace-nowrap transition-colors cursor-pointer"
            >
              Continue with {activePlan.name} · {activePrice}/{periodUnit}
            </button>
          </div>
        </div>
      </FrameBox>
    </div>
  )
}
