import type { ReelsetEditorReel } from "../context/DataContext"

export type SymbolCounts = Record<string, number>

export type Placement =
  | { kind: "random" }
  | { kind: "start" }
  | { kind: "end" }
  | { kind: "index"; index: number }

export function countSymbols(reel: ReelsetEditorReel): SymbolCounts {
  const counts: SymbolCounts = {}
  for (const { symbol } of reel) counts[symbol] = (counts[symbol] ?? 0) + 1
  return counts
}

export function totalCount(counts: SymbolCounts) {
  return Object.values(counts).reduce((sum, count) => sum + wholeCount(count), 0)
}

export function addSymbols(
  reel: ReelsetEditorReel,
  counts: SymbolCounts,
  placement: Placement,
): ReelsetEditorReel {
  const added: ReelsetEditorReel = []
  for (const [symbol, count] of Object.entries(counts)) {
    for (let i = 0; i < wholeCount(count); i++) {
      added.push({ id: crypto.randomUUID(), symbol })
    }
  }

  switch (placement.kind) {
    case "start":
      return [...added, ...reel]
    case "end":
      return [...reel, ...added]
    case "index": {
      const index = clamp(wholeCount(placement.index), 0, reel.length)
      return [...reel.slice(0, index), ...added, ...reel.slice(index)]
    }
    case "random": {
      const result = [...reel]
      for (const item of added) {
        result.splice(randomInt(result.length + 1), 0, item)
      }
      return result
    }
  }
}

export function removeSymbols(
  reel: ReelsetEditorReel,
  counts: SymbolCounts,
): ReelsetEditorReel {
  const positions = new Map<string, number[]>()
  reel.forEach(({ symbol }, index) => {
    const list = positions.get(symbol)
    if (list) list.push(index)
    else positions.set(symbol, [index])
  })

  const removed = new Set<number>()
  for (const [symbol, count] of Object.entries(counts)) {
    const candidates = positions.get(symbol)
    if (!candidates) continue
    const take = Math.min(wholeCount(count), candidates.length)
    for (let i = 0; i < take; i++) {
      const pick = i + randomInt(candidates.length - i)
      ;[candidates[i], candidates[pick]] = [candidates[pick], candidates[i]]
      removed.add(candidates[i])
    }
  }

  return reel.filter((_, index) => !removed.has(index))
}

function wholeCount(count: number) {
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function randomInt(max: number) {
  return Math.floor(Math.random() * max)
}
