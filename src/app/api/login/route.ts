import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"
import { finishOpaqueLogin } from "@/lib/server/opaque-server"
import { storeBridgeSecret } from "@/lib/server/core-api"

export const runtime = "nodejs"

/** 2 : validation de KE3, dépôt du secret pour le webmail, acceptation du login côté Hydra */
export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  const username = str(body?.username).trim()
  const opaqueSessionId = str(body?.opaqueSessionId)
  const opaqueKe3 = str(body?.opaqueKe3)
  const enableCode = str(body?.enableCode) || undefined
  if (!challenge || !username || !opaqueSessionId || !opaqueKe3) {
    return json({ error: "Invalid authentication payload." }, 400)
  }

  const result = await finishOpaqueLogin(opaqueSessionId, username, opaqueKe3, enableCode)
  if (result === "invalid_session") return json({ error: "Invalid authentication payload." }, 401)
  if (result !== "ok") return json({ error: "Incorrect username or password." }, 401)

  try {
    const loginRequest = await hydraAdmin.getOAuth2LoginRequest({ loginChallenge: challenge })

    const secret = str(body?.secret)
    const secretId = str(body?.secretId)
    if (secret && secretId) {
      await storeBridgeSecret({
        encryptedData: secret,
        ttlSeconds: 300,
        id: secretId,
        loginToken: str(body?.loginToken),
        username,
      })
    }

    const acrValues = loginRequest.oidc_context?.acr_values
    const acr = acrValues && acrValues.length > 0 ? acrValues[acrValues.length - 1] : "0"

    const { redirect_to } = await hydraAdmin.acceptOAuth2LoginRequest({
      loginChallenge: challenge,
      acceptOAuth2LoginRequest: {
        subject: username,
        remember: true,
        remember_for: 28800,
        acr,
      },
    })
    return json({ redirect_to })
  } catch (err) {
    console.error("Login accept error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
