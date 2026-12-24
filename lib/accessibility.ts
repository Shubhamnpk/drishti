export type TextScale = 100 | 112 | 125 | 140
export type LineSpacing = 'normal' | 'relaxed' | 'loose'

export type A11yPrefs = {
  textScale: TextScale
  lineSpacing: LineSpacing
  letterSpacingWide: boolean
  highContrast: boolean
  underlineLinks: boolean
  reduceMotion: boolean
  enhancedFocus: boolean
}

export const A11Y_STORAGE_KEY = 'drishti:a11y:v1'

export const DEFAULT_A11Y_PREFS: A11yPrefs = {
  textScale: 100,
  lineSpacing: 'normal',
  letterSpacingWide: false,
  highContrast: false,
  underlineLinks: false,
  reduceMotion: false,
  enhancedFocus: false,
}

export const COMFORTABLE_READING_PRESET: Partial<A11yPrefs> = {
  textScale: 112,
  lineSpacing: 'relaxed',
  underlineLinks: true,
}

export const HIGH_CONTRAST_PRESET: Partial<A11yPrefs> = {
  highContrast: true,
  enhancedFocus: true,
  reduceMotion: true,
  underlineLinks: true,
}

const TEXT_SCALES: TextScale[] = [100, 112, 125, 140]
const LINE_SPACINGS: LineSpacing[] = ['normal', 'relaxed', 'loose']

/** Validate whatever is in localStorage; unknown or missing fields fall back to defaults. */
export function parseA11yPrefs(raw: string | null): A11yPrefs | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Partial<A11yPrefs>
    if (!data || typeof data !== 'object') return null
    const textScale = TEXT_SCALES.find(scale => scale === data.textScale) ?? DEFAULT_A11Y_PREFS.textScale
    const lineSpacing = LINE_SPACINGS.find(mode => mode === data.lineSpacing) ?? DEFAULT_A11Y_PREFS.lineSpacing
    return {
      textScale,
      lineSpacing,
      letterSpacingWide: data.letterSpacingWide === true,
      highContrast: data.highContrast === true,
      underlineLinks: data.underlineLinks === true,
      reduceMotion: data.reduceMotion === true,
      enhancedFocus: data.enhancedFocus === true,
    }
  } catch {
    return null
  }
}

function toggleAttr(root: HTMLElement, name: string, value: string | null) {
  if (value) root.setAttribute(name, value)
  else root.removeAttribute(name)
}

/** Reflect prefs onto <html> as data attributes; all visual work happens in globals.css. */
export function applyA11yPrefs(prefs: A11yPrefs, root: HTMLElement = document.documentElement): void {
  toggleAttr(root, 'data-a11y-scale', prefs.textScale === 100 ? null : String(prefs.textScale))
  toggleAttr(root, 'data-a11y-line', prefs.lineSpacing === 'normal' ? null : prefs.lineSpacing)
  toggleAttr(root, 'data-a11y-tracking', prefs.letterSpacingWide ? 'wide' : null)
  toggleAttr(root, 'data-a11y-contrast', prefs.highContrast ? 'high' : null)
  toggleAttr(root, 'data-a11y-links', prefs.underlineLinks ? 'underline' : null)
  toggleAttr(root, 'data-a11y-motion', prefs.reduceMotion ? 'reduce' : null)
  toggleAttr(root, 'data-a11y-focus', prefs.enhancedFocus ? 'enhanced' : null)
}

export function isDefaultA11yPrefs(prefs: A11yPrefs): boolean {
  return (Object.keys(DEFAULT_A11Y_PREFS) as (keyof A11yPrefs)[]).every(key => prefs[key] === DEFAULT_A11Y_PREFS[key])
}
