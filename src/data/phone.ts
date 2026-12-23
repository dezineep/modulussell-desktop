// Phone numbers the shop saves (Contact details, BUY store helpline): one set of rules for typing, checking and showing them.
export const MAX_PHONES = 5
/** digits only; a pasted +91 or 91 in front of a mobile number is dropped */
export const digitsOf = (v: string) => { const d = v.replace(/\D/g, ''); return (d.length === 12 && d.startsWith('91') ? d.slice(2) : d).slice(0, 11) }
export const isLandline = (d: string) => d.startsWith('0')
export const isPhone = (d: string) => /^[6-9]\d{9}$/.test(d) || /^0\d{9,10}$/.test(d)
export const PHONE_ERROR = 'Type a 10-digit mobile number, or a landline with its STD code'
/** digits → "+91 78454 12456" */
export const prettyPhone = (d: string) => (isLandline(d) ? d : `+91 ${d.slice(0, 5)} ${d.slice(5)}`)
