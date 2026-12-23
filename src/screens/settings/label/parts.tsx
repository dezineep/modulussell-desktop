// Small layout pieces shared by the Label design tabs.
import type { ReactNode } from 'react'

/** White card with a title and one line under it. */
export function Card({ title, sub, action, children }: { title: string; sub?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex w-full flex-col gap-[16px] rounded-[15px] border border-[#e4e4e4] p-[16px]">
      <div className="flex items-center gap-[16px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <h3 className="text-[16px] font-medium leading-[1.2] text-black">{title}</h3>
          {sub && <p className="text-[12px] leading-[1.4] text-[#757575]">{sub}</p>}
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
        <p className="text-[14px] font-medium leading-[1.2] text-[#2b2b2b]">{title}</p>
        {sub && <p className="text-[12px] leading-[1.2] text-[#757575]">{sub}</p>}
      </div>
      {children}
    </div>
  )
}

/** A picture of the setting beside its controls. */
export const WithPicture = ({ picture, children }: { picture: ReactNode; children: ReactNode }) => (
  <div className="flex w-full items-stretch gap-[16px]">
    <div className="flex w-[200px] shrink-0 items-center justify-center rounded-[12px] bg-[#f4f4f8] p-[16px]">{picture}</div>
    <div className="flex min-w-0 flex-1 flex-col justify-center gap-[16px]">{children}</div>
  </div>
)
