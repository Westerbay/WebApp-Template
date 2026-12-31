import { useState } from "react"
import { createFormHook, useStore } from "@tanstack/react-form"
import { useHydrated } from "@tanstack/react-router"
import { network_error } from "@workspace/i18n/messages"
import { fieldContext, formContext } from "../form-context"
import { authErrorMessage } from "../lib/auth-error-message"
import type { ZodType } from "zod"
import type { FormEvent } from "react"
import type { AuthProviderError } from "../lib/auth-error-message"

const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {},
  formComponents: {},
})

interface AuthFormOptions<TValues> {
  defaultValues: TValues
  schema: ZodType<TValues, TValues>
  submit: (values: TValues) => Promise<{ error: AuthProviderError | null }>
  onSuccess?: () => Promise<void>
  errorMessage?: (error: AuthProviderError) => string
}

export function useAuthForm<TValues>({
  defaultValues,
  schema,
  submit,
  onSuccess,
  errorMessage = authErrorMessage,
}: AuthFormOptions<TValues>) {
  const hydrated = useHydrated()
  const [serverError, setServerError] = useState<string>()
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: schema },
    async onSubmit({ value }) {
      setServerError(undefined)
      try {
        const result = await submit(value)
        if (result.error) {
          setServerError(errorMessage(result.error))
          return
        }
        await onSuccess?.()
      } catch {
        setServerError(network_error())
      }
    },
  })
  const pending = useStore(form.store, (state) => state.isSubmitting)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return {
    Field: form.AppField,
    formProps: { onSubmit, hydrated, pending, serverError },
  }
}
