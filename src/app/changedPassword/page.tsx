import { ChangedPasswordClient } from "./ChangedPasswordClient"

export const dynamic = "force-dynamic"

export default function ChangedPasswordPage() {
  return (
    <ChangedPasswordClient
      webmailDomain={process.env.WEBMAIL_DOMAIN_WP || "/"}
      cryptpadDomain={process.env.CRYPTPAD_DOMAIN_WP || ""}
    />
  )
}
