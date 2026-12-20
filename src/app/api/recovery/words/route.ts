import { getWordsRecoveryBundle, storeBridgeSecret, storeRecoveryKeys } from "@/lib/server/core-api"
import { json, str } from "@/lib/server/http"
import { hydraAdmin } from "@/lib/server/hydra"

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)
    const username = typeof body?.username === "string" ? body.username.trim() : ""
    const hash = typeof body?.hash === "string" ? body.hash.trim().toLowerCase() : ""

    if (!username || !/^[a-f0-9]{64}$/.test(hash)) {
      return json(
        { error: "Invalid username or hash" },
        400
      )
    }

    const bundle = await getWordsRecoveryBundle({ username, hash })
    if (!bundle) {
      return json(
        { error: "Recovery words verification failed" },
        404
      )
    }

    if(body?.challenge && typeof body.challenge === "string"){
      const challenge = body.challenge.trim()
      // this the second sending, we must validate the challenge and redirect the user to webmail.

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

          const recoveryKeys = Array.isArray(body?.recoveryKeys) ? body.recoveryKeys : []
          if (recoveryKeys.length > 0) {
            await storeRecoveryKeys({ username, keys: recoveryKeys })
          }
      
          const acrValues = loginRequest.oidc_context?.acr_values
          const acr = acrValues && acrValues.length > 0 ? acrValues[acrValues.length - 1] : "0"
      
          const { redirect_to } = await hydraAdmin.acceptOAuth2LoginRequest({
            loginChallenge: challenge,
            acceptOAuth2LoginRequest: {
              subject: username,
              remember: true,
              acr,
            },
          })
          return json({ redirect_to })
    }

    return json(bundle, 200)
  } catch (err) {
    console.error("[API /recovery/words] Error:", err)
    return json(
      { error: "Internal server error" },
      500
    )
  }
}