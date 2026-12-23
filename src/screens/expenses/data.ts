// Expenses data (Figma 19 · Expenses 3163:32001, 19a category picker 3381:51806, 19b–19l forms, 19m stock purchase).
import { TEAM } from '../../data/team'
import { TODAY } from '../../data/today'

export const IMG = {
  growth: '/figma/exp-growth.svg',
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
export const DATES = [`Today, ${TODAY.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, 'Yesterday'] as const

/* ---------- recent expenses table ---------- */

export type Expense = {
  id: string; name: string; sub?: string; icon: string; cat: string; via: PayMode | 'Unpaid'; date: string; amount: number
  /** stock purchase: what the purchase order held (opens PO created after saving) */
  po?: { vendor: string; phone: string; items: PoItem[] }
}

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

/* ---------- summary ---------- */

export const RANGES = ['Today', '1 Week', '1 Month'] as const
export type Range = (typeof RANGES)[number]
/* ---------- 19m stock purchase ---------- */

export type PoItem = { id: string; name: string; sub: string; qty: string; unit: string; price: string; per: string }
/** Set by Products' "Create purchase order" (after Product added): the next stock purchase starts with this item. */
export const poHandoff: { item: PoItem | null } = { item: null }
export const PO_ITEMS: PoItem[] = [
  { id: 'pomfret', name: 'Fresh Silver Pomfret', sub: 'Big · in stock 9 kg', qty: '5', unit: 'kg', price: '410', per: '/kg' },
  { id: 'butter', name: 'Amul Butter · 100 g', sub: 'in stock 24 pcs', qty: '10', unit: 'pcs', price: '52', per: '/pc' },
]

export const inr = (v: number) => '₹' + Math.round(v).toLocaleString('en-IN')
export const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0
