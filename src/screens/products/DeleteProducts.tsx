// Delete product(s) confirm: from Product overview (one) or the bulk bar (ticked rows).
// Enter deletes, Esc cancels. Past bills keep their lines.
import { StagePortal } from '../../nav'
import ModalShell from '../../components/ui/ModalShell'
import PopupFooter from '../../components/ui/PopupFooter'
import Button from '../../components/ui/Button'
import DottedLine from '../../components/ui/DottedLine'
import { useKeys } from '../newbill/parts'
import { ProductCell } from './ProductViews'
import type { Product } from './data'

export default function DeleteProducts({ products, onDelete, onClose }: { products: Product[]; onDelete: () => void; onClose: () => void }) {
  const one = products.length === 1
  const go = () => { onDelete(); onClose() }
  useKeys({ Enter: e => { e.preventDefault(); go() } })
  return (
    <StagePortal>
      <ModalShell fits width={480} zClass="z-[60]" title={one ? 'Delete this product?' : `Delete ${products.length} products?`}
        subtitle="It leaves your catalogue and BUY store right away. Past bills keep it. This cannot be undone." onClose={onClose}
        footer={<PopupFooter hints={[]} actions={<>
          <Button variant="secondary" keys="Esc" onClick={onClose}>Cancel</Button>
          <Button variant="danger" keys="Enter" onClick={go}>{one ? 'Delete product' : `Delete ${products.length} products`}</Button>
        </>} />}>
        <div className="flex min-h-0 max-h-[320px] w-full flex-col overflow-y-auto slim-scrollbar edge-bar">
          {products.map((p, i) => (
            <div key={p.id}>
              {i > 0 && <DottedLine />}
              <div className="py-[16px]"><ProductCell img={p.img} name={p.name} sub={p.variantsSubtitle} /></div>
            </div>
          ))}
        </div>
      </ModalShell>
    </StagePortal>
  )
}
