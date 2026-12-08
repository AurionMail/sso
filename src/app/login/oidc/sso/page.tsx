import { getTranslations } from "next-intl/server"
import { first, type SearchParams } from "@/lib/server/search-params"
import { stores } from "@/lib/server/ttl-store"
import { SsoClient } from "./SsoClient"

export const dynamic = "force-dynamic"

export default async function SsoPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const t = await getTranslations("login")

  const id = first(sp.id)
  const handoff = id ? stores.ssoHandoff.take(id) : null

  if (!handoff) {
    return <SsoClient errorMessage={t("ssoError")} />
  }

  return (
    <SsoClient
      redirectTo={handoff.redirect_to}
      coreApiToken={handoff.core_api_token}
      webmailDomain={process.env.WEBMAIL_DOMAIN_WP ?? ""}
    />
  )
}
