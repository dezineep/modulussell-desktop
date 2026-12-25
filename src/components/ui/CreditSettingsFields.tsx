// Shared Credit Settings controls (used in both 18g Credit settings modal and 18a5 Add new customer -> Credit).
import { useEffect, useRef } from 'react'
import Toggle from './Toggle'
import { Keys } from './Kbd'
import { TextField } from './Field'

export type CreditConfig = {
  enabled: boolean
  limit: number | null // null = No limit
  settleDay: number // 1..28
  whatsappReminder: boolean
}

const LIMIT_PRESETS: { label: string; value: number | null }[] = [
  { label: '₹2,000', value: 2000 },
  { label: '₹5,000', value: 5000 },
  { label: '₹10,000', value: 10000 },
  { label: 'No limit', value: null },
]

export const ordinalDay = (d: number) => {
  if (d >= 11 && d <= 13) return `${d}th`
  const rem = d % 10
  return `${d}${rem === 1 ? 'st' : rem === 2 ? 'nd' : rem === 3 ? 'rd' : 'th'}`
}

const fmtRupees = (n: number) => `₹${n.toLocaleString('en-IN')}`

export default function CreditSettingsFields({
  customerName,
  value,
  onChange,
}: {
  customerName: string
  value: CreditConfig
  onChange: (next: CreditConfig) => void
}) {
  const name = customerName.trim() || 'this customer'
  const ord = ordinalDay(value.settleDay)
  const limitInput = value.limit == null ? '' : value.limit.toLocaleString('en-IN')

  const patch = (p: Partial<CreditConfig>) => onChange({ ...value, ...p })

  // Alt O turns Sell on credit on/off · Alt R the WhatsApp reminder (physical key, so Mac ⌥ works).
  // Only while these fields are on screen in the top-most pop-up.
  const root = useRef<HTMLDivElement>(null)
  const live = useRef({ value, patch })
  live.current = { value, patch }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || !root.current?.offsetParent) return
      const dialogs = document.querySelectorAll('[role="dialog"], [aria-modal]')
      if (dialogs.length && !dialogs[dialogs.length - 1].contains(root.current)) return
      const { value: v, patch: p } = live.current
      if (e.code === 'KeyO') { e.preventDefault(); p({ enabled: !v.enabled }) }
      else if (e.code === 'KeyR' && v.enabled) { e.preventDefault(); p({ whatsappReminder: !v.whatsappReminder }) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <div ref={root} className="flex flex-col gap-[20px] w-full">
      {/* Sell on credit toggle */}
      <div className="flex items-center justify-between gap-[12px] w-full">
        <div className="flex flex-col gap-[2px] min-w-0">
          <p className="font-medium text-body-medium text-primary leading-[1.2]">Sell on credit</p>
          <p className="font-normal text-body-small text-tertiary leading-[1.3]">
            Let {name} buy now and pay later
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-[8px]">
          <Keys k={['Alt', 'O']} />
          <Toggle on={value.enabled} onChange={enabled => patch({ enabled })} />
        </div>
      </div>

      <div className={`flex flex-col gap-[20px] w-full transition-opacity ${value.enabled ? '' : 'opacity-45 pointer-events-none'}`}>
        {/* Credit limit */}
        <div className="flex flex-col gap-[8px] w-full">
          <p className="font-medium text-body-medium text-primary leading-[1.2]">Credit limit</p>
          <TextField
            value={limitInput}
            prefix={value.limit != null ? '₹' : undefined}
            placeholder="No limit"
            inputProps={{ inputMode: 'numeric' }}
            onChange={raw => {
              const digits = raw.replace(/\D/g, '')
              patch({ limit: digits ? Number(digits) : null })
            }}
          />
          <div className="flex flex-wrap gap-[8px] pt-[2px]">
            {LIMIT_PRESETS.map(p => {
              const on = value.limit === p.value
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => patch({ limit: p.value })}
                  className={`press px-[14px] py-[6px] rounded-full text-body-small-plus font-medium transition-colors cursor-pointer ${
                    on
                      ? 'bg-brand text-inverse'
                      : 'bg-brand/5 text-brand hover:bg-brand/10'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
          <p className="font-normal text-body-small text-tertiary leading-[1.3]">
            {value.limit != null
              ? `When a new bill would cross ${fmtRupees(value.limit)}, Sell asks before giving more credit.`
              : 'Unlimited credit allowed without limit warnings.'}
          </p>
        </div>

        {/* Settles on day of every month */}
        <div className="flex flex-col gap-[8px] w-full">
          <p className="font-medium text-body-medium text-primary leading-[1.2]">Settles on (day of every month)</p>
          <div className="grid grid-cols-7 gap-[8px] w-full pr-[2px]">
            {Array.from({ length: 28 }, (_, i) => i + 1).map(day => {
              const active = value.settleDay === day
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => patch({ settleDay: day })}
                  className={`press flex items-center justify-center w-full min-w-0 h-[38px] rounded-[12px] border text-body-small-plus font-medium text-center leading-none transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand border-brand text-inverse'
                      : 'bg-surface border-default text-default hover:border-brand'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
          <p className="font-normal text-body-small text-tertiary leading-[1.3]">
            Bills given on credit are due on the {ord} of the next month. After that they show as overdue.
          </p>
        </div>

        {/* WhatsApp reminder */}
        <div className="flex items-center justify-between gap-[12px] w-full">
          <div className="flex flex-col gap-[2px] min-w-0">
            <p className="font-medium text-body-medium text-primary leading-[1.2]">WhatsApp reminder</p>
            <p className="font-normal text-body-small text-tertiary leading-[1.3]">
              Send {name} a reminder 2 days before the {ord}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-[8px]">
            <Keys k={['Alt', 'R']} />
            <Toggle on={value.whatsappReminder} onChange={whatsappReminder => patch({ whatsappReminder })} />
          </div>
        </div>
      </div>
    </div>
  )
}
