// Store Switcher & Switching Store animated modal (Figma 3757:82491 & 3757:83368).
// The store in use lives in data/activeStore.ts.
import { STORES, type StoreInfo } from '../data/stores'
import CloseButton from './ui/CloseButton'
import Radio from './ui/Radio'
import { useEffect, useState } from 'react'
import { FrameBox, useNav } from '../nav'
import { setActiveStoreId, useActiveStore } from '../data/activeStore'
import { openNewStore } from '../screens/onboarding/newStore'
import Overlay from './ui/Overlay'

function BuyPillSolid() {
  return (
    <span className="bg-buy inline-flex items-center px-[8px] py-[4px] rounded-[37px] shrink-0">
      <span className="relative h-[10.971px] w-[25.575px] block">
        <img alt="BUY" className="absolute left-0 top-0 h-[10.971px] w-[25.575px]" src="/figma/sw-buy-frame.svg" />
        <img alt="" className="absolute left-[2.55px] top-[2.19px] h-[6.237px] w-[12.837px]" src="/figma/sw-buy-a.svg" />
        <img alt="" className="absolute left-[16.35px] top-[2.18px] h-[6.082px] w-[6.777px]" src="/figma/sw-buy-b.svg" />
        <img alt="" className="absolute left-[20.95px] top-[5.89px] size-[1.882px]" src="/figma/sw-buy-dot.svg" />
      </span>
    </span>
  )
}

