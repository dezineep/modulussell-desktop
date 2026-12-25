// The one list of people: avatar (or a radio…) · name over a grey line · actions on the right, dotted line between rows.
// Used by Team, Assign delivery partner and the customer bulk pop-ups.
import type { ReactNode } from 'react'
import Avatar from './Avatar'
import DottedLine from './DottedLine'

export function PersonRow({ name, sub, leading, right }: {
  name: string; sub?: ReactNode; /** replaces the avatar; null = nothing */ leading?: ReactNode; right?: ReactNode
}) {
  return (
    <div className="flex w-full items-center gap-[16px] py-[8px] text-left">
      {leading === undefined ? <Avatar name={name} size="md" /> : leading}
      <div className="flex min-w-0 flex-1 flex-col gap-[4px] leading-[1.2]">
        <p className="truncate text-body-medium font-medium text-primary">{name}</p>
        {sub != null && <div className="flex items-center gap-[8px] text-body-small text-tertiary">{sub}</div>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-[8px]">{right}</div>}
    </div>
  )
}

export default function PersonList<T>({ items, id, row }: { items: T[]; id: (x: T) => string; row: (x: T) => ReactNode }) {
  return <>{items.map((x, i) => <div key={id(x)} className="w-full">{i > 0 && <DottedLine />}{row(x)}</div>)}</>
}
