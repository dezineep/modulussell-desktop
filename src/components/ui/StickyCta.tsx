import type { ReactNode } from 'react'

/** Keeps a long form's main button in view: pinned to the column's bottom edge (over its 48px padding),
 *  with a frosted white fade so content scrolling underneath blurs out. */
export default function StickyCta({ children }: { children: ReactNode }) {
  return (
    <div className="sticky -bottom-[48px] z-10 -mx-[32px] -mb-[48px] flex px-[32px] pb-[48px] pt-[24px]">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white from-60% to-white/0 backdrop-blur-[8px] [mask-image:linear-gradient(to_top,black_60%,transparent)]" />
      <div className="relative flex flex-1">{children}</div>
    </div>
  )
}
