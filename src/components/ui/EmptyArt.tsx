// The drawings of the empty pages (260 × 180, on a ground line, with sparkles), as on Products and Vendors.
import type { ReactNode } from 'react'
import { At, GOLD, Ground, LILAC, NAVY, PALE, Spark, line, thin } from './artParts'

const Scene = ({ sparks, children }: { sparks: [number, number][]; children: ReactNode }) => (
  <svg aria-hidden width="260" height="180" viewBox="0 0 260 180" fill="none" className="ill-scene block shrink-0">
    <Ground from={12} to={248} y={169} />
    {children}
    {sparks.map(([x, y], i) => <Spark key={x} x={x} y={y} wait={i * 300} />)}
  </svg>
)

const Person = ({ body }: { body: string }) => (
  <>
    <path d="M-30 0V-14C-30 -33 -17 -42 0 -42S30 -33 30 -14V0Z" fill={body} {...line} />
    <circle cy="-60" r="18" fill="#fff" {...line} />
    <path d="M-18 -60A18 18 0 0 1 18 -60C9 -61 3 -65 0 -70C-4 -64 -10 -61 -18 -60Z" fill={LILAC} {...line} />
    <path d="M-6 -54V-53M6 -54V-53" {...line} strokeWidth="3" /><path d="M-4 -48Q0 -45 4 -48" {...thin} />
  </>
)
/** Customers: three people, and one likes the shop */
export const CustomersArt = () => (
  <Scene sparks={[[34, 58], [228, 44]]}>
    <At x={68} y={168} move="ill-float-slow" wait={300}><g transform="scale(.84)"><Person body={LILAC} /></g></At>
    <At x={192} y={168} move="ill-float-slow" wait={600}><g transform="scale(.84)"><Person body={LILAC} /></g></At>
    <g transform="translate(130 168) scale(1.2)"><Person body={PALE} /></g>
    <path d="M118 168V152M142 168V152" {...thin} />
    <At x={176} y={42} move="ill-float">
      <path d="M-14 -20H14A10 10 0 0 1 24 -10V6A10 10 0 0 1 14 16H-6L-18 26L-16 16A10 10 0 0 1 -24 6V-10A10 10 0 0 1 -14 -20Z" fill="#fff" {...line} />
      <path d="M0 9C-18 -3 -8 -14 0 -6C8 -14 18 -3 0 9Z" fill={GOLD} {...thin} />
    </At>
  </Scene>
)

/** Offers: a gift, and a swinging % tag */
export const OffersArt = () => (
  <Scene sparks={[[40, 78], [154, 40], [248, 96]]}>
    <path d="M58 106H146V160A8 8 0 0 1 138 168H66A8 8 0 0 1 58 160Z" fill={PALE} {...line} />
    <path d="M94 106H110V168H94Z" fill={GOLD} {...line} />
    <At x={102} y={88} move="ill-float-slow">
      <path d="M0 -2C-8 -26 -34 -24 -30 -8C-28 0 -10 0 0 -2C8 -26 34 -24 30 -8C28 0 10 0 0 -2Z" fill={GOLD} {...line} />
      <rect x="-52" y="-2" width="104" height="22" rx="6" fill={LILAC} {...line} />
      <path d="M-8 -2H8V20H-8Z" fill={GOLD} {...line} />
    </At>
    <At x={198} y={62} move="ill-tag-tilt">
      <path d="M0 6C2 -14 16 -20 26 -12" {...thin} />
      <path d="M-6 -8H6L26 14V72A8 8 0 0 1 18 80H-18A8 8 0 0 1 -26 72V14Z" fill={LILAC} {...line} />
      <circle cy="6" r="5" fill="#fff" {...thin} />
      <circle cx="-9" cy="36" r="6" fill={PALE} {...line} /><circle cx="9" cy="58" r="6" fill={PALE} {...line} /><path d="M11 32L-11 62" {...line} />
    </At>
  </Scene>
)

