// Building blocks shared by the New bill screens: tags, stepper, add button, product tile/row,
// pop-up shell + header. Figma: 3465:62413 (Pick items), 3465:62414 (Scanner), 3465:62415 (Quick bill).
import { phoneLinkOpen } from '../../components/phoneScanner'
import { Keys } from '../../components/ui/Kbd'
import { macKeys } from '../../components/platform'
import { isCalendarOpen } from '../../components/ui/DateRangeModal'
import { SheetButtons } from '../../components/ui/Button'
import QtyInput from '../../components/ui/QtyInput'
import ProductCard from '../../components/ui/ProductCard'
import { useEffect, useRef, type ReactNode } from 'react'
import UiCloseButton from '../../components/ui/CloseButton'
import Overlay from '../../components/ui/Overlay'
import { FrameBox } from '../../nav'
import Price from '../../components/ui/Price'
import { offLabel } from '../../data/pricing'
import { TAG_TONE, catalogPrice, linePrice, lineTotal, rupees, fmtWeight, type CartLine, type Product, type Tag as TagT } from './data'

function Tag({ tag: [label, tone] }: { tag: TagT }) {
  return <span className={`flex px-[8px] py-[4px] rounded-[33px] shrink-0 font-medium leading-[14px] text-body-small whitespace-nowrap ${TAG_TONE[tone]}`}>{label}</span>
}

function Tags({ tags, gap = 4 }: { tags: TagT[]; gap?: number }) {
  return <div className="flex items-start shrink-0" style={{ gap }}>{tags.map(t => <Tag key={t[0]} tag={t} />)}</div>
}

const PRICE = 'text-body-medium font-semibold leading-[18px] text-ink'
const PriceRow = ({ p }: { p: Product }) => <Price {...catalogPrice(p)} className={PRICE} />

/** `lg` = grid tile size (40px tall, 24px icons, 20px number) so it's easy to hit. */
/** Quantity stepper: the one global Web/Qty Input (112 × 36, Figma 5609:55435). */
export function Stepper({ qty, onDec, onInc, onSet, min = 0 }: { qty: number; onDec: () => void; onInc: () => void; onSet?: (n: number) => void; min?: number; lg?: boolean }) {
  return <QtyInput qty={qty} onAdd={onInc} onDec={onDec} onInc={onInc} onSet={onSet && (n => onSet(Math.max(min, n)))} />
}

/** Tile/row action: + button, quantity stepper, or weight pill ("1.5 kg") — all Web/Qty Input. */
function ItemAction({ line, onAdd, onDec, onInc }: { line?: CartLine; onAdd: () => void; onDec: () => void; onInc: () => void; lg?: boolean }) {
  if (line?.grams != null) {
    const [n, u] = fmtWeight(line.grams).split(' ')
    return <QtyInput weight={[n, u]} onAdd={onAdd} />
  }
  return <QtyInput qty={line?.qty} onAdd={onAdd} onDec={onDec} onInc={onInc} />
}

/** Line under the price: "1 L · ₹108" / "₹56" when in cart, otherwise Options / By weight / a note. */
function SubLine({ p, line }: { p: Product; line?: CartLine }) {
  if (line)
    return (
      <span className="flex items-center justify-center px-[8px] shrink-0 whitespace-nowrap leading-[normal]">
        {line.label && line.grams == null && <span className="font-normal text-neutral-480 text-body-small whitespace-pre">{`${line.label} · `}</span>}
        <span className="font-semibold text-brand text-caption-plus">{rupees(lineTotal(line))}</span>
      </span>
    )
  const text = p.note ?? (p.kind === 'options' ? 'Options' : p.kind === 'weight' ? 'By weight' : null)
  return text ? <span className="font-normal leading-[16px] text-neutral-480 text-body-small whitespace-nowrap">{text}</span> : null
}

type ItemProps = { p: Product; line?: CartLine; onAdd: () => void; onDec: () => void; onInc: () => void }

