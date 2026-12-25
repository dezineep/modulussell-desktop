// 18 · Settings hub (3728:80033) and sub-views:
// 18a · Print & bill (3728:80507), 18b · Barcode labels (opens the Label design sheet), 18c · Order settings (3728:81561),
// 18f · Notification settings (5351:122623), 18g/18g2 · Printers (5351:127551, 5351:127963).
import { useState, type ReactNode } from 'react'
import { FrameBox, StagePortal, useNav } from '../../nav'
import { useActiveStore } from '../../data/activeStore'
import Button from '../../components/ui/Button'
import CloseButton from '../../components/ui/CloseButton'
import { TextField } from '../../components/ui/Field'
import Overlay from '../../components/ui/Overlay'
import PickListModal from '../../components/ui/PickListModal'
import Toggle from '../../components/ui/Toggle'
import { toggleInputMode, useInputMode } from '../../components/inputMode'
import { macKeys } from '../../components/platform'
import { LANGS, loadLang, setLang, useLang } from '../../i18n/i18n'
import LabelDesignView from './label/LabelDesignView'
import SubHeader from './SubHeader'
import { openHelp, patchSettings, setSettingsSubview, useSettingsState } from './settingsState'

const A = {
  chevronRight: '/figma/st-8d46db565dbc9104.svg',
  chevronRightSm: '/figma/st-496b21c9e55d2304.svg',
  chevronDown: '/figma/st-62c9bf63e46cd022.svg',
  infoBlue: '/figma/st-e1d6889c427f77cc.svg',
  infoGray: '/figma/st-ec5a8e9fd1ccc502.svg',
  printBill: '/figma/st-05590c5045cd28c2.svg',
  barcode: '/figma/st-41d66f96bc07cc77.svg',
  printers: '/figma/st-6d14b2fdda3efc73.svg',
  orderSettings: '/figma/st-cdad363dfb6d9510.svg',
  language: '/figma/st-a359085029beb60c.svg',
  shortcuts: '/figma/hg-keyboard.svg',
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
  mrpIcon: '/figma/st-41e7d72feb5409e8.svg',
  autoCut: '/figma/hg-scissor.svg',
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
}

