// 15 · Store info, 15a/15b · Store address, 15c/15d · Business documents (Figma 3160:31530, 3726:79169, 3726:79609, 3726:80029, 3726:80446).
import BackButton from '../../components/ui/BackButton'
import { useState, type ReactNode } from 'react'
import { useNav } from '../../nav'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import Button from '../../components/ui/Button'
import AddUpiSheet from '../../components/AddUpiSheet'
import CloseButton from '../../components/ui/CloseButton'
import { DeleteIconButton } from '../../components/ui/IconButton'
import { TextField } from '../../components/ui/Field'
import Overlay from '../../components/ui/Overlay'
import PopupFooter from '../../components/ui/PopupFooter'
import StickyCta from '../../components/ui/StickyCta'
import Toggle from '../../components/ui/Toggle'
import { FrameBox, StagePortal } from '../../nav'
import StoreDetailsScreen from './StoreDetailsScreen'
import { makeUpiDefault, patchSettings, removeUpi, setSettingsSubview, useSettingsState, type CertDoc } from './settingsState'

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
  const [editKind, setEditKind] = useState<'contact' | 'upi' | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  if (subview === 'address') {
    return <AddressSubview onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }
  if (subview === 'business-docs') {
    return <BusinessDocsSubview onBack={() => setSettingsSubview(null)} onToast={onToast} />
  }

  const addressSummary =
    address.shopNo || address.city
      ? [address.shopNo, address.city, address.district].filter(Boolean).join(', ')
      : 'Add your store address'

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center w-full">
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-[20px] text-black leading-[normal]">Store info</h2>
          <p className="font-normal text-[12px] text-[#8b8b8b] leading-[normal]">
            Name, address, contact, documents and your online store
          </p>
        </div>
      </div>

      {/* Store information group */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-[14px] text-[#646464] tracking-[-0.28px] leading-[1.2]">Store information</p>
        <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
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
            sub={`${storeDetails.contactPhone} · ${storeDetails.contactEmail}`}
            onClick={() => setEditKind('contact')}
          />
        </div>
      </div>

      {/* Document & Bank details */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-[14px] text-[#646464] tracking-[-0.28px] leading-[1.2]">
          Document &amp; Bank details
        </p>
        <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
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
            title="Saved bank accounts with UPI"
            sub={`${storeDetails.upiId} · customers pay you directly`}
            onClick={() => setEditKind('upi')}
          />
        </div>
      </div>

      {/* Online store */}
      <div className="flex flex-col gap-[6px] w-full">
        <p className="font-medium text-[14px] text-[#646464] tracking-[-0.28px] leading-[1.2]">Online store</p>
        <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[8px] flex flex-col w-full">
          <button
            type="button"
            onClick={() => go('buystore')}
            className="flex items-center gap-[12px] py-[4px] w-full text-left cursor-pointer hover:opacity-85 transition-opacity"
          >
            <div className="p-[4px] rounded-[20px] shrink-0">
              <img alt="BUY" src={A.buyMark} className="size-[24px]" />
            </div>
            <div className="flex flex-1 flex-col gap-[3px] min-w-0">
              <p className="font-medium text-[16px] text-[#a52226] tracking-[-0.32px] leading-[1.2]">
                BUY online store
              </p>
              <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.3] truncate">
                Catalogue mode · {storeDetails.buyUrl}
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
      {editKind && (
        <QuickEditModal
          kind={editKind}
          onClose={() => setEditKind(null)}
          onSaved={detail => onToast({ title: 'Store details updated', detail })}
        />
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
      className="flex items-center gap-[12px] py-[10px] w-full text-left hover:bg-[#fafafe] -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
    >
      <div className="flex flex-1 items-center gap-[8px] min-w-0">
        <img alt="" src={icon} className="size-[24px] shrink-0" />
        <div className="flex flex-1 flex-col gap-[3px] min-w-0">
          <p className="font-medium text-[16px] text-[#535353] tracking-[-0.32px] leading-[1.2]">{title}</p>
          <p className="font-normal text-[12px] text-[#8a8989] tracking-[-0.24px] leading-[1.3] truncate">{sub}</p>
        </div>
      </div>
      <img alt="" src={A.chevron} className="size-[20px] shrink-0" />
    </button>
  )
}

function Divider() {
  return <div className="h-px w-full bg-[#e4e4e4]/80" />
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
  onboarding?: { head: ReactNode; onSaved: (area: string) => void }
}) {
  const { address } = useSettingsState()
  const [draft, setDraft] = useState({ ...address })
  const [mapQuery, setMapQuery] = useState('')
  const [dragging, setDragging] = useState(false)

  const canSave = !!(draft.shopNo.trim() && draft.road.trim() && draft.pincode.trim().length === 6 && draft.city.trim())
  const pincodeVerified = draft.pincode.trim().length === 6

  const onPincodeChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 6)
    const match = PINCODE_DIR[digits]
    setDraft(d => ({
      ...d,
      pincode: digits,
      city: match ? match.city : digits.length === 6 ? d.city || 'Bengaluru' : d.city,
      district: match ? match.district : digits.length === 6 ? d.district || 'Hooghly' : d.district,
      state: match ? match.state : digits.length === 6 ? d.state || 'West Bengal' : d.state,
      pinX: match ? match.pinX : d.pinX,
      pinY: match ? match.pinY : d.pinY,
    }))
  }

  const handleSave = () => {
    if (!canSave) return
    patchSettings(p => ({ ...p, address: { ...draft } }))
    if (onboarding) { onboarding.onSaved([draft.city, draft.district].filter(Boolean).join(', ')); return }
    onToast({
      title: 'Store address saved',
      detail: `${draft.shopNo}, ${draft.city} · ${draft.pincode}`,
    })
    onBack()
  }

  const movePinFromEvent = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(12, Math.min(88, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
    const y = Math.max(18, Math.min(78, Math.round(((e.clientY - rect.top) / rect.height) * 100)))
    setDraft(d => ({ ...d, pinX: x, pinY: y }))
  }

  const fieldsCol = (
    <div className={`flex flex-col gap-[24px] ${onboarding ? 'w-full' : 'w-[474px] shrink-0'}`}>
      <div className="flex gap-[16px] w-full">
        <LabeledField label="Shop no. / Building name *">
          <TextField
            value={draft.shopNo}
            onChange={v => setDraft(d => ({ ...d, shopNo: v }))}
            placeholder="e.g. Shop 14"
            inputProps={{ autoFocus: !!onboarding }}
          />
        </LabeledField>
        <LabeledField label="Road / Area / Colony *">
          <TextField
            value={draft.road}
            onChange={v => setDraft(d => ({ ...d, road: v }))}
            placeholder="e.g. Station Road"
          />
        </LabeledField>
      </div>
      <LabeledField label="Nearby landmark (optional)">
        <TextField
          value={draft.landmark}
          onChange={v => setDraft(d => ({ ...d, landmark: v }))}
          placeholder="e.g. Near the rail station"
        />
      </LabeledField>
      <div className="flex gap-[16px] w-full">
        <LabeledField
          label="Pincode *"
          helper={
            pincodeVerified
              ? `Pincode verified · ${draft.city || 'India'}`
              : 'We’ll fill city, district and state for you'
          }
          helperTone={pincodeVerified ? 'success' : 'muted'}
        >
          <TextField
            value={draft.pincode}
            onChange={onPincodeChange}
            placeholder="6-digit pincode"
            suffix={pincodeVerified ? <img alt="Verified" src={A.verifiedCheck} className="size-[18px]" /> : undefined}
          />
        </LabeledField>
        <LabeledField label="City *">
          <TextField value={draft.city} onChange={v => setDraft(d => ({ ...d, city: v }))} placeholder="City" />
        </LabeledField>
      </div>
      <div className="flex gap-[16px] w-full">
        <LabeledField label="District *">
          <TextField
            value={draft.district}
            onChange={v => setDraft(d => ({ ...d, district: v }))}
            placeholder="District"
          />
        </LabeledField>
        <LabeledField label="State *">
          <TextField value={draft.state} onChange={v => setDraft(d => ({ ...d, state: v }))} placeholder="State" />
        </LabeledField>
      </div>
    </div>
  )
  const mapCard = (
    <div className="flex w-full flex-1 flex-col gap-[8px] min-w-0">
      <div className="flex items-center justify-between w-full">
        <p className="font-medium text-[14px] text-[#646464]">Location on map</p>
        <p className="font-normal text-[12px] text-[#8a8989]">Click or drag map to move the pin</p>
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
        className={`bg-[#eeedfb] border border-[#e4e4e4] ${onboarding ? 'h-[240px]' : 'h-[320px]'} rounded-[16px] relative overflow-clip select-none cursor-crosshair w-full`}
      >
        {/* Stylized map blocks matching Figma */}
        <div className="absolute bg-[#e2e0f8] h-[70px] -left-[21px] rounded-[10px] -top-[11px] w-[150px]" />
        <div className="absolute bg-[#e2e0f8] h-[60px] left-[149px] rounded-[10px] -top-[21px] w-[120px]" />
        <div className="absolute bg-[#e2e0f8] h-[80px] left-[289px] rounded-[10px] -top-[11px] w-[120px]" />
        <div className="absolute bg-[#e2e0f8] h-[90px] -left-[11px] rounded-[10px] top-[84px] w-[120px]" />
        <div className="absolute bg-[#e2e0f8] h-[80px] left-[129px] rounded-[10px] top-[94px] w-[140px]" />
        <div className="absolute bg-[#e2e0f8] h-[70px] left-[289px] rounded-[10px] top-[99px] w-[120px]" />
        <div className="absolute bg-white h-[16px] -left-[1px] top-[67px] w-[480px]" />
        <div className="absolute bg-white h-[340px] left-[117px] -top-[11px] w-[14px]" />
        <div className="absolute bg-white h-[340px] left-[273px] -top-[11px] w-[14px]" />
        <div className="absolute bg-white h-[8px] -left-[20px] top-[72px] w-[520px] rotate-12" />
        <div className="absolute bg-white h-[8px] -left-[20px] top-[230px] w-[520px] rotate-12" />
        <div className="absolute bg-white h-[16px] -left-[1px] top-[227px] w-[480px]" />

        {/* Pin + shadow */}
        <div
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none transition-all duration-150"
          style={{ left: `${draft.pinX}%`, top: `${draft.pinY}%` }}
        >
          <img alt="Store location pin" src={A.pin} className="h-[44px] w-[34px] relative z-10" />
          <img alt="" src={A.pinShadow} className="h-[6px] w-[16px] mx-auto -mt-[4px]" />
        </div>

        {/* Search bar */}
        <div className="absolute left-[11px] top-[11px] right-[11px] bg-white h-[40px] rounded-[14px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] flex items-center gap-[8px] px-[14px]">
          <img alt="" src={A.search} className="size-[16px] shrink-0" />
          <input
            value={mapQuery}
            onChange={e => setMapQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && mapQuery.trim()) {
                setDraft(d => ({ ...d, pinX: 56, pinY: 50, landmark: d.landmark || mapQuery.trim() }))
                onToast({ title: 'Map pin moved', detail: mapQuery.trim() })
              }
            }}
            placeholder="Search area, street or landmark"
            className="flex-1 bg-transparent outline-none text-[13px] text-[#2b2b2b] placeholder:text-[#999]"
          />
        </div>

        <div className="absolute bg-[#1a1a1fd9] left-[81px] top-[60px] px-[10px] py-[5px] rounded-[8px] pointer-events-none">
          <p className="font-medium text-[11px] text-white whitespace-nowrap">Drag the map to your shop’s spot</p>
        </div>

        <Button variant="secondary" size="md" icon={A.gps} data-locate keys={onboarding ? 'Shift Enter' : undefined} className="absolute bottom-[16px] left-1/2 -translate-x-1/2 shadow-[0_4px_16px_#261f8e33]"
          onClick={() => {
            const d0 = PINCODE_DIR['712702']
            setDraft(d => ({ ...d, pincode: d.pincode || '712702', city: d.city || d0.city, district: d.district || d0.district, state: d.state || d0.state, pinX: 46, pinY: 45 }))
            if (!onboarding) onToast({ title: 'Using current location', detail: `${draft.city || d0.city} detected` })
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
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center gap-[12px] w-full">
        <BackButton onClick={onBack} label="Back to Store info" listen />
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-[20px] text-black leading-[normal]">Store address</h2>
          <p className="font-normal text-[12px] text-[#8b8b8b] leading-[normal]">
            Shown on bills and your BUY store
          </p>
        </div>
        {draft.shopNo && (
          <button
            type="button"
            onClick={() =>
              setDraft({ shopNo: '', road: '', landmark: '', pincode: '', city: '', district: '', state: '', pinX: 46, pinY: 45 })
            }
            className="text-[12px] font-medium text-[#7a7a85] hover:text-[#261f8e] px-[10px] py-[6px] cursor-pointer"
          >
            Clear fields
          </button>
        )}
        <Button size="md" disabled={!canSave} onClick={handleSave}>
          Save address
        </Button>
      </div>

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
  const { docs } = useSettingsState()
  const [draft, setDraft] = useState({ ...docs, certs: [...docs.certs] })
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
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div className="flex items-center gap-[12px] w-full">
        <BackButton onClick={onBack} label="Back to Store info" listen />
        <div className="flex flex-1 flex-col gap-[2px] min-w-0">
          <h2 className="font-medium text-[20px] text-black leading-[normal]">Business documents</h2>
          <p className="font-normal text-[12px] text-[#8b8b8b] leading-[normal]">
            GSTIN, trade licence and certificates
          </p>
        </div>
        {!isEmpty && (
          <button
            type="button"
            onClick={() => setDraft({ gstin: '', gstLegalName: '', printGstinOnBills: false, tradeLicenceNo: '', certs: [] })}
            className="text-[12px] font-medium text-[#7a7a85] hover:text-[#261f8e] px-[10px] py-[6px] cursor-pointer"
          >
            Clear all
          </button>
        )}
        <Button size="md" disabled={isEmpty} onClick={handleSave}>
          Save changes
        </Button>
      </div>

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
              <p className="font-medium text-[18px] text-black text-center">Add your business documents</p>
              <p className="font-normal text-[13px] text-[#646464] text-center">
                Add your GSTIN to print tax invoices, and keep your licence and certificates in one place.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-[8px] w-full">
            <p className="font-medium text-[14px] text-[#646464]">GST</p>
            <LabeledField
              label={gstValid ? 'GSTIN' : 'GSTIN (optional)'}
              helper={gstValid ? 'Verified · STORE M17 TEST, West Bengal' : 'We check it with the GST portal'}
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
              <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] w-full">
                <div className="flex items-center gap-[12px] py-[10px]">
                  <img alt="" src={A.invoiceIcon} className="size-[24px] shrink-0" />
                  <div className="flex flex-1 flex-col gap-[3px] min-w-0">
                    <p className="font-medium text-[16px] text-black">Print GSTIN on bills</p>
                    <p className="font-normal text-[12px] text-[#8a8989]">Shows on every tax invoice</p>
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
            <p className="font-medium text-[14px] text-[#646464]">Trade licence</p>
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
              <p className="font-medium text-[14px] text-[#646464]">Certificates</p>
              <p className="font-normal text-[12px] text-[#8a8989]">PDF or photo · up to 5 MB</p>
            </div>

            {gstCert || tradeCert ? (
              <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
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

          <div className="bg-[#261f8e0d] flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoIcon} className="size-[18px] shrink-0" />
            <p className="font-normal text-[12px] text-[#261f8e] leading-[1.4] tracking-[-0.3px]">
              Only you can see these documents. Your GSTIN prints on bills only when the switch is on.
            </p>
          </div>
        </div>
      </div>

      {previewDoc && (
        <StagePortal>
          <Overlay onClick={() => setPreviewDoc(null)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[440px] bg-white rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-[18px] text-black">{previewDoc.title}</h3>
                <p className="text-[12px] text-[#777]">
                  {previewDoc.fileName} · {previewDoc.size}
                </p>
              </div>
              <CloseButton onClick={() => setPreviewDoc(null)} />
            </div>
            <div className="bg-[#f4f4f8] border border-[#e4e4e4] rounded-[14px] p-[24px] flex flex-col items-center gap-[8px] text-center">
              <img alt="" src={A.fileIcon} className="size-[36px]" />
              <p className="font-medium text-[14px] text-black">{previewDoc.fileName}</p>
              <p className="text-[12px] text-[#7a7a85]">Verified business document on file ({previewDoc.size})</p>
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
      <div className="bg-[#efeefc] rounded-[10px] size-[40px] flex items-center justify-center shrink-0">
        <img alt="" src={A.fileIcon} className="size-[22px]" />
      </div>
      <div className="flex flex-1 flex-col gap-[3px] min-w-0">
        <p className="font-medium text-[14px] text-black truncate">{cert.title}</p>
        <p className="font-normal text-[12px] text-[#8a8989] truncate">
          {cert.fileName} · {cert.size}
        </p>
      </div>
      <button
        type="button"
        onClick={onView}
        aria-label={`View ${cert.title}`}
        className="p-[6px] rounded-[8px] hover:bg-[#f4f4f8] cursor-pointer"
      >
        <img alt="View" src={A.viewIcon} className="size-[20px]" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${cert.title}`}
        className="p-[6px] rounded-[8px] hover:bg-[#feeceb] cursor-pointer"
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
          ? 'flex items-center gap-[12px] py-[12px] w-full text-left cursor-pointer hover:bg-[#fafafe]'
          : 'bg-[#fafafe] border-[1.2px] border-dashed border-[#b9b6e3] rounded-[15px] p-[14px] flex items-center gap-[12px] w-full text-left cursor-pointer hover:border-[#261f8e] transition-colors'
      }
    >
      <div className="bg-[#efeefc] rounded-[10px] size-[40px] flex items-center justify-center shrink-0">
        <img alt="" src={A.uploadIcon} className="size-[22px]" />
      </div>
      <div className="flex flex-1 flex-col gap-[3px] min-w-0">
        <p className="font-medium text-[14px] text-black">{title}</p>
        <p className="font-normal text-[12px] text-[#8a8989]">Not added yet</p>
      </div>
      <span className="font-medium text-[14px] text-[#261f8e] whitespace-nowrap">Upload</span>
    </button>
  )
}

function LabeledField({
  label,
  helper,
  helperTone = 'muted',
  children,
}: {
  label: string
  helper?: string
  helperTone?: 'muted' | 'success'
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-[4px] flex-1 min-w-0">
      <label className="font-medium text-[12px] text-[#646464] tracking-[-0.24px] leading-[1.2]">{label}</label>
      {children}
      {helper && (
        <p
          className={`font-normal text-[12px] tracking-[-0.24px] leading-[1.2] ${
            helperTone === 'success' ? 'text-[#008e2f]' : 'text-[#8a8989]'
          }`}
        >
          {helper}
        </p>
      )}
    </div>
  )
}

/* ---------------- Quick edit modal for Store Details / Contact / UPI ---------------- */
function QuickEditModal({
  kind,
  onClose,
  onSaved,
}: {
  kind: 'contact' | 'upi'
  onClose: () => void
  onSaved: (detail: string) => void
}) {
  const { storeDetails } = useSettingsState()
  const [phone, setPhone] = useState(storeDetails.contactPhone)
  const [email, setEmail] = useState(storeDetails.contactEmail)
  const [upiId, setUpiId] = useState(storeDetails.upiId)
  const [addingUpi, setAddingUpi] = useState(false)

  const title =
    kind === 'contact'
      ? 'Contact details'
      : 'Saved bank accounts with UPI'

  const save = () => {
    patchSettings(p => ({
      ...p,
      storeDetails: {
        ...p.storeDetails,
        contactPhone: phone.trim() || p.storeDetails.contactPhone,
        contactEmail: email.trim() || p.storeDetails.contactEmail,
        upiId: upiId.trim() || p.storeDetails.upiId,
      },
    }))
    onSaved(kind === 'upi' ? upiId.trim() : phone.trim())
    onClose()
  }

  return (
    <StagePortal>
      <Overlay onClick={onClose} />
      <FrameBox className="flex items-center justify-center">
        <div className="relative z-10 w-[480px] bg-white rounded-[28px] p-[24px] flex flex-col gap-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
        <div className="flex items-center justify-between gap-[16px]">
          <h3 className="font-medium text-[20px] text-black tracking-[-0.4px]">{title}</h3>
          <CloseButton onClick={onClose} />
        </div>
        {kind === 'contact' && (
          <div className="flex flex-col gap-[14px]">
            <LabeledField label="Store contact phone">
              <TextField value={phone} onChange={setPhone} placeholder="+91 ..." />
            </LabeledField>
            <LabeledField label="Store email">
              <TextField value={email} onChange={setEmail} placeholder="store@example.com" />
            </LabeledField>
          </div>
        )}
        {kind === 'upi' && (
          <div className="flex flex-col gap-[16px]">
            <LabeledField label="Primary UPI ID (printed on customer bills)" helper="Payments settle directly to your linked bank account">
              <TextField value={upiId} onChange={setUpiId} placeholder="name@bank" />
            </LabeledField>
            {storeDetails.otherUpis.map(u => (
              <div key={u.id} className="flex items-center gap-[8px]">
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <p className="truncate text-[14px] leading-[1.2] text-[#2b2b2b]">{u.id}</p>
                  {u.bank && <p className="truncate text-[12px] leading-[1.2] text-[#8c8c8c]">{u.bank}</p>}
                </div>
                <Button variant="secondary" size="md" onClick={() => { makeUpiDefault(u.id); setUpiId(u.id) }}>Make primary</Button>
                <DeleteIconButton size="md" label={`Delete ${u.id}`} onClick={() => removeUpi(u.id)} />
              </div>
            ))}
            <Button variant="secondary" size="md" className="self-start" onClick={() => setAddingUpi(true)}>Add another UPI ID</Button>
          </div>
        )}
        <PopupFooter
          hints={[{ k: 'Esc', label: 'Cancel' }]}
          actions={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" onClick={save}>
                Save
              </Button>
            </>
          }
        />
        </div>
      </FrameBox>
      {addingUpi && <AddUpiSheet onClose={() => setAddingUpi(false)} onAdded={(id, isDefault) => { if (isDefault) setUpiId(id); setAddingUpi(false) }} />}
    </StagePortal>
  )
}
