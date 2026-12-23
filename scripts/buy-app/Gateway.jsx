// Razorpay's payment page in the store's own style: amount, UPI apps, the other ways to pay, Pay. Replaces the BUY
// app's Gateway (screens/Pay.jsx). A test order never charges: the switch picks how the payment ends.
import { useState } from 'react'
import { STORE, inr } from '@buy/data.js'
import { Head } from '@buy/ui.jsx'
import { PAY_WAYS, UPI_APPS } from '@sell/data/buy'
import { Pick } from './ui.jsx'

export function Gateway({ total, count, onPay, onCancel }) {
  const [way, setWay] = useState(UPI_APPS[0].name)
  const [ok, setOk] = useState(true)
  const row = (id, label, icon) => (
    <Pick key={id} kind="row" on={way === id} onClick={() => setWay(id)}>{icon}<span>{label}</span><em className="bso-radio" /></Pick>
  )
  return (
    <div className="rz">
      <Head title="Payment" sub={`${STORE.name} · ${count} ${count === 1 ? 'item' : 'items'}`} onBack={onCancel}
        right={<div className="rz-amt"><small>To pay</small><b>{inr(total)}</b></div>} />
      <div className="rz-body">
        <section>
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
        </section>
        <section className="rz-test">
          <span>Test payment should</span>
          <div>{[[true, 'Succeed'], [false, 'Fail']].map(([v, label]) => <Pick key={label} kind="seg" on={ok === v} onClick={() => setOk(v)}>{label}</Pick>)}</div>
        </section>
      </div>
      <div className="ba-foot rz-foot">
        <button className="ba-btn wide" onClick={() => onPay(ok)}>Pay {inr(total)}</button>
        <small>Secured by <img src="/assets/pay/razorpay-logo.svg" height="16" alt="Razorpay" /></small>
      </div>
    </div>
  )
}
