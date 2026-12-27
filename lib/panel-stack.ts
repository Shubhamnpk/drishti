// Side-panel stack for the national map.
//
// Exactly one floating detail panel is visible at a time: the most recently
// opened one. Panels underneath stay selected (state retained), so closing
// the top panel reveals the previous one, like a notification stack:
// district -> park -> hydro unwinds hydro, park, district.
//
// A panel counts as (re)opened when its identity signature changes to a new
// non-null value, which also covers picking a different feature of the same
// kind while another panel is on top. PANEL_ORDER is base first, most
// specific last, so simultaneous opens (district + palika from search,
// highway + blockage) stack in the right sequence.

export type PanelKey =
  | 'district'
  | 'muni'
  | 'park'
  | 'incident'
  | 'hydro'
  | 'river'
  | 'rain'
  | 'quake'
  | 'station'
  | 'roadsOverview'
  | 'highway'
  | 'road'
  | 'sitePhoto'

export const PANEL_ORDER: PanelKey[] = [
  'district',
  'muni',
  'park',
  'incident',
  'hydro',
  'river',
  'rain',
  'quake',
  'station',
  'roadsOverview',
  'highway',
  'road',
  'sitePhoto',
]

export type PanelSignatures = Record<PanelKey, string | null>

/** Panels whose signature became a new non-null value since the last render. */
export function changedPanels(
  seen: Partial<Record<PanelKey, string | null>>,
  signatures: PanelSignatures,
): PanelKey[] {
  return PANEL_ORDER.filter(key => signatures[key] != null && seen[key] !== signatures[key])
}

/** Move the newly opened panels to the top of the stack (last is topmost). */
export function pushPanels(stack: string[], changed: PanelKey[]): string[] {
  if (!changed.length) return stack
  return [...stack.filter(key => !changed.includes(key as PanelKey)), ...changed]
}

/**
 * The visible panel: the topmost stack entry that is still selected, falling
 * back to the most specific active panel before the first stack update lands.
 */
export function topPanel(stack: string[], signatures: PanelSignatures): PanelKey | null {
  const fromStack = [...stack].reverse().find((key): key is PanelKey => Boolean(signatures[key as PanelKey]))
  if (fromStack) return fromStack
  return [...PANEL_ORDER].reverse().find(key => signatures[key]) ?? null
}
