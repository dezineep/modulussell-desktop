// Picture for scanning, one for each state: nothing connected (phone and scanner asleep), the phone app, or a barcode scanner.
// `live` = it can scan now (red beam) · `done` = a barcode was read (green tick).
const INK = '#2A2580', MID = '#9A96EC', PALE = '#E4E2FB', RED = '#F06262'
/** each part moves about its own centre, not the picture's corner */
const OWN = '[transform-box:fill-box] origin-center', BEAM = `ill-card-pulse ${OWN}`, SPARK = `ill-twinkle ${OWN}`

const Bars = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <path d={`M${x} ${y}v${h}M${x + 3.5} ${y}v${h}M${x + 10} ${y}v${h}M${x + 16} ${y}v${h}`} strokeWidth="1.4" />
)
/** 63 × 60 */
const Scanner = ({ at, asleep }: { at: string; asleep?: boolean }) => (
  <g transform={at} strokeWidth="2.6">
    <path d="M33 21.8 45 22.8 61 47.8C62.3 50.5 61.7 52.8 59 54.8L53 58.8C51 60.1 49 59.5 47 56.8L31 34.8Z" fill={MID} />
    <path d="M2 16.8 12 2.8C13.3.8 15.7.5 19 1.8L45 13.8C49 15.8 51 18.5 51 21.8 51 24.5 49.7 26.8 47 28.8L32 37.8C29.3 39.8 26.7 40.1 24 38.8L5 29.8C1 27.8 0 23.5 2 16.8Z" fill={PALE} />
    <path d="M2 16.8 20 25.8 16 35.8 5 29.8C1 27.8 0 23.5 2 16.8Z" fill={asleep ? MID : INK} />
    <path d="M24 11 39 18" stroke={MID} strokeWidth="4" />
  </g>
)

export default function ScanArt({ kind, live, done, size = 64 }: { kind: 'none' | 'phone' | 'scanner'; live?: boolean; done?: boolean; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0">
      <ellipse cx="32" cy="57" rx="21" ry="2.5" fill="#CFCCF3" stroke="none" />
      <path className={SPARK} d="M7 13h5M9.5 10.500v5M55 9h4M57 7v4" stroke="#CFCCF3" />
      {kind === 'none' && <>
        <rect x="10" y="14" width="22" height="41" rx="5" fill={MID} />
        <rect x="13" y="19" width="16" height="29" rx="2" fill={PALE} />
        <path d="M16.5 31.500q1.5 1.5 3 0M22.5 31.500q1.5 1.5 3 0M19.5 38h3M19.5 51.500h3" />
        <Scanner at="translate(35 28) scale(.38)" asleep />
        <path d="M37 19h4l-4 5h4M45 12h3l-3 4h3" stroke={MID} />
      </>}
      {kind === 'phone' && <>
        <rect x="19" y="7" width="27" height="49" rx="6" fill={MID} />
        <rect x="22" y="12" width="21" height="36" rx="2" fill={PALE} />
        <rect x="24" y="22" width="17" height="15" rx="2" fill="#fff" strokeWidth="1" />
        <Bars x={24.8} y={25} h={9} />
        <path d="M30.5 52h4" />
        {live && <path className={BEAM} d="M16 29.500h33" stroke={RED} strokeWidth="1.8" />}
      </>}
      {kind === 'scanner' && <>
        <rect x="7" y="38" width="28" height="18" rx="3" fill="#fff" />
        <Bars x={13} y={42} h={10} />
        {live && <path className={BEAM} d="M26 25 10 44h22Z" fill={RED} fillOpacity=".18" stroke="none" />}
        {live ? <path className={BEAM} d="M10 47h22" stroke={RED} strokeWidth="1.8" /> : <path d="M23 26 15 35M28 28 26 35" stroke={MID} strokeDasharray="2 3" />}
        <Scanner at="translate(22 6) scale(.6)" />
      </>}
      {done && <><circle cx="51" cy="48" r="8" fill="#009A0B" stroke="#fff" strokeWidth="2" /><path d="m47.5 48.2 2.4 2.4 4.6-4.8" stroke="#fff" strokeWidth="1.8" /></>}
    </svg>
  )
}
