import { notFound, redirect } from "next/navigation"
import { hydraAdmin } from "@/lib/server/hydra"
import { first, type SearchParams } from "@/lib/server/search-params"
import { ConsentForm } from "./ConsentForm"

export const dynamic = "force-dynamic"

export default async function ConsentPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const challenge = first(sp.consent_challenge)
  if (!challenge) notFound()

  const consentRequest = await hydraAdmin.getOAuth2ConsentRequest({ consentChallenge: challenge })

  // Consentement déjà donné, ou client de confiance : on accepte sans afficher d'UI
  if (consentRequest.skip || (consentRequest.client as { skip_consent?: boolean } | undefined)?.skip_consent) {
    const { redirect_to } = await hydraAdmin.acceptOAuth2ConsentRequest({
      consentChallenge: challenge,
      acceptOAuth2ConsentRequest: {
        grant_scope: consentRequest.requested_scope,
        grant_access_token_audience: consentRequest.requested_access_token_audience,
        session: {
          id_token: { email: consentRequest.subject, sub: consentRequest.subject },
        },
      },
    })
    redirect(redirect_to)
  }

  return (
    <ConsentForm
      challenge={challenge}
      scopes={consentRequest.requested_scope ?? []}
      user={consentRequest.subject ?? ""}
      clientName={consentRequest.client?.client_name || consentRequest.client?.client_id || "?"}
    />
  )
}
