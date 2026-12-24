// The chosen file → one item per product, as written in the file. Loaded only when a file is picked.
import { findColumns, type Column } from './columns'
import { readCsv } from './readCsv'
import { readXlsx, type Sheet } from './readXlsx'
import { MAX_TEXT, TooMuch } from './zip'

/** Shown in the drop box, in place of its usual text. */
export class FileProblem extends Error {
  constructor(readonly title: string, readonly detail: string) { super(title) }
}
export type Item = { cells: Partial<Record<Column, string>>; /** the discount heading says rupees */ rupeesOff: boolean; photo?: () => Promise<Blob> }
export type ProductFile = { name: string; items: Item[]; unused: string[] }

/** the whole file is held in memory while its photos are made small */
export const MAX_MB = 50

async function* csvSheet(buf: ArrayBuffer): AsyncGenerator<Sheet> {
  if (buf.byteLength > MAX_TEXT) throw new TooMuch()
  yield { rows: readCsv(buf), photos: new Map() }
}

/** Lines of a printed list that are not a product: sums, page numbers, and the headings again on every page. */
function isBetween(row: string[], headings: string[], name: number) {
  const cells = row.flatMap((c, i) => (c?.trim() ? [{ i, text: c.trim() }] : []))
  return cells.some(c => /^(grand |sub[ -]?|page )?total\s*:?$/i.test(c.text)) || (cells.length > 1 && cells.every(c => c.text === headings[c.i]))
    || (cells.length === 1 && (cells[0].i !== name || /^page \d+( of \d+)?$/i.test(cells[0].text)))
}

const startsWith = (buf: ArrayBuffer, ...bytes: number[]) => { const b = new Uint8Array(buf, 0, Math.min(bytes.length, buf.byteLength)); return bytes.every((x, i) => b[i] === x) }

/** By what is inside, not only by its name: a renamed file still opens, or says why it can't. */
function sheetsOf(file: File, buf: ArrayBuffer) {
  if (startsWith(buf, 0x50, 0x4b)) return readXlsx(buf)
  if (startsWith(buf, 0xd0, 0xcf, 0x11, 0xe0)) { // old Excel, or a new one locked with a password
    if (/\.xls$/i.test(file.name)) throw new FileProblem('This is an old Excel file (.xls)', 'In Excel, use Save As and pick “Excel Workbook (.xlsx)”')
    throw new Error('Locked')
  }
  if (/\.(csv|tsv|txt)$/i.test(file.name)) return csvSheet(buf)
  if (/\.xls[xm]?$/i.test(file.name)) throw new Error('Not a workbook')
  throw new FileProblem('This file type can’t be read', 'Choose an Excel (.xlsx) or CSV file instead')
}

export async function readFile(file: File): Promise<ProductFile> {
  if (!file.size) throw new FileProblem('This file is empty', 'Add your products and drop it again')
  if (file.size > MAX_MB * 1024 * 1024) throw new FileProblem('This file is too big', `Choose one up to ${MAX_MB} MB. Smaller photos help`)
  try {
    const buf = await file.arrayBuffer()
    let filled = false, headed = false
    for await (const { rows, photos } of sheetsOf(file, buf)) {
      filled ||= rows.some(r => r?.some(c => c?.trim()))
      const columns = findColumns(rows)
      if (!columns) continue
      headed = true
      const { row, at, headings, unused } = columns, rupeesOff = /₹|rs|rupee|amount/i.test(headings[at.discount ?? -1] ?? '')
      const items = rows.flatMap((cells, n): Item[] => (n <= row || isBetween(cells, headings, at.name!) ? []
        : [{ cells: Object.fromEntries(Object.entries(at).map(([c, i]) => [c, (cells[i] ?? '').trim()])), rupeesOff, photo: photos.get(n) }]))
        .filter(i => Object.values(i.cells).some(Boolean))
      if (items.length) return { name: file.name, items, unused }
    }
    if (!filled) throw new FileProblem('This file is empty', 'Add your products and drop it again')
    throw headed ? new FileProblem('Only headings found', 'Add your products in the rows below the headings')
      : new FileProblem('No product names found', 'Add a heading called “Product name” above your list')
  } catch (e) {
    if (e instanceof FileProblem) throw e
    if (e instanceof TooMuch) throw new FileProblem('There is too much in this file', 'Keep only your product list in it, then drop it again')
    throw new FileProblem('This file can’t be opened', 'It may be damaged or locked with a password')
  }
}
