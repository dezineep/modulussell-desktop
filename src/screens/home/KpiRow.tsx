// Home · KPI row (Figma 3168:32030) — four 137px cards, gap 8.
import type { ReactNode } from 'react'
import { KPIS, TOP_PRODUCTS, inr } from './data'
import { useNav } from '../../nav'
import { openProductsFilter } from '../products/openFilter'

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
const imgHandles = "/figma/df18bf5c-ba40-4d2d-b9cf-32bf04a9303e.svg";
const imgStem = "/figma/60530ba0-131e-4dd1-942a-7f262d7a0d53.svg";
const imgCup = "/figma/03427b9c-579a-4076-bf07-fef273f21d99.svg";
const imgStar = "/figma/3cc2b9de-a4c1-40ae-be5c-c4d05740db83.svg";
const imgBase = "/figma/13d7d41d-4744-4e7a-9722-4d0d0e387d25.svg";
const imgChevron = "/figma/330780e7-ca74-44e1-9401-3a61e95918b3.svg";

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
  <div className="relative shrink-0 size-[40px]"><div className="absolute inset-0 overflow-clip">{children}</div></div>
)

const IllusTrophy = () => (
  <Illus>
    <L box="21.88% 10.94% 45.31% 10.94%" bleed="-4.76% -2%" src={imgHandles} />
    <L box="57.81% 35.94% 21.88% 35.94%" bleed="-7.69% -5.56%" src={imgStem} />
    <L box="14.06% 25% 37.5% 25%" bleed="-3.23% -3.13%" src={imgCup} />
    <L box="26.56% 38.75% 52.03% 38.75%" src={imgStar} />
    <L box="76.56% 26.56% 9.38% 26.56%" bleed="-11.11% -3.33%" src={imgBase} />
  </Illus>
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

function Card({ icon, label, labelColor = '#261f8e', children, onClick }: { icon: ReactNode; label: string; labelColor?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div onClick={onClick} className="bg-white border border-[#e4e4e4] border-solid flex flex-[1_0_0] h-[137px] items-start justify-between min-w-px overflow-clip p-[20px] rounded-[15px] cursor-pointer hover:border-[#d1d1d1]">
      <div className="flex flex-col gap-[5px] items-start shrink-0">
        {icon}
        <div className="flex flex-col gap-[4px] items-start shrink-0 whitespace-nowrap">
          <p className="font-medium leading-[1.2] text-[12px] tracking-[-0.3px]" style={{ color: labelColor }}>{label}</p>
          {children}
        </div>
      </div>
      <img alt="" className="block shrink-0 size-[18px]" src={imgChevron} />
    </div>
  )
}
const Big = ({ children }: { children: ReactNode }) => <p className="font-semibold leading-none text-[#383838] text-[25px] tracking-[-0.625px]">{children}</p>
const Muted = ({ children }: { children: ReactNode }) => <p className="font-normal leading-[1.2] text-[#8d8d8d] text-[12px] tracking-[-0.3px]">{children}</p>

export default function KpiRow({ onProducts }: { onProducts?: () => void }) {
  const { go } = useNav()
  // the card previews today's top sellers: first 5 photos + how many more (same data as the pop-up)
  const today = TOP_PRODUCTS.Today.items
  const thumbs = today.flatMap(p => (p.img ? [p.img] : [])).slice(0, 5)
  const more = Math.max(0, today.length - thumbs.length)
  return (
    <div className="flex gap-[8px] items-start w-full">
      <div onClick={onProducts} className="bg-white border border-[#e4e4e4] border-solid flex flex-[1_0_0] h-[137px] items-start justify-between min-w-px overflow-clip p-[20px] rounded-[15px] cursor-pointer hover:border-[#d1d1d1]">
        <div className="flex flex-col gap-[5px] items-start shrink-0">
          <IllusTrophy />
          <div className="flex flex-col gap-[6px] items-start shrink-0">
            <p className="font-medium leading-[1.2] text-[#261f8e] text-[12px] tracking-[-0.3px] whitespace-nowrap">Top selling products</p>
            <div className="flex isolate items-center overflow-clip shrink-0">
              {thumbs.map((t, i) => (
                <div key={t} className="border-2 border-solid border-white mr-[-6px] relative rounded-[15px] shrink-0 size-[30px]" style={{ zIndex: 6 - i }}>
                  <div aria-hidden className="absolute inset-0 pointer-events-none rounded-[15px]">
                    <div className="absolute bg-[#f5f5f8] inset-0 rounded-[15px]" />
                    <img alt="" className="absolute max-w-none object-cover rounded-[15px] size-full" src={t} />
                  </div>
                </div>
              ))}
              {more > 0 && <div className="bg-[#ecebfa] border-2 border-solid border-white flex items-center justify-center overflow-clip rounded-[15px] shrink-0 size-[30px] z-[1]">
                <p className="font-medium leading-[normal] text-[#261f8e] text-[11px] whitespace-nowrap">+{more}</p>
              </div>}
            </div>
          </div>
        </div>
        <img alt="" className="block shrink-0 size-[18px]" src={imgChevron} />
      </div>
      <Card icon={<IllusNewOrderBag />} label="New Orders" onClick={() => go('orders')}>
        <div className="flex gap-[4px] items-baseline w-full">
          <Big>{KPIS.newOrders}</Big>
          <p className="font-medium leading-[normal] text-[#00a108] text-[12px]">+{KPIS.newOrdersChangePct}%</p>
          <Muted>from yesterday</Muted>
        </div>
      </Card>
      <Card icon={<IllusWalletCash />} label="Expenses" onClick={() => go('expenses')}>
        <div className="flex gap-[4px] items-baseline w-full"><Big>{inr(KPIS.expensesToday)}</Big><Muted>{KPIS.expenseEntriesToday} entries today</Muted></div>
      </Card>
      <Card icon={<IllusLowStockShelf />} label="Low Stock" labelColor="#f70015" onClick={() => { openProductsFilter('out'); go('products') }}>
        <div className="flex gap-[4px] items-baseline w-full"><Big>{KPIS.lowStockItems}</Big><Muted>Items</Muted></div>
      </Card>
    </div>
  )
}
