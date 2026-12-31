import type * as React from "react"
import { Select as SelectPrimitive } from "radix-ui"
import { cn } from "@workspace/ui/lib/utils"

export function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  )
}
