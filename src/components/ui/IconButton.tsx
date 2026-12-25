// Round icon button: the lavender 42px pill used in pop-up headers and cards (Close, More, Copy…), with an optional key cap.
import type { ReactNode } from 'react'
import Kbd from './Kbd'

export default function IconButton({ label, icon, onClick, keys, tint = 0.1, danger }: {
  label: string
  /** an image path or an inline svg */
  icon: string | ReactNode
  onClick?: () => void
  keys?: string
  tint?: number
  /** red warning pill (Cancel order) */
  danger?: boolean
}) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} style={{ background: danger ? 'color-mix(in srgb, var(--color-danger-570) 10%, transparent)' : `color-mix(in srgb, var(--color-brand) ${tint * 100}%, transparent)` }}
      className={`press flex h-[42px] shrink-0 items-center justify-center gap-[8px] rounded-[50px] transition-[filter] hover:brightness-95 ${keys ? 'px-[16px]' : 'w-[42px]'}`}>
      {typeof icon === 'string' ? <img alt="" className="block size-[20px]" src={icon} /> : icon}
      {keys && <Kbd>{keys}</Kbd>}
    </button>
  )
}

/** Shared row-level danger delete button (used in list tables when multi-select is inactive). */
export function DeleteIconButton({
  label = 'Delete',
  onClick,
  size = 'sm',
  shortcut,
  shortcutOn = false,
  onPhoto,
  className = '',
}: {
  label?: string
  onClick: () => void
  size?: 'sm' | 'md'
  shortcut?: string
  shortcutOn?: boolean
  /** white with a red ring, so it stays clear on a picture */
  onPhoto?: boolean
  className?: string
}) {
  const dim = size === 'md' ? 'size-[38px]' : 'size-[32px]'
  const iconDim = size === 'md' ? 'size-[18px]' : 'size-[16px]'
  const tip = shortcut ? `${label} (${shortcut})` : label
  const button = (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={label}
      title={tip}
      className={`press flex ${dim} ${onPhoto ? 'border border-danger-570 bg-surface' : 'bg-danger-570/10'} shrink-0 items-center justify-center rounded-[50px] transition-[filter] hover:brightness-95 cursor-pointer ${className}`}
    >
      <img alt="" className={`block ${iconDim}`} src="/icons/trash.svg" />
    </button>
  )
  if (!shortcut) return button
  return (
    <span className="relative flex">
      {button}
      {shortcutOn && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-[4px] -top-[8px] flex h-[16px] min-w-[16px] items-center justify-center rounded-[4px] bg-brand px-[4px] text-caption font-medium leading-none text-inverse"
        >
          {shortcut}
        </span>
      )}
    </span>
  )
}
