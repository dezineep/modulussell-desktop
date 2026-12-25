// Shared notification state (read/unread status + browser notification banner toggle) across all pages.
import { useSyncExternalStore } from 'react'
import { sample } from '../data/fresh'
import type { Route } from '../nav'

type NotificationCategory = 'Orders' | 'Payments' | 'Delivery' | 'Stock' | 'Store'
export type NotificationFilter = 'All' | 'Orders' | 'Payments' | 'Delivery' | 'Stock'
export type NotificationGroup = 'Today' | 'Yesterday' | 'Earlier'

export type NotificationItem = {
  id: string
  group: NotificationGroup
  category: NotificationCategory
  title: string
  description?: string
  meta: string[]
  time: string
  unread: boolean
  icon:
    | 'shopping-bag'
    | 'money-receive'
    | 'delivery-truck'
    | 'return-request'
    | 'bank'
    | 'package-remove'
    | 'cancel-circle'
    | 'security-check'
    | 'user-add'
  target?: Route
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    group: 'Today',
    category: 'Orders',
    title: 'New order · ₹1,245',
    meta: ['Priya Sharma', '4 items', 'Indiranagar · 2.1 km'],
    time: '2 min',
    unread: true,
    icon: 'shopping-bag',
    target: 'orders',
  },
  {
    id: 'n2',
    group: 'Today',
    category: 'Payments',
    title: 'Payment received · ₹265',
    description: 'Paid through Razorpay. Money reaches your bank in the next payout.',
    meta: ['Rahul Kumar', 'UPI', 'Bill #21126601042'],
    time: '18 min',
    unread: true,
    icon: 'money-receive',
    target: 'orders',
  },
  {
    id: 'n4',
    group: 'Today',
    category: 'Delivery',
    title: 'Order delivered',
    meta: ['#ORD4125F', 'Nishant Rao', 'By Yash Mal'],
    time: '4:12 PM',
    unread: false,
    icon: 'delivery-truck',
    target: 'orders',
  },
  {
    id: 'n5',
    group: 'Yesterday',
    category: 'Payments',
    title: 'Refund requested · ₹600',
    meta: ['Ananya Das', '#ORD4098', 'Reply in 48 hrs'],
    time: '8:40 PM',
    unread: true,
    icon: 'return-request',
    target: 'orders',
  },
  {
    id: 'n6',
    group: 'Yesterday',
    category: 'Payments',
    title: 'Payout sent · ₹12,450',
    meta: ['23 orders', 'HDFC •••• 7845', 'UTR 4521 8890'],
    time: '9:30 AM',
    unread: false,
    icon: 'bank',
    target: 'reports',
  },
  {
    id: 'n7',
    group: 'Yesterday',
    category: 'Stock',
    title: 'Low stock · Amul Butter 100 g',
    meta: ['3 left', '12 sold this week'],
    time: '7:15 AM',
    unread: false,
    icon: 'package-remove',
    target: 'products',
  },
  {
    id: 'n8',
    group: 'Earlier',
    category: 'Orders',
    title: 'Order cancelled by customer',
    meta: ['#ORD4087', '₹860', 'Refund started'],
    time: '25 Oct',
    unread: false,
    icon: 'cancel-circle',
    target: 'orders',
  },
  {
    id: 'n9',
    group: 'Earlier',
    category: 'Store',
    title: 'Bank account verified',
    meta: ['Razorpay', 'HDFC •••• 7845', 'Payouts on'],
    time: '24 Oct',
    unread: false,
    icon: 'security-check',
    target: 'buystore',
  },
  {
    id: 'n10',
    group: 'Earlier',
    category: 'Store',
    title: 'New team member',
    meta: ['Anaya Verma', 'Delivery partner'],
    time: '22 Oct',
    unread: false,
    icon: 'user-add',
    target: 'buystore',
  },
]

const BROWSER_KEY = 'sell.notifications.browser'

type Snapshot = {
  items: NotificationItem[]
  browserOn: boolean
}

let state: Snapshot = {
  items: sample(INITIAL_NOTIFICATIONS),
  browserOn: (() => {
    try {
      return localStorage.getItem(BROWSER_KEY) === '1'
    } catch { return false }
  })(),
}

const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

/** Something that happened just now */
export function addNotification(n: Omit<NotificationItem, 'id' | 'group' | 'unread'>) {
  state = { ...state, items: [{ ...n, id: `n-${Date.now()}`, group: 'Today', unread: true }, ...state.items] }
  emit()
}

export function markNotificationRead(id: string) {
  let changed = false
  const next = state.items.map(n => {
    if (n.id === id && n.unread) { changed = true; return { ...n, unread: false } }
    return n
  })
  if (!changed) return
  state = { ...state, items: next }
  emit()
}

export function markAllNotificationsRead() {
  if (!state.items.some(n => n.unread)) return
  state = { ...state, items: state.items.map(n => (n.unread ? { ...n, unread: false } : n)) }
  emit()
}

export function enableBrowserNotifications() {
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => undefined)
  }
  try { localStorage.setItem(BROWSER_KEY, '1') } catch { /* private mode */ }
  state = { ...state, browserOn: true }
  emit()
}

export function useNotificationsState() {
  return useSyncExternalStore(
    f => { subs.add(f); return () => { subs.delete(f) } },
    () => state,
  )
}
