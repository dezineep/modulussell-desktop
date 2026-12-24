// First-run onboarding, desktop (mobile ON1–ON8, section 3779:33400).
// Left: the brand story panel (Bill · Get paid · Sell online). Right: the current step.
// Welcome → phone → OTP → 1 You → 2 Your store (shared StoreDetailsScreen) → 3 Location → 4 First product → Ready
// → Demo store sheets. NewStore (Switch store › Add a new store) runs the same store steps for an owner who is
// already signed in: 1 Your store → 2 Location → 3 First product → Ready. Keys: Enter presses the button, or goes to the
// first required field still empty · ↑ ↓ ← → move between the fields · Esc back.
import BackButton from '../../components/ui/BackButton'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Stage, useNav } from '../../nav'
import Button from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { createInitialDraft } from '../products/addproduct/addProductState'
import { productFromDraft } from '../products/fromDraft'
import { products } from '../products/store'
import { CostField, MrpUnitRow, PLACEHOLDER, UnitSuffix } from '../products/addproduct/parts/pricing'
import { type Unit } from '../../data/units'
import { FieldLabel } from '../products/addproduct/parts/fields'
import DottedLine from '../../components/ui/DottedLine'
import StoreDetailsScreen, { type StoreDraft } from '../settings/StoreDetailsScreen'
import { AddressSubview } from '../settings/StoreInfoTab'
import { patchSettings, useSettingsState, type StoreAddress } from '../settings/settingsState'
import { createStore, newStoreFrom } from './newStore'
import DemoShopModal from './DemoShopModal'
import StickyCta from '../../components/ui/StickyCta'
import './onboarding.css'
import { SuccessTick } from '../../components/ui/SuccessModal'
import { ART, FeatIcon, StoreScene } from './OnboardingArt'
import { ICON } from '../newbill/assets'
import SellLogo from '../../components/SellLogo'
import { Keys } from '../../components/ui/Kbd'
import { focusField, moveByArrow } from '../../components/ui/arrowFields'
import FilterChips from '../../components/ui/FilterChips'
import { LANGS, loadLangs, setLang, stepLang, trShort, useLangPick } from '../../i18n/i18n'
import { fade } from '../../components/ui/fade'

type Step = 'welcome' | 'phone' | 'otp' | 'you' | 'store' | 'location' | 'product' | 'ready'
/** form-heavy steps use the wide, top-aligned column (old desktop layout); short steps stay centred */
const WIDE: Step[] = ['store', 'location', 'product']
const ORDER: Step[] = ['welcome', 'phone', 'otp', 'you', 'store', 'location', 'product', 'ready']
const BLANK_STORE: StoreDraft = { name: '', types: [], sellAs: ['Retailer'], gstin: '' }
const BLANK_ADDRESS: StoreAddress = { shopNo: '', road: '', landmark: '', pincode: '', city: '', district: '', state: '', pinX: 46, pinY: 45 }

const SCENES = [
  { label: 'Bill', chip: 'Bill #21126601042 printed', sub: '₹486 · 6 items', icon: '/figma/62775888-17f8-460c-807f-00fc099f801a.svg' },
  { label: 'Get paid', chip: '₹486 received', sub: 'UPI · just now', icon: ICON.qr },
  { label: 'Online order', chip: 'New BUY order', sub: '2 items · ₹340', icon: ICON.cart },
  { label: 'Delivery', chip: 'Out for delivery', sub: 'Rider on the way', icon: '/figma/25e36835-17aa-46c9-9b89-cfa307fe817f.svg' },
]
const FEATURES = [
  { icon: 'tax', title: 'Bill in seconds', sub: 'GST bills, stock and staff in one place' },
  { icon: 'operational', title: 'Take payments online', sub: 'UPI, cards and payment links' },
  { icon: 'marketing', title: 'Your own BUY store', sub: 'Customers order from your shop online' },
  { icon: 'transport', title: 'Doorstep delivery', sub: 'Assign partners and track orders' },
] as const
/** Every picture of the first screen, waited for (at most half a second) before it shows: it appears in one piece (App › LOAD) */
export const ready = Promise.race([
  Promise.all([...ART, ...SCENES.map(s => s.icon)].map(src => Object.assign(new Image(), { src }).decode().catch(() => {}))),
  new Promise(r => setTimeout(r, 500)),
])

