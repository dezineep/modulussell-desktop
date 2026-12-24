// An .xlsx file is a zip of XML files. This opens one without a library: the browser unpacks each part when it is asked for.

/** The most one part may unpack to: a small file can hold gigabytes, which would freeze or close the page. */
export const MAX_TEXT = 20 * 1024 * 1024
const MAX_PICTURE = 15 * 1024 * 1024
export class TooMuch extends Error {}

export type Zip = { has: (path: string) => boolean; bytes: (path: string) => Promise<Uint8Array>; text: (path: string) => Promise<string> }

async function inflate(data: Uint8Array, max: number): Promise<Uint8Array> {
  const reader = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > max) { await reader.cancel(); throw new TooMuch() }
    parts.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

export function openZip(buf: ArrayBuffer): Zip {
  const view = new DataView(buf)
  // the list of parts is at the end, before a comment of up to 64 KB
  let end = buf.byteLength - 22
  const stop = Math.max(0, end - 65535)
  while (end >= stop && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < stop) throw new Error('Not a zip')
  const parts = new Map<string, { at: number; size: number; packed: boolean }>()
  let p = view.getUint32(end + 16, true)
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error('Damaged zip')
    const nameLength = view.getUint16(p + 28, true)
    const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nameLength))
    parts.set(name.toLowerCase(), { at: view.getUint32(p + 42, true), size: view.getUint32(p + 20, true), packed: view.getUint16(p + 10, true) === 8 })
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true)
  }
  const bytes = async (path: string, max = MAX_PICTURE) => {
    const part = parts.get(path.toLowerCase())
    if (!part) throw new Error(`Missing ${path}`)
    if (part.size > max) throw new TooMuch()
    const start = part.at + 30 + view.getUint16(part.at + 26, true) + view.getUint16(part.at + 28, true)
    const data = new Uint8Array(buf, start, part.size)
    return part.packed ? inflate(data, max) : data
  }
  return { has: path => parts.has(path.toLowerCase()), bytes, text: async path => new TextDecoder().decode(await bytes(path, MAX_TEXT)) }
}
