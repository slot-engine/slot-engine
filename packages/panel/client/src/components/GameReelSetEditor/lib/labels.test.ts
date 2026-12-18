import { describe, expect, it } from "vitest"
import { spreadLabels } from "./labels"

const SIZE = 14

function expectSpread(placed: number[], length: number) {
  for (let i = 1; i < placed.length; i++) {
    expect(placed[i] - placed[i - 1]).toBeGreaterThanOrEqual(SIZE - 1e-9)
  }
  for (const y of placed) {
    expect(y).toBeGreaterThanOrEqual(SIZE / 2 - 1e-9)
    expect(y).toBeLessThanOrEqual(length - SIZE / 2 + 1e-9)
  }
}

describe("spreadLabels", () => {
  it("keeps labels on their anchors when they do not overlap", () => {
    expect(spreadLabels([20, 60, 100], 200, SIZE)).toEqual([20, 60, 100])
  })

  it("separates crowded labels without reordering them", () => {
    const placed = spreadLabels([1, 2, 3, 50, 52], 200, SIZE)
    expectSpread(placed, 200)
    expect(placed[3]).toBeGreaterThanOrEqual(50)
  })

  it("pulls labels crowded at the end back inside", () => {
    expect(spreadLabels([100, 196, 197, 198, 199], 200, SIZE)).toEqual([
      100, 151, 165, 179, 193,
    ])
    expect(spreadLabels([150, 196, 197, 198, 199], 200, SIZE)).toEqual([
      137, 151, 165, 179, 193,
    ])
  })

  it("fills the whole length when every label is needed", () => {
    const placed = spreadLabels([0, 0, 0, 0, 0], 5 * SIZE, SIZE)
    expect(placed).toEqual([7, 21, 35, 49, 63])
  })

  it("handles no labels", () => {
    expect(spreadLabels([], 200, SIZE)).toEqual([])
  })
})
