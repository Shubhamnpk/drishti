import records from './records.json'
import type { FinancialRecordSlice } from './types'

/**
 * Every company fiscal record in one file, keyed by page slug.
 *
 * The registry in `lib/data.ts` already holds the name and sector, so a record
 * carries only the financial slice that is merged onto it. Placeholder quarter
 * blocks (four rows of "Unavailable" / "Not reported") are omitted; a missing
 * `quarters` means "nothing was published", which the merge turns into an
 * empty list.
 */
export const financialRecords = records as unknown as Record<string, FinancialRecordSlice>
