// Excel workbook → rows of text, plus the pictures on them. Formulas are never run: the value Excel saved is used.
import { openZip, type Zip } from './zip'

/** `rows[i]` is Excel row i + 1. `photos`: the picture on a row, floating over it or placed in a cell. */
export type Sheet = { rows: string[][]; photos: Map<number, () => Promise<Blob>> }

const all = (n: Document | Element, tag: string) => [...n.getElementsByTagNameNS('*', tag)]
const one = (n: Document | Element, tag: string) => n.getElementsByTagNameNS('*', tag)[0] as Element | undefined
/** an attribute whatever its prefix is (r:id, r:embed) */
const attr = (n: Element | undefined, name: string) => n?.getAttribute(name) ?? [...(n?.attributes ?? [])].find(a => a.localName === name)?.value ?? ''
const relAttr = (n: Element | undefined, name: string) => [...(n?.attributes ?? [])].find(a => a.localName === name && a.prefix)?.value ?? ''

async function xml(zip: Zip, path: string) {
  const text = await zip.text(path)
  if (text.includes('<!DOCTYPE')) throw new Error('Unexpected XML')
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Damaged XML')
  return doc
}

/** "xl/worksheets" + "../media/a.png" → "xl/media/a.png" */
function resolve(dir: string, target: string) {
  if (target.startsWith('/')) return target.slice(1)
  const out = dir.split('/')
  for (const s of target.split('/')) if (s === '..') out.pop(); else if (s !== '.') out.push(s)
  return out.join('/')
}

/** The files a part points to, by relation id. */
async function links(zip: Zip, path: string) {
  const cut = path.lastIndexOf('/'), dir = path.slice(0, cut), rels = `${dir}/_rels/${path.slice(cut + 1)}.rels`
  if (!zip.has(rels)) return new Map<string, string>()
  return new Map(all(await xml(zip, rels), 'Relationship').filter(r => attr(r, 'TargetMode') !== 'External').map(r => [attr(r, 'Id'), resolve(dir, attr(r, 'Target'))]))
}

