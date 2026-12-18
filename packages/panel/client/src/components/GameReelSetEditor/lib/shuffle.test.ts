import { describe, expect, it } from "vitest"
import type { ReelsetEditorReel } from "../context/DataContext"
import { resolveSpacing, shuffleReel } from "./shuffle"

function makeReel(counts: Record<string, number>): ReelsetEditorReel {
  const reel: ReelsetEditorReel = []
  for (const [symbol, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) reel.push({ id: `${symbol}-${i}`, symbol })
  }
  return reel
}

function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

/** Every pair of equal symbols has at least `spacingOf(symbol)` other symbols between, around the reel. */
function respectsSpacing(reel: ReelsetEditorReel, spacingOf: (symbol: string) => number) {
  const n = reel.length
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (reel[i].symbol !== reel[j].symbol) continue
      const gap = Math.min(j - i, n - (j - i)) - 1
      if (gap < spacingOf(reel[i].symbol)) return false
    }
  }
  return true
}

function expectPermutation(before: ReelsetEditorReel, after: ReelsetEditorReel) {
  expect(after.map((item) => item.id).sort()).toEqual(
    before.map((item) => item.id).sort(),
  )
  for (const item of after) {
    expect(before.find((b) => b.id === item.id)?.symbol).toBe(item.symbol)
  }
}

describe("resolveSpacing", () => {
  const base = { spaceBetweenSameSymbols: true, spacing: 3, symbolSpacing: {} }

  it("uses the global spacing when the option is on", () => {
    expect(resolveSpacing(base)("A")).toBe(3)
  })

  it("uses 0 when the option is off and there is no override", () => {
    expect(resolveSpacing({ ...base, spaceBetweenSameSymbols: false })("A")).toBe(0)
  })

  it("prefers an override over the global spacing", () => {
    const spacingOf = resolveSpacing({ ...base, symbolSpacing: { SCATTER: 5 } })
    expect(spacingOf("SCATTER")).toBe(5)
    expect(spacingOf("A")).toBe(3)
  })

  it("applies an override even when the option is off", () => {
    const spacingOf = resolveSpacing({
      ...base,
      spaceBetweenSameSymbols: false,
      symbolSpacing: { SCATTER: 5 },
    })
    expect(spacingOf("SCATTER")).toBe(5)
    expect(spacingOf("A")).toBe(0)
  })

  it("lets an override of 0 exempt a symbol from the global spacing", () => {
    const spacingOf = resolveSpacing({ ...base, symbolSpacing: { WILD: 0 } })
    expect(spacingOf("WILD")).toBe(0)
    expect(spacingOf("A")).toBe(3)
  })

  it("does not read inherited object keys as overrides", () => {
    expect(resolveSpacing(base)("constructor")).toBe(3)
  })
})

describe("shuffleReel with one spacing for every symbol", () => {
  it("always succeeds when every symbol fits, and keeps the spacing", () => {
    for (let run = 0; run < 300; run++) {
      const spacing = randomInt(1, 4)
      const length = randomInt(6, 70)
      const blocks = Math.floor(length / (spacing + 1))
      // Fill the reel with symbols that each use at most `blocks` copies.
      const counts: Record<string, number> = {}
      let left = length
      for (let k = 0; left > 0; k++) {
        const count = Math.min(left, randomInt(1, blocks))
        counts[`S${k}`] = count
        left -= count
      }
      const reel = makeReel(counts)
      const result = shuffleReel(reel, () => spacing)
      expect(result.ok, JSON.stringify({ spacing, counts })).toBe(true)
      if (!result.ok) return
      expectPermutation(reel, result.reel)
      expect(respectsSpacing(result.reel, () => spacing)).toBe(true)
    }
  })

  it("succeeds on a reel packed to the limit", () => {
    for (let run = 0; run < 50; run++) {
      const reel = makeReel({ A: 4, B: 4, C: 4 })
      const result = shuffleReel(reel, () => 2)
      expect(result.ok).toBe(true)
      if (result.ok) expect(respectsSpacing(result.reel, () => 2)).toBe(true)
    }
  })

  it("only permutes the reel when no spacing applies", () => {
    const reel = makeReel({ A: 5, B: 3 })
    const result = shuffleReel(reel, () => 0)
    expect(result.ok).toBe(true)
    if (result.ok) expectPermutation(reel, result.reel)
  })

  it("keeps a global spacing when some symbols are exempt with 0", () => {
    const spacingOf = (symbol: string) => (symbol === "WILD" ? 0 : 2)
    for (let run = 0; run < 100; run++) {
      const reel = makeReel({ WILD: 9, A: 3, B: 3, C: 2, D: 1 })
      const result = shuffleReel(reel, spacingOf)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expectPermutation(reel, result.reel)
      expect(respectsSpacing(result.reel, spacingOf)).toBe(true)
    }
  })

  it("randomizes the layout between runs", () => {
    const reel = makeReel({ A: 4, B: 4, C: 4, D: 4 })
    const layouts = new Set<string>()
    for (let run = 0; run < 20; run++) {
      const result = shuffleReel(reel, () => 1)
      if (result.ok) layouts.add(result.reel.map((item) => item.id).join())
    }
    expect(layouts.size).toBeGreaterThan(10)
  })
})

