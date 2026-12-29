export type OrganogramTarget = 'judiciary'
type TreeNode = { id: string; children?: TreeNode[] }

/** Only explicitly supported, public chart targets can alter initial state. */
export function resolveOrganogramTarget(value: string | string[] | undefined): OrganogramTarget | null {
  return value === 'judiciary' ? value : null
}

function pathTo(nodes: TreeNode[], target: string, parent: string[] = []): string[] | null {
  for (const node of nodes) {
    const path = [...parent, node.id]
    if (node.id === target) return path
    const hit = node.children ? pathTo(node.children, target, path) : null
    if (hit) return hit
  }
  return null
}

/** Reveal Judiciary and the court hierarchy through District Courts, not every
 * descendant or unrelated branch. The chart's existing single-child policy
 * still runs on top of this set. Default initial state is preserved. */
export function initialOrganogramExpansion(tree: TreeNode[], defaults: readonly string[], target: OrganogramTarget | null): Set<string> {
  const expanded = new Set(defaults)
  if (target !== 'judiciary') return expanded
  const judiciaryPath = pathTo(tree, target)
  if (!judiciaryPath) return expanded
  judiciaryPath.forEach(id => expanded.add(id))
  const districtPath = pathTo(tree, 'district-courts')
  if (districtPath?.includes(target)) districtPath.slice(0, -1).forEach(id => expanded.add(id))
  return expanded
}