// The one row separator: #E4E4E4 dashes, 8 on / 8 off (Figma 2499:15827). Never a solid line between rows.
export default function DottedLine({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`h-px w-full shrink-0 bg-[repeating-linear-gradient(90deg,#e4e4e4_0_8px,transparent_8px_16px)] ${className}`} />
}
