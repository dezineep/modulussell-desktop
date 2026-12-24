// CSV file → rows of text. Works out the letters' encoding and whether commas, semicolons or tabs separate the columns.

function decode(buf: ArrayBuffer) {
  const [a, b] = new Uint8Array(buf, 0, Math.min(2, buf.byteLength))
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(buf) // Excel's "Unicode text"
  if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(buf)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { return new TextDecoder('windows-1252').decode(buf) }
}

/** the separator found most in the first lines, outside quotes */
function separator(text: string) {
  const head = text.slice(0, 4000).replace(/"[^"]*"/g, '')
  return [',', ';', '\t'].map(s => ({ s, n: head.split(s).length })).sort((x, y) => y.n - x.n)[0].s
}

export function readCsv(buf: ArrayBuffer): string[][] {
  let text = decode(buf)
  const told = /^sep=(.)\r?\n/i.exec(text) // Excel's own first line
  if (told) text = text.slice(told[0].length)
  const sep = told?.[1] ?? separator(text), rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const endCell = () => { row.push(cell.replace(/^="(.*)"$/, '$1')); cell = '' } // ="0123" is how some programs keep a zero
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (c === '"' && (cell === '' || cell === '=')) { quoted = true; cell = '' }
    else if (c === sep) endCell()
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      endCell(); rows.push(row); row = []
    } else cell += c
  }
  if (cell || row.length) { endCell(); rows.push(row) }
  return rows
}
