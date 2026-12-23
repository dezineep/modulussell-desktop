// Real barcode bars, so what is on screen scans: EAN-13 for a valid 13-digit code, Code 128 for anything else.
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const invert = (s: string) => [...s].map(b => (b === '0' ? '1' : '0')).join('')
const reverse = (s: string) => [...s].reverse().join('')

const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ')

const isEan13 = (c: string) => /^\d{13}$/.test(c) && [...c].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0) % 10 === 0

function ean13(c: string) {
  const left = [...c.slice(1, 7)].map((d, i) => (PARITY[Number(c[0])][i] === 'L' ? L[Number(d)] : reverse(invert(L[Number(d)])))).join('')
  return `101${left}01010${[...c.slice(7)].map(d => invert(L[Number(d)])).join('')}101`
}
function code128(c: string) {
  const vals = [...c].map(ch => ch.charCodeAt(0) - 32).filter(v => v >= 0 && v < 95)
  const check = vals.reduce((s, v, i) => s + v * (i + 1), 104) % 103
  return [104, ...vals, check, 106].map(v => [...C128[v]].map((n, i) => (i % 2 ? '0' : '1').repeat(Number(n))).join('')).join('')
}

/** Black bars as [start, width] in modules, and the total width. */
export function barcodeBars(code: string) {
  const bits = isEan13(code) ? ean13(code) : code128(code)
  const bars = [...bits.matchAll(/1+/g)].map(m => [m.index, m[0].length] as const)
  return { bars, total: bits.length }
}
