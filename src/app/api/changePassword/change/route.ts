import { corsJson, corsPreflight } from "@/lib/server/cors"
import { json, readJson, str } from "@/lib/server/http"
import { finishOpaqueLogin } from "@/lib/server/opaque-server"
import { getCurrentUser, getWordsRecoveryBundle, setOpaque } from "@/lib/server/core-api"

export const runtime = "nodejs"

export const OPTIONS = corsPreflight

/** Vérifie KE3 (ancien mot de passe) puis remplace l'enregistrement OPAQUE */
export async function POST(req: Request) {
  const body = await readJson(req)
  const username = str(body?.username).trim()
  const opaqueSessionId = str(body?.opaqueSessionId)
  const opaqueKe3 = str(body?.opaqueKe3)
  const newRecord = str(body?.newRecord)
  const coreAPIToken = str(body?.coreAPIToken)
  const threeWordsHash = str(body?.threeWordsHash)

  if(threeWordsHash && threeWordsHash.length > 0){
    // we are in recovery mode, we must check if the hash is valid for this user
    const bundle = await getWordsRecoveryBundle({ username, hash: threeWordsHash })
        if (!bundle) {
          return json(
            { error: "Recovery words verification failed" },
            404
          )
        }
  }else{

  if (!username || !opaqueSessionId || !opaqueKe3) {
    return corsJson({ error: "Invalid authentication payload." }, 400)
  }
  // check if coreAPIToken is valid
  const user  = await getCurrentUser(coreAPIToken)

  if (!coreAPIToken) return corsJson({ error: "no coreAPIToken provided" }, 400)
  if (!user) return corsJson({ error: "Invalid coreAPIToken." }, 400)

  const result = await finishOpaqueLogin(opaqueSessionId, username, opaqueKe3, undefined, true)
  if (result === "invalid_session") return corsJson({ error: "Invalid authentication payload." }, 400)
  if (result !== "ok") return corsJson({ error: "Invalid password." }, 400)
  }
  if (!newRecord) return corsJson({ error: "newRecord manquant" }, 400)

  const saved = await setOpaque(username, newRecord)
  if (!saved.success) return corsJson({ error: "Could not save the new password." }, 500)

  return corsJson({ success: true })
}
