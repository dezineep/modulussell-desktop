// Delete product(s) confirm: from Product overview (one) or the bulk bar (ticked rows).
// Enter deletes, Esc cancels. Past bills keep their lines.
import ConfirmDelete from '../../components/ui/ConfirmDelete'
import DottedLine from '../../components/ui/DottedLine'
import { LazyRows } from '../../components/ui/LazyBlock'
import { ProductCell } from './ProductViews'
import type { Product } from './data'

export default function DeleteProducts({ products, onDelete, onClose }: { products: Product[]; onDelete: () => void; onClose: () => void }) {
  const one = products.length === 1
  return (
    <ConfirmDelete title={one ? 'Delete this product?' : `Delete ${products.length} products?`} action={one ? 'Delete product' : `Delete ${products.length} products`}
      subtitle="It leaves your catalogue and BUY store right away. Past bills keep it. This cannot be undone." onDelete={onDelete} onClose={onClose}>
      <LazyRows count={products.length} size={10} height={n => n * 78}>{(from, to) => products.slice(from, to).map((p, n) => (
        <div key={p.id}>
          {from + n > 0 && <DottedLine />}
          <div className="py-[16px]"><ProductCell img={p.img} name={p.name} sub={p.variantsSubtitle} /></div>
        </div>
      ))}</LazyRows>
    </ConfirmDelete>
  )
}
