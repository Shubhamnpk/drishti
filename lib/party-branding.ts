// Party logos and colours, keyed by the site slug from lib/leadership.ts
// (partySlugForLabel). Logos were downloaded from the Ratopati election
// portal party list (https://election.ratopati.com/index.php/parties) into
// public/images/parties/. Colours are the ones Ratopati itself assigns on
// its 2082 result cards where it publishes one (RSP, Nepali Congress, UML,
// Nepali Communist Party, Shram Sanskriti, RPP); for the other parties the
// colour is the dominant saturated colour sampled from the downloaded logo.
// Parties whose logo is a plain black line symbol have no saturated colour
// to sample, so they (and parties with no logo) fall back to a hashed tone.
// Four parties Ratopati does not list (Loktantrik Samajbadi Party Nepal,
// Bibekshil Sajha, Terai Madhesh Loktantrik Party and Nepal Samajbadi Party)
// take their flag or logo from their Wikipedia article (Wikimedia Commons),
// recorded in logoPage below. No logo is shown for a party until one is
// verified against the party name or its recorded election symbol.

export const PARTY_LOGO_SOURCE = 'https://election.ratopati.com/index.php/parties'

export type PartyBranding = { color: string; logo: string | null; logoPage: string | null }

const BRANDING: Record<string, { color?: string; logo?: string; logoPage?: string }> = {
  'nepali-congress': { color: '#2e7a05', logo: '/images/parties/nepali-congress.jpg' },
  uml: { color: '#910808', logo: '/images/parties/uml.jpg' },
  'maoist-centre': { color: '#fc3e80', logo: '/images/parties/maoist-centre.jpg' },
  'jsp-nepal': { color: '#fe0c13', logo: '/images/parties/jsp-nepal.jpg' },
  ncp: { color: '#f50f0f', logo: '/images/parties/ncp.jpg' },
  rpp: { color: '#f0d105', logo: '/images/parties/rpp.jpg' },
  rsp: { color: '#07a4f2', logo: '/images/parties/rsp.jpg' },
  'shram-sanskriti': { color: '#d54b10', logo: '/images/parties/shram-sanskriti.jpg' },
  'rastriya-janamorcha': { color: '#f72021', logo: '/images/parties/rastriya-janamorcha.png' },
  'janamat-party': { color: '#ff1f20', logo: '/images/parties/janamat-party.png' },
  'citizens-liberation-party': { color: '#f72021', logo: '/images/parties/citizens-liberation-party.png' },
  'nepal-workers-and-peasants-party': { color: '#f71e1f', logo: '/images/parties/nepal-workers-and-peasants-party.png' },
  'nepal-janata-party': { logo: '/images/parties/nepal-janata-party.jpg' },
  'sanghiya-loktantrik-rastriya-manch': { color: '#e91b23', logo: '/images/parties/sanghiya-loktantrik-rastriya-manch.jpg' },
  'nepal-loktantrik-party': { logo: '/images/parties/nepal-loktantrik-party.jpg' },
  'rastriya-janamukti-party': { logo: '/images/parties/rastriya-janamukti-party.jpg' },
  'bahujan-shakti-party': { logo: '/images/parties/bahujan-shakti-party.jpg' },
  'bahujan-ekta-party-nepal': { logo: '/images/parties/bahujan-ekta-party-nepal.jpg' },
  'nepal-sanghiya-samajbadi-party': { logo: '/images/parties/nepal-sanghiya-samajbadi-party.jpg' },
  'nepal-sadbhawana-party': { logo: '/images/parties/nepal-sadbhawana-party.jpg' },
  'loktantrik-samajbadi-party-nepal': {
    color: '#006401',
    logo: '/images/parties/loktantrik-samajbadi-party-nepal.png',
    logoPage: 'https://commons.wikimedia.org/wiki/File:LSP-N_logo.png',
  },
  'bibekshil-sajha-party': {
    color: '#124676',
    logo: '/images/parties/bibekshil-sajha-party.png',
    logoPage: 'https://commons.wikimedia.org/wiki/File:Bibekseel_Sajha.png',
  },
  'tarai-madhesh-loktantrik-party': {
    color: '#fdcc06',
    logo: '/images/parties/tarai-madhesh-loktantrik-party.png',
    logoPage: 'https://commons.wikimedia.org/wiki/File:Tmalopa_flag.png',
  },
  'nepal-samajbadi-party': {
    color: '#ff0000',
    logo: '/images/parties/nepal-samajbadi-party.png',
    logoPage: 'https://commons.wikimedia.org/wiki/File:NSP_flag.png',
  },
  independent: { color: '#64748b' },
  nominated: { color: '#334155' },
}

const FALLBACK_COLORS = [
  '#0d9488',
  '#7c3aed',
  '#db2777',
  '#65a30d',
  '#0284c7',
  '#d97706',
  '#e11d48',
  '#4f46e5',
]

export function partyBranding(slug: string): PartyBranding {
  const known = BRANDING[slug]
  if (known?.color) return { color: known.color, logo: known.logo ?? null, logoPage: known.logoPage ?? null }
  let hash = 0
  for (const ch of slug) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  return { color: FALLBACK_COLORS[hash % FALLBACK_COLORS.length], logo: known?.logo ?? null, logoPage: known?.logoPage ?? null }
}
