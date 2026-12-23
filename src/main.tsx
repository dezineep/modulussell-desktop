import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'
import { IS_PHONE } from './components/device'

// phones get one page: open Sell on a computer, or install the phone app
const PhonePage = lazy(() => import('./screens/phone/PhonePage'))

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{IS_PHONE ? <Suspense fallback={null}><PhonePage /></Suspense> : <App />}</React.StrictMode>,
)
