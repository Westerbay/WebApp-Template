import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

interface AuthSubmitButtonProps {
  label: string
  pending: boolean
}

export function AuthSubmitButton({ label, pending }: AuthSubmitButtonProps) {
  return (
    <Button type="submit" disabled={pending} className="min-h-11 w-full">
      {pending && <Spinner />}
      {label}
    </Button>
  )
}
