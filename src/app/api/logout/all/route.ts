import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"
import { getCurrentUser, invalidateTokens } from "@/lib/server/core-api"

export async function POST(req: Request) {
  const body = await readJson(req)
  const token = str(body?.token)
  if (!token) return json({ error: "Token is required" }, 400)

  try {
    const me = await getCurrentUser(token)
    if (!me) return json({ error: "Bad token." }, 401)
    const username = me.email.split("@")[0]

    const invalidated = await invalidateTokens(token)

    await hydraAdmin.revokeOAuth2LoginSessions({ subject: username })
    await hydraAdmin.revokeOAuth2ConsentSessions({ subject: username, all: true })

    if (!invalidated) return json({ error: "Failed to invalidate API tokens." }, 500)
    return json({ success: true, redirect_to: "/exited" })
  } catch (err) {
    console.error("Logout all error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
