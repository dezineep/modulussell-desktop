// Building blocks shared by the New bill screens: tags, stepper, add button, product tile/row,
// pop-up shell + header. Figma: 3465:62413 (Pick items), 3465:62414 (Scanner), 3465:62415 (Quick bill).
import { useEffect, useRef, type ReactNode } from 'react'
import UiCloseButton from '../../components/ui/CloseButton'
import Overlay from '../../components/ui/Overlay'
import { FrameBox } from '../../nav'
import { ICON } from './assets'
import { TAG_TONE, lineTotal, rupees, fmtWeight, type CartLine, type Product, type Tag as TagT } from './data'

export function Tag({ tag: [label, tone] }: { tag: TagT }) {
  return <span className={`flex px-[8px] py-[4px] rounded-[33px] shrink-0 font-normal leading-[13px] text-[11px] whitespace-nowrap ${TAG_TONE[tone]}`}>{label}</span>
}

export function Tags({ tags, gap = 4 }: { tags: TagT[]; gap?: number }) {
  return <div className="flex items-start shrink-0" style={{ gap }}>{tags.map(t => <Tag key={t[0]} tag={t} />)}</div>
}

/** "₹56 ~~₹58~~ [3% OFF]" */
export function PriceRow({ p }: { p: Product }) {
  return (
    <div className={`flex items-center shrink-0 ${p.mrp ? 'gap-[4px]' : ''}`}>
      <span className="font-semibold leading-[18px] text-[14px] text-black whitespace-nowrap">{p.price}</span>
      {p.mrp && <span className="font-normal leading-[normal] line-through text-[#b0b0b0] text-[13px] whitespace-nowrap">{p.mrp}</span>}
      {p.off && <Tag tag={[p.off, 'green']} />}
    </div>
  )
}

const PILL = 'bg-white border border-[#261f8e] drop-shadow-[2px_3px_0px_black] mr-[2px] mb-[3px] flex items-center py-[4px] rounded-[999px] shrink-0'

/** `lg` = grid tile size (40px tall, 24px icons, 20px number) so it's easy to hit. */
export function Stepper({ qty, onDec, onInc, onSet, min = 0, lg }: { qty: number; onDec: () => void; onInc: () => void; onSet?: (n: number) => void; min?: number; lg?: boolean }) {
  const num = `font-medium leading-[normal] text-[#261f8e] whitespace-nowrap ${lg ? 'text-[20px] !leading-none' : 'text-[18px]'}`
  const ic = lg ? 'block size-[24px]' : 'block size-[20px]'
  const hit = lg ? 'press p-[4px] -m-[4px] rounded-full' : ''
  return (
    <div className={`${PILL} gap-[16px] stepper-in ${lg ? 'h-[40px] !py-0 px-[16px]' : 'px-[8px]'}`}>
      <button onClick={onDec} aria-label="Remove one" className={hit}><img alt="" className={ic} src={ICON.minus} /></button>
      {onSet ? (
        // typeable: digits only, select-all on focus so a new number replaces the old one
        <input value={String(qty)} inputMode="numeric" aria-label="Quantity" onFocus={e => e.currentTarget.select()}
          onChange={e => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); onSet(Math.max(min, d ? Number(d) : min)) }}
          style={{ width: `${Math.max(1, String(qty).length)}ch` }}
          className={`${num} bg-transparent p-0 text-center outline-none tabular-nums`} />
      ) : (
        /* key = qty: the number rolls in on every change */
        <span key={qty} className={`qty-pop ${num}`}>{qty}</span>
      )}
      <button onClick={onInc} aria-label="Add one" className={hit}><img alt="" className={ic} src={ICON.plus} /></button>
    </div>
  )
}

/** Tile/row action: + button, quantity stepper, or weight pill ("1.5 kg"). */
export function ItemAction({ line, onAdd, onDec, onInc, lg }: { line?: CartLine; onAdd: () => void; onDec: () => void; onInc: () => void; lg?: boolean }) {
  if (!line) return <button onClick={onAdd} aria-label="Add" className={`${PILL} add-in ${lg ? 'h-[40px] w-[48px] !py-0 justify-center' : 'px-[8px]'}`}><img alt="" className={lg ? 'block size-[24px]' : 'block size-[20px]'} src={ICON.plus} /></button>
  if (line.grams != null)
    return <button onClick={onAdd} className={`${PILL} stepper-in font-medium leading-[normal] text-[#261f8e] whitespace-nowrap ${lg ? 'h-[40px] !py-0 px-[16px] text-[20px] !leading-none' : 'px-[12px] text-[18px]'}`}>{fmtWeight(line.grams)}</button>
  return <Stepper qty={line.qty} onDec={onDec} onInc={onInc} lg={lg} />
}

/** Line under the price: "1 L · ₹108" / "₹56" when in cart, otherwise Options / By weight / a note. */
export function SubLine({ p, line }: { p: Product; line?: CartLine }) {
  if (line)
    return (
      <span className="flex items-center justify-center px-[8px] shrink-0 whitespace-nowrap leading-[normal]">
        {line.label && line.grams == null && <span className="font-normal text-[#8f8f8f] text-[12px] whitespace-pre">{`${line.label} · `}</span>}
        <span className="font-semibold text-[#261f8e] text-[11px]">{rupees(lineTotal(line))}</span>
      </span>
    )
  const text = p.note ?? (p.kind === 'options' ? 'Options' : p.kind === 'weight' ? 'By weight' : null)
  return text ? <span className="font-normal leading-[16px] text-[#8f8f8f] text-[12px] whitespace-nowrap">{text}</span> : null
}

type ItemProps = { p: Product; line?: CartLine; onAdd: () => void; onDec: () => void; onInc: () => void }

