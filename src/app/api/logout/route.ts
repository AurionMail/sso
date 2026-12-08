import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"

export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  if (!challenge) return json({ error: "challenge is required" }, 400)

  try {
    if (body?.submit === "No") {
      await hydraAdmin.rejectOAuth2LogoutRequest({ logoutChallenge: challenge })
      return json({ success: true, action: "close" })
    }

    const { redirect_to } = await hydraAdmin.acceptOAuth2LogoutRequest({ logoutChallenge: challenge })
    let finalRedirectUrl = String(redirect_to)

    const fullLogoutUri = process.env.EXTERNAL_OIDC_FULL_LOGOUT_URI
    const logoutUri = process.env.EXTERNAL_OIDC_LOGOUT_URI
    const fromExternalSSO = body?.fromExternalSSO === true || body?.fromExternalSSO === "true"
    if (fromExternalSSO && fullLogoutUri) {
      const u = new URL(fullLogoutUri)
      u.searchParams.set("from_aurion", "true")
      finalRedirectUrl = u.toString()
    } else if (logoutUri) {
      const u = new URL(logoutUri)
      u.searchParams.set("from_aurion", "true")
      finalRedirectUrl = u.toString()
    }

    return json({ success: true, redirect_to: finalRedirectUrl })
  } catch (err) {
    console.error("Logout error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
