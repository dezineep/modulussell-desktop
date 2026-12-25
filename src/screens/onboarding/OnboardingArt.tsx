// Onboarding art. The hero is the house "Scene" illustration (Figma 3684:77785: shop, shutter, awning, parcel,
// payment card, switch), drawn at its 260×150 frame size and scaled up. `beat` follows the story bars and replays a
// 3 s act: Bill (shutter up, a bill prints) · Get paid (UPI QR scanned, ₹ coins) · Online order (phone + BUY
// notification) · Delivery (a scooter rides in, takes the parcel, drives off).
// Feature icons reuse the expense-category icon set (Figma 3381:52202), shown bare at 40px.
import './onboarding.css'

type Box = { inset: string; pad: string; src: string; className?: string }
const f = (n: string) => `/figma/on-${n}.svg`
const icon = (n: string) => `/figma/exp-ill-${n}.svg`
/** every picture above, for the first load (Onboarding.tsx) */
export const ART = [...['ground', 'shop', 'shutter', 'awning', 'parcel'].map(f), ...['tax', 'operational', 'marketing', 'transport'].map(icon)]
function L({ inset, pad, src, className = '' }: Box) {
  return (
    <div className={`absolute ${className}`} style={{ inset }}>
      <div className="absolute" style={{ inset: pad }}><img alt="" decoding="sync" src={src} className="block size-full max-w-none" /></div>
    </div>
  )
}

