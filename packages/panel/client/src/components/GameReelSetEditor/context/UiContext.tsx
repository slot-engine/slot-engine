import { createContext, useContext, useState } from "react"
import type { State } from "@/lib/types"

export interface ShuffleOptions {
  spaceBetweenSameSymbols: boolean
  spacing: number
  symbolSpacing: Record<string, number>
}

export type RseDialog = { kind: "add" | "remove" | "shuffle"; reelIds: number[] }

interface RseUiContext {
  dialogState: State<RseDialog | null>
  shuffleOptionsState: State<ShuffleOptions>
  openDialog: (dialog: RseDialog) => void
}

const RseUiContext = createContext<RseUiContext | null>(null)

export function useRseUi() {
  const context = useContext(RseUiContext)

  if (!context) {
    throw new Error("useRseUi must be used within a RseUiProvider")
  }

  return context
}

export const RseUiProvider = ({ children }: React.PropsWithChildren) => {
  const [dialog, setDialog] = useState<RseDialog | null>(null)
  const [shuffleOptions, setShuffleOptions] = useState<ShuffleOptions>({
    spaceBetweenSameSymbols: false,
    spacing: 1,
    symbolSpacing: {},
  })

  const context: RseUiContext = {
    dialogState: [dialog, setDialog],
    shuffleOptionsState: [shuffleOptions, setShuffleOptions],
    openDialog: setDialog,
  }

  return <RseUiContext.Provider value={context}>{children}</RseUiContext.Provider>
}
