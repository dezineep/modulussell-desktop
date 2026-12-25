// A photo going from the phone to the computer. `part` (0 to 1) moves it with the real progress; without it the photo keeps
// flying over, as a hint. `done`: green tick on the computer.
const INK = '#2A2580', MID = '#9A96EC', PALE = '#E4E2FB'
const FROM = 30, TO = 156 // middle of the phone, middle of the computer's screen

/** A photo that did not get through. */
export const PhotoAlert = () => (
  <svg aria-hidden width="48" height="48" viewBox="0 0 48 48" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0">
    <rect x="4" y="6" width="34" height="32" rx="7" fill={PALE} />
    <circle cx="28" cy="15" r="3" fill={MID} stroke="none" />
    <path d="m5 32 9-9 12 12M21 30l5-5 11 9" />
    <circle cx="36" cy="35" r="10.5" fill="#E20013" stroke="#fff" strokeWidth="2" />
    <path d="M36 30.5v5M36 39.5h.01" stroke="#fff" strokeWidth="2.4" />
  </svg>
)

export default function PhotoArt({ part, done, width = 200 }: { part?: number; done?: boolean; width?: number }) {
  const x = FROM + (TO - FROM) * (done ? 1 : part ?? 0)
  return (
    <svg aria-hidden width={width} height={width * 0.44} viewBox="0 0 200 88" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0">
      <ellipse cx="30" cy="83" rx="22" ry="2.5" fill="#CFCCF3" stroke="none" />
      <ellipse cx="156" cy="83" rx="38" ry="2.5" fill="#CFCCF3" stroke="none" />
      <path className="ill-twinkle origin-center [transform-box:fill-box]" d="M90 12h6M93 9v6M108 70h4M110 68v4" stroke="#CFCCF3" />
      <path d="M56 42h56" stroke={MID} strokeDasharray="1 7" />
      <rect x="13" y="12" width="34" height="66" rx="8" fill={MID} />
      <rect x="17" y="18" width="26" height="50" rx="3" fill={PALE} />
      <path d="M27 73h6" />
      <rect x="122" y="20" width="68" height="48" rx="6" fill={MID} />
      <rect x="127" y="25" width="58" height="38" rx="2" fill={PALE} />
      <path d="M114 72h84l-4 6h-76Z" fill={MID} />
      <g className={part == null && !done ? 'photo-fly' : 'transition-transform duration-300 ease-out'} style={{ transform: `translateX(${x - FROM}px)` }}>
        <rect x="16" y="29" width="28" height="26" rx="5" fill="#fff" />
        <circle cx="36" cy="37" r="2.5" fill={MID} strokeWidth="1.2" />
        <path d="m17 49 7-7 9 9M29 47l4-4 10 8" strokeWidth="1.4" />
      </g>
      {done && <g className="add-in origin-center [transform-box:fill-box]"><circle cx="186" cy="24" r="10" fill="#009A0B" stroke="#fff" strokeWidth="2.5" /><path d="m181.5 24.3 3 3 6-6.2" stroke="#fff" strokeWidth="2.2" /></g>}
    </svg>
  )
}
