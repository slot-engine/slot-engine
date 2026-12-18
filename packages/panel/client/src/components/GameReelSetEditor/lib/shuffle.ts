import type { ReelsetEditorReel } from "../context/DataContext"
import type { ShuffleOptions } from "../context/UiContext"

export type ShuffleResult =
  | { ok: true; reel: ReelsetEditorReel }
  | { ok: false; error: string }

/** Minimum number of other symbols between two copies of a symbol, counted around the reel. */
export type SpacingOf = (symbol: string) => number

const MIX_STEPS_PER_POSITION = 100
const REPAIR_STEPS_PER_POSITION = 100
const REPAIR_ATTEMPTS = 3

/**
 * A symbol uses its own override if there is one, otherwise the global spacing while
 * "space between same symbols" is on, otherwise 0. An override of 0 exempts the symbol.
 */
export function resolveSpacing(
  options: Pick<ShuffleOptions, "spaceBetweenSameSymbols" | "spacing" | "symbolSpacing">,
): SpacingOf {
  const fallback = options.spaceBetweenSameSymbols ? options.spacing : 0
  return (symbol) => {
    const override = Object.hasOwn(options.symbolSpacing, symbol)
      ? options.symbolSpacing[symbol]
      : undefined
    return Math.max(0, Math.floor(override ?? fallback))
  }
}

/** How many copies of one symbol fit on a reel of `length` slots. */
export function maxCopies(length: number, spacing: number) {
  if (spacing < 1) return Infinity
  return Math.max(1, Math.floor(length / (spacing + 1)))
}

export interface SpacingOverflow {
  symbol: string
  count: number
  max: number
  spacing: number
}

/** Symbols that cannot fit on the reel with their own spacing, no matter what the others do. */
export function findOverflows(
  reel: ReelsetEditorReel,
  spacingOf: SpacingOf,
): SpacingOverflow[] {
  const counts = new Map<string, number>()
  for (const { symbol } of reel) counts.set(symbol, (counts.get(symbol) ?? 0) + 1)

  const overflows: SpacingOverflow[] = []
  for (const [symbol, count] of counts) {
    const spacing = Math.floor(spacingOf(symbol))
    const max = maxCopies(reel.length, spacing)
    if (count > max) overflows.push({ symbol, count, max, spacing })
  }
  return overflows
}

export function shuffleReel(
  reel: ReelsetEditorReel,
  spacingOf: SpacingOf,
): ShuffleResult {
  const [overflow] = findOverflows(reel, spacingOf)
  if (overflow) {
    const { symbol, count, max, spacing } = overflow
    return {
      ok: false,
      error: `${symbol} appears ${count} times, but at most ${max} fit with a spacing of ${spacing}. Lower its spacing or remove copies.`,
    }
  }

  const groups = new Map<string, ReelsetEditorReel>()
  for (const item of shuffle([...reel])) {
    const group = groups.get(item.symbol)
    if (group) group.push(item)
    else groups.set(item.symbol, [item])
  }

  // Single copies and spacing 0 never conflict with anything.
  const constrained = [...groups].filter(
    ([symbol, group]) => group.length > 1 && spacingOf(symbol) >= 1,
  )
  const spacings = new Set(constrained.map(([symbol]) => Math.floor(spacingOf(symbol))))
  if (spacings.size === 0) return { ok: true, reel: shuffle([...reel]) }

  const reachOf = (symbol: string) =>
    groups.get(symbol)!.length > 1 ? Math.floor(spacingOf(symbol)) : 0

  if (spacings.size === 1) {
    const [spacing] = spacings
    const constrainedSymbols = new Set(constrained.map(([symbol]) => symbol))
    const ordered = [
      ...constrained
        .map(([, group]) => group)
        .sort((a, b) => b.length - a.length)
        .flat(),
      ...[...groups]
        .filter(([symbol]) => !constrainedSymbols.has(symbol))
        .flatMap(([, group]) => group),
    ]
    const blocks = maxCopies(reel.length, spacing)
    const arranged = spreadAcrossBlocks(ordered, blocks)
    mix(arranged, reachOf)
    return { ok: true, reel: arranged }
  }

  const arranged = arrangeMixed(
    [...groups.values()],
    reachOf,
    constrained.map(([symbol]) => symbol),
  )
  if (!arranged) {
    const tightest = constrained
      .map(([symbol, group]) => ({
        symbol,
        spacing: Math.floor(spacingOf(symbol)),
        demand: group.length * (Math.floor(spacingOf(symbol)) + 1),
      }))
      .sort((a, b) => b.demand - a.demand)
      .slice(0, 3)
      .map(({ symbol, spacing }) => `${symbol} (${spacing})`)
    return {
      ok: false,
      error: `No arrangement found that satisfies every symbol spacing at once. Lower the spacing of ${tightest.join(", ")} or remove copies.`,
    }
  }
  mix(arranged, reachOf)
  return { ok: true, reel: arranged }
}

// Dealing column by column puts each symbol's copies in different blocks of at least
// spacing + 1 slots, which is valid whenever no symbol appears more than `blocks` times
// and the symbols with copies come first, largest group first.
function spreadAcrossBlocks(ordered: ReelsetEditorReel, blocks: number) {
  const length = ordered.length
  const blockSize = Math.floor(length / blocks)
  const longBlocks = length % blocks
  const rotation = randomInt(length)

  const slots: number[] = []
  for (let col = 0; col <= blockSize; col++) {
    for (let b = 0; b < blocks; b++) {
      if (col < blockSize || b < longBlocks) {
        slots.push((b * blockSize + Math.min(b, longBlocks) + col + rotation) % length)
      }
    }
  }

  const arranged: ReelsetEditorReel = new Array(length)
  ordered.forEach((item, k) => (arranged[slots[k]] = item))
  return arranged
}

