// npm run tokens: finds colours and text sizes typed by hand instead of a name from src/tokens.css, and names that do not exist.
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

// Pictures, printed paper, QR codes, camera code and other brands' colours keep their own values.
const OWN = /tokens\.css|Art\.tsx|\/art\.(tsx|css)|artParts|Illustration|Tutorials|SuccessModal|Onboarding\.tsx|ColourPicker|StoreColourView|storeTheme|storeColour|Qr\.tsx|BuyImg|settings\/label\/|data\/(buy|photo)\.ts|bulkadd\/photo\.ts/
const src = join(import.meta.dirname, '..', 'src')
const files = readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(tsx?|css)$/.test(f.name)).map(f => join(f.parentPath, f.name))
const names = new Set([...readFileSync(join(src, 'tokens.css'), 'utf8').matchAll(/--((?:text-color|background-color|border-color|color|text)-[\w-]+):/g)].map(m => m[1]))
const has = (use, name) => names.has(`color-${name}`) || names.has(`${{ text: 'text-color', bg: 'background-color', border: 'border-color' }[use]}-${name}`) || (use === 'text' && names.has(`text-${name}`))
const FAMILY = 'primary|neutral|slate|success|danger|warning|buy|brand|surface|button|input|badge|body|heading|display|caption'

let bad = 0
for (const file of files) {
  const path = relative(src, file).replaceAll('\\', '/')
  if (path === 'tokens.css') continue
  readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' ')).split(/\r?\n/).forEach((line, i) => {
    const code = line.replace(/(^|\s)\/\/ .*$/, '')
    const found = [
      ...code.matchAll(/[\w-]+-\[#[^\]]*\]|[\w-]+-\[rgba?\([^\]]*\]|(?<![\w-])text-\[(?:[89]|\d\d)(?:\.\d+)?px\]/g),
      ...(OWN.test(path) ? [] : code.matchAll(/(?<![\w&/])#(?!\d{3}\b)(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3})(?=["'\s,;)`])|rgba?\(/gi)),
    ].map(m => m[0])
    for (const m of code.matchAll(new RegExp(`(?<![\\w-])(text|bg|border)-((?:${FAMILY})(?:-[\\w]+)*)(?![\\w[-])`, 'g'))) if (!has(m[1], m[2])) found.push(`${m[0]} (no such name)`)
    for (const m of code.matchAll(/var\(--((?:color|text-color|background-color|border-color)-[\w-]+)\)/g)) if (!names.has(m[1])) found.push(`${m[0]} (no such name)`)
    for (const f of new Set(found)) { bad++; console.log(`src/${path}:${i + 1}  ${f}`) }
  })
}
console.log(bad ? `\n${bad} to fix: use a name from src/tokens.css` : 'All colours and text sizes use names from src/tokens.css')
process.exit(bad ? 1 : 0)
