import type { APIGameStatsSummaryResponse } from "../../../../server/types"

export type ModeSummary = APIGameStatsSummaryResponse["statistics"][number]

export type Outcome = "noWin" | "belowCost" | "costOrMore"

export interface ModeStatistics {
  gameMode: string
  cost: number
  rtp: number
  avgWin: number
  minWin: number
  maxWin: number
  stdDev: number
  variance: number
  outcomes: Record<Outcome, number>
  spinsPerWin: number
  spinsPerCostWin: number
  spinsPerMaxWin: number
  uniquePayouts: number
  totalWeight: number
}

export function toModeStatistics(summary: ModeSummary, cost: number): ModeStatistics {
  const noWin = summary.nullHitRate
  const belowCost = summary.lessBetHitRate - summary.nullHitRate
  const costOrMore = 1 - summary.lessBetHitRate

  return {
    gameMode: summary.gameMode,
    cost,
    rtp: summary.rtp,
    avgWin: summary.avgWin,
    minWin: summary.minWin,
    maxWin: summary.maxWin,
    stdDev: summary.stdDev / cost,
    variance: summary.variance / cost ** 2,
    outcomes: { noWin, belowCost, costOrMore },
    spinsPerWin: 1 / (1 - noWin),
    spinsPerCostWin: 1 / costOrMore,
    spinsPerMaxWin: summary.maxwinHitRate ?? Infinity,
    uniquePayouts: summary.uniquePayouts,
    totalWeight: summary.totalWeight,
  }
}

export const OUTCOMES: Array<{ key: Outcome; label: string }> = [
  { key: "noWin", label: "No win" },
  { key: "belowCost", label: "Less than the cost" },
  { key: "costOrMore", label: "Cost or more" },
]

const number = new Intl.NumberFormat()
const rtpPercent = new Intl.NumberFormat(undefined, {
  style: "percent",
  maximumFractionDigits: 2,
})
const sharePercent = new Intl.NumberFormat(undefined, {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const fewSpins = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
const manySpins = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })

export function formatSpins(spins: number) {
  if (!Number.isFinite(spins)) return "Never"
  return (spins < 100 ? fewSpins : manySpins).format(spins)
}

export const formatShare = sharePercent.format

export interface StatDefinition {
  label: string
  description: string
  format: (stats: ModeStatistics) => string
}

export const STATS = {
  rtp: {
    label: "RTP",
    description: "The share of the cost that comes back as wins, on average",
    format: (s) => rtpPercent.format(s.rtp),
  },
  avgWin: {
    label: "Average Payout",
    description: "What a spin pays on average, as a multiple of the base bet",
    format: (s) => `${number.format(s.avgWin)}x`,
  },
  minWin: {
    label: "Minimum Win",
    description: "The smallest payout of a spin, as a multiple of the base bet",
    format: (s) => `${number.format(s.minWin)}x`,
  },
  maxWin: {
    label: "Maximum Win",
    description: "The biggest payout of a spin, as a multiple of the base bet",
    format: (s) => `${number.format(s.maxWin)}x`,
  },
  stdDev: {
    label: "Standard Deviation",
    description:
      "How far payouts typically stray from the average, relative to the cost. Higher means wilder swings",
    format: (s) => number.format(s.stdDev),
  },
  variance: {
    label: "Variance",
    description:
      "The standard deviation squared, relative to the squared cost. Higher means wilder swings",
    format: (s) => number.format(s.variance),
  },
  spinsPerWin: {
    label: "Average Spins Between Wins",
    description: "How many spins it takes on average to land any win",
    format: (s) => formatSpins(s.spinsPerWin),
  },
  spinsPerCostWin: {
    label: "Average Spins to Win the Cost Back",
    description:
      "How many spins it takes on average to land a win worth at least the cost",
    format: (s) => formatSpins(s.spinsPerCostWin),
  },
  spinsPerMaxWin: {
    label: "Max Win Chance",
    description: "How rarely a spin hits the maximum win",
    format: (s) =>
      Number.isFinite(s.spinsPerMaxWin)
        ? `1 in ${formatSpins(s.spinsPerMaxWin)} spins`
        : formatSpins(s.spinsPerMaxWin),
  },
  uniquePayouts: {
    label: "Unique Payouts",
    description: "How many different payout values the lookup table contains",
    format: (s) => number.format(s.uniquePayouts),
  },
  totalWeight: {
    label: "Total Weight",
    description: "The summed weight of all lookup table entries",
    format: (s) => number.format(s.totalWeight),
  },
} satisfies Record<string, StatDefinition>

export type StatKey = keyof typeof STATS
