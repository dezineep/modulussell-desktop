// The one initials circle for people (team, customers, delivery partners). `children` replaces the initials (an icon).
import type { ReactNode } from 'react'

/** "Rohan Tewari" → RT; a trailing "(You)" is ignored. */
export const initials = (name: string) => name.replace(/\(.*\)/, '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()

const SIZE = { sm: 'size-[32px] text-body-small', md: 'size-[40px] text-body-medium', lg: 'size-[48px] text-body-large' }

export default function Avatar({ name, size = 'sm', children, className = '' }: { name: string; size?: keyof typeof SIZE; children?: ReactNode; className?: string }) {
  return (
    <span title={name} className={`flex shrink-0 items-center justify-center rounded-full bg-primary-90 font-medium leading-none text-brand ${SIZE[size]} ${className}`}>
      {children ?? initials(name)}
    </span>
  )
}
