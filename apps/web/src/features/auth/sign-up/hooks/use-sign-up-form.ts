import { useRouter } from "@tanstack/react-router"
import { useMutation } from "@tanstack/react-query"
import { useAuthForm } from "../../shared/hooks/use-auth-form"
import { signUpSchema } from "../schemas/sign-up.schema"
import { signUpMutationOptions } from "../mutations/sign-up.mutation"
import type { SignUpFormValues } from "../schemas/sign-up.schema"

const SIGN_UP_DEFAULT_VALUES: SignUpFormValues = {
  name: "",
  email: "",
  password: "",
}

export function useSignUpForm() {
  const router = useRouter()
  const mutation = useMutation(
    signUpMutationOptions(router.options.context.queryClient)
  )
  return useAuthForm({
    defaultValues: SIGN_UP_DEFAULT_VALUES,
    schema: signUpSchema,
    submit: mutation.mutateAsync,
    async onSuccess() {
      await router.navigate({ to: "/verify-email" })
      await router.invalidate()
    },
  })
}
