// 18 · Settings hub (3728:80033) and sub-views:
// 18a · Print & bill (3728:80507), 18b · Barcode stickers (3728:81030), 18c · Order settings (3728:81561),
// 18d · Help & support (3728:81958), 18f · Notification settings (5351:122623), 18g/18g2 · Printers (5351:127551, 5351:127963).
import { useState, type ReactNode } from 'react'
import { FrameBox, StagePortal } from '../../nav'
import { useActiveStore } from '../../components/StoreSwitcherModal'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { TextField } from '../../components/ui/Field'
import Overlay from '../../components/ui/Overlay'
import Toggle from '../../components/ui/Toggle'
import LabelDesignView from './LabelDesignView'
import { LEARN_VIDEOS } from './LearnTutorialsModal'
import { patchSettings, setSettingsSubview, useSettingsState } from './settingsState'

const A = {
  back: '/figma/st-9456c883e0e672ff.svg',
  chevronRight: '/figma/st-8d46db565dbc9104.svg',
  chevronRightSm: '/figma/st-496b21c9e55d2304.svg',
  chevronDown: '/figma/st-62c9bf63e46cd022.svg',
  chevronDownFaq: '/figma/st-83fca889cad23deb.svg',
  infoBlue: '/figma/st-e1d6889c427f77cc.svg',
  infoGray: '/figma/st-ec5a8e9fd1ccc502.svg',
  printBill: '/figma/st-05590c5045cd28c2.svg',
  barcode: '/figma/st-41d66f96bc07cc77.svg',
  printers: '/figma/st-6d14b2fdda3efc73.svg',
  orderSettings: '/figma/st-cdad363dfb6d9510.svg',
  language: '/figma/st-a359085029beb60c.svg',
  theme: '/figma/st-db4f39df3687fc38.svg',
  notifications: '/figma/st-b0d497f2ae4247be.svg',
  support: '/figma/st-826bd8a271c91cbb.svg',
  privacy: '/figma/st-893acc03cd93964f.svg',
  legal: '/figma/st-7ec4c881d3e10046.svg',
  storeLogo: '/figma/st-9778b6bb824eae4c.svg',
  storeName: '/figma/st-0767e65898e9671d.svg',
  storeAddr: '/figma/st-beefe465325394c4.svg',
  phone: '/figma/st-b63fcf12efcd65de.svg',
  gstin: '/figma/st-c3bbe3c37bec922e.svg',
  batch: '/figma/st-22ef3693fbaf3a24.svg',
  expiry: '/figma/st-b28e0fefd3972251.svg',
  qrLink: '/figma/st-a0713aa11e0315fc.svg',
  termsIcon: '/figma/st-7b58eb9f33c5046f.svg',
  editFooter: '/figma/st-9959e787244911b4.svg',
  webPrint: '/figma/st-600770c7119b55f9.svg',
  receiptCircle: '/figma/st-65973737a37a105d.svg',
  receiptQr: '/figma/st-4782318e899a6d2a.svg',
  priceIcon: '/figma/st-5be2b867e8bb0f11.svg',
  mrpIcon: '/figma/st-41e7d72feb5409e8.svg',
  uploadPlaceholder: '/figma/st-6abac5d44a2da87f.svg',
  camera: '/figma/st-e38062b7cdd3223d.svg',
  ellipseBg: '/figma/st-715b6d18e644371e.svg',
  printerTile: '/figma/st-07c4ec9134bcfc07.svg',
  spinner: '/figma/st-0484b6c307352e79.svg',
  emptyGround: '/figma/st-f3bfa01f291829aa.svg',
  emptyQuestion: '/figma/st-4b09ae4bcb17d473.svg',
  emptyPrinter: '/figma/st-c06c1b109d8f8aef.svg',
  purchasePrice: '/figma/st-a48be4413eff6e33.svg',
  qrCodeIcon: '/figma/st-717531cd3b276b09.svg',
  nNewOrders: '/figma/st-bf0d60a5b95651e3.svg',
  nCancelled: '/figma/st-22e5041d6f8e71bb.svg',
  nDelivery: '/figma/st-33ac44d6081d832c.svg',
  nOutOfStock: '/figma/st-ccad8129dc2e9429.svg',
  nInvites: '/figma/st-8007788b04643a8f.svg',
  nLogin: '/figma/st-d2f86e2a60c34799.svg',
  nLocked: '/figma/st-9f0faa067a0c36ba.svg',
  nTips: '/figma/st-753dcedd3fc773af.svg',
  nSound: '/figma/st-0ff6abd29d2e2744.svg',
  nQuiet: '/figma/st-81ba95aec06a59c7.svg',
  playTile: '/figma/st-c23c5c013e862deb.svg',
  whatsapp: '/figma/st-8f22751092ffe79c.svg',
  mail: '/figma/st-d264d4334a2a4574.svg',
}

