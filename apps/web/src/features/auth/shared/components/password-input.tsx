import { usePasswordVisibility } from "../hooks/use-password-visibility"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import type { AuthTextInputProps } from "./auth-input.types"

export function PasswordInput(props: AuthTextInputProps) {
  const { visible, toggle, label } = usePasswordVisibility()

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={cn("min-h-11 pr-12", props.className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-0 right-0 size-11"
        aria-label={label}
        aria-controls={props.id}
        aria-pressed={visible}
        onClick={toggle}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
}
