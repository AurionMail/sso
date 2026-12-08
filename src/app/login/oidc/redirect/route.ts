import { NextRequest, NextResponse } from "next/server"
import * as client from "openid-client"
import { getOidcConfig, oidcCallbackUrl } from "../oidc-config"
import { stores } from "@/lib/server/ttl-store"
import { publicUrl } from "@/lib/server/http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const challenge = req.nextUrl.searchParams.get("login_challenge")
  if (!challenge) return new NextResponse("No challenge provided.", { status: 400 })
  if (!process.env.EXTERNAL_OIDC_ISSUER) {
    return new NextResponse("OIDC configuration not initialized.", { status: 500 })
  }

  try {
    const config = await getOidcConfig()
    const code_verifier = client.randomPKCECodeVerifier()
    const code_challenge = await client.calculatePKCECodeChallenge(code_verifier)
    const state = stores.oidc.put({ challenge, code_verifier })

    const target = client.buildAuthorizationUrl(config, {
      redirect_uri: oidcCallbackUrl().href,
      scope: "openid profile email",
      state,
      code_challenge,
      code_challenge_method: "S256",
    })
    return NextResponse.redirect(target.href)
  } catch (err) {
    console.error("OIDC redirect error:", err)
    return new NextResponse("OIDC error.", { status: 500 })
  }
}
