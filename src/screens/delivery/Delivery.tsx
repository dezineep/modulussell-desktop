// 11 · Delivery settings (Figma 3159:30832) & 11a · Empty (no zones yet) (Figma 5517:126123):
// Delivery Zones table, Empty state with 4 ways to add a zone, Free delivery offer card,
// Delivery days selector card, and 12/12a/12b/12c Add delivery zone modals.
import { lazy, Suspense, useState } from 'react'
import { useTableKeys } from '../../components/ui/useTableKeys'
import { Stage, useNav } from '../../nav'
import TopBar from '../../components/TopBar'
import Button from '../../components/ui/Button'
import Kbd from '../../components/ui/Kbd'
import Toast from '../../components/ui/Toast'
import { ICON } from '../orders/assets'
import { OrdersTable, PlainCell, TwoLine, type Column } from '../orders/OrdersViews'
import { useCod } from '../buystore/buystoreState'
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
  const zones = useDeliveryZones(), codOn = useCod()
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

  const deleteZone = (z: DeliveryZone) => {
    setDeliveryZones(list => list.filter(x => x.id !== z.id))
    setToast({ title: 'Delivery zone deleted', detail: z.name })
  }

  const { cursor, setCursor } = useTableKeys({
    rows: zones,
    onOpen: z => {
      setCursor(z.id)
      setModal({ open: true, zone: z })
    },
    onToggleActive: z => toggleZone(z.id),
    onDelete: deleteZone,
    spaceTogglesActive: true,
    blocked: !!modal?.open,
    onExtraKey: (e, active) => {
      if (e.key === 'Escape' && !active) {
        e.preventDefault()
        go('buystore')
        return true
      }
    },
  })

  const toggleDay = (d: Weekday) => {
    setDays(prev => {
      const has = prev.includes(d)
      const next = has ? prev.filter(x => x !== d) : [...prev, d]
      if (next.length > 0 && !daysEnabled) setDaysEnabled(true)
      return next
    })
  }

  const zoneSubtitle = (z: DeliveryZone) => {
    const cod = !codOn ? 'Online payment only' : z.maxCod?.trim() ? `COD up to ₹${z.maxCod}` : 'No COD limit'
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
        <div className="flex shrink-0 items-center rounded-[25px] bg-brand/10 px-[8px] py-[4px]">
          <span className="font-medium leading-[1.1] text-brand text-caption tracking-[-0.1px] whitespace-nowrap">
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
          <span className="text-label">{z.chargeText}</span>
        </PlainCell>
      ),
    },
    {
      head: 'Active',
      width: '60px',
      cell: z => (
        <div onClick={e => e.stopPropagation()} className="relative flex" title="Turn on/off (F)">
          <Toggle on={z.active} onChange={() => toggleZone(z.id)} />
          {z.id === cursor && (
            <span aria-hidden className="pointer-events-none absolute -right-[4px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-brand px-[4px] text-caption font-medium leading-none text-inverse">
              F
            </span>
          )}
        </div>
      ),
    },
  ]

  return (
    <Stage height={1032}>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px]">
        <TopBar
          title="Delivery"
          subtitle="BUY Store · zones, charges and delivery days"
          onBack={() => go('buystore')}
        />

        <div className="fade-in flex flex-1 min-h-0 flex-col gap-[20px] overflow-y-auto slim-scrollbar edge-bar w-full">
          <div className="flex w-full shrink-0 flex-col items-start gap-[12px] rounded-[15px] bg-surface pt-[20px] pb-[8px]">
            <div className="flex w-full shrink-0 items-center gap-[12px]">
              <div className="flex w-[233px] shrink-0 flex-col items-start gap-[4px] leading-[1.2]">
                <p className="w-full font-medium text-body-large text-ink tracking-[-0.48px]">Delivery Zones</p>
                <p className="w-full font-normal text-muted text-caption tracking-[-0.3px]">
                  Define where you deliver and how
                </p>
              </div>
              <div className="min-w-px flex-[1_0_0]" />
              <div className="flex shrink-0 items-center gap-[6px]">
                <p className="font-medium leading-[normal] text-body-medium text-ink whitespace-nowrap">
                  {zones.length} of 3 zones used
                </p>
                {atMax && (
                  <div className="flex shrink-0 items-start rounded-[25px] bg-danger-590/8 px-[8px] py-[4px]">
                    <p className="font-normal leading-[1.2] text-danger-500 text-caption text-center tracking-[-0.3px] whitespace-nowrap">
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
                      className="absolute bg-warning-350 border-[1.5px] border-primary-610 h-[16px] left-[100px] rounded-[2px] top-[58px] w-[20px]"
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
                  <p className="font-medium text-heading-h3 text-ink">No delivery zones yet</p>
                  <p className="text-secondary text-body-small-plus">
                    Add the areas you deliver to. Only customers inside them can order delivery.
                  </p>
                </div>

                <div className="flex flex-col gap-[8px] items-start w-[560px]">
                  <div className="flex gap-[8px] items-center w-full">
                    <p className="flex-1 font-medium text-secondary text-body-medium">Four ways to add a zone</p>
                    <p className="text-placeholder text-body-small whitespace-nowrap">Up to 3 zones</p>
                  </div>
                  <div className="bg-surface border border-default flex flex-col px-[16px] py-[4px] rounded-[15px] w-full">
                    {ZONE_METHODS.map((m, idx) => (
                      <div key={m.type} className="w-full">
                        {idx > 0 && <img alt="" className="w-full h-px block" src="/figma/del-dashed.svg" />}
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, initialType: m.type })}
                          className="flex gap-[16px] items-center py-[12px] w-full text-left hover:bg-neutral-25 rounded-[10px] px-[4px] transition-colors cursor-pointer"
                        >
                          <div className="bg-brand/7 flex items-center justify-center rounded-[50px] shrink-0 size-[42px]">
                            <img
                              alt=""
                              className={m.flag ? 'h-[15px] w-[22px]' : 'size-[20px]'}
                              src={m.icon}
                            />
                          </div>
                          <div className="flex flex-1 flex-col gap-[2px] min-w-0">
                            <p className="font-medium text-body-medium-plus text-ink">{m.title}</p>
                            <p className="text-muted text-body-small">{m.desc}</p>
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
                  onDelete={deleteZone}
                />
                <div className="flex w-full items-center justify-between py-[12px]">
                  <p className="font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">
                    Turn a zone off to pause delivery there without deleting it
                  </p>
                  <div className="flex items-center gap-[16px] py-[2px]">
                    <div className="flex shrink-0 items-center gap-[6px]">
                      <Kbd icon={ICON.kEnter} />
                      <p className="font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">Edit zone</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-[6px]">
                      <Kbd>F</Kbd>
                      <p className="font-normal leading-[normal] text-placeholder text-body-small whitespace-nowrap">Turn on/off</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {zones.length > 0 && (
            <div className="flex w-full shrink-0 items-stretch gap-[8px]">
              <div className="flex min-w-px flex-[1_0_0] flex-col items-center justify-center gap-[16px] rounded-[15px] border border-solid border-default bg-surface p-[16px]">
                <div className="flex w-full shrink-0 items-center gap-[12px]">
                  <img alt="" className="block size-[24px] shrink-0" src={imgTruck} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start justify-center gap-[4px]">
                    <p className="font-medium leading-[1.2] text-neutral-710 text-body-large tracking-[-0.4px] whitespace-nowrap">
                      Free delivery
                    </p>
                    <p className="w-full font-normal leading-[1.3] text-neutral-550 text-body-small tracking-[-0.3px]">
                      {offerActive
                        ? 'Offer name "Free Delivery Over & 5 km" has been created'
                        : 'Free delivery offer deleted — turn back on or create one in Offers'}
                    </p>
                  </div>
                  <div
                    className={`flex shrink-0 items-start rounded-[25px] px-[10px] py-[4px] ${
                      offerActive ? 'bg-success-560/8' : 'bg-neutral-100'
                    }`}
                  >
                    <span
                      className={`font-medium leading-[normal] text-body-small whitespace-nowrap ${
                        offerActive ? 'text-success-560' : 'text-placeholder'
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
                    className="press flex min-w-px flex-[1_0_0] items-center justify-center gap-[4px] rounded-[30px] border border-solid border-strong px-[20px] py-[8px] transition-colors hover:bg-brand/4"
                  >
                    <img alt="" className="block size-[16px] shrink-0" src={imgEditOffer} />
                    <span className="font-medium leading-[1.2] text-brand text-body-small text-center tracking-[-0.36px] whitespace-nowrap">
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
                    className="press flex min-w-px flex-[1_0_0] items-center justify-center gap-[4px] rounded-[30px] border border-solid border-strong px-[20px] py-[8px] transition-colors hover:bg-danger-500/4"
                  >
                    <img alt="" className="block size-[16px] shrink-0" src={imgDeleteOffer} />
                    <span className="font-medium leading-[1.2] text-danger-500 text-body-small text-center tracking-[-0.36px] whitespace-nowrap">
                      {offerActive ? 'Delete Offer' : 'Restore Offer'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex min-w-px flex-[1_0_0] flex-col items-center justify-between gap-[16px] rounded-[15px] border border-solid border-default bg-surface p-[16px]">
                <div className="flex w-full shrink-0 items-center justify-between">
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[2px] whitespace-nowrap">
                    <p className="font-medium leading-[1.1] text-body-large text-ink tracking-[-0.4px]">
                      Delivery days
                    </p>
                    <p className="font-normal leading-[normal] text-placeholder text-body-small">
                      Days you deliver BUY orders
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-[8px]">
                    <p
                      className={`font-medium leading-[1.1] text-body-large tracking-[-0.16px] whitespace-nowrap transition-colors ${
                        daysEnabled ? 'text-brand' : 'text-disabled'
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
                            ? 'border border-solid border-brand/66 bg-brand/5 text-brand'
                            : 'border border-solid border-transparent bg-neutral-540/10 text-neutral-540 hover:bg-neutral-540/16'
                        }`}
                      >
                        <span className="font-medium leading-[1.2] text-body-small tracking-[-0.24px] whitespace-nowrap">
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
