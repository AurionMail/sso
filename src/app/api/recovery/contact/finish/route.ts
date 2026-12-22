import { json, readJson, str } from "@/lib/server/http"
import { finishOpaqueLogin } from "@/lib/server/opaque-server"
import { storeBridgeSecret, storeRecoveryKeys } from "@/lib/server/core-api"


export const runtime = "nodejs"

/** 2 : validation de KE3, dépôt du secret pour le webmail, acceptation du login côté Hydra */
export async function POST(req: Request) {
  const body = await readJson(req)
  const username = str(body?.username).trim()
  const opaqueSessionId = str(body?.opaqueSessionId)
  const opaqueKe3 = str(body?.opaqueKe3)
  const accessed_user = str(body?.accessed_user).trim()
  if (!username || !opaqueSessionId || !opaqueKe3) {
    return json({ error: "Invalid authentication payload." }, 400)
  }

  const result = await finishOpaqueLogin(opaqueSessionId, username, opaqueKe3)
  if (result === "invalid_session") return json({ error: "Invalid authentication payload." }, 401)
  if (result !== "ok") return json({ error: "Incorrect username or password." }, 401)
  try {

    const secret = str(body?.secret)
    const secretId = str(body?.secretId)
    if (secret && secretId) {
      await storeBridgeSecret({
        encryptedData: secret,
        ttlSeconds: 300,
        id: secretId,
        loginToken: str(body?.loginToken),
        username: accessed_user,
      })
    }

    const recoveryKeys = Array.isArray(body?.recoveryKeys) ? body.recoveryKeys : []
    if (recoveryKeys.length > 0) {
        await storeRecoveryKeys({ username: accessed_user, keys: recoveryKeys })
    }


    return json({state:'ok' })
  } catch (err) {
    console.error("Login accept error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
