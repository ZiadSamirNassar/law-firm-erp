/** Appends `incoming` items to `current`, skipping ids that are already present (keeps order). */
export function mergeById<T extends { id: number }>(current: T[], incoming: T[]): T[] {
  const seen = new Set(current.map((item) => item.id))
  return [...current, ...incoming.filter((item) => !seen.has(item.id))]
}