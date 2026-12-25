// npm run words · lists the texts of the app that have no translation yet, for each language in src/i18n/words.
// npm run words all · every text the app can show, with the file it is in.
// A changing part is {}: `${n} items` → "{} items"; a choice gives one text each: n === 1 ? 'item' : 'items'.
import ts from 'typescript'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/** attributes and object keys that hold something else than text to read */
const NOT_TEXT = /^(className|class|\w*Class|\w*ClassName|cls|src|srcSet|href|id|ids|type|role|d|viewBox|key|keys|k|icon\w*|\w*[iI]con|img\w*|\w*Img|illus|photo|avatar|fill|stroke\w*|style|data-.*|htmlFor|inputMode|accept|target|rel|method|value|variant|size|tone|kind|code|color|colour|bg|hex|animation|transition|transform|position|cursor|display|upi\w*|email|phone|gstin|sku|barcode|slug|url|storeId|route|tab|block|behavior|autoComplete|align|preserveAspectRatio|gridTemplateColumns)$/
/** sample data (a shop's own products, people and addresses stay as typed), the phone's pages, and what never shows a word */
const SKIP = /[\\/](scan|phone|i18n)[\\/]|main\.tsx|vite-env|Kbd\.tsx|LabelSticker|Receipt\.tsx|newbill[\\/](catalogue|data)\.ts|products[\\/]data\.ts|(orders|customers|vendors)[\\/]data\.ts|reports[\\/]sample|data[\\/](buy|orderNo|today|stores)\.ts|settingsState|platform\.ts/
/** words from the skipped files that a screen does show, and short ones the script can't tell from code */
const ALSO = readFileSync(new URL('./words-also.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean)

const DATE = /(\{\} ?)?\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b(,? ?\{\})?/g
/** a text as the app looks it up; "a · b" is looked up part by part */
export const keysOf = text => text.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&apos;/g, "'").replace(/\s+/g, ' ').trim().replace(/₹?\d[\d,]*(\.\d+)?/g, '{}').replace(/₹\{\}/g, '{}')
  .replace(DATE, m => (m.trim() === m && !m.includes('{}') ? m : '{}')).split(/ ?· ?/).map(s => s.replace(/(\{\})+/g, '{}').replace(/^[^A-Za-z{(“"‘]+|[\s:]+$/g, '').trim())
  .filter(s => /[A-Za-z]{2}/.test(s) && !isCode(s))
const isCode = s => /^(text|bg|border)-[a-z]|[\u0900-\u0dff]|^[a-z0-9_.{}-]+$|^[a-z]+[A-Z]\w*$|^[LG]{6}$|^\w+(\/[\w{}.-]+)+$|^[MlLCvhHzZ{} ,.-]+$|gradient|^hsl|^(crispEdges|sell\.|ill-|SHA-|AES-|upi:|ok \{)|\.(com|png|svg|pdf)|^[A-Z]?\{\}[A-Z]\{\}|^M\{\} \{\}|^(ORD|FCB|AB-|E\{)/.test(s) || /[\\<>]|=\S|\S=|;(?! )|https?:|^[./#@[&]|^\{\}[a-z]{1,3}$|cubic-bezier|\b(scale|translate|rotate|url|minmax|var|rgba?)\(|\b(px|bg-|rounded|absolute|text-\[|leading-|flex)|^(Alt|Ctrl|Shift)\b.{0,8}$|^(Page[UD]\w+|Arrow\w+|Key[A-Z]|Digit\d|Escape|Backspace|Enter|Tab|Esc|Bksp|Space|AM|PM)$|^[A-Z]{1,3}$|[A-Z]{4}\{\}|en-(US|GB|IN)/.test(s)

const isElement = n => ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n)
const join2 = parts => parts.reduce((acc, p) => (acc && p ? acc.flatMap(a => p.map(b => a + b)).slice(0, 24) : null), [''])

/** every text an expression can give; null = an element, which splits the text around it */
function texts(n) {
  if (!n) return ['']
  if (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n)) return texts(n.expression)
  if (ts.isStringLiteralLike(n)) return [n.text]
  if (isElement(n)) return null
  if (ts.isConditionalExpression(n)) { const a = texts(n.whenTrue), b = texts(n.whenFalse); return a && b && [...a, ...b] }
  if (ts.isBinaryExpression(n)) {
    const op = n.operatorToken.kind, K = ts.SyntaxKind
    if (op === K.AmpersandAmpersandToken) { const b = texts(n.right); return b && ['', ...b] }
    if (op === K.BarBarToken || op === K.QuestionQuestionToken) { const a = texts(n.left), b = texts(n.right); return a && b && [...a, ...b] }
    if (op === K.PlusToken) return join2([texts(n.left), texts(n.right)])
    return ['{}']
  }
  if (ts.isTemplateExpression(n)) return join2([[n.head.text], ...n.templateSpans.flatMap(s => [texts(s.expression) ?? ['{}'], [s.literal.text]])])
  if (n.kind === ts.SyntaxKind.NullKeyword || n.kind === ts.SyntaxKind.FalseKeyword) return ['']
  let el = false; const look = x => { if (isElement(x)) el = true; else ts.forEachChild(x, look) }; look(n)
  return el ? null : ['{}']
}

/** text → { file, and the whole sentence when elements split it } */
export function appTexts(root = 'src') {
  const out = new Map()
  // (sub-categories list their product ids in small letters)
  const add = (s, file, whole) => (/subCategories/.test(file) && /^[a-z]/.test(s) ? [] : keysOf(s)).forEach(k => out.has(k) || out.set(k, { file, whole }))
  const read = file => {
    const visit = n => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return
      if (ts.isElementAccessExpression(n)) return visit(n.expression) // { cash: 'Cash', upi: 'UPI' }[method]
      if (ts.isJsxAttribute(n) && NOT_TEXT.test(n.name.getText())) { const x = n.initializer?.expression; if (x && !ts.isStringLiteralLike(x) && !ts.isTemplateExpression(x) && !ts.isConditionalExpression(x)) visit(x); return }
      if (ts.isPropertyAssignment(n) && NOT_TEXT.test(n.name.getText().replace(/['"]/g, ''))) { if (!ts.isStringLiteralLike(n.initializer) && !ts.isTemplateExpression(n.initializer) && !ts.isConditionalExpression(n.initializer)) visit(n.initializer); return }
      if (ts.isBinaryExpression(n) && /^[=!]==?$/.test(n.operatorToken.getText())) return
      if (ts.isCaseClause(n)) return n.statements.forEach(visit)
      if (ts.isNewExpression(n) && /Error|RegExp/.test(n.expression.getText())) return
      if (ts.isCallExpression(n) && /(querySelector\w*|closest|matches|go|getItem|setItem|\w+EventListener|includes|startsWith|endsWith|split|join|indexOf|replace|\w+Attribute|import|cx|toLocale\w+)$/.test(n.expression.getText())) { n.arguments.forEach(a => ts.isStringLiteralLike(a) || ts.isTemplateExpression(a) || visit(a)); visit(n.expression); return }
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
        const pieces = n.children.map(c => (ts.isJsxText(c) ? [c.containsOnlyTriviaWhiteSpaces ? '' : c.text] : ts.isJsxExpression(c) ? texts(c.expression) : null))
        const split = pieces.some(p => p === null) && pieces.filter(p => p?.some(s => /[A-Za-z]{2}/.test(s))).length
        const whole = split ? pieces.map((p, i) => (p ? p.find(Boolean) ?? '' : `[${n.children[i].getText().replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').slice(0, 30)}]`)).join('').replace(/\s+/g, ' ').trim() : undefined
        let run = ['']
        const flush = () => { run.forEach(r => add(r, file, whole)); run = [''] }
        pieces.forEach((t, i) => {
          if (t) run = run.flatMap(a => t.map(b => a + b)).slice(0, 48)
          else flush()
          if (!ts.isJsxText(n.children[i])) visitInside(n.children[i], !!t)
        })
        flush()
        n.openingElement?.attributes.properties.forEach(visit)
        return
      }
      if (ts.isTemplateExpression(n)) { texts(n)?.forEach(s => add(s, file)); n.templateSpans.forEach(s => visit(s.expression)); return }
      if (ts.isStringLiteralLike(n) && /[A-Z]|[a-z] [a-z]/.test(n.text)) add(n.text, file)
      ts.forEachChild(n, visit)
    }
    // the text of `{n} items{more && ' left'}` is already read as one; only what is inside calls is left to look at
    const visitInside = (c, read) => {
      if (!read) return visit(c)
      const deep = x => { if (ts.isCallExpression(x) || isElement(x)) visit(x); else ts.forEachChild(x, deep) }; deep(c)
    }
    visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX))
  }
  const walk = d => readdirSync(d, { withFileTypes: true }).forEach(f => { const p = join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.tsx?$/.test(p) && !SKIP.test(p)) read(p) })
  walk(root)
  ALSO.forEach(k => out.has(k) || out.set(k, { file: 'also' }))
  return out
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = appTexts()
  if (process.argv[2] === 'all') for (const [k, { file, whole }] of all) console.log([k, file.replace(/^src[\\/]/, ''), whole].filter(Boolean).join('\t'))
  else for (const f of readdirSync('src/i18n/words')) {
    const have = JSON.parse(readFileSync(join('src/i18n/words', f), 'utf8')), left = [...all.keys()].filter(k => !have[k])
    console.log(`${f}: ${left.length ? `${left.length} without a translation\n  ${left.join('\n  ')}` : 'complete'}`)
  }
}
