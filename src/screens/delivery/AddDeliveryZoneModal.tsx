// 12b · Choose zone type (5520:117970), 12a · Empty (5518:55882),
// 12 · Add zone State/PIN (3221:34245), and 12c · Radius with interactive Map (5521:56280).
import { Fragment, useEffect, useRef, useState } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { KBD_ENTER } from '../../components/ui/Kbd'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import { useExit } from '../../components/ui/useExit'
import { useCod } from '../buystore/buystoreState'
import { useSettingsState } from '../settings/settingsState'
import {
  PIN_SUGGESTIONS,
  STATE_SUGGESTIONS,
  summarizeCharge,
  type DeliveryZone,
  type FeeTier,
  type ZoneType,
} from './data'

const imgTrashSm = '/icons/trash.svg'
const imgPlusNavy = '/figma/2916c15f-d23a-4331-884e-99fb00e3c1e9.svg'
const imgTrashLg = '/icons/trash.svg'

const CHOOSE_OPTIONS: {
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
    desc: 'Pick a distance up to 50 km from your store',
  },
  {
    type: 'PIN Code',
    icon: '/figma/del-type-pin.svg',
    title: 'PIN codes',
    desc: 'Add the PIN codes you deliver to',
  },
  {
    type: 'State or UT',
    icon: '/figma/del-type-state.svg',
    title: 'State or Union Territory',
    desc: 'Add states or UTs. A delivery partner delivers',
  },
  {
    type: 'All India',
    icon: '/figma/del-type-india.svg',
    title: 'All India',
    desc: 'Deliver anywhere in the country. A delivery partner delivers',
    flag: true,
  },
]

function subtitleForType(t: ZoneType) {
  if (t === 'Radius') return 'Radius around your shop'
  if (t === 'PIN Code') return 'PIN codes'
  if (t === 'All India') return 'All India'
  return 'State or Union Territory'
}

