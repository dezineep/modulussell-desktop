// Razorpay's payment page in the store's own style: amount, UPI apps, the other ways to pay, Pay. Replaces the BUY
// app's Gateway (screens/Pay.jsx). With Cash on Delivery the order is placed at once.
// A test order never charges: the switch picks how the payment ends.
import { useState } from 'react'
import { STORE, inr } from '@buy/data.js'
import { Head } from '@buy/ui.jsx'
import { PAY_WAYS, UPI_APPS } from '@sell/data/buy'
import { shop } from './shop.js'
import { Pick } from './ui.jsx'

export function Gateway({ total, count, onPay, onCancel }) {
  const { online, codUpTo } = shop.pay, overCod = total > codUpTo
  const [way, setWay] = useState(online ? UPI_APPS[0].name : 'cod'), cod = way === 'cod'
  const [ok, setOk] = useState(true)
  const row = (id, label, icon, off) => (
    <Pick key={id} kind="row" disabled={off} on={way === id} onClick={() => setWay(id)}>{icon}<span>{label}</span><em className="bso-radio" /></Pick>
  )
  return (
    <div className="rz">
      <Head title="Payment" sub={`${STORE.name} · ${count} ${count === 1 ? 'item' : 'items'}`} onBack={onCancel}
        right={<div className="rz-amt"><small>To pay</small><b>{inr(total)}</b></div>} />
      <div className="rz-body">
        {online ? <><section>
          <h3>UPI</h3>
          <div className="rz-apps">{UPI_APPS.map(({ name, colour }) => (
            <Pick key={name} kind="tile" on={way === name} onClick={() => setWay(name)}><i style={{ background: colour }}>{name[0]}</i>{name}</Pick>
          ))}</div>
          <div className="rz-list">{row('upi', 'Any other UPI ID', <i className="rz-upi">@</i>)}
            {way === 'upi' ? <input className="rz-in" aria-label="UPI ID" placeholder="yourname@okbank" autoFocus /> : null}</div>
        </section>
        <section>
          <h3>Other ways to pay</h3>
          <div className="rz-list">{PAY_WAYS.map(({ id, label, icon }) => row(id, label, <i style={{ '--ic': `url(${icon})` }} />))}</div>
        </section></> : null}
        {codUpTo > 0 ? <section>
          <h3>Pay when it arrives</h3>
          <div className="rz-list">{row('cod', overCod ? `Cash on Delivery · up to ${inr(codUpTo)}` : 'Cash on Delivery', <i style={{ '--ic': 'url(/figma/buy-cash-icon.svg)' }} />, overCod)}</div>
        </section> : null}
        {cod ? null : <section className="rz-test">
          <span>Test payment should</span>
          <div>{[[true, 'Succeed'], [false, 'Fail']].map(([v, label]) => <Pick key={label} kind="seg" on={ok === v} onClick={() => setOk(v)}>{label}</Pick>)}</div>
        </section>}
      </div>
      <div className="ba-foot rz-foot">
        <button className="ba-btn wide" onClick={() => onPay(ok, cod)}>{cod ? 'Place order' : `Pay ${inr(total)}`}</button>
        {cod ? null : <small>Secured by <img src="/assets/pay/razorpay-logo.svg" height="16" alt="Razorpay" /></small>}
      </div>
    </div>
  )
}
