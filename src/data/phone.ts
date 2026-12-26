// Phone numbers the shop saves (Contact details, BUY store helpline): one set of rules for typing, checking and showing them.
export const MAX_PHONES = 5
/** digits only; a pasted +91 or 91 in front of a mobile number is dropped */
export const digitsOf = (v: string) => { const d = v.replace(/\D/g, ''); return (d.length === 12 && d.startsWith('91') ? d.slice(2) : d).slice(0, 11) }
export const isLandline = (d: string) => d.startsWith('0')
export const isPhone = (d: string) => /^[6-9]\d{9}$/.test(d) || /^0\d{9,10}$/.test(d)
export const PHONE_ERROR = 'Type a 10-digit mobile number, or a landline with its STD code'
/** digits → "+91 78454 12456" */
export const prettyPhone = (d: string) => (isLandline(d) ? d : `+91 ${d.slice(0, 5)} ${d.slice(5)}`)
/** For a box that takes a name or a phone. Without a letter it is a phone: digits only (a typed space stays), 10 at most, not counting
 *  91 or 0 in front. With a letter it is a name ("7 Star Traders"): signs no name has, like + * / =, are left out. */
export const nameOrPhone = (v: string) => {
  if (/\p{L}/u.test(v)) return v.replace(/[^\p{L}\p{M}\p{N}\s\u200c\u200d.,&'’()-]/gu, '') // the two \u signs join letters in Indian scripts
  const typed = v.replace(/[^\d\s]/g, '').trimStart(), d = typed.replace(/\s/g, '')
  if (d.length === 12 && d.startsWith('91')) return d.slice(2)
  const most = /^91[6-9]/.test(d) || d.startsWith('0') ? 11 : 10
  return d.length <= most ? typed : d.slice(0, most)
}
