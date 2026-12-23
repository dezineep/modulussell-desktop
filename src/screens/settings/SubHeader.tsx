// Header of a Settings sub-page: Back (Esc), title, one line under it and its buttons on the right.
// Stays pinned at the top while the page scrolls under it.
import type { ReactNode } from 'react'
import BackButton from '../../components/ui/BackButton'

export default function SubHeader({ title, subtitle, onBack, action }: { title: string; subtitle: string; onBack: () => void; action?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 -mb-[16px] flex w-full shrink-0 items-center gap-[16px] bg-white pb-[16px]">
      <BackButton onClick={onBack} label={`Back from ${title}`} listen />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <h2 className="text-[20px] font-medium leading-[1.2] text-black">{title}</h2>
        <p className="text-[12px] leading-[1.2] text-[#8b8b8b]">{subtitle}</p>
      </div>
      {action}
    </div>
  )
}
