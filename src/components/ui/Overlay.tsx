import { guardClose } from './discardGuard'

// Pop-up dim overlay (Figma "Overlay" rectangle: #000 at 60%), covering the 1440-wide Stage.
export default function Overlay({ onClick, className = '' }: { onClick?: () => void; className?: string }) {
  return <div data-overlay onClick={onClick ? e => guardClose(e.currentTarget, onClick) : undefined} className={`absolute inset-0 bg-[rgba(0,0,0,0.6)] fade-in ${className}`} />
}
