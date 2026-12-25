// A labelled number in mm. ↑ ↓ change it by half a millimetre. Empty gives `null` (Auto) when allowed, else the lowest value.
import { useState } from 'react'
import { TextField } from '../../../components/ui/Field'

export default function MmField({ label, value, onChange, onFocus, max, min = 0, step = 0.5, auto, unit = 'mm' }: {
  label: string; value: number | null; onChange: (v: number | null) => void; onFocus?: (on: boolean) => void
  max: number; min?: number; step?: number; unit?: string
  /** placeholder shown while empty, e.g. "Auto" */ auto?: string
}) {
  const [typing, setTyping] = useState<string | null>(null) // keeps "0." and an empty box while typing
  const send = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n * 10) / 10)))
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
      <span className="truncate text-body-medium font-medium leading-[1.2] text-secondary">{label}</span>
      <TextField value={typing ?? (value == null ? '' : String(value))} placeholder={auto} suffix={<span className="text-body-medium text-tertiary">{unit}</span>}
        onChange={t => {
          const v = t.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 5)
          setTyping(v)
          if (v === '') { if (auto) onChange(null) } else if (!isNaN(Number(v)) && Number(v) >= min) send(Number(v))
        }}
        inputProps={{
          inputMode: 'decimal', 'aria-label': label,
          onFocus: e => { e.target.select(); onFocus?.(true) },
          onBlur: () => { if (typing != null && !(auto && typing === '')) send(Number(typing) || 0); setTyping(null); onFocus?.(false) },
          onKeyDown: e => {
            const s = e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0
            if (!s) return
            e.preventDefault(); e.stopPropagation(); setTyping(null); send((value ?? 0) + s)
          },
        }} />
    </div>
  )
}
