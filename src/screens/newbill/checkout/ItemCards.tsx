// The items of a bill as small cards, on Checkout / Edit order (LeftColumn) and in All items. Figma component "Item card".
import type { CSSProperties, ReactNode } from 'react'
import QtyInput from '../../../components/ui/QtyInput'
import { EditPrice } from '../../../components/ui/Price'
import { Keys } from '../../../components/ui/Kbd'
import { byId, fmtWeight, lineAttrs, linePrice, lineTotal, rupees, type Cart, type CartLine } from '../data'

/** Item cards on Checkout, 2 × 3. A longer bill shows 5, and the sixth card opens All items (Alt I). */
export const itemsShown = (n: number) => (n <= 6 ? n : 5)
export const CARD = 'flex h-[58px] min-w-0 items-center gap-[8px] rounded-[16px] border p-[8px] transition-colors'

/** One item of the bill as a small card: photo | name over options, price and total | − qty +. The total shows only when it isn't the price itself. */
function ItemCard({ id, line, on, onInc, onDec, onPrice, onWeight }: { id: string; line: CartLine; on: boolean; onInc: () => void; onDec: () => void; onPrice: () => void; onWeight: () => void }) {
  const p = byId[id], attrs = lineAttrs(id), { price, off } = linePrice(p, line), loose = line.grams != null
  return (
    <div data-item className={`${CARD} ${on ? 'border-brand bg-brand-tint' : 'border-default bg-surface'}`}>
      <img alt="" className="block size-[40px] shrink-0 rounded-[8px] object-cover" src={p.img} />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <p className="truncate text-body-medium font-medium leading-[17px] text-primary" title={p.name}>{p.name}</p>
        <p className="flex min-w-0 items-center gap-[4px] whitespace-nowrap text-body-small leading-[15px] text-tertiary">
          {attrs && <><span className="truncate" title={attrs}>{attrs}</span><span>·</span></>}
          <EditPrice onEdit={onPrice}>{price}</EditPrice>{off && <span className="font-medium text-success-640">{off}</span>}
          {(loose || line.qty > 1) && <span className="font-medium text-ink">= {rupees(lineTotal(line))}</span>}
        </p>
      </div>
      {loose ? <QtyInput plain weight={fmtWeight(line.grams!).split(' ') as [string, string]} onAdd={onWeight} /> : <QtyInput plain qty={line.qty} onAdd={onInc} onInc={onInc} onDec={onDec} />}
    </div>
  )
}

/** Says a price can be changed: over the cards, on Checkout and in All items. */
export const PriceHint = () => <span className="flex items-center gap-[8px] text-body-small text-tertiary">Tap a price to change it<Keys k="E" /></span>

/** Two columns, filled downwards so ↑ ↓ follow them; one column in a narrow window. `children` = one more card at the end. */
export default function ItemCards({ ids, cart, hi, onInc, onDec, onPrice, onWeight, children }: {
  ids: string[]; cart: Cart; /** picked with ↑ ↓ (−1: none) */ hi: number; children?: ReactNode
  onInc: (id: string) => void; onDec: (id: string) => void; onPrice: (id: string) => void; /** a loose item's weight */ onWeight: (id: string) => void
}) {
  const n = ids.length + (children ? 1 : 0)
  return (
    <div className="@container w-full">
      <div style={{ '--rows': Math.ceil(n / 2) } as CSSProperties}
        className={`grid grid-cols-[minmax(0,1fr)] gap-[8px] ${n > 1 ? '@[600px]:grid-flow-col @[600px]:grid-cols-2 @[600px]:grid-rows-[repeat(var(--rows),auto)]' : ''}`}>
        {ids.map((id, i) => <ItemCard key={id} id={id} line={cart[id]} on={i === hi} onInc={() => onInc(id)} onDec={() => onDec(id)} onPrice={() => onPrice(id)} onWeight={() => onWeight(id)} />)}
        {children}
      </div>
    </div>
  )
}
