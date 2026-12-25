// Badge (New Order rows / bill lines): 24px tall, r8, 12px Medium (enlarged from Figma 20/10px for legibility).
type BadgeTone = 'navy' | 'amber' | 'grey' | 'green' | 'red'
const TONE: Record<BadgeTone, string> = {
  navy: 'bg-badge-navy text-badge-navy-label',
  amber: 'bg-badge-amber text-badge-amber-label',
  grey: 'bg-badge-grey text-badge-grey-label',
  green: 'bg-badge-green/10 text-badge-green',
  red: 'bg-badge-red/10 text-badge-red',
}
/** `onTint`: the row behind is lavender (selected), so the badge turns white with a light ring to stay visible.
 *  `onClick`: a badge that opens something ("2 variants"). */
export default function Badge({ tone = 'grey', children, onTint, title, onClick }: { tone?: BadgeTone; children: string; onTint?: boolean; title?: string; onClick?: () => void }) {
  const cls = onTint ? `bg-surface shadow-[inset_0_0_0_1px_var(--color-primary-180)] ${TONE[tone].split(' ').find(c => c.startsWith('text-'))}` : TONE[tone]
  const Tag = onClick ? 'button' : 'span'
  return <Tag title={title} onClick={onClick} className={`${onClick ? 'press cursor-pointer hover:shadow-[inset_0_0_0_1px_var(--color-brand)] ' : ''}flex h-[24px] min-w-0 shrink items-center rounded-[8px] px-[8px] text-body-small font-medium leading-[14px] whitespace-nowrap ${cls}`}><span className="truncate">{children}</span></Tag>
}