export default function SettingsPrefsTab({
  onToast,
}: {
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { subview, printers } = useSettingsState()
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)

  if (subview === 'print-bill') return <PrintBillView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'barcode') return <BarcodeView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'label-design') return (
    <>
      <BarcodeView onBack={() => setSettingsSubview(null)} onToast={onToast} />
      <LabelDesignView onBack={() => setSettingsSubview('barcode')} onToast={onToast} />
    </>
  )
  if (subview === 'printers') return <PrintersView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'order-settings') return <OrderSettingsView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'notifications') return <NotificationSettingsView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'help-support') return <HelpSupportView onBack={() => setSettingsSubview(null)} onToast={onToast} />

  const defaultPrinter = printers.find(p => p.isDefault) ?? printers[0]
  const printerSub =
    printers.length === 0
      ? 'No printers added yet'
      : `${printers.length} saved · ${defaultPrinter?.name ?? 'Printer'} is default`

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <div>
        <h2 className="font-medium text-[20px] text-black leading-[normal]">Settings</h2>
        <p className="text-[12px] text-[#8b8b8b]">Billing, devices, notifications and help</p>
      </div>

      <div className="flex flex-col gap-[20px] w-full max-w-[680px]">
        {/* Billing & devices */}
        <Group title="Billing & devices">
          <HubRow
            icon={A.printBill}
            title="Print & bill"
            sub="Print size, bill QR, terms on bills"
            onClick={() => setSettingsSubview('print-bill')}
          />
          <Divider />
          <HubRow
            icon={A.barcode}
            title="Barcode"
            sub="Size, orientation and logo"
            onClick={() => setSettingsSubview('barcode')}
          />
          <Divider />
          <HubRow icon={A.printers} title="Printers" sub={printerSub} onClick={() => setSettingsSubview('printers')} />
          <Divider />
          <HubRow
            icon={A.orderSettings}
            title="Order settings"
            sub="Order preferences and visibility"
            onClick={() => setSettingsSubview('order-settings')}
          />
        </Group>

        {/* App */}
        <Group title="App">
          <div className="flex items-center gap-[12px] py-[10px]">
            <div className="flex flex-1 items-center gap-[8px] opacity-50">
              <img alt="" src={A.language} className="size-[24px] shrink-0" />
              <div>
                <p className="font-medium text-[16px] text-black tracking-[-0.32px]">Language</p>
                <p className="text-[12px] text-[#8a8989]">English</p>
              </div>
            </div>
            <span className="bg-[#00bd101a] text-[#00bd10] font-medium text-[12px] px-[8px] py-[4px] rounded-[46px]">
              Coming Soon
            </span>
          </div>
          <Divider />
          <div className="flex items-center gap-[12px] py-[10px]">
            <div className="flex flex-1 items-center gap-[8px] opacity-50">
              <img alt="" src={A.theme} className="size-[24px] shrink-0" />
              <div>
                <p className="font-medium text-[16px] text-black tracking-[-0.32px]">App Theme</p>
                <p className="text-[12px] text-[#8a8989]">Light · Dark mode</p>
              </div>
            </div>
            <span className="bg-[#00bd101a] text-[#00bd10] font-medium text-[12px] px-[8px] py-[4px] rounded-[46px]">
              Coming Soon
            </span>
          </div>
          <Divider />
          <HubRow
            icon={A.notifications}
            title="Notifications"
            sub="Orders, payments and payouts"
            onClick={() => setSettingsSubview('notifications')}
          />
        </Group>

        {/* Help & legal */}
        <Group title="Help & legal">
          <HubRow
            icon={A.support}
            title="Help & support"
            sub="Chat, call or raise a ticket"
            onClick={() => setSettingsSubview('help-support')}
          />
          <Divider />
          <HubRow icon={A.privacy} title="Privacy policy" onClick={() => setLegalModal('privacy')} />
          <Divider />
          <HubRow icon={A.legal} title="Terms of service" onClick={() => setLegalModal('terms')} />
        </Group>
      </div>

      {legalModal && (
        <StagePortal>
          <Overlay onClick={() => setLegalModal(null)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[540px] bg-white rounded-[28px] p-[28px] flex flex-col gap-[18px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-[20px] text-black">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h3>
              <CloseButton onClick={() => setLegalModal(null)} />
            </div>
            <div className="bg-[#fafafa] border border-[#e4e4e4] rounded-[15px] p-[16px] text-[13px] text-[#555] leading-[1.6] max-h-[300px] overflow-y-auto">
              {legalModal === 'privacy'
                ? 'Modulus Seventeen SELL stores your billing, product catalog, and business document data securely. Payment processing on BUY uses Razorpay; SELL never stores customer card numbers or UPI PINs.'
                : 'By using SELL desktop and web tools, you agree to maintain accurate GST and pricing records for customer invoices and comply with local retail billing regulations.'}
            </div>
            <div className="flex justify-end">
              <Button size="md" onClick={() => setLegalModal(null)}>
                Close
              </Button>
            </div>
            </div>
          </FrameBox>
        </StagePortal>
      )}
    </div>
  )
}

