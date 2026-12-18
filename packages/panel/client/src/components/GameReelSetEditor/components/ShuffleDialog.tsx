import { useState } from "react"
import { IconArrowsShuffle, IconRotate } from "@tabler/icons-react"
import { useRseData, type ReelsetEditorReel } from "../context/DataContext"
import { useRseUi, type ShuffleOptions } from "../context/UiContext"
import { findOverflows, resolveSpacing, shuffleReel } from "../lib/shuffle"
import { Button } from "@/components/Button"
import { Checkbox } from "@/components/Checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/Dialog"
import { NumberInput } from "@/components/NumberInput"
import { SymbolLabel } from "./SymbolLabel"
import { useReelDialog } from "./useReelDialog"

const MAX_HINTS_PER_SYMBOL = 3

export const ShuffleDialog = () => {
  const { open, close, targets, generation } = useReelDialog("shuffle")

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="flex flex-col max-h-[calc(100vh-3rem)]">
        <ShuffleForm key={generation} targets={targets} onDone={close} />
      </DialogContent>
    </Dialog>
  )
}

interface ShuffleFormProps {
  targets: Array<{ id: number; number: number }>
  onDone: () => void
}

const ShuffleForm = ({ targets, onDone }: ShuffleFormProps) => {
  const { options, reelsState } = useRseData()
  const [reels, setReels] = reelsState
  const { shuffleOptionsState } = useRseUi()
  const [shuffleOptions, setShuffleOptions] = shuffleOptionsState
  const { spaceBetweenSameSymbols, spacing, symbolSpacing } = shuffleOptions

  const [error, setError] = useState<string | null>(null)

  function update(patch: Partial<ShuffleOptions>) {
    setShuffleOptions((current) => ({ ...current, ...patch }))
    setError(null)
  }

  function setOverride(symbol: string, value: number | null) {
    const { [symbol]: _, ...rest } = symbolSpacing
    update({ symbolSpacing: value === null ? rest : { ...rest, [symbol]: value } })
  }

  const spacingOf = resolveSpacing(shuffleOptions)

  // Symbols that cannot fit on a target reel with their own spacing, for the hints.
  const overflows = new Map<string, string[]>()
  for (const { id, number } of targets) {
    for (const { symbol, count, max } of findOverflows(reels[id] ?? [], spacingOf)) {
      const hints = overflows.get(symbol) ?? []
      hints.push(`${count} on reel ${number}, max ${max} fit`)
      overflows.set(symbol, hints)
    }
  }

  function shuffleAll() {
    const shuffled: Record<number, ReelsetEditorReel> = {}
    for (const { id, number } of targets) {
      const result = shuffleReel(reels[id] ?? [], spacingOf)
      if (!result.ok) {
        setError(`Reel ${number}: ${result.error}`)
        return
      }
      shuffled[id] = result.reel
    }
    setReels((current) => ({ ...current, ...shuffled }))
    onDone()
  }

  const inherited = spaceBetweenSameSymbols ? spacing : 0
  const scope =
    targets.length === 1 ? `reel ${targets[0].number}` : `all ${targets.length} reels`

  return (
    <>
      <DialogTitle>Shuffle Symbols</DialogTitle>
      <DialogDescription>
        Shuffles the symbols of {scope}. Spacing is the number of other symbols between
        two copies of a symbol, counted around the reel.
      </DialogDescription>

      <div className="mt-4 flex items-end gap-4">
        <Checkbox
          label="Space between same symbols"
          checked={spaceBetweenSameSymbols}
          onCheckedChange={(checked) => update({ spaceBetweenSameSymbols: checked })}
          className="pb-2.5"
        />
        <NumberInput
          aria-label="Global spacing"
          min={1}
          format={{ maximumFractionDigits: 0 }}
          value={spacing}
          onValueChange={(value) => {
            if (value !== null) update({ spacing: value })
          }}
          disabled={!spaceBetweenSameSymbols}
          className="w-40"
        />
      </div>

      <div className="mt-4 mb-1.5 text-ui-100">Spacing per symbol</div>
      <div className="min-h-0 overflow-y-auto scrollbar-thin pr-2 -mr-2">
        {options.symbols.map((symbol) => {
          const override = Object.hasOwn(symbolSpacing, symbol)
            ? symbolSpacing[symbol]
            : null
          const hints = overflows.get(symbol)
          return (
            <div key={symbol} className="mb-2">
              <div className="flex items-center gap-3">
                <div className="w-40 min-w-0">
                  <SymbolLabel symbol={symbol} />
                </div>
                <NumberInput
                  aria-label={`Spacing for ${symbol}`}
                  min={0}
                  format={{ maximumFractionDigits: 0 }}
                  placeholder={String(inherited)}
                  value={override}
                  onValueChange={(value) => setOverride(symbol, value)}
                  className="w-40"
                />
                {override !== null && (
                  <Button
                    variant="ghost"
                    isIconButton
                    className="text-ui-500"
                    title="Use the global spacing"
                    aria-label={`Reset spacing for ${symbol}`}
                    onClick={() => setOverride(symbol, null)}
                  >
                    <IconRotate size={20} stroke={1.5} aria-hidden />
                  </Button>
                )}
              </div>
              {hints && (
                <div className="mt-1 text-xs text-danger-500">
                  {hints.slice(0, MAX_HINTS_PER_SYMBOL).join("; ")}
                  {hints.length > MAX_HINTS_PER_SYMBOL &&
                    `; ${hints.length - MAX_HINTS_PER_SYMBOL} more`}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="mt-1 text-xs text-ui-500">
        Leave a symbol empty to use the global spacing. 0 exempts it from spacing.
      </p>

      <div className="mt-4 pt-4 flex items-center gap-4 border-t border-ui-700">
        {error && (
          <div className="text-xs text-danger-500" role="alert">
            {error}
          </div>
        )}
        <Button className="ml-auto" onClick={shuffleAll}>
          <IconArrowsShuffle size={20} stroke={1.5} aria-hidden />
          Shuffle
        </Button>
      </div>
    </>
  )
}
