import { useRouter } from "@tanstack/react-router"
import { useMutation } from "@tanstack/react-query"
import { useAuthForm } from "../../shared/hooks/use-auth-form"
import { credentialsSchema } from "../../shared/schemas/credentials.schema"
import { signInMutationOptions } from "../mutations/sign-in.mutation"
import type { Credentials } from "../../shared/schemas/credentials.schema"

const SIGN_IN_DEFAULT_VALUES: Credentials = { email: "", password: "" }

export function useSignInForm(redirect: string) {
  const router = useRouter()
  const mutation = useMutation(
    signInMutationOptions(router.options.context.queryClient)
  )
  return useAuthForm({
    defaultValues: SIGN_IN_DEFAULT_VALUES,
    schema: credentialsSchema,
    submit: mutation.mutateAsync,
    async onSuccess() {
      await router.navigate({ href: redirect })
      await router.invalidate()
    },
  })
}