/* ---------------- 18a · Print & bill ---------------- */
function PrintBillView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const store = useActiveStore()
  const { printBill, storeDetails, address, docs } = useSettingsState()
  const [paperMenu, setPaperMenu] = useState(false)
  const [footerModal, setFooterModal] = useState(false)
  const [footerDraft, setFooterDraft] = useState(printBill.footerNote)
  const [qrOpens, setQrOpens] = useState('Order link')
  const [printWeb, setPrintWeb] = useState(true)

  const toggle = (k: keyof typeof printBill) =>
    patchSettings(p => ({ ...p, printBill: { ...p.printBill, [k]: !p.printBill[k] } }))

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader
        title="Print & bill"
        subtitle="What prints on your customer’s bill"
        onBack={onBack}
        action={
          <Button
            size="md"
            onClick={() => onToast({ title: 'Bill print settings saved', detail: `${printBill.paperSize} thermal layout` })}
          >
            Save changes
          </Button>
        }
      />

      <div className="flex gap-[24px] items-start w-full">
        {/* Left */}
        <div className="flex flex-col gap-[20px] w-[474px] shrink-0">
          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Bill layout</p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPaperMenu(o => !o)}
                className="bg-white border border-[#e4e4e4] hover:border-[#261f8e] rounded-[20px] p-[16px] h-[53px] flex items-center justify-between w-full cursor-pointer"
              >
                <span className="text-[16px] text-[#2b2b2b]">
                  {printBill.paperSize === '58 mm'
                    ? '58 mm · 2 in'
                    : printBill.paperSize === '80 mm'
                      ? '80 mm · 3 in'
                      : 'A4 sheet'}
                </span>
                <img alt="" src={A.chevronDown} className="size-[20px]" />
              </button>
              {paperMenu && (
                <div className="absolute left-0 right-0 top-[58px] z-20 bg-white border border-[#e4e4e4] rounded-[16px] shadow-[0_12px_30px_rgba(0,0,0,0.12)] p-[6px]">
                  {(['58 mm', '80 mm', 'A4'] as const).map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        patchSettings(p => ({ ...p, printBill: { ...p.printBill, paperSize: sz } }))
                        setPaperMenu(false)
                      }}
                      className={`w-full text-left px-[12px] py-[10px] rounded-[10px] text-[14px] cursor-pointer ${
                        printBill.paperSize === sz ? 'bg-[#efeefc] text-[#261f8e] font-medium' : 'hover:bg-[#f6f6fb]'
                      }`}
                    >
                      {sz === '58 mm' ? '58 mm · 2 in' : sz === '80 mm' ? '80 mm · 3 in' : 'A4 sheet'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px]">
              <button
                type="button"
                onClick={() => onToast({ title: 'Store logo active on bills', detail: store.name })}
                className="flex items-center gap-[12px] py-[10px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.storeLogo} className="size-[24px]" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[16px] text-black">Store logo</p>
                  <p className="text-[12px] text-[#8a8989]">Printed at the top of the bill</p>
                </div>
                <span className="text-[13px] text-[#646464]">Added</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Store details on bill</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
              <ToggleRow
                icon={A.storeName}
                title="Store name"
                sub={store.name}
                on={printBill.showStoreName}
                onChange={() => toggle('showStoreName')}
              />
              <Divider />
              <ToggleRow
                icon={A.storeAddr}
                title="Store address"
                sub={`${address.shopNo}, ${address.city}, ${address.district}`}
                on={printBill.showAddress}
                onChange={() => toggle('showAddress')}
              />
              <Divider />
              <ToggleRow
                icon={A.phone}
                title="Phone number"
                sub={`${storeDetails.contactPhone} · Change`}
                on={printBill.showPhone}
                onChange={() => toggle('showPhone')}
              />
              <Divider />
              <ToggleRow
                icon={A.gstin}
                title="GSTIN"
                sub={docs.gstin || 'Not added'}
                on={printBill.showGstin}
                onChange={() => toggle('showGstin')}
              />
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Item details</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
              <ToggleRow
                icon={A.batch}
                title="Batch number"
                sub="For medicines and packed goods"
                on={printBill.showHsn}
                onChange={() => toggle('showHsn')}
              />
              <Divider />
              <ToggleRow
                icon={A.expiry}
                title="Expiry date"
                sub="Shows next to each item"
                on={printBill.showSavings}
                onChange={() => toggle('showSavings')}
              />
            </div>
          </div>
        </div>

        {/* Right: Live Bill Preview + QR & Footer + Printing */}
        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[14px] flex items-center gap-[16px] w-full">
            <div className="bg-[#fafafa] border border-[#e4e4e4] rounded-[6px] px-[10px] py-[12px] w-[124px] flex flex-col items-center gap-[5px] shrink-0">
              <img alt="" src={A.receiptCircle} className="size-[18px]" />
              {printBill.showStoreName && (
                <p className="font-semibold text-[7px] text-black uppercase tracking-[0.2px] text-center">
                  {store.name}
                </p>
              )}
              {printBill.showAddress && <div className="bg-[#c9c7dc] h-[3px] w-[80px] rounded-[1.5px]" />}
              {printBill.showPhone && <div className="bg-[#c9c7dc] h-[3px] w-[60px] rounded-[1.5px]" />}
              {printBill.showGstin && (
                <p className="text-[5.5px] text-[#646464]">GSTIN {docs.gstin.slice(0, 10)}…</p>
              )}
              <div className="flex flex-col gap-[4px] pt-[4px] w-full">
                {[60, 50, 66].map((w, idx) => (
                  <div key={idx} className="flex justify-between w-full">
                    <span className="bg-[#9a96ec] h-[3px] rounded-[1.5px]" style={{ width: w }} />
                    <span className="bg-[#9a96ec] h-[3px] rounded-[1.5px] w-[18px]" />
                  </div>
                ))}
              </div>
              {printBill.showUpiQr && <img alt="QR" src={A.receiptQr} className="size-[26px]" />}
              {printBill.showFooterNote && (
                <p className="text-[6px] text-[#646464] text-center truncate w-full">{printBill.footerNote}</p>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-[8px] items-start min-w-0">
              <p className="font-medium text-[12px] text-[#646464]">Bill preview</p>
              <p className="font-medium text-[16px] text-black leading-[1.3]">
                Updates as you change the settings below
              </p>
              <button
                type="button"
                onClick={() =>
                  onToast({ title: 'Test bill printed', detail: `Sent ${printBill.paperSize} sample receipt to default printer` })
                }
                className="press bg-white border border-[#261f8e] rounded-[46px] px-[16px] py-[8px] font-medium text-[14px] text-[#261f8e] cursor-pointer hover:bg-[#f4f3fc]"
              >
                Print test bill
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">QR &amp; footer</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
              <ToggleRow
                icon={A.qrCodeIcon}
                title="QR code on bill"
                sub="Customers scan it to open their order"
                on={printBill.showUpiQr}
                onChange={() => toggle('showUpiQr')}
              />
              <Divider />
              <button
                type="button"
                onClick={() => setQrOpens(q => (q === 'Order link' ? 'UPI payment QR' : 'Order link'))}
                className="flex items-center gap-[12px] py-[14px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.qrLink} className="size-[24px]" />
                <span className="flex-1 font-medium text-[16px] text-black">QR opens</span>
                <span className="text-[13px] text-[#646464]">{qrOpens}</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
              <Divider />
              <button
                type="button"
                onClick={() => onToast({ title: 'Terms & conditions', detail: 'No custom invoice T&C added' })}
                className="flex items-center gap-[12px] py-[14px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.termsIcon} className="size-[24px]" />
                <span className="flex-1 font-medium text-[16px] text-black">Terms &amp; conditions</span>
                <span className="text-[13px] text-[#646464]">Not added</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
              <Divider />
              <button
                type="button"
                onClick={() => { setFooterDraft(printBill.footerNote); setFooterModal(true) }}
                className="flex items-center gap-[12px] py-[14px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.editFooter} className="size-[24px]" />
                <span className="flex-1 font-medium text-[16px] text-black">Footer message</span>
                <span className="text-[13px] text-[#646464] truncate max-w-[140px]">{printBill.footerNote}</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Printing</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px]">
              <ToggleRow
                icon={A.webPrint}
                title="Print from Sell web"
                sub="Use your computer’s printer on the web app"
                on={printWeb}
                onChange={setPrintWeb}
              />
            </div>
          </div>
        </div>
      </div>

      {footerModal && (
        <StagePortal>
          <Overlay onClick={() => setFooterModal(false)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[440px] bg-white rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_rgba(0,0,0,0.2)] pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-[18px] text-black">Bill footer message</h3>
              <CloseButton onClick={() => setFooterModal(false)} />
            </div>
            <TextField value={footerDraft} onChange={setFooterDraft} placeholder="Thank you for shopping!" />
            <div className="flex justify-end gap-[8px]">
              <Button variant="secondary" size="md" onClick={() => setFooterModal(false)}>
                Cancel
              </Button>
              <Button
                size="md"
                onClick={() => {
                  patchSettings(p => ({ ...p, printBill: { ...p.printBill, footerNote: footerDraft.trim() || 'Thank you!' } }))
                  setFooterModal(false)
                }}
              >
                Save
              </Button>
            </div>
            </div>
          </FrameBox>
        </StagePortal>
      )}
    </div>
  )
}

