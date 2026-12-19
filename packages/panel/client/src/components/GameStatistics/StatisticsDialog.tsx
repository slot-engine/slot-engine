import {
  IconActivity,
  IconChartBar,
  IconCoin,
  IconDatabase,
  IconListDetails,
  IconTargetArrow,
  type Icon,
} from "@tabler/icons-react"
import { useRef } from "react"
import { cn } from "../../lib/cn"
import { Button } from "../Button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../Dialog"
import { Statistics } from "../Statistics"
import { PayoutTabs } from "./PayoutTabs"
import {
  OUTCOMES,
  STATS,
  formatShare,
  type ModeStatistics,
  type Outcome,
  type StatKey,
} from "./statistics"

const formatNumber = new Intl.NumberFormat().format

export const StatisticsDialog = ({ stats }: { stats: ModeStatistics }) => {
  const bodyRef = useRef<HTMLDivElement>(null)

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary" className="mt-4 w-full" />}>
        <IconListDetails size={20} stroke={1.5} aria-hidden />
        All Statistics
      </DialogTrigger>
      <DialogContent width="xl" initialFocus={bodyRef}>
        <DialogTitle>{stats.gameMode} statistics</DialogTitle>
        <DialogDescription>
          One spin costs {formatNumber(stats.cost)}x the base bet. Volatility figures are
          relative to this cost.
        </DialogDescription>
        <div
          ref={bodyRef}
          tabIndex={-1}
          className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin pr-2 outline-none"
        >
          <StatGroup title="Win Frequency" icon={IconTargetArrow} className="mt-0">
            <OutcomeBar outcomes={stats.outcomes} />
            <StatTiles
              stats={stats}
              keys={["spinsPerWin", "spinsPerCostWin", "spinsPerMaxWin"]}
              className="mt-2"
            />
          </StatGroup>
          <StatGroup title="Payouts" icon={IconCoin}>
            <StatTiles stats={stats} keys={["rtp", "avgWin", "minWin", "maxWin"]} />
          </StatGroup>
          <StatGroup title="Volatility" icon={IconActivity}>
            <StatTiles stats={stats} keys={["stdDev", "variance"]} />
          </StatGroup>
          <StatGroup title="Lookup Table" icon={IconDatabase}>
            <StatTiles stats={stats} keys={["uniquePayouts", "totalWeight"]} />
          </StatGroup>
          <StatGroup title="Payout Ranges" icon={IconChartBar}>
            <PayoutTabs gameMode={stats.gameMode} />
          </StatGroup>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const StatGroup = ({
  title,
  icon: GroupIcon,
  className,
  children,
}: {
  title: string
  icon: Icon
  className?: string
  children: React.ReactNode
}) => (
  <section className={cn("mt-8", className)}>
    <h4 className="flex items-center gap-2 mb-3">
      <GroupIcon size={20} stroke={1.5} className="text-ui-500" aria-hidden />
      {title}
    </h4>
    {children}
  </section>
)

const StatTiles = ({
  stats,
  keys,
  className,
}: {
  stats: ModeStatistics
  keys: StatKey[]
  className?: string
}) => (
  <div
    className={cn("grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-2", className)}
  >
    {keys.map((key) => (
      <Statistics
        key={key}
        label={STATS[key].label}
        description={STATS[key].description}
        value={STATS[key].format(stats)}
        classNames={{ container: "flex flex-col", valueContainer: "mt-auto pt-2" }}
      />
    ))}
  </div>
)

const OUTCOME_COLORS: Record<Outcome, string> = {
  noWin: "bg-ui-500",
  belowCost: "bg-ui-100",
  costOrMore: "bg-accent-500",
}

const OutcomeBar = ({ outcomes }: { outcomes: Record<Outcome, number> }) => {
  const summary = OUTCOMES.map(
    ({ key, label }) => `${label} ${formatShare(outcomes[key])}`,
  ).join(", ")

  return (
    <div className="p-4 rounded-xl bg-ui-800">
      <div className="mb-3 text-ui-100">Result of a spin</div>
      <div
        role="img"
        aria-label={summary}
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full"
      >
        {OUTCOMES.filter(({ key }) => outcomes[key] > 0).map(({ key }) => (
          <div
            key={key}
            className={OUTCOME_COLORS[key]}
            style={{ flexGrow: outcomes[key] }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        {OUTCOMES.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-2">
            <span
              className={cn("size-2 shrink-0 rounded-full", OUTCOME_COLORS[key])}
              aria-hidden
            />
            <span className="text-ui-500">{label}</span>
            <span className="font-medium text-ui-50 tabular">
              {formatShare(outcomes[key])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
