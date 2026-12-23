import { getTranslations } from "next-intl/server"
import RecoveryContactPage from "./RecoveryContactPage"

export default async function InitPage() {
  const t = await getTranslations("init")

  const webmailDomain = process.env.WEBMAIL_DOMAIN_WP ?? ""

  return <RecoveryContactPage webmailDomain={webmailDomain}  />
}