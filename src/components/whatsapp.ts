// Open a WhatsApp chat with a phone number (wa.me: the app on desktop/phone, else WhatsApp Web).
// Indian numbers without a country code get +91.
export function whatsappUrl(phone: string, text?: string): string {
  let n = phone.replace(/\D/g, '')
  if (n.length === 10) n = '91' + n
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
export const openWhatsapp = (phone: string, text?: string) => { window.open(whatsappUrl(phone, text), '_blank', 'noopener') }