/** Product tile (grid) for the offer item picker: the shared card with the quantity control on the photo. */
export function ProductTile({ p, line, ...act }: ItemProps) {
  return (
    <ProductCard img={p.img} name={p.name} price={<PriceRow p={p} />} meta={<SubLine p={p} line={line} />}
      tags={p.tags.length > 0 && p.tags.map(t => <Tag key={t[0]} tag={t} />)} bottom={<ItemAction line={line} {...act} />} />
  )
}

/** Price of the size in the cart: "₹54 ~~₹56~~ [4% OFF]" (falls back to the product price). */
function LinePrice({ p, line, onEdit }: { p: Product; line: CartLine; onEdit?: () => void }) {
  const c = p.kind === 'options' ? p.groups.flatMap(g => g.choices).find(x => x.label === line.label && x.price != null) : undefined
  if (!c) return <Price {...linePrice(p, line)} className={PRICE} onEdit={onEdit} />
  return <Price price={rupees(c.price!)} was={c.mrp ? rupees(c.mrp) : undefined} off={offLabel(c.mrp, c.price!)} className={PRICE} />
}

/** Product row (list view). `inCart` = Bill items popover row (Figma 3803:84822): the chosen size chip and its price. */
export function ProductRow({ p, line, inCart, note, onPrice, ...act }: ItemProps & { inCart?: boolean; note?: ReactNode; /** Edit price of a bill line */ onPrice?: () => void }) {
  const bill = inCart && line
  return (
    <div className="flex gap-[16px] items-center py-[4px] w-full">
      <img alt="" className="block border border-neutral-120 rounded-[12px] shrink-0 size-[60px] object-cover" src={p.img} />
      <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start min-w-px">
        <Tags tags={bill ? [[line.label ?? p.tags[0][0], 'navy']] : p.tags} />
        <p className="font-medium leading-[18px] text-neutral-760 text-body-medium whitespace-nowrap">{p.name}</p>
        {bill ? <LinePrice p={p} line={line} onEdit={onPrice} /> : <PriceRow p={p} />}
      </div>
      <div className={`flex flex-col items-end shrink-0 ${line && line.label ? 'gap-[8px]' : 'gap-[4px]'}`}>
        <ItemAction line={line} lg={!inCart} {...act} />
        {note ?? <SubLine p={p} line={line} />}
      </div>
    </div>
  )
}

/** Close (Esc) round button used in every pop-up header. */
function CloseButton({ onClick, tint = 0.1 }: { onClick: () => void; tint?: number }) {
  return <UiCloseButton onClick={onClick} tint={tint} />
}

/** Pop-up title block + close button; a long subtitle wraps, it never runs under Close. `big` = scanner style (22px title, grey subtitle). */
export function ModalHeader({ title, subtitle, onClose, big, gap = 4, tint, action }: { title: ReactNode; subtitle: ReactNode; onClose: () => void; big?: boolean; gap?: number; tint?: number; action?: ReactNode }) {
  return (
    <div className="flex gap-[8px] items-center w-full">
      <div className="flex flex-[1_0_0] flex-col items-start min-w-px" style={{ gap: big ? 2 : gap }}>
        {big ? (
          <>
            <p className="font-medium leading-[normal] text-heading-h2-plus text-ink">{title}</p>
            <p className="font-normal leading-[normal] text-placeholder text-body-small">{subtitle}</p>
          </>
        ) : (
          <>
            <p className="font-medium leading-[1.1] text-heading-h2 text-ink tracking-[-0.4px]">{title}</p>
            <p className={`font-normal text-tertiary text-body-small tracking-[-0.24px] ${gap === 6 ? 'leading-[1.2]' : 'leading-[1.1]'}`}>{subtitle}</p>
          </>
        )}
      </div>
      {action}
      <CloseButton onClick={onClose} tint={tint} />
    </div>
  )
}

