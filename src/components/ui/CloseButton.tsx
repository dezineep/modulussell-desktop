// Close — the lavender 42px pill with the close icon and its Esc cap, used in every pop-up and sheet header.
import Kbd from './Kbd'

export default function CloseButton({ onClick, tint = 0.1 }: { onClick: () => void; tint?: number }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" style={{ background: `rgba(38,31,142,${tint})` }}
      className="press flex h-[42px] shrink-0 items-center justify-center gap-[8px] rounded-[50px] px-[16px] transition-[filter] hover:brightness-95">
      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" className="block size-[20px]">
        <path d="M14.5581 4.55811C14.8022 4.31403 15.1978 4.31403 15.4419 4.55811C15.686 4.80218 15.686 5.19782 15.4419 5.44189L10.8838 10L15.4419 14.5581C15.686 14.8022 15.686 15.1978 15.4419 15.4419C15.1978 15.686 14.8022 15.686 14.5581 15.4419L10 10.8838L5.44189 15.4419C5.19782 15.686 4.80218 15.686 4.55811 15.4419C4.31403 14.8022 4.31403 14.8022 4.55811 14.5581L9.11621 10L4.55811 5.44189C4.31403 5.19782 4.31403 4.80218 4.55811 4.55811C4.80218 4.31403 5.19782 4.31403 5.44189 4.55811L10 9.11621L14.5581 4.55811Z" fill="#261F8E" />
      </svg>
      <Kbd>Esc</Kbd>
    </button>
  )
}
