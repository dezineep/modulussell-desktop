// Home · What needs you first (Figma 01l, other cases 01m, no orders yet 01j + 01k): orders to confirm, out of stock, late payments.
// The stock on its way from vendors takes the place of late payments (a shop that sells nothing on credit) or of orders (no BUY store;
// with nothing on its way, the invite to set one up).
// A tile with nothing to do goes grey and loses its link; when all three are done, one calm line takes their place.
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { inr, useNeedsYou } from './data'
import { shareStore } from '../buystore/buystoreState'
import { openVendorNext } from '../vendors/vendorsState'
import { StagePortal, useNav } from '../../nav'
import Toast from '../../components/ui/Toast'
import { openProductsFilter } from '../products/openFilter'
import { ordersOpen } from '../orders/openFilter'
import { customersOpen } from '../customers/openFilter'
import { reminderSent } from '../customers/parts'

const BulkActions = lazy(() => import('../customers/BulkActions'))

const imgBackFlaps = "/figma/402ad769-2db0-4352-a8dd-a9d64c0effa4.svg";
const imgBoxInterior = "/figma/54cabc4d-5cba-4b15-bac6-043492c2ade7.svg";
const imgBoxBody = "/figma/83de47b6-6734-4511-a6ac-a90f9c54b5b1.svg";
const imgFrontFlaps = "/figma/5df0a4f4-aa65-4969-9d15-4cb5e3dd4120.svg";
const imgDownArrow = "/figma/4acfec5c-2c00-45ba-8d28-da90787a1885.svg";
const imgWalletBack = "/figma/93ac086f-cc94-45a3-9901-327178a84132.svg";
const imgBanknote = "/figma/35ad2d3a-6a39-4e45-8bf9-dc5734bfd0dd.svg";
const imgWalletFront = "/figma/6e13eb95-70ad-419c-b7b9-a7cca7548b54.svg";
const imgWalletClasp = "/figma/eef1f299-49bb-4b3f-8017-517b72955c41.svg";
const imgReceipt = "/figma/ce864c01-be73-4052-9aa5-f9b9ab45b050.svg";
const imgShoppingBag = "/figma/550e47ab-a7bb-4fe6-b5d7-25fdfaaa2d45.svg";
const imgRupeeCoin = "/figma/faf8f7ad-29b9-4152-9daa-984a4ebe1c6c.svg";
const imgChevron = "/figma/330780e7-ca74-44e1-9401-3a61e95918b3.svg";
const imgChevronNavy = "/figma/6bdbee54-4242-462e-bf7a-0348cfc5234e.svg";

/** A layer of an illustrative icon: outer box positioned with inset %, inner img bleeds by `bleed` %. */
function L({ box, bleed, src }: { box: string; bleed?: string; src: string }) {
  return (
    <div className="absolute" style={{ inset: box }}>
      {bleed ? (
        <div className="absolute" style={{ inset: bleed }}><img alt="" className="block max-w-none size-full" src={src} /></div>
      ) : (
        <img alt="" className="absolute block inset-0 max-w-none size-full" src={src} />
      )}
    </div>
  )
}
const Illus = ({ children }: { children: ReactNode }) => (
  <div className="relative size-[40px] shrink-0"><div className="absolute inset-0 overflow-clip">{children}</div></div>
)

const IllusNewOrderBag = () => (
  <Illus>
    <L box="10.94% 32.81% 20.31% 20.31%" bleed="-2.27% -3.33%" src={imgReceipt} />
    <L box="37.5% 15.55% 10.94% 46.01%" bleed="-3.03% -4.06%" src={imgShoppingBag} />
    <L box="64.06% 51.56% 10.94% 23.44%" bleed="-6.25%" src={imgRupeeCoin} />
  </Illus>
)
const IllusWalletCash = () => (
  <Illus>
    <L box="24.92% 17.19% 26.56% 14.06%" bleed="-3.22% -2.27%" src={imgWalletBack} />
    <L box="14.06% 25% 56.25% 37.5%" bleed="-5.26% -4.17%" src={imgBanknote} />
    <L box="40.63% 14.06% 14.06% 14.06%" bleed="-3.45% -2.17%" src={imgWalletFront} />
    <L box="54.69% 14.06% 28.13% 63.28%" bleed="-9.09% -6.9%" src={imgWalletClasp} />
  </Illus>
)
const IllusLowStockShelf = () => (
  <Illus>
    <L box="21.88% 9.38% 54.69% 9.38%" bleed="-6.67% -1.92%" src={imgBackFlaps} />
    <L box="32.81% 18.75% 42.19% 18.75%" bleed="-6.25% -2.5%" src={imgBoxInterior} />
    <L box="45.31% 18.75% 11.72% 18.75%" bleed="-3.64% -2.5%" src={imgBoxBody} />
    <L box="45.31% 9.38% 29.69% 9.38%" bleed="-6.25% -1.92%" src={imgFrontFlaps} />
    <L box="10.94% 39.06% 57.81% 39.06%" bleed="-5% -7.14%" src={imgDownArrow} />
  </Illus>
)

const IllusVan = () => <Illus><img alt="" className="block size-full object-contain" src="/figma/ven-empty-van.svg" /></Illus>

/** Navy link text + chevron, for a tile or a button */
export const Go = ({ children }: { children: ReactNode }) => (
  <span className="flex shrink-0 items-center whitespace-nowrap text-body-medium font-medium leading-[1.2] text-brand">{children}<img alt="" className="block size-[18px]" src={imgChevronNavy} /></span>
)

