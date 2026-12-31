import { useRouter } from "@tanstack/react-router"
import { toast } from "sonner"
import { reset_complete } from "@workspace/i18n/messages"
import { useMutation } from "@tanstack/react-query"
import { useAuthForm } from "../../shared/hooks/use-auth-form"
import { authErrorMessage } from "../../shared/lib/auth-error-message"
import { resetPasswordMutationOptions } from "../mutations/reset-password.mutation"
import { resetPasswordSchema } from "../schemas/reset-password.schema"
import type { ResetPasswordFormValues } from "../schemas/reset-password.schema"

const RESET_PASSWORD_DEFAULT_VALUES: ResetPasswordFormValues = {
  password: "",
  confirmPassword: "",
}

export function useResetPasswordForm(token: string) {
  const router = useRouter()
  const mutation = useMutation(
    resetPasswordMutationOptions(router.options.context.queryClient)
  )
  return useAuthForm({
    defaultValues: RESET_PASSWORD_DEFAULT_VALUES,
    schema: resetPasswordSchema,
    submit: ({ password }) =>
      mutation.mutateAsync({ token, newPassword: password }),
    errorMessage: (error) => authErrorMessage(error, "reset-password"),
    async onSuccess() {
      await router.navigate({ to: "/sign-in", replace: true })
      toast.success(reset_complete())
    },
  })
}
