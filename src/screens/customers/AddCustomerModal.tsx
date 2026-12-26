// 18a–18a5 · Add new customer modal (Figma 5496:126171, 5497:126328, 5497:126977, 5497:127614, 5674:55737).
import { useEffect, useRef, useState } from 'react'
import { moveByArrow } from '../../components/ui/arrowFields'
import { Keys } from '../../components/ui/Kbd'
import { keyName } from '../newbill/parts'
import Button from '../../components/ui/Button'
import CreditSettingsFields, { type CreditConfig } from '../../components/ui/CreditSettingsFields'
import { TextField } from '../../components/ui/Field'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import OptionalSectionCard from '../../components/ui/OptionalSectionCard'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { firstName, type CustomerType } from './data'
import { useCustomerWith, type NewCustomerInput } from './customersState'

const TYPES = ['Individual', 'Business'] as const
type ExtraSection = 'address' | 'gst' | 'credit'

const PIN_CITIES: Record<string, { city: string; state: string }> = {
  '560078': { city: 'Bengaluru', state: 'Karnataka' },
  '712702': { city: 'Chanditala', state: 'West Bengal' },
  '700091': { city: 'Kolkata', state: 'West Bengal' },
  '400001': { city: 'Mumbai', state: 'Maharashtra' },
  '110001': { city: 'New Delhi', state: 'Delhi' },
}

/** 10 digits at most (a typed space stays); a pasted +91 or leading 0 is dropped. */
const tenDigits = (v: string) => {
  const d = v.replace(/\D/g, '')
  if (d.length <= 10) return v.replace(/[^\d\s]/g, '')
  return d.replace(d.length > 11 ? /^91/ : /^0/, '').slice(0, 10)
}

