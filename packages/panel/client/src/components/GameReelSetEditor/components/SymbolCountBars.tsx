import { useState } from "react"
import { useRseData } from "../context/DataContext"
import { countSymbols } from "../lib/symbols"
import { spreadLabels } from "../lib/labels"

const CHART_HEIGHT = 320
const LABEL_HEIGHT = 14
const LEADER_WIDTH = 4

export const SymbolCountBars = () => {
  const { reelsState, reelOrderState, colorsState, options } = useRseData()
  const [reels] = reelsState
  const [reelOrder] = reelOrderState
  const [colors] = colorsState
  const [hovered, setHovered] = useState<string | null>(null)

  const columns = reelOrder.map((reelId, position) => {
    const reel = reels[reelId] ?? []
    const counts = countSymbols(reel)
    return {
      reelId,
      number: position + 1,
      total: reel.length,
      symbols: options.symbols
        .filter((symbol) => counts[symbol])
        .map((symbol) => ({ symbol, count: counts[symbol] })),
    }
  })

  // One scale for every reel, so a shorter reel draws a shorter bar.
  const height = Math.max(
    CHART_HEIGHT,
    ...columns.map((column) => column.symbols.length * LABEL_HEIGHT),
  )
  const scale = height / Math.max(1, ...columns.map((column) => column.total))
  const fade = (symbol: string) => (hovered && hovered !== symbol ? 0.25 : 1)
  const hover = (symbol: string) => ({
    onMouseEnter: () => setHovered(symbol),
    onMouseLeave: () => setHovered(null),
  })

  return (
    <div className="overflow-x-auto pb-2 scrollbar-thin">
      <div className="flex w-max gap-1">
        {columns.map(({ reelId, number, total, symbols }) => {
          const barHeight = total * scale
          let before = 0
          const segments = symbols.map(({ symbol, count }) => {
            const center = height - barHeight + (before + count / 2) * scale
            before += count
            const pct = ((count / total) * 100).toFixed(1)
            return {
              symbol,
              count,
              center,
              title: `${symbol} · Reel ${number}: ${count} of ${total} (${pct}%)`,
            }
          })
          const labels = spreadLabels(
            segments.map((segment) => segment.center),
            height,
            LABEL_HEIGHT,
          )
          const labelChars = Math.max(
            0,
            ...segments.map(({ symbol, count }) => `${symbol} ${count}`.length),
          )

          return (
            <div key={reelId} className="shrink-0 text-xs">
              <div className="mb-2">
                <div className="text-ui-100">R{number}</div>
                <div className="text-ui-500 tabular">{total}</div>
              </div>
              <div
                className="flex"
                style={{ height }}
                role="img"
                aria-label={`Reel ${number}: ${segments.map(({ symbol, count }) => `${symbol} ${count}`).join(", ")}`}
              >
                <div className="relative w-2 shrink-0">
                  <div
                    className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-sm"
                    style={{ height: barHeight }}
                  >
                    {segments.map(({ symbol, count, title }) => (
                      <div
                        key={symbol}
                        className="transition-opacity duration-150"
                        style={{
                          flex: `${count} 0 0px`,
                          backgroundColor: colors[symbol],
                          opacity: fade(symbol),
                        }}
                        title={title}
                        {...hover(symbol)}
                      />
                    ))}
                  </div>
                </div>
                <svg
                  width={LEADER_WIDTH}
                  height={height}
                  className="shrink-0 text-ui-700"
                  aria-hidden
                >
                  {segments.map(({ symbol, center }, i) => (
                    <line
                      key={symbol}
                      x1={0}
                      y1={center}
                      x2={LEADER_WIDTH}
                      y2={labels[i]}
                      stroke="currentColor"
                      opacity={fade(symbol)}
                    />
                  ))}
                </svg>
                <div
                  className="relative font-mono text-[11px]"
                  style={{ width: `${labelChars}ch` }}
                >
                  {segments.map(({ symbol, count, title }, i) => (
                    <div
                      key={symbol}
                      className="absolute left-0 flex items-center gap-[1ch] whitespace-nowrap transition-opacity duration-150"
                      style={{
                        top: labels[i] - LABEL_HEIGHT / 2,
                        height: LABEL_HEIGHT,
                        opacity: fade(symbol),
                      }}
                      title={title}
                      {...hover(symbol)}
                    >
                      <span className="text-ui-500" translate="no">
                        {symbol}
                      </span>
                      <span className="text-ui-100 tabular">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