export default function SettingsPrefsTab({
  onToast,
}: {
  onToast: (t: { title: string; detail?: string }) => void
}) {
  const { route, go } = useNav()
  const { subview, printers } = useSettingsState()
  const shortcutsShown = useInputMode() === 'keys'
  const lang = useLang()
  const [langOpen, setLangOpen] = useState(false)
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)

  if (subview === 'print-bill') return <PrintBillView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'printers') return <PrintersView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'order-settings') return <OrderSettingsView onBack={() => setSettingsSubview(null)} onToast={onToast} />
  if (subview === 'notifications') return <NotificationSettingsView onBack={() => setSettingsSubview(null)} onToast={onToast} />

  const defaultPrinter = printers.find(p => p.isDefault) ?? printers[0]
  const printerSub =
    printers.length === 0
      ? 'No printers added yet'
      : `${printers.length} saved · ${defaultPrinter?.name ?? 'Printer'} is default`

  return (
    <div className="flex flex-col gap-[24px] items-start w-full">
      {subview === 'barcode' && <LabelDesignView onBack={() => setSettingsSubview(null)} onToast={onToast} />}
      <div>
        <h2 className="font-medium text-heading-h2 text-ink leading-[normal]">Settings</h2>
        <p className="text-body-small text-placeholder">Billing, devices, notifications and help</p>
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
            title="Barcode labels"
            sub="Size, details and spacing on every label"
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
          <HubRow icon={A.language} title="Language" sub={lang.own} onClick={() => setLangOpen(true)} />
          <Divider />
          <ToggleRow
            icon={A.shortcuts}
            title="Show shortcuts"
            sub={macKeys(shortcutsShown ? 'Keyboard keys show on buttons · Ctrl / hides them' : 'Keys are hidden but still work · Ctrl / shows them')}
            on={shortcutsShown}
            onChange={toggleInputMode}
          />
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
            onClick={() => openHelp(route, go)}
          />
          <Divider />
          <HubRow icon={A.privacy} title="Privacy policy" onClick={() => setLegalModal('privacy')} />
          <Divider />
          <HubRow icon={A.legal} title="Terms of service" onClick={() => setLegalModal('terms')} />
        </Group>
      </div>

      {langOpen && (
        <PickListModal title="Language" subtitle="The whole app changes to it" items={LANGS} value={lang} onClose={() => setLangOpen(false)}
          onPoint={l => void loadLang(l).catch(() => {})} // ready before it is clicked
          onPick={l => l === lang ? setLangOpen(false) : setLang(l, () => setLangOpen(false)).then(
            () => onToast({ title: 'Language changed', detail: l.own }), () => onToast({ title: 'Language not changed', detail: 'Check your internet and try again' }))}
          row={l => (
            <span className="flex flex-1 flex-col">
              <span className="text-body-large font-medium text-ink">{l.own}</span>
              <span className="text-body-small text-muted">{l.name}</span>
            </span>
          )} />
      )}
      {legalModal && (
        <StagePortal>
          <Overlay onClick={() => setLegalModal(null)} />
          <FrameBox className="flex items-center justify-center">
            <div className="relative z-10 w-[540px] bg-surface rounded-[28px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-heading-h2 text-ink">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h3>
              <CloseButton onClick={() => setLegalModal(null)} />
            </div>
            <div className="bg-neutral-25 border border-default rounded-[15px] p-[16px] text-body-small-plus text-neutral-740 leading-[1.6] max-h-[300px] overflow-y-auto">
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
    <div className="flex flex-col gap-[24px] items-start w-full">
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
            <p className="font-medium text-body-medium text-secondary">Bill layout</p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPaperMenu(o => !o)}
                className="bg-surface border border-default hover:border-brand rounded-[14px] px-[16px] h-[44px] text-body-large flex items-center justify-between w-full cursor-pointer"
              >
                <span className="text-default">
                  {printBill.paperSize === '58 mm'
                    ? '58 mm · 2 in'
                    : printBill.paperSize === '80 mm'
                      ? '80 mm · 3 in'
                      : 'A4 sheet'}
                </span>
                <img alt="" src={A.chevronDown} className="size-[20px]" />
              </button>
              {paperMenu && (
                <div className="absolute left-0 right-0 top-[58px] z-20 bg-surface border border-default rounded-[16px] shadow-[0_12px_30px_--alpha(var(--color-black)/12%)] p-[6px]">
                  {(['58 mm', '80 mm', 'A4'] as const).map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        patchSettings(p => ({ ...p, printBill: { ...p.printBill, paperSize: sz } }))
                        setPaperMenu(false)
                      }}
                      className={`w-full text-left px-[12px] py-[10px] rounded-[10px] text-body-medium cursor-pointer ${
                        printBill.paperSize === sz ? 'bg-brand-tint text-brand font-medium' : 'hover:bg-neutral-30'
                      }`}
                    >
                      {sz === '58 mm' ? '58 mm · 2 in' : sz === '80 mm' ? '80 mm · 3 in' : 'A4 sheet'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px]">
              <button
                type="button"
                onClick={() => onToast({ title: 'Store logo active on bills', detail: store.name })}
                className="flex items-center gap-[12px] py-[10px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.storeLogo} className="size-[24px]" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-body-large text-ink">Store logo</p>
                  <p className="text-body-small text-muted">Printed at the top of the bill</p>
                </div>
                <span className="text-body-small-plus text-secondary">Added</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-body-medium text-secondary">Store details on bill</p>
            <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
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
            <p className="font-medium text-body-medium text-secondary">Item details</p>
            <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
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
          <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[14px] flex items-center gap-[16px] w-full">
            <div className="bg-neutral-25 border border-default rounded-[6px] px-[10px] py-[12px] w-[124px] flex flex-col items-center gap-[5px] shrink-0">
              <img alt="" src={A.receiptCircle} className="size-[18px]" />
              {printBill.showStoreName && (
                <p className="font-semibold text-[7px] text-ink uppercase tracking-[0.2px] text-center">
                  {store.name}
                </p>
              )}
              {printBill.showAddress && <div className="bg-slate-230 h-[3px] w-[80px] rounded-[1.5px]" />}
              {printBill.showPhone && <div className="bg-slate-230 h-[3px] w-[60px] rounded-[1.5px]" />}
              {printBill.showGstin && (
                <p className="text-[5.5px] text-secondary">GSTIN {docs.gstin.slice(0, 10)}…</p>
              )}
              <div className="flex flex-col gap-[4px] pt-[4px] w-full">
                {[60, 50, 66].map((w, idx) => (
                  <div key={idx} className="flex justify-between w-full">
                    <span className="bg-primary-360 h-[3px] rounded-[1.5px]" style={{ width: w }} />
                    <span className="bg-primary-360 h-[3px] rounded-[1.5px] w-[18px]" />
                  </div>
                ))}
              </div>
              {printBill.showUpiQr && <img alt="QR" src={A.receiptQr} className="size-[26px]" />}
              {printBill.showFooterNote && (
                <p className="text-[6px] text-secondary text-center truncate w-full">{printBill.footerNote}</p>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-[8px] items-start min-w-0">
              <p className="font-medium text-body-small text-secondary">Bill preview</p>
              <p className="font-medium text-body-large text-ink leading-[1.3]">
                Updates as you change the settings below
              </p>
              <button
                type="button"
                onClick={() =>
                  onToast({ title: 'Test bill printed', detail: `Sent ${printBill.paperSize} sample receipt to default printer` })
                }
                className="press bg-surface border border-brand rounded-[46px] px-[16px] py-[8px] font-medium text-body-medium text-brand cursor-pointer hover:bg-brand-subtle"
              >
                Print test bill
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-body-medium text-secondary">QR &amp; footer</p>
            <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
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
                <span className="flex-1 font-medium text-body-large text-ink">QR opens</span>
                <span className="text-body-small-plus text-secondary">{qrOpens}</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
              <Divider />
              <button
                type="button"
                onClick={() => onToast({ title: 'Terms & conditions', detail: 'No custom invoice T&C added' })}
                className="flex items-center gap-[12px] py-[14px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.termsIcon} className="size-[24px]" />
                <span className="flex-1 font-medium text-body-large text-ink">Terms &amp; conditions</span>
                <span className="text-body-small-plus text-secondary">Not added</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
              <Divider />
              <button
                type="button"
                onClick={() => { setFooterDraft(printBill.footerNote); setFooterModal(true) }}
                className="flex items-center gap-[12px] py-[14px] w-full text-left cursor-pointer"
              >
                <img alt="" src={A.editFooter} className="size-[24px]" />
                <span className="flex-1 font-medium text-body-large text-ink">Footer message</span>
                <span className="text-body-small-plus text-secondary truncate max-w-[140px]">{printBill.footerNote}</span>
                <img alt="" src={A.chevronRight} className="size-[20px]" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-[8px]">
            <p className="font-medium text-body-medium text-secondary">Printing</p>
            <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px]">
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
            <div className="relative z-10 w-[440px] bg-surface rounded-[24px] p-[24px] flex flex-col gap-[16px] shadow-[0_24px_60px_--alpha(var(--color-black)/20%)] pop-in">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-heading-h3 text-ink">Bill footer message</h3>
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

  const setAutoCut = (on: boolean) => {
    patchSettings(p => ({ ...p, printers: p.printers.map(x => (x.id === defPrinter.id ? { ...x, autoCut: on } : x)) }))
    onToast({ title: on ? 'Auto cut is on' : 'Auto cut is off', detail: defPrinter.name })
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
    <div className="flex flex-col gap-[24px] items-start w-full">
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
                className="text-body-small font-medium text-slate-500 hover:text-brand px-[10px] py-[6px] cursor-pointer"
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
                <p className="font-medium text-heading-h3 text-ink">No printers added yet</p>
                <p className="text-body-small-plus text-secondary text-center">
                  Add a printer connected to this computer to print bills and barcode stickers.
                </p>
              </div>

              <div className="flex flex-col gap-[8px]">
                <p className="font-medium text-body-medium text-secondary">Before you search</p>
                <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
                  {[
                    ['1', 'Switch on your printer', 'Load the paper roll too'],
                    ['2', 'Connect it to this computer', 'By USB cable or on the same Wi-Fi'],
                    ['3', 'Install its driver', 'So it shows in your computer’s printers'],
                  ].map(([n, t, s], idx) => (
                    <div key={n}>
                      {idx > 0 && <Divider />}
                      <div className="flex items-center gap-[12px] py-[12px]">
                        <div className="bg-brand-tint rounded-[14px] size-[28px] flex items-center justify-center font-semibold text-body-small-plus text-brand shrink-0">
                          {n}
                        </div>
                        <div>
                          <p className="font-medium text-body-medium-plus text-ink">{t}</p>
                          <p className="text-body-small text-muted">{s}</p>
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
                  <span className="font-medium text-body-medium text-secondary">Your printers</span>
                  <span className="text-body-small text-muted">{printers.length} saved</span>
                </div>
                <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
                  {printers.map((pr, i) => (
                    <div key={pr.id}>
                      {i > 0 && <Divider />}
                      <div className="flex items-center gap-[12px] py-[10px]">
                        <img alt="" src={A.printerTile} className="size-[36px] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-body-large text-ink truncate">{pr.name}</p>
                          <p className={`text-body-small ${pr.online ? 'text-success-640' : 'text-muted'}`}>
                            {pr.connection} · {pr.online ? 'Connected' : 'Not connected'}
                          </p>
                        </div>
                        {pr.isDefault ? (
                          <span className="bg-brand-tint text-brand font-medium text-body-small px-[12px] py-[6px] rounded-[20px]">
                            Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDefault(pr.id)}
                            className="font-medium text-body-small-plus text-brand hover:underline cursor-pointer"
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
                    <span className="flex-1 font-medium text-body-medium text-secondary">Found on this computer</span>
                    <img alt="" src={A.spinner} className="size-[14px] animate-spin" />
                    <span className="text-body-small text-brand">Searching…</span>
                  </div>
                  <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px]">
                    <div className="flex items-center gap-[12px] py-[10px]">
                      <img alt="" src={A.printerTile} className="size-[36px] shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-body-large text-ink">TVS RP 3160 Gold</p>
                        <p className="text-body-small text-muted">USB · Not added</p>
                      </div>
                      <button
                        type="button"
                        onClick={addDiscovered}
                        className="press bg-surface border border-brand rounded-[20px] px-[12px] py-[6px] font-medium text-body-small text-brand cursor-pointer hover:bg-brand-tint"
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
                <span className="font-medium text-body-medium text-secondary">Paper size</span>
                <span className="text-body-small text-muted">For {defPrinter.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setPaperSize(s => (s.startsWith('58') ? '80 mm · 3 inch' : '58 mm · 2 inch'))}
                className="bg-surface border border-default hover:border-brand rounded-[14px] px-[16px] h-[44px] text-body-large flex items-center justify-between w-full cursor-pointer"
              >
                <span className="text-default">{paperSize}</span>
                <img alt="" src={A.chevronDown} className="size-[20px]" />
              </button>
              <div className="rounded-[15px] border border-default bg-surface px-[16px]">
                <ToggleRow
                  icon={A.autoCut}
                  title="Auto cut"
                  sub="Cut the paper after every bill and label. Turn on only if your printer has a cutter."
                  on={!!defPrinter.autoCut}
                  onChange={setAutoCut}
                />
              </div>
            </div>
          )}

          <div className="bg-brand/5 flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
            <img alt="" src={A.infoBlue} className="size-[18px] shrink-0" />
            <p className="font-normal text-body-small text-brand leading-[1.4] tracking-[-0.3px]">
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
    <div className="flex flex-col gap-[24px] items-start w-full">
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
          <p className="font-medium text-body-medium text-secondary">While billing</p>
          <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col">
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

        <div className="bg-brand/5 flex items-center gap-[8px] px-[12px] py-[10px] rounded-[15px] w-full">
          <img alt="" src={A.infoBlue} className="size-[18px] shrink-0" />
          <p className="text-body-small text-brand leading-[1.4] tracking-[-0.3px]">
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
    <div className="flex flex-col gap-[24px] items-start w-full">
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
                <p className="font-medium text-body-large text-ink">Login on a new device</p>
                <p className="text-body-small text-muted">A team member signs in on a new phone or computer</p>
                <div className="flex items-center gap-[4px] mt-[2px]">
                  <img alt="" src={A.nLocked} className="size-[12px]" />
                  <span className="font-medium text-caption-plus text-muted">Always on · for your security</span>
                </div>
              </div>
              <div
                title="Always on for your security"
                className="bg-brand opacity-75 h-[24px] w-[44px] rounded-[999px] relative shrink-0 cursor-not-allowed"
              >
                <span className="left-[22px] absolute top-[2px] size-[20px] rounded-[10px] bg-surface shadow-[0_1px_2px_--alpha(var(--color-black)/12%)]" />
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
                <p className="font-medium text-body-large text-ink">Order alert sound</p>
                <p className="text-body-small text-muted">{notifications.orderAlertSound}</p>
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
                <p className="font-medium text-body-large text-ink">Quiet hours</p>
                <p className="text-body-small text-muted">
                  {notifications.quietHours ? '11 PM – 7 AM · Active' : '11 PM – 7 AM'}
                </p>
              </div>
              <img alt="" src={A.chevronRightSm} className="size-[18px]" />
            </button>
          </Group>

          <div className="flex items-center gap-[6px]">
            <img alt="" src={A.infoGray} className="size-[14px]" />
            <span className="text-body-small text-muted">Settings apply to this store in this browser.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- shared building blocks ---------------- */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[8px] w-full">
      <p className="font-medium text-body-medium text-secondary">{title}</p>
      <div className="bg-surface border border-default rounded-[15px] px-[16px] py-[4px] flex flex-col w-full">
        {children}
      </div>
    </div>
  )
}

export function HubRow({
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
      className="flex items-center gap-[12px] py-[12px] w-full text-left hover:bg-neutral-30 -mx-[6px] px-[6px] rounded-[10px] transition-colors cursor-pointer"
    >
      <img alt="" src={icon} className="size-[24px] shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-body-large text-ink tracking-[-0.32px]">{title}</p>
        {sub && <p className="text-body-small text-muted truncate">{sub}</p>}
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
        <p className="font-medium text-body-large text-ink">{title}</p>
        {sub && <p className="text-body-small text-muted">{sub}</p>}
      </div>
      <Toggle on={on} onChange={onChange} />
    </div>
  )
}

function Divider() {
  return <div className="h-px w-full bg-neutral-200/80" />
}
