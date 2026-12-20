import type { OnlineOrder, Order } from './data'

// Download the ticked orders as a spreadsheet: a UTF-8 CSV (with BOM so ₹ and names open correctly in Excel).
const cell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function downloadSheet(name: string, header: string[], rows: (string | number)[][]) {
  const csv = '\uFEFF' + [header, ...rows].map(r => r.map(cell).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

export const exportOnline = (list: OnlineOrder[]) =>
  downloadSheet('online-orders', ['Order ID', 'Time', 'Customer', 'Address', 'Items', 'Delivery', 'Status', 'Payment', 'Amount (₹)'],
    list.map(o => [o.id, o.time, o.customer, o.address, o.itemsDetail, o.delivery, o.status, o.pay === 'COD' ? 'Cash on delivery' : 'Paid · Razorpay', o.amount]))

export const exportOffline = (list: Order[]) =>
  downloadSheet('counter-bills', ['Bill ID', 'Time', 'Customer', 'Type', 'Items', 'Payment', 'Amount (₹)', 'Status'],
    list.map(o => [o.id, o.time, o.customer, o.kind, o.itemsDetail, o.payment, o.amount, o.cancelled ? 'Cancelled' : 'Paid']))
