import { describe, expect, it } from "vitest"
import type { ReelsetEditorReel } from "../context/DataContext"
import { addSymbols, countSymbols, removeSymbols } from "./symbols"

function makeReel(symbols: string[]): ReelsetEditorReel {
  return symbols.map((symbol, i) => ({ id: `${symbol}-${i}`, symbol }))
}

const names = (reel: ReelsetEditorReel) => reel.map((item) => item.symbol)

describe("countSymbols", () => {
  it("counts every symbol on the reel", () => {
    expect(countSymbols(makeReel(["A", "B", "A", "A"]))).toEqual({ A: 3, B: 1 })
    expect(countSymbols([])).toEqual({})
  })
})

describe("addSymbols", () => {
  const reel = makeReel(["A", "B", "C", "D"])
  const counts = { X: 2, Y: 1 }

  function isOldOrderKept(result: ReelsetEditorReel) {
    const old = result.filter((item) => reel.some((r) => r.id === item.id))
    return old.map((item) => item.id).join() === reel.map((item) => item.id).join()
  }

  it("adds new items with unique ids and leaves the input alone", () => {
    const result = addSymbols(reel, counts, { kind: "end" })
    expect(countSymbols(result)).toEqual({ A: 1, B: 1, C: 1, D: 1, X: 2, Y: 1 })
    expect(new Set(result.map((item) => item.id)).size).toBe(result.length)
    expect(reel).toHaveLength(4)
  })

  it("places at the start", () => {
    const result = addSymbols(reel, counts, { kind: "start" })
    expect(names(result)).toEqual(["X", "X", "Y", "A", "B", "C", "D"])
  })

  it("places at the end", () => {
    const result = addSymbols(reel, counts, { kind: "end" })
    expect(names(result)).toEqual(["A", "B", "C", "D", "X", "X", "Y"])
  })

  it("places the first new symbol at the given index", () => {
    const result = addSymbols(reel, counts, { kind: "index", index: 2 })
    expect(names(result)).toEqual(["A", "B", "X", "X", "Y", "C", "D"])
  })

  it("clamps an index outside the reel", () => {
    expect(names(addSymbols(reel, { X: 1 }, { kind: "index", index: 99 }))).toEqual([
      "A",
      "B",
      "C",
      "D",
      "X",
    ])
    expect(names(addSymbols(reel, { X: 1 }, { kind: "index", index: -5 }))).toEqual([
      "X",
      "A",
      "B",
      "C",
      "D",
    ])
  })

  it("keeps the existing order for every placement", () => {
    for (const placement of [
      { kind: "random" },
      { kind: "start" },
      { kind: "end" },
      { kind: "index", index: 1 },
    ] as const) {
      expect(isOldOrderKept(addSymbols(reel, counts, placement))).toBe(true)
    }
  })

  it("ignores zero and negative counts", () => {
    const result = addSymbols(reel, { X: 0, Y: -3 }, { kind: "random" })
    expect(result).toEqual(reel)
  })

  it("spreads random placements over the whole reel", () => {
    const seen = new Set<number>()
    for (let run = 0; run < 300; run++) {
      const result = addSymbols(reel, { X: 1 }, { kind: "random" })
      expect(result).toHaveLength(5)
      expect(isOldOrderKept(result)).toBe(true)
      seen.add(names(result).indexOf("X"))
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4])
  })

  it("adds to an empty reel", () => {
    expect(names(addSymbols([], { X: 2 }, { kind: "random" }))).toEqual(["X", "X"])
  })
})

describe("removeSymbols", () => {
  const reel = makeReel(["A", "B", "A", "C", "A", "B", "A", "C"])

  it("removes exactly the requested number of copies and keeps the rest in order", () => {
    for (let run = 0; run < 100; run++) {
      const result = removeSymbols(reel, { A: 2, B: 1 })
      expect(countSymbols(result)).toEqual({ A: 2, B: 1, C: 2 })
      const kept = reel.filter((item) => result.some((r) => r.id === item.id))
      expect(result.map((item) => item.id)).toEqual(kept.map((item) => item.id))
    }
  })

  it("clamps to the copies that exist", () => {
    const result = removeSymbols(reel, { C: 10, MISSING: 3 })
    expect(countSymbols(result)).toEqual({ A: 4, B: 2 })
  })

  it("removes nothing for zero counts", () => {
    expect(removeSymbols(reel, { A: 0 })).toEqual(reel)
  })

  it("removes everything of a symbol when asked for all copies", () => {
    expect(names(removeSymbols(reel, { A: 4 }))).toEqual(["B", "C", "B", "C"])
  })

  it("picks varying positions across runs", () => {
    const outcomes = new Set<string>()
    for (let run = 0; run < 100; run++) {
      outcomes.add(
        removeSymbols(reel, { A: 1 })
          .map((item) => item.id)
          .join(),
      )
    }
    // Four possible copies of A, so four possible results.
    expect(outcomes.size).toBe(4)
  })

  it("does not change the input", () => {
    const copy = [...reel]
    removeSymbols(reel, { A: 2 })
    expect(reel).toEqual(copy)
  })
})
