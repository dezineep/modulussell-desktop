import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { IS_PHONE } from './components/device'
import { LINK } from './components/phoneSecret'
import { startLang } from './i18n/i18n'
import { rightAltIsAlt } from './components/altGr'

rightAltIsAlt() // before any screen listens for keys

// The barcode scanner page opens from its link on any device. Other phone visits get one page: open Sell on a computer,
// or install the phone app. Only the page shown is downloaded.
const lang = startLang() // the words and the page download side by side
// the app's own letters too (at most 300 ms), so the first text doesn't change shape right after it shows
const letters = Promise.race([Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 14px "Plus Jakarta Sans"`))).catch(() => {}), new Promise(r => setTimeout(r, 300))])
const Page = lazy(() => (location.hash.startsWith(LINK) ? import('./screens/scan/ScanPage') : IS_PHONE ? import('./screens/phone/PhonePage') : import('./App')).then(async page => { await Promise.all([lang, letters]); return page }))

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Suspense fallback={null}><Page /></Suspense></React.StrictMode>)
