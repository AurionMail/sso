import { notFound } from "next/navigation"
import { hydraAdmin } from "@/lib/server/hydra"
import { first, type SearchParams } from "@/lib/server/search-params"
import { LogoutClient } from "./LogoutClient"

export const dynamic = "force-dynamic"

export default async function LogoutPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const challenge = first(sp.logout_challenge)
  if (!challenge) notFound()

  // Lève une erreur (-> error.tsx) si le challenge est invalide
  await hydraAdmin.getOAuth2LogoutRequest({ logoutChallenge: challenge })

  return (
    <LogoutClient
      challenge={challenge}
      fromExternalSSO={first(sp.external_sso) === "true"}
      webmailDomain={process.env.WEBMAIL_DOMAIN_WP ?? ""}
      cryptpadDomain={process.env.CRYPTPAD_DOMAIN_WP ?? ""}
    />
  )
}
