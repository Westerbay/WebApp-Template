import { expect, it } from "vitest"
import { signUpSchema } from "@/features/auth/sign-up/schemas/sign-up.schema"
import { resetPasswordSchema } from "@/features/auth/password-reset/schemas/reset-password.schema"
import { getPasswordStrength } from "@/features/auth/shared/lib/password-strength"
import { describeAuthField } from "@/features/auth/shared/lib/field-description"
import {
  password_min_length,
  password_max_length,
} from "@workspace/i18n/messages"

it("announces the password length rule once and keeps the strength description", () => {
  const field = {
    inputId: "password",
    value: "short",
    isPassword: true,
    showStrength: true,
  }
  const hint = describeAuthField({ ...field, errors: [] })
  expect(hint.describedBy).toBe("password-help password-strength")
  const message = password_min_length({ min: 8 })
  const invalid = describeAuthField({ ...field, errors: [{ message }] })
  expect(invalid.help).toBeUndefined()
  expect(invalid.fieldErrors).toEqual([{ message }])
  expect(invalid.describedBy).toBe("password-strength password-error")
})

it("distinguishes minimum and maximum errors without trimming passwords", () => {
  const parse = (password: string) =>
    signUpSchema.safeParse({
      name: "Test",
      email: "test@example.test",
      password,
    })
  for (const length of [8, 128])
    expect(parse(" ".repeat(length)).success).toBe(true)
  const short = parse("a".repeat(7))
  const long = parse("a".repeat(129))
  if (short.success || long.success) throw new Error("Expected invalid lengths")
  expect(short.error.issues[0]?.message).toBe(password_min_length({ min: 8 }))
  expect(long.error.issues[0]?.message).toBe(password_max_length({ max: 128 }))
})

it("keeps weak passwords admissible and checks reset confirmation", () => {
  expect(
    resetPasswordSchema.safeParse({
      password: "password",
      confirmPassword: "password",
    }).success
  ).toBe(true)
  expect(
    resetPasswordSchema.safeParse({
      password: "password",
      confirmPassword: "different",
    }).success
  ).toBe(false)
})

it("recognizes common passwords and ranks a varied passphrase higher", () => {
  expect(getPasswordStrength("password")).toBe(0)
  expect(getPasswordStrength("motdepasse")).toBeLessThan(2)
  expect(getPasswordStrength("Érable!47-lune?Horizon-9")).toBeGreaterThan(
    getPasswordStrength("password")
  )
})
