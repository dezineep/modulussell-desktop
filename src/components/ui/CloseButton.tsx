// Close (Esc) — the lavender 60×42 pill with the close icon, used in every pop-up and sheet header.
export default function CloseButton({ onClick, tint = 0.1 }: { onClick: () => void; tint?: number }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" style={{ background: `rgba(38,31,142,${tint})` }}
      className="press flex h-[42px] w-[60px] shrink-0 items-center justify-center rounded-[50px] p-[8px] transition-[filter] hover:brightness-95">
      <img alt="" className="block size-[20px]" src="/icons/close-pill.svg" />
    </button>
  )
}
