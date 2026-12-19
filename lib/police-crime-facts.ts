// Nepal Police CID comparative crime registrations by province/office.
// Source: CID Magazine 2082, printed page 19. FY 2079/80 and 2080/81 only;
// Bagmati combines the separate Kathmandu Valley Police Office and Bagmati
// Province rows because the map's geography is province-level.
export const POLICE_CRIME_YEARS = ['2079/80', '2080/81'] as const

const CASES: Record<string, Record<string, number>> = {
  Koshi: { '2079/80': 3130, '2080/81': 4263 },
  Madhesh: { '2079/80': 2844, '2080/81': 3200 },
  Bagmati: { '2079/80': 8227, '2080/81': 9047 },
  Gandaki: { '2079/80': 4373, '2080/81': 5248 },
  Lumbini: { '2079/80': 7111, '2080/81': 8436 },
  Karnali: { '2079/80': 732, '2080/81': 2020 },
  Sudurpashchim: { '2079/80': 3403, '2080/81': 4602 },
}

export function policeCrimeCases(province: string, year: string): number | null {
  return CASES[province]?.[year] ?? null
}
