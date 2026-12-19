/**
 * NMICS 2024–25 province estimates for women's perceived safety after dark.
 * This is a survey indicator, not a composite safety or crime index.
 * Source: National Statistics Office + UNICEF, Table PR.6.1W.S.
 */
const WOMEN_FEEL_SAFE_WALKING_AFTER_DARK: Record<string, number> = {
  Koshi: 74.8,
  Madhesh: 44.7,
  Bagmati: 70.7,
  Gandaki: 72.2,
  Lumbini: 53.9,
  Karnali: 61.1,
  Sudurpashchim: 69.1,
}

export function womenFeelSafeWalkingAfterDark(province: string): number | null {
  return WOMEN_FEEL_SAFE_WALKING_AFTER_DARK[province] ?? null
}
