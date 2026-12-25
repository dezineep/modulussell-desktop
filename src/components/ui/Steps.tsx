/** Numbered steps, one short line each (Connect phone, scanner page). */
export default function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="m-0 flex w-full list-none flex-col gap-[8px] p-0">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-[8px] text-body-medium leading-[24px] text-default">
          <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full bg-brand/10 text-body-small font-medium text-brand">{i + 1}</span>{s}
        </li>
      ))}
    </ol>
  )
}
