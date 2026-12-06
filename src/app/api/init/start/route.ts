import { json, readJson, str } from "@/lib/server/http"
import { createRegistrationResponse } from "@/lib/server/opaque-server"

export const runtime = "nodejs"

/** Début de l'enregistrement OPAQUE */
export async function POST(req: Request) {
  const body = await readJson(req)
  const registrationRequest = str(body?.registrationRequest)
  if (!registrationRequest) return json({ error: "registrationRequest manquant" }, 400)

  try {
    return json(await createRegistrationResponse(registrationRequest, str(body?.username)))
  } catch (err) {
    console.error("[OPAQUE] Error when calling /api/init/start:", err)
    return json({ error: "Erreur lors du calcul OPAQUE" }, 500)
  }
}
