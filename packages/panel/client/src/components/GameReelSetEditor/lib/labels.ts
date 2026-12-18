/**
 * Moves labels along one axis until none overlap. Each label stays as close to its anchor
 * as its neighbours allow, keeps its order, and stays inside `[0, length]`.
 * `anchors` must be sorted ascending and `length` must hold every label.
 * Returns the label centers.
 */
export function spreadLabels(anchors: number[], length: number, size: number): number[] {
  const half = size / 2
  const placed = anchors.map((anchor) => Math.min(Math.max(anchor, half), length - half))
  for (let i = 1; i < placed.length; i++) {
    placed[i] = Math.max(placed[i], placed[i - 1] + size)
  }
  for (let i = placed.length - 1; i >= 0; i--) {
    const limit = i === placed.length - 1 ? length - half : placed[i + 1] - size
    placed[i] = Math.min(placed[i], limit)
  }
  return placed
}
