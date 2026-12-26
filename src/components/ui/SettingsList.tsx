// The one settings list: a titled card with rows that open something, or rows with a switch.
// Settings, Store info and Help all use these. Rows are 64px tall; put <DottedLine /> between them.
import type { ReactNode } from 'react'
import Toggle, { BuyToggle } from './Toggle'

export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-[8px]">
      <p className="text-body-medium font-medium leading-[1.2] text-secondary">{title}</p>
      <div className="flex w-full flex-col rounded-[16px] border border-default bg-surface px-[16px] py-[4px]">{children}</div>
    </div>
  )
}

const Words = ({ title, sub, buy, wrap }: { title: string; sub?: string; buy?: boolean; wrap?: boolean }) => (
  <span className={`flex grow flex-col gap-[4px] leading-[1.2] ${sub ? 'min-w-0 basis-0' : 'shrink-0'}`}>
    <span className={`text-body-large font-medium tracking-[-0.32px] ${buy ? 'text-buy' : 'text-ink'}`}>{title}</span>
    {sub && <span className={`text-body-small text-muted ${wrap ? '' : 'truncate'}`}>{sub}</span>}
  </span>
)

/** opens a page or pop-up. `icon`: an image path, or a node for the coloured BUY mark (`buy` colours the title too); `value`: what is set now, shown before the arrow; `out`: opens outside Sell */
export function SettingsRow({ icon, title, sub, value, buy, out, onClick }: { icon: ReactNode; title: string; sub?: string; value?: ReactNode; buy?: boolean; out?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="-mx-[8px] flex min-h-[64px] cursor-pointer items-center gap-[8px] rounded-[12px] px-[8px] py-[8px] text-left transition-colors hover:bg-neutral-30">
      {typeof icon === 'string' ? <img alt="" src={icon} className="size-[24px] shrink-0" /> : icon}
      <Words title={title} sub={sub} buy={buy} />
      {value && <span className="min-w-0 max-w-[160px] truncate text-body-small-plus text-secondary">{value}</span>}
      <img alt="" src={out ? '/figma/st-d93096272beb4fd4.svg' : '/figma/st-8d46db565dbc9104.svg'} className="size-[24px] shrink-0" />
    </button>
  )
}

/** `buy`: the red BUY switch, named by `label` */
export function SettingsToggle({ icon, title, sub, on, onChange, buy, label = title }: { icon: ReactNode; title: string; sub?: string; on: boolean; onChange: (v: boolean) => void; buy?: boolean; label?: string }) {
  return (
    <div className="flex min-h-[64px] w-full items-center gap-[8px] py-[8px]">
      {typeof icon === 'string' ? <img alt="" src={icon} className="size-[24px] shrink-0" /> : icon}
      <Words wrap title={title} sub={sub} />
      {buy ? <BuyToggle on={on} label={label} onChange={onChange} /> : <Toggle on={on} onChange={onChange} />}
    </div>
  )
}