export function StoreScene({ scale = 1.4, beat }: { scale?: number; beat: number }) {
  const N = '#261f8e'
  return (
    <div aria-hidden className="relative" style={{ width: 260 * scale, height: 150 * scale }}>
      <div key={beat} data-beat={beat} className="on-scene absolute left-0 top-0 h-[150px] w-[260px] origin-top-left" style={{ transform: `scale(${scale})` }}>
        <L src={f('ground')} inset="83.33% 13.85% 16% 15%" pad="-100% -1.08% -200% -1.08%" />
        <div className="on-shop absolute inset-0">
          <L src={f('shop')} inset="15.33% 35.38% 17.33% 35.38%" pad="-0.74% -0.99%" />
          <div className="absolute left-[100px] top-[56px] size-[60px] overflow-clip">
            <L src={f('shutter')} inset="3.33% 0 43.33% 0" pad="-2.34% -1.25%" className="on-shutter" />
          </div>
          <L src={f('awning')} inset="20% 32.69% 60.67% 32.69%" pad="-2.59% -0.83%" className="on-awning" />
        </div>
        {/* Bill: a receipt prints above the shop */}
        <svg className="on-bill absolute left-[54px] top-[22px] w-[34px] overflow-visible" viewBox="0 0 34 44">
          <path d="M3 3h28v36l-4.7-3-4.6 3-4.7-3-4.6 3-4.7-3L3 39z" fill="#fff" stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
          <path className="on-line l1" d="M9 12h16" stroke="#c9c5f5" strokeWidth="2.4" strokeLinecap="round" />
          <path className="on-line l2" d="M9 19h11" stroke="#c9c5f5" strokeWidth="2.4" strokeLinecap="round" />
          <path className="on-line l3" d="M9 27h16" stroke="#f5b700" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <div className="on-parcel absolute inset-0">
          <L src={f('parcel')} inset="58.67% 67.69% 17.33% 17.31%" pad="-2.08% -1.92%" />
        </div>
        {/* Get paid: a UPI QR stand pops up, gets scanned, turns green */}
        <div className="on-qr absolute left-[190px] top-[76px] w-[40px]">
          <svg viewBox="0 0 40 48" className="block w-full overflow-visible">
            <path d="M8 46h24l-4-6H12z" fill="#c9c5f5" stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="2" y="1" width="36" height="40" rx="4" fill="#fff" stroke={N} strokeWidth="1.6" />
            <rect x="8" y="8" width="24" height="24" rx="2" fill="#e8e6ff" />
            {[[8, 8], [24, 8], [8, 24]].map(([x, y]) => <rect key={`${x}${y}`} x={x + 1} y={y + 1} width="6" height="6" rx="1" fill="none" stroke={N} strokeWidth="1.6" />)}
            <rect key="11-11" x="11" y="11" width="3" height="3" fill={N} /><rect key="17-11" x="17" y="11" width="3" height="3" fill={N} /><rect key="14-14" x="14" y="14" width="3" height="3" fill={N} /><rect key="11-17" x="11" y="17" width="3" height="3" fill={N} /><rect key="20-17" x="20" y="17" width="3" height="3" fill={N} /><rect key="17-20" x="17" y="20" width="3" height="3" fill={N} /><rect key="23-14" x="23" y="14" width="3" height="3" fill={N} /><rect key="20-23" x="20" y="23" width="3" height="3" fill={N} /><rect key="14-23" x="14" y="23" width="3" height="3" fill={N} />
            <rect x="12" y="35" width="16" height="3" rx="1.5" fill="#c9c5f5" />
            <rect className="on-scan" x="5" y="8" width="30" height="2" rx="1" fill="#14ae5c" />
            <g className="on-paid">
              <circle cx="20" cy="20" r="11" fill="#14ae5c" stroke="#fff" strokeWidth="2" />
              <path d="M15 20.5l3.5 3.5 6.5-7" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        </div>
        {/* Online order: a phone gets a BUY order (red badge) */}
        <div className="on-phone absolute left-[184px] top-[62px] w-[32px]">
          <svg viewBox="0 0 32 54" className="block w-full overflow-visible">
            <rect x="1" y="1" width="30" height="52" rx="6" fill="#fff" stroke={N} strokeWidth="1.6" />
            <rect x="4" y="6" width="24" height="40" rx="3" fill="#e8e6ff" />
            <rect x="12" y="48.5" width="8" height="2" rx="1" fill={N} />
            <rect x="7" y="30" width="18" height="3" rx="1.5" fill="#c9c5f5" />
            <rect x="7" y="36" width="12" height="3" rx="1.5" fill="#c9c5f5" />
          </svg>
          <span className="on-notif absolute -right-[4px] -top-[4px] size-[10px] rounded-full border-2 border-white bg-danger-640" />
        </div>
        {/* Delivery: a scooter with a delivery box leaves the shop door and rides off right */}
        <div className="on-scooter absolute left-[186px] top-[86px] w-[48px]">
          <svg viewBox="0 0 48 36" className="on-ride block w-full overflow-visible">
            <g className="on-trail">{[14, 20, 26].map((y, n) => <path key={y} d={`M${-14 + n * 3} ${y}h${8 - n * 2}`} stroke={N} strokeWidth="1.6" strokeLinecap="round" />)}</g>
            <rect x="2" y="4" width="16" height="14" rx="2" fill="#f5c44f" stroke={N} strokeWidth="1.6" />
            <path d="M2 10h16" stroke={N} strokeWidth="1.6" />
            <path d="M4 24c0-4 3-6 7-6h16l4-12" fill="none" stroke={N} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 24h24c2 0 3-1 4-3l1-3" fill="#e8e6ff" stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M28 6h6" stroke={N} strokeWidth="1.6" strokeLinecap="round" />
            {[9, 38].map(x => (
              <g key={x} className="on-wheel" style={{ transformOrigin: `${x}px 29px` }}>
                <circle cx={x} cy="29" r="5" fill="#fff" stroke={N} strokeWidth="1.6" />
                <circle cx={x} cy="29" r="1.6" fill={N} />
                <path d={`M${x} 25.5v1.5`} stroke={N} strokeWidth="1.2" strokeLinecap="round" />
              </g>
            ))}
            <path d="M31 18l7 11" stroke={N} strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
        {/* Get paid: ₹ coins rise from the card */}
        {[0, 1, 2].map(n => (
          <svg key={n} className={`on-coin c${n} absolute w-[16px]`} style={{ left: 186 + n * 12, top: 70 }} viewBox="0 0 16 16">
            <circle cx="8" cy="8" r="7" fill="#f5b700" stroke={N} strokeWidth="1.4" />
            <text x="8" y="11.4" textAnchor="middle" fontSize="9" fontWeight="600" fill={N}>₹</text>
          </svg>
        ))}
      </div>
    </div>
  )
}

/** 40px feature icon: an expense-category picture, no tile behind it */
export function FeatIcon({ name }: { name: 'tax' | 'operational' | 'marketing' | 'transport' }) {
  return <img alt="" src={icon(name)} className="size-[40px] shrink-0" />
}
