// Expenses data (Figma 19 · Expenses 3163:32001, 19a category picker 3381:51806, 19b–19l forms, 19m stock purchase).
import type { Dot } from '../reports/cards'

import { TEAM } from '../../data/team'
export const IMG = {
  chart: '/figma/exp-chart.svg',
  growth: '/figma/exp-growth.svg',
  donut: '/figma/exp-donut.svg',
  line: '/figma/exp-line.svg',
  package: '/figma/exp-package.svg',
  package1: '/figma/exp-package1.svg',
  store: '/figma/exp-store.svg',
  truck: '/figma/exp-truck.svg',
  user: '/figma/exp-user.svg',
  discount: '/figma/exp-discount.svg',
}

/** Form layout per category: generic (Service + Mobile/Discount), payroll (Employee), other (free name), stock (PO). */
export type FormKind = 'service' | 'payroll' | 'other' | 'stock'

export type Category = {
  key: string; title: string; desc: string; illus: string; kind: FormKind
  /** short name used in the table / filter chips */
  short: string
  /** service options (first is the Figma default) */
  services: string[]
  /** Figma sample values for the form */
  amount: string; note: string
}

const ill = (n: string) => `/figma/exp-ill-${n}.svg`

export const CATEGORIES: Category[] = [
  { key: 'tax', title: 'Taxes & Statutory', short: 'Taxes', desc: 'Government taxes and compliance costs', illus: ill('tax'), kind: 'service',
    services: ['GST payment', 'Trade licence', 'Professional tax', 'Property tax'], amount: '5,000', note: 'GST for October 2026' },
  { key: 'payroll', title: 'Payroll', short: 'Payroll', desc: 'Salaries and staff costs', illus: ill('payroll'), kind: 'payroll',
    services: ['Monthly salary', 'Advance', 'Bonus', 'Overtime'], amount: '12,000', note: 'November salary' },
  { key: 'operational', title: 'Operational', short: 'Operational', desc: 'Daily costs to keep the store running', illus: ill('operational'), kind: 'service',
    services: ['Shop rent', 'Electricity bill', 'Water bill', 'Cleaning'], amount: '3,260', note: 'Rent for November' },
  { key: 'stock', title: 'Stock purchase', short: 'Stock purchase', desc: 'Buy inventory from a vendor', illus: ill('stock'), kind: 'stock',
    services: [], amount: '', note: '' },
  { key: 'direct', title: 'Direct expenses', short: 'Direct', desc: 'Costs tied to making or selling products', illus: ill('direct'), kind: 'service',
    services: ['Packaging material', 'Carry bags', 'Labels & tags'], amount: '3,200', note: 'Packaging boxes · Gupta Traders' },
  { key: 'marketing', title: 'Advertising & Marketing', short: 'Marketing', desc: 'Spending to promote your store', illus: ill('marketing'), kind: 'service',
    services: ['Social media ads', 'Pamphlets', 'Signboard', 'Offers & discounts'], amount: '1,200', note: 'Instagram ads · BUY promo' },
  { key: 'transport', title: 'Transportation & Travel', short: 'Transport', desc: 'Logistics, travel and allowances', illus: ill('transport'), kind: 'service',
    services: ['Delivery fuel', 'Vehicle repair', 'Travel allowance', 'Courier'], amount: '640', note: 'Petrol for delivery bike' },
  { key: 'tech', title: 'Technology & Subscriptions', short: 'Technology', desc: 'Recurring payments for apps and tools', illus: ill('tech'), kind: 'service',
    services: ['Internet', 'Mobile recharge', 'Software subscription', 'Printer & POS'], amount: '999', note: 'Broadband · November' },
  { key: 'professional', title: 'Professional services', short: 'Professional', desc: 'Accountants, lawyers and other experts', illus: ill('professional'), kind: 'service',
    services: ['Accountant fee', 'Legal fee', 'Consultant'], amount: '2,500', note: 'GST filing help' },
  { key: 'finance', title: 'Finance & Banking', short: 'Finance', desc: 'Loan EMIs, bank charges and fees', illus: ill('finance'), kind: 'service',
    services: ['Loan EMI', 'Bank charges', 'Card machine rent', 'Interest'], amount: '8,500', note: 'Shop loan · HDFC' },
  { key: 'misc', title: 'Miscellaneous', short: 'Miscellaneous', desc: 'Uncategorised or rare expenses', illus: ill('misc'), kind: 'service',
    services: ['Repairs', 'Donation', 'Stationery', 'Pooja items'], amount: '750', note: 'Fixed the shutter' },
  { key: 'other', title: 'Other', short: 'Other', desc: 'When nothing else fits', illus: ill('other'), kind: 'other',
    services: [], amount: '400', note: 'Tea and snacks for staff' },
]
export const OTHER_NAME = 'Staff refreshments'
export const catByKey = (k: string) => CATEGORIES.find(c => c.key === k)!

/** Payroll picker: from the team (mock TEAM → GET /team). */
export const EMPLOYEES = TEAM.filter(m => m.role !== 'Owner').map(m => `${m.name} · ${m.role}`)

