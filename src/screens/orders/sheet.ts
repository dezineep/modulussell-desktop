// Download the ticked orders as a spreadsheet.
import { owedFor } from '../customers/customersState'
import { downloadSheet } from '../../data/download'
import type { OnlineOrder, Order } from './data'

export const exportOnline = (list: OnlineOrder[]) =>
  downloadSheet('online-orders', ['Order ID', 'Time', 'Customer', 'Address', 'Items', 'Delivery', 'Status', 'Payment', 'Amount (₹)'],
    list.map(o => [o.id, o.time, o.customer, o.address, o.itemsDetail, o.delivery, o.status, o.pay === 'COD' ? 'Cash on delivery' : 'Paid · Razorpay', o.amount]))

export const exportOffline = (list: Order[]) =>
  downloadSheet('counter-bills', ['Bill ID', 'Time', 'Customer', 'Type', 'Items', 'Payment', 'Amount (₹)', 'Status'],
    list.map(o => [o.id, o.time, o.customer, o.kind, o.itemsDetail, o.payment, o.amount, o.cancelled ? 'Cancelled' : owedFor(o.id) ? 'Due' : 'Paid']))