/** Online orders: a shop on the phone, and its bag on the way */
export const OnlineOrdersArt = () => (
  <Scene sparks={[[36, 74], [148, 34], [234, 82]]}>
    <rect x="54" y="28" width="78" height="140" rx="14" fill={LILAC} {...line} />
    <rect x="62" y="44" width="62" height="108" rx="6" fill="#fff" {...line} />
    <path d="M83 36H103" {...line} />
    <path d="M62 50A6 6 0 0 1 68 44H118A6 6 0 0 1 124 50V64C124 74 108.500 74 108.500 64C108.500 74 93 74 93 64C93 74 77.500 74 77.500 64C77.500 74 62 74 62 64Z" fill={PALE} {...line} />
    <path d="M77.500 44V64M93 44V64M108.500 44V64" {...thin} />
    <g className="ill-card-pulse"><rect x="72" y="84" width="42" height="28" rx="6" fill={PALE} {...thin} /><path d="M72 121H98" {...line} /></g>
    <rect x="72" y="130" width="42" height="13" rx="6.500" fill={NAVY} />
    <path d="M142 92C150 74 166 68 180 74" {...thin} strokeDasharray="4 5" />
    <g className="ill-nudge-x"><path d="M172 66L181 74.500L170 79" {...thin} /></g>
    <At x={190} y={168} move="ill-float">
      <path d="M-26 -58H26L32 -8A7 7 0 0 1 25 0H-25A7 7 0 0 1 -32 -8Z" fill={PALE} {...line} />
      <path d="M-12 -46V-62A12 12 0 0 1 12 -62V-46" {...line} />
      <path d="M-9 -26L-2 -19L10 -32" {...line} stroke={GOLD} strokeWidth="4" />
    </At>
  </Scene>
)

/** BUY store: the shop opening on the street, with its open sign */
export const StoreArt = () => (
  <Scene sparks={[[40, 72], [150, 24], [226, 58]]}>
    <path d="M72 82H188V168H72Z" fill="#fff" {...line} />
    <path d="M84 102H136V146H84Z" fill={PALE} {...line} /><path d="M94 124L112 106M106 132L128 110" {...thin} />
    <path d="M148 102H176V168H148Z" fill={LILAC} {...line} /><circle cx="154" cy="136" r="2.500" fill={GOLD} {...thin} />
    <path d="M70 42H190L202 74V80A13 13 0 0 1 176 80A15 15 0 0 1 146 80A16 16 0 0 1 114 80A15 15 0 0 1 84 80A13 13 0 0 1 58 80V74Z" fill={LILAC} {...line} />
    <path d="M84 80V74L94 42M114 80V74L118 42M146 80V74L142 42M176 80V74L166 42M58 74H202" {...thin} />
    <At x={212} y={98} move="ill-tag-tilt"><path d="M0 0L-14 16M0 0L14 16" {...thin} /><rect x="-26" y="16" width="52" height="26" rx="8" fill={GOLD} {...line} /><path d="M-12 29L-4 36L12 22" {...line} /></At>
  </Scene>
)

/** UPI: the QR on the counter, scanned by the customer's phone */
export const UpiArt = () => (
  <Scene sparks={[[30, 66], [150, 40], [236, 88]]}>
    <path d="M62 168L72 152H110L120 168Z" fill={LILAC} {...line} />
    <rect x="46" y="38" width="90" height="114" rx="12" fill="#fff" {...line} />
    <path d="M46 62V50A12 12 0 0 1 58 38H124A12 12 0 0 1 136 50V62Z" fill={LILAC} {...line} /><path d="M78 50H104" {...line} />
    <path d="M62 78H80V96H62ZM102 78H120V96H102ZM62 118H80V136H62Z" fill={PALE} {...line} />
    <path d="M91 78V88M91 98V106H102M112 106H120M91 118V136M102 118H110V126M120 118V136H106" {...line} />
    <g className="ill-card-pulse"><path d="M150 96C156 102 156 112 150 118M160 88C170 98 170 116 160 126" {...thin} /></g>
    <At x={204} y={106} move="ill-float">
      <rect x="-28" y="-50" width="56" height="102" rx="12" fill={LILAC} {...line} />
      <rect x="-21" y="-38" width="42" height="78" rx="6" fill="#fff" {...line} />
      <circle cy="-8" r="13" fill={GOLD} {...line} /><path d="M-6 -8L-1 -3L7 -13" {...line} />
      <path d="M-11 18H11M-6 27H6" {...thin} />
    </At>
  </Scene>
)

