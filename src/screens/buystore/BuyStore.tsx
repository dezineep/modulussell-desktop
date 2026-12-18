// 09 · BUY Store · First time (Figma 3159:29303): BUY logo + headline, animated "shop online → doorstep" illustration
// (3848:33270, see buystore.css), How it works, "Set up my BUY store" → 09a Create store pop-up (3513:64189).
// Right: "Your store will look like this" phone preview (3159:30147, exported render).
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Stage } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Toast from '../../components/ui/Toast'
import { openBuyStoreManage, submitBuyStoreReview, useBuyStoreState } from './buystoreState'
import './buystore.css'

const CreateStore = lazy(() => import('./CreateStore'))
const BuyStoreManage = lazy(() => import('./BuyStoreManage'))

const f = (n: string) => `/figma/buy-${n}.svg`
const imgReviewClock = '/figma/71fe13fa-f118-465d-9227-be1c4b6b9df6.svg'

/** BUY wordmark (Figma "buy-logo (1) 1", 93×40). */
export function BuyLogo() {
  return (
    <div className="h-[40px] relative shrink-0 w-[93px] overflow-clip">
      <img alt="" className="absolute block max-w-none" style={{ inset: '19.87% 39.84% 23.28% 9.96%' }} src={f('logo-a')} />
      <img alt="" className="absolute block max-w-none" style={{ inset: '19.82% 9.58% 24.74% 63.92%' }} src={f('logo-b')} />
      <img alt="BUY" className="absolute inset-0 block max-w-none size-full" src={f('logo-c')} />
      <img alt="" className="absolute block max-w-none" style={{ inset: '53.66% 10.73% 29.19% 81.91%' }} src={f('logo-d')} />
    </div>
  )
}

/** Positioned illustration layer: box in Figma px, image optionally bled by `pad` (stroke overhang). */
function L({ src, box, pad, className = '' }: { src: string; box: [number, number, number, number]; pad?: string; className?: string }) {
  const [left, top, width, height] = box
  return (
    <div className={`absolute ${className}`} style={{ left, top, width, height }}>
      <div className="absolute" style={{ inset: pad ?? 0 }}><img alt="" className="block max-w-none size-full" src={src} /></div>
    </div>
  )
}

const RED = '#a52226'
const stripe = (i: number): CSSProperties => ({
  left: i * 23.92, width: 23.92, height: 23, background: i % 2 ? '#fff' : '#f6c453',
  border: `1.5px solid ${RED}`, borderRadius: '0 0 11.5px 11.5px',
})

