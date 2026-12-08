import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"

export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  if (!challenge) return json({ error: "challenge is required" }, 400)

  try {
    const { redirect_to } = await hydraAdmin.rejectOAuth2LoginRequest({
      loginChallenge: challenge,
      rejectOAuth2Request: {
        error: "access_denied",
        error_description: "The resource owner denied the request",
      },
    })
    return json({ redirect_to })
  } catch (err) {
    console.error("Login reject error:", err)
    return json({ error: "Internal Server Error" }, 500)
  }
}