/** `todo`: the link when something waits; without it the tile is quiet. No `value`: a line of text says it better than a 0 */
function Tile({ icon, label, value, note, todo, onClick }: { icon: ReactNode; label: string; value?: string; note: string; todo?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="bg-surface border border-default flex flex-[1_0_0] gap-[16px] items-center min-w-px p-[16px] rounded-[16px] text-left hover:border-neutral-300">
      {icon}
      <span className="flex flex-1 flex-col gap-[4px] min-w-px">
        <span className="font-medium leading-[1.2] text-neutral-710 text-body-medium">{label}</span>
        <span className="flex gap-[8px] items-baseline whitespace-nowrap tall:flex-col tall:gap-[4px]">
          {value && <span className={`font-semibold leading-[1.2] text-heading-h1 ${todo ? 'text-primary' : 'text-tertiary'}`}>{value}</span>}
          <span className="leading-[1.2] max-w-full text-tertiary text-body-small truncate">{note}</span>
        </span>
      </span>
      {todo ? <Go><span className="tall:hidden">{todo}</span></Go> : <img alt="" className="block shrink-0 size-[18px]" src={imgChevron} />}
    </button>
  )
}

/** `guided`: the start guide above already asks for products, the BUY store and the first order, so only late payments are shown */
export default function NeedsYou({ guided }: { guided?: boolean }) {
  const { go } = useNav()
  const n = useNeedsYou()
  const [reminding, setReminding] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const orders = () => { if (n.toConfirm) ordersOpen.ask('Pending'); go('orders') }
  const stock = () => { if (n.out || n.low) openProductsFilter(n.out ? 'out' : 'low'); go('products') }
  const dues = () => { if (n.late.length) return setReminding(true); if (n.dueLater) customersOpen.ask('With dues'); go('customers') }
  const share = async () => { if (await shareStore() === 'copied') setToast('Store link copied') }
  const receive = () => { if (n.coming.length) openVendorNext(n.coming[0].vendorId); go('vendors') }
  const came = n.cameYesterday ? `${n.cameYesterday} came yesterday` : ''
  const stockTile = (
    <Tile icon={<IllusVan />} label="Stock to receive" value={n.coming.length ? String(n.coming.length) : 'None'}
      note={n.coming.length === 1 ? `from ${n.coming[0].vendorName}` : n.coming.length ? 'purchase orders on the way' : 'No purchase orders waiting'}
      todo={n.coming.length ? 'Receive' : undefined} onClick={receive} />
  )
  const allDone = n.buy === 'live' && n.newOrders > 0 && !n.toConfirm && !n.out && !(n.credit ? n.late : n.coming).length
  if (guided && !n.late.length) return null
  return (
    <div className="flex gap-[8px] w-full">
      {allDone ? (
        <Tile icon={<IllusNewOrderBag />} label="Nothing needs you right now" value="All done" note={n.credit ? 'Every order is confirmed, nothing is out of stock, no payment is late' : 'Every order is confirmed and nothing is out of stock'}
          todo={`See ${n.newOrders} new ${n.newOrders === 1 ? 'order' : 'orders'}`} onClick={orders} />
      ) : <>
        {guided ? null : n.buy === 'none' ? n.credit && n.coming.length ? stockTile : <Tile icon={<IllusNewOrderBag />} label="Get orders online" note="Set up your BUY store" todo="Set up" onClick={() => go('buystore')} />
          : n.buy === 'paused' ? <Tile icon={<IllusNewOrderBag />} label="Your BUY store is paused" note="Open it to get orders" todo="Open store" onClick={() => go('buystore')} />
          : n.toConfirm ? <Tile icon={<IllusNewOrderBag />} label="Orders to confirm" value={String(n.toConfirm)} note={n.toConfirm === n.newOrders ? 'new today' : n.toConfirm < n.newOrders ? `of ${n.newOrders} new today` : came} todo="Confirm" onClick={orders} />
          : n.newOrders ? <Tile icon={<IllusNewOrderBag />} label="Orders to confirm" value="None" note={`${n.newOrders} new today`} onClick={orders} />
          : n.onTheWay ? <Tile icon={<IllusNewOrderBag />} label="No new orders yet today" note={`${n.onTheWay} out for delivery${came && ` · ${came}`}`} onClick={orders} />
          : <Tile icon={<IllusNewOrderBag />} label="No new orders yet today" note={came || 'Send your store link to customers'} todo="Share store" onClick={share} />}
        {guided ? null : !n.products ? <Tile icon={<IllusLowStockShelf />} label="Add your products" note="Then bill them in one tap" todo="Add" onClick={() => go('products', { add: true })} />
          : <Tile icon={<IllusLowStockShelf />} label="Out of stock" value={n.out ? String(n.out) : 'None'} note={n.low ? `${n.low} ${n.out ? 'more ' : ''}running low` : 'Nothing running low'}
          todo={n.out ? 'Restock' : undefined} onClick={stock} />}
        {n.credit ? <Tile icon={<IllusWalletCash />} label="Late payments" value={n.late.length ? inr(n.lateAmount) : 'None'}
          note={n.late.length ? `${n.late.length} ${n.late.length === 1 ? 'customer' : 'customers'}` : n.dueLater ? `${inr(n.dueLater)} due later` : 'Nobody owes you'}
          todo={n.late.length ? 'Remind' : undefined} onClick={dues} />
          : n.vendors > 0 && stockTile}
      </>}
      {reminding && <Suspense fallback={null}>
        <BulkActions kind="remind" customers={n.late} onClose={() => setReminding(false)} onRemind={l => setToast(reminderSent(l))} onPay={() => {}} onDelete={() => {}} />
      </Suspense>}
      {toast && <StagePortal><Toast title={toast} onClose={() => setToast(null)} /></StagePortal>}
    </div>
  )
}