/** "Illustration · Shop online → doorstep delivery (animated)" 320×216: four scenes on a 6 s loop. */
function Illustration() {
  return (
    <div className="buy-ill h-[216px] overflow-clip relative shrink-0 w-[320px]" aria-hidden>
      <L src={f('ill-ground')} box={[60, 190, 200, 0]} pad="-2px 0" />
      <L src={f('ill-sparkle1')} box={[28, 30, 10, 10]} className="buy-sparkle" />
      <L src={f('ill-sparkle2')} box={[286, 52, 12, 12]} className="buy-sparkle buy-sparkle-2" />
      <L src={f('ill-dot1')} box={[115.5, 33.5, 5, 5]} />
      <L src={f('ill-dot2')} box={[224, 22, 4, 4]} />

      {/* Scene 1 · Shop opens */}
      <div className="buy-scene absolute h-[138px] left-[100px] top-[52px] w-[119.6px]">
        <div className="absolute bg-white border-[1.5px] border-[#a52226] h-[16.1px] left-[4.6px] rounded-[8.05px] top-0 w-[110.4px]" />
        <div className="absolute bg-[#a52226] h-[4.6px] left-[39.1px] rounded-[2.3px] top-[5.75px] w-[41.4px]" />
        <div className="absolute bg-white border-[1.5px] border-[#a52226] h-[103.5px] left-[6.9px] rounded-b-[4.6px] top-[34.5px] w-[105.8px]" />
        <div className="absolute bg-[#f9e7e8] border-[1.5px] border-[#a52226] h-[39.1px] left-[18.4px] overflow-clip rounded-[3.45px] top-[52.9px] w-[82.8px]">
          <L src={f('ill-glare')} box={[7.7, 7.7, 13.8, 16.1]} pad="-6.21% -7.25%" />
          <L src={f('ill-glare2')} box={[16.9, 12.3, 9.2, 11.5]} pad="-8.7% -10.87%" />
          <L src={f('ill-shutter')} box={[-1.5, -1.5, 82.8, 39.1]} pad="0 -0.6%" className="buy-shutter" />
        </div>
        <div className="absolute bg-[#a52226] border-[1.5px] border-[#a52226] h-[39.1px] left-[43.7px] rounded-t-[3.45px] top-[98.9px] w-[32.2px]" />
        <L src={f('ill-knob')} box={[68.43, 117.88, 3.45, 3.45]} />
        <div className="absolute h-[25.3px] left-0 top-[16.1px] w-[119.6px]">
          {[0, 1, 2, 3, 4].map(i => <div key={i} className="absolute top-0" style={stripe(i)} />)}
        </div>
      </div>

      {/* Scene 2 · Order on phone */}
      <div className="buy-scene buy-scene-2 absolute h-[148.5px] left-[89px] top-[42px] w-[178.2px]">
        <div className="absolute h-[94.5px] left-[32.4px] top-[54px] w-[54px]">
          <div className="absolute bg-white border-[1.5px] border-[#a52226] inset-0 rounded-[10.8px]" />
          <div className="absolute bg-[#f9e7e8] h-[64.8px] left-[5.4px] rounded-[5.4px] top-[10.8px] w-[43.2px]" />
          <div className="absolute left-[13.5px] size-[27px] top-[18.9px]">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="absolute top-0 h-[8.1px] w-[6.75px] border border-[#a52226] rounded-b-[3.375px]"
                style={{ left: i * 6.75, background: i % 2 ? '#fff' : '#f6c453' }} />
            ))}
            <div className="absolute bg-white border border-[#a52226] h-[17.55px] left-[2.7px] top-[8.1px] w-[21.6px]" />
          </div>
          <div className="buy-order-btn absolute bg-[#a52226] h-[10.8px] left-[10.8px] rounded-[5.4px] top-[56.7px] w-[32.4px]" />
          <div className="absolute bg-[#a52226] h-[4.05px] left-[20.25px] rounded-[2.025px] top-[82.35px] w-[13.5px]" />
        </div>
        <L src={f('ill-signal')} box={[40.5, 16.2, 37.8, 29.7]} pad="-3.03% -2.38% 0 -2.38%" className="buy-signal" />
        <L src={f('ill-bubble')} box={[83.7, 5.4, 94.5, 40.5]} pad="-1.85% -0.79% -5.18% -0.79%" className="buy-bubble" />
      </div>

      {/* Scene 3 · On the way */}
      <div className="buy-scene buy-scene-3 absolute h-[72.2px] left-[88px] top-[118px] w-[144.4px]">
        <L src={f('ill-speed')} box={[0, 15.2, 26.6, 30.4]} pad="-2.96% -3.38% 0 -3.38%" className="buy-speed" />
        <L src={f('ill-scooter')} box={[38, 0, 106.4, 72.2]} className="buy-scooter" />
      </div>

      {/* Scene 4 · Delivered */}
      <div className="buy-scene buy-scene-4 absolute h-[127.4px] left-[105px] top-[63px] w-[109.2px]">
        <L src={f('ill-house')} box={[0, 18.2, 98.8, 109.2]} pad="-0.69% -0.76%" />
        <L src={f('ill-parcel')} box={[28.6, 106.6, 23.4, 20.8]} pad="-3.6% -3.21% 0 -3.2%" className="buy-parcel" />
        <L src={f('ill-check')} box={[80.6, 0, 28.6, 28.6]} className="buy-check" />
      </div>

      <div className="absolute h-[40px] left-[60px] top-[90px] w-[200px]">
        <L src={f('ill-swoosh1')} box={[0, 0, 200, 13.091]} pad="-11.46% -0.75%" className="buy-swoosh" />
        <L src={f('ill-swoosh2')} box={[0, 16, 150, 8.533]} pad="-11.72% -0.67%" className="buy-swoosh buy-swoosh-2" />
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: f('f-store'), title: 'Your shop, online in minutes', body: 'Pick which SELL products to show and get your own store link. No new catalogue to build.' },
  { icon: f('f-cart'), title: 'Customers order from their phone', body: 'Share your link on WhatsApp. Orders land in SELL, right next to your counter sales.' },
  { icon: f('f-truck'), title: 'Your team delivers to their door', body: 'Assign orders to your delivery partners and track each one until it’s delivered.' },
  { icon: f('f-rupee'), title: '0% commission on every order', body: 'No marketplace in between. Take cash or UPI on delivery, or turn on Digital Payments anytime.' },
]