export default function AddCustomerModal({
  initialPhone = '',
  initialName = '',
  zClass = '',
  onClose,
  onSave,
}: {
  initialPhone?: string
  initialName?: string
  zClass?: string
  onClose: () => void
  onSave: (input: NewCustomerInput) => void
}) {
  const [phone, setPhone] = useState(initialPhone)
  const [type, setType] = useState<CustomerType>('Individual')
  const [name, setName] = useState(initialName)
  const [openExtras, setOpenExtras] = useState<ExtraSection[]>([])

  // 18a2 · Address
  const [shopNo, setShopNo] = useState('')
  const [roadArea, setRoadArea] = useState('')
  const [pincode, setPincode] = useState('')
  const [city, setCity] = useState('')
  const [stateName, setStateName] = useState('')

  // 18a4 · GST & PAN
  const [gst, setGst] = useState('')
  const [pan, setPan] = useState('')

  // 18a5 · Credit
  const [credit, setCredit] = useState<CreditConfig>({
    enabled: true,
    limit: 5000,
    settleDay: 5,
    whatsappReminder: true,
  })

  const showExtra = (k: ExtraSection) => openExtras.includes(k)
  const toggleOpenExtra = (k: ExtraSection) =>
    setOpenExtras(prev => (prev.includes(k) ? prev : [...prev, k]))
  const removeExtra = (k: ExtraSection) =>
    setOpenExtras(prev => prev.filter(x => x !== k))

  const taken = useCustomerWith(phone)
  const canSave = !taken && phone.replace(/\D/g, '').length >= 10 && name.trim().length >= 2

  const handleSave = () => {
    if (!canSave) return
    const addrParts = [shopNo, roadArea, city, stateName, pincode].map(s => s.trim()).filter(Boolean)
    onSave({
      phone,
      type,
      name,
      address: showExtra('address') && addrParts.length ? addrParts.join(', ') : undefined,
      gst: showExtra('gst') ? gst : undefined,
      pan: showExtra('gst') ? pan : undefined,
      credit: showExtra('credit') ? credit : undefined,
    })
  }

  const remainingPills: { id: ExtraSection; label: string; key: string }[] = (
    [
      { id: 'address', label: 'Address', key: 'A' },
      { id: 'gst', label: 'GST & PAN', key: 'G' },
      { id: 'credit', label: 'Credit', key: 'C' },
    ] as const
  ).filter(x => !showExtra(x.id))

  // Alt A / Alt G / Alt C open Address / GST & PAN / Credit and put the cursor in its first field
  const body = useRef<HTMLDivElement>(null)
  const openKeyed = useRef<ExtraSection | null>(null)
  const open = useRef(toggleOpenExtra); open.current = toggleOpenExtra
  const save = useRef(() => {}); save.current = () => { if (canSave) handleSave() }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      // Ctrl ← → switch Individual / Business from anywhere; plain ← → only outside text fields (there they just move the caret)
      const el = e.target instanceof HTMLElement ? e.target : null
      const field = el?.closest('input, textarea')
      const ctrl = e.ctrlKey || e.metaKey
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !el?.closest('[role="tab"]') && (ctrl || !field)) {
        e.preventDefault(); setType(e.key === 'ArrowLeft' ? TYPES[0] : TYPES[1]); return
      }
      if (keyName(e) === 'Ctrl+Enter') { e.preventDefault(); save.current(); return } // Ctrl / ⌘ Enter saves
      const id = ({ 'Alt+a': 'address', 'Alt+g': 'gst', 'Alt+c': 'credit' } as Record<string, ExtraSection>)[keyName(e)]
      if (!id) return
      e.preventDefault(); openKeyed.current = id; open.current(id)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => {
    const id = openKeyed.current
    if (!id) return
    openKeyed.current = null
    const box = body.current?.querySelector(`[data-extra="${id}"]`)
    ;(box?.querySelector<HTMLElement>('input') ?? box?.querySelector<HTMLElement>('button:not([data-remove])'))?.focus()
  }, [openExtras])

  return (
    <ModalShell
      width={640}
      zClass={zClass}
      paddingClass="p-[24px]"
      heightClass="h-[min(805px,calc(100%-32px))]"
      maxHeightClass=""
      title="Add new customer"
      subtitle="Name and phone are enough to start"
      onClose={onClose}
      footer={
        <PopupFooter divider={false}
          hints={[{ k: 'Esc', label: 'Cancel' }, { k: ['Enter'], label: 'Next field' }, { k: ['↑', '↓'], label: 'Field' }, { k: ['Ctrl', 'Enter'], label: 'Save customer' }]}
          actions={<>
            <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
            <Button variant="primary" size="md" disabled={!canSave} onClick={handleSave}>Save customer</Button>
          </>} />
      }
    >
      <div ref={body} onKeyDown={moveByArrow} className="flex flex-col gap-[20px] w-full">
        {/* Phone number * */}
        <div className="flex flex-col gap-[4px] w-full">
          <label className="font-medium text-body-medium text-primary leading-[1.2]">Phone number *</label>
          <TextField
            value={phone}
            prefix={<span className="font-normal text-body-medium text-primary pr-[4px]">+91</span>}
            placeholder="Enter mobile number"
            inputProps={{ autoFocus: initialPhone.length < 10, inputMode: 'tel' }}
            onChange={v => setPhone(tenDigits(v))}
          />
          {taken && <p role="alert" className="text-body-small leading-[1.2] text-danger">Already saved as {taken.name}</p>}
        </div>

        {/* Customer type segmented switcher */}
        <div className="flex flex-col gap-[4px] w-full">
          <p className="label-row flex items-center gap-[8px] font-medium text-body-medium text-primary leading-[1.2]">Customer type<Keys k={['Ctrl', '←', '→']} /></p>
          <TabSwitcher tabs={TYPES} value={type} onChange={setType} />
        </div>

        {/* Customer / Business name * */}
        <div className="flex flex-col gap-[4px] w-full">
          <label className="font-medium text-body-medium text-primary leading-[1.2]">
            {type === 'Business' ? 'Business name *' : 'Customer name *'}
          </label>
          <TextField
            value={name}
            onChange={setName}
            placeholder={type === 'Business' ? 'e.g. Gupta Traders' : 'e.g. Preeti Nath'}
            inputProps={{ autoFocus: initialPhone.length === 10 }}
          />
        </div>

        {/* 18a2 · Address (optional) */}
        {showExtra('address') && (
          <div data-extra="address" className="contents"><OptionalSectionCard title="Address (optional)" onRemove={() => removeExtra('address')}>
            <div className="flex gap-[12px] w-full">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <label className="font-normal text-body-small text-label">Shop no. / Building</label>
                <TextField value={shopNo} onChange={setShopNo} placeholder="e.g. No. 24, Sri Sai Towers" />
              </div>
              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <label className="font-normal text-body-small text-label">Road / Area / Colony</label>
                <TextField value={roadArea} onChange={setRoadArea} placeholder="e.g. 15th Cross, JP Nagar" />
              </div>
            </div>
            <div className="flex gap-[12px] w-full">
              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <label className="font-normal text-body-small text-label">Pincode</label>
                <TextField
                  value={pincode}
                  placeholder="e.g. 560078"
                  inputProps={{ inputMode: 'numeric', maxLength: 6 }}
                  onChange={raw => {
                    const pin = raw.replace(/\D/g, '').slice(0, 6)
                    setPincode(pin)
                    const hit = PIN_CITIES[pin]
                    if (hit) {
                      setCity(hit.city)
                      setStateName(hit.state)
                    }
                  }}
                />
              </div>
              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <label className="font-normal text-body-small text-label">City</label>
                <TextField value={city} onChange={setCity} placeholder="e.g. Bengaluru" />
              </div>
              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <label className="font-normal text-body-small text-label">State</label>
                <TextField value={stateName} onChange={setStateName} placeholder="e.g. Karnataka" />
              </div>
            </div>
          </OptionalSectionCard></div>
        )}

        {/* 18a4 · GST & PAN (optional) */}
        {showExtra('gst') && (
          <div data-extra="gst" className="contents"><OptionalSectionCard
            title="GST & PAN (optional)"
            hint="Shown on GST bills. You can add these later too."
            onRemove={() => removeExtra('gst')}
          >
            <div className="flex flex-col gap-[12px] w-full">
              <div className="flex flex-col gap-[4px] w-full">
                <label className="font-normal text-body-small text-label">GST number</label>
                <TextField
                  value={gst}
                  onChange={v => setGst(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15))}
                  placeholder="e.g. 29ABCDE1234F2Z5"
                />
              </div>
              <div className="flex flex-col gap-[4px] w-full">
                <label className="font-normal text-body-small text-label">PAN number</label>
                <TextField
                  value={pan}
                  onChange={v => setPan(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                  placeholder="e.g. AACPD4114R"
                />
              </div>
            </div>
          </OptionalSectionCard></div>
        )}

        {/* 18a5 · Credit */}
        {showExtra('credit') && (
          <div data-extra="credit" className="contents"><OptionalSectionCard title="Credit" onRemove={() => removeExtra('credit')}>
            <CreditSettingsFields
              customerName={name ? firstName(name) : 'this customer'}
              value={credit}
              onChange={setCredit}
            />
          </OptionalSectionCard></div>
        )}

        {/* More details (optional) chips for collapsed sections */}
        {remainingPills.length > 0 && (
          <div className="flex flex-col gap-[8px] w-full">
            <p className="font-medium text-body-medium text-primary leading-[1.2]">More details (optional)</p>
            <div className="flex flex-wrap gap-[8px] w-full">
              {remainingPills.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleOpenExtra(p.id)}
                  className="press flex-1 min-w-[120px] h-[37px] px-[16px] py-[8px] rounded-[30px] border border-strong bg-surface hover:border-brand flex items-center justify-center gap-[8px] text-body-medium font-medium text-brand transition-colors cursor-pointer whitespace-nowrap"
                >
                  <img alt="" src="/figma/cust-plus.svg" className="block size-[16px]" />
                  {p.label}
                  <Keys k={['Alt', p.key]} />
                </button>
              ))}
            </div>
            <p className="font-medium text-body-small text-neutral-650 leading-[1.2]">
              Add these later from the customer’s profile too.
            </p>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
