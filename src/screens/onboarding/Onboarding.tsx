// First-run onboarding, desktop (mobile ON1–ON8, section 3779:33400).
// Left: the brand story panel (Bill · Get paid · Sell online). Right: the current step.
// Welcome → phone → OTP → 1 You → 2 Your store (shared StoreDetailsScreen) → 3 Location → 4 First product → Ready
// → Demo store sheets. Keys: Enter / Ctrl Enter continue · Esc back.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Stage, useNav } from '../../nav'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import FilterChips from '../../components/ui/FilterChips'
import DottedLine from '../../components/ui/DottedLine'
import StoreDetailsScreen from '../settings/StoreDetailsScreen'
import { patchSettings, useSettingsState } from '../settings/settingsState'
import DemoShopModal from './DemoShopModal'

type Step = 'welcome' | 'phone' | 'otp' | 'you' | 'store' | 'location' | 'product' | 'ready'
const ORDER: Step[] = ['welcome', 'phone', 'otp', 'you', 'store', 'location', 'product', 'ready']

const SCENES = [
  { label: 'Bill', img: '/figma/on-scene-bill.png', chip: 'Bill #1042 printed', sub: '₹486 · 6 items' },
  { label: 'Get paid', img: '/figma/on-scene-paid.png', chip: '₹486 received', sub: 'UPI · just now' },
  { label: 'Sell online', img: '/figma/on-scene-order.png', chip: 'New order', sub: '2 items · BUY store' },
]
const FEATURES = [
  { img: '/figma/on-feat-bill.png', title: 'Bill in seconds', sub: 'GST bills, stock and staff in one place' },
  { img: '/figma/on-feat-pay.png', title: 'Take payments online', sub: 'UPI, cards and payment links' },
  { img: '/figma/on-feat-buy.png', title: 'Your own BUY store', sub: 'Customers order from your shop online' },
  { img: '/figma/on-feat-delivery.png', title: 'Doorstep delivery', sub: 'Assign partners, track orders, collect COD' },
]
const UNITS = ['Piece', 'Kg', 'Litre', 'Pack'] as const
const BACK = '/figma/st-9456c883e0e672ff.svg'
/** sample pincode lookup for the prototype */
const PIN_AREA: Record<string, string> = { '712702': 'Chanditala, Hooghly', '700001': 'BBD Bagh, Kolkata', '560076': 'BTM Layout, Bengaluru' }

