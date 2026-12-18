// The one checkbox for the whole app — Figma Checkbox 5337:117229 (off), 5337:117166 (on), 5337:117084 (mixed).
import type { MouseEvent } from 'react'

export type CheckValue = boolean | 'mixed'
const SRC = { false: '/icons/checkbox-off.svg', true: '/icons/checkbox-on.svg', mixed: '/icons/checkbox-mixed.svg' }

export default function Checkbox({ value, onChange, size = 18 }: { value: CheckValue; onChange?: () => void; size?: number }) {
  const click = (e: MouseEvent) => { e.stopPropagation(); onChange?.() }
  return (
    <button type="button" role="checkbox" aria-checked={value} onClick={click} className="flex shrink-0" style={{ width: size, height: size }}>
      <img key={String(value)} alt="" className={`block size-full ${value ? 'check-in' : ''}`} src={SRC[String(value) as keyof typeof SRC]} />
    </button>
  )
}
