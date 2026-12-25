export const STORE_CONFIG = {
  name: 'Dreamland Gardens',
  wordmarkLeft: 'Dreamland',
  wordmarkRight: 'Gardens',
  tagline: 'Live Nursery Catalogue & QR Price Finder',
  /** Easily switch currency symbol & locale for any nursery market */
  currency: 'INR',
  currencySymbol: '₹',
  locale: 'en-IN',
  location: 'Greenhouse Lane, Bengaluru',
  hours: 'Open daily · 8:00 AM – 7:00 PM',
  phone: '+91 98450 12345',
  email: 'hello@dreamlandgardens.in',
  storageKeys: {
    priceOverrides: 'dlg_price_overrides_v1',
    nurseryList: 'dlg_nursery_list_v1',
    newsletter: 'dlg_newsletter_email_v1',
  },
} as const;

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat(STORE_CONFIG.locale, {
    style: 'currency',
    currency: STORE_CONFIG.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
