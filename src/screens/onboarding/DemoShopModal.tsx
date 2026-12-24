// Demo store sheets (old mobile app): "<store> is ready" with three swipe cards, then "Getting your sample shop ready".
// Shown from Store Profile › Try a practice shop; onboarding's Explore demo shop goes straight to the second one (skipIntro).
// Finishing turns the practice shop on.
// Keys: ← → cards (caps beside the dots) · Enter see it in action · Esc maybe later.
import { useEffect, useRef, useState } from 'react'
import ModalShell from '../../components/ui/ModalShell'
import Button from '../../components/ui/Button'
import Kbd from '../../components/ui/Kbd'
import { useActiveStore } from '../../data/activeStore'
import { patchSettings, useSettingsState } from '../settings/settingsState'

const CARDS = [
  { title: 'Try everything safely', sub: 'Sample products and a month of bills. Nothing touches your real shop.', chips: ['Bills', 'Stock', 'Customers'], bg: 'bg-[#eef1ff]' },
  { title: 'Know if the shop makes money', sub: 'What it costs you every day, and the sales that cover it.', chips: ['Salary', 'Rent', 'Electricity', 'Profit'], bg: 'bg-[#eafaf3]' },
  { title: 'See orders come in online', sub: 'Orders on your BUY store, packed, paid and delivered.', chips: ['Orders', 'Delivery', 'UPI'], bg: 'bg-[#fff6e8]' },
]
const TASKS = ['Adding products with photos', 'Adding a month of bills', 'Working out your profit']
const TICK = 'M5 12.5l4.5 4.5L19 7.5'

export default function DemoShopModal({ onDone, onClose, skipIntro }: { onDone: () => void; onClose: () => void; /** no cards, start loading */ skipIntro?: boolean }) {
  const store = useActiveStore()
  const { storeDetails } = useSettingsState()
  const name = storeDetails.businessName || store.name
  const [card, setCard] = useState(0)
  const [done, setDone] = useState(skipIntro ? 0 : -1) // -1 = cards; 0…3 = tasks finished while loading
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  // cards play on their own until the owner moves them
  const auto = useRef(true)
  useEffect(() => {
    if (done >= 0) return
    const t = setInterval(() => auto.current && setCard(c => (c + 1) % CARDS.length), 3500)
    return () => clearInterval(t)
  }, [done])

  // loading: tick each task, then switch the practice shop on
  useEffect(() => {
    if (done < 0) return
    if (done === TASKS.length) {
      const t = setTimeout(() => { patchSettings(p => ({ ...p, practiceShop: true })); doneRef.current() }, 500)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setDone(d => d + 1), 800)
    return () => clearTimeout(t)
  }, [done])

  const keys = useRef({ start: () => setDone(0), loading: done >= 0 })
  keys.current = { start: () => setDone(0), loading: done >= 0 }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (keys.current.loading) return // ModalShell's Esc goes back to the cards
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); e.stopPropagation(); auto.current = false
        setCard(c => (c + (e.key === 'ArrowRight' ? 1 : CARDS.length - 1)) % CARDS.length)
      }
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); keys.current.start() }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  if (done >= 0) return (
    <ModalShell width={520} title="Getting your sample shop ready" subtitle="It takes a few seconds." onClose={() => (skipIntro ? onClose() : setDone(-1))}>
      <div className="flex flex-col gap-[24px]">
        <div className="h-[6px] overflow-hidden rounded-full bg-[#261f8e1a]">
          <div className="h-full rounded-full bg-[#261f8e] transition-[width] duration-700" style={{ width: `${(done / TASKS.length) * 100}%` }} />
        </div>
        <div className="flex flex-col gap-[16px]">
          {TASKS.map((t, n) => (
            <div key={t} className={`flex items-center gap-[16px] text-[16px] ${n < done ? 'text-[#141233]' : 'text-[#8a8989]'}`}>
              <span className={`flex size-[28px] items-center justify-center rounded-full ${n < done ? 'bg-[#14ae5c]' : 'border-2 border-[#e4e4e4]'}`}>
                {n < done && <svg viewBox="0 0 24 24" className="size-[16px] animate-[checkIn_200ms_ease-out]" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d={TICK} /></svg>}
              </span>
              {t}
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  )

  const c = CARDS[card]
  return (
    <ModalShell width={560} title={`${name} is ready`} subtitle="Before you add your own items, see it running." onClose={onClose}
      footer={<div className="flex w-full gap-[8px]">
        <Button variant="secondary" fill keys="Esc" onClick={onClose}>Maybe later</Button>
        <Button fill keys="Enter" onClick={() => setDone(0)}>See my shop in action</Button>
      </div>}>
      <div className="flex flex-col gap-[16px]">
        <span className="flex w-fit items-center gap-[8px] rounded-full bg-[#14ae5c1a] px-[16px] py-[4px] text-[12px] font-medium text-[#14ae5c]">
          <span className="size-[8px] rounded-full bg-[#14ae5c]" />Your shop is created
        </span>
        <div key={card} className={`flex min-h-[200px] flex-col gap-[8px] rounded-[24px] p-[24px] animate-[popIn_300ms_ease-out] ${c.bg}`}>
          <h3 className="text-[24px] font-medium leading-[1.2] text-[#141233]">{c.title}</h3>
          <p className="text-[14px] leading-[1.4] text-[#5c597a]">{c.sub}</p>
          <div className="mt-auto flex flex-wrap gap-[8px] pt-[16px]">
            {c.chips.map(x => <span key={x} className="rounded-full bg-white px-[16px] py-[8px] text-[12px] text-[#141233]">{x}</span>)}
          </div>
        </div>
        <div className="flex items-center justify-center gap-[16px]">
          <Kbd>←</Kbd>
          <div className="flex gap-[4px]">
          {CARDS.map((x, n) => (
            <button key={x.title} type="button" aria-label={x.title} onClick={() => { auto.current = false; setCard(n) }}
              className={`h-[6px] rounded-full transition-all ${n === card ? 'w-[24px] bg-[#261f8e]' : 'w-[6px] bg-[#c4c4c4]'}`} />
          ))}
          </div>
          <Kbd>→</Kbd>
        </div>
      </div>
    </ModalShell>
  )
}