export const PAY_MODES = ['UPI', 'Cash', 'Card', 'Bank'] as const
export type PayMode = (typeof PAY_MODES)[number]
export const DATES = ['Today, 24 Nov', 'Yesterday'] as const

/* ---------- recent expenses table ---------- */

export type Expense = {
  id: string; name: string; sub?: string; icon: string; cat: string; via: PayMode | 'Unpaid'; date: string; amount: number
  /** stock purchase: what the purchase order held (opens PO created after saving) */
  po?: { vendor: string; phone: string; items: PoItem[] }
}

export const EXPENSES: Expense[] = [
  { id: 'e1', name: 'Purchase order · PO-1024', sub: 'Sea Catch Fisheries · 5 kg', icon: IMG.package, cat: 'stock', via: 'UPI', date: 'Today', amount: 2050 },
  { id: 'e2', name: 'Electricity bill', sub: 'CESC', icon: IMG.store, cat: 'operational', via: 'UPI', date: 'Today', amount: 2140 },
  { id: 'e3', name: 'Delivery fuel', icon: IMG.truck, cat: 'transport', via: 'Cash', date: 'Today', amount: 640 },
  { id: 'e4', name: 'Shop rent', sub: 'repeats monthly', icon: IMG.store, cat: 'operational', via: 'Bank', date: '20 Nov', amount: 3260 },
  { id: 'e5', name: 'Instagram ads', sub: 'BUY promo', icon: IMG.discount, cat: 'marketing', via: 'Card', date: '18 Nov', amount: 1200 },
  { id: 'e6', name: 'Salaries · 7 staff', sub: 'repeats monthly', icon: IMG.user, cat: 'payroll', via: 'Bank', date: '15 Nov', amount: 12000 },
  { id: 'e7', name: 'Packaging boxes', sub: 'Gupta Traders', icon: IMG.package1, cat: 'direct', via: 'Cash', date: '12 Nov', amount: 3200 },
]

/** Row glyph for a new expense, by category. */
export const ICON_BY_CAT: Record<string, string> = {
  stock: IMG.package, operational: IMG.store, transport: IMG.truck, marketing: IMG.discount, payroll: IMG.user, direct: IMG.package1,
}

/** Table filter chips → category keys. */
export const FILTERS = ['All', 'Stock purchase', 'Operational', 'Payroll', 'Transport', 'Marketing'] as const
export type Filter = (typeof FILTERS)[number]
export const FILTER_CAT: Record<Exclude<Filter, 'All'>, string> = {
  'Stock purchase': 'stock', Operational: 'operational', Payroll: 'payroll', Transport: 'transport', Marketing: 'marketing',
}

/* ---------- summary + breakdown ---------- */

export const RANGES = ['Today', '1 Week', '1 Month'] as const
export type Range = (typeof RANGES)[number]
export const SUMMARY: Record<Range, { total: number; pct: string; vs: string; x: string[] }> = {
  Today: { total: 4830, pct: '5.1%', vs: 'from yesterday', x: ['Mon', 'Wed', 'Fri', 'Today'] },
  '1 Week': { total: 18420, pct: '3.4%', vs: 'from last week', x: ['Sun', 'Tue', 'Thu', 'Today'] },
  '1 Month': { total: 26830, pct: '5.1%', vs: 'from last month', x: ['1 Nov', '8 Nov', '16 Nov', 'Today'] },
}

export const BREAKDOWN: { dot: Dot; label: string; value: string }[] = [
  { dot: 'brand', label: 'Payroll', value: '₹12,000' },
  { dot: 'blue', label: 'Operational', value: '₹5,400' },
  { dot: 'green', label: 'Direct', value: '₹3,200' },
  { dot: 'lavender', label: 'Stock purchase', value: '₹2,050' },
  { dot: 'amber', label: 'Transport', value: '₹1,980' },
  { dot: 'buy', label: 'Marketing', value: '₹1,200' },
  { dot: 'grey', label: 'Other', value: '₹1,000' },
]

/* ---------- 19m stock purchase ---------- */

export type PoItem = { id: string; name: string; sub: string; qty: string; unit: string; price: string; per: string }
/** Set by Products' "Create purchase order" (after Product added): the next stock purchase starts with this item. */
/** expenses saved from other screens (a purchase order from Products): shown at the top of the Expenses list */
export const savedExpenses: Expense[] = []

export const poHandoff: { item: PoItem | null } = { item: null }
export const PO_ITEMS: PoItem[] = [
  { id: 'pomfret', name: 'Fresh Silver Pomfret', sub: 'Big · in stock 9 kg', qty: '5', unit: 'kg', price: '410', per: '/kg' },
  { id: 'butter', name: 'Amul Butter · 100 g', sub: 'in stock 24 pcs', qty: '10', unit: 'pcs', price: '52', per: '/pc' },
]

export const inr = (v: number) => '₹' + Math.round(v).toLocaleString('en-IN')
export const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0
