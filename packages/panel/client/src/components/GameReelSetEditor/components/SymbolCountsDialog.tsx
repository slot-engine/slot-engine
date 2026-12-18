import { useState } from "react"
import { cn } from "@/lib/cn"
import { useRseData } from "../context/DataContext"
import { Button } from "@/components/Button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/Dialog"
import { NumberInput } from "@/components/NumberInput"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/Select"
import { Slider } from "@/components/Slider"
import { addSymbols, countSymbols, removeSymbols, type Placement } from "../lib/symbols"
import type { SymbolCounts } from "../lib/symbols"
import { SymbolLabel } from "./SymbolLabel"
import { useReelDialog } from "./useReelDialog"

export const MAX_ADD_PER_SYMBOL = 50

type Mode = "add" | "remove"
type PlacementKind = Placement["kind"]

const placementItems: Array<{ value: PlacementKind; label: string }> = [
  { value: "random", label: "Random positions" },
  { value: "start", label: "Start of reel" },
  { value: "end", label: "End of reel" },
  { value: "index", label: "At position" },
]

export const SymbolCountsDialog = ({ mode }: { mode: Mode }) => {
  const { open, close, targets, generation } = useReelDialog(mode)
  const multiple = targets.length > 1

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        width={multiple ? "xl" : "md"}
        className={multiple ? undefined : "flex flex-col max-h-[calc(100vh-3rem)]"}
      >
        <SymbolCountsForm
          key={generation}
          mode={mode}
          reelIds={targets.map((target) => target.id)}
          reelNumbers={targets.map((target) => target.number)}
          onDone={close}
        />
      </DialogContent>
    </Dialog>
  )
}

interface FormProps {
  mode: Mode
  reelIds: number[]
  reelNumbers: number[]
  onDone: () => void
}

const SymbolCountsForm = ({ mode, reelIds, reelNumbers, onDone }: FormProps) => {
  const { options, reelsState } = useRseData()
  const [reels, setReels] = reelsState

  const [counts, setCounts] = useState<Record<number, SymbolCounts>>({})
  const [placementKind, setPlacementKind] = useState<PlacementKind>("random")
  const [index, setIndex] = useState<number | null>(0)

  const available = Object.fromEntries(
    reelIds.map((id) => [id, countSymbols(reels[id] ?? [])]),
  )
  const countOf = (reelId: number, symbol: string) => counts[reelId]?.[symbol] ?? 0
  const maxOf = (reelId: number, symbol: string) =>
    mode === "add" ? MAX_ADD_PER_SYMBOL : (available[reelId]?.[symbol] ?? 0)

  const total = reelIds.reduce(
    (sum, id) =>
      sum +
      options.symbols.reduce(
        (reelSum, symbol) => reelSum + Math.min(countOf(id, symbol), maxOf(id, symbol)),
        0,
      ),
    0,
  )

  function setCount(reelId: number, symbol: string, value: number) {
    setCounts((current) => ({
      ...current,
      [reelId]: { ...current[reelId], [symbol]: value },
    }))
  }

  function confirm() {
    const placement: Placement =
      placementKind === "index"
        ? { kind: "index", index: index ?? 0 }
        : { kind: placementKind }

    setReels((current) => {
      const next = { ...current }
      for (const reelId of reelIds) {
        const chosen: SymbolCounts = {}
        for (const symbol of options.symbols) {
          const count = countOf(reelId, symbol)
          if (count > 0) chosen[symbol] = count
        }
        const reel = current[reelId] ?? []
        next[reelId] =
          mode === "add"
            ? addSymbols(reel, chosen, placement)
            : removeSymbols(reel, chosen)
      }
      return next
    })
    onDone()
  }

  const noun = total === 1 ? "Symbol" : "Symbols"

  return (
    <>
      <DialogTitle>{mode === "add" ? "Add Symbols" : "Remove Symbols"}</DialogTitle>
      <DialogDescription>
        {mode === "add"
          ? "Choose how many copies of each symbol to add to each reel."
          : "Choose how many copies of each symbol to remove from each reel. They are taken from random positions."}
      </DialogDescription>

      <div className="mt-4 min-h-0 overflow-auto scrollbar-thin">
        <div
          className="grid items-center gap-x-2 gap-y-1"
          style={{
            gridTemplateColumns: `max-content repeat(${reelIds.length}, minmax(9.5rem, 1fr))`,
          }}
        >
          <div className="sticky top-0 left-0 z-20 bg-ui-900" />
          {reelNumbers.map((number) => (
            <div
              key={number}
              className="sticky top-0 z-10 bg-ui-900 px-3 pb-1 text-ui-500 tabular"
            >
              Reel {number}
            </div>
          ))}

          {options.symbols.map((symbol) => (
            <SymbolRow key={symbol} symbol={symbol}>
              {reelIds.map((reelId, i) => {
                const max = maxOf(reelId, symbol)
                const value = Math.min(countOf(reelId, symbol), max)
                return (
                  <div
                    key={reelId}
                    className="flex min-w-0 items-center gap-2 rounded-lg bg-ui-950 px-3"
                  >
                    <Slider
                      aria-label={`${symbol} on reel ${reelNumbers[i]}`}
                      min={0}
                      max={Math.max(1, max)}
                      value={value}
                      disabled={max === 0}
                      onValueChange={(v) => setCount(reelId, symbol, v)}
                    />
                    <span
                      className={cn(
                        "shrink-0 text-right tabular text-ui-100 data-zero:text-ui-500",
                        mode === "add" ? "w-6" : "w-14",
                      )}
                      data-zero={value === 0 ? "" : undefined}
                    >
                      {mode === "add" ? value : `${value} / ${max}`}
                    </span>
                  </div>
                )
              })}
            </SymbolRow>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-4 flex flex-wrap items-end gap-4 border-t border-ui-700">
        {mode === "add" && (
          <>
            <Select
              label="Placement"
              multiple={false}
              value={placementKind}
              onValueChange={(v) => v && setPlacementKind(v)}
              items={placementItems}
              className="w-56"
            >
              <SelectTrigger />
              <SelectContent>
                {placementItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {placementKind === "index" && (
              <NumberInput
                label="Position"
                aria-label="Position of the first new symbol"
                min={0}
                format={{ maximumFractionDigits: 0 }}
                value={index}
                onValueChange={setIndex}
                className="w-40"
              />
            )}
          </>
        )}
        <Button
          variant={mode === "add" ? "primary" : "destructive"}
          disabled={total === 0}
          onClick={confirm}
          className="ml-auto"
        >
          {total === 0
            ? mode === "add"
              ? "Add Symbols"
              : "Remove Symbols"
            : `${mode === "add" ? "Add" : "Remove"} ${total} ${noun}`}
        </Button>
      </div>
      {mode === "add" && placementKind === "index" && (
        <p className="mt-2 text-xs text-ui-500">
          The new symbols go in as one block, starting at this index on every reel.
        </p>
      )}
    </>
  )
}

const SymbolRow = ({
  symbol,
  children,
}: {
  symbol: string
  children: React.ReactNode
}) => {
  return (
    <>
      <div className="sticky left-0 z-10 flex h-10 items-center bg-ui-900 pr-2">
        <SymbolLabel symbol={symbol} />
      </div>
      {children}
    </>
  )
}
