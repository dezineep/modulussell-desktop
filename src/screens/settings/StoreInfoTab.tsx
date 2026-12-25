// 15 · Store info, 15a/15b · Store address, 15c/15d · Business documents (Figma 3160:31530, 3726:79169, 3726:79609, 3726:80029, 3726:80446).
import { useUnsaved } from '../../components/ui/discardGuard'
import BuyImg from '../../components/ui/BuyImg'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNav } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Button from '../../components/ui/Button'
import { useBuyStoreState } from '../buystore/buystoreState'
import SubHeader from './SubHeader'
import CloseButton from '../../components/ui/CloseButton'
import { TextField } from '../../components/ui/Field'
import LabeledField from '../../components/ui/LabeledField'
import Overlay from '../../components/ui/Overlay'
import StickyCta from '../../components/ui/StickyCta'
import { focusField } from '../../components/ui/arrowFields'
import Toggle from '../../components/ui/Toggle'
import { FrameBox, StagePortal } from '../../nav'
import ContactDetailsView from './ContactDetailsView'
import StoreDetailsScreen from './StoreDetailsScreen'
import UpiIdsView from './UpiIdsView'
import { patchSettings, setSettingsSubview, useSettingsState, type CertDoc, type StoreAddress } from './settingsState'

const A = {
  storeIcon: '/figma/st-3c19ee9f7bf6f049.svg',
  addressIcon: '/figma/st-facb84d38511fbe1.svg',
  contactIcon: '/figma/st-cdfb781e409c3220.svg',
  docsIcon: '/figma/st-d38ff70189aadc06.svg',
  qrIcon: '/figma/st-5cd4edf9855847f9.svg',
  buyMark: '/figma/st-3f81caf51ae210e9.svg',
  chevron: '/figma/st-fc3d39698763054e.svg',
  pin: '/figma/st-01c2c7cf4f1f25fd.svg',
  pinShadow: '/figma/st-2099b7067c6b4194.svg',
  search: '/figma/st-4334ab384d9aa96f.svg',
  gps: '/figma/st-63454fc8fa1e4129.svg',
  verifiedCheck: '/figma/st-c2fcb11b05880ed9.svg',
  invoiceIcon: '/figma/st-4f6f49a2a9c26b40.svg',
  fileIcon: '/figma/st-0c2dc29329ae2719.svg',
  viewIcon: '/figma/st-a5f88af2d9cf4e46.svg',
  deleteIcon: '/figma/st-eb5a3566ac931a90.svg',
  uploadIcon: '/figma/st-ad53ba82038edff3.svg',
  infoIcon: '/figma/st-e1d6889c427f77cc.svg',
  docsEmptyGround: '/figma/st-f8d5f800d9c4fa9f.svg',
  docsEmptyFolderBack: '/figma/st-9c8519e895d0f1cf.svg',
  docsEmptyCert: '/figma/st-f6ef4282f7bb58c6.svg',
  docsEmptyForm: '/figma/st-6f6439e2f36f9581.svg',
  docsEmptyFolderFront: '/figma/st-4e00f5a700df1f9a.svg',
  docsEmptyStamp: '/figma/st-4a3efb0b7c28cfa2.svg',
  docsEmptyShield: '/figma/st-0b18e2d9467ebae7.svg',
}

