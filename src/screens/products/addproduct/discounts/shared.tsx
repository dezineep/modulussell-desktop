// Small pieces shared by the Regular and Bulk discount panels (Figma Add product · Discounts, frames 2–2f).
import type { ReactNode } from 'react'
import type { AddProductDraft, DraftVariant } from '../addProductState'

export const imgTrash = '/icons/trash.svg'
export const imgAdd = '/figma/hg-add-01-navy.svg'
export const imgArrow = '/figma/ap-bulk-arrow.svg'
export const imgView = '/figma/ap-eye.svg'
export const imgViewOff = '/figma/ap-view-off.svg'
export const imgChevron = '/figma/ap-chevron-expand.svg'

/** Figma "Separator": #E4E4E4 dashed hairline, dash 8 / gap 8 (house rule: never solid). */
export function DottedDivider() {
  return <div aria-hidden className="h-px w-full shrink-0 bg-[repeating-linear-gradient(90deg,#e4e4e4_0_8px,transparent_8px_16px)]" />
}

/** ₹ with Indian grouping: 1100 → ₹1,100. */
export const rupee = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

/** "₹359 – ₹494", or a single price when both ends match. */
export const rupeeRange = (lo: number, hi: number) => (lo === hi ? rupee(lo) : `${rupee(lo)} – ${rupee(hi)}`)

/** "10% off", or "4 – 6% off" when the saving differs across variants. */
export const pctRange = (lo: number, hi: number) => (lo === hi ? `${lo}% off` : `${lo} – ${hi}% off`)

/** Customer pays = MRP − discount (₹ or %), never below 0. */
export function priceAfter(mrp: number, disc: string, unit: '₹' | '%') {
  const d = Number(disc) || 0
  return Math.max(0, Math.round(unit === '%' ? mrp * (1 - d / 100) : mrp - d))
}

/** Rounded saving % for a discount on one MRP. */
export function savingPct(mrp: number, disc: string, unit: '₹' | '%') {
  const d = Number(disc) || 0
  if (unit === '%') return Math.round(d)
  return mrp > 0 ? Math.round((d / mrp) * 100) : 0
}

/** "10%" or "₹40" — how a discount value is quoted in subtitles. */
export const discLabel = (disc: string, unit: '₹' | '%') => (unit === '%' ? `${disc || 0}%` : rupee(Number(disc) || 0))

/** Grey attribute chip ("S", "Black") / range chip ("up to 5 kg"); green for "& above" and savings. */
export function Chip({ children, tone = 'grey' }: { children: ReactNode; tone?: 'grey' | 'green' }) {
  return (
    <span className={`shrink-0 px-[8px] py-[4px] rounded-[8px] font-medium leading-[1.2] text-[12px] whitespace-nowrap ${
      tone === 'green' ? 'bg-[rgba(0,189,16,0.1)] text-[#01ae0f]' : 'bg-[#f2f2f6] text-[#444]'
    }`}>
      {children}
    </span>
  )
}

/** MRPs the Discounts step prices against: every variant's MRP, or the product MRP. Empty when no MRP is set (2b). */
export function getMrps(draft: AddProductDraft) {
  const hasVariants = draft.variants.length > 0
  const mrpOf = (v: DraftVariant) => Number(v.mrp) || 0
  const mrps = hasVariants ? draft.variants.map(mrpOf).filter(n => n > 0) : [Number(draft.mrp) || 0].filter(n => n > 0)
  const minMrp = mrps.length ? Math.min(...mrps) : 0
  const maxMrp = mrps.length ? Math.max(...mrps) : 0
  const lowestVar = hasVariants
    ? draft.variants.filter(v => mrpOf(v) > 0).reduce<DraftVariant | null>((a, v) => (!a || mrpOf(v) < mrpOf(a) ? v : a), null)
    : null
  return { hasVariants, hasMrp: mrps.length > 0, minMrp, maxMrp, lowestVar, mrpOf }
}