/** Product tile (grid). `compact` = the New Order pop-up tile (138 wide, 100px image, 13px name, 0.8x action). */
export function ProductTile({ p, line, compact, ...act }: ItemProps & { compact?: boolean }) {
  const hasSub = !!line || !!p.note || p.kind !== 'single'
  return (
    <div className={`flex flex-[1_0_0] flex-col items-start min-w-px ${compact ? 'gap-[5px]' : 'gap-[6px]'}`}>
      <div className={`bg-white border border-[#ececf1] relative rounded-[12px] w-full aspect-square overflow-hidden`}>
        <img alt="" className="absolute inset-0 size-full object-cover" src={p.img} />
        <div className={`absolute ${compact ? 'bottom-[6px] left-[6px] scale-[0.8] origin-bottom-left' : 'bottom-[8px] left-[8px]'}`}><ItemAction line={line} lg={!compact} {...act} /></div>
      </div>
      <Tags tags={p.tags} />
      <p className={`font-medium overflow-hidden text-[#4d4d4d] text-ellipsis whitespace-nowrap w-full ${compact ? 'leading-[16px] text-[13px]' : 'leading-[20px] text-[15px]'}`}>{p.name}</p>
      <div className={`flex flex-col items-start w-full ${hasSub ? 'gap-[4px]' : ''}`}>
        <PriceRow p={p} />
        <SubLine p={p} line={line} />
      </div>
    </div>
  )
}

/** Price of the size in the cart: "₹54 ~~₹56~~ [4% OFF]" (falls back to the product price). */
function LinePrice({ p, line }: { p: Product; line: CartLine }) {
  const c = p.kind === 'options' ? p.groups.flatMap(g => g.choices).find(x => x.label === line.label && x.price != null) : undefined
  if (!c) return <PriceRow p={p} />
  const off = c.mrp ? `${Math.round((1 - c.price! / c.mrp) * 100)}% OFF` : undefined
  return <PriceRow p={{ ...p, price: rupees(c.price!), mrp: c.mrp ? rupees(c.mrp) : undefined, off }} />
}

/** Product row (list view). `inCart` = Bill items popover row (Figma 3803:84822): the chosen size chip and its price. */
export function ProductRow({ p, line, inCart, ...act }: ItemProps & { inCart?: boolean }) {
  const bill = inCart && line
  return (
    <div className="flex gap-[16px] items-center py-[6px] w-full">
      <img alt="" className="block border border-[#ececf1] rounded-[12px] shrink-0 size-[60px] object-cover" src={p.img} />
      <div className="flex flex-[1_0_0] flex-col gap-[6px] items-start min-w-px">
        <Tags tags={bill ? [[line.label ?? p.tags[0][0], 'navy']] : p.tags} />
        <p className="font-medium leading-[18px] text-[#4d4d4d] text-[14px] whitespace-nowrap">{p.name}</p>
        {bill ? <LinePrice p={p} line={line} /> : <PriceRow p={p} />}
      </div>
      <div className={`flex flex-col items-end shrink-0 ${line && line.label ? 'gap-[8px]' : 'gap-[4px]'}`}>
        <ItemAction line={line} lg={!inCart} {...act} />
        <SubLine p={p} line={line} />
      </div>
    </div>
  )
}

/** Close (Esc) round button used in every pop-up header. */
export function CloseButton({ onClick, tint = 0.1 }: { onClick: () => void; tint?: number }) {
  return <UiCloseButton onClick={onClick} tint={tint} />
}

/** Pop-up title block + close button. `big` = scanner style (22px title, grey subtitle). */
export function ModalHeader({ title, subtitle, onClose, big, gap = 4, tint, action }: { title: ReactNode; subtitle: ReactNode; onClose: () => void; big?: boolean; gap?: number; tint?: number; action?: ReactNode }) {
  return (
    <div className="flex gap-[12px] items-center w-full">
      <div className="flex flex-[1_0_0] flex-col items-start min-w-px whitespace-nowrap" style={{ gap: big ? 2 : gap }}>
        {big ? (
          <>
            <p className="font-medium leading-[normal] text-[22px] text-black">{title}</p>
            <p className="font-normal leading-[normal] text-[#8b8b8b] text-[12px]">{subtitle}</p>
          </>
        ) : (
          <>
            <p className="font-medium leading-[1.1] text-[20px] text-black tracking-[-0.4px]">{title}</p>
            <p className={`font-normal text-[#777] text-[12px] tracking-[-0.24px] ${gap === 6 ? 'leading-[1.2]' : 'leading-[1.1]'}`}>{subtitle}</p>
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
    <div className="absolute inset-0 z-20">
      <Overlay onClick={onClose} className="[animation:fadeIn_.18s_ease-out]" />
      <FrameBox>
        <div className="absolute left-0 right-0 flex justify-center items-center h-0" style={{ top: cy }}>
          <div className={`bg-white flex flex-col items-start p-[28px] relative rounded-[28px] pop-in ${className}`} style={{ width, gap }}>
            {children}
          </div>
        </div>
      </FrameBox>
    </div>
  )
}

/** Key bindings while a pop-up is open. */
export function useKeys(map: Record<string, (e: KeyboardEvent) => void>) {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const k = (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' + e.key.toLowerCase() : e.key)
      const fn = ref.current[k] ?? ref.current[e.key]
      if (fn) fn(e)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
}

/** Radio dot used in pick-one lists (payment method, customer). */
export function Radio({ on }: { on: boolean }) {
  return (
    <span className={`border flex h-[22px] items-center justify-center p-[2px] rounded-[25px] shrink-0 w-[24px] ${on ? 'border-[#261f8e]' : 'border-[#878787]'}`}>
      {on && <img alt="" className="block size-[18px]" src={ICON.radioOn} />}
    </span>
  )
}

