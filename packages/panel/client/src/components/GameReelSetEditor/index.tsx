import { DragDropProvider } from "@dnd-kit/react"
import { move } from "@dnd-kit/helpers"
import { IconArrowsShuffle, IconMinus, IconPlus } from "@tabler/icons-react"
import { useRseData, type ReelsetEditorReel } from "./context/DataContext"
import { Button } from "../Button"
import { useRseUi } from "./context/UiContext"
import { SortableReel } from "./components/Reel"
import { SymbolCountsDialog } from "./components/SymbolCountsDialog"
import { ShuffleDialog } from "./components/ShuffleDialog"

export const ReelSetDesigner = () => {
  const { addReel, previousReels, reelsState, reelOrderState } = useRseData()
  const [reels, setReels] = reelsState
  const [reelOrder, setReelOrder] = reelOrderState
  const { openDialog } = useRseUi()

  const hasReels = reelOrder.length > 0
  const hasSymbols = reelOrder.some((id) => (reels[id]?.length ?? 0) > 0)

  return (
    <div className="flex flex-col gap-2 h-[calc(var(--spacing-content-height)-3rem)]">
      <div className="flex gap-2 shrink-0">
        <Button
          variant="secondary"
          disabled={!hasSymbols}
          onClick={() => openDialog({ kind: "shuffle", reelIds: reelOrder })}
        >
          <IconArrowsShuffle size={20} stroke={1.5} aria-hidden />
          Shuffle All…
        </Button>
        <Button
          variant="secondary"
          disabled={!hasReels}
          onClick={() => openDialog({ kind: "add", reelIds: reelOrder })}
        >
          <IconPlus size={20} stroke={1.5} aria-hidden />
          Add to Reels…
        </Button>
        <Button
          variant="secondary"
          disabled={!hasSymbols}
          onClick={() => openDialog({ kind: "remove", reelIds: reelOrder })}
        >
          <IconMinus size={20} stroke={1.5} aria-hidden />
          Remove Symbols…
        </Button>
      </div>
      <DragDropProvider
        onDragStart={() => {
          previousReels.current = reels
        }}
        onDragOver={(event) => {
          const { source, target } = event.operation

          if (source?.type === "reel") return

          if (source?.type === "symbol") {
            if (target?.type && String(target.id).includes("dropzone")) {
              setReels((currentReels) => {
                const { reels: reelsWithoutItem, item } = findAndRemoveItem(
                  currentReels,
                  source.id,
                )
                if (!item) return currentReels

                const dropzoneReelId = parseDropzoneId(target.id)!
                return {
                  ...reelsWithoutItem,
                  [dropzoneReelId]: [...reelsWithoutItem[dropzoneReelId], item],
                }
              })
            } else {
              setReels((currentReels) => move(currentReels, event))
            }
          }
        }}
        onDragEnd={(event) => {
          const { source } = event.operation

          if (event.canceled) {
            if (source?.type == "symbol") {
              setReels(previousReels.current)
            }
          }

          if (source?.type === "reel") {
            setReelOrder((reels) => move(reels, event))
          }
        }}
      >
        <div className="flex gap-2 overflow-x-auto min-h-0 flex-1">
          {reelOrder.map((reel, i) => (
            <SortableReel key={reel} reelId={reel} index={i} reel={reels[reel]} />
          ))}
          <button
            type="button"
            onClick={() => addReel()}
            className="press w-36 shrink-0 h-full flex flex-col justify-center items-center gap-2 rounded-2xl border border-dashed border-ui-700 text-ui-500 cursor-pointer hover:bg-ui-900 hover:text-ui-50"
          >
            <IconPlus size={20} stroke={1.5} aria-hidden />
            Add Reel
          </button>
        </div>
      </DragDropProvider>

      <SymbolCountsDialog mode="add" />
      <SymbolCountsDialog mode="remove" />
      <ShuffleDialog />
    </div>
  )
}

function findAndRemoveItem(
  reels: Record<number, ReelsetEditorReel>,
  itemId: unknown,
): {
  reels: Record<number, ReelsetEditorReel>
  item: { id: string; symbol: string } | null
} {
  for (const [reelId, reel] of Object.entries(reels)) {
    const index = reel.findIndex((item) => item.id === itemId)
    if (index !== -1) {
      const item = reel[index]
      const newReel = [...reel.slice(0, index), ...reel.slice(index + 1)]
      return {
        reels: { ...reels, [reelId]: newReel },
        item,
      }
    }
  }
  return { reels, item: null }
}

function parseDropzoneId(id: unknown): number | null {
  if (typeof id === "string" && id.startsWith("dropzone-")) {
    return Number(id.replace("dropzone-", ""))
  }
  return null
}