export default function AddDeliveryZoneModal({
  zone,
  initialType,
  onClose,
  onSave,
  onDelete,
}: {
  zone?: DeliveryZone | null
  initialType?: ZoneType
  onClose: () => void
  onSave: (zone: DeliveryZone) => void
  onDelete?: (id: string) => void
}) {
  const isEdit = !!zone
  const [closing, close] = useExit(onClose)

  const [step, setStep] = useState<'choose' | 'form'>(zone || initialType ? 'form' : 'choose')
  const [zoneType, setZoneType] = useState<ZoneType>(zone?.zoneType ?? initialType ?? 'State or UT')

  const [name, setName] = useState(() => {
    if (zone) return zone.name
    if (initialType === 'Radius') return 'Within 8 km'
    if (initialType === 'All India') return 'All India'
    return ''
  })
  const [radiusKm, setRadiusKm] = useState<number>(zone?.radiusKm ?? 8)
  const [mapZoom, setMapZoom] = useState<number>(1)
  const { city, district } = useSettingsState().address
  const [storeLocation, setStoreLocation] = useState([...new Set([city, district])].join(', '))
  const [editingLocation, setEditingLocation] = useState(false)

  const [areas, setAreas] = useState<string[]>(zone ? zone.areas : [])
  const [addingArea, setAddingArea] = useState(false)
  const [areaDraft, setAreaDraft] = useState('')
  const [tiers, setTiers] = useState<FeeTier[]>(() => {
    if (zone) return zone.tiers
    if (initialType === 'Radius') {
      return [
        { id: 't1', amount: '20', range: '0–3 Km', base: true },
        { id: 't2', amount: '8', range: '3–8 Km' },
      ]
    }
    return [{ id: 'f1', amount: '', range: '', base: true }]
  })
  const [minOrder, setMinOrder] = useState(zone ? zone.minOrder : '')
  const [maxCod, setMaxCod] = useState(zone?.maxCod ?? ''), codOn = useCod()
  const areaInputRef = useRef<HTMLInputElement>(null)

  const selectType = (t: ZoneType) => {
    setZoneType(t)
    if (t === 'Radius') {
      setName('Within 8 km')
      setRadiusKm(8)
      setTiers([
        { id: 't1', amount: '20', range: '0–3 Km', base: true },
        { id: 't2', amount: '8', range: '3–8 Km' },
      ])
      setMinOrder('100')
      setMaxCod('2,000')
    } else if (t === 'All India') {
      setName('All India')
      setAreas(['All India'])
      setTiers([{ id: 't1', amount: '', range: '', base: true }])
      setMinOrder('')
      setMaxCod('')
    } else {
      setName('')
      setAreas([])
      setTiers([{ id: 'f1', amount: '', range: '', base: true }])
      setMinOrder('')
      setMaxCod('')
    }
    setStep('form')
  }

  const areaLabel =
    zoneType === 'PIN Code'
      ? `PIN Codes${areas.length > 0 ? ` ( ${areas.length} )` : ''}`
      : `States or Union Territories${areas.length > 0 ? ` ( ${areas.length} )` : ''}`
  const addAreaLabel = zoneType === 'PIN Code' ? 'Add PIN Code' : 'Add State or UT'

  const commitArea = (val: string) => {
    const clean = val.trim()
    if (clean && !areas.includes(clean)) setAreas(a => [...a, clean])
    setAreaDraft('')
    setAddingArea(false)
  }

  const addTier = () => {
    setTiers(list => {
      const last = list[list.length - 1]
      const prevMax = Number(last?.range.match(/(\d+)\s*Km/i)?.[1] ?? (zoneType === 'Radius' ? 8 : 40))
      const nextMax = zoneType === 'Radius' ? Math.max(prevMax + 5, radiusKm) : prevMax + 40
      return [
        ...list,
        { id: `f-${Date.now()}`, amount: zoneType === 'Radius' ? '10' : '25', range: `${prevMax}–${nextMax} Km` },
      ]
    })
  }

  const updateTier = (id: string, patch: Partial<FeeTier>) => {
    setTiers(list => list.map(t => (t.id === id ? { ...t, ...patch } : t)))
  }

  const ready =
    step === 'form' &&
    !!name.trim() &&
    (zoneType === 'Radius' || zoneType === 'All India' || areas.length > 0)

  const save = () => {
    if (!ready) return
    const isPartner = zoneType === 'State or UT' || zoneType === 'All India'
    onSave({
      id: zone?.id ?? `z-${Date.now()}`,
      name: name.trim(),
      deliveryMode: zone?.deliveryMode ?? (isPartner ? 'External Delivery' : 'Own Delivery'),
      zoneType,
      radiusKm: zoneType === 'Radius' ? radiusKm : undefined,
      chargeText: summarizeCharge(tiers, zoneType),
      active: zone?.active ?? true,
      areas: zoneType === 'All India' ? ['All India'] : areas,
      tiers: tiers.filter(t => t.amount.trim() || t.range.trim() || t.base),
      minOrder: minOrder.trim(),
      maxCod: maxCod.trim(),
    })
    close()
  }

  const keys = useRef({ close, save, ready })
  keys.current = { close, save, ready }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        keys.current.close()
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && keys.current.ready) {
        e.preventDefault()
        e.stopPropagation()
        keys.current.save()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [])

  useEffect(() => {
    if (addingArea) areaInputRef.current?.focus()
  }, [addingArea])

  const suggestions = (zoneType === 'PIN Code' ? PIN_SUGGESTIONS : STATE_SUGGESTIONS).filter(
    s => !areas.includes(s),
  )

  // Live map circle size (proportional 96px..264px inside 398x300 map container)
  const circleDiameter = Math.round((88 + (radiusKm / 50) * 176) * mapZoom)
  const radiusLineWidth = Math.round(circleDiameter / 2)

  return (
    <StagePortal>
      <div className="absolute inset-0 z-50">
        <div className={closing ? 'fade-out' : ''}>
          <Overlay onClick={close} />
        </div>
        <FrameBox>
          {step === 'choose' ? (
            /* 12b · Delivery · Add zone · Choose zone type (Figma 5520:117970, 560×467) */
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Choose delivery zone type"
              style={{ left: 440, top: 282, width: 560 }}
              className={`absolute flex flex-col items-start gap-[24px] overflow-clip rounded-[28px] bg-surface p-[24px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] ${
                closing ? 'pop-out' : 'pop-in'
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <div className="flex flex-1 flex-col gap-[4px] leading-[1.1]">
                  <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">Add Delivery Zone</p>
                  <p className="text-tertiary text-body-small tracking-[-0.24px]">
                    How do you want to mark this zone?
                  </p>
                </div>
                <CloseButton onClick={close} />
              </div>

              <div className="flex w-full flex-col items-start">
                {CHOOSE_OPTIONS.map((opt, idx) => (
                  <Fragment key={opt.type}>
                    {idx > 0 && <img alt="" className="h-px w-full block" src="/figma/del-dashed.svg" />}
                    <button
                      type="button"
                      onClick={() => selectType(opt.type)}
                      className="flex w-full items-center gap-[16px] py-[16px] px-[4px] text-left hover:bg-neutral-25 rounded-[12px] transition-colors cursor-pointer"
                    >
                      <div className="flex size-[42px] shrink-0 items-center justify-center rounded-[50px] bg-brand/7">
                        <img
                          alt=""
                          className={opt.flag ? 'h-[15px] w-[22px]' : 'size-[20px]'}
                          src={opt.icon}
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                        <p className="font-medium text-body-large text-ink">{opt.title}</p>
                        <p className="text-placeholder text-body-small">{opt.desc}</p>
                      </div>
                      <img alt="" className="size-[20px] shrink-0" src="/figma/del-arrow-right.svg" />
                    </button>
                  </Fragment>
                ))}
              </div>

            </div>
          ) : zoneType === 'Radius' ? (
            /* 12c · Delivery · Add zone · Radius (Figma 5521:56280, 880×671) */
            <div
              role="dialog"
              aria-modal="true"
              aria-label={isEdit ? 'Edit Delivery Zone Radii' : 'Add Delivery Zone Radius'}
              style={{ left: 280, top: 180, width: 880 }}
              className={`absolute flex flex-col items-start gap-[24px] overflow-clip rounded-[28px] bg-surface p-[24px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] ${
                closing ? 'pop-out' : 'pop-in'
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <div className="flex flex-1 flex-col gap-[4px] leading-[1.1]">
                  <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">
                    {isEdit ? 'Edit Delivery Zone' : 'Add Delivery Zone'}
                  </p>
                  <p className="text-tertiary text-body-small tracking-[-0.24px]">Radius around your shop</p>
                </div>
                <CloseButton onClick={close} />
              </div>

              <div className="flex w-full items-start gap-[28px]">
                {/* Left Column */}
                <div className="flex flex-1 flex-col gap-[24px] min-w-0">
                  <div className="flex flex-col gap-[4px] w-full">
                    <label className="flex items-center gap-[4px] text-body-medium">
                      <span className="font-medium text-ink tracking-[-0.35px]">Zone Name</span>
                      <span className="font-bold text-danger-400">*</span>
                    </label>
                    <input
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Within 8 km"
                      className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] w-full focus:border-brand outline-none text-default placeholder:text-placeholder"
                    />
                  </div>

                  {/* Interactive Radius Slider */}
                  <div className="flex flex-col gap-[8px] w-full">
                    <div className="flex items-center gap-[8px] w-full">
                      <span className="flex-1 font-medium text-body-medium text-ink">Delivery radius</span>
                      <span className="bg-brand/7 px-[8px] py-[4px] rounded-[24px] font-semibold text-brand text-body-medium">
                        {radiusKm} km
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={50}
                      value={radiusKm}
                      onChange={e => {
                        const km = Number(e.target.value)
                        setRadiusKm(km)
                        if (!isEdit && (name.startsWith('Within ') || !name)) {
                          setName(`Within ${km} km`)
                        }
                      }}
                      aria-label="Delivery radius in kilometers"
                      className="w-full h-[6px] accent-brand cursor-pointer"
                    />
                    <div className="flex items-start justify-between text-placeholder text-body-small w-full">
                      <span>0</span>
                      <span>10</span>
                      <span>20</span>
                      <span>30</span>
                      <span>40</span>
                      <span>50 km</span>
                    </div>
                    <p className="text-placeholder text-body-small">Up to 50 km from your store</p>
                  </div>

                  {/* Fee Structure Card */}
                  <div className="flex flex-col gap-[8px] w-full">
                    <p className="font-medium text-body-medium text-ink tracking-[-0.35px]">Delivery Fee Structure</p>
                    <div className="flex flex-col gap-[16px] w-full">
                      <div className="border border-neutral-270 rounded-[20px] px-[16px] flex flex-col w-full">
                        {tiers.map((tier, idx) => (
                          <Fragment key={tier.id}>
                            {idx > 0 && <img alt="" className="h-px w-full block" src="/figma/del-dashed.svg" />}
                            <div className="flex items-center gap-[16px] py-[16px] w-full">
                              <div className="flex flex-1 items-center gap-[24px] min-w-0">
                                <div className="flex items-end gap-[4px] w-[70px] shrink-0">
                                  <span className="font-medium text-placeholder text-body-medium">₹</span>
                                  <input
                                    value={tier.amount}
                                    inputMode="numeric"
                                    aria-label="Fee amount"
                                    onChange={e => updateTier(tier.id, { amount: e.target.value.replace(/[^\d]/g, '') })}
                                    className="w-[30px] bg-transparent font-medium text-placeholder focus:text-ink text-body-medium outline-none"
                                  />
                                  {!tier.base && <span className="text-placeholder text-body-small">/Km</span>}
                                </div>
                                <input
                                  value={tier.range}
                                  aria-label="Distance range"
                                  onChange={e => updateTier(tier.id, { range: e.target.value })}
                                  className="min-w-0 flex-1 bg-transparent text-disabled focus:text-ink text-body-medium outline-none"
                                />
                              </div>
                              {tier.base && (
                                <span className="bg-brand/10 px-[8px] py-[4px] rounded-[29px] font-medium text-brand text-caption tracking-[-0.2px] whitespace-nowrap">
                                  Base Price
                                </span>
                              )}
                              <button
                                type="button"
                                aria-label="Remove tier"
                                onClick={() => setTiers(list => (list.length > 1 ? list.filter(t => t.id !== tier.id) : list))}
                                className="press shrink-0 rounded-[6px] p-[2px] hover:bg-danger-500/8"
                              >
                                <img alt="" className="size-[20px]" src={imgTrashLg} />
                              </button>
                            </div>
                          </Fragment>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={addTier}
                        className="press self-start flex items-center gap-[4px] rounded-[46px] border border-brand px-[16px] py-[8px] hover:bg-brand/5 cursor-pointer"
                      >
                        <img alt="" className="size-[18px]" src={imgPlusNavy} />
                        <span className="font-medium text-brand text-body-medium tracking-[-0.14px]">
                          Add More Delivery Charge
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Interactive Map + Order limits */}
                <div className="flex flex-1 flex-col gap-[24px] min-w-0">
                  <div className="flex flex-col gap-[8px] w-full">
                    <p className="font-medium text-body-medium text-ink">Area on map</p>
                    <div className="bg-neutral-60 border border-default h-[300px] overflow-hidden relative rounded-[16px] w-full">
                      <div className="absolute bg-success-80 h-[60px] left-[23px] rounded-[12px] top-[199px] w-[90px]" />
                      <img alt="" className="absolute h-[90px] left-[299px] top-[-31px] w-[140px]" src="/figma/del-map-lake.svg" />
                      <img alt="" className="absolute h-[60px] left-[-1px] top-[109px] w-full object-cover" src="/figma/del-map-road-h.svg" />
                      <img alt="" className="absolute h-[300px] left-[139px] top-[-1px] w-[110px]" src="/figma/del-map-road-v.svg" />
                      <img alt="" className="absolute h-[20px] left-[-1px] top-[39px] w-full object-cover" src="/figma/del-map-st1.svg" />
                      <img alt="" className="absolute h-[20px] left-[-1px] top-[229px] w-full object-cover" src="/figma/del-map-st2.svg" />
                      <img alt="" className="absolute h-[300px] left-[39px] top-[-1px] w-[20px]" src="/figma/del-map-st3.svg" />
                      <img alt="" className="absolute h-[300px] left-[329px] top-[-1px] w-[20px]" src="/figma/del-map-st4.svg" />

                      {/* Dynamic Concentric Radius Circle */}
                      <div
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-brand bg-brand/10 transition-all duration-150 pointer-events-none"
                        style={{ width: circleDiameter, height: circleDiameter }}
                      />
                      {/* Dashed radius line + live km pill */}
                      <div
                        className="absolute left-1/2 top-1/2 -translate-y-1/2 border-t border-dashed border-brand transition-all duration-150 pointer-events-none"
                        style={{ width: radiusLineWidth }}
                      />
                      <div
                        className="absolute top-[116px] bg-surface border border-brand px-[8px] py-[4px] rounded-[24px] transition-all duration-150"
                        style={{ left: `calc(50% + ${Math.max(24, Math.min(95, Math.round(radiusLineWidth * 0.45)))}px)` }}
                      >
                        <span className="font-semibold text-brand text-body-small whitespace-nowrap">{radiusKm} km</span>
                      </div>

                      {/* Store center pin + label */}
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-brand border-[3px] border-surface flex items-center justify-center rounded-full shadow-[0_4px_12px_--alpha(var(--color-brand)/24%)] size-[40px]">
                        <img alt="" className="size-[20px]" src="/figma/del-map-store.svg" />
                      </div>
                      <div className="absolute left-1/2 top-[177px] -translate-x-1/2 bg-surface px-[8px] py-[4px] rounded-[24px] shadow-xs">
                        <span className="font-medium text-body-small text-ink whitespace-nowrap">Your store</span>
                      </div>

                      {/* Map Zoom Controls */}
                      <div className="absolute right-[15px] top-[15px] bg-surface border border-default rounded-[12px] overflow-hidden flex flex-col">
                        <button
                          type="button"
                          onClick={() => setMapZoom(z => Math.min(1.3, Number((z + 0.15).toFixed(2))))}
                          aria-label="Zoom in map"
                          className="flex items-center justify-center size-[32px] hover:bg-neutral-30 cursor-pointer"
                        >
                          <img alt="" className="size-[16px]" src="/figma/del-map-zoom-in.svg" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMapZoom(z => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                          aria-label="Zoom out map"
                          className="flex items-center justify-center size-[32px] border-t border-neutral-100 hover:bg-neutral-30 cursor-pointer"
                        >
                          <img alt="" className="size-[16px]" src="/figma/del-map-zoom-out.svg" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-[8px] w-full">
                      <img alt="" className="size-[16px] shrink-0" src="/figma/del-map-pin.svg" />
                      {editingLocation ? (
                        <input
                          autoFocus
                          value={storeLocation}
                          onChange={e => setStoreLocation(e.target.value)}
                          onBlur={() => setEditingLocation(false)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') setEditingLocation(false)
                          }}
                          className="flex-1 min-w-0 bg-surface border border-brand rounded-[8px] px-[8px] py-[2px] text-body-small text-default outline-none"
                        />
                      ) : (
                        <p className="flex-1 min-w-0 text-placeholder text-body-small truncate">
                          Centred on your store · {storeLocation}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingLocation(v => !v)}
                        className="font-medium text-brand text-body-small whitespace-nowrap hover:underline cursor-pointer"
                      >
                        {editingLocation ? 'Done' : 'Change'}
                      </button>
                    </div>
                  </div>

                  {/* Side-by-side Order limits */}
                  <div className="flex gap-[8px] items-start w-full">
                    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                      <label className="flex items-center gap-[4px] text-body-medium">
                        <span className="font-medium text-ink tracking-[-0.35px]">Minimum order (₹)</span>
                        <span className="text-neutral-350 tracking-[-0.42px]">( Optional )</span>
                      </label>
                      <div className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                        <span className="text-brand text-body-large">₹</span>
                        <input
                          value={minOrder}
                          inputMode="numeric"
                          onChange={e => setMinOrder(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="e.g. 199"
                          className="flex-1 min-w-0 bg-transparent font-medium text-neutral-610 focus:text-ink text-body-large outline-none placeholder:text-placeholder"
                        />
                      </div>
                      <p className="text-placeholder text-body-small">Smaller orders can’t be placed</p>
                    </div>
                    <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                      <label className="flex items-center gap-[4px] text-body-medium">
                        <span className="font-medium text-ink tracking-[-0.35px]">Max COD order (₹)</span>
                        <span className="text-neutral-350 tracking-[-0.42px]">( Optional )</span>
                      </label>
                      <div className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                        <span className="text-brand text-body-large">₹</span>
                        <input
                          value={maxCod} disabled={!codOn}
                          inputMode="numeric"
                          onChange={e => setMaxCod(e.target.value.replace(/[^\d,]/g, ''))}
                          placeholder="e.g. 2,000"
                          className="flex-1 min-w-0 bg-transparent font-medium text-neutral-610 focus:text-ink text-body-large outline-none placeholder:text-placeholder"
                        />
                      </div>
                      <p className="text-placeholder text-body-small">{codOn ? 'Above this, online payment only' : 'Cash on Delivery is off in BUY Store'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <PopupFooter
                hints={[
                  { k: 'Esc', label: 'Cancel' },
                  { k: 'Ctrl', icon: KBD_ENTER, label: 'Save zone' },
                ]}
                actions={
                  <>
                    {isEdit && zone && onDelete && (
                      <Button size="md"
                        variant="danger"
                        onClick={() => {
                          onDelete(zone.id)
                          close()
                        }}
                      >
                        Delete Zone
                      </Button>
                    )}
                    <Button size="md" variant="secondary" onClick={close}>
                      Cancel
                    </Button>
                    <Button size="md" disabled={!ready} onClick={save}>
                      Confirm and Save Zone
                    </Button>
                  </>
                }
              />
            </div>
          ) : (
            /* 12a · Empty (5518:55882) & 12 · Filled State/PIN/All India (3221:34245), 647px wide */
            <div
              role="dialog"
              aria-modal="true"
              aria-label={isEdit ? 'Edit Delivery Zone' : 'Add Delivery Zone'}
              style={{ left: 396, top: 181, width: 647 }}
              className={`absolute flex flex-col items-start gap-[24px] overflow-clip rounded-[28px] bg-surface p-[24px] shadow-[0_24px_64px_--alpha(var(--color-primary-930)/28%)] ${
                closing ? 'pop-out' : 'pop-in'
              }`}
            >
              <div className="flex w-full items-center gap-[8px]">
                <div className="flex flex-1 flex-col gap-[4px] leading-[1.1]">
                  <p className="font-medium text-heading-h2 text-ink tracking-[-0.4px]">
                    {isEdit ? 'Edit Delivery Zone' : 'Add Delivery Zone'}
                  </p>
                  <p className="text-tertiary text-body-small tracking-[-0.24px]">{subtitleForType(zoneType)}</p>
                </div>
                <CloseButton onClick={close} />
              </div>

              <div className="flex w-full flex-col gap-[24px] max-h-[560px] overflow-y-auto slim-scrollbar edge-bar">
                <div className="flex flex-col gap-[4px] w-full">
                  <label className="flex items-center gap-[4px] text-body-medium">
                    <span className="font-medium text-ink tracking-[-0.35px]">Zone Name</span>
                    <span className="font-bold text-danger-400">*</span>
                  </label>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Koramangala"
                    className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] w-full focus:border-brand outline-none text-default placeholder:text-placeholder"
                  />
                </div>

                {zoneType !== 'All India' && (
                  <div className="flex flex-col gap-[16px] w-full">
                    <div className="flex flex-col gap-[8px] w-full">
                      <p className="font-medium text-body-medium text-ink tracking-[-0.35px]">{areaLabel}</p>
                      {areas.length === 0 ? (
                        <p className="font-medium text-placeholder text-body-small">
                          {zoneType === 'PIN Code'
                            ? 'No PIN codes added yet. Add at least one to save this zone.'
                            : 'No states added yet. Add at least one to save this zone.'}
                        </p>
                      ) : (
                        <div className="grid w-full grid-cols-2 gap-[8px]">
                          {areas.map(area => (
                            <div
                              key={area}
                              className="flex min-w-0 items-center justify-between rounded-[10px] border border-neutral-320 bg-surface p-[8px]"
                            >
                              <span className="truncate text-neutral-540 text-body-large tracking-[-0.16px]">{area}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${area}`}
                                onClick={() => setAreas(list => list.filter(x => x !== area))}
                                className="press shrink-0 rounded-[6px] p-[2px] hover:bg-danger-500/8"
                              >
                                <img alt="" className="size-[18px]" src={imgTrashSm} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {addingArea ? (
                      <div className="fade-in flex flex-col gap-[8px] w-full">
                        <div className="flex items-center gap-[8px]">
                          <input
                            ref={areaInputRef}
                            value={areaDraft}
                            onChange={e => setAreaDraft(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                commitArea(areaDraft)
                              } else if (e.key === 'Escape') {
                                e.stopPropagation()
                                setAddingArea(false)
                                setAreaDraft('')
                              }
                            }}
                            placeholder={zoneType === 'PIN Code' ? 'Enter 6-digit PIN code' : 'Enter state or UT name'}
                            className="min-w-0 flex-1 rounded-[12px] border border-brand bg-surface px-[12px] py-[8px] text-body-medium text-default outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => commitArea(areaDraft)}
                            className="press rounded-[20px] bg-brand px-[16px] py-[8px] font-medium text-body-small text-inverse"
                          >
                            Add
                          </button>
                        </div>
                        {suggestions.length > 0 && (
                          <div className="flex flex-wrap gap-[6px]">
                            {suggestions.slice(0, 5).map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => commitArea(s)}
                                className="press rounded-[20px] border border-brand/30 bg-brand/5 px-[10px] py-[4px] text-body-small text-brand hover:bg-brand/10"
                              >
                                + {s}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingArea(true)}
                        className="press self-start flex items-center gap-[4px] rounded-[46px] border border-brand px-[16px] py-[8px] hover:bg-brand/5 cursor-pointer"
                      >
                        <img alt="" className="size-[18px]" src={imgPlusNavy} />
                        <span className="font-medium text-brand text-body-medium tracking-[-0.14px]">
                          {addAreaLabel}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Delivery Fee Structure */}
                <div className="flex flex-col gap-[8px] w-full">
                  <p className="font-medium text-body-medium text-ink tracking-[-0.35px]">Delivery Fee Structure</p>
                  <div className="flex flex-col gap-[16px] w-full">
                    <div className="border border-neutral-270 rounded-[20px] px-[16px] flex flex-col w-full">
                      {tiers.map((tier, idx) => (
                        <Fragment key={tier.id}>
                          {idx > 0 && <img alt="" className="h-px w-full block" src="/figma/del-dashed.svg" />}
                          <div className="flex items-center gap-[16px] py-[16px] w-full">
                            <div className="flex flex-1 items-center gap-[24px] min-w-0">
                              <div className="flex items-end gap-[4px] w-[70px] shrink-0">
                                <span className={`font-medium text-body-large ${tier.amount ? 'text-placeholder' : 'text-neutral-350'}`}>₹</span>
                                <input
                                  value={tier.amount}
                                  inputMode="numeric"
                                  placeholder="0"
                                  aria-label="Fee amount"
                                  onChange={e => updateTier(tier.id, { amount: e.target.value.replace(/[^\d]/g, '') })}
                                  className="w-[30px] bg-transparent font-medium text-placeholder focus:text-ink placeholder:text-placeholder text-body-large outline-none"
                                />
                                {!tier.base && <span className="text-placeholder text-body-small">/Km</span>}
                              </div>
                              <input
                                value={tier.range}
                                placeholder="Up to … Km"
                                aria-label="Distance range"
                                onChange={e => updateTier(tier.id, { range: e.target.value })}
                                className="min-w-0 flex-1 bg-transparent text-disabled focus:text-ink placeholder:text-placeholder text-body-large outline-none"
                              />
                            </div>
                            {tier.base && (
                              <span className="bg-brand/10 px-[8px] py-[4px] rounded-[29px] font-medium text-brand text-caption tracking-[-0.2px] whitespace-nowrap">
                                Base Price
                              </span>
                            )}
                            {tiers.length > 1 && (
                              <button
                                type="button"
                                aria-label="Remove tier"
                                onClick={() => setTiers(list => list.filter(t => t.id !== tier.id))}
                                className="press shrink-0 rounded-[6px] p-[2px] hover:bg-danger-500/8"
                              >
                                <img alt="" className="size-[20px]" src={imgTrashLg} />
                              </button>
                            )}
                          </div>
                        </Fragment>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={addTier}
                      className="press self-start flex items-center gap-[4px] rounded-[46px] border border-brand px-[16px] py-[8px] hover:bg-brand/5 cursor-pointer"
                    >
                      <img alt="" className="size-[18px]" src={imgPlusNavy} />
                      <span className="font-medium text-brand text-body-medium tracking-[-0.14px]">
                        Add More Delivery Charge
                      </span>
                    </button>
                  </div>
                </div>

                {/* Order limits */}
                <div className="flex gap-[8px] items-start w-full">
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <label className="flex items-center gap-[4px] text-body-medium">
                      <span className="font-medium text-ink tracking-[-0.35px]">Minimum order (₹)</span>
                      <span className="text-neutral-350 tracking-[-0.42px]">( Optional )</span>
                    </label>
                    <div className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                      <span className="text-brand text-body-large">₹</span>
                      <input
                        value={minOrder}
                        inputMode="numeric"
                        onChange={e => setMinOrder(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="e.g. 199"
                        className="flex-1 min-w-0 bg-transparent font-medium text-neutral-610 focus:text-ink text-body-large outline-none placeholder:text-placeholder"
                      />
                    </div>
                    <p className="text-placeholder text-body-small">Smaller orders can’t be placed</p>
                  </div>
                  <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                    <label className="flex items-center gap-[4px] text-body-medium">
                      <span className="font-medium text-ink tracking-[-0.35px]">Max COD order (₹)</span>
                      <span className="text-neutral-350 tracking-[-0.42px]">( Optional )</span>
                    </label>
                    <div className="h-[44px] rounded-[14px] border-2 border-strong bg-surface px-[16px] text-body-large leading-[1.2] focus-within:border-brand flex gap-[8px] items-center">
                      <span className="text-brand text-body-large">₹</span>
                      <input
                        value={maxCod} disabled={!codOn}
                        inputMode="numeric"
                        onChange={e => setMaxCod(e.target.value.replace(/[^\d,]/g, ''))}
                        placeholder="e.g. 2,000"
                        className="flex-1 min-w-0 bg-transparent font-medium text-neutral-610 focus:text-ink text-body-large outline-none placeholder:text-placeholder"
                      />
                    </div>
                    <p className="text-placeholder text-body-small">{codOn ? 'Above this, online payment only' : 'Cash on Delivery is off in BUY Store'}</p>
                  </div>
                </div>
              </div>

              <PopupFooter
                hints={[
                  { k: 'Esc', label: 'Cancel' },
                  { k: 'Ctrl', icon: KBD_ENTER, label: 'Save zone' },
                ]}
                actions={
                  <>
                    {isEdit && zone && onDelete && (
                      <Button size="md"
                        variant="danger"
                        onClick={() => {
                          onDelete(zone.id)
                          close()
                        }}
                      >
                        Delete Zone
                      </Button>
                    )}
                    <Button size="md" variant="secondary" onClick={close}>
                      Cancel
                    </Button>
                    <Button size="md" disabled={!ready} onClick={save}>
                      Confirm and Save Zone
                    </Button>
                  </>
                }
              />
            </div>
          )}
        </FrameBox>
      </div>
    </StagePortal>
  )
}
