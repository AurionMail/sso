import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"

export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  if (!challenge) return json({ error: "challenge is required" }, 400)

  try {
    if (body?.submit === "deny") {
      const { redirect_to } = await hydraAdmin.rejectOAuth2ConsentRequest({
        consentChallenge: challenge,
        rejectOAuth2Request: {
          error: "access_denied",
          error_description: "The resource owner denied the request",
        },
      })
      return json({ redirect_to })
    }

    const consentRequest = await hydraAdmin.getOAuth2ConsentRequest({ consentChallenge: challenge })

    // On n'accorde que des scopes réellement demandés
    const requested = consentRequest.requested_scope ?? []
    const grantScope = (Array.isArray(body?.grantScope) ? body.grantScope : [])
      .filter((s): s is string => typeof s === "string")
      .filter((s) => requested.includes(s))

    const { redirect_to } = await hydraAdmin.acceptOAuth2ConsentRequest({
      consentChallenge: challenge,
      acceptOAuth2ConsentRequest: {
        grant_scope: grantScope,
        grant_access_token_audience: consentRequest.requested_access_token_audience,
        session: {
          access_token: {},
          id_token: { email: consentRequest.subject, sub: consentRequest.subject },
        },
        remember: Boolean(body?.remember),
        remember_for: 3600,
      },
    })
    return json({ redirect_to })
  } catch (err) {
    console.error("Consent error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
