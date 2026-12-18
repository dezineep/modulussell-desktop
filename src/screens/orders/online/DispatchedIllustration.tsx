// 05e "Dispatched" truck illustration (Figma 3435:60223, 150×93). Animated per get_motion_context
// (2s loop): truck body bob, wheels spin, road slides, green check pops in with a sparkle burst — see online.css.
import { TRUCK as T } from './illus'

/** Absolutely inset box holding a stretched SVG (an <img> alone can't stretch between insets). */
function Pic({ src, inset, className = '' }: { src: string; inset: string; className?: string }) {
  return <div className={`absolute ${className}`} style={{ inset }}><img alt="" className="absolute block inset-0 max-w-none size-full" src={src} /></div>
}

/** One wheel: tyre / rim layers + four bolt groups. `pos` = Figma inset on the 150×93 box; layers are in wheel space. */
type Layer = { src: string; inset: string; rot?: string; box?: string }
function Wheel({ pos, w, h, layers }: { pos: string; w: number; h: number; layers: Layer[] }) {
  return (
    <div className="absolute overflow-visible" style={{ inset: pos, width: w, height: h }}>
      <div className="dz-wheel relative size-full">
        {layers.map(l => l.rot ? (
          <div key={l.src} className="absolute flex items-center justify-center" style={{ inset: l.inset, containerType: 'size' }}>
            <div className={`flex-none relative ${l.box}`} style={{ transform: l.rot }}>
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={l.src} />
            </div>
          </div>
        ) : (
          <Pic key={l.src} src={l.src} inset={l.inset} />
        ))}
      </div>
    </div>
  )
}

const BACK_WHEEL: Layer[] = [
  { src: T.v, inset: 'calc(61.9% - 21.76px) calc(62.48% - 22.5px) calc(0.3% - 0.11px) calc(13.53% - 4.87px)', rot: 'rotate(-22.31deg) skewX(0.99deg)', box: 'h-[hypot(29.5937cqw,70.4063cqh)] w-[hypot(70.4063cqw,-29.5937cqh)]' },
  { src: T.v1, inset: 'calc(71.64% - 16.13px) calc(68.67% - 15.44px) calc(10.05% + 5.53px) calc(19.71% + 2.18px)', rot: 'rotate(-4.66deg) skewX(0.23deg)', box: 'h-[hypot(7.70585cqw,92.2942cqh)] w-[hypot(92.2942cqw,-7.70584cqh)]' },
  { src: T.v2, inset: 'calc(72.27% - 15.76px) calc(69.07% - 14.98px) calc(10.68% + 5.9px) calc(20.11% + 2.64px)', rot: 'rotate(-67.28deg) skewX(0.97deg)', box: 'h-[hypot(70.9805cqw,29.0173cqh)] w-[hypot(29.0195cqw,-70.9827cqh)]' },
  { src: T.g, inset: 'calc(76.15% - 13.52px) calc(73.74% - 9.66px) calc(21.84% + 12.36px) calc(24.99% + 8.21px)' },
  { src: T.g1, inset: 'calc(79.94% - 11.32px) calc(76.3% - 6.73px) calc(18.05% + 10.16px) calc(22.42% + 5.27px)' },
  { src: T.g2, inset: 'calc(79.95% - 11.32px) calc(71.47% - 12.24px) calc(18.04% + 10.16px) calc(27.25% + 10.79px)' },
  { src: T.g3, inset: 'calc(83.74% - 9.12px) calc(74.04% - 9.31px) calc(14.25% + 7.96px) calc(24.68% + 7.85px)' },
]
const FRONT_WHEEL: Layer[] = [
  { src: T.v3, inset: 'calc(66.12% - 17.75px) calc(13.36% - 3.68px) calc(5% - 1.34px) calc(68.31% - 18.79px)' },
  { src: T.v4, inset: 'calc(72.08% - 13.81px) calc(17.14% + 0.96px) calc(10.96% + 2.6px) calc(72.09% - 14.16px)' },
  { src: T.v5, inset: 'calc(72.68% - 13.42px) calc(17.53% + 1.43px) calc(11.57% + 3px) calc(72.48% - 13.68px)', rot: 'rotate(-13.08deg) skewX(0.62deg)', box: 'h-[hypot(19.2295cqw,80.7705cqh)] w-[hypot(80.7705cqw,-19.2295cqh)]' },
  { src: T.g4, inset: 'calc(75.91% - 11.28px) calc(21.78% + 6.65px) calc(22.08% + 9.95px) calc(76.94% - 8.21px)' },
  { src: T.g5, inset: 'calc(79.7% - 8.77px) calc(24.35% + 9.8px) calc(18.29% + 7.44px) calc(74.37% - 11.36px)' },
  { src: T.g6, inset: 'calc(79.71% - 8.76px) calc(19.52% + 3.88px) calc(18.28% + 7.44px) calc(79.21% - 5.44px)' },
  { src: T.g7, inset: 'calc(83.51% - 6.26px) calc(22.09% + 7.03px) calc(14.49% + 4.93px) calc(76.64% - 8.59px)' },
]

/** Sparkle rays around the check badge: [left, top, outer size, rotation, src] (badge space). */
const RAYS: [number, number, number, number, string][] = [
  [28.46, 25.37, 4.856, -2, T.r1], [31.87, 11.12, 6.635, -43, T.r2], [27.43, -3.46, 5.086, -95, T.r3],
  [11.07, -9.44, 6.635, -133, T.r4], [-3.95, -3.21, 4.934, -177, T.r5], [-10.62, 10.38, 6.638, 134, T.r6],
  [-5.3, 25.31, 5.438, 100, T.r7], [10.38, 31.63, 6.638, 46, T.r8],
]

export default function DispatchedIllustration() {
  return (
    <div className="h-[93px] relative shrink-0 w-[150.118px]" aria-hidden>
      <Pic className="dz-body" src={T.body} inset="0 0.16% 21.59% 0.16%" />
      <Wheel pos="61.9% 62.48% 0.3% 13.53%" w={36.019} h={35.159} layers={BACK_WHEEL} />
      <Wheel pos="66.12% 13.36% 5% 68.31%" w={27.508} h={26.851} layers={FRONT_WHEEL} />
      <div className="dz-road absolute h-0 left-[30.02px] top-[89.34px] w-[131.811px]">
        <Pic src={T.road} inset="-0.73px 0 0 0" />
      </div>
      <div className="absolute h-[40.521px] left-[18.31px] top-[6.59px] w-[50.899px]">
        <div className="dz-badge absolute bg-[#01ae0f] border-[1.235px] border-[rgba(38,31,142,0.1)] left-[11.37px] rounded-[26.432px] size-[28.414px] top-[6.18px]">
          <div className="dz-tick absolute h-[10.881px] left-[7.27px] top-[9.91px] w-[14.94px]">
            <Pic src={T.tick} inset="-11.35% -8.27% -6.72% -8.27%" />
          </div>
          {RAYS.map(([l, t, s, r, src]) => (
            <div key={src} className="dz-ray absolute flex items-center justify-center" style={{ left: l, top: t, width: s, height: s }}>
              <div className="flex-none relative size-[4.695px]" style={{ rotate: `${r}deg` }}>
                <Pic src={src} inset="-7.89%" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
