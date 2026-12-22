// Badge (New Order rows / bill lines): 24px tall, r8, 12px Medium (enlarged from Figma 20/10px for legibility).
type BadgeTone = 'navy' | 'amber' | 'grey' | 'green' | 'red'
const TONE: Record<BadgeTone, string> = {
  navy: 'bg-[#e9e9f4] text-[#261f8e]',
  amber: 'bg-[#fff7e8] text-[#9a6200]',
  grey: 'bg-[#ebebeb] text-[#424242]',
  green: 'bg-[rgba(30,142,62,0.1)] text-[#1e8e3e]',
  red: 'bg-[rgba(217,54,62,0.1)] text-[#d9363e]',
}
/** `onTint`: the row behind is lavender (selected), so the badge turns white with a light ring to stay visible.
 *  `onClick`: a badge that opens something ("2 variants"). */
export default function Badge({ tone = 'grey', children, onTint, title, onClick }: { tone?: BadgeTone; children: string; onTint?: boolean; title?: string; onClick?: () => void }) {
  const cls = onTint ? `bg-white shadow-[inset_0_0_0_1px_#d6d4e8] ${TONE[tone].split(' ').find(c => c.startsWith('text-'))}` : TONE[tone]
  const Tag = onClick ? 'button' : 'span'
  return <Tag title={title} onClick={onClick} className={`${onClick ? 'press cursor-pointer hover:shadow-[inset_0_0_0_1px_#261f8e] ' : ''}flex h-[24px] min-w-0 shrink items-center rounded-[8px] px-[8px] text-[12px] font-medium leading-[14px] whitespace-nowrap ${cls}`}><span className="truncate">{children}</span></Tag>
}
