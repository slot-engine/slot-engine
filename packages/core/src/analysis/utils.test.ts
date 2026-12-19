import { describe, it, expect } from "vitest"
import {
  getMaxWin,
  getMaxwinHitrate,
  getMinWin,
  getNonZeroHitrate,
  getPayoutWeights,
} from "./utils"
import type { LookupTable } from "../types"

describe("payout statistics", () => {
  it("handles more unique payouts than fit on the call stack", () => {
    const uniquePayouts = 300_000
    const lut: LookupTable = Array.from({ length: uniquePayouts }, (_, i) => [i, 1, i])
    const payoutWeights = getPayoutWeights(lut)

    expect(getMinWin(payoutWeights)).toBe(0)
    expect(getMaxWin(payoutWeights)).toBe((uniquePayouts - 1) / 100)
    expect(getMaxwinHitrate(payoutWeights)).toBe(uniquePayouts)
    expect(getNonZeroHitrate(payoutWeights)).toBeCloseTo(1, 4)
  })
})
