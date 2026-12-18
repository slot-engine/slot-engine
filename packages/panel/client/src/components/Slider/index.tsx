import { Slider as Primitive } from "@base-ui/react/slider"
import { cn } from "../../lib/cn"

interface SliderProps extends Omit<Primitive.Root.Props<number>, "aria-label"> {
  /** Names the slider for screen readers, for example "SCATTER on reel 3". */
  "aria-label": string
}

export const Slider = ({ "aria-label": ariaLabel, className, ...props }: SliderProps) => {
  return (
    <Primitive.Root {...props} className={cn("w-full min-w-0", className)}>
      <Primitive.Control className="flex h-10 items-center touch-none select-none data-disabled:opacity-50">
        <Primitive.Track className="h-1.5 w-full rounded-full bg-ui-800">
          <Primitive.Indicator className="rounded-full bg-accent-500" />
          <Primitive.Thumb
            getAriaLabel={() => ariaLabel}
            className="size-4 rounded-full bg-ui-50 shadow-card outline-none transition-shadow duration-150 has-focus-visible:ring-2 has-focus-visible:ring-accent-500 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-ui-900 data-disabled:cursor-not-allowed not-data-disabled:cursor-grab"
          />
        </Primitive.Track>
      </Primitive.Control>
    </Primitive.Root>
  )
}
