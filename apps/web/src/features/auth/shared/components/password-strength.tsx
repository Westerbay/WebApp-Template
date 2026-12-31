import { password_strength_label } from "@workspace/i18n/messages"
import {
  passwordStrengthRange,
  strengthSegments,
} from "../lib/password-strength"
import type { PasswordStrengthScore } from "../lib/password-strength"

interface PasswordStrengthProps {
  id: string
  score: PasswordStrengthScore
  label: string
}

export function PasswordStrength({ id, score, label }: PasswordStrengthProps) {
  return (
    <figure id={id} className="space-y-1 text-sm text-muted-foreground">
      <meter
        min={passwordStrengthRange.minScore}
        max={passwordStrengthRange.maxScore}
        value={score}
        aria-label={password_strength_label()}
        aria-describedby={`${id}-rating`}
        className="sr-only"
      >
        {label}
      </meter>
      <div aria-hidden="true" className="flex gap-1">
        {strengthSegments.map((segment) => (
          <span
            key={segment}
            className={
              segment <= score
                ? "h-1.5 flex-1 rounded-full bg-primary"
                : "h-1.5 flex-1 rounded-full bg-muted"
            }
          />
        ))}
      </div>
      <figcaption>
        {password_strength_label()} : <span id={`${id}-rating`}>{label}</span>
      </figcaption>
    </figure>
  )
}
