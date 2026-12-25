// Small layout pieces shared by the Label design tabs.
import type { ReactNode } from 'react'

/** White card with a title and one line under it. */
export function Card({ title, sub, action, children }: { title: string; sub?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex w-full flex-col gap-[16px] rounded-[15px] border border-default p-[16px]">
      <div className="flex items-center gap-[16px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h3 className="text-body-large font-medium leading-[1.2] text-black">{title}</h3>
          {sub && <p className="text-body-small leading-[1.4] text-tertiary">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** A setting: words on the left, control on the right. */
export function Row({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[40px] w-full items-center justify-between gap-[16px]">
      <div className="flex min-w-0 flex-col gap-[4px]">
        <p className="text-body-medium font-medium leading-[1.2] text-default">{title}</p>
        {sub && <p className="text-body-small leading-[1.2] text-tertiary">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

/** A picture of the setting beside its controls. */
export const WithPicture = ({ picture, children }: { picture: ReactNode; children: ReactNode }) => (
  <div className="flex w-full items-stretch gap-[16px]">
    <div className="flex w-[200px] shrink-0 items-center justify-center rounded-[12px] bg-surface-subtle p-[16px]">{picture}</div>
    <div className="flex min-w-0 flex-1 flex-col justify-center gap-[16px]">{children}</div>
  </div>
)
