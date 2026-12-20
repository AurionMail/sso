import { getTranslations } from "next-intl/server"
import RecoveryWordsPage from "./RecoveryWordsPage"

export default async function InitPage() {
  const t = await getTranslations("init")

  const webmailDomain = process.env.WEBMAIL_DOMAIN_WP ?? ""

  return <RecoveryWordsPage webmailDomain={webmailDomain}  />
}