describe("shuffleReel with different spacings", () => {
  const spacings: Record<string, number> = {
    SCATTER: 5,
    WILD: 2,
    A: 1,
    B: 1,
    C: 1,
    D: 0,
    E: 0,
  }
  const spacingOf = (symbol: string) => spacings[symbol] ?? 0

  /** A random reel whose symbols fit, loaded to at most 70% of what the spacings need. */
  function randomMixedReel() {
    const length = randomInt(24, 100)
    const symbols = Object.keys(spacings)
    const counts: Record<string, number> = {}
    let demand = 0
    let total = 0
    for (let attempt = 0; attempt < 300 && total < length; attempt++) {
      const symbol = symbols[randomInt(0, symbols.length - 1)]
      const spacing = spacings[symbol]
      const next = spacing > 0 ? spacing + 1 : 1
      const copies = (counts[symbol] ?? 0) + 1
      if (spacing > 0 && copies * (spacing + 1) > length) continue
      if (spacing > 0 && demand + next > 0.7 * length) continue
      counts[symbol] = copies
      demand += spacing > 0 ? next : 0
      total++
    }
    return makeReel(counts)
  }

  it("permutes the reel and respects every symbol's own spacing", () => {
    let mixed = 0
    for (let run = 0; run < 300; run++) {
      const reel = randomMixedReel()
      const used = new Set(reel.map((item) => spacingOf(item.symbol)))
      if (used.size < 2) continue
      mixed++
      const result = shuffleReel(reel, spacingOf)
      expect(result.ok, JSON.stringify(reel.map((r) => r.symbol))).toBe(true)
      if (!result.ok) return
      expectPermutation(reel, result.reel)
      expect(respectsSpacing(result.reel, spacingOf)).toBe(true)
    }
    expect(mixed).toBeGreaterThan(150)
  })

  it("randomizes the layout between runs", () => {
    const reel = makeReel({ SCATTER: 3, WILD: 4, A: 5, B: 5, D: 6 })
    const layouts = new Set<string>()
    for (let run = 0; run < 20; run++) {
      const result = shuffleReel(reel, spacingOf)
      expect(result.ok).toBe(true)
      if (result.ok) layouts.add(result.reel.map((item) => item.id).join())
    }
    expect(layouts.size).toBeGreaterThan(10)
  })

  it("fails and names the symbol when it cannot fit by itself", () => {
    const reel = makeReel({ SCATTER: 4, A: 6 })
    const result = shuffleReel(reel, spacingOf)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain("SCATTER")
      expect(result.error).toContain("at most 1")
    }
  })

  it("fails quickly when the spacings cannot hold together", () => {
    // Six slots: A x3 with spacing 1 takes every other slot, so B x2 cannot be 2 apart.
    const reel = makeReel({ A: 3, B: 2, C: 1 })
    const jointly = (symbol: string) => ({ A: 1, B: 2, C: 0 })[symbol] ?? 0
    const start = performance.now()
    for (let run = 0; run < 20; run++) {
      const result = shuffleReel(reel, jointly)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error).toMatch(/spacing/)
    }
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it("fails in bounded time on a large infeasible reel", () => {
    // A takes every other slot, which leaves B at most half of 600 / 3 copies.
    const reel = makeReel({ A: 300, B: 160, C: 140 })
    const start = performance.now()
    const result = shuffleReel(reel, (symbol) => ({ A: 1, B: 2, C: 0 })[symbol] ?? 0)
    expect(result.ok).toBe(false)
    expect(performance.now() - start).toBeLessThan(5000)
  })
})
