import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { IS_PHONE } from './components/device'
import { LINK } from './components/phoneSecret'

// The barcode scanner page opens from its link on any device. Other phone visits get one page: open Sell on a computer,
// or install the phone app. Only the page shown is downloaded.
const Page = lazy(() => (location.hash.startsWith(LINK) ? import('./screens/scan/ScanPage') : IS_PHONE ? import('./screens/phone/PhonePage') : import('./App')))

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Suspense fallback={null}><Page /></Suspense></React.StrictMode>)