/** Left panel: the three scenes play in a loop, like the mobile hero. */
function StoryPanel() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(v => (v + 1) % SCENES.length), 3000); return () => clearInterval(t) }, [])
  const s = SCENES[i]
  return (
    <div className="m-[16px] flex w-[560px] shrink-0 flex-col items-center justify-center gap-[32px] rounded-[32px] bg-gradient-to-b from-[#e8e4ff] via-[#f6f5ff] to-white p-[32px]">
      <div className="relative size-[320px]">
        <img key={s.img} alt="" src={s.img} className="absolute inset-0 size-full object-contain animate-[popIn_400ms_ease-out]" />
        <div key={s.chip} className="absolute right-[-24px] top-[24px] flex items-center gap-[8px] rounded-full border border-[#e8e7f5] bg-white/90 py-[8px] pl-[8px] pr-[16px] shadow-[0_6px_18px_#29248024] animate-[popIn_400ms_ease-out]">
          <span className="size-[24px] rounded-full bg-[#33d973]" />
          <div className="flex flex-col">
            <span className="text-[12px] font-semibold text-[#141233]">{s.chip}</span>
            <span className="text-[10px] text-[#5c597a]">{s.sub}</span>
          </div>
        </div>
      </div>
      <div className="flex w-[380px] gap-[8px]">
        {SCENES.map((x, n) => (
          <div key={x.label} className="flex flex-1 flex-col items-center gap-[8px]">
            <div className="h-[4px] w-full overflow-hidden rounded-[2px] bg-[#2a25801a]">
              <div className={`h-full bg-[#261f8e] ${n === i ? 'w-full transition-[width] duration-[3000ms] ease-linear' : n < i ? 'w-full' : 'w-0'}`} />
            </div>
            <span className={`text-[12px] font-medium text-[#141233] ${n === i ? '' : 'opacity-45'}`}>{x.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Head({ title, sub, step, onBack }: { title: string; sub: string; step?: string; onBack?: () => void }) {
  return (
    <div className="flex flex-col gap-[16px]">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Back"
          className="press flex size-[42px] items-center justify-center rounded-full bg-[#261f8e1a] hover:bg-[#261f8e26]">
          <img alt="" src={BACK} className="size-[20px]" />
        </button>
      )}
      {step && <StepBar label={step} />}
      <div className="flex flex-col gap-[8px]">
        <h1 className="text-[32px] font-medium leading-[1.2] tracking-[-0.64px] text-[#141233]">{title}</h1>
        <p className="text-[14px] leading-[1.4] text-[#5c597a]">{sub}</p>
      </div>
    </div>
  )
}

/** "Step 1 of 4 · You" with four bars, as on mobile */
function StepBar({ label }: { label: string }) {
  const n = Number(label.match(/Step (\d)/)?.[1] ?? 0)
  return (
    <div className="flex flex-col gap-[8px]">
      <div className="flex gap-[4px]">
        {[1, 2, 3, 4].map(k => <div key={k} className={`h-[4px] flex-1 rounded-[2px] ${k <= n ? 'bg-[#261f8e]' : 'bg-[#261f8e1a]'}`} />)}
      </div>
      <span className="text-[12px] font-medium text-[#261f8e]">{label}</span>
    </div>
  )
}

function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return <p className="text-[14px] font-medium text-[#646464]">{children}{required && <span className="text-[12px] text-[#e20013]"> (Required)</span>}</p>
}
const Hint = ({ children, ok }: { children: ReactNode; ok?: boolean }) =>
  <p className={`text-[12px] ${ok ? 'text-[#14ae5c]' : 'text-[#8a8989]'}`}>{children}</p>

export default function Onboarding() {
  const { go } = useNav()
  const { profile, address } = useSettingsState()
  const [step, setStep] = useState<Step>('welcome')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [secs, setSecs] = useState(30)
  const [name, setName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email)
  const [storeLine, setStoreLine] = useState('')
  const [pin, setPin] = useState(address.pincode)
  const [shopNo, setShopNo] = useState(address.shopNo)
  const [locating, setLocating] = useState(false)
  const [product, setProduct] = useState({ name: '', mrp: '', unit: 'Piece' as (typeof UNITS)[number], discount: '', stock: '' })
  const [demo, setDemo] = useState(false)
  const otpRef = useRef<HTMLInputElement>(null)

  const digits = phone.replace(/\D/g, '')
  const area = PIN_AREA[pin]
  const valid: Partial<Record<Step, boolean>> = {
    welcome: true,
    phone: digits.length === 10,
    otp: otp.length === 6,
    you: name.trim().length >= 2 && (!email || /^\S+@\S+\.\S+$/.test(email)),
    location: /^\d{6}$/.test(pin) && shopNo.trim().length > 0,
    product: product.name.trim().length > 1 && Number(product.mrp) > 0,
    ready: true,
  }
  const back = () => { const i = ORDER.indexOf(step); if (i > 0 && step !== 'ready') setStep(ORDER[i - 1]) }
  const next = () => {
    if (!valid[step]) return
    if (step === 'you') patchSettings(p => ({ ...p, profile: { ...p.profile, fullName: name.trim(), email: email.trim(), phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`, initials: name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() } }))
    if (step === 'location') patchSettings(p => ({ ...p, address: { ...p.address, pincode: pin, shopNo: shopNo.trim(), city: area?.split(',')[0] ?? p.address.city } }))
    if (step === 'ready') { setDemo(true); return }
    const i = ORDER.indexOf(step)
    setStep(ORDER[i + 1])
  }

  // OTP resend timer and auto-verify on the 6th digit
  useEffect(() => {
    if (step !== 'otp') return
    setSecs(30); setOtp('')
    const t = setInterval(() => setSecs(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [step])
  useEffect(() => { if (step === 'otp' && otp.length === 6) setStep('you') }, [otp, step])

  const keys = useRef({ next, back, step, demo })
  keys.current = { next, back, step, demo }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { step: s, demo: d } = keys.current
      if (s === 'store' || d) return // StoreDetailsScreen and the demo sheets handle their own keys
      if (e.key === 'Escape') { e.preventDefault(); keys.current.back(); return }
      const single = s === 'welcome' || s === 'phone' || s === 'otp' || s === 'ready'
      if (e.key === 'Enter' && (single || e.ctrlKey || e.metaKey)) { e.preventDefault(); keys.current.next() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const body = (() => {
    switch (step) {
      case 'welcome': return (
        <>
          <Head title="Run your whole shop from one app" sub="Bill customers, take UPI payments and open your own online store, in a few minutes." />
          <div className="flex flex-col rounded-[20px] border border-[#e8e7f5] px-[16px] py-[8px]">
            {FEATURES.map((f, n) => (
              <div key={f.title}>
                {n > 0 && <DottedLine />}
                <div className="flex items-center gap-[16px] py-[8px]">
                  <img alt="" src={f.img} className="size-[40px] object-contain" />
                  <div className="flex flex-col gap-[4px]">
                    <span className="text-[15px] font-medium text-[#141233]">{f.title}</span>
                    <span className="text-[12px] text-[#5c597a]">{f.sub}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center gap-[8px]">
            <Button fill keys="Enter" className="w-full" onClick={next}>Get started</Button>
            <span className="text-[11px] text-[#8a8a8a]">By continuing you agree to our Terms &amp; Privacy Policy</span>
          </div>
        </>
      )
      case 'phone': return (
        <>
          <Head title="Enter your mobile number" sub="We'll send a 6-digit code by SMS" onBack={back} />
          <div className="flex flex-col gap-[8px]">
            <Label>Mobile number</Label>
            <TextField value={phone} onChange={v => setPhone(v.replace(/[^\d ]/g, '').slice(0, 11))} prefix="+91" placeholder="98765 43210"
              inputProps={{ autoFocus: true, inputMode: 'numeric', 'aria-label': 'Mobile number' }} />
            <Hint>New here? We'll create your account. Already on Sell? You'll log in.</Hint>
          </div>
          <p className="rounded-[16px] bg-[#f5f5f5] p-[16px] text-[12px] text-[#646464]">Tip: use the number linked to your UPI. Online payment setup is faster later.</p>
          <Button keys="Enter" disabled={!valid.phone} onClick={next}>Send OTP</Button>
        </>
      )
      case 'otp': return (
        <>
          <Head title="Enter the 6-digit code" sub={`Sent to +91 ${digits.slice(0, 5)} ${digits.slice(5)}`} onBack={back} />
          <label className="relative flex gap-[8px]" onClick={() => otpRef.current?.focus()}>
            {Array.from({ length: 6 }, (_, n) => (
              <span key={n} className={`flex h-[64px] flex-1 items-center justify-center rounded-[16px] border-2 bg-white text-[24px] font-medium text-[#141233] ${n === otp.length ? 'border-[#261f8e]' : 'border-[#c4c4c4]'}`}>{otp[n] ?? ''}</span>
            ))}
            <input ref={otpRef} autoFocus inputMode="numeric" aria-label="6-digit code" value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className="absolute inset-0 opacity-0" />
          </label>
          <div className="flex items-center justify-between text-[12px]">
            {secs > 0 ? <span className="text-[#8a8989]">Resend code in 0:{String(secs).padStart(2, '0')}</span>
              : <button type="button" className="font-medium text-[#261f8e]" onClick={() => { setSecs(30); setOtp('') }}>Resend code</button>}
            <button type="button" className="font-medium text-[#261f8e]" onClick={back}>Change number</button>
          </div>
          <Hint>We'll fill the code automatically when the SMS arrives.</Hint>
          <Button keys="Enter" disabled={!valid.otp} onClick={next}>Verify and continue</Button>
        </>
      )
      case 'you': return (
        <>
          <Head step="Step 1 of 4 · You" title="What should we call you?" sub="This is how your team and customers see you" onBack={back} />
          <div className="flex flex-col gap-[8px]">
            <Label>Your full name</Label>
            <TextField value={name} onChange={setName} placeholder="e.g. Ravi Kumar" inputProps={{ autoFocus: true, 'aria-label': 'Your full name' }} />
            <Hint>Shown on bills and to your staff</Hint>
          </div>
          <div className="flex flex-col gap-[8px]">
            <Label>Email (optional)</Label>
            <TextField value={email} onChange={setEmail} placeholder="you@example.com" inputProps={{ type: 'email', 'aria-label': 'Email' }} />
            <Hint>For bill copies and monthly reports</Hint>
          </div>
          <Button keys="Ctrl Enter" disabled={!valid.you} onClick={next}>Continue</Button>
        </>
      )
      case 'location': return (
        <>
          <Head step="Step 3 of 4 · Location" title="Where is your shop?" sub="Customers and delivery partners use this" onBack={back} />
          <div className="relative flex h-[200px] items-center justify-center overflow-hidden rounded-[20px] bg-[#eeedfb]">
            <div className="absolute inset-0 bg-[linear-gradient(#e4e2f7_1px,transparent_1px),linear-gradient(90deg,#e4e2f7_1px,transparent_1px)] bg-[size:32px_32px]" />
            <div className="relative flex flex-col items-center gap-[8px]">
              <span className="rounded-[8px] bg-[#141233] px-[8px] py-[4px] text-[11px] text-white">{locating ? 'Finding you…' : 'Your store is here · drag the map to adjust'}</span>
              <span className="size-[24px] rounded-full border-4 border-white bg-[#261f8e] shadow-[0_4px_12px_#261f8e66]" />
            </div>
            <button type="button" onClick={() => { setLocating(true); setTimeout(() => { setLocating(false); setPin('712702') }, 800) }}
              className="press absolute bottom-[16px] rounded-full border border-[#261f8e] bg-white px-[16px] py-[8px] text-[12px] font-medium text-[#261f8e]">
              Use current location
            </button>
          </div>
          <div className="flex gap-[16px]">
            <div className="flex flex-1 flex-col gap-[8px]">
              <Label>Pincode</Label>
              <TextField value={pin} onChange={v => setPin(v.replace(/\D/g, '').slice(0, 6))} placeholder="6 digits"
                className={area ? '!border-[#14ae5c]' : ''} inputProps={{ autoFocus: true, inputMode: 'numeric', 'aria-label': 'Pincode' }} />
              {area ? <Hint ok>{area}</Hint> : <Hint>{pin.length === 6 ? 'We could not find this pincode, check it once' : ' '}</Hint>}
            </div>
            <div className="flex flex-1 flex-col gap-[8px]">
              <Label>Shop no. / Building</Label>
              <TextField value={shopNo} onChange={setShopNo} placeholder="e.g. Shop 14" inputProps={{ 'aria-label': 'Shop number or building' }} />
            </div>
          </div>
          <Hint>You can add the full address later in Store Profile › Store address.</Hint>
          <Button keys="Ctrl Enter" disabled={!valid.location} onClick={next}>Confirm location</Button>
        </>
      )
      case 'product': return (
        <>
          <Head step="Step 4 of 4 · First product" title="Add your first product" sub="Just the basics. Add details any time later." onBack={back} />
          <div className="flex flex-col gap-[8px]">
            <Label required>Product name</Label>
            <TextField value={product.name} onChange={v => setProduct(p => ({ ...p, name: v }))} placeholder="e.g. Basmati Rice" inputProps={{ autoFocus: true, 'aria-label': 'Product name' }} />
          </div>
          <div className="flex gap-[16px]">
            <div className="flex flex-1 flex-col gap-[8px]">
              <Label required>MRP / Rate</Label>
              <TextField value={product.mrp} onChange={v => setProduct(p => ({ ...p, mrp: v.replace(/[^\d.]/g, '') }))} prefix="₹" placeholder="MRP or your rate" inputProps={{ inputMode: 'decimal', 'aria-label': 'MRP' }} />
            </div>
            <div className="flex flex-1 flex-col gap-[8px]">
              <Label>Discount</Label>
              <TextField value={product.discount} onChange={v => setProduct(p => ({ ...p, discount: v.replace(/[^\d.]/g, '') }))} prefix="₹" placeholder="0" inputProps={{ inputMode: 'decimal', 'aria-label': 'Discount' }} />
            </div>
          </div>
          <div className="flex flex-col gap-[8px]">
            <Label>Sold per</Label>
            <FilterChips options={UNITS} value={product.unit} onChange={u => setProduct(p => ({ ...p, unit: u }))} />
          </div>
          <div className="flex flex-col gap-[8px]">
            <Label>Stock in hand</Label>
            <TextField value={product.stock} onChange={v => setProduct(p => ({ ...p, stock: v.replace(/\D/g, '') }))} placeholder="e.g. 50"
              suffix={<span className="text-[14px] text-[#8a8989]">{product.unit.toLowerCase()}</span>} inputProps={{ inputMode: 'numeric', 'aria-label': 'Stock in hand' }} />
          </div>
          <div className="flex flex-col gap-[8px]">
            <Button keys="Ctrl Enter" disabled={!valid.product} onClick={next}>Add product</Button>
            <Button variant="secondary" onClick={() => { setProduct(p => ({ ...p, name: '' })); setStep('ready') }}>Skip for now</Button>
          </div>
        </>
      )
      case 'ready': return (
        <ReadyStep storeLine={storeLine} area={area} product={product} onStart={next} onAddMore={() => go('products')} />
      )
      default: return null
    }
  })()

  return (
    <Stage>
      <div className="absolute inset-0 flex bg-white">
        <StoryPanel />
        <div className="no-scrollbar flex flex-1 justify-center overflow-y-auto px-[32px] py-[48px]">
          <div key={step} className="my-auto flex w-[440px] flex-col gap-[24px] animate-[tabIn_250ms_ease-out]">{body}</div>
        </div>
      </div>
      {step === 'store' && (
        <StoreDetailsScreen mode="onboarding" onBack={back} onSaved={line => { setStoreLine(line); setStep('location') }} />
      )}
      {demo && <DemoShopModal onDone={() => go('home')} />}
    </Stage>
  )
}

function ReadyStep({ storeLine, area, product, onStart, onAddMore }: {
  storeLine: string; area?: string; product: { name: string; mrp: string; unit: string }; onStart: () => void; onAddMore: () => void
}) {
  const [store, types] = storeLine.split(' · ')
  const rows: [string, string][] = [
    ['Store', storeLine ? `${store} · ${types}` : '—'],
    ['Location', area ?? '—'],
    ['First product', product.name ? `${product.name} · ₹${product.mrp} / ${product.unit.toLowerCase()}` : 'Add later'],
  ]
  return (
    <>
      <div className="flex flex-col items-center gap-[8px] text-center">
        <span className="rounded-full bg-[#14ae5c1a] px-[16px] py-[4px] text-[12px] font-medium text-[#14ae5c]">All set</span>
        <h1 className="text-[32px] font-medium leading-[1.2] tracking-[-0.64px] text-[#141233]">{store || 'Your store'} is ready!</h1>
        <p className="text-[14px] text-[#5c597a]">{product.name ? 'Your first product is in. ' : ''}Start billing now.</p>
      </div>
      <div className="flex flex-col rounded-[20px] border border-[#e4e4e4] px-[16px] py-[8px]">
        {rows.map(([k, v], n) => (
          <div key={k}>
            {n > 0 && <DottedLine />}
            <div className="flex justify-between gap-[16px] py-[8px] text-[14px]">
              <span className="text-[#8a8989]">{k}</span>
              <span className="truncate text-right text-[#141233]">{v}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-[8px]">
        <Button keys="Enter" onClick={onStart}>Start selling</Button>
        <Button variant="secondary" onClick={onAddMore}>Add more products</Button>
      </div>
    </>
  )
}
