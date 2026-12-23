/** Numbered steps, one short line each (Connect phone, scanner page). */
export default function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="m-0 flex w-full list-none flex-col gap-[8px] p-0">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-[8px] text-[14px] leading-[24px] text-[#2b2b2b]">
          <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full bg-[rgba(38,31,142,0.1)] text-[12px] font-medium text-[#261f8e]">{i + 1}</span>{s}
        </li>
      ))}
    </ol>
  )
}
