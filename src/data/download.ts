// Saving a file on the computer: every "Download" goes through here.

export function download(href: string, name: string) {
  Object.assign(document.createElement('a'), { href, download: name }).click()
}

const cell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
/** A list as a spreadsheet: a UTF-8 CSV with today's date in its name (its BOM makes ₹ and names open correctly in Excel). */
export function downloadSheet(name: string, header: string[], rows: (string | number)[][]) {
  const csv = '\uFEFF' + [header, ...rows].map(r => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  download(url, `${name}-${new Date().toISOString().slice(0, 10)}.csv`)
  URL.revokeObjectURL(url)
}
