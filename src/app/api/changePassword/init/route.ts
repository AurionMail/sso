import { corsJson, corsPreflight } from "@/lib/server/cors"
import { readJson, str } from "@/lib/server/http"
import { createRegistrationResponse } from "@/lib/server/opaque-server"

export const runtime = "nodejs"

export const OPTIONS = corsPreflight

export async function POST(req: Request) {
  const body = await readJson(req)
  const registrationRequest = str(body?.registrationRequest)
  if (!registrationRequest) return corsJson({ error: "registrationRequest manquant" }, 400)

  try {
    return corsJson(await createRegistrationResponse(registrationRequest, str(body?.username)))
  } catch (err) {
    console.error("[OPAQUE] Error when calling changePassword/init:", err)
    return corsJson({ error: "Erreur lors du calcul OPAQUE" }, 500)
  }
}
