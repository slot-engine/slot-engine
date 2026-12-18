import { useState } from "react"
import { useRseData } from "../context/DataContext"
import { useRseUi, type RseDialog } from "../context/UiContext"

export function useReelDialog(kind: RseDialog["kind"]) {
  const { reelOrderState } = useRseData()
  const [reelOrder] = reelOrderState
  const { dialogState } = useRseUi()
  const [dialog, setDialog] = dialogState

  const current = dialog?.kind === kind ? dialog : null
  const [retained, setRetained] = useState<{
    dialog: RseDialog
    generation: number
  } | null>(null)
  if (current && retained?.dialog !== current) {
    setRetained({ dialog: current, generation: (retained?.generation ?? 0) + 1 })
  }

  const shown = current ?? retained?.dialog ?? null
  const targets = reelOrder
    .map((id, index) => ({ id, number: index + 1 }))
    .filter((reel) => shown?.reelIds.includes(reel.id))

  return {
    open: current !== null,
    close: () => setDialog(null),
    targets,
    generation: retained?.generation ?? 0,
  }
}
