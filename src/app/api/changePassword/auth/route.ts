import { corsJson, corsPreflight } from "@/lib/server/cors"
import { readJson, str } from "@/lib/server/http"
import { startOpaqueLogin } from "@/lib/server/opaque-server"

export const runtime = "nodejs"

export const OPTIONS = corsPreflight

/** Challenge OPAQUE (KE1 -> KE2) pour prouver l'ancien mot de passe */
export async function POST(req: Request) {
  const body = await readJson(req)
  const username = str(body?.username).trim()
  const startLoginRequest = str(body?.startLoginRequest)
  if (!username || !startLoginRequest) {
    return corsJson({ error: "username et startLoginRequest requis" }, 400)
  }

  try {
    const result = await startOpaqueLogin(username, startLoginRequest)
    if (!result) return corsJson({ error: "Identifiants invalides" }, 401)
    return corsJson(result)
  } catch (err) {
    console.error("Erreur OPAQUE changePassword/auth:", err)
    return corsJson({ error: "Échec de l'initialisation du challenge" }, 400)
  }
}
