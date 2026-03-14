import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex h-[18px] shrink-0 items-center justify-center gap-1 rounded px-1.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-primary/12 text-primary",
        secondary:
          "bg-white/[0.05] text-muted-foreground",
        destructive:
          "bg-destructive/12 text-destructive",
        outline:
          "border border-white/[0.08] text-muted-foreground",
        ghost:
          "text-muted-foreground",
        link:
          "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
