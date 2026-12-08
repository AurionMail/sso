import { NextRequest, NextResponse } from "next/server"
import * as client from "openid-client"
import { getOidcConfig, oidcCallbackUrl } from "../oidc-config"
import { hydraAdmin } from "@/lib/server/hydra"
import { getOpaque, setOpaque, storeBridgeSecret } from "@/lib/server/core-api"
import { stores } from "@/lib/server/ttl-store"
import { publicUrl } from "@/lib/server/http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const fail = () => NextResponse.redirect(publicUrl("/login/oidc/sso?error=1"))

export async function GET(req: NextRequest) {
  const rawState = req.nextUrl.searchParams.get("state") ?? ""
  if (!rawState) return new NextResponse("Missing state parameter.", { status: 400 })

  // Usage unique : empêche le rejeu du state
  const stateData = stores.oidc.take(rawState)
  if (!stateData) {
    return new NextResponse("Invalid or expired state.", { status: 400 })
  }

  try {
    const config = await getOidcConfig()
    const currentUrl = new URL(oidcCallbackUrl().href + req.nextUrl.search)

    const tokenSet = await client.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: stateData.code_verifier,
      expectedState: rawState,
    })

    const sub = tokenSet.claims()?.sub
    if (!sub) throw new Error("No claim 'sub'.")

    const userInfo = await client.fetchUserInfo(config, tokenSet.access_token, sub)
    const username = String((userInfo as { preferred_username?: string }).preferred_username || userInfo.sub)

    // Crée l'utilisateur dans l'API Core s'il n'existe pas encore
    if (!(await getOpaque(username))) {
      console.log(`User ${username} not found in Core API, creating...`)
      await setOpaque(username, "AUTH_WITH_EXTERNAL_OIDC")
    }

    const loginRequest = await hydraAdmin.getOAuth2LoginRequest({ loginChallenge: stateData.challenge })
    const { redirect_to } = await hydraAdmin.acceptOAuth2LoginRequest({
      loginChallenge: stateData.challenge,
      acceptOAuth2LoginRequest: {
        subject: username,
        remember: true,
        remember_for: 28800,
        acr: loginRequest.oidc_context?.acr_values?.[0] || "1",
      },
    })

    const coreApiToken = crypto.randomUUID()
    await storeBridgeSecret({
      encryptedData: "",
      ttlSeconds: 300,
      id: crypto.randomUUID(),
      loginToken: coreApiToken,
      username,
    })

    // Au lieu de passer redirect_to / token dans l'URL (redirection ouverte, token dans l'historique),
    // on les garde côté serveur, à usage unique.
    const handoff = stores.ssoHandoff.put({ redirect_to: String(redirect_to), core_api_token: coreApiToken })
    return NextResponse.redirect(publicUrl(`/login/oidc/sso?id=${encodeURIComponent(handoff)}`))
  } catch (err) {
    console.error("external OIDC callback error:", err)
    return fail()
  }
}
