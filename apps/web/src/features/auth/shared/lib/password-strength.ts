import {
  password_strength_0,
  password_strength_1,
  password_strength_2,
  password_strength_3,
  password_strength_4,
} from "@workspace/i18n/messages"
import type { Score as PasswordStrengthScore } from "@zxcvbn-ts/core"
import { ZxcvbnFactory } from "@zxcvbn-ts/core"
import { adjacencyGraphs, dictionary } from "@zxcvbn-ts/language-common"
import { dictionary as englishDictionary } from "@zxcvbn-ts/language-en"
import { dictionary as frenchDictionary } from "@zxcvbn-ts/language-fr"
import { authPasswordConstraints } from "@workspace/contracts/auth/constraints"

const estimator = new ZxcvbnFactory({
  graphs: adjacencyGraphs,
  dictionary: { ...dictionary, ...englishDictionary, ...frenchDictionary },
  maxLength: authPasswordConstraints.maxLength,
})

export function getPasswordStrength(password: string) {
  return estimator.check(password.slice(0, authPasswordConstraints.maxLength))
    .score
}

export const passwordStrengthRange = { minScore: 0, maxScore: 4 }

const labels: Record<PasswordStrengthScore, () => string> = {
  0: password_strength_0,
  1: password_strength_1,
  2: password_strength_2,
  3: password_strength_3,
  4: password_strength_4,
}
export const strengthSegments = Array.from(
  {
    length: passwordStrengthRange.maxScore - passwordStrengthRange.minScore + 1,
  },
  (_, index) => index + passwordStrengthRange.minScore
)

export type { PasswordStrengthScore }

export function describePasswordStrength(score: PasswordStrengthScore) {
  return labels[score]()
}
