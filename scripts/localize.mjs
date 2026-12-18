// Usage: node scripts/localize.mjs <file.tsx> [...more]
// 1) Downloads every temporary Figma MCP asset URL into public/figma/ and rewrites it to /figma/<id>.<ext>
// 2) Strips Figma's font-family classes ('Plus_Jakarta_Sans:Medium' is not a real CSS family) so the
//    inherited Plus Jakarta Sans + font-weight classes apply.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'public', 'figma')
fs.mkdirSync(outDir, { recursive: true })
const re = /https:\/\/www\.figma\.com\/api\/mcp\/asset\/([0-9a-f-]+)(\.(svg|png|jpg|jpeg|gif|webp))?/g
for (const f of process.argv.slice(2)) {
  let src = fs.readFileSync(f, 'utf8')
  const urls = [...new Set([...src.matchAll(re)].map(m => m[0]))]
  for (const u of urls) {
    const m = u.match(/asset\/([0-9a-f-]+)(\.\w+)?/)
    let ext = m[2] || ''
    const existing = fs.readdirSync(outDir).find(n => n.startsWith(m[1]))
    let name = existing
    if (!name) {
      const res = await fetch(u)
      if (!res.ok) { console.error('FAIL', res.status, u); continue }
      const buf = Buffer.from(await res.arrayBuffer())
      if (!ext) {
        const ct = res.headers.get('content-type') || ''
        ext = ct.includes('svg') ? '.svg' : ct.includes('png') ? '.png' : ct.includes('jpeg') ? '.jpg' : '.bin'
      }
      name = m[1] + ext
      fs.writeFileSync(path.join(outDir, name), buf)
    }
    src = src.split(u).join('/figma/' + name)
  }
  src = src
    .replace(/font-\[family-name:var\([^\]]*?\)\]/g, '')
    .replace(/font-\['Plus_Jakarta_Sans:[^']*'\]/g, '')
    .replace(/font-\['Plus_Jakarta_Sans'\]/g, '')
    .replace(/font-\['([^':]+):[^']*'\]/g, "font-['$1']")
    .replace(/className="[ 	]+/g, 'className="')
  fs.writeFileSync(f, src)
  console.log(path.basename(f), 'assets:', urls.length, 'left:', (src.match(re) || []).length)
}
