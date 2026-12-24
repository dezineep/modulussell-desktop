// Which column holds what, worked out from its heading, whatever the shop calls it and whatever other columns there are.

export type Column = 'name' | 'mrp' | 'sell' | 'cost' | 'discount' | 'stock' | 'unit' | 'barcode' | 'category' | 'sub' | 'variants' | 'photo'
  | 'brand' | 'hsn' | 'gst' | 'halfGst' | 'gstInside' | 'low' | 'least' | 'about' | 'batch' | 'expiry'

/** Words each column goes by, the surest first. A heading belongs to the first column that fits, so "Sub-category" is
 * tried before "Category", "Purchase price" before "Price" and "Item category" before "Item". */
const WORDS: [Column, string[]][] = [
  ['gstInside', ['priceincludegst', 'priceincludetax', 'priceincludinggst', 'mrpincludegst', 'gstincluded', 'gstinclusive', 'gstincl', 'taxincluded', 'taxinclusive', 'taxincl', 'inclusiveofgst', 'inclusiveoftax', 'inclusivegst', 'inclusivetax', 'taxtype', 'gsttype']],
  ['batch', ['batch', 'lot']],
  ['expiry', ['expiry', 'expire', 'exp', 'bestbefore', 'usebefore', 'useby']],
  ['about', ['detail', 'about', 'aboutproduct', 'longdescription', 'shortdescription']],
  ['least', ['minimumsell', 'minsell', 'minimumsale', 'minsale', 'minimumorder', 'minorder', 'moq', 'leastorder']],
  ['low', ['lowstock', 'minimumstock', 'minstock', 'stockmin', 'stockalert', 'reorderlevel', 'reorderpoint', 'reorder', 'safetystock', 'alertqty', 'alertquantity', 'alertlevel', 'minimumqty', 'minqty', 'qtymin', 'minimumquantity', 'minquantity', 'minimumlevel', 'minlevel']],
  ['hsn', ['hsn', 'hsnsac', 'sac']],
  ['halfGst', ['cgst', 'sgst']],
  ['gst', ['gst', 'tax', 'vat', 'igst']],
  ['brand', ['brand', 'company', 'manufacturer', 'manufacture', 'manufacturedby', 'marketedby', 'mfgby', 'mfdby', 'mfr', 'maker', 'make']],
  ['sub', ['subcategory', 'subcatagory', 'subcat', 'subgroup', 'subtype']],
  ['photo', ['productimage', 'photo', 'image', 'picture', 'img', 'pic']],
  ['barcode', ['barcode', 'barcod', 'ean', 'upc', 'gtin', 'scancode']],
  ['cost', ['purchaseprice', 'purchaserate', 'purchasecost', 'costprice', 'costrate', 'buyingprice', 'buyingrate', 'buyingcost', 'buyprice', 'landingprice', 'landingcost', 'dealerprice', 'wholesaleprice', 'prate', 'pprice', 'cost', 'cp']],
  ['sell', ['sellingprice', 'sellingrate', 'saleprice', 'salerate', 'sellprice', 'offerprice', 'ourprice', 'customerprice', 'discountedprice', 'discountprice', 'netprice', 'finalprice', 'srate', 'sprice', 'sp']],
  ['mrp', ['mrp', 'maximumretailprice', 'maxretailprice', 'printedprice', 'listprice', 'retailprice', 'unitprice', 'price', 'rate']],
  ['discount', ['discount', 'discout', 'disc', 'dis', 'offer', 'off']],
  ['category', ['category', 'productgroup', 'itemgroup', 'producttype', 'itemtype', 'department', 'group']],
  ['variants', ['variant', 'variation', 'option']],
  ['stock', ['stockinhand', 'currentstock', 'closingstock', 'openingstock', 'availablestock', 'stock', 'quantity', 'quantiy', 'qty', 'qnty', 'qtty', 'stok', 'inventory', 'onhand', 'balance', 'available']],
  ['unit', ['primaryunit', 'unit', 'uom', 'measure']],
  ['name', ['productname', 'itemname', 'product', 'item', 'good', 'article', 'name', 'title', 'particular', 'description']],
]
const RATE = 'rate percent percentage pct slab of on product item output'
/** The only other words these may come with: "GST rate" is the rate, "GST amount" and "GST no." are something else. */
const ONLY_WITH: Partial<Record<Column, Set<string>>> = Object.fromEntries(Object.entries({
  gstInside: '', about: '', batch: 'code no number', expiry: 'date on', gst: RATE, halfGst: RATE, brand: 'name product item', hsn: 'code no number sac product item',
  low: 'level limit warning alert reminder point at qty quantity product item unit', least: 'qty quantity order sell sale product item',
}).map(([column, words]) => [column, new Set(words.split(' '))]))
/** Other details shops keep: "Item code", "Brand name", "Stock value" and "GST rate" are none of the columns above. */
const OTHER = new Set(('brand company manufacturer maker supplier vendor party customer sku code id hsn sac gst cgst sgst igst tax vat cess date expiry exp mfg batch lot rack shelf bin '
  + 'location warehouse minimum min maximum max reorder low alert value amount total sold profit margin serial sr sl no number remark note status warranty').split(' '))
