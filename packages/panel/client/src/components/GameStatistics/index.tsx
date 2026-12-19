import { useQuery } from "@tanstack/react-query"
import { IconInfoCircle } from "@tabler/icons-react"
import { useGameContext } from "../../context/GameContext"
import { query } from "../../lib/queries"
import { ErrorDisplay } from "../Error"
import { Skeleton } from "../Skeleton"
import { StatisticsDialog } from "./StatisticsDialog"
import { STATS, toModeStatistics, type StatKey } from "./statistics"

const CARD_STATS: StatKey[] = ["rtp", "minWin", "maxWin", "stdDev"]

export const GameStatistics = () => {
  const { gameId, game } = useGameContext()

  const { data, isLoading, error } = useQuery({
    queryKey: ["game", "stats-summary", gameId],
    queryFn: async () => {
      return await query.gameStatsSummary(gameId)
    },
  })

  if (error) return <ErrorDisplay error={error} />

  const modes = data?.statistics.flatMap((summary) => {
    const mode = game.modes.find((m) => m.name === summary.gameMode)
    return mode ? [toModeStatistics(summary, mode.cost)] : []
  })

  return (
    <div>
      <h3 className="mb-4">Game Statistics</h3>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {!modes || isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-68 rounded-2xl" />
            ))
          : modes.map((stats) => (
              <div key={stats.gameMode} className="p-4 rounded-2xl bg-ui-900 shadow-card">
                <h4 className="flex items-center gap-2 mb-4">
                  <IconInfoCircle
                    size={20}
                    stroke={1.5}
                    className="shrink-0 text-ui-500"
                    aria-hidden
                  />
                  <span className="min-w-0 truncate" title={stats.gameMode}>
                    {stats.gameMode}
                  </span>
                </h4>
                <dl className="grid grid-cols-2 gap-2">
                  {CARD_STATS.map((key) => {
                    const value = STATS[key].format(stats)
                    return (
                      <div
                        key={key}
                        className="flex flex-col justify-between gap-1 rounded-xl bg-ui-800 p-3"
                      >
                        <dt className="text-ui-500">{STATS[key].label}</dt>
                        <dd
                          className="text-base font-medium tabular truncate"
                          title={value}
                        >
                          {value}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
                <StatisticsDialog stats={stats} />
              </div>
            ))}
      </div>
    </div>
  )
}
