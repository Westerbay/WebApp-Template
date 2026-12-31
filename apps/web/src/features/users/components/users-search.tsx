import { useId } from "react"
import {
  users_search_label,
  users_search_placeholder,
  users_search_pending,
} from "@workspace/i18n/messages"
import { Input } from "@workspace/ui/components/input"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { usersSearchConstraints } from "@workspace/contracts/users/constraints"
import type { ChangeEventHandler } from "react"

interface UsersSearchProps {
  titleId: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  pending: boolean
}

export function UsersSearch({
  titleId,
  value,
  onChange,
  pending,
}: UsersSearchProps) {
  const searchId = useId()
  return (
    <>
      <search aria-labelledby={titleId}>
        <Field>
          <FieldLabel htmlFor={searchId}>{users_search_label()}</FieldLabel>
          <Input
            id={searchId}
            type="search"
            value={value}
            onChange={onChange}
            placeholder={users_search_placeholder()}
            maxLength={usersSearchConstraints.maxLength}
            className="min-h-11"
          />
        </Field>
      </search>
      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {users_search_pending()}
        </p>
      )}
    </>
  )
}