// Different spacings have no closed-form layout, and some combinations have no layout at
// all. Place the most demanding symbols first, then repair leftover clashes by swapping.
// Both steps are bounded, so infeasible input ends in null instead of looping.
function arrangeMixed(
  groups: ReelsetEditorReel[],
  reachOf: (symbol: string) => number,
  constrainedSymbols: string[],
): ReelsetEditorReel | null {
  const length = groups.reduce((sum, group) => sum + group.length, 0)
  const constrained = new Set(constrainedSymbols)
  const demanding = groups
    .filter((group) => constrained.has(group[0].symbol))
    .sort(
      (a, b) =>
        b.length * (reachOf(b[0].symbol) + 1) - a.length * (reachOf(a[0].symbol) + 1),
    )
  const free = groups.filter((group) => !constrained.has(group[0].symbol)).flat()
  const maxReach = Math.max(...constrainedSymbols.map(reachOf))

  for (let attempt = 0; attempt < REPAIR_ATTEMPTS; attempt++) {
    const slots: Array<ReelsetEditorReel[number] | undefined> = new Array(length)
    const open = shuffle(Array.from({ length }, (_, i) => i))

    for (const group of demanding) {
      for (const item of group) {
        const reach = reachOf(item.symbol)
        const start = randomInt(open.length)
        let pick = start
        for (let k = 0; k < open.length; k++) {
          const candidate = (start + k) % open.length
          if (!clashes(slots, open[candidate], item.symbol, reach)) {
            pick = candidate
            break
          }
        }
        slots[open[pick]] = item
        open[pick] = open[open.length - 1]
        open.pop()
      }
    }
    for (const item of shuffle([...free])) slots[open.pop()!] = item

    const arranged = slots as ReelsetEditorReel
    if (repair(arranged, reachOf, maxReach)) return arranged
  }
  return null
}

function clashes(
  slots: ReadonlyArray<{ symbol: string } | undefined>,
  index: number,
  symbol: string,
  reach: number,
) {
  for (let d = 1; d <= reach; d++) {
    if (slots[(index + d) % slots.length]?.symbol === symbol) return true
    if (slots[(index - d + slots.length) % slots.length]?.symbol === symbol) return true
  }
  return false
}

function clashCount(reel: ReelsetEditorReel, i: number, reach: number) {
  const { symbol } = reel[i]
  let count = 0
  for (let d = 1; d <= reach; d++) {
    if (reel[(i + d) % reel.length].symbol === symbol) count++
    if (reel[(i - d + reel.length) % reel.length].symbol === symbol) count++
  }
  return count
}

// Min-conflicts search: swap a clashing item with a random slot and keep the swap unless
// it makes the clashes around the two slots worse.
function repair(
  reel: ReelsetEditorReel,
  reachOf: (symbol: string) => number,
  maxReach: number,
) {
  const length = reel.length
  const bad: number[] = []
  const where = new Int32Array(length).fill(-1)

  const refresh = (i: number) => {
    const clashing = clashCount(reel, i, reachOf(reel[i].symbol)) > 0
    if (clashing && where[i] === -1) {
      where[i] = bad.length
      bad.push(i)
    } else if (!clashing && where[i] !== -1) {
      const last = bad[bad.length - 1]
      bad[where[i]] = last
      where[last] = where[i]
      bad.pop()
      where[i] = -1
    }
  }
  const refreshAround = (center: number) => {
    for (let d = -maxReach; d <= maxReach; d++) refresh((center + d + length) % length)
  }

  for (let i = 0; i < length; i++) refresh(i)

  const budget = length * REPAIR_STEPS_PER_POSITION
  for (let step = 0; step < budget && bad.length > 0; step++) {
    const i = bad[randomInt(bad.length)]
    const j = randomInt(length)
    if (reel[i].symbol === reel[j].symbol) continue

    const before =
      clashCount(reel, i, reachOf(reel[i].symbol)) +
      clashCount(reel, j, reachOf(reel[j].symbol))
    swap(reel, i, j)
    const after =
      clashCount(reel, i, reachOf(reel[i].symbol)) +
      clashCount(reel, j, reachOf(reel[j].symbol))
    if (after > before) {
      swap(reel, i, j)
      continue
    }
    refreshAround(i)
    refreshAround(j)
  }
  return bad.length === 0
}

// Random swaps that keep every changed item clear of its own symbol's reach keep a valid
// layout valid while moving it away from the construction's regular pattern.
function mix(reel: ReelsetEditorReel, reachOf: (symbol: string) => number) {
  for (let step = 0; step < reel.length * MIX_STEPS_PER_POSITION; step++) {
    const i = randomInt(reel.length)
    const j = randomInt(reel.length)
    swap(reel, i, j)
    if (
      clashCount(reel, i, reachOf(reel[i].symbol)) > 0 ||
      clashCount(reel, j, reachOf(reel[j].symbol)) > 0
    ) {
      swap(reel, i, j)
    }
  }
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) swap(items, i, randomInt(i + 1))
  return items
}

function swap<T>(items: T[], a: number, b: number) {
  const item = items[a]
  items[a] = items[b]
  items[b] = item
}

function randomInt(max: number) {
  return Math.floor(Math.random() * max)
}
