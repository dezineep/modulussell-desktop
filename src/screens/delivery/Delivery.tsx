// 11 · Delivery settings (Figma 3159:30832) & 11a · Empty (no zones yet) (Figma 5517:126123):
// Delivery Zones table, Empty state with 4 ways to add a zone, Free delivery offer card,
// Delivery days selector card, and 12/12a/12b/12c Add delivery zone modals.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Stage, useNav } from '../../nav'
import Sidebar from '../../components/Sidebar'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Kbd from '../../components/ui/Kbd'
import Toast from '../../components/ui/Toast'
import { ICON } from '../orders/assets'
import { OrdersTable, PlainCell, TwoLine, type Column } from '../orders/OrdersViews'
import Toggle from '../../components/ui/Toggle'
import { setDeliveryZones, useDeliveryZones, WEEKDAYS, type DeliveryZone, type Weekday, type ZoneType } from './data'

const AddDeliveryZoneModal = lazy(() => import('./AddDeliveryZoneModal'))

const imgTruck = '/figma/1fa9a838-ccfe-49b8-b612-de2d37ddb991.svg'
const imgEditOffer = '/figma/c9777452-1137-4e8f-afdc-7dd93bd7ed0e.svg'
const imgDeleteOffer = '/figma/1344a2d6-490e-403e-a879-542ef0c530ca.svg'

const ZONE_METHODS: {
  type: ZoneType
  icon: string
  title: string
  desc: string
  flag?: boolean
}[] = [
  {
    type: 'Radius',
    icon: '/figma/del-type-radius.svg',
    title: 'Radius around your shop',
    desc: 'Pick a distance up to 50 km. You deliver and set the charge.',
  },
  {
    type: 'PIN Code',
    icon: '/figma/del-type-pin.svg',
    title: 'PIN codes',
    desc: 'For exact areas near your shop. You deliver and set the charge.',
  },
  {
    type: 'State or UT',
    icon: '/figma/del-type-state.svg',
    title: 'States or UTs',
    desc: 'For far-off orders. A delivery partner delivers at their own rates.',
  },
  {
    type: 'All India',
    icon: '/figma/del-type-india.svg',
    title: 'All India',
    desc: 'Deliver anywhere in the country. A delivery partner delivers.',
    flag: true,
  },
]

