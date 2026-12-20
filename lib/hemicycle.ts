export const MAX_HEMICYCLE_DOTS = 360

export type DotGroup = {
  label: string
  slug: string
  count: number
  dots: number
  color: string
}

/** Split `total` units across weights proportionally (largest remainder). */
export function allocateCounts(total: number, weights: number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  if (!weightSum || total <= 0) return weights.map(() => 0)
  const quotas = weights.map(weight => {
    const exact = (weight / weightSum) * total
    return { base: Math.floor(exact), remainder: exact - Math.floor(exact) }
  })
  let leftover = total - quotas.reduce((sum, quota) => sum + quota.base, 0)
  const result = quotas.map(quota => quota.base)
  const order = quotas.map((_, i) => i).sort((a, b) => quotas[b].remainder - quotas[a].remainder)
  for (const i of order) {
    if (leftover <= 0) break
    result[i] += 1
    leftover -= 1
  }
  return result
}
