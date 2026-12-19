import { describe, expect, it } from "vitest"
import {
  STATS,
  formatSpins,
  toModeStatistics,
  type ModeSummary,
  type Outcome,
} from "./statistics"

const base: ModeSummary = {
  gameMode: "base",
  totalWeight: 1_000_000,
  rtp: 0.96,
  avgWin: 0.96,
  minWin: 0,
  maxWin: 5000,
  stdDev: 12.8713,
  variance: 165.6708,
  maxwinHitRate: 499998.2815,
  nonZeroHitRate: 3.8956,
  nullHitRate: 0.7433,
  lessBetHitRate: 0.911,
  uniquePayouts: 300,
}

const bonus: ModeSummary = {
  ...base,
  gameMode: "bonus",
  avgWin: 96,
  stdDev: 255.4027,
  variance: 65230.5216,
  maxwinHitRate: 4999.7476,
  nonZeroHitRate: 1,
  nullHitRate: 0,
  lessBetHitRate: 0.7986,
}

const shareSum = (outcomes: Record<Outcome, number>) =>
  outcomes.noWin + outcomes.belowCost + outcomes.costOrMore

describe("toModeStatistics", () => {
  it("expresses standard deviation and variance relative to the mode cost", () => {
    const stats = toModeStatistics(bonus, 100)
    expect(stats.stdDev).toBeCloseTo(2.554027, 6)
    expect(stats.variance).toBeCloseTo(6.52305216, 8)
  })

  it("leaves both unchanged for a mode that costs the base bet", () => {
    const stats = toModeStatistics(base, 1)
    expect(stats.stdDev).toBeCloseTo(12.8713, 6)
    expect(stats.variance).toBeCloseTo(165.6708, 6)
  })

  it("splits spins into outcome shares that sum to 1", () => {
    expect(shareSum(toModeStatistics(base, 1).outcomes)).toBeCloseTo(1, 10)
    expect(shareSum(toModeStatistics(bonus, 100).outcomes)).toBeCloseTo(1, 10)
  })

  it("reports no losing spins for a mode where every spin pays", () => {
    const { outcomes } = toModeStatistics(bonus, 100)
    expect(outcomes.noWin).toBe(0)
    expect(outcomes.belowCost).toBeCloseTo(0.7986, 10)
    expect(outcomes.costOrMore).toBeCloseTo(0.2014, 10)
  })

  it("computes the average spins between wins", () => {
    expect(toModeStatistics(base, 1).spinsPerWin).toBeCloseTo(3.8956, 4)
    expect(toModeStatistics(bonus, 100).spinsPerWin).toBe(1)
  })

  it("computes the average spins to win the cost back", () => {
    expect(toModeStatistics(base, 1).spinsPerCostWin).toBeCloseTo(1 / 0.089, 6)
  })

  it("turns a missing max win hit rate into Infinity shown as Never", () => {
    const neverHit = { ...base, maxwinHitRate: null as unknown as number }
    const stats = toModeStatistics(neverHit, 1)
    expect(stats.spinsPerMaxWin).toBe(Infinity)
    expect(STATS.spinsPerMaxWin.format(stats)).toBe("Never")
  })

  it("formats a reachable max win as 1 in N spins", () => {
    const stats = toModeStatistics(base, 1)
    expect(STATS.spinsPerMaxWin.format(stats)).toBe(
      `1 in ${new Intl.NumberFormat().format(499998)} spins`,
    )
  })

  it("gives Infinity spins for a mode that never wins", () => {
    const dead = { ...base, nullHitRate: 1, lessBetHitRate: 1 }
    const stats = toModeStatistics(dead, 1)
    expect(stats.spinsPerWin).toBe(Infinity)
    expect(stats.spinsPerCostWin).toBe(Infinity)
    expect(STATS.spinsPerWin.format(stats)).toBe("Never")
  })
})

describe("formatSpins", () => {
  it("shows one fraction digit below 100 spins and none above", () => {
    expect(formatSpins(3.8956)).toBe(
      new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(3.9),
    )
    expect(formatSpins(250.4)).toBe("250")
  })
})