/** How a number is written: 0.1 shown as 10%, or a barcode kept long by a "0000000000000" format. */
type Style = { percent?: boolean; zeros?: number }
async function readStyles(zip: Zip): Promise<Style[]> {
  if (!zip.has('xl/styles.xml')) return []
  const doc = await xml(zip, 'xl/styles.xml')
  const own = new Map(all(doc, 'numFmt').map(f => [attr(f, 'numFmtId'), attr(f, 'formatCode')]))
  const cells = one(doc, 'cellXfs')
  return cells ? all(cells, 'xf').map(x => {
    const id = attr(x, 'numFmtId'), code = own.get(id) ?? ''
    return { percent: id === '9' || id === '10' || code.replace(/"[^"]*"/g, '').includes('%'), zeros: /^0{2,}$/.test(code) ? code.length : 0 }
  }) : []
}

/** Text of a shared or inline string, without the reading hints some languages carry. */
const plain = (n: Element) => all(n, 't').filter(t => t.parentElement?.localName !== 'rPh').map(t => t.textContent ?? '').join('')

function numberText(raw: string, style: Style = {}) {
  const n = Number(raw)
  if (raw === '' || !Number.isFinite(n)) return raw
  if (style.percent) return `${Number((n * 100).toPrecision(12))}%`
  if (Number.isInteger(n) && Math.abs(n) < 1e21) return BigInt(n).toString().padStart(style.zeros ?? 0, '0') // a barcode in full, never 8.9E+12
  return String(Number(n.toPrecision(15))) // 19.989999999999998 → 19.99
}

/** the page gets a moment to draw after this many rows */
const PAUSE = 1000
const LAST_ROW = 1048576, LAST_COLUMN = 16384 // of Excel itself
/** "AB12" → 27 */
const columnOf = (ref: string) => [...ref.replace(/\d/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

const TYPES: Record<string, string> = { png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' }
const picture = (zip: Zip, path: string) => async () =>
  new Blob([await zip.bytes(path) as BlobPart], { type: TYPES[path.split('.').pop()?.toLowerCase() ?? ''] ?? 'image/jpeg' })

/** "Place in cell" pictures: a cell's `vm` number leads through three lists to the picture's file. */
async function cellPictures(zip: Zip): Promise<(vm: number) => string | undefined> {
  const values = 'xl/richData/rdrichvalue.xml', rels = 'xl/richData/richValueRel.xml'
  if (![values, rels, 'xl/metadata.xml'].every(zip.has)) return () => undefined
  const [meta, rich, rel, files] = await Promise.all([xml(zip, 'xl/metadata.xml'), xml(zip, values), xml(zip, rels), links(zip, rels)])
  const marks = one(meta, 'valueMetadata'), future = all(meta, 'futureMetadata').find(f => attr(f, 'name') === 'XLRICHVALUE')
  const cells = marks ? all(marks, 'rc').map(r => Number(attr(r, 'v'))) : []
  const values2 = future ? all(future, 'rvb').map(r => Number(attr(r, 'i'))) : []
  const pictures = all(rich, 'rv').map(r => Number(one(r, 'v')?.textContent)), ids = all(rel, 'rel').map(r => relAttr(r, 'id'))
  return vm => files.get(ids[pictures[values2[cells[vm - 1]]]] ?? '')
}

/** Every sheet people can see, in order; each is read only when it is reached. */
export async function* readXlsx(buf: ArrayBuffer): AsyncGenerator<Sheet> {
  const zip = openZip(buf)
  const [book, files, styles, placed] = await Promise.all([xml(zip, 'xl/workbook.xml'), links(zip, 'xl/workbook.xml'), readStyles(zip), cellPictures(zip)])
  const shared = zip.has('xl/sharedStrings.xml') ? all(await xml(zip, 'xl/sharedStrings.xml'), 'si').map(plain) : []
  for (const s of all(book, 'sheet').filter(x => !attr(x, 'state').toLowerCase().includes('hidden'))) {
    const path = files.get(relAttr(s, 'id'))
    if (!path || !zip.has(path)) continue
    const doc = await xml(zip, path), rows: string[][] = [], photos: Sheet['photos'] = new Map()
    let read = 0
    for (const row of all(doc, 'row')) {
      if (++read % PAUSE === 0) await new Promise(r => setTimeout(r))
      const at = Number(attr(row, 'r')) - 1
      if (at >= LAST_ROW) throw new Error('Damaged sheet')
      const cells: string[] = rows[at >= 0 ? at : rows.length] = []
      for (const c of row.children) {
        const ref = c.getAttribute('r'), type = c.getAttribute('t'), raw = [...c.children].find(v => v.localName === 'v')?.textContent ?? '', picked = c.getAttribute('vm')
        const inCell = picked && placed(Number(picked))
        if (inCell && zip.has(inCell)) photos.set(rows.length - 1, picture(zip, inCell))
        const column = ref ? columnOf(ref) : cells.length
        if (column < LAST_COLUMN) cells[column] =
          type === 's' ? shared[Number(raw)] ?? '' : type === 'inlineStr' ? plain(c) : type === 'str' ? raw : type === 'e' ? '' : numberText(raw, styles[Number(c.getAttribute('s'))])
      }
    }
    const drawing = (await links(zip, path)).get(relAttr(one(doc, 'drawing'), 'id'))
    if (drawing && zip.has(drawing)) {
      const [media, art] = await Promise.all([links(zip, drawing), xml(zip, drawing)])
      for (const a of [...all(art, 'twoCellAnchor'), ...all(art, 'oneCellAnchor')]) {
        const from = one(a, 'from'), file = media.get(relAttr(one(a, 'blip'), 'embed'))
        const at = Number(from && one(from, 'row')?.textContent)
        if (file && zip.has(file) && !photos.has(at)) photos.set(at, picture(zip, file))
      }
    }
    yield { rows, photos }
  }
}
