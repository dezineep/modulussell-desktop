// The one initials circle for people (team, customers, delivery partners). `children` replaces the initials (an icon).
import type { ReactNode } from 'react'

/** "Rohan Tewari" → RT; a trailing "(You)" is ignored. */
export const initials = (name: string) => name.replace(/\(.*\)/, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const SIZE = { sm: 'size-[32px] text-[12px]', md: 'size-[40px] text-[14px]', lg: 'size-[48px] text-[16px]' }

export default function Avatar({ name, size = 'sm', children, className = '' }: { name: string; size?: keyof typeof SIZE; children?: ReactNode; className?: string }) {
  return (
    <span title={name} className={`flex shrink-0 items-center justify-center rounded-full bg-[#ecebf6] font-medium leading-none text-[#261f8e] ${SIZE[size]} ${className}`}>
      {children ?? initials(name)}
    </span>
  )
}
