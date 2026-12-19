import { createFileRoute } from "@tanstack/react-router"
import { GameInformation } from "@/components/GameInformation"
import { GameStatistics } from "@/components/GameStatistics"
import { PageContent } from "@/components/Page"

export const Route = createFileRoute("/games/$gameId/info/")({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <PageContent>
      <GameInformation />

      <div className="mt-10">
        <GameStatistics />
      </div>
    </PageContent>
  )
}