const PINCODE_DIR: Record<string, { city: string; district: string; state: string; pinX: number; pinY: number }> = {
  '712702': { city: 'Chanditala', district: 'Hooghly', state: 'West Bengal', pinX: 46, pinY: 45 },
  '560076': { city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', pinX: 52, pinY: 48 },
  '700091': { city: 'Salt Lake', district: 'North 24 Parganas', state: 'West Bengal', pinX: 64, pinY: 36 },
  '711101': { city: 'Howrah', district: 'Howrah', state: 'West Bengal', pinX: 35, pinY: 56 },
}

export default function StoreInfoTab({
  onToast,
}: {
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { go } = useNav()
  const store = useActiveStore()
  const { subview, storeDetails, address, docs } = useSettingsState()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const buy = useBuyStoreState()

  if (subview === 'address') {
    return <AddressSubview onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }
  if (subview === 'contact') {
    return <ContactDetailsView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }
  if (subview === 'upi') {
    return <UpiIdsView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }
  if (subview === 'business-docs') {
    return <BusinessDocsSubview onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }

  const addressSummary =
    address.shopNo || address.city
      ? [address.shopNo, address.city, address.district].filter(Boolean).join(', ')
      : 'Add your store address'

  return (
    <div className="flex flex-col gap-[24px] items-start w-full">
      <div className="flex items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-heading-h2 text-ink leading-[normal]">Store info</h2>
          <p className="font-normal text-body-small text-placeholder leading-[normal]">
            Name, address, contact, documents and your online store
          </p>
        </div>
      </div>

      {/* Store information group */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-body-medium text-secondary tracking-[-0.28px] leading-[1.2]">Store information</p>
        <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
          <Row
            icon={A.storeIcon}
            title="Store details"
            sub={`${storeDetails.businessName || store.name} · ${storeDetails.storeTypes.join(', ') || 'No store type'}`}
            onClick={() => setDetailsOpen(true)}
          />
          <Divider />
          <Row icon={A.addressIcon} title="Address" sub={addressSummary} onClick={() => setSettingsSubview('address')} />
          <Divider />
          <Row
            icon={A.contactIcon}
            title="Contact"
            sub={[storeDetails.contactPhone + (storeDetails.otherPhones.length ? ` and ${storeDetails.otherPhones.length} more` : ''), storeDetails.contactEmail].filter(Boolean).join(' · ')}
            onClick={() => setSettingsSubview('contact')}
          />
        </div>
      </div>

      {/* Document & Bank details */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-body-medium text-secondary tracking-[-0.28px] leading-[1.2]">
          Document &amp; Bank details
        </p>
        <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
          <Row
            icon={A.docsIcon}
            title="Business documents"
            sub={
              docs.certs.length > 0
                ? `${docs.certs.map(c => c.title).join(', ')}${docs.gstin ? ` · ${docs.gstin}` : ''}`
                : 'Business licence, GST certificate'
            }
            onClick={() => setSettingsSubview('business-docs')}
          />
          <Divider />
          <Row
            icon={A.qrIcon}
            title="UPI IDs"
            sub={storeDetails.upiId ? `${storeDetails.upiId}${storeDetails.otherUpis.length ? ` and ${storeDetails.otherUpis.length} more` : ''} · customers pay you directly` : 'Not added yet · customers pay you directly on these'}
            onClick={() => setSettingsSubview('upi')}
          />
        </div>
      </div>

      {/* Online store */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-body-medium text-secondary tracking-[-0.28px] leading-[1.2]">Online store</p>
        <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[8px] flex flex-col w-full">
          <button
            type="button"
            onClick={() => go('buystore')}
            className="flex items-center gap-[12px] py-[4px] w-full text-left cursor-pointer hover:opacity-85 transition-opacity"
          >
            <div className="p-[4px] rounded-[20px] shrink-0">
              <BuyImg alt="BUY" src={A.buyMark} className="size-[24px]" />
            </div>
            <div className="flex flex-1 flex-col gap-[3px] min-w-0">
              <p className="font-medium text-body-large text-buy tracking-[-0.32px] leading-[1.2]">
                BUY online store
              </p>
              <p className="font-normal text-body-small text-muted tracking-[-0.24px] leading-[1.3] truncate">
                {buy.phase === 'first' ? 'Not set up yet' : `${!buy.live ? 'BUY Store paused' : buy.acceptingOrders ? 'Online orders on' : 'Catalogue mode'} · ${buy.profile.link}`}
              </p>
            </div>
            <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
          </button>
        </div>
      </div>

      {detailsOpen && (
        <StoreDetailsScreen onBack={() => setDetailsOpen(false)}
          onSaved={detail => { setDetailsOpen(false); onToast({ title: 'Store details saved', detail }) }} />
      )}
    </div>
  )
}

function Row({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: string
  title: string
  sub: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-[12px] py-[10px] w-full text-left hover:bg-neutral-30 -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
    >
      <div className="flex flex-1 items-center gap-[8px] min-w-0">
        <img alt="" src={icon} className="size-[24px] shrink-0" />
        <div className="flex flex-1 flex-col gap-[3px] min-w-0">
          <p className="font-medium text-body-large text-neutral-740 tracking-[-0.32px] leading-[1.2]">{title}</p>
          <p className="font-normal text-body-small text-muted tracking-[-0.24px] leading-[1.3] truncate">{sub}</p>
        </div>
      </div>
      <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
    </button>
  )
}

function Divider() {
  return <div className="h-px w-full bg-neutral-200/80" />
}

/* ---------------- 15a / 15b · Store address subview ---------------- */
// Also step 3 of onboarding: pass `onboarding` to render it as one vertical column under the step header.
export function AddressSubview({
  onBack,
  onToast,
  onboarding,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
  /** draft + onDraft (a new store): the form fills and returns this address; the current store's stays as it is */
  onboarding?: { head: ReactNode; onSaved: (area: string) => void; draft?: StoreAddress; onDraft?: (a: StoreAddress) => void }
}) {
  const { address } = useSettingsState()
  const [draft, setDraft] = useState({ ...(onboarding?.draft ?? address) })
  useUnsaved(draft, !!onboarding)
  const [mapQuery, setMapQuery] = useState('')
  const [dragging, setDragging] = useState(false)

  /** the first field still to fill, by its aria-label */
  const missing = draft.pincode.trim().length !== 6 ? 'Pincode' : !draft.shopNo.trim() ? 'Shop number' : !draft.road.trim() ? 'Road'
    : !draft.city.trim() ? 'City' : !draft.district.trim() ? 'District' : !draft.state.trim() && 'State'
  const canSave = !missing
  const pincodeVerified = draft.pincode in PINCODE_DIR

  const onPincodeChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 6)
    const match = PINCODE_DIR[digits]
    setDraft(d => ({
      ...d,
      pincode: digits,
      // another pincode: the city, district and state the last one filled go with it
      ...(match ? { city: match.city, district: match.district, state: match.state } : d.pincode in PINCODE_DIR && digits !== d.pincode && { city: '', district: '', state: '' }),
      pinX: match ? match.pinX : d.pinX,
      pinY: match ? match.pinY : d.pinY,
    }))
  }

  const handleSave = () => {
    if (missing) { focusField(missing); return }
    if (onboarding?.onDraft) onboarding.onDraft(draft)
    else patchSettings(p => ({ ...p, address: { ...draft } }))
    if (onboarding) { onboarding.onSaved([...new Set([draft.city, draft.district])].join(', ')); return }
    onToast({
      title: 'Store address saved',
      detail: `${draft.shopNo}, ${draft.city} · ${draft.pincode}`,
    })
    onBack()
  }

  // onboarding: Enter confirms from any field (a button that was moved to presses itself)
  const saveRef = useRef(handleSave)
  saveRef.current = handleSave
  const inOnboarding = !!onboarding
  useEffect(() => {
    if (!inOnboarding) return
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.defaultPrevented || (e.target as HTMLElement).closest('button')) return
      e.preventDefault(); saveRef.current()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [inOnboarding])

  const movePinFromEvent = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(12, Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
    const y = Math.max(18, Math.min(78, Math.round(((e.clientY - rect.top) / rect.height) * 100)))
    setDraft(d => ({ ...d, pinX: x, pinY: y }))
  }

  const field = (key: 'shopNo' | 'road' | 'landmark' | 'city' | 'district' | 'state', label: string, name: string, placeholder: string, className = '') => (
    <div className={`flex min-w-0 ${className}`}>
      <LabeledField large={!!onboarding} label={label}>
        <TextField value={draft[key]} onChange={v => setDraft(d => ({ ...d, [key]: v }))} placeholder={placeholder} inputProps={{ 'aria-label': name }} />
      </LabeledField>
    </div>
  )
  // the pincode comes first: it fills the city, district and state
  const fieldsCol = (
    <div className={`flex flex-col gap-[24px] ${onboarding ? 'w-full' : 'w-[474px] shrink-0'}`}>
      <div className="grid w-full grid-cols-2 gap-x-[8px] gap-y-[24px]">
        <LabeledField large={!!onboarding} label="Pincode *"
          helper={pincodeVerified ? `Pincode verified · ${draft.city || 'India'}`
            : draft.pincode.length === 6 ? 'Type the city, district and state below' : 'We’ll fill city, district and state for you'}
          helperTone={pincodeVerified ? 'success' : 'muted'}>
          <TextField value={draft.pincode} onChange={onPincodeChange} placeholder="6-digit pincode"
            inputProps={{ autoFocus: !!onboarding, inputMode: 'numeric', 'aria-label': 'Pincode' }}
            suffix={pincodeVerified ? <img alt="Verified" src={A.verifiedCheck} className="size-[18px]" /> : undefined} />
        </LabeledField>
        {field('shopNo', 'Shop no. / Building name *', 'Shop number', 'e.g. Shop 14')}
        {field('road', 'Road / Area / Colony *', 'Road', 'e.g. Station Road')}
        {field('landmark', 'Nearby landmark (optional)', 'Landmark', 'e.g. Near the rail station')}
      </div>
      <div className={`grid w-full gap-x-[8px] gap-y-[24px] ${onboarding ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {field('city', 'City *', 'City', 'City')}
        {field('district', 'District *', 'District', 'District')}
        {field('state', 'State *', 'State', 'State', onboarding ? '' : 'col-span-2')}
      </div>
    </div>
  )
  const mapCard = (
    <div className={`flex w-full flex-col gap-[8px] min-w-0 ${onboarding ? '' : 'flex-1'}`}>
      <div className="flex items-center justify-between w-full">
        <p className="font-medium text-body-medium text-secondary">Location on map</p>
        <p className="font-normal text-body-small text-muted">Click or drag map to move the pin</p>
      </div>
      <div
        onMouseDown={e => {
          if ((e.target as HTMLElement).closest('button, input')) return
          setDragging(true)
          movePinFromEvent(e)
        }}
        onMouseMove={e => {
          if (dragging) movePinFromEvent(e)
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        className={`bg-brand-tint border border-default ${onboarding ? 'h-[240px]' : 'h-[320px]'} rounded-[16px] relative overflow-clip select-none cursor-crosshair w-full`}
      >
        {/* Streets: they fill the card at any width */}
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full text-primary-150" viewBox="0 0 760 320" preserveAspectRatio="xMidYMid slice">
          <path fill="currentColor" d="M0 0H760V320H0Z" />
          <path stroke="var(--color-white)" fill="none" strokeWidth="14" d="M-10 84H770M-10 236H770M126 -10V330M318 -10V330M590 -10V330" />
          <path stroke="var(--color-white)" fill="none" strokeWidth="8" d="M-10 150L318 178L770 142M452 -10V84L470 236V330M222 236V330" />
        </svg>

        {/* Pin + shadow */}
        <div
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none transition-all duration-150"
          style={{ left: `${draft.pinX}%`, top: `${draft.pinY}%` }}
        >
          <img alt="Store location pin" src={A.pin} className="h-[44px] w-[34px] relative z-10" />
          <img alt="" src={A.pinShadow} className="h-[6px] w-[16px] mx-auto -mt-[4px]" />
        </div>

        {/* Search bar */}
        <div className="absolute left-[11px] top-[11px] right-[11px] bg-surface h-[40px] rounded-[14px] shadow-[0_2px_8px_--alpha(var(--color-black)/8%)] flex items-center gap-[8px] px-[14px]">
          <img alt="" src={A.search} className="size-[16px] shrink-0" />
          <input
            value={mapQuery}
            onChange={e => setMapQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && mapQuery.trim()) {
                e.preventDefault()
                setDraft(d => ({ ...d, pinX: 56, pinY: 50, landmark: d.landmark || mapQuery.trim() }))
                onToast({ title: 'Map pin moved', detail: mapQuery.trim() })
              }
            }}
            placeholder="Search area, street or landmark"
            className="flex-1 bg-transparent outline-none text-body-small-plus text-default placeholder:text-neutral-450"
          />
        </div>

        <Button variant="secondary" size="md" icon={A.gps} data-locate keys={onboarding ? 'Shift Enter' : undefined} className="absolute bottom-[16px] left-1/2 -translate-x-1/2 shadow-[0_4px_16px_--alpha(var(--color-brand)/20%)]"
          onClick={() => {
            const d0 = PINCODE_DIR['712702']
            setDraft(d => ({ ...d, pincode: '712702', city: d0.city, district: d0.district, state: d0.state, pinX: d0.pinX, pinY: d0.pinY }))
            if (onboarding) focusField(draft.shopNo ? 'Road' : 'Shop number') // the rest is filled
            else onToast({ title: 'Using current location', detail: `${d0.city} detected` })
          }}>
          Use current location
        </Button>
      </div>
    </div>
  )

  if (onboarding) return (
    <>
      {onboarding.head}
      {mapCard}
      {fieldsCol}
      <StickyCta><Button fill keys="Enter" disabled={!canSave} onClick={handleSave}>Confirm location</Button></StickyCta>
    </>
  )

  return (
    <div className="flex flex-col gap-[24px] items-start w-full">
      <SubHeader title="Store address" subtitle="Shown on bills and your BUY store" onBack={onBack} action={<>
        {draft.shopNo && (
          <button
            type="button"
            onClick={() =>
              setDraft({ shopNo: '', road: '', landmark: '', pincode: '', city: '', district: '', state: '', pinX: 46, pinY: 45 })
            }
            className="text-body-small font-medium text-slate-500 hover:text-brand px-[10px] py-[6px] cursor-pointer"
          >
            Clear fields
          </button>
        )}
        <Button size="md" disabled={!canSave} onClick={handleSave}>
          Save address
        </Button>
      </>} />

      <div className="flex gap-[24px] items-start w-full">
        {fieldsCol}
        {mapCard}
      </div>
    </div>
  )
}

/* ---------------- 15c / 15d · Business documents subview ---------------- */
function BusinessDocsSubview({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const store = useActiveStore()
  const { docs, storeDetails, address } = useSettingsState()
  const [draft, setDraft] = useState({ ...docs, certs: [...docs.certs] })
  useUnsaved(draft)
  const [previewDoc, setPreviewDoc] = useState<CertDoc | null>(null)

  const gstValid = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(draft.gstin.trim().toUpperCase())
  const isEmpty = !draft.gstin.trim() && !draft.tradeLicenceNo.trim() && draft.certs.length === 0

  const uploadCert = (id: 'gst' | 'trade') => {
    const entry: CertDoc =
      id === 'gst'
        ? { id: 'gst', title: 'GST certificate', fileName: 'gst-certificate.pdf', size: '1.2 MB' }
        : { id: 'trade', title: 'Trade licence', fileName: 'trade-licence.jpg', size: '840 KB' }
    setDraft(d => ({ ...d, certs: [...d.certs.filter(c => c.id !== id), entry] }))
    onToast({ title: `${entry.title} uploaded`, detail: `${entry.fileName} · ${entry.size}` })
  }

  const removeCert = (id: 'gst' | 'trade') => {
    setDraft(d => ({ ...d, certs: d.certs.filter(c => c.id !== id) }))
  }

  const handleSave = () => {
    patchSettings(p => ({ ...p, docs: { ...draft } }))
    onToast({ title: 'Business documents saved', detail: draft.gstin ? `GSTIN ${draft.gstin}` : 'Updated' })
    onBack()
  }

  const gstCert = draft.certs.find(c => c.id === 'gst')
  const tradeCert = draft.certs.find(c => c.id === 'trade')

  return (
    <div className="flex flex-col gap-[24px] items-start w-full">
      <SubHeader title="Business documents" subtitle="GSTIN, trade licence and certificates" onBack={onBack} action={<>
        {!isEmpty && (
          <button
            type="button"
            onClick={() => setDraft({ gstin: '', gstLegalName: '', printGstinOnBills: false, tradeLicenceNo: '', certs: [] })}
            className="text-body-small font-medium text-slate-500 hover:text-brand px-[10px] py-[6px] cursor-pointer"
          >
            Clear all
          </button>
        )}
        <Button size="md" disabled={isEmpty} onClick={handleSave}>
          Save changes
        </Button>
      </>} />

      <div className="flex gap-[24px] items-start w-full">
        <div className="flex flex-col gap-[20px] w-[474px] shrink-0">
          {isEmpty && (
            <div className="flex flex-col items-center gap-[6px] py-[4px] w-full">
              <div className="h-[120px] w-[240px] relative overflow-clip">
                <img alt="" src={A.docsEmptyGround} className="absolute inset-[85%_8.33%_15%_8.33%]" />
                <img alt="" src={A.docsEmptyFolderBack} className="absolute inset-[35.83%_30.42%_15%_30.42%]" />
                <img alt="" src={A.docsEmptyCert} className="absolute inset-[16.23%_45.63%_30%_34.57%]" />
                <img alt="" src={A.docsEmptyForm} className="absolute inset-[21.96%_30.83%_27.5%_49.79%]" />
                <img alt="" src={A.docsEmptyFolderFront} className="absolute inset-[52.5%_27.88%_15%_28.64%]" />
                <img alt="" src={A.docsEmptyStamp} className="absolute inset-[57.5%_72.5%_15%_15.42%]" />
                <img alt="" src={A.docsEmptyShield} className="absolute inset-[55.83%_13.75%_15%_72.92%]" />
              </div>
              <p className="font-medium text-heading-h3 text-ink text-center">Add your business documents</p>
              <p className="font-normal text-body-small-plus text-secondary text-center">
                Add your GSTIN to print tax invoices, and keep your licence and certificates in one place.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-[8px] w-full">
            <p className="font-medium text-body-medium text-secondary">GST</p>
            <LabeledField
              label={gstValid ? 'GSTIN' : 'GSTIN (optional)'}
              helper={gstValid ? `Verified · ${(storeDetails.businessName || store.name).toUpperCase()}, ${address.state}` : 'We check it with the GST portal'}
              helperTone={gstValid ? 'success' : 'muted'}
            >
              <TextField
                value={draft.gstin}
                onChange={v => setDraft(d => ({ ...d, gstin: v.toUpperCase().slice(0, 15) }))}
                placeholder="15-digit GSTIN"
                suffix={gstValid ? <img alt="Verified" src={A.verifiedCheck} className="size-[18px]" /> : undefined}
              />
            </LabeledField>
            {draft.gstin.trim().length > 0 && (
              <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] w-full">
                <div className="flex items-center gap-[12px] py-[10px]">
                  <img alt="" src={A.invoiceIcon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-body-large text-ink">Print GSTIN on bills</p>
                    <p className="font-normal text-body-small text-muted">Shows on every tax invoice</p>
                  </div>
                  <Toggle
                    on={draft.printGstinOnBills}
                    onChange={v => setDraft(d => ({ ...d, printGstinOnBills: v }))}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-[8px] w-full">
            <p className="font-medium text-body-medium text-secondary">Trade licence</p>
            <LabeledField label={draft.tradeLicenceNo ? 'Trade licence number' : 'Trade licence number (optional)'}>
              <TextField
                value={draft.tradeLicenceNo}
                onChange={v => setDraft(d => ({ ...d, tradeLicenceNo: v }))}
                placeholder="e.g. TL/HGL/2026/04512"
              />
            </LabeledField>
          </div>
        </div>

        {/* Right: Certificates */}
        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          <div className="flex flex-col gap-[8px] w-full">
            <div className="flex items-center justify-between w-full">
              <p className="font-medium text-body-medium text-secondary">Certificates</p>
              <p className="font-normal text-body-small text-muted">PDF or photo · up to 5 MB</p>
            </div>

            {gstCert || tradeCert ? (
              <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
                {gstCert ? (
                  <CertFileRow cert={gstCert} onView={() => setPreviewDoc(gstCert)} onDelete={() => removeCert('gst')} />
                ) : (
                  <CertUploadRow title="GST certificate" onUpload={() => uploadCert('gst')} compact />
                )}
                <Divider />
                {tradeCert ? (
                  <CertFileRow
                    cert={tradeCert}
                    onView={() => setPreviewDoc(tradeCert)}
                    onDelete={() => removeCert('trade')}
                  />
                ) : (
                  <CertUploadRow title="Trade licence" onUpload={() => uploadCert('trade')} compact />
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-[10px] w-full">
                <CertUploadRow title="GST certificate" onUpload={() => uploadCert('gst')} />
                <CertUploadRow title="Trade licence" onUpload={() => uploadCert('trade')} />
              </div>
            )}
          </div>

          <div className="bg-brand/5 flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoIcon} className="size-[18px] shrink-0" />
            <p className="font-normal text-body-small text-brand leading-[1.4] tracking-[-0.3px]">
              Only you can see these documents. Your GSTIN prints on bills only when the switch is on.
            </p>
          </div>
        </div>
      </div>

      {previewDoc && (
        <StagePortal>
          <Overlay onClick={() => setPreviewDoc(null)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[440px] bg-surface rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-heading-h3 text-ink">{previewDoc.title}</h3>
                <p className="text-body-small text-tertiary">
                  {previewDoc.fileName} · {previewDoc.size}
                </p>
              </div>
              <CloseButton onClick={() => setPreviewDoc(null)} />
            </div>
            <div className="bg-surface-subtle border border-default rounded-[14px] p-[24px] flex flex-col items-center gap-[8px] text-center">
              <img alt="" src={A.fileIcon} className="size-[36px]" />
              <p className="font-medium text-body-medium text-ink">{previewDoc.fileName}</p>
              <p className="text-body-small text-slate-500">Verified business document on file ({previewDoc.size})</p>
            </div>
            <div className="flex justify-end">
              <Button size="md" onClick={() => setPreviewDoc(null)}>
                Done
              </Button>
            </div>
            </div>
          </FrameBox>
        </StagePortal>
      )}
    </div>
  )
}

function CertFileRow({
  cert,
  onView,
  onDelete,
}: {
  cert: CertDoc
  onView: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-[12px] py-[12px] w-full">
      <div className="bg-brand-tint rounded-[10px] size-[40px] flex items-center justify-center shrink-0">
        <img alt="" src={A.fileIcon} className="size-[22px]" />
      </div>
      <div className="flex flex-1 flex-col gap-[3px] min-w-0">
        <p className="font-medium text-body-medium text-ink truncate">{cert.title}</p>
        <p className="font-normal text-body-small text-muted truncate">
          {cert.fileName} · {cert.size}
        </p>
      </div>
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${cert.title}`}
        className="p-[6px] rounded-[8px] hover:bg-surface-subtle cursor-pointer"
      >
        <img alt="View" src={A.viewIcon} className="size-[20px]" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${cert.title}`}
        className="p-[6px] rounded-[8px] hover:bg-danger-subtle cursor-pointer"
      >
        <img alt="Delete" src={A.deleteIcon} className="size-[20px]" />
      </button>
    </div>
  )
}

function CertUploadRow({
  title,
  onUpload,
  compact,
}: {
  title: string
  onUpload: () => void
  compact?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onUpload}
      className={
        compact
          ? 'flex items-center gap-[12px] py-[12px] w-full text-left cursor-pointer hover:bg-neutral-30'
          : 'bg-neutral-30 border-[1.2px] border-dashed border-primary-310 rounded-[15px] p-[14px] flex items-center gap-[12px] w-full text-left cursor-pointer hover:border-brand transition-colors'
      }
    >
      <div className="bg-brand-tint rounded-[10px] size-[40px] flex items-center justify-center shrink-0">
        <img alt="" src={A.uploadIcon} className="size-[22px]" />
      </div>
      <div className="flex flex-1 flex-col gap-[3px] min-w-0">
        <p className="font-medium text-body-medium text-ink">{title}</p>
        <p className="font-normal text-body-small text-muted">Not added yet</p>
      </div>
      <span className="font-medium text-body-medium text-brand whitespace-nowrap">Upload</span>
    </button>
  )
}
