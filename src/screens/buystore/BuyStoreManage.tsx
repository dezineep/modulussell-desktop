// 10 · BUY Store · Manage (Figma 3159:30148): store profile header, live switch as the first Store settings row,
// Store settings card (accepting orders, products link, store colour, preview), Razorpay status card,
// BUY Store QR card (download / share), and Store helpline inline editor.
import { STORE_LOGO } from '../../data/buy'
import { useBuyOffers } from './buyShop'
import PhoneSelect from '../../components/PhoneSelect'
import { lazy, Suspense, useEffect, useState } from 'react'
import { storePreviewOpen } from './openPreview'
import { Stage, useNav } from '../../nav'
import TopBar from '../../components/TopBar'
import Toast from '../../components/ui/Toast'
import Toggle, { BuyToggle } from '../../components/ui/Toggle'
import { useDeliveryZones } from '../delivery/data'
import { openSettingsAt, useSettingsState } from '../settings/settingsState'
import { setAcceptingOrders, setStoreLive, shareStore, updateBuyStoreProfile, useBuyStoreState } from './buystoreState'
import BuyImg from '../../components/ui/BuyImg'
import { useStoreColour } from '../../data/storeColour'
import StoreQr, { saveStoreQr } from './StoreQr'
import { colourName } from '../../data/storeTheme'
import { products } from '../products/store'
import type { BuyOrder } from '../orders/buyOrders'

const CreateStore = lazy(() => import('./CreateStore'))
const StoreColourView = lazy(() => import('./StoreColourView'))
const StorePreviewView = lazy(() => import('./StorePreviewView'))

const imgEdit = '/figma/872a8ae1-d88f-44b3-ab65-33e13ea7bd51.svg'
const imgShare = '/figma/1ff82ba6-b017-474b-a526-12196ab8ade9.svg'
const imgCart = '/figma/7dea7097-f508-4a21-b652-39c7f7653478.svg'
const imgDashed = '/figma/e12a7361-26b7-4ad2-b514-2d640c9b9d52.svg'
const imgProducts = '/figma/0e6489a1-b48b-4835-886d-3fcd7f5be4e5.svg'
const imgChevron = '/figma/3b101cb3-97e8-4416-934c-404b004fd871.svg'
const imgPalette = '/figma/fe1200f0-13a0-422e-9b06-c7dc8271d6b2.svg'
const imgPreview = '/figma/1c4343f4-fd51-4125-bf0c-79201182fbc7.svg'
const imgCreditCard = '/figma/bbc1a4c2-6730-48b0-a4cd-019c0b35598b.svg'
const imgStatusCheck = '/figma/3d4e483b-06b9-4a93-b0a3-1d601de0559f.svg'
const imgPaymentsUser = '/figma/7d3a8aba-971f-46d5-9bf4-8703669658fd.svg'
const imgArrowRightRound = '/figma/ec51391c-ea12-4524-83df-e669d39c819d.svg'
const imgRazorpay = '/figma/d8b00de8-ec40-4787-80f7-4b02026d4253.svg'
const imgDownload = '/figma/eb9c69f5-d98a-47c1-8122-2dfa9cf6057a.svg'
const imgShareRed = '/figma/dca9bd74-103c-4d39-83b7-d400ceb00773.svg'
const imgCall = '/figma/143df476-6fae-4532-8291-4a60bbdb1679.svg'

function DashedDivider() {
  return (
    <div className="relative h-0 w-full shrink-0">
      <div className="absolute inset-[-1px_0_0_0]">
        <img alt="" className="block max-w-none size-full" src={imgDashed} />
      </div>
    </div>
  )
}