/** says more about the same thing: "MRP incl. GST", "Cost per piece", "Qty in pcs" */
const ASIDE = /\b(incl\w*|excl\w*|with|without|per|in)\b(?! hand\b| stock\b).*/
const LOOK_IN = 15 // rows from the top: a shop name or date often comes first

/** words most often misspelt: Purches, Purchace, Catagory, Categery */
const spelt = (w: string) => w.replace(/^purch\w*/, 'purchase').replace(/^cat[ae]g\w*r\w*/, 'category')
const wordsOf = (heading: string) => heading.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/\b(m\.\s*r\.\s*p|h\.\s*s\.\s*n|g\.\s*s\.\s*t)\b/g, w => w.replace(/[^a-z]/g, '')).split(/[^a-z0-9]+/).filter(Boolean).map(w => spelt(w.replace(/(?<=[a-z]{3})s$/, '')))

/** The column a heading names, and how sure that is (0 = exactly its first word). */
function read(heading: string): { column: Column; doubt: number } | undefined {
  const full = wordsOf(heading), all = full.join('')
  for (const [column, list] of WORDS) if (list.includes(all)) return { column, doubt: list.indexOf(all) / 100 }
  const short = wordsOf(heading.replace(/\([^)]*\)/g, ' ')).join(' ').replace(ASIDE, '').trim(), words = short ? short.split(' ') : full
  const runs = words.flatMap((_, i) => words.slice(i).map((_, n) => ({ text: words.slice(i, i + n + 1).join(''), long: n + 1, from: i })))
  for (const [column, list] of WORDS) {
    const hits = runs.filter(r => list.includes(r.text)), best = Math.max(0, ...hits.map(r => r.long))
    if (!best) continue
    const long = hits.find(r => r.long === best)!, only = ONLY_WITH[column]
    if (only) {
      if (words.every((w, i) => (i >= long.from && i < long.from + best) || only.has(w))) return { column, doubt: words.length - best }
      continue
    }
    // a barcode is a "code" and a "number"
    if (column !== 'barcode' && column !== 'discount' && words.some(w => OTHER.has(w))) return
    return { column, doubt: words.length - best + Math.min(...hits.filter(r => r.long === best).map(r => list.indexOf(r.text))) / 100 }
  }
}

export type Columns = { /** row the headings are on */ row: number; at: Partial<Record<Column, number>>; headings: string[]; /** headings of columns that are left out */ unused: string[] }

/** The row with the most known headings, a product name among them. */
export function findColumns(rows: string[][]): Columns | undefined {
  let best: Columns | undefined
  for (let row = 0; row < Math.min(rows.length, LOOK_IN); row++) {
    const headings = Array.from(rows[row] ?? [], h => (h ?? '').trim()), at: Columns['at'] = {}
    const found = headings.flatMap((h, i) => { const r = h ? read(h) : undefined; return r ? [{ ...r, i }] : [] }).sort((a, b) => a.doubt - b.doubt)
    for (const { column, i } of found) {
      if (at[column] == null) at[column] = i
      else if (column === 'mrp' && at.sell == null && !found.some(f => f.column === 'sell')) at.sell = i // "MRP" and "Price": the second is what customers pay
      else if (column === 'name' && at.about == null && /descri|detail/i.test(headings[i])) at.about = i // a name and a description
    }
    // a lone "Product list 2026" is a title, not a heading
    const known = Object.keys(at).length, sure = at.name != null && (known > 1 || found.find(f => f.column === 'name')!.doubt < 1)
    if (!sure || known <= Object.keys(best?.at ?? {}).length) continue
    best = { row, at, headings, unused: headings.filter((h, i) => h && !Object.values(at).includes(i) && !found.some(f => f.i === i && f.column === 'halfGst')) }
  }
  return best
}
