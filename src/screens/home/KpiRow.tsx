// Home · KPI row (Figma 3168:32030): New orders, Expenses, Low stock.
import type { ReactNode } from 'react'
import { inr, useKpis } from './data'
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

function Card({ icon, label, value, note, onClick }: { icon: ReactNode; label: string; value: string; note: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="bg-white border border-[#e4e4e4] flex flex-[1_0_0] gap-[16px] items-center min-w-px p-[16px] rounded-[16px] text-left hover:border-[#d1d1d1]">
      {icon}
      <span className="flex flex-1 flex-col gap-[4px] min-w-px">
        <span className="font-medium leading-[1.2] text-[#5a5a5a] text-[14px]">{label}</span>
        <span className="flex gap-[8px] items-baseline whitespace-nowrap">
          <span className="font-semibold leading-[1.2] text-[#111] text-[24px]">{value}</span>
          <span className="leading-[1.2] overflow-hidden text-[#767676] text-[12px] text-ellipsis">{note}</span>
        </span>
      </span>
      <img alt="" className="block shrink-0 size-[18px]" src={imgChevron} />
    </button>
  )
}

export default function KpiRow() {
  const { go } = useNav()
  const k = useKpis()
  return (
    <div className="flex gap-[8px] w-full">
      <Card icon={<IllusNewOrderBag />} label="New orders" value={String(k.newOrders)} note={<><span className="font-medium text-[#261f8e]">{k.toConfirm} to confirm</span><span className="tall:hidden"> · {k.onTheWay} out for delivery</span></>} onClick={() => go('orders')} />
      <Card icon={<IllusWalletCash />} label="Expenses" value={inr(k.expensesToday)} note={k.expenseEntries ? `${k.expenseEntries} ${k.expenseEntries === 1 ? 'entry' : 'entries'} today` : 'None added today'} onClick={() => go('expenses')} />
      <Card icon={<IllusLowStockShelf />} label="Low stock" value={String(k.low)} note={`items · ${k.out} out of stock`} onClick={() => { openProductsFilter('low'); go('products') }} />
    </div>
  )
}
