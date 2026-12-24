// The pictures of this sheet (Figma illus/add-from-excel 6031:164304 and illus/adding-products 6035:167194), drawn from the same parts.
// Motion is in art.css: transforms and opacity only, so it stays smooth, and it stands still for people who asked for less motion.
import type { ReactNode } from 'react'
import './art.css'

const NAVY = '#2A2580', PALE = '#E4E2FB', LILAC = '#9A96EC', GOLD = '#F6C453'
const line = { stroke: NAVY, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const thin = { ...line, strokeWidth: 1.5 }

/** letters of Hugeicons xls-01 and csv-01 */
const LETTERS = {
  xls: 'M20 16H18C17.4477 16 17 16.4477 17 17V18C17 18.5523 17.4477 19 18 19H19C19.5523 19 20 19.4477 20 20V21C20 21.5523 19.5523 22 19 22H17M4 16L6 19M6 19L8 22M6 19L8 16M6 19L4 22M14.5 22H12.5C11.9477 22 11.5 21.5523 11.5 21V16',
  csv: 'M7.5 17.2196C7.44458 16.0292 6.62155 16 5.50505 16C3.78514 16 3.5 16.406 3.5 18V20C3.5 21.594 3.78514 22 5.50505 22C6.62154 22 7.44458 21.9708 7.5 20.7804M20.5 16L18.7229 20.6947C18.3935 21.5649 18.2288 22 17.968 22C17.7071 22 17.5424 21.5649 17.213 20.6947L15.4359 16M12.876 16H11.6951C11.2231 16 10.9872 16 10.8011 16.0761C10.1672 16.3354 10.1758 16.9448 10.1758 17.5C10.1758 18.0553 10.1672 18.6647 10.8011 18.9239C10.9872 19 11.2232 19 11.6951 19C12.167 19 12.4029 19 12.5891 19.0761C13.2229 19.3354 13.2143 19.9447 13.2143 20.5C13.2143 21.0553 13.2229 21.6647 12.5891 21.9239C12.4029 22 12.167 22 11.6951 22H10.4089',
}

/** Places a part; the motion sits on the inner group, so the two transforms don't fight. */
const At = ({ x, y, turn = 0, move, wait, children }: { x: number; y: number; turn?: number; move?: string; wait?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}><g className={move} style={wait ? { animationDelay: `${wait}ms` } : undefined}>{children}</g></g>
)
const File = ({ kind }: { kind: keyof typeof LETTERS }) => (
  <>
    <path d="M10 1H52L75 24V94A9 9 0 0 1 66 103H10A9 9 0 0 1 1 94V10A9 9 0 0 1 10 1Z" fill={PALE} {...line} />
    <path d="M52 1V17A7 7 0 0 0 59 24H75Z" fill={LILAC} {...line} />
    <path d="M13 36H63V62H13ZM13 49H63M30 36V62" fill="none" {...thin} />
    <rect x="13" y="72" width="50" height="22" rx="6" fill={kind === 'xls' ? NAVY : GOLD} {...thin} />
    <path transform="translate(14 45) scale(2)" d={LETTERS[kind]} fill="none" {...line} stroke={kind === 'xls' ? '#fff' : NAVY} strokeWidth="1" />
  </>
)
const Tick = () => <><circle r="8" fill={GOLD} {...thin} /><path d="M-3.4 .2L-.9 2.8L3.6 -2.4" fill="none" {...thin} /></>
const GOODS = {
  bottle: <><path d="M18 14H34V20C34 22 37 24 37 28V44H15V28C15 24 18 22 18 20Z" fill={LILAC} {...thin} /><path d="M15 31H37" {...thin} /></>,
  shirt: <path d="M19 15L12 19L15 27L18 25V43H34V25L37 27L40 19L33 15C31 19 21 19 19 15Z" fill={LILAC} {...thin} />,
  jar: <><path d="M14 24H38V38A6 6 0 0 1 32 44H20A6 6 0 0 1 14 38Z" fill={LILAC} {...thin} /><path d="M12 17H40V24H12Z" fill={GOLD} {...thin} /></>,
}
const Card = ({ of }: { of: keyof typeof GOODS }) => (
  <>
    <rect x="1" y="1" width="50" height="66" rx="9" fill="#fff" {...line} />
    {GOODS[of]}
    <path d="M12 56H27" {...line} /><path d="M33 56H40" {...line} stroke={GOLD} strokeWidth="3" />
  </>
)
const Box = () => <image href="/figma/prod-empty-box.svg" width="84.5" height="93.5" />
const Spark = ({ x, y, wait }: { x: number; y: number; wait: number }) => (
  <path className="ill-twinkle" style={{ animationDelay: `${wait}ms` }} d={`M${x} ${y - 7}V${y + 7}M${x - 7} ${y}H${x + 7}`} stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" />
)
const Ground = ({ from, to, y }: { from: number; to: number; y: number }) => <path d={`M${from} ${y}H${to}`} stroke={PALE} strokeWidth="4" strokeLinecap="round" />
const Arrow = ({ x }: { x: number }) => (
  <path d={`M${x} 118C${x + 22} 92 ${x + 58} 86 ${x + 92} 96M${x + 84} 87L${x + 93} 96.4L${x + 81} 100`} fill="none" {...line} strokeWidth="1.6" />
)

/** Files → the laptop checks each row → products go into the shop's box. One 6 s loop, in step with the three steps under it. */
export function GuideArt() {
  return (
    <svg aria-hidden viewBox="0 0 1024 168" className="xl-art block h-auto w-full max-w-[1024px]" fill="none">
      {[170, 512, 854].map(x => <Ground key={x} from={x - 118} to={x + 118} y={162} />)}
      <At x={174} y={52} turn={6} move="xl-file" wait={150}><File kind="csv" /></At>
      <At x={100} y={56} move="xl-file"><File kind="xls" /></At>
      <Arrow x={294} />
      <At x={302} y={58} move="xl-send"><g transform="scale(.42)"><File kind="xls" /></g></At>
      <path d="M430 30H594A10 10 0 0 1 604 40V148H420V40A10 10 0 0 1 430 30Z" fill={LILAC} {...line} />
      <rect x="430" y="40" width="164" height="98" rx="5" fill="#fff" {...line} />
      <path d="M431 41H593V54H431Z" fill={PALE} /><path d="M430 54H594" {...thin} />
      <path d="M404 148H620V152A8 8 0 0 1 612 160H412A8 8 0 0 1 404 152Z" fill={PALE} {...line} />
      <path d="M494 148H530A5 5 0 0 1 525 153H499A5 5 0 0 1 494 148Z" fill={LILAC} {...thin} />
      {[0, 1, 2].map(i => (
        <g key={i}>
          <At x={440} y={62 + i * 22} move="xl-row" wait={i * 250}>
            <rect width="14" height="14" rx="4" fill={LILAC} {...thin} /><path d="M22 7H66" {...line} /><path d="M78 7H100" {...line} stroke={GOLD} strokeWidth="3" />
          </At>
          <At x={568} y={69 + i * 22} move="xl-tick" wait={i * 250}><Tick /></At>
        </g>
      ))}
      <Arrow x={636} />
      <At x={752} y={90} move="xl-card"><Card of="bottle" /></At>
      <At x={908} y={90} move="xl-card" wait={500}><Card of="jar" /></At>
      <At x={812} y={67}><Box /></At>
      <At x={828} y={4} move="xl-card" wait={250}><Card of="shirt" /></At>
      {[[800, 92], [876, 12], [956, 92]].map(([x, y], i) => <At key={x} x={x} y={y} move="xl-done" wait={i * 250}><Tick /></At>)}
      <Spark x={268} y={48} wait={0} /><Spark x={936} y={40} wait={400} />
      <circle cx="88" cy="72" r="3.5" fill={LILAC} /><circle cx="648" cy="44" r="3" fill={GOLD} /><circle cx="784" cy="52" r="3.5" fill={LILAC} />
    </svg>
  )
}

/** Products fly out of the file, one after another, into the box. */
export function AddingArt() {
  return (
    <svg aria-hidden viewBox="0 0 440 200" className="xl-art block h-[200px] w-[440px] max-w-full" fill="none">
      <Ground from={20} to={420} y={195} />
      {(['bottle', 'shirt', 'jar'] as const).map((of, i) => <At key={of} x={54} y={100} move="xl-fly" wait={i * -800}><Card of={of} /></At>)}
      <At x={40} y={90}><File kind="xls" /></At>
      <At x={292} y={101} move="xl-catch"><Box /></At>
      <Spark x={404} y={66} wait={0} /><Spark x={36} y={40} wait={500} />
      <circle cx="96" cy="26" r="3.5" fill={LILAC} /><circle cx="348" cy="22" r="3" fill={GOLD} />
    </svg>
  )
}
