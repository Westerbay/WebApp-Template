import { useState } from "react"
import { password_show, password_hide } from "@workspace/i18n/messages"

export function usePasswordVisibility() {
  const [visible, setVisible] = useState(false)
  const toggle = () => setVisible((previous) => !previous)
  return { visible, toggle, label: visible ? password_hide() : password_show() }
}
