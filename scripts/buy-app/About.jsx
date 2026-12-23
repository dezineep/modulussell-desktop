// About Modulus Seventeen (Figma 5228:55438). Loaded when opened. It is the company's own page, so it keeps its own
// colours whatever colour the store has (--c here, never --r).
import { SheetHead } from '@buy/ui.jsx'
import arrow from './about/arrow.svg'
import bag from './about/bag.svg'
import bill from './about/bill.svg'
import buy from './about/buy.svg'
import hero from './about/hero.webp'
import logoMark from './about/logo-mark.svg'
import logoName from './about/logo-name.svg'
import percent from './about/percent.svg'
import pin from './about/pin.svg'
import sell from './about/sell.svg'
import store from './about/store.svg'

const APPS = [
  { name: 'Buy', logo: buy, icon: bag, colour: '#a52226', who: 'For shoppers', text: 'Order from shops near you and track it live', url: 'https://buy-preview.vercel.app' },
  { name: 'Sell', logo: sell, icon: bill, colour: '#261f8e', who: 'For shop owners', text: 'Billing, stock and your own BUY store', url: 'https://sell-landing-page-woad.vercel.app' },
]
const PROMISES = [
  { icon: percent, title: 'No commission, ever', text: 'Keep what you earn on every sale' },
  { icon: store, title: 'One business, not two', text: 'Online orders land straight in SELL' },
  { icon: pin, title: 'Made for neighbourhood shops', text: 'From the kirana in Kolkata to the bakery in Kochi' },
]
const Visit = ({ className, url, children }) => (
  <a className={className} href={url} target="_blank" rel="noopener">{children}<i style={{ '--ic': `url("${arrow}")` }} aria-hidden="true" /></a>
)

export default function About() {
  return (
    <div className="m17">
      <SheetHead title={<span className="m17-logo"><img src={logoMark} alt="" /><img src={logoName} alt="Modulus Seventeen" /></span>} />
      <div className="m17-body">
        <img className="m17-hero" src={hero} alt="A shop, a delivery scooter and a customer at home" />
        <div className="m17-intro">
          <h3>One ecosystem for every Indian business</h3>
          <p>SELL runs the shop. BUY takes it online. Bills, stock and orders stay in one place, with no commission, ever.</p>
        </div>
        <div className="m17-apps">{APPS.map(a => (
          <section key={a.name} style={{ '--c': a.colour }}>
            <header><img src={a.logo} height="20" alt={a.name} /><img src={a.icon} width="24" height="24" alt="" /></header>
            <h4>{a.who}</h4>
            <p>{a.text}</p>
            <Visit className="m17-pill" url={a.url}>Visit {a.name}</Visit>
          </section>
        ))}</div>
        <ul>{PROMISES.map(p => <li key={p.title}><img src={p.icon} width="20" height="20" alt="" /><span><b>{p.title}</b><small>{p.text}</small></span></li>)}</ul>
        <footer>
          <Visit className="m17-go" url="https://modulusseventeen.com">Visit modulusseventeen.com</Visit>
          <small>© {new Date().getFullYear()} Modulus Seventeen · Made in India</small>
        </footer>
      </div>
    </div>
  )
}