/** Bills: a paper bill coming out of the printer */
export const BillsArt = () => (
  <Scene sparks={[[52, 70], [208, 44], [222, 96]]}>
    <At x={130} y={0} move="ill-float">
      <path d="M-40 26L-32 20L-24 26L-16 20L-8 26L0 20L8 26L16 20L24 26L32 20L40 26V132H-40Z" fill="#fff" {...line} />
      <path d="M-26 44H4M-26 58H12M-26 72H-2M18 44H26M20 58H26M14 72H26" {...thin} />
      <path d="M-26 86H26" {...thin} strokeDasharray="4 5" /><path d="M-26 99H-8M10 99H26" {...line} strokeWidth="3" />
    </At>
    <path d="M78 112H182A12 12 0 0 1 194 124V156A12 12 0 0 1 182 168H78A12 12 0 0 1 66 156V124A12 12 0 0 1 78 112Z" fill={LILAC} {...line} />
    <path d="M80 120H180" {...line} strokeWidth="4" />
    <rect x="80" y="134" width="52" height="22" rx="6" fill={PALE} {...line} /><path d="M90 145H112" {...thin} />
    <circle cx="154" cy="145" r="6" fill={GOLD} {...thin} /><circle cx="174" cy="145" r="6" fill="#fff" {...thin} />
  </Scene>
)

const Coin = () => <><circle r="14" fill={GOLD} {...line} /><path d="M-5 -6H5M-5 -2H5M-5 -6H-2C4 -6 4 2 -2 2H-5L3 8" {...thin} /></>
/** Expenses: a wallet with money going out */
export const ExpensesArt = () => (
  <Scene sparks={[[44, 84], [226, 62]]}>
    <At x={108} y={70} turn={-8} move="ill-float-slow">
      <rect x="-30" y="-24" width="70" height="60" rx="6" fill="#fff" {...line} /><circle cx="5" cy="-4" r="9" fill={PALE} {...thin} /><path d="M-20 -14H-14M24 -14H30" {...thin} />
    </At>
    <At x={164} y={52} move="ill-float" wait={300}><Coin /></At>
    <At x={196} y={76} move="ill-float" wait={800}><g transform="scale(.8)"><Coin /></g></At>
    <path d="M70 92H176A12 12 0 0 1 188 104V156A12 12 0 0 1 176 168H70A12 12 0 0 1 58 156V104A12 12 0 0 1 70 92Z" fill={LILAC} {...line} />
    <path d="M58 104A12 12 0 0 0 70 114H188" {...line} />
    <path d="M160 126H194A6 6 0 0 1 200 132V146A6 6 0 0 1 194 152H160A13 13 0 0 1 160 126Z" fill={PALE} {...line} />
    <circle cx="164" cy="139" r="4.500" fill={GOLD} {...thin} />
  </Scene>
)