function FirstTime({ inReview, onSetup, onReviewClick }: { inReview: boolean; onSetup: () => void; onReviewClick: () => void }) {
  return (
    <div className="flex flex-col gap-[16px] items-start w-[380px] shrink-0">
      <div className="flex flex-col gap-[8px] items-center w-full">
        <BuyLogo />
        <div className="flex flex-col gap-[4px] items-center w-full whitespace-nowrap">
          <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.6px]">Take your shop online with <span className="text-[#a52226]">BUY</span></p>
          <p className="font-normal leading-[1.2] text-[#8a8989] text-[16px] tracking-[-0.48px]">Your own online store · free to set up</p>
        </div>
      </div>
      <div className="flex flex-col gap-[14px] items-center justify-center w-full">
        <Illustration />
        <div className="flex flex-col gap-[16px] items-start w-full">
          <p className="font-medium leading-[1.2] text-[20px] text-black tracking-[-0.6px]">How it works</p>
          <div className="flex flex-col gap-[18px] items-start w-full">
            {FEATURES.map((it, i) => (
              <div key={it.title} className="row-in flex gap-[8px] items-start w-full" style={{ animationDelay: `${80 + i * 50}ms` }}>
                <div className="bg-[rgba(165,34,38,0.1)] flex items-center p-[8px] rounded-[38px] shrink-0">
                  <img alt="" className="block size-[20px]" src={it.icon} />
                </div>
                <div className="flex flex-1 flex-col gap-[4px] items-start leading-[1.2] min-w-px">
                  <p className="font-medium text-[16px] text-black tracking-[-0.48px]">{it.title}</p>
                  <p className="font-normal text-[#8a8989] text-[12px] tracking-[-0.36px]">{it.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* stays in view on short windows: the column scrolls under it */}
        <div className="sticky bottom-0 z-[1] flex flex-col gap-[14px] items-center w-full bg-white pt-[4px] pb-[4px] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-[24px] before:bg-gradient-to-t before:from-white before:to-transparent">
          {inReview ? (
            <>
              <button
                type="button"
                onClick={onReviewClick}
                className="press flex w-full items-center justify-center gap-[8px] rounded-[30px] bg-[#edebfa] p-[16px] transition-colors duration-150 hover:bg-[#e3e0f7]"
              >
                <img alt="" className="block size-[20px] shrink-0" src={imgReviewClock} />
                <span className="font-medium leading-[1.2] text-[#261f8e] text-[16px] text-center tracking-[-0.48px] whitespace-nowrap">
                  Store in review · 1–2 business days
                </span>
              </button>
              <p className="font-normal leading-[normal] text-[#8a8989] text-[12px] text-center w-full">We’ll notify you as soon as your store is live</p>
            </>
          ) : (
            <>
              <Button className="w-full" onClick={onSetup}>Set up my BUY store</Button>
              <p className="font-normal leading-[normal] text-[#8a8989] text-[12px] text-center w-full">Takes about 5 minutes · you can change everything later</p>
            </>
          )}
        </div>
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
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[24px] pt-[12px] pb-[24px]">
        <TopBar title="BUY Store" subtitle="Take your shop online with BUY" />
        <div className="fade-in flex flex-1 gap-[48px] items-start justify-center min-h-0 overflow-y-auto no-scrollbar w-full">
          <FirstTime inReview={inReview} onSetup={() => setCreating(true)} onReviewClick={openBuyStoreManage} />
          <div className="relative h-[640px] w-[520px] shrink-0">
            <img alt="Preview of your BUY store on a phone" className="pop-in absolute inset-0 block size-full max-w-none" style={{ animationDelay: '120ms' }} src="/figma/buy-preview.png" />
          </div>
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
        <Toast key={toast} title="Submitted for review" detail={toast} onClose={() => setToast(null)}
          className="absolute bottom-[24px] left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] z-[60]" />
      )}
    </Stage>
  )
}
