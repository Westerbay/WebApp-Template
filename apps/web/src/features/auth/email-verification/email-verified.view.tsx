import { AuthNavigation } from "../shared/components/auth-navigation"
import { Link } from "@tanstack/react-router"
import { back_sign_in, resend_verification } from "@workspace/i18n/messages"
import { AuthPanel } from "../shared/components/auth-panel"

interface EmailVerifiedViewProps {
  title: string
  description: string
}

export function EmailVerifiedView({
  title,
  description,
}: EmailVerifiedViewProps) {
  return (
    <AuthPanel title={title} description={description}>
      <AuthNavigation>
        <Link to="/sign-in">{back_sign_in()}</Link>
        <Link to="/verify-email">{resend_verification()}</Link>
      </AuthNavigation>
    </AuthPanel>
  )
}
