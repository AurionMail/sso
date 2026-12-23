import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"
import { finishOpaqueLogin } from "@/lib/server/opaque-server"
import { storeBridgeSecret, getContactRecoveryBundle } from "@/lib/server/core-api"


export const runtime = "nodejs"

/** 2 : validation de KE3, dépôt du secret pour le webmail, acceptation du login côté Hydra */
export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  const username = str(body?.username).trim()
  const opaqueSessionId = str(body?.opaqueSessionId)
  const opaqueKe3 = str(body?.opaqueKe3)
  const accessed_user = str(body?.accessed_user).trim()
  if (!challenge || !username || !opaqueSessionId || !opaqueKe3) {
    return json({ error: "Invalid authentication payload." }, 400)
  }

  const result = await finishOpaqueLogin(opaqueSessionId, username, opaqueKe3)
  if (result === "invalid_session") return json({ error: "Invalid authentication payload." }, 401)
  if (result !== "ok") return json({ error: "Incorrect username or password." }, 401)
  const trusted_user = username.toLowerCase() + "@" + process.env.MAIL_DOMAIN
  try {
    const loginRequest = await hydraAdmin.getOAuth2LoginRequest({ loginChallenge: challenge })

    const result = await getContactRecoveryBundle({ username : accessed_user, trusted_user })
    if(result.kind === "ready"){

    const acrValues = loginRequest.oidc_context?.acr_values
    const acr = acrValues && acrValues.length > 0 ? acrValues[acrValues.length - 1] : "0"

    const { redirect_to } = await hydraAdmin.acceptOAuth2LoginRequest({
      loginChallenge: challenge,
      acceptOAuth2LoginRequest: {
        subject: accessed_user,
        remember: true,
        acr,
      },
    })

    return json({ready: true, redirect_to, result })
  }else{
    return json({ready: false, result })
  }
    // return also the json with the contact recup data.
  } catch (err) {
    console.error("Login accept error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
