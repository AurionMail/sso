import { hydraAdmin } from "@/lib/server/hydra"
import { json, readJson, str } from "@/lib/server/http"

export async function POST(req: Request) {
  const body = await readJson(req)
  const challenge = str(body?.challenge)
  const userCode = str(body?.code).trim()
  if (!challenge || !userCode) return json({ error: "challenge and code are required" }, 400)

  try {
    const { redirect_to } = await hydraAdmin.acceptUserCodeRequest({
      deviceChallenge: challenge,
      acceptDeviceUserCodeRequest: { user_code: userCode },
    })
    return json({ redirect_to })
  } catch (err) {
    console.error("Device verify error:", err)
    return json({ error: "Invalid code" }, 400)
  }
}