export default function BuyStoreManage() {
  const { go } = useNav()
  const { profile, acceptingOrders, live } = useBuyStoreState(), { razorpay } = useSettingsState().storeDetails
  const colour = useStoreColour()
  const onBuy = products.use().filter(p => p.featuredOnBuy).length
  const deliveryZones = useDeliveryZones()
  const freeFrom = useBuyOffers().find(o => o.kind === 'del')?.min
  const freeDelivery = freeFrom === undefined ? '' : freeFrom ? ` · Free delivery over ₹${freeFrom.toLocaleString('en-IN')}` : ' · Free delivery on every order'
  /** full pages opened from Store settings; Colour goes back to the preview when it was opened there */
  const [pages, setPages] = useState<('colour' | 'preview')[]>(() => (storePreviewOpen.peek() ? ['preview'] : []))
  useEffect(() => storePreviewOpen.clear(), [])
  const page = pages[pages.length - 1]
  const back = () => setPages(p => p.slice(0, -1))
  const [toast, setToast] = useState<{ title: string; detail?: string } | null>(null)
  const [editing, setEditing] = useState(false)

  const orderCame = (o: BuyOrder) => setToast({ title: `New order · ₹${o.bill.total.toLocaleString('en-IN')}`, detail: `${o.user.name} · see it in Orders` })

  // Share Store / Share QR: the system share sheet (Windows, macOS, phone); copies the link where there is none
  const share = async (what: string) => {
    if (await shareStore() === 'copied') setToast({ title: `${what} link copied`, detail: `https://${profile.link}` })
  }

  const copyText = (value: string, title: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined)
    setToast({ title, detail: value })
  }

  const downloadQr = () => {
    saveStoreQr(profile.name)
    setToast({ title: 'BUY Store QR downloaded', detail: profile.link })
  }

  return (
    <Stage height={1032}>
      <main className="absolute left-[var(--content-left,298px)] transition-[left] duration-300 ease-[cubic-bezier(.3,.7,.2,1)] right-[16px] top-[16px] bottom-[16px] flex flex-col gap-[16px] pt-[16px] pb-[24px]">
        <TopBar title="BUY Store" subtitle="Your online store settings, payments and QR" />

        {page ? (
          <div key={page} className="fade-in min-h-0 w-full flex-1">
            <Suspense fallback={null}>
              {page === 'colour'
                ? <StoreColourView onBack={back} onOrder={orderCame} onSaved={name => setToast({ title: 'Store colour saved', detail: `Your BUY store now uses ${name === 'Your own colour' ? 'your own colour' : name}` })} />
                : <StorePreviewView onBack={back} onOrder={orderCame} onColour={() => setPages(['preview', 'colour'])} onShare={() => share('Store')} />}
            </Suspense>
          </div>
        ) : (
        <div className="fade-in flex flex-1 min-h-0 flex-col gap-[20px] overflow-y-auto slim-scrollbar edge-bar w-full">
          <div className="flex w-full shrink-0 items-center gap-[40px] overflow-clip rounded-[15px] bg-surface">
            <div className="flex items-center gap-[8px]">
              <div className="relative size-[72px] shrink-0 rounded-[500px] border border-solid border-buy overflow-clip">
                <img
                  alt={profile.name}
                  className="block size-full object-cover"
                  src={profile.logo ?? STORE_LOGO}
                />
              </div>
              <div className="flex shrink-0 flex-col items-start gap-[8px]">
                <p className="font-medium leading-[1.2] text-heading-h1-plus text-buy tracking-[-0.75px] whitespace-nowrap">
                  {profile.name}
                </p>
                <button
                  type="button"
                  onClick={() => copyText(`https://${profile.link}`, 'Store link copied')}
                  className="press flex items-center gap-[8px] overflow-clip rounded-[25px] border border-solid border-strong px-[16px] py-[8px] transition-colors hover:border-neutral-300 hover:bg-neutral-25"
                >
                  <span className="font-normal leading-[1.1] text-neutral-710 text-body-small tracking-[-0.3px] whitespace-nowrap">
                    {profile.link}
                  </span>
                </button>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-[8px]">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="press flex shrink-0 items-center gap-[4px] rounded-[46px] border border-solid border-brand px-[16px] py-[8px] transition-colors hover:bg-brand/5"
              >
                <img alt="" className="block size-[18px] shrink-0" src={imgEdit} />
                <span className="font-medium leading-[1.1] text-brand text-body-medium tracking-[-0.14px] whitespace-nowrap">
                  Edit Details
                </span>
              </button>
              <button
                type="button"
                onClick={() => share('Store')}
                className="press flex shrink-0 items-center gap-[4px] rounded-[46px] border border-solid border-brand px-[16px] py-[8px] transition-colors hover:bg-brand/5"
              >
                <img alt="" className="block size-[18px] shrink-0" src={imgShare} />
                <span className="font-medium leading-[1.1] text-brand text-body-medium tracking-[-0.14px] whitespace-nowrap">
                  Share Store
                </span>
              </button>
            </div>
          </div>

          <div className="flex w-full shrink-0 items-start gap-[24px]">
            <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[20px]">
              <div className="flex w-full shrink-0 flex-col items-start gap-[8px] rounded-[15px] border border-solid border-neutral-300 bg-surface px-[20px] pt-[20px] pb-[8px] drop-shadow-[1px_3px_0px_var(--color-neutral-300)]">
                <div className="flex w-full shrink-0 flex-col items-start gap-[2px] overflow-clip pb-[8px] leading-[normal] whitespace-nowrap">
                  <p className="font-medium text-body-large text-ink">Store settings</p>
                  <p className="font-normal text-placeholder text-body-small">What customers see and can do on your BUY store</p>
                </div>

                <div className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px]">
                  <BuyImg className="block size-[24px] shrink-0" src="/figma/3e808b47-b74f-4df9-b976-34e0782babd7.svg" />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-710 text-body-large tracking-[-0.48px]">{live ? 'BUY Store is live' : 'BUY Store is paused'}</p>
                    <p className="font-normal text-muted text-body-small tracking-[-0.36px]">{live ? 'Customers can visit your BUY website' : 'Your store link is offline for now'}</p>
                  </div>
                  <BuyToggle
                    on={live}
                    label="BUY Store is live"
                    onChange={next => {
                      setStoreLive(next)
                      setToast({
                        title: next ? 'BUY Store is now Live' : 'BUY Store paused',
                        detail: next ? 'Customers can visit your store link' : 'Your store link is temporarily offline',
                      })
                    }}
                  />
                </div>

                <DashedDivider />

                <div className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px]">
                  <img alt="" className="block size-[24px] shrink-0" src={imgCart} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-710 text-body-large tracking-[-0.48px]">Accepting Online Orders</p>
                    <p className="font-normal text-muted text-body-small tracking-[-0.36px]">Customers can place online orders</p>
                  </div>
                  <Toggle
                    on={acceptingOrders}
                    onChange={v => {
                      setAcceptingOrders(v)
                      setToast({
                        title: v ? 'Accepting online orders' : 'Online orders paused',
                        detail: v ? 'Customers can place orders on your BUY website' : 'Customers can browse your store only',
                      })
                    }}
                  />
                </div>

                <DashedDivider />

                <button
                  type="button"
                  onClick={() => go('delivery')}
                  className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px] text-left transition-colors hover:bg-neutral-25 cursor-pointer"
                >
                  <img alt="" className="block size-[24px] shrink-0" src="/figma/buy-delivery-icon.svg" />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-710 text-body-large tracking-[-0.48px]">Delivery</p>
                    <p className="font-normal text-muted text-caption tracking-[-0.3px]">
                      {deliveryZones.length === 0
                        ? `No zones added yet${freeDelivery}`
                        : `${deliveryZones.length} ${deliveryZones.length === 1 ? 'zone' : 'zones'}${freeDelivery} · Delivers in 1 day`}
                    </p>
                  </div>
                  <img alt="" className="block size-[24px] shrink-0" src={imgChevron} />
                </button>

                <DashedDivider />

                <button
                  type="button"
                  onClick={() => go('products')}
                  className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px] text-left transition-colors hover:bg-neutral-25"
                >
                  <img alt="" className="block size-[24px] shrink-0" src={imgProducts} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-710 text-body-large tracking-[-0.48px]">Products in BUY Website</p>
                    <p className="font-normal text-muted text-caption tracking-[-0.3px]">{onBuy} {onBuy === 1 ? 'product' : 'products'} you have added for BUY</p>
                  </div>
                  <img alt="" className="block size-[24px] shrink-0" src={imgChevron} />
                </button>

                <DashedDivider />

                <button
                  type="button"
                  onClick={() => setPages(['colour'])}
                  className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px] text-left transition-colors hover:bg-neutral-25"
                >
                  <img alt="" className="block size-[24px] shrink-0" src={imgPalette} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-650 text-body-large tracking-[-0.48px]">Store colour</p>
                    <p className="font-normal text-muted text-caption tracking-[-0.3px]">
                      {colourName(colour)} · Buttons, icons and price tags
                    </p>
                  </div>
                  <span className="size-[20px] shrink-0 rounded-full" style={{ background: colour }} />
                  <img alt="" className="block size-[24px] shrink-0" src={imgChevron} />
                </button>

                <DashedDivider />

                <button
                  type="button"
                  onClick={() => setPages(['preview'])}
                  className="flex w-full shrink-0 items-center gap-[8px] rounded-[15px] py-[8px] text-left transition-colors hover:bg-neutral-25"
                >
                  <img alt="" className="block size-[24px] shrink-0" src={imgPreview} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px] leading-[1.2]">
                    <p className="font-medium text-neutral-650 text-body-large tracking-[-0.48px]">Preview your store</p>
                    <p className="font-normal text-muted text-caption tracking-[-0.3px]">See your store the way customers do</p>
                  </div>
                  <img alt="" className="block size-[24px] shrink-0" src={imgChevron} />
                </button>
              </div>

              <div className="flex w-full shrink-0 flex-col items-start gap-[10px] overflow-clip rounded-[15px] border border-solid border-primary-250 bg-surface p-[14px] shadow-[1px_3px_0px_0px_var(--color-primary-250)]">
                <div className="flex w-full shrink-0 items-start gap-[8px]">
                  <img alt="" className="block size-[22px] shrink-0" src={imgCreditCard} />
                  <div className="flex min-w-px flex-[1_0_0] flex-col items-start gap-[4px]">
                    <p className="w-full font-medium leading-[1.2] text-body-large text-ink tracking-[-0.32px]">
                      {razorpay ? 'Online payments are on' : 'Online payments are off'}
                    </p>
                    <p className="w-full font-normal leading-[1.45] text-neutral-650 text-body-small tracking-[-0.24px]">
                      {razorpay ? `Customers can pay with UPI, cards and net banking on your BUY store. Money settles to your bank through Razorpay. Connected on ${razorpay}.` : 'Connect Razorpay to take UPI, cards and net banking on your BUY store. Until then, customers pay on delivery.'}
                    </p>
                  </div>
                  {razorpay && <div className="flex shrink-0 items-center gap-[4px] rounded-[46px] bg-success-420/10 px-[8px] py-[4px]">
                    <img alt="" className="block size-[14px] shrink-0" src={imgStatusCheck} />
                    <span className="font-medium leading-[1.1] text-success-420 text-body-small tracking-[-0.12px] whitespace-nowrap">
                      Connected
                    </span>
                  </div>}
                </div>
                <button
                  type="button"
                  onClick={() => { openSettingsAt('payments'); go('settings') }}
                  className="press flex w-full shrink-0 items-center gap-[8px] overflow-clip rounded-[12px] bg-brand/5 px-[12px] py-[10px] text-left transition-colors hover:bg-brand/9"
                >
                  <div className="relative size-[18px] shrink-0 overflow-clip">
                    <img alt="" className="absolute inset-[14.58%_16.67%_4.17%_16.67%] block max-w-none" src={imgPaymentsUser} />
                  </div>
                  <span className="min-w-px flex-[1_0_0] font-medium leading-[1.2] text-brand text-body-small-plus tracking-[-0.26px]">
                    {razorpay ? 'Manage in Settings → Payments' : 'Connect in Settings → Payments'}
                  </span>
                  <img alt="" className="block size-[18px] shrink-0" src={imgArrowRightRound} />
                </button>
                <img alt="Razorpay" className="block h-[14.008px] w-[65.917px] shrink-0" src={imgRazorpay} />
              </div>
            </div>

            <div className="flex w-[380px] shrink-0 flex-col items-start gap-[8px]">
              <div className="flex w-full shrink-0 flex-col items-center overflow-clip rounded-[15px] bg-surface p-[20px]">
                <div className="flex w-full shrink-0 flex-col items-center gap-[8px]">
                  <div className="flex w-[237px] shrink-0 flex-col items-center gap-[4px] text-center leading-[1.2]">
                    <p className="w-full font-medium text-heading-h2 text-ink tracking-[-0.6px]">Your BUY Store QR</p>
                    <p className="w-full font-normal text-neutral-350 text-body-small tracking-[-0.36px]">
                      Scanning that QR will open your BUY website
                    </p>
                  </div>
                  <StoreQr link={profile.link} size={176} />
                  <div className="flex w-[275px] shrink-0 items-start justify-center gap-[8px]">
                    <button
                      type="button"
                      onClick={downloadQr}
                      className="press flex shrink-0 items-center gap-[4px] rounded-[46px] border border-solid border-buy px-[16px] py-[8px] transition-colors hover:bg-buy/6"
                    >
                      <BuyImg className="block size-[18px] shrink-0" src={imgDownload} />
                      <span className="font-medium leading-[1.1] text-buy text-body-medium tracking-[-0.14px] whitespace-nowrap">
                        Download QR
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => share('QR')}
                      className="press flex h-[36px] min-w-px flex-[1_0_0] items-center justify-center gap-[4px] rounded-[46px] border border-solid border-buy px-[16px] py-[8px] transition-colors hover:bg-buy/6"
                    >
                      <BuyImg className="block size-[18px] shrink-0" src={imgShareRed} />
                      <span className="font-medium leading-[1.1] text-buy text-body-medium tracking-[-0.14px] whitespace-nowrap">
                        Share QR
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex w-full shrink-0 flex-col items-start gap-[14px] rounded-[15px]">
                <div className="flex w-full shrink-0 flex-col items-start gap-[2px] overflow-clip leading-[normal] whitespace-nowrap">
                  <p className="font-medium text-body-large text-ink">Store helpline</p>
                  <p className="font-normal text-placeholder text-body-small">Customers call this number from your BUY store</p>
                </div>
                <PhoneSelect label="Store helpline" icon={imgCall} value={profile.phone}
                  onChange={phone => { updateBuyStoreProfile({ phone }); setToast({ title: 'Store helpline updated', detail: phone }) }} />
              </div>
            </div>
          </div>
        </div>
        )}
      </main>
      {editing && (
        <Suspense fallback={null}>
          <CreateStore initial={profile} onClose={() => setEditing(false)}
            onSubmit={data => { updateBuyStoreProfile(data); setToast({ title: 'Store details saved', detail: data.name }) }} />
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
