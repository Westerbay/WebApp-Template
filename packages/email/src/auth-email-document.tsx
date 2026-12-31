import type { Locale } from "@workspace/i18n/runtime"

interface AuthEmailDocumentProps {
  locale: Locale
  url: string
  subject: string
  body: string
  action: string
  expiry: string
  fallback: string
}

const styles = {
  body: {
    fontFamily: "Arial, sans-serif",
    backgroundColor: "#f6f6f6",
    color: "#18181b",
  },
  table: {
    backgroundColor: "#ffffff",
    padding: "32px",
    margin: "32px auto",
    maxWidth: "480px",
    width: "100%",
    borderSpacing: 0,
  },
  action: {
    display: "inline-block",
    textDecoration: "none",
    backgroundColor: "#18181b",
    color: "#ffffff",
    padding: "14px 20px",
    borderRadius: "6px",
  },
} as const

export function AuthEmailDocument({
  locale,
  url,
  subject,
  body,
  action,
  expiry,
  fallback,
}: AuthEmailDocumentProps) {
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{subject}</title>
      </head>
      <body style={styles.body}>
        <table role="presentation" style={styles.table}>
          <tbody>
            <tr>
              <td>
                <h1>{subject}</h1>
                <p>{body}</p>
                <a href={url} style={styles.action}>
                  {action}
                </a>
                <p>{expiry}</p>
                <p>{fallback}</p>
                <p style={{ wordBreak: "break-all" }}>{url}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  )
}
