import { useRseData } from "../context/DataContext"

export const SymbolLabel = ({ symbol }: { symbol: string }) => {
  const { colorsState } = useRseData()
  const [colors] = colorsState

  return (
    <span className="flex min-w-0 items-center gap-2">
      <span
        className="w-1 h-5 shrink-0 rounded-full"
        style={{ backgroundColor: colors[symbol] }}
        aria-hidden
      />
      <span className="truncate text-base font-medium" translate="no">
        {symbol}
      </span>
    </span>
  )
}
