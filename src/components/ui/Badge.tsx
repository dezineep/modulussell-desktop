// Badge (Figma "Badge" in New Order rows / bill lines): 20px tall, r6, 10px Medium.
export type BadgeTone = 'navy' | 'amber' | 'grey' | 'green' | 'red'
const TONE: Record<BadgeTone, string> = {
  navy: 'bg-[#e9e9f4] text-[#261f8e]',
  amber: 'bg-[#fff7e8] text-[#9a6200]',
  grey: 'bg-[#efefef] text-[#5f5f5f]',
  green: 'bg-[rgba(30,142,62,0.1)] text-[#1e8e3e]',
  red: 'bg-[rgba(217,54,62,0.1)] text-[#d9363e]',
}
export default function Badge({ tone = 'grey', children }: { tone?: BadgeTone; children: string }) {
  return <span className={`flex h-[20px] shrink-0 items-center rounded-[6px] px-[8px] text-[10px] font-medium leading-[11px] whitespace-nowrap ${TONE[tone]}`}>{children}</span>
}
