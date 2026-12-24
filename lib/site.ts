import packageJson from '@/package.json'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://drishti.bitnepal.net').replace(/\/+$/, '')

export const STN = 'Drishti'

export const STA = 'Nepal public data and accountability'
export const APP_VERSION = packageJson.version
