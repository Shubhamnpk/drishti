export const PROJECT_PAGE_SIZE = 4

/** Slice only after filters and sort have been applied to the whole catalog. */
export function paginateProjects<T>(items: readonly T[], requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / PROJECT_PAGE_SIZE))
  const page = Math.min(totalPages, Math.max(1, Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1))
  const offset = (page - 1) * PROJECT_PAGE_SIZE
  const visible = items.slice(offset, offset + PROJECT_PAGE_SIZE)
  return { page, totalPages, visible, start: visible.length ? offset + 1 : 0, end: offset + visible.length }
}