/** Reports: bars that rise on a board */
export const ReportsArt = () => (
  <Scene sparks={[[32, 66], [234, 50], [228, 112]]}>
    <path d="M92 148L82 168M168 148L178 168" {...line} />
    <rect x="46" y="30" width="168" height="120" rx="12" fill="#fff" {...line} />
    <path d="M46 48V42A12 12 0 0 1 58 30H202A12 12 0 0 1 214 42V48Z" fill={PALE} {...line} />
    {([[68, 26, PALE], [100, 40, LILAC], [132, 34, PALE], [164, 62, LILAC]] as const).map(([x, h, c], i) => (
      <path key={x} className="ill-rise" style={{ animationDelay: `${i * 160}ms` }} d={`M${x} 136V${142 - h}A6 6 0 0 1 ${x + 6} ${136 - h}H${x + 18}A6 6 0 0 1 ${x + 24} ${142 - h}V136Z`} fill={c} {...line} />
    ))}
    <path d="M60 136H200" {...line} />
    <path d="M72 94L110 78L142 86L184 58" stroke={GOLD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </Scene>
)

/** Products: a box is scanned onto the phone */
export const ProductsArt = () => (
  <div aria-hidden className="h-[180px] relative shrink-0 w-[260px]">
    <img alt="" className="absolute left-[12px] top-[166px] w-[236px] h-[2px]" src="/figma/prod-empty-ground.svg" />
    <div className="absolute h-[140px] left-[14px] top-[26px] w-[110px] ill-float-slow">
      <div className="absolute inset-[31.79%_17.73%_2.86%_7.27%]">
        <img alt="" className="block size-full" src="/figma/prod-empty-box.svg" />
      </div>
    </div>
    <div className="absolute h-[30px] left-[111px] top-[86px] w-[50px]">
      <img alt="" className="absolute h-[18.056px] left-0 top-[7.94px] w-[44px]" src="/figma/prod-empty-path.svg" />
      <img alt="" className="absolute h-[10px] left-[39px] top-[3px] w-[6px] ill-nudge-x" src="/figma/prod-empty-arrow.svg" />
    </div>
    <div className="absolute h-[140px] left-[160px] top-[24px] w-[80px] ill-float" style={{ animationDelay: '300ms' }}>
      <img alt="" className="absolute h-[136px] left-[2px] top-[2px] w-[76px]" src="/figma/prod-empty-phone.svg" />
      <img alt="" className="absolute h-[108px] left-[10px] top-[16px] w-[60px]" src="/figma/prod-empty-screen.svg" />
      <img alt="" className="absolute h-[2px] left-[30px] top-[9px] w-[20px]" src="/figma/prod-empty-speaker.svg" />
      <div className="absolute h-[108px] left-[10px] top-[16px] w-[60px]">
        <img alt="" className="absolute h-[26px] left-[15px] top-[8px] w-[30px] ill-card-pulse" src="/figma/prod-empty-img.svg" />
        <img alt="" className="absolute h-[2px] left-[13px] top-[46px] w-[34px] ill-card-pulse" style={{ animationDelay: '150ms' }} src="/figma/prod-empty-name.svg" />
        <img alt="" className="absolute h-[3px] left-[18px] top-[56px] w-[24px] ill-card-pulse" style={{ animationDelay: '300ms' }} src="/figma/prod-empty-price.svg" />
        <img alt="" className="absolute h-[18px] left-[10px] top-[74px] w-[40px] ill-card-pulse" style={{ animationDelay: '450ms' }} src="/figma/prod-empty-save.svg" />
      </div>
    </div>
    <img alt="" className="absolute left-[236px] size-[14px] top-[14px] ill-twinkle" src="/figma/prod-empty-sparkle.svg" />
    <img alt="" className="absolute left-[146px] size-[6px] top-[40px] ill-twinkle" style={{ animationDelay: '250ms' }} src="/figma/prod-empty-gold-dot.svg" />
    <img alt="" className="absolute left-[6px] size-[7px] top-[64px] ill-twinkle" style={{ animationDelay: '500ms' }} src="/figma/prod-empty-dot.svg" />
    <img alt="" className="absolute left-[134px] size-[5px] top-[150px] ill-twinkle" style={{ animationDelay: '750ms' }} src="/figma/prod-empty-dot2.svg" />
  </div>
)

const VEN = [['ground', 'left-[4.81%] top-[83.61%] h-[2.78%] w-[90.38%]'], ['storefront', 'left-[58.27%] top-[22.5%] h-[59.44%] w-[36.54%]'], ['parcels', 'left-[10.58%] top-[26.94%] h-[27.22%] w-[28.85%] ill-float'],
  ['van', 'left-[6.73%] top-[54.17%] h-[32.22%] w-[54.23%] ill-nudge-x'], ['sparkles', 'left-[8.08%] top-[15.56%] h-[21.66%] w-[50%] ill-twinkle']]
/** Vendors: the supplier's van at the shop */
export const VendorsArt = () => (
  <div aria-hidden className="relative h-[180px] w-[260px] shrink-0">
    {VEN.map(([n, at]) => <img key={n} alt="" className={`absolute block max-w-none ${at}`} src={`/figma/ven-empty-${n}.svg`} />)}
  </div>
)
