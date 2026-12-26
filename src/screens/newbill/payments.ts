// The ways to pay a bill, and how they are named.
/** `bank` and `cheque` sit under the Others pill */
export type PayId = 'upi' | 'cash' | 'card' | 'split' | 'later' | 'bank' | 'cheque'
/** in the order they show, everywhere */
export const SPLIT_WAYS = ['upi', 'cash', 'card', 'other', 'later'] as const
export type SplitParts = Record<(typeof SPLIT_WAYS)[number], number>
export const isOther = (m: PayId): m is 'bank' | 'cheque' => m === 'bank' || m === 'cheque'

export const inr = (v: number) => '₹' + v.toLocaleString('en-IN')
const LABEL: Record<PayId | 'other', string> = { upi: 'UPI', cash: 'Cash', card: 'Card', split: 'Split', later: 'Pay later', other: 'Others', bank: 'Bank transfer', cheque: 'Cheque' }
/** a split with a Pay later part: the rest is on the customer's dues */
export const PART_PAID = 'Part paid'
/** How a paid bill names its payment: "UPI", "Cash", "Cheque", "Split", "Part paid", "Pay later". A split with all of it in one box is that one. */
export const payLabel = (m: PayId | 'other', split?: SplitParts | null) => {
  const used = m === 'split' && split ? SPLIT_WAYS.filter(k => split[k]) : []
  return used.length === 1 ? LABEL[used[0]] : used.includes('later') ? PART_PAID : LABEL[m]
}
/** The ways a split bill was paid, one line each; none when it was paid one way. */
export const splitLines = (split: SplitParts | undefined, at: Date, settled = false) => {
  const used = split ? SPLIT_WAYS.filter(k => split[k]) : []
  return !split || used.length < 2 ? [] : used.map(k => ({ label: k !== 'later' ? LABEL[k] : settled ? 'Dues paid' : `${LABEL.later} · due ${creditDue(at)}`, value: inr(split[k]), due: k === 'later' && !settled }))
}
/** heading of the bill just made */
export const paidTitle = (paidBy: string) => (paidBy === LABEL.later ? 'Saved on credit' : paidBy === PART_PAID ? PART_PAID : 'Bill paid')
/** under "Edit order", "Return items" and "Cancel this order?": what came in and what is still due */
export const paidLine = (id: string, amount: number, by: string, owed: number) => {
  const got = amount - owed
  return [`Order ${id}`, got > 0 && (owed ? `${inr(got)} paid` : `paid ${inr(got)} by ${by}`), owed > 0 && `${inr(owed)} due`].filter(Boolean).join(' · ')
}
/** What is still to be shared out (below 0: too much). */
export const splitLeft = (split: SplitParts | null, total: number) => Math.round((total - (split ? SPLIT_WAYS.reduce((t, k) => t + split[k], 0) : 0)) * 100) / 100
/** a split that adds up, but no one is on the bill to pay the later part */
export const needsWho = (m: PayId, split: SplitParts | null, total: number, customer: unknown) => m === 'split' && !!split?.later && !customer && splitLeft(split, total) === 0
/** Only a split that adds up to the bill can be marked received, with a customer for its Pay later part. */
export const canTake = (m: PayId, split: SplitParts | null, total: number, customer: unknown) => m !== 'split' || (splitLeft(split, total) === 0 && !needsWho(m, split, total, customer))
/** in place of the payment on a ₹0 bill */
export const NO_PAYMENT = 'No payment'
/** Pay later bills are due on the shop's settle day (5th, see Credit settings) of next month: "5 Jan". */
/** the next day the customer settles, e.g. the 5th */
export const dueOn = (from = new Date(), day = 5) => new Date(from.getFullYear(), from.getMonth() + (from.getDate() >= day ? 1 : 0), day)
export const creditDue = (from?: Date, day?: number) => dueOn(from, day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
