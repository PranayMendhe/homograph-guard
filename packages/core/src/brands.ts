/**
 * Curated list of major brand/bank/tech/Indian-site domains commonly targeted
 * by homograph phishing. Used to flag lookalikes whose UTS#39-style skeleton
 * matches a well-known domain but whose actual hostname differs from it.
 */
export const BRAND_DOMAINS: string[] = [
  // Big tech
  'microsoft.com',
  'google.com',
  'apple.com',
  'amazon.com',
  'facebook.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'github.com',
  'gitlab.com',
  'linkedin.com',
  'youtube.com',
  'netflix.com',
  'adobe.com',
  'dropbox.com',
  'yahoo.com',
  'bing.com',
  'wikipedia.org',
  'reddit.com',
  'tiktok.com',
  'whatsapp.com',
  'telegram.org',
  'discord.com',
  'slack.com',
  'zoom.us',
  'salesforce.com',
  'oracle.com',
  'ibm.com',
  'intel.com',
  'nvidia.com',
  'samsung.com',
  'sony.com',
  'cloudflare.com',
  'wordpress.com',
  'shopify.com',
  'stripe.com',
  'spotify.com',
  'steampowered.com',
  'ebay.com',
  'craigslist.org',
  'pinterest.com',
  'snapchat.com',

  // Finance / payments
  'paypal.com',
  'visa.com',
  'mastercard.com',
  'americanexpress.com',
  'chase.com',
  'wellsfargo.com',
  'bankofamerica.com',
  'citibank.com',
  'hsbc.com',
  'coinbase.com',
  'binance.com',
  'wise.com',
  'venmo.com',
  'stripe.com',

  // Indian banks / sites
  'hdfcbank.com',
  'icicibank.com',
  'sbi.co.in',
  'axisbank.com',
  'kotak.com',
  'pnbindia.in',
  'bankofbaroda.in',
  'canarabank.com',
  'unionbankofindia.co.in',
  'indusind.com',
  'yesbank.in',
  'idfcfirstbank.com',
  'paytm.com',
  'phonepe.com',
  'flipkart.com',
  'myntra.com',
  'irctc.co.in',
  'incometax.gov.in',
  'uidai.gov.in',
  'indiapost.gov.in',
  'rbi.org.in',
  'nseindia.com',
  'bseindia.com',
  'zerodha.com',
  'swiggy.com',
  'zomato.com',
  'ola.com',
  'airindia.in',
  'indigo.in',

  // Airlines / travel / misc global
  'delta.com',
  'united.com',
  'booking.com',
  'airbnb.com',
  'expedia.com',
  'uber.com',
  'fedex.com',
  'ups.com',
  'dhl.com',
  'usps.com',

  // Security / infra
  'cloudflare.com',
  'godaddy.com',
  'namecheap.com',
  'digitalocean.com',
  'heroku.com',
];

export interface BrandMatch {
  domain: string;
  registrableLabel: string;
}

const SHORT_SUFFIXES = new Set(['co', 'com', 'net', 'org', 'gov', 'ac', 'edu']);

/**
 * Best-effort "registrable label" extraction without a full public-suffix
 * list: treats a trailing pair like "co.in" / "com.au" as part of the suffix
 * when the second-to-last label looks like a generic second-level tag.
 */
export function getRegistrableLabel(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? '';
  const secondLast = labels[labels.length - 2];
  if (labels.length >= 3 && SHORT_SUFFIXES.has(secondLast) && secondLast.length <= 3) {
    return labels[labels.length - 3];
  }
  return secondLast;
}

const BRAND_INDEX: BrandMatch[] = BRAND_DOMAINS.map((domain) => ({
  domain,
  registrableLabel: getRegistrableLabel(domain.split('.')),
}));

export function findBrandBySkeletonLabel(skeletonLabel: string): BrandMatch | undefined {
  return BRAND_INDEX.find((b) => b.registrableLabel === skeletonLabel);
}
