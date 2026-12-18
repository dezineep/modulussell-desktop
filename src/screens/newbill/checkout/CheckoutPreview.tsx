// Dev-only harness: http://localhost:5560/src/screens/newbill/checkout/preview.html
// Renders the checkout pop-ups over a bare Stage until the New bill screen mounts CheckoutFlow.
import { useState } from 'react'
import ReactDOM from 'react-dom/client'
import '../../../index.css'
import { Nav, Stage } from '../../../nav'
import CheckoutFlow, { type Step } from './CheckoutFlow'
import type { Method } from './PaymentColumn'

// ?step=single|split|qr|paid|print  &method=upi1|upi2|cash|card
const q = new URLSearchParams(location.search)

function Preview() {
  const [open, setOpen] = useState(true)
  const [n, setN] = useState(0)
  return (
    <Nav.Provider value={{ route: 'newbill', base: 'home', go: () => setOpen(false), toast: null, dismissToast: () => {} }}>
    <Stage>
      {!open && <button className="absolute left-[700px] top-[500px] bg-[#261f8e] text-white px-6 py-3 rounded-full" onClick={() => { setN(n + 1); setOpen(true) }}>Checkout</button>}
      {open && <CheckoutFlow key={n} initialStep={(q.get('step') as Step) || undefined} initialMethod={(q.get('method') as Method) || undefined} onClose={() => setOpen(false)} onDone={() => setOpen(false)} />}
    </Stage>
    </Nav.Provider>
  )
}
ReactDOM.createRoot(document.getElementById('root')!).render(<Preview />)