/** Left panel: the three scenes play in a loop, like the mobile hero. */
function StoryPanel() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(v => (v + 1) % SCENES.length), 3000); return () => clearInterval(t) }, [])
  const s = SCENES[i]
  return (
    <div className="m-[16px] flex w-[560px] shrink-0 flex-col items-center gap-[32px] rounded-[32px] bg-gradient-to-b from-[#e8e4ff] via-[#f6f5ff] to-white p-[32px]">
      <Brand />
      <div className="flex flex-1 flex-col items-center justify-center gap-[32px]">
      <div className="relative pt-[56px]">
        <StoreScene scale={1.6} beat={i} />
        {/* centred on the shop's axis, like a notification the shop just sent */}
        <div className="absolute inset-x-0 top-0 flex justify-center">
          <div key={s.chip} className="flex items-center gap-[8px] rounded-full border border-[#e8e7f5] bg-white py-[8px] pl-[8px] pr-[16px] shadow-[0_8px_24px_#29248018] animate-[popIn_500ms_cubic-bezier(.34,1.56,.64,1)]">
            <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full bg-[#edebfa]">
              <img alt="" src={s.icon} className="size-[16px]" />
            </span>
            <div className="flex flex-col gap-[2px] leading-none">
              <span className="text-[13px] font-medium text-[#141233]">{s.chip}</span>
              <span className="text-[11px] text-[#5c597a]">{s.sub}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex w-[380px] gap-[8px]">
        {SCENES.map((x, n) => (
          <div key={x.label} className="flex flex-1 flex-col items-center gap-[8px]">
            <div className="h-[4px] w-full overflow-hidden rounded-[2px] bg-[#2a25801a]">
              <div className={`h-full origin-left bg-[#261f8e] ${n === i ? 'on-fill' : `transition-transform duration-300 ${n < i ? '' : 'scale-x-0'}`}`} />
            </div>
            <span className={`text-[12px] font-medium text-[#141233] transition-opacity duration-300 ${n === i ? '' : 'opacity-45'}`}>{x.label}</span>
          </div>
        ))}
      </div>
      </div>
      <p className="text-[12px] text-[#8a8989]">Billing, payments and your own online store</p>
    </div>
  )
}

/** Sell wordmark with the company line */
function Brand() {
  return (
    <div className="flex w-full items-center gap-[16px]">
      <SellLogo />
      <span className="h-[24px] w-px bg-[#261f8e33]" />
      <span className="text-[12px] font-medium text-[#5c597a]">by Modulus Seventeen</span>
    </div>
  )
}

function Head({ title, sub, step, onBack }: { title: string; sub: string; step?: string; onBack?: () => void }) {
  return (
    <div className="flex flex-col gap-[16px]">
      {onBack && (
        <BackButton onClick={onBack} />
      )}
      {step && <StepBar label={step} />}
      <div className="flex flex-col gap-[8px]">
        <h1 className="text-[32px] font-medium leading-[1.2] tracking-[-0.64px] text-[#141233]">{title}</h1>
        <p className="text-[14px] leading-[1.4] text-[#5c597a]">{sub}</p>
      </div>
    </div>
  )
}

