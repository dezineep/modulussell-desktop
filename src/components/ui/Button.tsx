// PG/Button (Figma component set "PG/Button"): Primary / Secondary / Danger (+ Disabled via `disabled`).
// size "lg" = footer button 16/32 padding, 51px tall; "md" = in-body 10/20 padding (41px).
// Pass `icon` alone (no children) for the round 51×51 icon button (e.g. Download / Print in 04b).
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Keys, NavyKeys } from './Kbd'

type ButtonVariant = 'primary' | 'secondary' | 'danger'
type ButtonSize = 'lg' | 'md'

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** icon src (18×18) shown before the label, or alone for an icon-only button */
  icon?: string
  /** stretch to fill a flex row (flex-1) */
  fill?: boolean
  /** its keyboard shortcut, shown as caps after the label ("Ctrl Enter", "Esc") */
  keys?: string
  children?: ReactNode
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-[#261f8e] text-white',
  secondary: 'bg-white shadow-[inset_0_0_0_1px_#261f8e] text-[#261f8e]', // inside stroke keeps 51px
  danger: 'bg-[#e20013] text-white', // Figma PG/Button danger
}

export default function Button({ variant = 'primary', size = 'lg', icon, fill, keys, disabled, className = '', children, type = 'button', ...rest }: ButtonProps) {
  const iconOnly = icon && children == null
  const pad = iconOnly
    ? (size === 'lg' ? 'size-[51px] p-[15px]' : 'size-[41px] p-[10px]')
    : (size === 'lg' ? 'px-[32px] py-[16px]' : 'px-[20px] py-[10px]')
  const look = disabled ? 'bg-[#d9d9de] text-white' : VARIANT[variant]
  return (
    <button type={type} disabled={disabled} {...rest}
      className={`flex gap-[8px] items-center justify-center rounded-[30px] overflow-clip cursor-pointer press disabled:cursor-default ${fill ? 'flex-[1_0_0] min-w-px' : 'shrink-0'} ${pad} ${look} ${className}`}>
      {icon && <img alt="" className="block size-[18px] shrink-0" src={icon} />}
      {children != null && <span className={`font-medium whitespace-nowrap ${size === 'lg' ? 'leading-[19px] text-[16px] tracking-[-0.48px]' : 'leading-[18px] text-[14px] tracking-[-0.42px]'}`}>{children}</span>}
      {keys && children != null && (variant === 'secondary' && !disabled ? <Keys k={keys.split(' ')} /> : <NavyKeys k={keys} />)}
    </button>
  )
}
