import { json, readJson, str } from "@/lib/server/http"
import { startOpaqueLogin } from "@/lib/server/opaque-server"

export const runtime = "nodejs"

/** 1 : OPAQUE KE1 -> KE2 */
export async function POST(req: Request) {
  const body = await readJson(req)
  const username = str(body?.username).trim()
  const startLoginRequest = str(body?.startLoginRequest)
  if (!username || !startLoginRequest) {
    return json({ error: "username and startLoginRequest are required" }, 400)
  }

  try {
    const result = await startOpaqueLogin(username, startLoginRequest)
    if (!result) return json({ error: "Invalid data" }, 401)
    return json(result)
  } catch (err) {
    console.error("Error when OPAQUE login-init:", err)
    return json({ error: "Can't init challenge" }, 400)
  }
}
