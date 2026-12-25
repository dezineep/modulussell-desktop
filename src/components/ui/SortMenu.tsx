// The one "Sort By" of every list: icon and words, or the white pill on a card (`pill`). The list melts into its new order.
import { melt } from './fade'
import PeriodMenu from './PeriodMenu'

const ICON = '/figma/06f78f89-dde9-48c1-ab78-a20b56677a8e.svg'

/** `names`: every order in turn; a "default" one reads "Sort By" until another is picked. */
export default function SortMenu<T extends string>({ value, names, onChange, pill }: { value: T; names: Record<T, string>; onChange: (v: T) => void; pill?: boolean }) {
  return (
    <PeriodMenu value={value} options={Object.keys(names) as T[]} names={{ ...names, default: 'Default order' }} onChange={v => melt(() => onChange(v))}
      trigger={pill ? undefined : <>
        <img alt="" className="block size-[18px]" src={ICON} />
        <span className="font-medium leading-[1.1] text-brand text-body-medium tracking-[-0.42px] whitespace-nowrap">{names[value]}</span>
      </>} />
  )
}
