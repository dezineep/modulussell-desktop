// 09 · BUY Store · First time (Figma 3159:29303): BUY logo, headline, what the owner gets and "Set up my BUY store" → 09a
// Create store pop-up (3513:64189). Right: a sample BUY store running on two phones.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Stage } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Toast from '../../components/ui/Toast'
import { openBuyStoreManage, submitBuyStoreReview, useBuyStoreState } from './buystoreState'
import { BUY_RED } from '../../data/storeTheme'
import { StorePhones } from './StorePhone'

const CreateStore = lazy(() => import('./CreateStore'))
const BuyStoreManage = lazy(() => import('./BuyStoreManage'))

const f = (n: string) => `/figma/buy-${n}.svg`
const imgReviewClock = '/figma/71fe13fa-f118-465d-9227-be1c4b6b9df6.svg'

/** BUY wordmark (Figma "buy-logo (1) 1", 93×40). */
function BuyLogo() {
  return (
    <div className="h-[40px] relative shrink-0 w-[93px] overflow-clip">
      <img alt="" className="absolute block max-w-none" style={{ inset: '19.87% 39.84% 23.28% 9.96%' }} src={f('logo-a')} />
      <img alt="" className="absolute block max-w-none" style={{ inset: '19.82% 9.58% 24.74% 63.92%' }} src={f('logo-b')} />
      <img alt="BUY" className="absolute inset-0 block max-w-none size-full" src={f('logo-c')} />
      <img alt="" className="absolute block max-w-none" style={{ inset: '53.66% 10.73% 29.19% 81.91%' }} src={f('logo-d')} />
    </div>
  )
}

const FEATURES = [
  { icon: f('f-store'), title: 'Your shop, online in minutes', body: 'Uses the products you already have' },
  { icon: f('f-cart'), title: 'Customers order from their phone', body: 'Just share your link on WhatsApp' },
  { icon: f('f-truck'), title: 'Your team delivers', body: 'Track every order in Sell' },
  { icon: f('f-rupee'), title: '0% commission', body: 'You keep the full amount' },
]

function FirstTime({ inReview, onSetup, onReviewClick }: { inReview: boolean; onSetup: () => void; onReviewClick: () => void }) {
  return (
    <div className="flex max-w-[560px] flex-[1_0_352px] flex-col items-start gap-[32px]">
      <div className="flex flex-col items-start gap-[16px]">
        <BuyLogo />
        <div className="flex flex-col gap-[8px]">
          <h2 className="text-balance text-[40px] font-medium leading-[1.2] tracking-[-1.2px] text-black">Take your shop online with <span className="text-buy">BUY</span></h2>
          <p className="text-[16px] leading-[1.2] text-[#757575]">Your own online store, free to set up</p>
        </div>
      </div>
      <ul className="flex w-full flex-col gap-[24px]">
        {FEATURES.map((it, i) => (
          <li key={it.title} className="row-in flex items-center gap-[16px]" style={{ animationDelay: `${80 + i * 50}ms` }}>
            <span className="flex shrink-0 rounded-full bg-buy/10 p-[8px]"><img alt="" className="block size-[24px]" src={it.icon} /></span>
            <span className="flex min-w-0 flex-col gap-[4px] leading-[1.2]">
              <span className="text-[16px] font-medium text-black">{it.title}</span>
              <span className="text-[14px] text-[#757575]">{it.body}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex w-full flex-col items-center gap-[8px]">
        {inReview
          ? <Button className="w-full" variant="secondary" icon={imgReviewClock} keys="Enter" onClick={onReviewClick}>Store in review · 1–2 business days</Button>
          : <Button className="w-full" keys="Enter" onClick={onSetup}>Set up my BUY store</Button>}
        <p className="text-center text-[12px] leading-[normal] text-[#8a8989]">{inReview ? 'We’ll notify you as soon as your store is live' : 'Takes about 5 minutes · you can change everything later'}</p>
      </div>
    </div>
  )
}

export default function BuyStore() {
  const { phase } = useBuyStoreState()
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // ↵ on the page = Set up my BUY store (the pop-up handles its own keys)
  const open = useRef(creating)
  open.current = creating
  const inReview = phase === 'review'
  const manage = phase === 'manage'
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (manage || open.current || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return
      if (e.key === 'Enter') {
        e.preventDefault()
        if (inReview) openBuyStoreManage()
        else setCreating(true)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [manage, inReview])

  if (manage) {
    return (
      <Suspense fallback={null}>
        <BuyStoreManage />
      </Suspense>
    )
  }

  return (
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[24px] pt-[12px] pb-[24px]">
        <TopBar title="BUY Store" subtitle="Take your shop online with BUY" />
        <div className="fade-in slim-scrollbar edge-bar flex min-h-0 w-full flex-1 items-center-safe justify-between gap-[24px] overflow-y-auto">
          <FirstTime inReview={inReview} onSetup={() => setCreating(true)} onReviewClick={openBuyStoreManage} />
          {/* a sample store, live: the owner can browse and order on it. The second phone shows where there is room */}
          <StorePhones demo colour={BUY_RED} className="h-full max-h-[840px] min-h-[528px] shrink-0" />
        </div>
      </main>
      {creating && (
        <Suspense fallback={null}>
          <CreateStore onClose={() => setCreating(false)}
            onSubmit={data => {
              submitBuyStoreReview(data)
              setToast(`${data.name} is in review · we’ll notify you when it’s live`)
            }} />
        </Suspense>
      )}
      {toast && (
        <Toast key={toast} title="Submitted for review" detail={toast} onClose={() => setToast(null)} />
      )}
    </Stage>
  )
}
