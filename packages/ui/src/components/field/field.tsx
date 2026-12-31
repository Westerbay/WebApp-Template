"use client"

import type { VariantProps } from "class-variance-authority"
import { cn } from "@workspace/ui/lib/utils"
import { fieldVariants } from "./field.variants"

export function Field({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof fieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  )
}