export default function Delivery() {
  const { go } = useNav()
  const zones = useDeliveryZones()
  const [cursor, setCursor] = useState<string | undefined>()
  const [modal, setModal] = useState<{ open: true; zone?: DeliveryZone; initialType?: ZoneType } | null>(null)
  const [offerActive, setOfferActive] = useState(true)
  const [daysEnabled, setDaysEnabled] = useState(false)
  const [days, setDays] = useState<Weekday[]>(['Sun'])
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)

  const atMax = zones.length >= 3

  const toggleZone = (id: string) => {
    const z = zones.find(x => x.id === id)
    if (!z) return
    setDeliveryZones(list => list.map(x => (x.id === id ? { ...x, active: !x.active } : x)))
    setCursor(id)
    setToast({
      title: z.active ? 'Delivery zone paused' : 'Delivery zone turned on',
      detail: z.name,
    })
  }

  const toggleDay = (d: Weekday) => {
    setDays(prev => {
      const has = prev.includes(d)
      const next = has ? prev.filter(x => x !== d) : [...prev, d]
      if (next.length > 0 && !daysEnabled) setDaysEnabled(true)
      return next
    })
  }

  const zoneSubtitle = (z: DeliveryZone) => {
    const cod = z.maxCod?.trim() ? `COD up to ₹${z.maxCod}` : 'No COD limit'
    return `${z.deliveryMode} · ${cod}`
  }

  const zoneTypeBadge = (z: DeliveryZone) =>
    z.zoneType === 'Radius' ? `Radius · ${z.radiusKm ?? 8} km` : z.zoneType

  const cols: Column<DeliveryZone>[] = [
    {
      head: 'Zone',
      width: 'minmax(0,1fr)',
      cell: z => <TwoLine main={z.name} sub={zoneSubtitle(z)} />,
    },
    {
      head: 'Zone type',
      width: '120px',
      cell: z => (
        <div className="flex shrink-0 items-center rounded-[25px] bg-[rgba(38,31,142,0.1)] px-[8px] py-[4px]">
          <span className="font-medium leading-[1.1] text-[#261f8e] text-[10px] tracking-[-0.1px] whitespace-nowrap">
            {zoneTypeBadge(z)}
          </span>
        </div>
      ),
    },
    {
      head: 'Delivery charge',
      width: '240px',
      cell: z => (
        <PlainCell>
          <span className="text-[#404040]">{z.chargeText}</span>
        </PlainCell>
      ),
    },
    {
      head: 'Active',
      width: '60px',
      cell: z => (
        <div onClick={e => e.stopPropagation()}>
          <Toggle on={z.active} onChange={() => toggleZone(z.id)} />
        </div>
      ),
    },
  ]

  // ↑↓ Move · Space Turn on/off · ↵ Edit zone (matches table footer hints)
  const ref = useRef({ zones, cursor, modal, toggleZone })
  ref.current = { zones, cursor, modal, toggleZone }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = ref.current
      if (s.modal || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const i = s.zones.findIndex(r => r.id === s.cursor)
        const n = e.key === 'ArrowDown' ? Math.min(s.zones.length - 1, i + 1) : Math.max(0, i - 1)
        setCursor(s.zones[n]?.id)
      } else if (e.key === ' ' && s.cursor) {
        e.preventDefault()
        s.toggleZone(s.cursor)
      } else if (e.key === 'Escape' && !document.querySelector('[aria-modal], [data-overlay]')) {
        e.preventDefault()
        go('buystore')
      } else if (e.key === 'Enter' && s.cursor) {
        const z = s.zones.find(r => r.id === s.cursor)
        if (z) {
          e.preventDefault()
          setModal({ open: true, zone: z })
        }
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <Stage height={1032}>
      <Sidebar />
      <main className="absolute left-[var(--content-left,290px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[20px] pt-[12px] pb-[24px]">
        <TopBar
          title="Delivery"
          subtitle="BUY Store · zones, charges and delivery days"
          onBack={() => go('buystore')}
        />

        <div className="fade-in flex flex-1 min-h-0 flex-col gap-[20px] overflow-y-auto no-scrollbar w-full">
          <div className="flex w-full shrink-0 flex-col items-start gap-[12px] rounded-[15px] bg-white pt-[20px] pb-[8px]">
            <div className="flex w-full shrink-0 items-center gap-[12px]">
              <div className="flex w-[233px] shrink-0 flex-col items-start gap-[4px] leading-[1.2]">
                <p className="w-full font-medium text-[16px] text-black tracking-[-0.48px]">Delivery Zones</p>
                <p className="w-full font-normal text-[#8a8989] text-[10px] tracking-[-0.3px]">
                  Define where you deliver and how
                </p>
              </div>
              <div className="min-w-px flex-[1_0_0]" />
              <div className="flex shrink-0 items-center gap-[6px]">
                <p className="font-medium leading-[normal] text-[14px] text-black whitespace-nowrap">
                  {zones.length} of 3 zones used
                </p>
                {atMax && (
                  <div className="flex shrink-0 items-start rounded-[25px] bg-[rgba(214,40,40,0.08)] px-[8px] py-[4px]">
                    <p className="font-normal leading-[1.2] text-[#f20004] text-[10px] text-center tracking-[-0.3px] whitespace-nowrap">
                      Max 3 delivery zones
                    </p>
                  </div>
                )}
                {zones.length > 0 && (
                  <Button
                    size="md"
                    icon="/figma/cust-add.svg"
                    onClick={() => setModal({ open: true })}
                    className={`ml-[6px] ${atMax ? 'opacity-45' : ''}`}
                  >
                    Add delivery zone
                  </Button>
                )}
              </div>
            </div>

            {zones.length === 0 ? (
              /* 11a · Delivery settings · Empty (no zones yet) — Figma 5517:126123 */
              <div className="flex flex-col gap-[24px] items-center pt-[24px] pb-[16px] w-full fade-in">
                <div className="flex flex-col gap-[8px] items-center pb-[8px] w-[560px] text-center">
                  <div className="h-[95px] overflow-hidden relative shrink-0 w-[140px]">
                    <img
                      alt=""
                      className="absolute left-[12px] top-[78px] w-[116px] h-[14px]"
                      src="/figma/del-empty-floor.svg"
                    />
                    <img
                      alt=""
                      className="absolute left-[22px] top-[54px] w-[96px] h-[34px]"
                      src="/figma/del-empty-area.png"
                    />
                    <div className="ill-float-slow">
                      <img
                        alt=""
                        className="absolute left-[52px] top-[20px] w-[36px] h-[46px]"
                        src="/figma/del-empty-pin.svg"
                      />
                      <img
                        alt=""
                        className="absolute left-[63px] top-[31px] size-[14px]"
                        src="/figma/del-empty-pindot.svg"
                      />
                    </div>
                    <div
                      aria-hidden
                      className="absolute bg-[#f6c453] border-[1.5px] border-[#2a2580] h-[16px] left-[100px] rounded-[2px] top-[58px] w-[20px]"
                    />
                    <img
                      alt=""
                      className="absolute left-[110px] top-[58px] h-[7px] w-[1.5px]"
                      src="/figma/del-empty-tape.svg"
                    />
                    <div className="ill-twinkle">
                      <img
                        alt=""
                        className="absolute left-[28px] top-[10px] size-[20px]"
                        src="/figma/del-empty-plusbubble.svg"
                      />
                      <img
                        alt=""
                        className="absolute left-[33px] top-[15px] size-[10px]"
                        src="/figma/del-empty-plus.svg"
                      />
                    </div>
                  </div>
                  <p className="font-medium text-[18px] text-black">No delivery zones yet</p>
                  <p className="text-[#646464] text-[13px]">
                    Add the areas you deliver to. Only customers inside them can order delivery.
                  </p>
                </div>

                <div className="flex flex-col gap-[8px] items-start w-[560px]">
                  <div className="flex gap-[8px] items-center w-full">
                    <p className="flex-1 font-medium text-[#646464] text-[14px]">Four ways to add a zone</p>
                    <p className="text-[#8b8b8b] text-[12px] whitespace-nowrap">Up to 3 zones</p>
                  </div>
                  <div className="bg-white border border-[#e4e4e4] flex flex-col px-[16px] py-[4px] rounded-[15px] w-full">
                    {ZONE_METHODS.map((m, idx) => (
                      <div key={m.type} className="w-full">
                        {idx > 0 && <img alt="" className="w-full h-px block" src="/figma/del-dashed.svg" />}
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, initialType: m.type })}
                          className="flex gap-[16px] items-center py-[12px] w-full text-left hover:bg-[#fafafa] rounded-[10px] px-[4px] transition-colors cursor-pointer"
                        >
                          <div className="bg-[#261f8e12] flex items-center justify-center rounded-[50px] shrink-0 size-[42px]">
                            <img
                              alt=""
                              className={m.flag ? 'h-[15px] w-[22px]' : 'size-[20px]'}
                              src={m.icon}
                            />
                          </div>
                          <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                            <p className="font-medium text-[15px] text-black">{m.title}</p>
                            <p className="text-[#8a8989] text-[12px]">{m.desc}</p>
                          </div>
                          <img alt="" className="size-[20px] shrink-0" src="/figma/del-arrow-right.svg" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full shrink-0 flex-col items-start">
                <OrdersTable
                  rows={zones}
                  cols={cols}
                  active={cursor}
                  dim={z => !z.active}
                  onOpen={z => {
                    setCursor(z.id)
                    setModal({ open: true, zone: z })
                  }}
                />
                <div className="flex w-full items-center justify-between py-[12px]">
                  <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">
                    Turn a zone off to pause delivery there without deleting it
                  </p>
                  <div className="flex items-center gap-[16px] py-[2px]">
                    <div className="flex shrink-0 items-center gap-[6px]">
                      <Kbd icon={ICON.kEnter} />
                      <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">Edit zone</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-[6px]">
                      <Kbd>Space</Kbd>
                      <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px] whitespace-nowrap">Turn on/off</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {zones.length > 0 && (
            <div className="flex w-full shrink-0 items-stretch gap-[8px]">
              <div className="flex min-w-px flex-[1_0_0] flex-col items-center justify-center gap-[16px] rounded-[15px] border border-solid border-[#e4e4e4] bg-white p-[16px]">
                <div className="flex w-full shrink-0 items-center gap-[12px]">
                  <img alt="" className="block size-[24px] shrink-0" src={imgTruck} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start justify-center gap-[4px]">
                    <p className="font-medium leading-[1.2] text-[#5b5b5b] text-[16px] tracking-[-0.4px] whitespace-nowrap">
                      Free delivery
                    </p>
                    <p className="w-full font-normal leading-[1.3] text-[#838181] text-[12px] tracking-[-0.3px]">
                      {offerActive
                        ? 'Offer name "Free Delivery Over & 5 km" has been created'
                        : 'Free delivery offer deleted — turn back on or create one in Offers'}
                    </p>
                  </div>
                  <div
                    className={`flex shrink-0 items-start rounded-[25px] px-[10px] py-[4px] ${
                      offerActive ? 'bg-[rgba(0,161,8,0.08)]' : 'bg-[#f2f2f2]'
                    }`}
                  >
                    <span
                      className={`font-medium leading-[normal] text-[12px] whitespace-nowrap ${
                        offerActive ? 'text-[#00a108]' : 'text-[#8b8b8b]'
                      }`}
                    >
                      {offerActive ? 'On' : 'Off'}
                    </span>
                  </div>
                </div>
                <div className="flex w-full shrink-0 items-center justify-center gap-[12px]">
                  <button
                    type="button"
                    onClick={() => go('offers')}
                    className="press flex min-w-px flex-[1_0_0] items-center justify-center gap-[4px] rounded-[30px] border border-solid border-[#e5e5e5] px-[20px] py-[8px] transition-colors hover:bg-[rgba(38,31,142,0.04)]"
                  >
                    <img alt="" className="block size-[16px] shrink-0" src={imgEditOffer} />
                    <span className="font-medium leading-[1.2] text-[#261f8e] text-[12px] text-center tracking-[-0.36px] whitespace-nowrap">
                      {offerActive ? 'Edit Offer' : 'Open Offers'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !offerActive
                      setOfferActive(next)
                      setToast({
                        title: next ? 'Free delivery offer restored' : 'Free delivery offer deleted',
                        detail: 'Free Delivery Over & 5 km',
                      })
                    }}
                    className="press flex min-w-px flex-[1_0_0] items-center justify-center gap-[4px] rounded-[30px] border border-solid border-[#e5e5e5] px-[20px] py-[8px] transition-colors hover:bg-[rgba(242,0,4,0.04)]"
                  >
                    <img alt="" className="block size-[16px] shrink-0" src={imgDeleteOffer} />
                    <span className="font-medium leading-[1.2] text-[#f20004] text-[12px] text-center tracking-[-0.36px] whitespace-nowrap">
                      {offerActive ? 'Delete Offer' : 'Restore Offer'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex min-w-px flex-[1_0_0] flex-col items-center justify-between gap-[16px] rounded-[15px] border border-solid border-[#e4e4e4] bg-white p-[16px]">
                <div className="flex w-full shrink-0 items-center justify-between">
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[2px] whitespace-nowrap">
                    <p className="font-medium leading-[1.1] text-[16px] text-black tracking-[-0.4px]">
                      Delivery days
                    </p>
                    <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px]">
                      Days you deliver BUY orders
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-[8px]">
                    <p
                      className={`font-medium leading-[1.1] text-[16px] tracking-[-0.16px] whitespace-nowrap transition-colors ${
                        daysEnabled ? 'text-[#261f8e]' : 'text-[#acacac]'
                      }`}
                    >
                      {days.length} {days.length === 1 ? 'Day' : 'Days'}
                    </p>
                    <Toggle
                      on={daysEnabled}
                      onChange={v => {
                        setDaysEnabled(v)
                        setToast({
                          title: v ? 'Scheduled delivery days turned on' : 'Scheduled delivery days turned off',
                          detail: `${days.length} ${days.length === 1 ? 'day' : 'days'} selected`,
                        })
                      }}
                    />
                  </div>
                </div>
                <div className="flex w-full shrink-0 flex-wrap items-start gap-[8px]">
                  {WEEKDAYS.map(day => {
                    const selected = days.includes(day)
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        aria-pressed={selected}
                        className={`press flex w-[64px] shrink-0 items-center justify-center rounded-[20px] px-[12px] py-[8px] transition-colors duration-150 ${
                          selected
                            ? 'border border-solid border-[rgba(38,31,142,0.66)] bg-[rgba(38,31,142,0.05)] text-[#261f8e]'
                            : 'border border-solid border-transparent bg-[rgba(129,129,129,0.1)] text-[#818181] hover:bg-[rgba(129,129,129,0.16)]'
                        }`}
                      >
                        <span className="font-medium leading-[1.2] text-[12px] tracking-[-0.24px] whitespace-nowrap">
                          {day}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {modal?.open && (
        <Suspense fallback={null}>
          <AddDeliveryZoneModal
            zone={modal.zone}
            initialType={modal.initialType}
            onClose={() => setModal(null)}
            onDelete={id => {
              const target = zones.find(z => z.id === id)
              setDeliveryZones(list => list.filter(z => z.id !== id))
              setToast({ title: 'Delivery zone deleted', detail: target?.name })
            }}
            onSave={saved => {
              const exists = zones.some(z => z.id === saved.id)
              if (exists) {
                setDeliveryZones(list => list.map(z => (z.id === saved.id ? saved : z)))
                setToast({ title: 'Delivery zone updated', detail: saved.name })
              } else if (zones.length >= 3) {
                setToast({
                  title: 'Max 3 delivery zones reached',
                  detail: 'Open an existing zone and delete it before adding a new one',
                })
              } else {
                setDeliveryZones(list => [...list, saved])
                setToast({ title: 'Delivery zone added', detail: saved.name })
              }
            }}
          />
        </Suspense>
      )}

      {toast && (
        <Toast
          key={toast.title + (toast.detail ?? '')}
          title={toast.title}
          detail={toast.detail}
          onClose={() => setToast(null)}
        />
      )}
    </Stage>
  )
}
