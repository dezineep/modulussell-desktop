// PG/Button (Figma component set "PG/Button"): Primary / Secondary / Danger / Stop, red outline (+ Disabled via `disabled`).
// size "lg" = page button 16/32 padding, 51px tall; "md" = 10/20 padding (41px).
// Inside every pop-up / bottom sheet the default is "md" (SheetButtons): no big buttons in sheets.
// Pass `icon` alone (no children) for the round 51×51 icon button; add `keys` and it becomes a compact icon + key pill.
import { createContext, useContext, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Keys, NavyKeys } from './Kbd'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'stop'
type ButtonSize = 'lg' | 'md'
const SizeContext = createContext<ButtonSize>('lg')
/** Wrap a pop-up / sheet: Buttons inside default to the medium size. */
export const SheetButtons = ({ children }: { children: ReactNode }) => <SizeContext.Provider value="md">{children}</SizeContext.Provider>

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
  primary: 'bg-button-primary text-button-label',
  secondary: 'bg-surface shadow-[inset_0_0_0_1px_var(--color-button-outline)] text-button-outline', // inside stroke keeps 51px
  danger: 'bg-button-danger text-button-label', // Figma PG/Button danger
  stop: 'bg-surface shadow-[inset_0_0_0_1px_var(--color-button-danger)] text-button-danger', // Disconnect
}

export default function Button({ variant = 'primary', size: sizeProp, icon, fill, keys, disabled, className = '', children, type = 'button', ...rest }: ButtonProps) {
  const inherited = useContext(SizeContext)
  const size = sizeProp ?? inherited
  const iconOnly = icon && children == null && !keys
  const pad = iconOnly
    ? (size === 'lg' ? 'size-[51px] p-[15px]' : 'size-[41px] p-[10px]')
    : children == null // icon + key cap: compact pill
    ? (size === 'lg' ? 'px-[16px] py-[16px]' : 'px-[16px] py-[10px]')
    : (size === 'lg' ? 'px-[32px] py-[16px]' : 'px-[20px] py-[10px]')
  const look = disabled ? 'bg-button-disabled text-button-label' : VARIANT[variant]
  return (
    <button data-primary={variant === 'primary' || undefined} type={type} disabled={disabled} {...rest}
      className={`flex gap-[8px] items-center justify-center rounded-[30px] overflow-clip cursor-pointer press disabled:cursor-default ${fill ? 'flex-[1_0_0] min-w-px' : 'shrink-0'} ${pad} ${look} ${className}`}>
      {icon && <img alt="" className="block size-[18px] shrink-0" src={icon} />}
      {children != null && <span className={`font-medium whitespace-nowrap ${size === 'lg' ? 'leading-[19px] text-body-large tracking-[-0.48px]' : 'leading-[18px] text-body-medium tracking-[-0.42px]'}`}>{children}</span>}
      {keys && (children != null || icon) && ((variant === 'secondary' || variant === 'stop') && !disabled ? <Keys k={keys.split(' ')} /> : <NavyKeys k={keys} />)}
    </button>
  )
}
