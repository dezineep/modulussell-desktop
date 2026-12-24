// Dates as shops write them → "26 Mar, 2027", the way the date field keeps them.
import { fmtDate } from '../../../components/ui/DateRangeModal'

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
/** day 0 of the numbers Excel keeps dates as */
const EXCEL_START = Date.UTC(1899, 11, 30)

const year = (y: string) => Number(y) + (y.length < 3 ? 2000 : 0)
/** no day: good until the end of that month */
function made(y: number, month: number, day?: number) {
  const d = new Date(y, month - (day ? 1 : 0), day ?? 0)
  return y >= 2000 && y < 2100 && month >= 1 && month <= 12 && (!day || d.getDate() === day) ? fmtDate(d) : ''
}

/** "26-03-2027", "26 Mar 27", "Mar 2027", "03/27", 2027-03-26 or Excel's own date number; '' when it isn't a date. The day comes first, unless only the month can. */
export function readDate(written: string): string {
  const text = written.trim().toLowerCase().replace(/[t\s]\d{1,2}:\d{2}.*$/, '')
  if (/^\d{5}(\.\d+)?$/.test(text)) { const d = new Date(EXCEL_START + Math.floor(Number(text)) * 864e5); return made(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) }
  const p = text.split(/[^a-z0-9]+|(?<=\d)(?=[a-z])|(?<=[a-z])(?=\d)/).filter(w => w && !/^(st|nd|rd|th)$/.test(w))
  const named = p.findIndex(w => MONTHS.includes(w.slice(0, 3)))
  if (named >= 0) p[named] = `${MONTHS.indexOf(p[named].slice(0, 3)) + 1}`
  if (p.length < 2 || p.length > 3 || !p.every(w => /^\d{1,4}$/.test(w))) return ''
  if (p.length === 2) return p[0].length === 4 ? made(year(p[0]), Number(p[1])) : made(year(p[1]), Number(p[0]))
  if (p[0].length === 4) return made(year(p[0]), Number(p[1]), Number(p[2]))
  if (named === 0) return made(year(p[2]), Number(p[0]), Number(p[1]))
  return made(year(p[2]), Number(p[1]), Number(p[0])) || made(year(p[2]), Number(p[0]), Number(p[1]))
}