export default function StoreSwitcherModal({
  onClose,
  onSwitched,
}: {
  onClose: () => void
  onSwitched?: (store: StoreInfo) => void
}) {
  const active = useActiveStore()
  const { route, go } = useNav()
  const [closing, setClosing] = useState(false)
  const [switchingTo, setSwitchingTo] = useState<StoreInfo | null>(null)
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0)
  // ↑ ↓ cursor over the stores and the Add a new store row (last); Enter opens it
  const [cur, setCur] = useState(() => Math.max(0, STORES.findIndex(s => s.id === active.id)))

  // a long list scrolls; keep the ↑ ↓ row in view
  useEffect(() => { document.querySelectorAll('[data-store-row]')[cur]?.scrollIntoView({ block: 'nearest' }) }, [cur])

  const close = () => {
    if (switchingTo) return
    setClosing(true)
    setTimeout(onClose, 180)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (switchingTo) return
      // capture phase + stopPropagation: the page behind (e.g. the Products list) must not move too
      if (['Escape', 'ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) e.stopPropagation()
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        setCur(c => Math.max(0, Math.min(STORES.length, c + (e.key === 'ArrowDown' ? 1 : -1))))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        document.querySelectorAll<HTMLButtonElement>('[data-store-row]')[cur]?.click()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchingTo, cur])

  useEffect(() => {
    if (!switchingTo) return
    setStep(1)
    const t1 = setTimeout(() => setStep(2), 550)
    const t2 = setTimeout(() => setStep(3), 1150)
    const t3 = setTimeout(() => {
      setActiveStoreId(switchingTo.id)
      onSwitched?.(switchingTo)
      onClose()
    }, 1750)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchingTo])

  const pickStore = (s: StoreInfo) => {
    if (s.id === active.id) {
      close()
      return
    }
    setSwitchingTo(s)
  }

  const progressWidth = step === 0 ? '15%' : step === 1 ? '45%' : step === 2 ? '78%' : '100%'

  return (
    <div className="fixed inset-0 z-50">
      <Overlay onClick={close} className={closing ? 'fade-out' : ''} />
      <FrameBox>
        {!switchingTo ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Switch store"
            style={{ left: 480, top: 276, width: 480 }}
            className={`absolute bg-surface flex flex-col gap-[16px] p-[24px] rounded-[28px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] ${
              closing ? 'pop-out' : 'pop-in'
            }`}
          >
            <div className="flex gap-[8px] items-center w-full">
              <div className="flex flex-1 flex-col gap-[2px] items-start min-w-0">
                <p className="font-medium text-heading-h2-plus text-ink leading-tight">Switch store</p>
                <p className="text-placeholder text-body-small">{STORES.length > 1 ? `Pick a store to switch · ${STORES.length} stores` : 'You are in this store'}</p>
              </div>
              <CloseButton onClick={close} />
            </div>

            <div className="flex flex-col gap-[8px] w-full">
              <div className="slim-scrollbar edge-bar w-full flex flex-col gap-[8px] max-h-[420px] overflow-y-auto *:shrink-0">
              {STORES.map((store, i) => {
                const isSelected = store.id === active.id
                return (
                  <button
                    key={store.id}
                    type="button"
                    data-store-row
                    aria-current={isSelected || undefined}
                    onMouseEnter={() => setCur(i)}
                    onClick={() => pickStore(store)}
                    className={`flex items-center justify-between p-[12px] rounded-[15px] border border-default w-full text-left transition-colors cursor-pointer ${cur === i ? 'bg-brand/6' : 'bg-surface'}`}
                  >
                    <div className="flex gap-[8px] items-center min-w-0">
                      {store.avatar ? (
                        <div className="border-[0.5px] border-brand rounded-full shrink-0 size-[36px] overflow-hidden">
                          <img alt={store.name} className="size-full object-cover" src={store.avatar} />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center shrink-0 size-[36px]">
                          <img alt="" className="size-[30px]" src="/figma/sw-store-outline.svg" />
                        </div>
                      )}
                      <div className="flex flex-col gap-[4px] items-start min-w-0">
                        <div className="flex gap-[6px] items-center">
                          <p className="font-medium text-body-medium-plus text-ink whitespace-nowrap">{store.name}</p>
                          {store.hasBuy && <BuyPillSolid />}
                        </div>
                        <p className="text-muted text-body-small whitespace-nowrap">
                          {store.location} · {store.role}
                        </p>
                      </div>
                    </div>

                    <Radio on={isSelected} />
                  </button>
                )
              })}
              </div>

              <button
                type="button"
                data-store-row
                onMouseEnter={() => setCur(STORES.length)}
                onClick={() => {
                  onClose()
                  openNewStore(route, go)
                }}
                className={`press border border-dashed border-neutral-300 hover:border-brand flex items-center justify-between p-[12px] rounded-[15px] w-full text-left transition-colors cursor-pointer ${cur === STORES.length ? 'bg-brand/6' : ''}`}
              >
                <div className="flex flex-1 gap-[6px] items-center min-w-0">
                  <img alt="" className="size-[20px] shrink-0" src="/figma/sw-store-navy.svg" />
                  <span className="font-medium text-brand text-body-large">Add a new store</span>
                </div>
                <img alt="" className="size-[20px] shrink-0" src="/figma/sw-arrow-right.svg" />
              </button>
            </div>

            <div className="flex gap-[6px] items-center w-full">
              <img alt="" className="size-[14px] shrink-0" src="/figma/sw-info.svg" />
              <p className="text-muted text-body-small">
                Orders, billing and payments switch with the store.
              </p>
            </div>
          </div>
        ) : (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Switching to ${switchingTo.name}`}
            style={{ left: 480, top: 281, width: 480 }}
            className="absolute bg-surface flex flex-col gap-[16px] items-center px-[24px] py-[32px] rounded-[28px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] pop-in"
          >
            {/* Illustration · Switching store (300×170, 8 Figma layers with subtle CSS motion) */}
            <div className="h-[170px] relative shrink-0 w-[300px] overflow-hidden">
              <img
                alt=""
                className="absolute left-[24px] top-[147px] w-[252px] h-px"
                src="/figma/sw-anim-ground.svg"
              />
              <img
                alt=""
                className="absolute left-[33px] top-[74px] w-[84px] h-[72px]"
                src="/figma/sw-anim-shop-l.svg"
              />
              <img
                alt=""
                className="absolute left-[183px] top-[74px] w-[84px] h-[72px]"
                src="/figma/sw-anim-shop-r.svg"
              />
              <img
                alt=""
                className="absolute left-[76px] top-[26px] w-[151px] h-[41px] ill-nudge-x"
                src="/figma/sw-anim-arrow.svg"
              />
              <img
                alt=""
                className="absolute left-[128px] top-[18px] w-[31px] h-[33px] ill-float"
                src="/figma/sw-anim-parcel.svg"
              />
              <img
                alt=""
                className="absolute left-[169px] top-[16px] size-[16px] ill-float-slow"
                style={{ animationDelay: '200ms' }}
                src="/figma/sw-anim-coin1.svg"
              />
              <img
                alt=""
                className="absolute left-[183px] top-[40px] size-[14px] ill-float-slow"
                style={{ animationDelay: '450ms' }}
                src="/figma/sw-anim-coin2.svg"
              />
              <img
                alt=""
                className="absolute left-[94px] top-[19px] w-[147px] h-[53px] ill-twinkle"
                src="/figma/sw-anim-sparkles.svg"
              />
            </div>

            <div className="flex flex-col gap-[6px] items-center text-center w-full">
              <p className="font-medium text-heading-h2 text-ink">Switching to {switchingTo.name}</p>
              <p className="text-neutral-590 text-body-medium">
                Getting your orders, products and payments ready…
              </p>
            </div>

            <div className="bg-brand/10 h-[6px] overflow-hidden relative rounded-[99px] w-full">
              <div
                className="bg-brand h-[6px] rounded-[99px] transition-[width] duration-500 ease-out"
                style={{ width: progressWidth }}
              />
            </div>

            <div className="bg-neutral-30 flex flex-col gap-[10px] px-[16px] py-[14px] rounded-[16px] w-full">
              {[
                { label: 'Orders & bills', doneAt: 1 },
                { label: 'Products & stock', doneAt: 2 },
                { label: 'Payments & BUY store', doneAt: 3 },
              ].map(row => {
                const done = step >= row.doneAt
                return (
                  <div key={row.label} className="flex gap-[10px] items-center w-full">
                    {done ? (
                      <img alt="Done" className="size-[18px] shrink-0 ill-tick-reveal" src="/figma/sw-step-done.svg" />
                    ) : (
                      <img
                        alt="Loading"
                        className="size-[18px] shrink-0 animate-spin"
                        src="/figma/sw-step-spinner.svg"
                      />
                    )}
                    <p className="flex-1 min-w-0 text-label text-body-medium">{row.label}</p>
                    <p
                      className={`font-medium text-body-small whitespace-nowrap ${
                        done ? 'text-success' : 'text-brand'
                      }`}
                    >
                      {done ? 'Done' : 'Loading…'}
                    </p>
                  </div>
                )
              })}
            </div>

            <p className="text-muted text-body-small text-center">
              Keep this window open — it takes a few seconds.
            </p>
          </div>
        )}
      </FrameBox>
    </div>
  )
}