/** Dimmed overlay (whole stage) + white pop-up card (r28, p28) in a <FrameBox>. `cy` = vertical centre in frame coords. */
export function Modal({ width, cy = 512, gap, onClose, children, className = '' }: { width: number; cy?: number; gap: number; onClose: () => void; children: ReactNode; className?: string }) {
  return (
    <div data-popup className="absolute inset-0 z-20">
      <Overlay onClick={onClose} className="[animation:fadeIn_.18s_ease-out]" />
      <FrameBox>
        <div className="absolute left-0 right-0 flex justify-center items-center h-0" style={{ top: cy }}>
          <div className={`pop-card bg-surface flex flex-col items-start p-[24px] relative rounded-[28px] pop-in ${className}`} style={{ width, gap }}>
            <SheetButtons>{children}</SheetButtons>
          </div>
        </div>
      </FrameBox>
    </div>
  )
}

/** Key bindings while a pop-up is open. */
/** 'Alt+c' / 'Ctrl+Enter' / 'Enter'. Alt letters come from e.code, so Windows AltGr, macOS Option, CapsLock and non-US layouts all match. */
export function keyName(e: KeyboardEvent) {
  if (e.altKey && !e.metaKey) {
    const c = /^(Key|Digit)(\w)$/.exec(e.code)
    // physical key, so Mac Option symbols (“ ‘ ≠) still map: [ ] and the +/= key (or numpad +) as +
    const b = ({ BracketLeft: '[', BracketRight: ']', Equal: '+', NumpadAdd: '+' } as Record<string, string>)[e.code] ?? ''
    return 'Alt+' + (c ? c[2].toLowerCase() : b || e.key.toLowerCase())
  }
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + e.key
}

export function useKeys(map: Record<string, (e: KeyboardEvent) => void>) {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (phoneLinkOpen() || isCalendarOpen() || document.querySelector('[data-menu]')) return // the phone pop-up, an open calendar or a SelectMenu has the keys
      const k = (e.shiftKey && e.key === 'Enter' ? 'Shift+' : '') + keyName(e) // a sheet without its own Shift Enter treats it as Enter
      // Ctrl+key never falls back to the bare key: Ctrl Enter that took a payment must not also press Enter on Bill paid
      const fn = ref.current[k] ?? (e.ctrlKey || e.metaKey || e.altKey ? undefined : ref.current[e.key])
      if (fn) fn(e)
    }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [])
}

/** Radio dot used in pick-one lists (payment method, customer). */
export { default as Radio } from '../../components/ui/Radio'

/** Header pill (Figma 03a header actions): 42 tall, icon + navy label + key caps. With `count` (On hold) it is the icon alone with
 *  that number in red on it, so the page title keeps its room; the name is in the hover text. */
export function HeaderPill({ icon, label, title, keys, count, onClick }: { icon: string; label: string; title?: string; keys: string[]; count?: number; onClick: () => void }) {
  return (
    <button type="button" aria-label={count ? `${label} · ${count}` : undefined} title={macKeys(`${title ?? label} (${keys.join(' ')})`)} onClick={onClick}
      className={`press flex h-[42px] shrink-0 items-center gap-[8px] rounded-full bg-surface shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:bg-brand/4 ${count ? 'pl-[12px] pr-[8px] tablet:px-[12px] no-keys:px-[12px]' : 'pl-[16px] pr-[8px] tablet:pr-[16px] no-keys:pr-[16px]'}`}>
      {count ? (
        <span className="relative mr-[4px] tablet:mr-0 no-keys:mr-0">
          <img alt="" className="block size-[18px]" src={icon} />
          <span className="absolute -right-[8px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-danger px-[4px] text-caption font-medium leading-none text-inverse">{count}</span>
        </span>
      ) : <>
        <img alt="" className="block size-[16px]" src={icon} />
        <span className="text-body-small-plus font-semibold leading-[16px] text-brand whitespace-nowrap">{label}</span>
      </>}
      <Keys k={keys} />
    </button>
  )
}
