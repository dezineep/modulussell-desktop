// Store preview (mobile Figma 2241:8136) as a full page: store home and product page side by side, with ordering off or on.
// Both phones work: the owner can shop on them right up to a placed order, which comes to Orders.
import { useState } from 'react'
import Button from '../../components/ui/Button'
import TabSwitcher from '../../components/ui/TabSwitcher'
import { useStoreColour } from '../../data/storeColour'
import { useKeys } from '../newbill/parts'
import SubHeader from '../settings/SubHeader'
import { useBuyStoreState } from './buystoreState'
import { StorePhones } from './StorePhone'
import type { BuyOrder } from '../orders/buyOrders'

const MODES = ['Catalogue mode', 'Online orders on'] as const
const TELLS = { 'Catalogue mode': 'Customers can see products and prices, but cannot order', 'Online orders on': 'Order like a customer: it comes to your Orders page. No money is charged' }

export default function StorePreviewView({ onBack, onColour, onShare, onOrder }: { onBack: () => void; onColour: () => void; onShare: () => void; onOrder: (o: BuyOrder) => void }) {
  const { acceptingOrders } = useBuyStoreState()
  const colour = useStoreColour()
  const [mode, setMode] = useState<(typeof MODES)[number]>(MODES[acceptingOrders ? 1 : 0])
  // a "c" typed into a field on the phone is only a letter
  useKeys({ c: e => { if (!(e.target as Element).closest?.('input, select')) onColour() }, 'Ctrl+Enter': onShare })
  return (
    <div className="flex h-full w-full flex-col items-start gap-[24px]">
      <SubHeader title="Store preview" subtitle={TELLS[mode]} onBack={onBack} action={
        <div className="flex items-center gap-[8px]">
          <div className="w-[296px]"><TabSwitcher tabs={MODES} value={mode} onChange={setMode} /></div>
          <Button size="md" variant="secondary" keys="C" onClick={onColour}>Change colour</Button>
          <Button size="md" keys="Ctrl Enter" onClick={onShare}>Share store link</Button>
        </div>} />
      <StorePhones className="min-h-0 flex-1 self-center" colour={colour} ordering={mode === MODES[1]} onOrder={onOrder} />
    </div>
  )
}
