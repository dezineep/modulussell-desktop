// The one calculator engine (no eval): Home's Calculator pop-up and Quick bill's calculator keypad.
export const OPS = '+−×÷'

/** Works out "20+4×−3": × ÷ first, then + −. An operator left at the end is ignored; dividing by 0 gives NaN. */
export function evaluate(expr: string): number {
  const nums: number[] = []
  const ops: string[] = []
  let minus = false
  for (const t of expr.match(/\d*\.?\d+%?|\d+\.|[+−×÷]/g) ?? []) {
    if (OPS.includes(t)) {
      if (nums.length > ops.length) ops.push(t)
      else if (t === '−') minus = !minus // a minus at the start or right after an operator
    } else {
      const v = t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t)
      nums.push(minus ? -v : v)
      minus = false
    }
  }
  if (!nums.length) return 0
  const sums = [nums[0]], signs: string[] = []
  ops.slice(0, nums.length - 1).forEach((o, i) => {
    const b = nums[i + 1]
    if (o === '×') sums.push(sums.pop()! * b)
    else if (o === '÷') { const a = sums.pop()!; sums.push(b ? a / b : NaN) }
    else { signs.push(o); sums.push(b) }
  })
  return signs.reduce((acc, o, i) => (o === '+' ? acc + sums[i + 1] : acc - sums[i + 1]), sums[0])
}

/** Two decimals at most, no trailing zeros. */
export const round2 = (v: number) => Math.round(v * 100) / 100

/** The sum as single characters, Indian commas added: "100000+5" → "1,", "0", "0,"… (1,00,000+5). One entry per typed character. */
export function withCommas(expr: string): string[] {
  const out = [...expr]
  for (const m of expr.matchAll(/(?<![\d.])\d+/g)) {
    const end = m.index + m[0].length
    for (let i = m.index; i < end - 3; i++) if ((end - i - 1 - 3) % 2 === 0) out[i] += ','
  }
  return out
}