/* ---------------- 18b · Barcode stickers ---------------- */
const BARCODE_BARS = [2.8, 1.4, 1.4, 4.2, 1.4, 2.8, 1.4, 1.4, 2.8, 4.2, 1.4, 1.4, 2.8, 1.4, 4.2, 1.4, 2.8, 1.4, 1.4, 2.8, 1.4, 4.2, 1.4, 1.4, 2.8, 1.4, 2.8, 1.4, 1.4, 4.2]

function BarcodeView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const store = useActiveStore()
  const { barcode } = useSettingsState()
  const [widthMm, setWidthMm] = useState('33')
  const [heightMm, setHeightMm] = useState('25')
  const [productCodeOn, setProductCodeOn] = useState(false)
  const [sameLogoAsBills, setSameLogoAsBills] = useState(false)

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader
        title="Barcode stickers"
        subtitle="Size, layout and what prints on each sticker"
        onBack={onBack}
        action={
          <Button
            size="md"
            onClick={() =>
              onToast({ title: 'Barcode settings saved', detail: `${widthMm} × ${heightMm} mm · ${barcode.orientation}` })
            }
          >
            Save changes
          </Button>
        }
      />

      <div className="flex gap-[24px] items-start w-full">
        {/* Left */}
        <div className="flex flex-col gap-[20px] w-[474px] shrink-0">
          <div className="flex flex-col gap-[8px]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[14px] text-[#646464]">Sticker size</span>
              <span className="text-[12px] text-[#8a8989]">Match your sticker roll</span>
            </div>
            <div className="flex gap-[16px]">
              <div className="flex-1 flex flex-col gap-[4px]">
                <label className="text-[12px] font-medium text-[#646464]">Width (mm)</label>
                <TextField value={widthMm} onChange={v => setWidthMm(v.replace(/\D/g, '').slice(0, 3))} />
              </div>
              <div className="flex-1 flex flex-col gap-[4px]">
                <label className="text-[12px] font-medium text-[#646464]">Height (mm)</label>
                <TextField value={heightMm} onChange={v => setHeightMm(v.replace(/\D/g, '').slice(0, 3))} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="font-medium text-[14px] text-[#646464]">Orientation</span>
            <button
              type="button"
              onClick={() =>
                patchSettings(p => ({
                  ...p,
                  barcode: {
                    ...p.barcode,
                    orientation: p.barcode.orientation === 'Portrait' ? 'Landscape' : 'Portrait',
                  },
                }))
              }
              className="bg-white border border-[#e4e4e4] hover:border-[#261f8e] rounded-[20px] p-[16px] h-[53px] flex items-center justify-between w-full cursor-pointer"
            >
              <span className="text-[16px] text-[#2b2b2b]">{barcode.orientation}</span>
              <img alt="" src={A.chevronDown} className="size-[20px]" />
            </button>
          </div>

          <div className="flex flex-col gap-[8px]">
            <span className="font-medium text-[14px] text-[#646464]">Print on each sticker</span>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
              <ToggleRow
                icon={A.batch}
                title="Product name"
                on={barcode.showProductName}
                onChange={v => patchSettings(p => ({ ...p, barcode: { ...p.barcode, showProductName: v } }))}
              />
              <Divider />
              <ToggleRow
                icon={A.barcode}
                title="Product code"
                sub="Your own item code, e.g. AB-102"
                on={productCodeOn}
                onChange={setProductCodeOn}
              />
              <Divider />
              <ToggleRow
                icon={A.priceIcon}
                title="Selling price"
                on={barcode.showPriceMrp}
                onChange={v => patchSettings(p => ({ ...p, barcode: { ...p.barcode, showPriceMrp: v } }))}
              />
              <Divider />
              <ToggleRow
                icon={A.mrpIcon}
                title="MRP"
                on={barcode.showPriceMrp}
                onChange={v => patchSettings(p => ({ ...p, barcode: { ...p.barcode, showPriceMrp: v } }))}
              />
              <Divider />
              <ToggleRow
                icon={A.storeName}
                title="Store name"
                on={barcode.showStoreName}
                onChange={v => patchSettings(p => ({ ...p, barcode: { ...p.barcode, showStoreName: v } }))}
              />
            </div>
          </div>
        </div>

        {/* Right: Sticker preview + Arrange items on the sticker + Logo */}
        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] p-[16px] flex flex-col items-center gap-[12px] w-full">
            <div className="bg-[#fafafa] border border-[#e4e4e4] rounded-[8px] p-[10px] w-[142px] flex flex-col items-center gap-[4px]">
              {barcode.showStoreName && <p className="text-[7px] font-semibold text-[#646464]">{store.name}</p>}
              {barcode.showProductName && <p className="font-medium text-[9px] text-black">Amul Butter 100 g</p>}
              <div className="flex items-start h-[30px]">
                {BARCODE_BARS.map((w, i) => (
                  <div key={i} className={i % 2 === 0 ? 'bg-[#111] h-full' : 'h-full'} style={{ width: w }} />
                ))}
              </div>
              <p className="text-[7px] text-[#333]">{productCodeOn ? 'AB-102 · 8901262150187' : '8901262150187'}</p>
              {barcode.showPriceMrp && (
                <div className="flex items-center gap-[6px]">
                  <span className="font-semibold text-[10px] text-black">₹58</span>
                  <span className="text-[7px] text-[#8a8989]">MRP ₹60</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between w-full text-[12px]">
              <span className="font-medium text-[#646464]">Sticker preview</span>
              <span className="text-[#8a8989]">
                {widthMm || '33'} × {heightMm || '25'} mm · {barcode.orientation}
              </span>
            </div>

            <div className="h-px w-full bg-[#e4e4e4]" />
            <button
              type="button"
              onClick={() => setSettingsSubview('label-design')}
              className="flex items-center justify-between w-full text-left cursor-pointer hover:opacity-80"
            >
              <div>
                <p className="font-medium text-[14px] text-[#261f8e]">Arrange items on the sticker</p>
                <p className="text-[12px] text-[#7a7a85]">Size, align and move each detail</p>
              </div>
              <img alt="" src={A.chevronRight} className="size-[20px]" />
            </button>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Logo</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] pt-[16px] pb-[4px] flex flex-col items-center">
              <button
                type="button"
                onClick={() => onToast({ title: 'Sticker logo uploaded', detail: 'Monochrome thermal-ready preview saved' })}
                className="flex flex-col items-center gap-[6px] pt-[8px] pb-[16px] cursor-pointer"
              >
                <div className="relative size-[96px]">
                  <img alt="" src={A.ellipseBg} className="size-[96px]" />
                  <img alt="" src={A.uploadPlaceholder} className="absolute left-[32px] top-[32px] size-[32px]" />
                  <div className="absolute left-[66px] top-[64px] size-[34px] bg-white border border-[#6b6b6b] rounded-[17px] flex items-center justify-center">
                    <img alt="" src={A.camera} className="size-[18px]" />
                  </div>
                </div>
                <span className="font-medium text-[14px] text-[#261f8e]">Upload logo</span>
                <span className="text-[12px] text-[#6b6b6b]">PNG or JPG · square works best</span>
              </button>
              <Divider />
              <ToggleRow
                icon={A.storeLogo}
                title="Use the same logo as bills"
                on={sameLogoAsBills}
                onChange={setSameLogoAsBills}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 18g / 18g2 · Printers ---------------- */
function PrintersView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { printers } = useSettingsState()
  const [paperSize, setPaperSize] = useState('58 mm · 2 inch')
  const [nearbyAdded, setNearbyAdded] = useState(false)

  const isEmpty = printers.length === 0
  const defPrinter = printers.find(p => p.isDefault) ?? printers[0]

  const setDefault = (id: string) => {
    patchSettings(p => ({
      ...p,
      printers: p.printers.map(x => ({ ...x, isDefault: x.id === id, online: x.id === id ? true : x.online })),
    }))
    const name = printers.find(x => x.id === id)?.name
    onToast({ title: 'Default printer updated', detail: name })
  }

  const addDiscovered = () => {
    patchSettings(p => ({
      ...p,
      printers: [
        ...p.printers,
        { id: `p-${Date.now()}`, name: 'TVS RP 3160 Gold', connection: 'USB', paper: '80 mm thermal', isDefault: p.printers.length === 0, online: true },
      ],
    }))
    setNearbyAdded(true)
    onToast({ title: 'TVS RP 3160 Gold added', detail: 'USB printer ready for billing' })
  }

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader
        title="Printers"
        subtitle="Printers on this computer for bills and stickers"
        onBack={onBack}
        action={
          <div className="flex items-center gap-[8px]">
            {!isEmpty && (
              <button
                type="button"
                onClick={() => patchSettings(p => ({ ...p, printers: [] }))}
                className="text-[12px] font-medium text-[#7a7a85] hover:text-[#261f8e] px-[10px] py-[6px] cursor-pointer"
              >
                Remove all
              </button>
            )}
            <Button
              size="md"
              onClick={() =>
                isEmpty
                  ? addDiscovered()
                  : onToast({ title: 'Test page printed', detail: `Sent to ${defPrinter?.name}` })
              }
            >
              {isEmpty ? 'Find printers' : 'Print a test page'}
            </Button>
          </div>
        }
      />

      <div className="flex gap-[24px] items-start w-full">
        <div className="flex flex-col gap-[20px] w-[474px] shrink-0">
          {isEmpty ? (
            <>
              <div className="flex flex-col items-center gap-[8px] pt-[24px] pb-[8px]">
                <div className="h-[95px] w-[140px] relative">
                  <img alt="" src={A.emptyGround} className="absolute inset-[78%_7.27%_8.67%_8.18%]" />
                  <img alt="" src={A.emptyQuestion} className="absolute inset-[8.38%_63.12%_67.62%_21.43%]" />
                  <img alt="" src={A.emptyPrinter} className="absolute inset-[23.33%_33.05%_16%_32.86%]" />
                </div>
                <p className="font-medium text-[18px] text-black">No printers added yet</p>
                <p className="text-[13px] text-[#646464] text-center">
                  Add a printer connected to this computer to print bills and barcode stickers.
                </p>
              </div>

              <div className="flex flex-col gap-[8px]">
                <p className="font-medium text-[14px] text-[#646464]">Before you search</p>
                <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
                  {[
                    ['1', 'Switch on your printer', 'Load the paper roll too'],
                    ['2', 'Connect it to this computer', 'By USB cable or on the same Wi-Fi'],
                    ['3', 'Install its driver', 'So it shows in your computer’s printers'],
                  ].map(([n, t, s], idx) => (
                    <div key={n}>
                      {idx > 0 && <Divider />}
                      <div className="flex items-center gap-[12px] py-[12px]">
                        <div className="bg-[#efeefc] rounded-[14px] size-[28px] flex items-center justify-center font-semibold text-[13px] text-[#261f8e] shrink-0">
                          {n}
                        </div>
                        <div>
                          <p className="font-medium text-[15px] text-black">{t}</p>
                          <p className="text-[12px] text-[#8a8989]">{s}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-[8px]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[14px] text-[#646464]">Your printers</span>
                  <span className="text-[12px] text-[#8a8989]">{printers.length} saved</span>
                </div>
                <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
                  {printers.map((pr, i) => (
                    <div key={pr.id}>
                      {i > 0 && <Divider />}
                      <div className="flex items-center gap-[12px] py-[10px]">
                        <img alt="" src={A.printerTile} className="size-[36px] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[16px] text-black truncate">{pr.name}</p>
                          <p className={`text-[12px] ${pr.online ? 'text-[#1e8e3e]' : 'text-[#8a8989]'}`}>
                            {pr.connection} · {pr.online ? 'Connected' : 'Not connected'}
                          </p>
                        </div>
                        {pr.isDefault ? (
                          <span className="bg-[#efeefc] text-[#261f8e] font-medium text-[12px] px-[12px] py-[6px] rounded-[20px]">
                            Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDefault(pr.id)}
                            className="font-medium text-[13px] text-[#261f8e] hover:underline cursor-pointer"
                          >
                            Set default
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {!nearbyAdded && (
                <div className="flex flex-col gap-[8px]">
                  <div className="flex items-center gap-[8px]">
                    <span className="flex-1 font-medium text-[14px] text-[#646464]">Found on this computer</span>
                    <img alt="" src={A.spinner} className="size-[14px] animate-spin" />
                    <span className="text-[12px] text-[#261f8e]">Searching…</span>
                  </div>
                  <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px]">
                    <div className="flex items-center gap-[12px] py-[10px]">
                      <img alt="" src={A.printerTile} className="size-[36px] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[16px] text-black">TVS RP 3160 Gold</p>
                        <p className="text-[12px] text-[#8a8989]">USB · Not added</p>
                      </div>
                      <button
                        type="button"
                        onClick={addDiscovered}
                        className="press bg-white border border-[#261f8e] rounded-[20px] px-[12px] py-[6px] font-medium text-[12px] text-[#261f8e] cursor-pointer hover:bg-[#efeefc]"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right */}
        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          {!isEmpty && defPrinter && (
            <div className="flex flex-col gap-[8px]">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[14px] text-[#646464]">Paper size</span>
                <span className="text-[12px] text-[#8a8989]">For {defPrinter.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPaperSize(s => (s.startsWith('58') ? '80 mm · 3 inch' : '58 mm · 2 inch'))}
                className="bg-white border border-[#e4e4e4] hover:border-[#261f8e] rounded-[20px] p-[16px] h-[53px] flex items-center justify-between w-full cursor-pointer"
              >
                <span className="text-[16px] text-[#2b2b2b]">{paperSize}</span>
                <img alt="" src={A.chevronDown} className="size-[20px]" />
              </button>
            </div>
          )}

          <div className="bg-[#261f8e0d] flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoBlue} className="size-[18px] shrink-0" />
            <p className="font-normal text-[12px] text-[#261f8e] leading-[1.4] tracking-[-0.3px]">
              {isEmpty
                ? 'No printer? You can still share bills on WhatsApp or SMS.'
                : 'Can’t see your printer? Switch it on, connect it by USB or Wi-Fi and install its driver.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 18c · Order settings ---------------- */
function OrderSettingsView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { orderSettings } = useSettingsState()

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader
        title="Order settings"
        subtitle="How billing works at your counter"
        onBack={onBack}
        action={
          <Button size="md" onClick={() => onToast({ title: 'Order settings saved' })}>
            Save changes
          </Button>
        }
      />

      <div className="flex flex-col gap-[16px] w-[474px]">
        <div className="flex flex-col gap-[8px]">
          <p className="font-medium text-[14px] text-[#646464]">While billing</p>
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
            <ToggleRow
              icon={A.purchasePrice}
              title="Show purchase price"
              sub="See your buying price next to each item in sales orders"
              on={orderSettings.showPurchasePrice}
              onChange={v =>
                patchSettings(p => ({ ...p, orderSettings: { ...p.orderSettings, showPurchasePrice: v } }))
              }
            />
            <Divider />
            <ToggleRow
              icon={A.qrCodeIcon}
              title="Skip UPI QR screen"
              sub="Create the order right away without showing the payment QR"
              on={orderSettings.skipUpiQrScreen}
              onChange={v =>
                patchSettings(p => ({ ...p, orderSettings: { ...p.orderSettings, skipUpiQrScreen: v } }))
              }
            />
          </div>
        </div>

        <div className="bg-[#261f8e0d] flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
          <img alt="" src={A.infoBlue} className="size-[18px] shrink-0" />
          <p className="text-[12px] text-[#261f8e] leading-[1.4] tracking-[-0.3px]">
            With Skip UPI QR on, choose the payment mode yourself before you save the order.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 18f · Notification settings ---------------- */
function NotificationSettingsView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { notifications } = useSettingsState()
  const sounds = ['Cash register', 'Sell chime', 'Soft bell']

  const toggle = (k: keyof typeof notifications) =>
    patchSettings(p => ({
      ...p,
      notifications: { ...p.notifications, [k]: !p.notifications[k] },
    }))

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader title="Notification settings" subtitle="Choose what SELL alerts you about" onBack={onBack} />

      <div className="flex gap-[24px] items-start w-full">
        <div className="flex flex-col gap-[20px] w-[474px] shrink-0">
          <Group title="Orders">
            <ToggleRow
              icon={A.nNewOrders}
              title="New orders"
              sub="Sound and banner for every counter and BUY order"
              on={notifications.newOrders}
              onChange={() => toggle('newOrders')}
            />
            <Divider />
            <ToggleRow
              icon={A.nCancelled}
              title="Cancelled or returned"
              sub="When a customer cancels or returns an order"
              on={notifications.cancelledOrders}
              onChange={() => toggle('cancelledOrders')}
            />
            <Divider />
            <ToggleRow
              icon={A.nDelivery}
              title="Delivery updates"
              sub="Picked up, delivered or failed delivery"
              on={notifications.deliveryUpdates}
              onChange={() => toggle('deliveryUpdates')}
            />
          </Group>

          <Group title="Stock">
            <ToggleRow
              icon={A.batch}
              title="Low stock"
              sub="When an item falls below its minimum quantity"
              on={notifications.lowStock}
              onChange={() => toggle('lowStock')}
            />
            <Divider />
            <ToggleRow
              icon={A.nOutOfStock}
              title="Out of stock"
              sub="When an item sells out on BUY"
              on={notifications.outOfStock}
              onChange={() => toggle('outOfStock')}
            />
          </Group>

          <Group title="Team">
            <ToggleRow
              icon={A.nInvites}
              title="Invites & new members"
              sub="When someone joins your store"
              on={notifications.teamInvites}
              onChange={() => toggle('teamInvites')}
            />
            <Divider />
            <div className="flex items-center gap-[12px] py-[10px]">
              <img alt="" src={A.nLogin} className="size-[24px] shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[16px] text-black">Login on a new device</p>
                <p className="text-[12px] text-[#8a8989]">A team member signs in on a new phone or computer</p>
                <div className="flex items-center gap-[4px] mt-[2px]">
                  <img alt="" src={A.nLocked} className="size-[12px]" />
                  <span className="font-medium text-[11px] text-[#8a8989]">Always on · for your security</span>
                </div>
              </div>
              <div
                title="Always on for your security"
                className="bg-[#261f8e] opacity-75 h-[24px] w-[44px] rounded-[999px] relative shrink-0 cursor-not-allowed"
              >
                <span className="left-[22px] absolute top-[2px] size-[20px] rounded-[10px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]" />
              </div>
            </div>
          </Group>
        </div>

        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          <Group title="Reports & updates">
            <ToggleRow
              icon={A.mrpIcon}
              title="Daily sales summary"
              sub="Today’s sales, payments and orders"
              on={notifications.dailySalesSummary}
              onChange={() => toggle('dailySalesSummary')}
            />
            <Divider />
            <ToggleRow
              icon={A.nTips}
              title="Tips & offers from SELL"
              sub="New features and promotions"
              on={notifications.tipsAndOffers}
              onChange={() => toggle('tipsAndOffers')}
            />
          </Group>

          <Group title="Sound">
            <button
              type="button"
              onClick={() => {
                const idx = sounds.indexOf(notifications.orderAlertSound)
                const next = sounds[(idx + 1) % sounds.length]
                patchSettings(p => ({ ...p, notifications: { ...p.notifications, orderAlertSound: next } }))
                onToast({ title: 'Order alert sound', detail: next })
              }}
              className="flex items-center gap-[12px] py-[10px] w-full text-left cursor-pointer"
            >
              <img alt="" src={A.nSound} className="size-[24px] shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[16px] text-black">Order alert sound</p>
                <p className="text-[12px] text-[#8a8989]">{notifications.orderAlertSound}</p>
              </div>
              <img alt="" src={A.chevronRightSm} className="size-[18px]" />
            </button>
            <Divider />
            <button
              type="button"
              onClick={() => {
                toggle('quietHours')
                onToast({
                  title: notifications.quietHours ? 'Quiet hours off' : 'Quiet hours enabled (11 PM – 7 AM)',
                })
              }}
              className="flex items-center gap-[12px] py-[10px] w-full text-left cursor-pointer"
            >
              <img alt="" src={A.nQuiet} className="size-[24px] shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[16px] text-black">Quiet hours</p>
                <p className="text-[12px] text-[#8a8989]">
                  {notifications.quietHours ? '11 PM – 7 AM · Active' : '11 PM – 7 AM'}
                </p>
              </div>
              <img alt="" src={A.chevronRightSm} className="size-[18px]" />
            </button>
          </Group>

          <div className="flex items-center gap-[6px]">
            <img alt="" src={A.infoGray} className="size-[14px]" />
            <span className="text-[12px] text-[#8a8989]">Settings apply to this store in this browser.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 18d · Help & support ---------------- */
const FAQS = [
  {
    q: 'Can I add more people to manage my store?',
    a: 'Yes. Go to Store Profile → Team and add owners, managers, employees or delivery partners. Each role only sees what it needs.',
  },
  {
    q: 'Is there a web version of Sell?',
    a: 'Yes. You can sign in from any desktop browser using the same mobile number and all store inventory, bills, and BUY orders stay in sync.',
  },
  {
    q: 'Can I use Sell for more than one store?',
    a: 'Yes. Open Switch store in the sidebar to switch between multiple shops or add a new store location anytime.',
  },
  {
    q: 'What expenses can I track?',
    a: 'Rent, electricity, staff salaries, packaging supplies, delivery fees, and purchase invoices can all be recorded by category.',
  },
  {
    q: 'Can I record both cash and online sales?',
    a: 'Yes. Every order records Cash, UPI QR, Card, or split payment so your daily summary matches both drawer cash and bank settlements.',
  },
]

function HelpSupportView({
  onBack,
  onToast,
}: {
  onBack: () => void
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { learn } = useSettingsState()
  const [openIdx, setOpenIdx] = useState(0)

  return (
    <div className="flex flex-col gap-[20px] items-start w-full">
      <SubHeader title="Help & support" subtitle="Quick guides, FAQs and contact" onBack={onBack} />

      {/* Top 3 inline video guide cards */}
      <div className="flex flex-col gap-[8px] w-full">
        <div className="flex items-center justify-between w-full">
          <p className="font-medium text-[14px] text-[#646464]">Learn in 1 minute</p>
          <button
            type="button"
            onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, hubOpen: true } }))}
            className="text-[12px] font-medium text-[#261f8e] hover:underline cursor-pointer"
          >
            See all 6 videos →
          </button>
        </div>

        <div className="grid grid-cols-3 gap-[10px] w-full">
          {LEARN_VIDEOS.slice(0, 3).map((v, i) => (
            <div
              key={v.id}
              className="bg-white border border-[#261f8e14] rounded-[20px] p-[10px] flex items-center gap-[12px]"
            >
              <button
                type="button"
                onClick={() =>
                  patchSettings(p => ({ ...p, learn: { ...p.learn, activeVideoIndex: i, playerOpen: true } }))
                }
                className="relative w-[60px] h-[80px] rounded-[12px] overflow-hidden border border-[#261f8e14] shrink-0 cursor-pointer group"
              >
                <img alt="" src={v.thumb} className="size-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#261f8e0d] to-[#261f8e59]" />
                <img
                  alt="Play"
                  src={A.playTile}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[28px] group-hover:scale-110 transition-transform"
                />
                <span className="absolute right-[4px] bottom-[4px] bg-[#0a082699] text-white text-[9px] font-medium px-[4px] py-px rounded-[999px]">
                  {v.durationLabel}
                </span>
              </button>

              <div className="flex flex-1 flex-col gap-[4px] min-w-0">
                <p className="font-semibold text-[14px] text-[#1a1a1a] truncate">
                  {learn.lang === 'hi' ? v.titleHi : v.titleEn}
                </p>
                <p className="text-[12px] text-[#8a8a8a]">{v.stepsEn.length} steps</p>
                <div className="border border-[#261f8e1a] flex items-center p-[3px] rounded-[999px] self-start">
                  <button
                    type="button"
                    onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, lang: 'en' } }))}
                    className={`h-[24px] px-[10px] rounded-[999px] text-[12px] font-medium cursor-pointer ${
                      learn.lang === 'en' ? 'bg-[#261f8e14] text-[#261f8e]' : 'text-[#8a8989]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSettings(p => ({ ...p, learn: { ...p.learn, lang: 'hi' } }))}
                    className={`h-[24px] px-[10px] rounded-[999px] text-[12px] font-medium cursor-pointer ${
                      learn.lang === 'hi' ? 'bg-[#261f8e14] text-[#261f8e]' : 'text-[#8a8989]'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2 columns: Common questions + Contact us */}
      <div className="flex gap-[24px] items-start w-full">
        <div className="flex flex-col gap-[8px] w-[474px] shrink-0">
          <p className="font-medium text-[14px] text-[#646464]">Common questions</p>
          <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
            {FAQS.map((item, idx) => {
              const open = openIdx === idx
              return (
                <div key={item.q}>
                  {idx > 0 && <Divider />}
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? -1 : idx)}
                    className="flex flex-col gap-[8px] py-[14px] w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-[12px] w-full">
                      <span className="flex-1 font-medium text-[15px] text-black">{item.q}</span>
                      <img
                        alt=""
                        src={A.chevronDownFaq}
                        className={`size-[20px] shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                      />
                    </div>
                    {open && <p className="text-[13px] text-[#646464] leading-[19px]">{item.a}</p>}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-[20px] min-w-0">
          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-[14px] text-[#646464]">Contact us</p>
            <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col">
              <HubRow
                icon={A.whatsapp}
                title="WhatsApp us"
                sub="+91 73560 01171"
                onClick={() => onToast({ title: 'Opening WhatsApp support', detail: '+91 73560 01171' })}
              />
              <Divider />
              <HubRow
                icon={A.mail}
                title="Email us"
                sub="support@modulusseventeen.com"
                onClick={() => onToast({ title: 'Support email copied', detail: 'support@modulusseventeen.com' })}
              />
            </div>
          </div>
          <p className="text-[11px] text-[#8a8989] text-center">SELL v4.2.0 · Modulus Seventeen</p>
        </div>
      </div>
    </div>
  )
}

/* ---------------- shared building blocks ---------------- */
function SubHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string
  subtitle: string
  onBack: () => void
  action?: ReactNode
}) {
  return (
    <div className="flex items-center gap-[12px] w-full">
      <button
        type="button"
        onClick={onBack}
        aria-label={`Back from ${title}`}
        className="press bg-[#261f8e1a] hover:bg-[#261f8e26] flex items-center justify-center rounded-[21px] size-[42px] shrink-0 cursor-pointer"
      >
        <img alt="" src={A.back} className="size-[20px]" />
      </button>
      <div className="flex flex-1 flex-col gap-[2px] min-w-0">
        <h2 className="font-medium text-[20px] text-black leading-[normal]">{title}</h2>
        <p className="text-[12px] text-[#8b8b8b]">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[8px] w-full">
      <p className="font-medium text-[14px] text-[#646464]">{title}</p>
      <div className="bg-white border border-[#e4e4e4] rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
        {children}
      </div>
    </div>
  )
}

function HubRow({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: string
  title: string
  sub?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-[12px] py-[12px] w-full text-left hover:bg-[#fafafe] -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
    >
      <img alt="" src={icon} className="size-[24px] shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-[16px] text-black tracking-[-0.32px]">{title}</p>
        {sub && <p className="text-[12px] text-[#8a8989] truncate">{sub}</p>}
      </div>
      <img alt="" src={A.chevronRight} className="size-[20px] shrink-0" />
    </button>
  )
}

function ToggleRow({
  icon,
  title,
  sub,
  on,
  onChange,
}: {
  icon: string
  title: string
  sub?: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-[12px] py-[12px] w-full">
      <img alt="" src={icon} className="size-[24px] shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-[16px] text-black">{title}</p>
        {sub && <p className="text-[12px] text-[#8a8989]">{sub}</p>}
      </div>
      <Toggle on={on} onChange={onChange} />
    </div>
  )
}

function Divider() {
  return <div className="h-px w-full bg-[#e4e4e4]/80" />
}
