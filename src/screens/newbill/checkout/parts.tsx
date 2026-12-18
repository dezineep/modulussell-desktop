// Small building blocks shared by the checkout pop-ups (03c–04c).
import type { ReactNode } from 'react'
import UiCloseButton from '../../../components/ui/CloseButton'

export const IMG = {
  close: "/figma/3be6bb37-e0dd-43be-9267-a3283037f505.svg",
  radioDot: "/figma/17814da7-948e-4c61-a36b-62e1afff3701.svg",
  dashed: "/figma/6f65cf09-add1-4e8c-9ce6-71729e1c7a0c.svg",
  qr: "/figma/ac27703b-b585-44c2-bec0-49e32f92a79c.svg",
  card: "/figma/78f2768d-bf42-4035-aee6-2dc03daa5d2a.svg",
  cash: "/figma/72b09f05-9b50-4022-8485-087aef89b834.svg",
  back: "/figma/0161177c-9ce7-4d68-acea-0508d049fff6.svg",
}

/** Pop-up title + subtitle + round Close (Esc) button. `size="sm"` = Print bill header (20px title). */
export function ModalHeader({ title, subtitle, onClose, size = 'lg' }: { title: string; subtitle: string; onClose: () => void; size?: 'lg' | 'sm' }) {
  return (
    <div className="flex gap-[12px] items-center w-full">
      {size === 'lg' ? (
        <div className="flex flex-[1_0_0] flex-col gap-[2px] items-start leading-[normal] min-w-px whitespace-nowrap">
          <p className="font-medium text-[22px] text-black">{title}</p>
          <p className="font-normal text-[#8b8b8b] text-[12px]">{subtitle}</p>
        </div>
      ) : (
        <div className="flex flex-[1_0_0] flex-col gap-[4px] items-start leading-[1.1] min-w-px whitespace-nowrap">
          <p className="font-medium text-[20px] text-black tracking-[-0.4px]">{title}</p>
          <p className="font-normal text-[#777] text-[12px] tracking-[-0.24px]">{subtitle}</p>
        </div>
      )}
      <UiCloseButton onClick={onClose} />
    </div>
  )
}

/** Figma "Radio" (2674:15918): 24×22 ring, 18px dot when on. */
export function Radio({ on }: { on: boolean }) {
  return (
    <span className={`border flex h-[22px] items-center justify-center p-[2px] rounded-[25px] shrink-0 w-[24px] ${on ? 'border-[#261f8e]' : 'border-[#878787]'}`}>
      {on && <img alt="" className="block size-[18px]" src={IMG.radioDot} />}
    </span>
  )
}

/** 1px divider drawn from a Figma line asset (dashed or solid). */
export function Line({ src = IMG.dashed }: { src?: string }) {
  return (
    <div className="h-0 relative shrink-0 w-full">
      <img alt="" className="absolute inset-[-1px_0_0_0] block max-w-none size-full" src={src} />
    </div>
  )
}

/** 32px illustration + title + caption (payment method rows). */
export function MethodLabel({ icon, title, caption, badge, gap = 12 }: { icon: string; title: string; caption: string; badge?: string; gap?: number }) {
  return (
    <div className="flex flex-[1_0_0] items-center min-w-px overflow-clip" style={{ gap }}>
      <img alt="" className="block size-[32px] shrink-0" src={icon} />
      <div className="flex flex-[1_0_0] flex-col gap-[3px] items-start leading-[normal] min-w-px whitespace-nowrap">
        <div className="flex gap-[6px] items-center">
          <p className="font-medium text-[#4d4d4d] text-[14px]">{title}</p>
          {badge && <span className="bg-[rgba(38,31,142,0.1)] px-[6px] py-[2px] rounded-[6px] font-medium text-[#261f8e] text-[9px]">{badge}</span>}
        </div>
        <p className="font-normal text-[#939292] text-[10px]">{caption}</p>
      </div>
    </div>
  )
}

/** White bordered card (radius 20, padding 16, gap 16). */
export function Card({ children }: { children: ReactNode }) {
  return <div className="bg-white border border-[#e4e4e4] flex flex-col gap-[16px] items-start overflow-clip p-[16px] rounded-[20px] w-full">{children}</div>
}

/** Small section title row with optional grey right-hand caption. */
export function SectionTitle({ title, aside, className = 'text-[12px]' }: { title: string; aside?: string; className?: string }) {
  return (
    <div className={`flex gap-[8px] items-center leading-[normal] w-full ${className}`}>
      <p className="flex-[1_0_0] font-medium min-w-px text-black">{title}</p>
      {aside && <p className="font-normal shrink-0 text-[#939292] whitespace-nowrap">{aside}</p>}
    </div>
  )
}
