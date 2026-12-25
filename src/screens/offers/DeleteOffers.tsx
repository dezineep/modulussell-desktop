// Delete offer(s) confirm: from Edit Offer (one) or the list's bulk bar (ticked rows).
// Enter deletes, Esc cancels. Customers who already used an offer keep it on their past bills.
import { StagePortal } from '../../nav'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { useKeys } from '../newbill/parts'
import { offerType, tillLabel, type Offer } from './data'

export default function DeleteOffers({ offers, onDelete, onClose }: {
  offers: Offer[]; onDelete: () => void; onClose: () => void
}) {
  const one = offers.length === 1
  const go = () => { onDelete(); onClose() }
  useKeys({ Enter: e => { e.preventDefault(); go() } })
  return (
    <StagePortal>
      <ModalShell width={480} zClass="z-[60]" title={one ? 'Delete this offer?' : `Delete ${offers.length} offers?`}
        subtitle="Customers stop getting it right away. Past bills keep their discount. This cannot be undone." onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<>
          <Button variant="secondary" keys="Esc" onClick={onClose}>Cancel</Button>
          <Button variant="danger" keys="Enter" onClick={go}>{one ? 'Delete offer' : `Delete ${offers.length} offers`}</Button>
        </>} />}>
        <div className="flex w-full flex-col">
          {offers.map((o, i) => (
            <div key={o.id}>
              {i > 0 && <DottedLine />}
              <div className="flex items-center gap-[16px] py-[16px]">
                <p className="min-w-0 flex-1 truncate text-body-medium font-medium text-ink">{o.name}</p>
                <p className="shrink-0 text-body-small text-placeholder">{offerType(o)}{o.till && ` · till ${tillLabel(o)}`}</p>
              </div>
            </div>
          ))}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