/** "Step 1 of 4 · You" with one bar per step, as on mobile */
function StepBar({ label }: { label: string }) {
  const [n, total] = (label.match(/\d/g) ?? []).map(Number)
  return (
    <div className="flex flex-col gap-[8px]">
      <div className="flex gap-[4px]">
        {Array.from({ length: total }, (_, i) => i + 1).map(k => <div key={k} className={`h-[4px] flex-1 rounded-[2px] ${k <= n ? 'bg-[#261f8e]' : 'bg-[#261f8e1a]'}`} />)}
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

/** Every language by its own name, so an owner who reads no English finds theirs at once */
function LanguagePicker() {
  const pick = useLangPick() // the chip moves on the click itself; the words follow in one fade
  const by = (id: string) => LANGS.find(l => l.id === id)!
  return (
    <div className="flex flex-col gap-[8px]">
      <div className="flex items-center gap-[8px]"><Label>Language</Label><Keys k={['←', '→']} /></div>
      <FilterChips wrap still options={LANGS.map(l => ({ id: l.id, label: l.own }))} value={pick.id}
        onPoint={id => { loadLangs(by(id)) }} onChange={id => { setLang(by(id)).catch(() => {}) }} />
    </div>
  )
}

export default function Onboarding() { return <Flow /> }
export function NewStore() { return <Flow newStore /> }

function Flow({ newStore }: { newStore?: boolean }) {
  const { go } = useNav()
  const { profile } = useSettingsState()
  const [step, setStep] = useState<Step>(newStore ? 'store' : 'welcome')
  /** the next step slides in from the right, an earlier one from the left */
  const show = (s: Step) => { fade(() => setStep(s), ORDER.indexOf(s) < ORDER.indexOf(step) ? 'back' : 'next') }
  // a new store is only a draft until its last step; going back creates nothing
  const [draft, setDraft] = useState(BLANK_STORE)
  const [address, setAddress] = useState(BLANK_ADDRESS)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [secs, setSecs] = useState(30)
  const [name, setName] = useState(profile.fullName)
  const [email, setEmail] = useState(profile.email)
  const [storeLine, setStoreLine] = useState('')
  const [area, setArea] = useState('')
  const [product, setProduct] = useState({ name: '', mrp: '', unit: 'Piece' as Unit, cost: '', stock: '' })
  const [demo, setDemo] = useState(false)
  const otpRef = useRef<HTMLInputElement>(null)
  const colRef = useRef<HTMLDivElement>(null)
  // each step starts at the top (autofocus would otherwise scroll the column down)
  useEffect(() => { const r = requestAnimationFrame(() => colRef.current?.scrollTo({ top: 0 })); return () => cancelAnimationFrame(r) }, [step])

  const digits = phone.replace(/\D/g, '')
  /** the first field of each step that still needs filling, by its aria-label (Store and Location keep their own) */
  const need: Partial<Record<Step, string | false>> = {
    phone: digits.length !== 10 && 'Mobile number',
    otp: otp.length !== 6 && '6-digit code',
    you: name.trim().length < 2 ? 'Your full name' : !!email && !/^\S+@\S+\.\S+$/.test(email) && 'Email',
    product: product.name.trim().length < 2 ? 'Product name' : !(Number(product.mrp) > 0) && 'MRP',
  }
  const stepLabel = (n: number, name: string) => (newStore ? `Step ${n - 1} of 3 · ${name}` : `Step ${n} of 4 · ${name}`)
  const finish = () => { if (newStore) createStore(draft, address); show('ready') }
  const back = () => {
    if (newStore && step === 'store') { go(newStoreFrom()); return }
    if (step === 'welcome') { go('home'); return } // Skip
    const i = ORDER.indexOf(step); if (i > 0 && step !== 'ready') show(ORDER[i - 1])
  }
  const next = () => {
    const missing = need[step]
    if (missing) { focusField(missing); return }
    if (step === 'you') patchSettings(p => ({ ...p, profile: { ...p.profile, fullName: name.trim(), email: email.trim(), phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`, initials: name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() } }))
    if (step === 'ready') { go('home'); return }
    if (step === 'product') {
      const made = productFromDraft({ ...createInitialDraft(), name: product.name, mrp: product.mrp, unit: product.unit, purchasePrice: product.cost, stockMode: 'single', singleStock: product.stock })
      products.set(l => [made, ...l])
      finish(); return
    }
    const i = ORDER.indexOf(step)
    show(ORDER[i + 1])
  }

  // OTP resend timer and auto-verify on the 6th digit
  useEffect(() => {
    if (step !== 'otp') return
    setSecs(30); setOtp('')
    const t = setInterval(() => setSecs(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [step])
  useEffect(() => { if (step === 'otp' && otp.length === 6) show('you') }, [otp, step])

  const skip = () => { setProduct(p => ({ ...p, name: '' })); finish() }
  const keys = useRef({ next, back, skip, step, demo, newStore })
  keys.current = { next, back, skip, step, demo, newStore }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { step: s, demo: d } = keys.current
      if (d || e.defaultPrevented) return // the demo sheet has the keys
      // nothing picked yet: an arrow starts on the first field
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !(e.target as HTMLElement).closest('[data-step]')) {
        const first = document.querySelector<HTMLInputElement>('[data-step] input')
        if (first) { e.preventDefault(); first.focus() }
        return
      }
      if (s === 'welcome' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); stepLang(e.key === 'ArrowRight' ? 1 : -1); return }
      if (s === 'store') return // the store form handles its own Enter and Esc
      if (e.key === 'Escape') { e.preventDefault(); keys.current.back(); return }
      if (s === 'ready' && !keys.current.newStore && e.code === 'KeyD' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setDemo(true); return }
      if (e.key !== 'Enter') return
      // Shift Enter = the step's second button: Skip (product) · Use current location (location)
      if (e.shiftKey && s === 'product') { e.preventDefault(); keys.current.skip(); return }
      if (e.shiftKey && s === 'location') { e.preventDefault(); document.querySelector<HTMLButtonElement>('[data-locate]')?.click(); return }
      // a button that was moved to (Back, Skip, the unit list) presses itself; the address form saves itself
      if (s === 'location' || (e.target as HTMLElement).closest('button')) return
      e.preventDefault()
      keys.current.next()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const body = (() => {
    switch (step) {
      case 'welcome': return (
        <>
          <LanguagePicker />
          <Head title="Run your whole shop from one app" sub="Bill customers, take UPI payments and open your own online store, in a few minutes." />
          <div className="flex flex-col rounded-[20px] border border-[#e8e7f5] px-[16px] py-[8px]">
            {FEATURES.map((f, n) => (
              <div key={f.title}>
                {n > 0 && <DottedLine />}
                <div className="flex items-center gap-[16px] py-[8px]">
                  <FeatIcon name={f.icon} />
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
            <TextField value={phone} onChange={v => setPhone(v.replace(/\D/g, '').slice(0, 10))} prefix="+91" placeholder="10-digit number"
              inputProps={{ autoFocus: true, inputMode: 'numeric', 'aria-label': 'Mobile number' }} />
            <Hint>New here? We'll create your account. Already on Sell? You'll log in.</Hint>
          </div>
          <p className="rounded-[16px] bg-[#f5f5f5] p-[16px] text-[12px] text-[#646464]">Tip: use the number linked to your UPI. Online payment setup is faster later.</p>
          <Button keys="Enter" disabled={!!need.phone} onClick={next}>Send OTP</Button>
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
          <Button keys="Enter" disabled={!!need.otp} onClick={next}>Verify and continue</Button>
        </>
      )
      case 'you': return (
        <>
          <Head step={stepLabel(1, 'You')} title="What should we call you?" sub="This is how your team and customers see you" onBack={back} />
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
          <Button keys="Enter" disabled={!!need.you} onClick={next}>Continue</Button>
        </>
      )
      case 'store': return (
        <StoreDetailsScreen mode="onboarding" {...(newStore && { draft, onDraft: setDraft })} onBack={back} onSaved={line => { setStoreLine(line); show('location') }}
          head={<Head step={stepLabel(2, 'Your store')} title={newStore ? 'Tell us about your new store' : 'Tell us about your store'} sub="You can change these later in Store Profile" onBack={back} />} />
      )
      case 'location': return (
        <AddressSubview onBack={back} onToast={() => {}} onboarding={{
          ...(newStore && { draft: address, onDraft: setAddress }),
          onSaved: a => { setArea(a); show('product') },
          head: <Head step={stepLabel(3, 'Location')} title={newStore ? 'Where is your new store?' : 'Where is your shop?'} sub="Shown on bills, your BUY store and to delivery partners" onBack={back} />,
        }} />
      )
      case 'product': return (
        <>
          <Head step={stepLabel(4, 'First product')} title="Add your first product" sub="Just the basics. Add details any time later." onBack={back} />
          {/* same fields and parts as the main Add Product flow (Basic details) */}
          <div className="flex flex-col gap-[4px]">
            <FieldLabel required>Product Name</FieldLabel>
            <TextField value={product.name} onChange={v => setProduct(p => ({ ...p, name: v }))} placeholder="e.g. Kaju Katli" inputClass={PLACEHOLDER} inputProps={{ autoFocus: true, 'aria-label': 'Product name' }} />
          </div>
          <MrpUnitRow mrp={product.mrp} unit={product.unit} onMrp={mrp => setProduct(p => ({ ...p, mrp }))} onUnit={unit => setProduct(p => ({ ...p, unit }))} />
          <div className="flex gap-[8px] items-start w-full">
            <CostField value={product.cost} mrp={product.mrp} unit={product.unit} onChange={cost => setProduct(p => ({ ...p, cost }))} />
            <div className="flex flex-1 flex-col gap-[4px] min-w-0">
              <FieldLabel>Stock</FieldLabel>
              <TextField value={product.stock} onChange={v => setProduct(p => ({ ...p, stock: v.replace(/\D/g, '') }))} placeholder="e.g. 50" inputClass={PLACEHOLDER}
                suffix={<UnitSuffix unit={product.unit} />} inputProps={{ inputMode: 'numeric', 'aria-label': 'Stock' }} />
            </div>
          </div>
          <StickyCta>
            <div className="flex flex-1 gap-[8px]">
              <Button variant="secondary" fill keys="Shift Enter" onClick={skip}>Skip for now</Button>
              <Button fill keys="Enter" disabled={!!need.product} onClick={next}>{trShort('Add product')}</Button>
            </div>
          </StickyCta>
        </>
      )
      case 'ready': return (
        <ReadyStep newStore={newStore} storeLine={storeLine} area={area} product={product} onStart={next} onAddMore={() => go('products')} onDemo={() => setDemo(true)} />
      )
      default: return null
    }
  })()

  return (
    <Stage>
      <div data-onboarding className="absolute inset-0 flex bg-white">
        <StoryPanel />
        <div ref={colRef} className="slim-scrollbar flex flex-1 justify-center overflow-y-auto px-[32px] py-[48px] [view-transition-name:step]">
          {/* welcome is always as tall as its longest language, so the language chips stay put when a shorter one is picked */}
          <div key={step} data-step onKeyDown={moveByArrow} className={`flex w-full flex-col gap-[24px] ${WIDE.includes(step) ? 'max-w-[760px]' : 'my-auto max-w-[440px]'} ${step === 'welcome' ? 'min-h-[630px]' : ''}`}>{body}</div>
        </div>
        {step === 'welcome' && (
          <button type="button" onClick={back} className="absolute right-[16px] top-[16px] flex cursor-pointer items-center gap-[4px] rounded-full px-[16px] py-[8px] text-[12px] font-medium text-[#8a8989] hover:text-[#261f8e]">
            Skip <Keys k={['Esc']} />
          </button>
        )}
      </div>
      {demo && <DemoShopModal skipIntro onClose={() => setDemo(false)} onDone={() => go('home')} />}
    </Stage>
  )
}

/** [x, y, colour, spin] burst targets around the success tick */
const CONFETTI: [number, number, string, number][] = [
  [-88, -48, '#f5b700', 200], [-64, -88, '#261f8e', -160], [-16, -104, '#14ae5c', 240], [40, -96, '#c9c5f5', -200],
  [80, -64, '#f5b700', 180], [96, -8, '#261f8e', -240], [-96, 8, '#14ae5c', 160], [72, 40, '#c9c5f5', 220],
]
const WINS = ['Make your first bill', 'Get your first UPI payment', 'Share your BUY store']

function ReadyStep({ newStore, storeLine, area, product, onStart, onAddMore, onDemo }: {
  newStore?: boolean; storeLine: string; area?: string; product: { name: string; mrp: string; unit: string }; onStart: () => void
  /** second button: a new store adds more products, a first-time owner can look around in the demo shop */
  onAddMore: () => void; onDemo: () => void
}) {
  const [store, types] = storeLine.split(' · ')
  const rows: { icon: 'marketing' | 'transport' | 'tax'; label: string; value: string }[] = [
    { icon: 'marketing', label: 'Store', value: storeLine ? `${store} · ${types}` : 'Add in Store Profile' },
    { icon: 'transport', label: 'Location', value: area ?? 'Add in Store Profile' },
    { icon: 'tax', label: 'First product', value: product.name ? `${product.name} · ₹${product.mrp} / ${product.unit.toLowerCase()}` : 'Add later from Products' },
  ]
  return (
    <>
      <div className="flex flex-col items-center gap-[16px] text-center">
        <div className="relative">
          <SuccessTick />
          {/* one-time confetti burst */}
          {CONFETTI.map(([x, y, c, r], n) => (
            <span key={n} aria-hidden className="on-confetti absolute left-1/2 top-1/2 size-[8px] rounded-[2px]"
              style={{ background: c, '--x': `${x}px`, '--y': `${y}px`, '--r': `${r}deg`, animationDelay: `${n * 25}ms` } as React.CSSProperties} />
          ))}
        </div>
        <div className="flex flex-col gap-[8px]">
          <h1 className="text-[32px] font-medium leading-[1.2] tracking-[-0.64px] text-[#141233]">{store || 'Your store'} is ready</h1>
          <p className="text-[14px] leading-[1.4] text-[#5c597a]">{newStore ? 'You are in this store now. Use Switch store in the sidebar to go back to your others.' : 'Your 14-day free access begins today'}</p>
        </div>
      </div>
      <div className="flex flex-col rounded-[20px] border border-[#e4e4e4] px-[16px] py-[8px]">
        {rows.map((r, n) => (
          <div key={r.label}>
            {n > 0 && <DottedLine />}
            <div className="flex items-center gap-[16px] py-[8px]">
              <FeatIcon name={r.icon} />
              <div className="flex min-w-0 flex-col gap-[4px]">
                <span className="text-[12px] text-[#8a8989]">{r.label}</span>
                <span className="truncate text-[14px] font-medium text-[#141233]">{r.value}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-[16px] rounded-[20px] bg-[#f4f3fc] p-[16px]">
        <p className="text-[14px] font-medium text-[#261f8e]">Your first wins</p>
        <div className="flex gap-[8px]">
          {WINS.map((w, n) => (
            <div key={w} className="flex flex-1 flex-col gap-[8px] rounded-[16px] bg-white p-[16px]">
              <span className="flex size-[24px] items-center justify-center rounded-full bg-[#261f8e] text-[12px] font-medium text-white">{n + 1}</span>
              <span className="text-[12px] font-medium leading-[1.3] text-[#141233]">{w}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex gap-[8px]">
        {newStore ? <Button variant="secondary" fill onClick={onAddMore}>Add more products</Button>
          : <Button variant="secondary" fill keys="D" onClick={onDemo}>Explore demo shop</Button>}
        <Button fill keys="Enter" onClick={onStart}>{newStore ? 'Start selling' : 'Start my own shop'}</Button>
      </div>
      {!newStore && <p className="-mt-[8px] text-center text-[12px] text-[#8a8989]">New to Sell? The demo shop has sample products and bills to try.</p>}
    </>
  )
}
